/* WIRUSIK — prototyp grywalny. Pixel-art: rysowanie do bufora 130×282 i skalowanie bez wygładzania. */
'use strict';
(() => {
  // ───────────────────────── Rozdzielczość i układ ─────────────────────────
  const K = 3;                       // 1 piksel gry = 3 jednostki logiki
  const LW = 130, LH = 282;          // bufor pikseli
  const W = LW * K, H = LH * K;      // przestrzeń logiki (390 × 846)
  const COLS = 4, ROWS = 6, T = 72, GAP = 18, STEP = T + GAP;
  const BW = COLS * T + (COLS - 1) * GAP, BH = ROWS * T + (ROWS - 1) * GAP;
  const BX = (W - BW) / 2, BY = 138;
  const tileX = c => BX + c * STEP + T / 2;
  const tileY = r => BY + r * STEP + T / 2;
  const L = v => Math.round(v / K);

  // ───────────────────────── Paleta ─────────────────────────
  const HEX = {
    bg0: '#0D1117', bg1: '#121822', bg2: '#19212C', bg3: '#232D3B', line: '#33404F', grey: '#5E6C7E', light: '#A3B1C2', white: '#E6EDF3', pure: '#FFFFFF', black: '#05070A',
    cyan: '#00F0FF', cyanL: '#9AFBFF', cyanD: '#0796AA', cyanDD: '#073F4B',
    violet: '#B14CFF', violetL: '#E2C2FF', violetD: '#5A2A8C',
    yellow: '#FFE14D', yellowL: '#FFF6C4', yellowD: '#A3832A',
    green: '#39FF88', greenL: '#CFFFE2', greenD: '#1B7F4E',
    sky: '#7CC8FF', skyL: '#E3F3FF', skyD: '#2B5C93',
    blue: '#3DA9FF', blueL: '#C6E6FF', blueD: '#1D4C82',
    orange: '#FF9A1F', orangeL: '#FFE0B5', orangeD: '#93480E',
    red: '#FF2D55', redL: '#FFB3C2', redD: '#7E1530', pink: '#FF7AB0',
    olive: '#8A9A5B', oliveL: '#C9D59C', oliveD: '#454E2C', paper: '#D9D7C6', coffee: '#B98A5E',
  };
  function mkCol(hex) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return { r, g, b, p: ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0, hex }; }
  const P = {}; for (const k in HEX) P[k] = mkCol(HEX[k]);
  function mixHex(a, b, t) { const A = mkCol(a), B = mkCol(b); const h = v => Math.round(v).toString(16).padStart(2, '0'); return '#' + h(A.r + (B.r - A.r) * t) + h(A.g + (B.g - A.g) * t) + h(A.b + (B.b - A.b) * t); }

  // kolory kafelków: [główny, cień, jasny]
  const TCOL = {
    battery: [P.green, P.greenD, P.greenL], camera: [P.sky, P.skyD, P.skyL], music: [P.violet, P.violetD, P.violetL],
    notif: [P.yellow, P.yellowD, P.yellowL], wifi: [P.blue, P.blueD, P.blueL], update: [P.orange, P.orangeD, P.orangeL],
    trash: [P.olive, P.oliveD, P.oliveL],
  };
  const APPS = [
    { k: 'cal', hex: '#6CB6FF' }, { k: 'mail', hex: '#8FA8FF' }, { k: 'map', hex: '#5FD3B5' }, { k: 'notes', hex: '#E5C07B' },
    { k: 'calc', hex: '#A7B1C2' }, { k: 'weather', hex: '#9AD0FF' }, { k: 'clock', hex: '#C9A0FF' }, { k: 'chat', hex: '#7EE0A1' },
  ].map(a => ({ ...a, c: [mkCol(a.hex), mkCol(mixHex(a.hex, HEX.bg0, 0.55)), mkCol(mixHex(a.hex, '#ffffff', 0.55))] }));

  const PHASES = [
    { score: 0, name: 'OCHRONA PODSTAWOWA', interval: 6.0, aim: 0.6, warn: 0.7, w: [55, 8, 6, 7, 10, 8, 3, 3] },
    { score: 1500, name: 'SKANOWANIE W TLE', interval: 5.0, aim: 0.5, warn: 0.6, w: [48, 8, 7, 7, 9, 8, 7, 6] },
    { score: 4000, name: 'OCHRONA CIĄGŁA', interval: 4.2, aim: 0.45, warn: 0.5, w: [42, 7, 7, 7, 9, 8, 10, 10] },
    { score: 8000, name: 'TRYB PARANOI', interval: 3.6, aim: 0.4, warn: 0.45, w: [38, 6, 7, 7, 9, 8, 12, 13] },
    { score: 14000, name: 'ZERO TRUST', interval: 3.2, aim: 0.35, warn: 0.4, w: [38, 6, 7, 7, 9, 8, 12, 13] },
  ];
  const TYPE_ORDER = ['app', 'battery', 'camera', 'music', 'notif', 'wifi', 'update', 'trash'];
  const TYPE_COLOR = { battery: HEX.green, camera: HEX.sky, music: HEX.violet, notif: HEX.yellow, wifi: HEX.blue, update: HEX.orange, trash: HEX.olive };
  const C = { cyan: HEX.cyan, violet: HEX.violet, yellow: HEX.yellow, green: HEX.green, sky: HEX.sky, blue: HEX.blue, orange: HEX.orange, red: HEX.red, text: HEX.white, muted: HEX.grey, trash: HEX.olive };
  const NOTIF_TEXTS = ['NOWE BAJTY!', 'WIRUSIK POLUBIŁ TWOJE FOTO', 'AKTUALIZACJA? NIE, DZIĘKI', 'BATERIA 1%… ŻART', 'HEHE. HEHEHE.'];

  const UPG = [
    { id: 'battery', icon: 'battery', name: 'POJEMNA BATERIA', vals: [4, 4.75, 5.5, 6.25, 7, 8], fmt: v => String(+v.toFixed(2)), unit: 'S' },
    { id: 'camera', icon: 'camera', name: 'LAMPA BŁYSKOWA', vals: [2, 2.4, 2.8, 3.2, 3.6, 4], fmt: v => v.toFixed(1), unit: 'S' },
    { id: 'music', icon: 'music', name: 'WZMACNIACZ', vals: [5, 5.5, 6, 6.5, 7, 8], fmt: v => v.toFixed(1), unit: 'S' },
    { id: 'wifi', icon: 'wifi', name: 'ROUTER 5G', vals: [1.5, 1.8, 2.1, 2.5, 3, 6], fmt: v => v.toFixed(1), unit: ' POLA' },
    { id: 'notif', icon: 'notif', name: 'SPAM', vals: [5, 6, 7, 8, 9, 10], fmt: v => String(v), unit: ' BAJTÓW' },
    { id: 'trash', icon: 'trash', name: 'FILTR KOSZA', vals: [2.5, 2.2, 1.9, 1.6, 1.3, 1.0], fmt: v => v.toFixed(1), unit: 'S' },
  ];
  const COSTS = [300, 750, 1600, 3200, 6000];

  // ───────────────────────── Font 3×5 ─────────────────────────
  const FONT = {
    A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'], B: ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'], C: ['.XX', 'X..', 'X..', 'X..', '.XX'],
    D: ['XX.', 'X.X', 'X.X', 'X.X', 'XX.'], E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'], F: ['XXX', 'X..', 'XX.', 'X..', 'X..'],
    G: ['.XX', 'X..', 'X.X', 'X.X', '.XX'], H: ['X.X', 'X.X', 'XXX', 'X.X', 'X.X'], I: ['XXX', '.X.', '.X.', '.X.', 'XXX'],
    J: ['..X', '..X', '..X', 'X.X', '.X.'], K: ['X.X', 'X.X', 'XX.', 'X.X', 'X.X'], L: ['X..', 'X..', 'X..', 'X..', 'XXX'],
    M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X'], N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'], O: ['.X.', 'X.X', 'X.X', 'X.X', '.X.'],
    P: ['XX.', 'X.X', 'XX.', 'X..', 'X..'], Q: ['.X.', 'X.X', 'X.X', 'XX.', '.XX'], R: ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'],
    S: ['.XX', 'X..', '.X.', '..X', 'XX.'], T: ['XXX', '.X.', '.X.', '.X.', '.X.'], U: ['X.X', 'X.X', 'X.X', 'X.X', 'XXX'],
    V: ['X.X', 'X.X', 'X.X', 'X.X', '.X.'], W: ['X...X', 'X...X', 'X.X.X', 'XX.XX', 'X...X'], X: ['X.X', 'X.X', '.X.', 'X.X', 'X.X'],
    Y: ['X.X', 'X.X', '.X.', '.X.', '.X.'], Z: ['XXX', '..X', '.X.', 'X..', 'XXX'], 'Ł': ['X..', 'X..', 'XX.', 'X..', 'XXX'],
    0: ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'], 1: ['.X.', 'XX.', '.X.', '.X.', 'XXX'], 2: ['XX.', '..X', '.X.', 'X..', 'XXX'],
    3: ['XX.', '..X', '.X.', '..X', 'XX.'], 4: ['X.X', 'X.X', 'XXX', '..X', '..X'], 5: ['XXX', 'X..', 'XX.', '..X', 'XX.'],
    6: ['.XX', 'X..', 'XXX', 'X.X', 'XXX'], 7: ['XXX', '..X', '.X.', '.X.', '.X.'], 8: ['XXX', 'X.X', 'XXX', 'X.X', 'XXX'],
    9: ['XXX', 'X.X', 'XXX', '..X', 'XX.'],
    ' ': ['..', '..', '..', '..', '..'], '.': ['.', '.', '.', '.', 'X'], ',': ['.', '.', '.', 'X', 'X'], '!': ['X', 'X', 'X', '.', 'X'],
    ':': ['.', 'X', '.', 'X', '.'], "'": ['X', 'X', '.', '.', '.'], '-': ['...', '...', 'XXX', '...', '...'], '+': ['...', '.X.', 'XXX', '.X.', '...'],
    '×': ['...', 'X.X', '.X.', 'X.X', '...'], '=': ['...', 'XXX', '...', 'XXX', '...'], '/': ['..X', '..X', '.X.', 'X..', 'X..'],
    '%': ['X.X', '..X', '.X.', 'X..', 'X.X'], '?': ['XX.', '..X', '.X.', '...', '.X.'], '(': ['.X', 'X.', 'X.', 'X.', '.X'], ')': ['X.', '.X', '.X', '.X', 'X.'],
    '>': ['X..', '.X.', '..X', '.X.', 'X..'], '<': ['..X', '.X.', 'X..', '.X.', '..X'], '_': ['...', '...', '...', '...', 'XXX'],
    '#': ['X.X', 'XXX', 'X.X', 'XXX', 'X.X'], '…': ['.....', '.....', '.....', '.....', 'X.X.X'], '▶': ['X..', 'XX.', 'XXX', 'XX.', 'X..'],
    '←': ['..X..', '.X...', 'XXXXX', '.X...', '..X..'], '↑': ['.X.', 'XXX', '.X.', '.X.', '.X.'], '→': ['..X..', '...X.', 'XXXXX', '...X.', '..X..'],
    '✓': ['...', '..X', 'X.X', '.X.', '...'], '·': ['.', '.', 'X', '.', '.'], '„': ['...', '...', '...', 'X.X', 'X.X'], '”': ['X.X', 'X.X', '...', '...', '...'],
  };
  FONT['"'] = FONT['”'];
  const DIA = { 'Ą': ['A', 'og'], 'Ć': ['C', 'ac'], 'Ę': ['E', 'og'], 'Ń': ['N', 'ac'], 'Ó': ['O', 'ac'], 'Ś': ['S', 'ac'], 'Ź': ['Z', 'ac'], 'Ż': ['Z', 'dot'] };

  // ───────────────────────── Sprite'y (maski 12×12 itd.) ─────────────────────────
  // X = kolor główny, x = cień, h = jasny, o = ciemny, 1/2/3 = łuki Wi-Fi
  const SPR = {
    battery: ['............', '............', 'XXXXXXXXXX..', 'Xxx......X..', 'Xxx...hh.XX.', 'Xxx..hh..XX.', 'Xxx.hhhh.XX.', 'Xxx..hh..XX.', 'Xxx.hh...X..', 'XXXXXXXXXX..', '............', '............'],
    camera: ['............', '............', '...XXX......', '.XXXXXXXXXX.', '.X......h.X.', '.X..XXXX..X.', '.X.XxhxxX.X.', '.X.XxxxxX.X.', '.X..XXXX..X.', '.XXXXXXXXXX.', '............', '............'],
    music: ['............', '....XXXXXXX.', '....xxxxxxx.', '....X.....X.', '....X.....X.', '....X.....X.', '....X...XXX.', '..XhX..XhXX.', '.XXXX..XXXX.', '.XXXX...XX..', '..XX........', '............'],
    notif: ['.....XX.....', '....XXXX....', '...XhXXXX...', '...XhXXXX...', '...XhXXXX...', '..XXhXXXxX..', '..XXXXXXxX..', '.XXXXXXXxXX.', 'XXX.X..X.XXX', '............', '.....XX.....', '............'],
    wifi: ['............', '..11111111..', '.1........1.', '1..222222..1', '..2......2..', '....3333....', '...3....3...', '............', '.....XX.....', '.....XX.....', '............', '............'],
    update: ['............', '....XXX.....', '..XX.....X..', '.X......XXX.', '.X...hh...X.', 'X....hh....X', 'X....hh....X', 'X....hh....X', '.X........X.', '.X...hh...X.', '..XX....XX..', '....XXXX....'],
    scanner: ['.....XX.....', '...XX..XX...', '.XX......XX.', '.X...hh...X.', '.X...hh...X.', '.X...hh...X.', '.X...hh...X.', '..X......X..', '..X..hh..X..', '...X....X...', '....X..X....', '.....XX.....'],
    trash: ['....XXXX....', '....X..X....', 'XXX.X..X.XXX', '............', '.XXXXXXXXXX.', '.X.x.xx.x.X.', '.X.x.xx.x.X.', '.X.x.xx.x.X.', '..X.x..x.X..', '..X.x..x.X..', '..XXXXXXXX..', '............'],
    lock: ['............', '....XXXX....', '...X....X...', '...X....X...', '...X....X...', '..XXXXXXXX..', '..XXXXXXXX..', '..XXXooXXX..', '..XXXooXXX..', '..XXXXXXXX..', '..xxxxxxxx..', '............'],
    cal: ['...X....X...', '.XXXXXXXXXX.', '.XXXXXXXXXX.', '.X........X.', '.X.x.x.x..X.', '.X........X.', '.X.x.x.x..X.', '.X........X.', '.X.x.x....X.', '.X........X.', '.XXXXXXXXXX.', '............'],
    mail: ['............', '............', 'XXX.X..X.XXX', 'XX........XX', 'X.X......X.X', 'X..X....X..X', 'X...XXXX...X', 'X..........X', 'X..........X', 'XXXXXXXXXXXX', '............', '............'],
    map: ['....XXXX....', '...XXXXXX...', '..XXX..XXX..', '..XX....XX..', '..XX....XX..', '..XXX..XXX..', '...XXXXXX...', '...XXXXXX...', '....XXXX....', '.....XX.....', '..xxxXXxxx..', '............'],
    notes: ['..XXXXXXX...', '..X.....XX..', '..X.....XXX.', '..X.xxxx..X.', '..X.......X.', '..X.xxxxx.X.', '..X.......X.', '..X.xxxxx.X.', '..X.......X.', '..X.xxx...X.', '..XXXXXXXXX.', '............'],
    calc: ['..XXXXXXXXX.', '..X.......X.', '..X.hhhhh.X.', '..X.......X.', '..XXXXXXXXX.', '..X.x.x.x.X.', '..X.......X.', '..X.x.x.x.X.', '..X.......X.', '..X.x.x.x.X.', '..XXXXXXXXX.', '............'],
    weather: ['...X........', '.X...X......', '...XXX......', 'X.XXXXX.X...', '..XXXXX.....', '..XXXhhhh...', '.X.Xhhhhhhh.', '...hhhhhhhhh', '...hhhhhhhhh', '....xxxxxxx.', '............', '............'],
    clock: ['............', '....XXXX....', '..XX....XX..', '.X...h....X.', '.X...h....X.', 'X....h.....X', 'X....hhhh..X', 'X..........X', '.X........X.', '.X........X.', '..XX....XX..', '....XXXX....'],
    chat: ['............', '............', '.XXXXXXXXXX.', 'X..........X', 'X..........X', 'X.hh.hh.hh.X', 'X..........X', '.XXXXXXXXXX.', '..XX........', '..X.........', '............', '............'],
    gear: ['.....XX.....', '..X..XX..X..', '.XXXXXXXXXX.', '..XXX..XXX..', '..XX....XX..', 'XXXX....XXXX', 'XXXX....XXXX', '..XX....XX..', '..XXX..XXX..', '.XXXXXXXXXX.', '..X..XX..X..', '.....XX.....'],
    upgrade: ['..x.x..x.x..', '.XXXXXXXXXX.', '.X........X.', '.X...hh...X.', '.X..hhhh..X.', '.X.hhhhhh.X.', '.X...hh...X.', '.X...hh...X.', '.X...hh...X.', '.X........X.', '.XXXXXXXXXX.', '..x.x..x.x..'],
    wallpaper: ['............', '.XXXXXXXXXX.', '.X........X.', '.X.....hh.X.', '.X.....hh.X.', '.X........X.', '.X..x.....X.', '.X.xxx.xx.X.', '.XxxxxxxxxX.', '.XXXXXXXXXX.', '............', '............'],
    infect: ['....X....', '.X.XXX.X.', '..XXXXX..', '.XXoXoXX.', 'XXXXXXXXX', '.XoXXXoX.', '..XoooX..', '.X.XXX.X.', '....X....'],
    heart: ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'],
    floppy: ['XXXXXX.', 'X.hh.XX', 'X.hh..X', 'XXXXXXX', 'X.....X', 'X.xxx.X', 'XXXXXXX'],
    speaker: ['...X...', '..XX.X.', 'XXXX..X', 'XXXX..X', 'XXXX..X', '..XX.X.', '...X...'],
    muted: ['...X...', '..XX...', 'XXXX.X.', 'XXXX..X', 'XXXX.X.', '..XX...', '...X...'],
    pause: ['XX.XX', 'XX.XX', 'XX.XX', 'XX.XX', 'XX.XX', 'XX.XX', 'XX.XX'],
    crown: ['X..X..X', 'XX.X.XX', 'XXXXXXX', 'XhXhXhX', 'XXXXXXX'],
    eye: ['..XXX..', '.X...X.', 'X..X..X', '.X...X.', '..XXX..'],
    bat: ['XXXXXXXX.', 'X......XX', 'X......XX', 'X......XX', 'XXXXXXXX.'],
    tri: ['X...', 'XX..', 'XXX.', 'XXXX', 'XXX.', 'XX..', 'X...'],
    cup: ['.h.h...', '..h.h..', 'XXXXX..', 'XXXXXXX', 'XXXXX.X', 'XXXXXXX', '.XXX...'],
    paper: ['XXXX.', 'XooXX', 'XXXXX', 'XooXX', 'XXXXX'],
    home: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '.X...X.', '.X.X.X.', '.X.X.X.'],
    star: ['.X.', 'XXX', '.X.'],
    beamI: ['............', '............', '............', 'X..........X', 'XX........XX', 'XXX.X..X.XXX', 'XX........XX', 'X..........X', '............', '............', '............', '............'],
  };
  // ───────────────────────── Narzędzia ─────────────────────────
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => Math.floor(rand(a, b + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const inBoard = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
  const cheb = (r1, c1, r2, c2) => Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2));

  // ───────────────────────── Zapis ─────────────────────────
  const SAVE_KEY = 'wirusik.proto.v1';
  let save = { best: 0, wallet: 0, upg: {}, muted: false };
  try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* brak zapisu */ }
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* tryb prywatny */ } };
  const lvl = id => save.upg[id] || 0;
  const upgVal = id => UPG.find(u => u.id === id).vals[lvl(id)];

  // ───────────────────────── Audio (syntezowane) ─────────────────────────
  let actx = null;
  function ensureAudio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === 'suspended') actx.resume();
  }
  function tone(f, dur, type = 'square', vol = 0.05, slide = 0, delay = 0) {
    if (!actx || save.muted) return;
    const t = actx.currentTime + delay;
    const o = actx.createOscillator(), gn = actx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn).connect(actx.destination); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur, vol = 0.05, freq = 1200, delay = 0) {
    if (!actx || save.muted) return;
    const t = actx.currentTime + delay;
    const len = Math.floor(actx.sampleRate * dur);
    const buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = actx.createBufferSource(); src.buffer = buf;
    const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 0.8;
    const gn = actx.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(gn).connect(actx.destination); src.start(t);
  }
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  const SFX = {
    jump: () => tone(380 + rand(-25, 25), 0.09, 'sine', 0.08, 320),
    land: () => tone(170, 0.07, 'sine', 0.07, -70),
    infect: () => { tone(620, 0.04, 'square', 0.03); tone(930, 0.05, 'square', 0.025, 0, 0.03); },
    pick: n => tone(880 * Math.pow(2, SCALE[Math.min(n, SCALE.length - 1)] / 12), 0.08, 'square', 0.03),
    gold: () => { tone(1320, 0.1, 'triangle', 0.05); tone(1760, 0.14, 'triangle', 0.04, 0, 0.06); },
    bonk: () => tone(140, 0.08, 'square', 0.05, -40),
    shield: () => { noise(0.15, 0.05, 3000); tone(220, 0.3, 'sawtooth', 0.04, 440); },
    block: () => { noise(0.25, 0.08, 5000); tone(900, 0.12, 'square', 0.04, -600); },
    flash: () => { noise(0.05, 0.08, 6000); noise(0.12, 0.05, 2500, 0.05); tone(2400, 0.15, 'sine', 0.04); },
    music: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.25, 'triangle', 0.035, 0, i * 0.03)); tone(80, 0.3, 'sine', 0.09, -30); },
    notif: () => { tone(988, 0.12, 'sine', 0.06); tone(784, 0.18, 'sine', 0.06, 0, 0.12); },
    wifi: () => [600, 800, 1000].forEach((f, i) => tone(f, 0.08, 'sine', 0.04, 200, i * 0.07)),
    update: () => [392, 523, 659].forEach((f, i) => tone(f, 0.1, 'sine', 0.05, 0, i * 0.08)),
    risk: () => { noise(0.15, 0.04, 1800); tone(1046, 0.08, 'square', 0.04); tone(1568, 0.2, 'square', 0.04, 0, 0.07); },
    trash: () => { noise(0.2, 0.06, 900); tone(300, 0.35, 'sine', 0.06, -200); },
    aim: () => tone(300, 0.5, 'sawtooth', 0.025, 600),
    beep: () => tone(1400, 0.05, 'square', 0.03),
    zap: () => { noise(0.3, 0.1, 2500); tone(1200, 0.3, 'sawtooth', 0.05, -1000); },
    hit: () => { noise(0.2, 0.1, 800); tone(700, 0.25, 'square', 0.06, -500); },
    tick: hi => tone(hi ? 900 : 420, 0.03, 'square', 0.02),
    phase: () => [196, 247, 294, 392].forEach((f, i) => tone(f, 0.2, 'sawtooth', 0.035, 0, i * 0.1)),
    over: () => [523, 392, 262, 131].forEach((f, i) => tone(f, 0.22, 'square', 0.04, -20, i * 0.14)),
    ui: () => tone(660, 0.04, 'sine', 0.05),
    buy: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.1, 'square', 0.035, 0, i * 0.06)),
    combo: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.12, 'triangle', 0.04, 0, i * 0.05)),
  };
  const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* brak */ } };


  // ───────────────────────── Bufor pikseli ─────────────────────────
  const cv = document.getElementById('game');
  const out = cv.getContext('2d');
  const lc = document.createElement('canvas'); lc.width = LW; lc.height = LH;
  const lctx = lc.getContext('2d');
  const fb = lctx.createImageData(LW, LH);
  const px = new Uint32Array(fb.data.buffer);
  let pxScale = 3, dpr = 1;
  function resize() {
    dpr = window.devicePixelRatio || 1;
    // skala całkowita, jeśli marnuje mało miejsca; inaczej ułamkowa z najbliższym sąsiadem (image-rendering: pixelated)
    const kf = Math.min(window.innerWidth * dpr / LW, window.innerHeight * dpr / LH), ki = Math.floor(kf);
    const k = ki >= 1 && ki / kf >= 0.92 ? ki : kf;
    pxScale = Math.max(1, Math.ceil(k));
    cv.width = LW * pxScale; cv.height = LH * pxScale;
    cv.style.width = (LW * k / dpr) + 'px'; cv.style.height = (LH * k / dpr) + 'px';
  }
  window.addEventListener('resize', resize); resize();

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  let ox = 0, oy = 0; // przesunięcie (wstrząs)
  function pset(x, y, c) { x = (x + ox) | 0; y = (y + oy) | 0; if (x < 0 || y < 0 || x >= LW || y >= LH) return; px[y * LW + x] = c.p; }
  function pdit(x, y, c, a) { if (a >= 1) return pset(x, y, c); if (a <= 0) return; const X = (x + ox) | 0, Y = (y + oy) | 0; if (a > BAYER[((Y & 3) << 2) | (X & 3)]) pset(x, y, c); }
  function pblend(x, y, c, a) {
    x = (x + ox) | 0; y = (y + oy) | 0; if (x < 0 || y < 0 || x >= LW || y >= LH) return;
    const i = y * LW + x, v = px[i], r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255;
    px[i] = ((255 << 24) | ((b + (c.b - b) * a) << 16) | ((g + (c.g - g) * a) << 8) | (r + (c.r - r) * a)) >>> 0;
  }
  function fill(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pset(x + i, y + j, c); }
  function fillA(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pblend(x + i, y + j, c, a); }
  function fillD(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pdit(x + i, y + j, c, a); }
  function hline(x, y, w, c) { for (let i = 0; i < w; i++) pset(x + i, y, c); }
  function vline(x, y, h, c) { for (let j = 0; j < h; j++) pset(x, y + j, c); }
  function line(x0, y0, x1, y1, c, dash = 0, dashOff = 0, a = 1) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy, n = 0;
    for (;;) {
      if (!dash || (((n + dashOff) / dash) | 0) % 2 === 0) pdit(x0, y0, c, a);
      if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } n++;
    }
  }
  function circle(cx, cy, r, c, a = 1, dash = 0, off = 0) {
    const n = Math.max(8, Math.ceil(r * 7)); let last = '';
    for (let i = 0; i < n; i++) {
      if (dash && (((i + off) / dash) | 0) % 2) continue;
      const t = i / n * Math.PI * 2, x = Math.round(cx + Math.cos(t) * r), y = Math.round(cy + Math.sin(t) * r), k = x + ',' + y;
      if (k !== last) { pdit(x, y, c, a); last = k; }
    }
  }
  function disc(cx, cy, r, c, a = 1) { for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) if (x * x + y * y <= r * r + 0.3) pdit(cx + x, cy + y, c, a); }
  // maska zaokrąglonego prostokąta: 0 poza, 1 krawędź, 2 środek
  const maskCache = {};
  function rmask(w, h, r) {
    const key = w + 'x' + h + 'r' + r; if (maskCache[key]) return maskCache[key];
    const m = new Uint8Array(w * h);
    const inside = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false;
      const cx = x < r ? r - 0.5 : x >= w - r ? w - r - 0.5 : x, cy = y < r ? r - 0.5 : y >= h - r ? h - r - 0.5 : y;
      return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x, y)) m[y * w + x] = (inside(x - 1, y) && inside(x + 1, y) && inside(x, y - 1) && inside(x, y + 1)) ? 2 : 1;
    return (maskCache[key] = m);
  }
  function rbox(x, y, w, h, r, fillC, borderC, o = {}) {
    w = Math.max(1, w | 0); h |= 0; const m = rmask(w, h, r);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const v = m[j * w + i]; if (!v) continue;
      if (v === 1) { if (borderC) { if (o.dash) { const per = (i + j + (o.dashOff | 0)); if (((per / o.dash) | 0) % 2) { if (o.dash2) pset(x + i, y + j, o.dash2); continue; } } pdit(x + i, y + j, borderC, o.ba ?? 1); } }
      else if (fillC) { if (o.fa != null) pblend(x + i, y + j, fillC, o.fa); else pset(x + i, y + j, fillC); }
    }
    if (o.top && fillC) for (let i = 2; i < w - 2; i++) if (m[w + i] === 2) pset(x + i, y + 1, o.top);
    if (o.bottom && fillC) for (let i = 2; i < w - 2; i++) if (m[(h - 2) * w + i] === 2) pset(x + i, y + h - 2, o.bottom);
  }
  // sprite z maski
  function spr(name, x, y, map, o = {}) {
    const s = SPR[name]; if (!s) return; const h = s.length, w = s[0].length, sc = o.sc || 1;
    const sx = o.sx ?? 1, dw = Math.max(1, Math.round(w * sx)), off = Math.round((w - dw) / 2);
    for (let j = 0; j < h; j++) for (let i = 0; i < dw; i++) {
      const si = Math.min(w - 1, Math.floor(i / dw * w)), ch = s[j][o.flipX ? w - 1 - si : si];
      if (ch === '.') continue; const c = map[ch]; if (!c) continue;
      if (sc === 1) { if (o.a != null) pdit(x + off + i, y + j, c, o.a); else pset(x + off + i, y + j, c); }
      else fill(x + (off + i) * sc, y + j * sc, sc, sc, c);
    }
  }
  // tekst pikselowy
  function glyph(ch) {
    if (FONT[ch]) return { g: FONT[ch] };
    const d = DIA[ch]; if (d) return { g: FONT[d[0]], mark: d[1] };
    return { g: FONT['?'] };
  }
  function textW(s, sc = 1) { let w = 0; for (const ch of s.toUpperCase()) w += (glyph(ch).g[0].length + 1) * sc; return Math.max(0, w - sc); }
  function ptext(str, x, y, c, o = {}) {
    const sc = o.sc || 1, s = String(str).toUpperCase();
    let cx = Math.round(o.align === 'center' ? x - textW(s, sc) / 2 : o.align === 'right' ? x - textW(s, sc) : x);
    y = Math.round(y);
    const pts = [];
    for (const ch of s) {
      const gl = glyph(ch), g = gl.g, gw = g[0].length;
      for (let r = 0; r < 5; r++) for (let q = 0; q < gw; q++) if (g[r][q] === 'X') pts.push([cx + q * sc, y + r * sc]);
      if (gl.mark === 'ac') pts.push([cx + 2 * sc, y - 2 * sc]);
      if (gl.mark === 'dot') pts.push([cx + 1 * sc, y - 2 * sc]);
      if (gl.mark === 'og') pts.push([cx + 2 * sc, y + 5 * sc]);
      cx += (gw + 1) * sc;
    }
    if (o.outline) for (const [px2, py2] of pts) for (let dy = -1; dy <= sc; dy++) for (let dx = -1; dx <= sc; dx++) pset(px2 + dx, py2 + dy, o.outline);
    if (o.shadow) for (const [px2, py2] of pts) fill(px2 + 1, py2 + 1, sc, sc, o.shadow);
    for (const [px2, py2] of pts) { if (o.a != null) { for (let j = 0; j < sc; j++) for (let i = 0; i < sc; i++) pdit(px2 + i, py2 + j, c, o.a); } else fill(px2, py2, sc, sc, c); }
  }

  // ───────────────────────── Stan gry ─────────────────────────
  // ───────────────────────── Stan gry ─────────────────────────
  let TT = 0; // czas globalny
  let S, hero, board, bytes, parts, floats, rings, beams, popups, flyers, banners, buttons, drone;
  const dust = Array.from({ length: 22 }, () => ({ x: rand(0, W), y: rand(0, H), v: rand(4, 12), a: rand(0.3, 0.8), k: pick(['cyanD', 'violetD', 'yellowD', 'greenD', 'cyanDD']) }));

  function newTile(type) {
    return { type, app: pick(APPS), state: 'active', t: 0, press: 0, flip: 0, scorch: 0, lock: 0, deny: 0, badge: randi(1, 3), ph: Math.random() * 6.28 };
  }
  function rollType() {
    const w = PHASES[S ? S.phase : 0].w.slice();
    let trash = 0, upd = 0;
    if (board) for (const row of board) for (const t of row) { if (t.type === 'trash') trash++; if (t.type === 'update') upd++; }
    if (trash >= (S && S.phase >= 2 ? 4 : 2)) w[7] = 0;
    if (upd >= 2) w[6] = 0;
    let sum = w.reduce((a, b) => a + b, 0), x = Math.random() * sum;
    for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return TYPE_ORDER[i]; }
    return 'app';
  }
  function makeBoard() {
    board = [];
    for (let r = 0; r < ROWS; r++) { board.push([]); for (let c = 0; c < COLS; c++) board[r].push(newTile(rollType())); }
    board[5][1] = newTile('app');
  }

  function resetWorld(mode) {
    S = {
      mode, phase: 0, score: 0, shown: 0, raw: 0, mult: 1, streak: 0, comboT: 0, comboBreak: 0, bestMult: 1,
      scan: 0, scanFlash: 0, tickT: 0, byteT: 0.5, popT: rand(10, 14), fullT: 55, hitstop: 0, glitch: 0, glitchCol: C.red,
      shake: 0, flash: 0, hurtV: 0, time: 0, pickChain: 0, pickT: 0, install: null, revived: false, deathT: 0,
      reviveT: 0, adT: 0, overT: 0, gain: 0, doubled: false, toast: null, phaseBanner: 0, stats: { tiles: 0, dodges: 0, flashes: 0 },
      demoT: 0.8, scoreBump: 0, clockGl: { t: 2, i: -1, ch: '', dur: 0 }, newBest: false, prev: 'menu', spawnT: 0.5,
    };
    board = null; makeBoard();
    hero = {
      r: 5, c: 1, x: tileX(1), y: tileY(5), fx: 0, fy: 0, tx: 0, ty: 0, jt: 0, jd: 0.2, jumping: false, queue: null,
      dir: { x: 0, y: -1 }, look: { x: 0, y: 0 }, lookT: { x: 0, y: 0 }, lookTimer: 0, blink: 0, blinkT: 2, landT: 9,
      inv: 0, shield: 0, shieldMax: 4, speed: 0, slow: 0, magnet: 0, hp: 3, hitT: 0, starT: 0, alive: true, nope: 0,
    };
    bytes = []; parts = []; floats = []; rings = []; beams = []; popups = []; flyers = []; banners = []; buttons = [];
    drone = { x: W / 2, y: 104, tx: W / 2, ty: 104, stun: 0, vx: 0 };
  }

  // ───────────────────────── Efekty pomocnicze ─────────────────────────
  function float(str, color, size = 18, x = hero.x, y = hero.y - 38) {
    const recent = floats.filter(f => f.t < 0.25 && Math.abs(f.x0 - x) < 60).length;
    floats.push({ str, color, size, x, x0: x, y: y + recent * 22, t: 0, dur: 0.95 });
  }
  function burst(x, y, color, n = 12, sp = 160, size = 4, life = 0.5, grav = 200) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(sp * 0.3, sp);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color, size: rand(size * 0.6, size), grav });
    }
  }
  function ring(x, y, color, r1 = 40, dur = 0.4, width = 3, r0 = 6, delay = 0) { rings.push({ x, y, color, r0, r1, t: -delay, dur, width }); }
  function glitch(color, amt = 0.18) { S.glitch = Math.max(S.glitch, amt); S.glitchCol = color; }
  function shake(a) { S.shake = Math.max(S.shake, a); }
  function toast(str) { S.toast = { str, t: 0 }; }

  // ───────────────────────── Punkty i combo ─────────────────────────
  function addScore(base, showFloat = true, color = C.cyan, fx, fy) {
    const v = base * S.mult;
    S.score += v; S.raw += base; S.scoreBump = 0.15;
    if (showFloat) float('+' + v, base >= 50 ? C.yellow : color, base >= 50 ? 20 : 17, fx, fy);
    const np = PHASES.reduce((p, ph, i) => (S.score >= ph.score ? i : p), 0);
    if (np > S.phase) { S.phase = np; S.phaseBanner = 2.2; SFX.phase(); buzz([30, 40, 30]); glitch(C.red, 0.25); }
  }
  function addCombo(n = 1) {
    S.streak = S.comboT > 0 ? S.streak + n : n;
    S.comboT = 1.6;
    const m = Math.min(10, 1 + Math.floor(S.streak / 5));
    if (m > S.mult) {
      if (m === 5 || m === 10) {
        float(m === 10 ? 'MAX COMBO!' : 'COMBO ×5!', m === 10 ? C.yellow : C.violet, 20);
        ring(W / 2, H / 2, C.violet, 520, 0.6, 6, 20); SFX.combo(); buzz([15, 30, 15]);
      }
    }
    S.mult = m; S.bestMult = Math.max(S.bestMult, m);
  }
  function breakCombo() {
    if (S.mult > 1) { S.comboBreak = 0.35; burst(W / 2, 48, C.violet, 10, 90, 3, 0.4, 300); tone(500, 0.2, 'triangle', 0.03, -300); }
    S.mult = 1; S.streak = 0; S.comboT = 0;
  }

  // ───────────────────────── Bajty ─────────────────────────
  function spawnByte(x, y, gold = Math.random() < 0.08, from) {
    const b = { x, y, tx: x, ty: y, sx: x, sy: y, ft: 0, fd: 0, life: 6, gold, rot: rand(0, 6), bob: rand(0, 6) };
    if (from) { b.sx = b.x = from.x; b.sy = b.y = from.y; b.fd = from.d || 0.5; }
    bytes.push(b); return b;
  }
  function randomBoardPoint(nearX, nearY, rMin, rMax) {
    for (let i = 0; i < 10; i++) {
      const a = rand(0, Math.PI * 2), d = rand(rMin, rMax);
      const x = nearX + Math.cos(a) * d, y = nearY + Math.sin(a) * d;
      if (x > BX + 10 && x < BX + BW - 10 && y > BY + 10 && y < BY + BH - 10) return { x, y };
    }
    return { x: clamp(nearX, BX + 20, BX + BW - 20), y: clamp(nearY, BY + 20, BY + BH - 20) };
  }
  function collectByte(b) {
    const base = b.gold ? 50 : 10;
    addScore(base, b.gold, C.cyan, b.x, b.y - 20);
    S.pickChain = S.pickT > 0 ? S.pickChain + 1 : 0; S.pickT = 0.7;
    if (b.gold) { SFX.gold(); buzz(10); hero.starT = 0.3; } else SFX.pick(S.pickChain);
    flyers.push({ x0: b.x, y0: b.y, t: 0, dur: 0.38, gold: b.gold });
    burst(b.x, b.y, b.gold ? C.yellow : C.cyan, 6, 90, 3, 0.3, 0);
  }

  // ───────────────────────── Plansza ─────────────────────────
  const tileAt = (r, c) => board[r][c];
  function isBlocked(r, c) {
    if (!inBoard(r, c)) return true;
    if (board[r][c].lock > 0) return true;
    return popups.some(p => r >= p.r && r < p.r + p.h && c >= p.c && c < p.c + p.w);
  }
  function refreshTile(t, keepType) {
    if (!keepType) t.type = rollType();
    t.app = pick(APPS); t.badge = randi(1, 3); t.state = 'active'; t.t = 0; t.flip = 0.22;
  }
  function graceBattery() {
    const cand = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = board[r][c];
      if (t.type === 'app' && t.state === 'active' && !t.lock && cheb(r, c, hero.r, hero.c) <= 2 && !(r === hero.r && c === hero.c)) cand.push(t);
    }
    if (cand.length) { const t = pick(cand); t.type = 'battery'; refreshTile(t, true); }
  }

  // ───────────────────────── Ruch bohatera ─────────────────────────
  function jumpDuration() { let d = 0.2; if (hero.speed > 0) d = 0.13; if (hero.slow > 0) d = 0.34; return d; }
  function requestMove(r, c) {
    if (!hero.alive) return;
    const fromR = hero.r, fromC = hero.c;
    if (hero.jumping) {
      if (cheb(r, c, fromR, fromC) === 1 && !isBlocked(r, c)) hero.queue = { r, c };
      return;
    }
    if (!inBoard(r, c) || (r === fromR && c === fromC)) return;
    if (cheb(r, c, fromR, fromC) !== 1 || isBlocked(r, c)) {
      hero.nope = 0.3; SFX.bonk(); if (inBoard(r, c)) board[r][c].deny = 0.3; return;
    }
    startJump(r, c);
  }
  function startJump(r, c) {
    // ucieczka z Aktualizacji
    if (S.install && S.install.r === hero.r && S.install.c === hero.c && S.mode === 'play') {
      if (S.install.t < 1.5) {
        const big = S.install.scanner;
        addCombo(2); addScore(big ? 400 : 250, false);
        float(`+${(big ? 400 : 250) * S.mult} RYZYKO!`, C.orange, 19);
        SFX.risk(); glitch(C.orange, 0.15); buzz([10, 20, 10]);
      }
      S.install = null;
    }
    hero.fx = hero.x; hero.fy = hero.y; hero.tx = tileX(c); hero.ty = tileY(r);
    const dx = hero.tx - hero.fx, dy = hero.ty - hero.fy, l = Math.hypot(dx, dy) || 1;
    hero.dir = { x: dx / l, y: dy / l };
    hero.r = r; hero.c = c; hero.jt = 0; hero.jd = jumpDuration(); hero.jumping = true;
    if (S.mode === 'play') { SFX.jump(); buzz(6); }
    ring(hero.fx, hero.fy, C.cyan, 26, 0.25, 2);
  }
  function land() {
    hero.jumping = false; hero.landT = 0; hero.x = hero.tx; hero.y = hero.ty;
    const t = tileAt(hero.r, hero.c);
    const col = t.type === 'app' ? t.app.hex : TYPE_COLOR[t.type];
    ring(hero.x, hero.y, col, 44, 0.35, 3, 14);
    if (S.mode === 'play') SFX.land();
    onLand(t);
    if (hero.queue) {
      const q = hero.queue; hero.queue = null;
      if (cheb(q.r, q.c, hero.r, hero.c) === 1 && !isBlocked(q.r, q.c)) startJump(q.r, q.c);
    }
  }
  function onLand(t) {
    if (t.state !== 'active') return;
    t.state = 'infected'; t.t = 2.5; t.press = 0.25;
    const demo = S.mode !== 'play';
    burst(hero.x, hero.y, C.cyan, 8, 120, 3, 0.35, 120);
    if (demo) return;
    S.stats.tiles++;
    addCombo(1);
    SFX.infect();
    const x = tileX(hero.c), y = tileY(hero.r);
    switch (t.type) {
      case 'app': addScore(10); break;
      case 'battery':
        addScore(20); hero.shieldMax = hero.shield = upgVal('battery');
        float('TARCZA!', C.green, 20); SFX.shield(); glitch(C.green); buzz([10, 30, 10]); hero.starT = 0.3;
        burst(x, y, C.green, 16, 180, 4, 0.5, 0); break;
      case 'camera': {
        addScore(20); S.flash = 1; drone.stun = upgVal('camera'); S.stats.flashes++;
        const pending = beams.filter(b => b.phase !== 'fire').length;
        beams = beams.filter(b => b.phase === 'fire');
        float('FLESZ!', C.sky, 20); SFX.flash(); glitch(C.sky); buzz([10, 30, 10]);
        if (pending) { addScore(50); tone(200, 0.4, 'sine', 0.05, -120); }
        break;
      }
      case 'music': {
        addScore(20); hero.speed = upgVal('music'); hero.slow = 0;
        for (let i = 0; i < 2; i++) ring(x, y, C.violet, STEP * 2.1, 0.5, 3, 10, i * 0.12);
        const near = bytes.filter(b => b.fd === 0 && dist(b.x, b.y, x, y) < STEP * 2.1);
        for (const b of near) {
          bytes.splice(bytes.indexOf(b), 1);
          for (let k = 0; k < 2; k++) {
            const p = randomBoardPoint(b.x, b.y, 30, 80);
            const nb = spawnByte(p.x, p.y, false, { x: b.x, y: b.y, d: 0.45 }); nb.sx = b.x; nb.sy = b.y;
          }
        }
        float('PRZYŚPIESZENIE!', C.violet, 18); SFX.music(); glitch(C.violet); buzz([10, 30, 10]); hero.starT = 0.3;
        break;
      }
      case 'notif': {
        addScore(20); addCombo(1);
        const n = upgVal('notif') + randi(-1, 1);
        for (let i = 0; i < n; i++) {
          const p = randomBoardPoint(x, y, 40, STEP * 1.3);
          spawnByte(p.x, p.y, lvl('notif') >= 5 ? Math.random() < 0.25 : Math.random() < 0.06, { x, y, d: rand(0.4, 0.6) });
        }
        banners.push({ x, y: y - T * 0.75, str: pick(NOTIF_TEXTS), t: 0 });
        float('PING! +COMBO', C.yellow, 18); SFX.notif(); glitch(C.yellow, 0.12); buzz([10, 30, 10]); break;
      }
      case 'wifi':
        addScore(20); hero.magnet = 5;
        float('MAGNES!', C.blue, 20); SFX.wifi(); glitch(C.blue, 0.12); buzz([10, 30, 10]); break;
      case 'update': {
        addScore(20, false); const scanner = S.phase >= 2 && Math.random() < 0.5;
        S.install = { r: hero.r, c: hero.c, t: 0, scanner };
        S.scan = Math.min(0.99, S.scan + (scanner ? 0.3 : 0.2)); S.scanFlash = 0.4;
        float('INSTALOWANIE…', C.orange, 16); SFX.update(); buzz(20); break;
      }
      case 'trash':
        if (hero.shield > 0) { hero.shield = 0; float('BLOK!', C.green, 20); SFX.block(); burst(x, y, C.green, 18, 200, 5, 0.6, 0); }
        else {
          hero.slow = upgVal('trash'); hero.speed = 0;
          float('SPOWOLNIENIE!', '#9aa7b8', 18); SFX.trash(); buzz(60); glitch('#6b7a8f', 0.12);
          burst(x, y, '#d8d8c8', 8, 80, 5, 0.7, 260);
        }
        breakCombo(); break;
    }
  }

  // ───────────────────────── Antywirus ─────────────────────────
  function inBeam(b, r, c) {
    switch (b.kind) {
      case 'row': return r === b.idx;
      case 'col': return c === b.idx;
      case 'd1': return c - r === b.idx;
      case 'd2': return c + r === b.idx;
      case 'full': return !b.safe.has(r * COLS + c);
    }
    return false;
  }
  function beamLine(b) {
    if (b.kind === 'row') { const y = tileY(b.idx); return [0, y, W, y]; }
    if (b.kind === 'col') { const x = tileX(b.idx); return [x, BY - 26, x, BY + BH + 26]; }
    const cells = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (inBeam(b, r, c)) cells.push([r, c]);
    cells.sort((a, z) => a[0] - z[0]);
    const a = cells[0], z = cells[cells.length - 1];
    const dx = Math.sign(z[1] - a[1]) || (b.kind === 'd1' ? 1 : -1), e = STEP * 0.75;
    return [tileX(a[1]) - dx * e, tileY(a[0]) - e, tileX(z[1]) + dx * e, tileY(z[0]) + e];
  }
  function makeBeam(kind, idx, aim, warn, delay = 0) {
    return { kind, idx, aim, warn: Math.max(0.35, warn), fire: 0.35, t: 0, delay, phase: 'aim', fired: false, safe: null };
  }
  const nearLine = (v, max) => (Math.random() < 0.6 ? clamp(v + randi(-1, 1), 0, max) : randi(0, max));
  function launchAttack() {
    const p = S.phase, ph = PHASES[p];
    const opts = ['single', 'single'];
    if (p >= 1) opts.push('fast', 'double');
    if (p >= 2) opts.push('diag', 'cross');
    if (p >= 3) opts.push('sweep');
    if (p >= 4) opts.push('target', 'target');
    const o = pick(opts);
    const A = ph.aim, Wn = ph.warn;
    const line = () => (Math.random() < 0.5 ? ['row', nearLine(hero.r, ROWS - 1)] : ['col', nearLine(hero.c, COLS - 1)]);
    switch (o) {
      case 'single': { const [k, i] = line(); beams.push(makeBeam(k, i, A, Wn)); break; }
      case 'fast': { const [k, i] = line(); beams.push(makeBeam(k, i, A * 0.75, Wn * 0.75)); break; }
      case 'double': {
        const k = Math.random() < 0.5 ? 'row' : 'col', max = k === 'row' ? ROWS - 1 : COLS - 1;
        const i1 = nearLine(k === 'row' ? hero.r : hero.c, max); let i2 = randi(0, max); while (i2 === i1) i2 = randi(0, max);
        beams.push(makeBeam(k, i1, A, Wn), makeBeam(k, i2, A, Wn)); break;
      }
      case 'diag': {
        const k = Math.random() < 0.5 ? 'd1' : 'd2';
        const idx = Math.random() < 0.5 ? (k === 'd1' ? hero.c - hero.r : hero.c + hero.r) : (k === 'd1' ? randi(-4, 2) : randi(1, 7));
        beams.push(makeBeam(k, idx, A, Wn + 0.1)); break;
      }
      case 'cross': beams.push(makeBeam('row', nearLine(hero.r, ROWS - 1), A, Wn + 0.1), makeBeam('col', nearLine(hero.c, COLS - 1), A, Wn + 0.1)); break;
      case 'sweep': {
        const k = Math.random() < 0.5 ? 'row' : 'col', max = k === 'row' ? ROWS - 3 : COLS - 3;
        const s0 = randi(0, max), rev = Math.random() < 0.5;
        for (let i = 0; i < 3; i++) beams.push(makeBeam(k, rev ? s0 + 2 - i : s0 + i, A, Wn, i * 0.45));
        break;
      }
      case 'target': beams.push(makeBeam(Math.random() < 0.5 ? 'row' : 'col', 0, A * 0.8, Wn)); { const b = beams[beams.length - 1]; b.idx = b.kind === 'row' ? hero.r : hero.c; } break;
    }
    if (p >= 2 && Math.random() < 0.35) lockTiles(randi(1, 2));
    aimDrone(beams[beams.length - 1]);
    SFX.aim(); buzz(8);
  }
  function launchFull() {
    const b = makeBeam('full', 0, 0.6, 1.4);
    const free = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!isBlocked(r, c)) free.push([r, c]);
    const near = free.filter(([r, c]) => cheb(r, c, hero.r, hero.c) <= 2 && !(r === hero.r && c === hero.c));
    b.safe = new Set();
    if (near.length) { const [r, c] = pick(near); b.safe.add(r * COLS + c); }
    while (b.safe.size < 4 && free.length) { const [r, c] = pick(free); b.safe.add(r * COLS + c); }
    beams.push(b); aimDrone(b);
    float('PEŁNY SKAN!', C.red, 20, W / 2, BY - 10); SFX.aim(); buzz([20, 40, 20]);
  }
  function aimDrone(b) {
    if (!b) return;
    if (b.kind === 'row') { drone.tx = hero.c < 2 ? W - 27 : 27; drone.ty = tileY(b.idx); }
    else if (b.kind === 'col') { drone.tx = tileX(b.idx); drone.ty = 104; }
    else if (b.kind === 'full') { drone.tx = W / 2; drone.ty = 104; }
    else { const bl = beamLine(b); drone.tx = clamp(bl[0], 30, W - 30); drone.ty = 104; }
  }
  function lockTiles(n) {
    for (let i = 0; i < n; i++) {
      const r = randi(0, ROWS - 1), c = randi(0, COLS - 1);
      if (cheb(r, c, hero.r, hero.c) === 0 || board[r][c].lock) continue;
      board[r][c].lock = 3; board[r][c].press = 0.2; tone(260, 0.08, 'square', 0.04);
    }
  }
  function spawnPopup() {
    for (let i = 0; i < 12; i++) {
      const w = 2, h = Math.random() < 0.5 ? 1 : 2, r = randi(0, ROWS - h), c = randi(0, COLS - w);
      if (hero.r >= r && hero.r < r + h && hero.c >= c && hero.c < c + w) continue;
      if (hero.jumping) continue;
      popups.push({ r, c, w, h, t: 4, in: 0 }); tone(330, 0.12, 'square', 0.05); tone(250, 0.2, 'square', 0.05, 0, 0.1); buzz(30);
      return;
    }
  }
  function onFire(b) {
    SFX.zap(); shake(b.kind === 'full' ? 10 : 5); buzz(25);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (!inBeam(b, r, c)) continue;
      const t = board[r][c]; t.scorch = 0.55;
      if (t.state === 'infected') t.t = Math.min(t.t, 0.05);
    }
    // bajty w wiązce giną
    bytes = bytes.filter(by => {
      const c = clamp(Math.round((by.x - BX - T / 2) / STEP), 0, COLS - 1), r = clamp(Math.round((by.y - BY - T / 2) / STEP), 0, ROWS - 1);
      if (by.fd === 0 && inBeam(b, r, c)) { burst(by.x, by.y, C.red, 6, 80, 3, 0.35, 0); return false; }
      return true;
    });
    // unik o włos
    if (hero.alive && !inBeam(b, hero.r, hero.c) && hero.inv <= 0 && b.kind !== 'full') {
      const near = (b.kind === 'row' && Math.abs(hero.r - b.idx) === 1) || (b.kind === 'col' && Math.abs(hero.c - b.idx) === 1);
      if (near && Math.random() < 0.6) { S.stats.dodges++; float('UNIK!', '#ffffff', 18); addScore(20, false); }
    }
    if (b.kind === 'full' && hero.alive && !inBeam(b, hero.r, hero.c)) { addScore(300, false); float('PRZETRWANO! +' + 300 * S.mult, C.green, 18); }
  }
  function hurt() {
    if (hero.inv > 0 || !hero.alive || S.mode !== 'play') return;
    if (hero.shield > 0) {
      hero.shield = 0; hero.inv = 1; float('BLOK!', C.green, 22); SFX.block(); buzz(40);
      burst(hero.x, hero.y, C.green, 22, 240, 6, 0.6, 0); glitch(C.green, 0.15); shake(4); return;
    }
    hero.hp--; hero.inv = 1.5; hero.hitT = 0.45; S.hitstop = 0.08; S.hurtV = 1;
    glitch(C.red, 0.3); shake(10); SFX.hit(); buzz([120, 60, 60]);
    float('AŁA!', C.red, 22); breakCombo();
    burst((HEART_X(hero.hp) + 3) * K, 8 * K, C.red, 12, 120, 3, 0.5, 300);
    if (hero.hp <= 0) { die(); return; }
    graceBattery();
  }
  function die() {
    hero.alive = false; S.mode = 'dying'; S.deathT = 0; beams = [];
    for (let i = 0; i < 40; i++) {
      const a = rand(0, 6.28), v = rand(30, 160);
      parts.push({ x: hero.x, y: hero.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 2.6, max: 2.6, color: pick([C.cyan, C.cyan, '#ffffff', C.violet]), size: rand(3, 6), grav: 0, freeze: true });
    }
  }
  function revive() {
    S.mode = 'play'; S.revived = true; hero.alive = true; hero.hp = 1; hero.shield = hero.shieldMax = 3; hero.inv = 1.2;
    beams = []; S.scan = 0.3; breakCombo(); parts = parts.filter(p => !p.freeze);
    float('POWRÓT!', C.green, 22); ring(hero.x, hero.y, C.cyan, 90, 0.6, 5); SFX.shield();
  }
  function gameOver() {
    S.mode = 'over'; S.overT = 0;
    S.gain = Math.round(S.raw * (1 + 0.1 * S.phase));
    save.wallet += S.gain;
    S.newBest = S.score > save.best; if (S.newBest) save.best = S.score;
    persist(); SFX.over(); buzz(S.newBest ? [40, 60, 40, 60, 120] : 80);
  }

  // ───────────────────────── Start / tryby ─────────────────────────
  function startGame() {
    ensureAudio();
    resetWorld('play');
    hero.spawn = 0.5;
    ring(hero.x, hero.y, C.cyan, 60, 0.5, 4); ring(hero.x, hero.y, C.violet, 40, 0.5, 3, 4, 0.1);
    SFX.shield();
  }
  function toMenu() { resetWorld('menu'); }

  // ───────────────────────── Aktualizacja ─────────────────────────
  function update(dt) {
    TT += dt;
    // UI timery niezależne od hitstopu
    if (S.toast) { S.toast.t += dt; if (S.toast.t > 1.8) S.toast = null; }
    S.glitch = Math.max(0, S.glitch - dt); S.shake = Math.max(0, S.shake - dt * 30);
    S.flash = Math.max(0, S.flash - dt / 0.3); S.hurtV = Math.max(0, S.hurtV - dt * 2.5);
    S.scoreBump = Math.max(0, S.scoreBump - dt); S.comboBreak = Math.max(0, S.comboBreak - dt);
    S.scanFlash = Math.max(0, S.scanFlash - dt); S.phaseBanner = Math.max(0, S.phaseBanner - dt);
    S.shown += (S.score - S.shown) * Math.min(1, dt * 10); if (Math.abs(S.score - S.shown) < 1) S.shown = S.score;
    for (const d of dust) { d.y -= d.v * dt; if (d.y < -5) { d.y = H + 5; d.x = rand(0, W); } }

    if (S.mode === 'paused' || S.mode === 'upgrades' && S.prev !== 'menu') return;
    if (S.mode === 'revive') { S.reviveT -= dt; updateParticles(dt * 0.15); if (S.reviveT <= 0) gameOver(); return; }
    if (S.mode === 'ad') { S.adT -= dt; if (S.adT <= 0) revive(); return; }
    if (S.mode === 'over') { S.overT += dt; updateParticles(dt * 0.1); return; }
    if (S.mode === 'dying') {
      S.deathT += dt; updateParticles(dt * (S.deathT < 0.4 ? 0.3 : 0.05)); updateFx(dt);
      if (S.deathT > 0.9) { if (!S.revived) { S.mode = 'revive'; S.reviveT = 5; } else gameOver(); }
      return;
    }
    if (S.hitstop > 0) { S.hitstop -= dt; return; }

    const play = S.mode === 'play';
    if (play) S.time += dt;

    // bohater
    hero.inv = Math.max(0, hero.inv - dt); hero.hitT = Math.max(0, hero.hitT - dt); hero.starT = Math.max(0, hero.starT - dt);
    hero.shield = Math.max(0, hero.shield - dt); hero.speed = Math.max(0, hero.speed - dt); hero.slow = Math.max(0, hero.slow - dt);
    hero.magnet = Math.max(0, hero.magnet - dt); hero.nope = Math.max(0, hero.nope - dt); hero.landT += dt;
    if (hero.spawn) hero.spawn = Math.max(0, hero.spawn - dt);
    hero.blinkT -= dt; if (hero.blinkT <= 0) { hero.blink = 0.13; hero.blinkT = rand(2.5, 6); } hero.blink = Math.max(0, hero.blink - dt);
    if (hero.jumping) {
      hero.jt += dt; const p = Math.min(1, hero.jt / hero.jd), e = 1 - Math.pow(1 - p, 2);
      hero.x = lerp(hero.fx, hero.tx, e); hero.y = lerp(hero.fy, hero.ty, e);
      const tc = hero.slow > 0 ? '#7f8a99' : hero.speed > 0 ? C.violet : C.cyan;
      if (Math.random() < 0.9) parts.push({ x: hero.x + rand(-6, 6), y: hero.y + rand(-6, 6), vx: rand(-10, 10), vy: rand(0, 30), life: 0.35, max: 0.35, color: tc, size: rand(3, 6), grav: 80, sq: true });
      if (p >= 1) land();
    }
    // spojrzenie
    hero.lookTimer -= dt;
    const threat = beams.some(b => b.phase !== 'fire' && b.delay <= 0);
    if (hero.jumping) hero.lookT = { x: hero.dir.x, y: hero.dir.y };
    else if (threat || dist(drone.x, drone.y, hero.x, hero.y) < 200) { const dx = drone.x - hero.x, dy = drone.y - hero.y, l = Math.hypot(dx, dy) || 1; hero.lookT = { x: dx / l, y: dy / l }; }
    else if (hero.lookTimer <= 0) { hero.lookTimer = rand(1, 2.5); hero.lookT = Math.random() < 0.35 ? { x: 0, y: 0 } : { x: rand(-1, 1), y: rand(-1, 1) }; }
    hero.look.x += (hero.lookT.x - hero.look.x) * Math.min(1, dt * 14); hero.look.y += (hero.lookT.y - hero.look.y) * Math.min(1, dt * 14);

    // demo w menu
    if (!play) {
      S.demoT -= dt;
      if (S.demoT <= 0 && !hero.jumping) {
        S.demoT = rand(0.5, 1.0);
        const opts = [];
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if ((dr || dc) && inBoard(hero.r + dr, hero.c + dc)) opts.push([hero.r + dr, hero.c + dc]);
        const fresh = opts.filter(([r, c]) => board[r][c].state === 'active');
        const [r, c] = pick(fresh.length ? fresh : opts); startJump(r, c);
      }
    }

    // kafelki
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = board[r][c];
      t.press = Math.max(0, t.press - dt); t.flip = Math.max(0, t.flip - dt); t.scorch = Math.max(0, t.scorch - dt); t.deny = Math.max(0, t.deny - dt);
      if (t.lock > 0) { t.lock -= dt; if (t.lock <= 0) { t.lock = 0; refreshTile(t); burst(tileX(c), tileY(r), C.red, 8, 90, 3, 0.4, 0); } }
      if (t.state === 'infected') {
        const standing = hero.r === r && hero.c === c && !hero.jumping;
        t.t -= dt;
        if (t.t <= 0) { if (standing) t.t = 0.4; else refreshTile(t); }
      }
    }

    // instalacja aktualizacji
    if (S.install && play) {
      S.install.t += dt;
      if (S.install.t >= 1.5) {
        const i = S.install; S.install = null;
        float('NAMIERZONO!', C.red, 18);
        beams.push(makeBeam(Math.random() < 0.5 ? 'row' : 'col', 0, 0.25, 0.45));
        const b = beams[beams.length - 1]; b.idx = b.kind === 'row' ? i.r : i.c; aimDrone(b);
        tone(1046, 0.25, 'sine', 0.06); SFX.aim();
      }
    }

    // combo
    if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) breakCombo(); }
    S.pickT = Math.max(0, S.pickT - dt);

    // bajty
    S.byteT -= dt;
    if (S.byteT <= 0) {
      S.byteT = play ? 1.2 : 1.6;
      if (bytes.length < 8) {
        const r = randi(0, ROWS - 1), c = randi(0, COLS - 1);
        if (!(r === hero.r && c === hero.c)) { const b = spawnByte(tileX(c) + rand(-14, 14), tileY(r) + rand(-14, 14)); b.pop = 0.25; }
      }
    }
    const magR = upgVal('wifi') * STEP;
    for (let i = bytes.length - 1; i >= 0; i--) {
      const b = bytes[i]; b.rot += dt * 2.2; b.bob += dt * 3; if (b.pop) b.pop = Math.max(0, b.pop - dt);
      if (b.fd > 0) {
        b.ft += dt; const p = Math.min(1, b.ft / b.fd);
        b.x = lerp(b.sx, b.tx, p); b.y = lerp(b.sy, b.ty, p) - Math.sin(Math.PI * p) * 46;
        if (p >= 1) { b.fd = 0; b.x = b.tx; b.y = b.ty; }
        continue;
      }
      if (hero.magnet > 0 && play) {
        const d = dist(b.x, b.y, hero.x, hero.y);
        if (d < magR) {
          const sp = 420 * dt, k = Math.min(1, sp / d);
          b.x += (hero.x - b.x) * k + (-(hero.y - b.y) / d) * 60 * dt; b.y += (hero.y - b.y) * k + ((hero.x - b.x) / d) * 60 * dt;
          if (Math.random() < 0.5) parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.25, max: 0.25, color: C.blue, size: 3, grav: 0, sq: true });
        }
      }
      b.life -= dt;
      if (b.life <= 0) { bytes.splice(i, 1); continue; }
      if (dist(b.x, b.y, hero.x, hero.y) < T * 0.42 && hero.alive) {
        bytes.splice(i, 1);
        if (play) collectByte(b); else burst(b.x, b.y, C.cyan, 5, 60, 3, 0.3, 0);
      }
    }

    // dron
    drone.stun = Math.max(0, drone.stun - dt);
    if (!beams.some(b => b.phase !== 'fire' || b.t < b.aim + b.warn + 0.1)) { drone.tx = W / 2 + Math.sin(TT * 0.45) * 140; drone.ty = 104 + Math.sin(TT * 1.3) * 4; }
    const prevX = drone.x;
    drone.x += (drone.tx - drone.x) * Math.min(1, dt * 4); drone.y += (drone.ty - drone.y) * Math.min(1, dt * 4);
    drone.vx = (drone.x - prevX) / Math.max(dt, 1e-3);

    if (play) {
      // pasek skanu
      if (drone.stun <= 0) {
        const ph = PHASES[S.phase];
        S.scan += dt / ph.interval;
        S.tickT -= dt;
        if (S.scan > 0.6 && S.tickT <= 0) { const hi = S.scan > 0.85; SFX.tick(hi); S.tickT = hi ? 0.33 : 1; }
        if (S.scan >= 1) { S.scan = 0; S.scanFlash = 0.15; launchAttack(); }
        if (S.phase >= 3) { S.fullT -= dt; if (S.fullT <= 0) { S.fullT = rand(55, 65); launchFull(); } }
        if (S.phase >= 1) { S.popT -= dt; if (S.popT <= 0) { S.popT = rand(10, 14); spawnPopup(); } }
      }
      // wiązki
      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        if (b.delay > 0) { b.delay -= dt; continue; }
        const prevPhase = b.phase;
        b.t += dt;
        b.phase = b.t < b.aim ? 'aim' : b.t < b.aim + b.warn ? 'warn' : 'fire';
        if (b.phase === 'warn' && prevPhase === 'aim') { SFX.beep(); buzz(6); }
        if (b.phase === 'warn') { b.bt = (b.bt || 0) - dt; if (b.bt <= 0) { b.bt = 0.14; SFX.beep(); } }
        if (b.phase === 'fire' && !b.fired) { b.fired = true; onFire(b); }
        if (b.phase === 'fire' && inBeam(b, hero.r, hero.c)) hurt();
        if (b.t > b.aim + b.warn + b.fire) beams.splice(i, 1);
      }
      // okienka błędów
      for (let i = popups.length - 1; i >= 0; i--) { const p = popups[i]; p.in = Math.min(1, p.in + dt * 6); p.t -= dt; if (p.t <= 0) popups.splice(i, 1); }
    }
    updateFx(dt);
    updateParticles(dt);
  }
  function updateFx(dt) {
    for (let i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > floats[i].dur) floats.splice(i, 1); }
    for (let i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t > rings[i].dur) rings.splice(i, 1); }
    for (let i = flyers.length - 1; i >= 0; i--) { flyers[i].t += dt; if (flyers[i].t > flyers[i].dur) { flyers.splice(i, 1); S.scoreBump = 0.15; } }
    for (let i = banners.length - 1; i >= 0; i--) { banners[i].t += dt; if (banners[i].t > 1.1) banners.splice(i, 1); }
  }
  function updateParticles(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2; p.vy *= 1 - dt * 1.2;
    }
  }


  // ───────────────────────── Rysowanie: tło ─────────────────────────
  const GRID_A = mkCol('#111720'), GRID_B = mkCol('#1A2330');
  function drawBackground() {
    px.fill(P.bg0.p);
    const off = Math.floor(TT * 2) % 10;
    for (let y = (LH + 10 - off) % 10; y < LH; y += 10) for (let x = off % 10; x < LW; x += 10) { pset(x, y, GRID_B); }
    for (let y = (LH + 10 - off) % 10; y < LH; y += 10) for (let x = 0; x < LW; x += 2) pset(x, y, GRID_A);
    // fala danych
    const wv = (TT % 14) / 2.4;
    if (wv < 1) { const y = Math.round(LH - wv * (LH + 20)); for (let j = -3; j <= 3; j++) for (let x = 0; x < LW; x++) pdit(x, y + j, P.cyanDD, 0.5 - Math.abs(j) * 0.14); }
    // zakłócenia
    if ((TT % 8.3) < 0.1) for (let i = 0; i < 3; i++) { const y = Math.floor(((Math.sin(Math.floor(TT * 30) * 7.1 + i * 13) * 0.5 + 0.5)) * LH); hline(randi(-4, 20), y, randi(30, 90), i % 2 ? P.redD : P.cyanDD); }
    for (const d of dust) pdit(L(d.x), L(d.y), P[d.k], d.a);
  }

  // ───────────────────────── Rysowanie: kafelki ─────────────────────────
  const TS = 24;
  function tileCols(t) { return t.type === 'app' ? t.app.c : TCOL[t.type]; }
  function iconKind(t) { return t.type === 'app' ? t.app.k : (t.type === 'update' && S.install && S.install.scanner && S.install.r === t.r && S.install.c === t.c) ? 'scanner' : t.type; }
  function iconMap(cols, t, anim) {
    const [m, d, h] = cols;
    const map = { X: m, x: d, h, o: P.bg0 };
    if (t && t.type === 'wifi') { const lit = Math.floor((anim * 2.5) % 4); map['3'] = lit >= 1 ? m : d; map['2'] = lit >= 2 ? m : d; map['1'] = lit >= 3 ? m : d; }
    else { map['1'] = map['2'] = map['3'] = m; }
    return map;
  }
  const GREY_MAP = { X: P.line, x: P.bg3, h: P.line, o: P.bg1, 1: P.line, 2: P.line, 3: P.line };
  function drawTile(r, c) {
    const t = board[r][c]; t.r = r; t.c = c;
    let x = L(tileX(c)) - TS / 2, y = L(tileY(r)) - TS / 2;
    const inf = t.state === 'infected', here = hero.r === r && hero.c === c && hero.alive;
    const cols = tileCols(t), special = t.type !== 'app';
    // wciśnięcie: 1 px w dół, potem odbicie
    if (t.press > 0) y += t.press > 0.15 ? 1 : (t.press > 0.07 ? -1 : 0);
    if (t.deny > 0) x += Math.sin(t.deny * 60) > 0 ? 1 : -1;
    let sx = 1; if (t.flip > 0) sx = Math.abs(Math.cos((1 - t.flip / 0.22) * Math.PI));
    const w = Math.max(2, Math.round(TS * sx)), xo = x + Math.round((TS - w) / 2);
    // obwódka osiągalnych pól
    if (S.mode === 'play' && hero.alive && !here && cheb(r, c, hero.r, hero.c) === 1 && !isBlocked(r, c) && sx === 1) {
      const e = Math.sin(TT * 5) > 0 ? 2 : 3, cc = P.grey;
      for (const [qx, qy, dx, dy] of [[x - e, y - e, 1, 1], [x + TS - 1 + e, y - e, -1, 1], [x - e, y + TS - 1 + e, 1, -1], [x + TS - 1 + e, y + TS - 1 + e, -1, -1]]) { pset(qx, qy, cc); pset(qx + dx, qy, cc); pset(qx, qy + dy, cc); }
    }
    // korpus
    const lit = Math.sin(TT * (t.type === 'update' ? 9 : 3.5) + t.ph) > -0.2;
    const border = inf ? P.bg3 : special && t.type !== 'trash' ? (lit ? cols[0] : cols[1]) : special ? cols[1] : P.line;
    rbox(xo, y, w, TS, 4, inf ? P.bg1 : P.bg2, border, { top: inf ? P.bg2 : P.bg3, bottom: P.bg1 });
    if (t.type === 'update' && !inf && !t.lock) rbox(xo, y, w, TS, 4, null, S.scan > 0.85 ? P.red : P.orange, { dash: 2, dashOff: Math.floor(TT * 10), dash2: P.black });
    if (t.type === 'trash' && !inf && Math.sin(TT * 23 + t.ph * 5) > 0.7) rbox(xo, y, w, TS, 4, null, P.olive);
    // ikona
    const ix = x + 6, iy = y + 6;
    if (inf) spr(iconKind(t), ix, iy, GREY_MAP, { sx });
    else spr(iconKind(t), ix, iy, iconMap(cols, t, TT + t.ph), { sx });
    if (t.type === 'notif' && !inf && sx > 0.8) { fill(x + 16, y + 1, 7, 7, P.red); pset(x + 16, y + 1, P.bg2); pset(x + 22, y + 1, P.bg2); pset(x + 16, y + 7, P.bg2); pset(x + 22, y + 7, P.bg2); ptext(String(t.badge), x + 18, y + 2, P.pure); }
    // infekcja
    if (inf) {
      const appear = Math.min(1, (2.5 - t.t) / 0.15), fade = t.t < 0.5 ? t.t / 0.5 : 1;
      spr('infect', x + 8, y + 8, { X: P.cyan, o: P.bg0 }, { a: appear * fade });
      if (t.t < 0.5) { const k = Math.floor(TT * 16) % 8; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pset(x + 12 + Math.round(Math.cos(a) * 9), y + 12 + Math.round(Math.sin(a) * 9), i === k ? P.cyanL : (i === (k + 7) % 8 ? P.cyan : P.cyanDD)); } }
    }
    // instalacja Aktualizacji
    if (S.install && S.install.r === r && S.install.c === c) {
      const p = Math.min(1, S.install.t / 1.5);
      fill(x + 3, y + 19, 18, 3, P.bg0); fill(x + 3, y + 19, Math.round(18 * p), 3, p > 0.7 ? P.red : P.orange);
    }
    // blokada
    if (t.lock > 0) {
      fillA(x + 1, y + 1, TS - 2, TS - 2, P.bg0, 0.8);
      rbox(x, y, TS, TS, 4, null, P.red, { dash: 2, dashOff: Math.floor(TT * 8), dash2: P.redD });
      spr('lock', ix, iy, { X: P.red, x: P.redD, o: P.bg0 });
    }
    if (t.scorch > 0) fillA(x + 1, y + 1, TS - 2, TS - 2, P.red, t.scorch * 0.7);
    if (here) { rbox(x - 1, y - 1, TS + 2, TS + 2, 5, null, P.cyan); }
  }

  // ───────────────────────── Rysowanie: bohater ─────────────────────────
  function heroMood() {
    if (hero.hitT > 0) return 'x';
    if (hero.starT > 0) return 'star';
    if (hero.slow > 0) return 'sleepy';
    if (beams.some(b => b.delay <= 0 && b.phase !== 'fire' && inBeam(b, hero.r, hero.c))) return 'scared';
    if (hero.shield > 0) return 'smug';
    return 'happy';
  }
  function drawHero(cx, cy, o = {}) {
    let R = o.R || 6.5, rx = R, ry = R, lift = 0;
    if (o.live) {
      if (hero.jumping) {
        const p = Math.min(1, hero.jt / hero.jd), k = Math.sin(Math.PI * p), ax = Math.abs(hero.dir.x), ay = Math.abs(hero.dir.y);
        rx = R * (1 + 0.22 * k * ax - 0.12 * k * ay); ry = R * (1 + 0.22 * k * ay - 0.12 * k * ax); lift = Math.round(k * 5);
      } else { const a = 0.3 * Math.exp(-hero.landT * 9) * Math.cos(hero.landT * 26); rx = R * (1 + a); ry = R * (1 - a); }
      if (hero.spawn) { const k = 1 - hero.spawn / 0.5; rx *= k; ry *= k; }
      if (hero.nope) cx += Math.sin(hero.nope * 50) > 0 ? 1 : -1;
    }
    if (rx < 1) return;
    const breathe = Math.sin(TT * 3.1) > 0.6 ? 1 : 0;
    // cień
    const sw = Math.round(R * 0.8 - lift * 0.4);
    for (let i = -sw; i <= sw; i++) pblend(cx + i, cy + Math.round(R) + 1, P.black, 0.5);
    for (let i = -sw + 2; i <= sw - 2; i++) pblend(cx + i, cy + Math.round(R) + 2, P.black, 0.3);
    cy += Math.round(R - ry) - lift - breathe * 0;
    const glitchOn = o.live && S.glitch > 0;
    const skin = o.skin || {};
    const cMain = skin.main || P.cyan, cLight = skin.light || P.cyanL, cRim = skin.rim || P.cyanD, cOut = skin.out || P.cyanDD;
    if (glitchOn) { const k = Math.ceil(S.glitch * 8); disc(cx - k, cy, R, P.red, 0.6); disc(cx + k, cy + 1, R, P.blue, 0.6); }
    // kolce
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.26 + Math.sin(TT * 1.3 + i) * 0.08, wob = Math.sin(TT * 4 + i * 1.7) * 0.4;
      const sx1 = Math.round(cx + Math.cos(a) * (rx + 0.6)), sy1 = Math.round(cy + Math.sin(a) * (ry + 0.6));
      const bx = Math.round(cx + Math.cos(a) * (rx + 2.2 + wob)), by = Math.round(cy + Math.sin(a) * (ry + 2.2 + wob));
      pset(sx1, sy1, cRim);
      fill(bx - 1, by - 1, 2, 2, cLight); pset(bx - 1, by - 1, P.pure); pset(bx, by, cRim);
    }
    // ciało
    const ins = (x, y) => (x / rx) ** 2 + (y / ry) ** 2 <= 1.0;
    const ext = Math.ceil(Math.max(rx, ry)) + 1;
    for (let y = -ext; y <= ext; y++) for (let x = -ext; x <= ext; x++) {
      if (!ins(x, y)) continue;
      const edge = !ins(x - 1, y) || !ins(x + 1, y) || !ins(x, y - 1) || !ins(x, y + 1);
      let c;
      if (edge) c = cOut;
      else { const n = (-x * 0.6 - y * 0.8) / R; c = n > 0.5 ? cLight : n > -0.35 ? cMain : cRim; }
      pset(cx + x, cy + y, c);
    }
    if (rx > 3) { pset(cx - 3, cy - 4, P.pure); pset(cx - 4, cy - 3, P.pure); }
    // twarz
    const mood = o.mood || (o.live ? heroMood() : 'happy');
    const lk = o.live ? hero.look : (o.look || { x: 0, y: 0 });
    const fx = cx + (lk.x > 0.5 ? 1 : lk.x < -0.5 ? -1 : 0), fy = cy + (lk.y > 0.6 ? 1 : lk.y < -0.6 ? -1 : 0);
    const blink = o.live && hero.blink > 0;
    const dark = P.bg0, white = P.pure;
    if (R < 5) { // mała wersja (ikony)
      pset(fx - 2, fy - 1, white); pset(fx + 2, fy - 1, white); pset(fx - 2, fy, dark); pset(fx + 2, fy, dark); pset(fx, fy + 2, dark); return;
    }
    const eyes = [fx - 3, fx + 2];
    if (mood === 'x') {
      for (const ex of [fx - 3, fx + 3]) { pset(ex - 1, fy - 3, dark); pset(ex + 1, fy - 3, dark); pset(ex, fy - 2, dark); pset(ex - 1, fy - 1, dark); pset(ex + 1, fy - 1, dark); }
      fill(fx, fy + 2, 1, 2, dark);
    } else if (mood === 'star') {
      for (const ex of [fx - 3, fx + 3]) { pset(ex, fy - 3, P.yellow); fill(ex - 1, fy - 2, 3, 1, P.yellow); pset(ex, fy - 1, P.yellow); }
      hline(fx - 1, fy + 2, 3, dark); pset(fx - 2, fy + 1, dark); pset(fx + 2, fy + 1, dark); pset(fx - 4, fy + 1, P.pink); pset(fx + 4, fy + 1, P.pink);
    } else {
      for (let k = 0; k < 2; k++) {
        const ex = eyes[k];
        if (blink) { hline(ex, fy - 1, 2, dark); continue; }
        let top = fy - 2, hgt = 3;
        if (mood === 'scared') { top = fy - 3; hgt = 4; }
        if (mood === 'sleepy' || mood === 'smug') { top = fy - 1; hgt = 2; }
        fill(ex, top, 2, hgt, white);
        const pcol = lk.x > 0.25 ? ex + 1 : lk.x < -0.25 ? ex : (k === 0 ? ex + 1 : ex);
        if (mood === 'scared') pset(pcol, top + 1 + (lk.y > 0.3 ? 1 : 0), dark);
        else if (hgt === 2) pset(pcol, top + 1, dark);
        else fill(pcol, lk.y < -0.3 ? top : top + 1, 1, 2, dark);
        if (mood === 'sleepy') hline(ex, top - 1, 2, dark);
        if (mood === 'smug') { pset(ex, top - 1 - (k === 0 ? 0 : 1), dark); pset(ex + 1, top - 1 - (k === 0 ? 1 : 0), dark); }
      }
      if (mood === 'scared') fill(fx, fy + 2, 1, 2, dark);
      else if (mood === 'sleepy') hline(fx - 1, fy + 2, 3, dark);
      else if (mood === 'smug') { hline(fx, fy + 2, 2, dark); pset(fx + 2, fy + 1, dark); pset(fx - 4, fy + 1, P.pink); pset(fx + 4, fy + 1, P.pink); }
      else { hline(fx - 1, fy + 2, 3, dark); pset(fx - 2, fy + 1, dark); pset(fx + 2, fy + 1, dark); }
    }
    // akcesoria skórek
    if (skin.glasses) { fill(fx - 4, fy - 2, 3, 2, P.black); fill(fx + 2, fy - 2, 3, 2, P.black); hline(fx - 1, fy - 2, 3, P.black); pset(fx - 4, fy - 2, P.grey); }
    if (skin.horns) { for (const s of [-1, 1]) { pset(cx + s * 3, cy - Math.round(ry) - 1, P.pink); pset(cx + s * 4, cy - Math.round(ry) - 2, P.pink); } }
    if (!o.live) return;
    // słuchawki (Muzyka)
    if (hero.speed > 0) {
      const top = cy - Math.round(ry) - 2;
      hline(cx - 4, top, 9, P.violet); pset(cx - 5, top + 1, P.violet); pset(cx + 5, top + 1, P.violet);
      fill(cx - Math.round(rx) - 2, cy - 2, 2, 4, P.violet); fill(cx + Math.round(rx) + 1, cy - 2, 2, 4, P.violet);
    }
    // przyklejony plik + kręciołek (Kosz)
    if (hero.slow > 0) {
      spr('paper', cx + 2, cy + 1, { X: P.paper, o: P.grey });
      const k = Math.floor(TT * 12) % 8; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pset(cx + Math.round(Math.cos(a) * 3), cy - Math.round(ry) - 7 + Math.round(Math.sin(a) * 3), i === k ? P.white : P.grey); }
    }
    // pot przy ostatnim życiu
    if (hero.hp === 1 && hero.alive && S.mode === 'play' && (TT % 2.4) < 0.8) { const p = (TT % 2.4) / 0.8; fill(cx + Math.round(rx) + 2, cy - 4 + Math.round(p * 5), 1, 2, P.sky); }
    // magnes
    if (hero.magnet > 0) {
      const mr = upgVal('wifi') * STEP / K; circle(cx, cy, mr, P.blue, 0.8, 3, Math.floor(TT * 10));
      vline(cx, cy - Math.round(ry) - 5, 4, P.blue); if (Math.sin(TT * 8) > 0) { pset(cx - 2, cy - Math.round(ry) - 6, P.blue); pset(cx + 2, cy - Math.round(ry) - 6, P.blue); }
    }
    if (hero.shield > 0) drawShield(cx, cy);
  }
  function drawShield(cx, cy) {
    if (hero.shield < 1 && Math.sin(TT * 40) > 0) return;
    const r = 11;
    circle(cx, cy, r, P.green); circle(cx, cy, r - 1, P.greenD, 0.5);
    for (let i = 0; i < 3; i++) { const a = TT * 3 + i * 2.1; pset(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), P.greenL); }
  }

  // ───────────────────────── Bajty, dron, wiązki ─────────────────────────
  function drawBytes() {
    for (const b of bytes) {
      if (b.life < 1.5 && b.fd === 0 && Math.sin(TT * 25) > 0) continue;
      const x = L(b.x), y = L(b.y) + (b.fd ? 0 : (Math.sin(b.bob) > 0.3 ? -1 : 0));
      if (b.fd) { const p = Math.min(1, b.ft / b.fd); hline(Math.round(L(lerp(b.sx, b.tx, p))) - 1, Math.round(L(lerp(b.sy, b.ty, p))) + 3, 3, P.black); }
      const [m, d, h] = b.gold ? [P.yellow, P.yellowD, P.yellowL] : [P.cyan, P.cyanD, P.cyanL];
      const fr = Math.floor(b.rot * 1.3) % 2;
      if (b.pop) { pset(x, y, h); continue; }
      if (b.gold) {
        if (fr) { fill(x - 2, y - 2, 5, 5, m); fill(x - 1, y - 1, 3, 3, h); hline(x - 2, y + 2, 5, d); vline(x + 2, y - 2, 5, d); }
        else { for (let i = -3; i <= 3; i++) { const w = 3 - Math.abs(i); hline(x - w, y + i, w * 2 + 1, m); } pset(x, y, P.pure); pset(x - 1, y, h); pset(x, y - 1, h); }
        if (Math.sin(TT * 7 + b.bob) > 0.8) pset(x + 4, y - 4, P.pure);
      } else {
        if (fr) { fill(x - 1, y - 1, 3, 3, m); pset(x - 1, y - 1, h); pset(x + 1, y + 1, d); }
        else { pset(x, y - 2, m); hline(x - 1, y - 1, 3, m); hline(x - 2, y, 5, m); hline(x - 1, y + 1, 3, d); pset(x, y + 2, d); pset(x, y, h); }
      }
    }
  }
  function drawDrone() {
    const x = L(drone.x), y = L(drone.y) + (Math.sin(TT * 2.4) > 0 ? 1 : 0) + (drone.stun > 0 ? 2 : 0);
    const stun = drone.stun > 0;
    const sh = stun ? (Math.sin(TT * 20) > 0 ? 1 : -1) : 0;
    // ramiona i wirniki
    for (const s of [-1, 1]) {
      hline(s < 0 ? x - 10 : x + 8, y - 3, 3, P.line);
      const bl = [5, 3, 1, 3][Math.floor(TT * 30) % 4];
      hline(x + s * 10 - Math.floor(bl / 2), y - 5, bl, P.light); pset(x + s * 10, y - 4, P.grey);
    }
    rbox(x - 7 + sh, y - 5, 15, 11, 3, mkColCache('#151A22'), stun ? P.redD : P.red, { top: P.bg3 });
    pset(x - 5 + sh, y + 3, P.redD); pset(x - 4 + sh, y + 3, P.redD); pset(x + 4 + sh, y - 3, P.redD); pset(x + 5 + sh, y - 3, P.redD);
    if (stun) {
      const k = Math.floor(TT * 14) % 8; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; pset(x + sh + Math.round(Math.cos(a) * 2.4), y + Math.round(Math.sin(a) * 2.4), i === k || i === (k + 4) % 8 ? P.sky : P.skyD); }
      for (let i = 0; i < 3; i++) { const a = TT * 4 + i * 2.1; spr('star', x - 1 + Math.round(Math.cos(a) * 11), y - 9 + Math.round(Math.sin(a) * 2), { X: P.yellow }); }
    } else {
      disc(x, y, 3, P.redD); disc(x, y, 2, P.red);
      const dx = hero.x / K - x, dy = hero.y / K - y, l = Math.hypot(dx, dy) || 1;
      const aiming = beams.some(b => b.delay <= 0 && b.phase !== 'fire');
      const ex = x + Math.round(dx / l * 1.2), ey = y + Math.round(dy / l * 1.2);
      pset(ex, ey, P.pure); if (!aiming || Math.sin(TT * 30) > 0) pset(ex - 1, ey - 1, P.redL);
      if (aiming) for (let i = 0; i < 4; i++) pdit(x + randi(-4, 4), y + randi(-4, 4), P.redL, 0.5);
    }
  }
  const _cc = {}; function mkColCache(h) { return _cc[h] || (_cc[h] = mkCol(h)); }
  function beamLineL(b) { const [a, c, d, e] = beamLine(b); return [a / K, c / K, d / K, e / K]; }
  function drawTri(x, y, dir, c) { // dir: 'r','l','d','u'
    const s = SPR.tri; for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) {
      if (s[j][i] !== 'X') continue;
      if (dir === 'r') pset(x + i, y + j - 3, c); else if (dir === 'l') pset(x - i, y + j - 3, c);
      else if (dir === 'd') pset(x + j - 3, y + i, c); else pset(x + j - 3, y - i, c);
    }
  }
  function drawBeams(under) {
    for (const b of beams) {
      if (b.delay > 0) continue;
      const pulse = Math.sin(TT * 22) > 0;
      if (under) {
        const k = b.phase === 'aim' ? 0.15 + b.t / b.aim * 0.15 : b.phase === 'warn' ? 0.3 + (b.t - b.aim) / b.warn * 0.35 : 0;
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          const x = L(tileX(c)) - TS / 2, y = L(tileY(r)) - TS / 2;
          if (b.kind === 'full' && b.safe.has(r * COLS + c) && b.phase !== 'fire') {
            rbox(x - 2, y - 2, TS + 4, TS + 4, 6, null, P.green); rbox(x - 1, y - 1, TS + 2, TS + 2, 5, null, P.greenD);
            fill(x + 17, y - 3, 8, 8, P.green);
            const ck = [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1]]; for (const [i, j] of ck) pset(x + 18 + i, y - 2 + j, P.bg0);
          } else if (inBeam(b, r, c) && b.phase !== 'fire') fillA(x + 1, y + 1, TS - 2, TS - 2, P.red, k * (pulse ? 0.75 : 0.6));
        }
        continue;
      }
      if (b.kind === 'full') {
        if (b.phase === 'fire') {
          const f = 1 - (b.t - b.aim - b.warn) / b.fire;
          for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (inBeam(b, r, c)) { const x = L(tileX(c)) - TS / 2, y = L(tileY(r)) - TS / 2; fillD(x - 1, y - 1, TS + 2, TS + 2, Math.random() < 0.5 ? P.redL : P.red, f); }
        }
        continue;
      }
      const [x1, y1, x2, y2] = beamLineL(b);
      if (b.phase !== 'fire') {
        const k = b.phase === 'aim' ? 0.6 : 1, thick = b.kind === 'd1' || b.kind === 'd2' || (b.phase === 'warn' && (b.t - b.aim) / b.warn > 0.5) ? 2 : 1;
        const off = Math.floor(TT * 20);
        for (let tq = 0; tq < thick; tq++) {
          const ddx = b.kind === 'row' ? 0 : 1, ddy = b.kind === 'row' ? 1 : 0;
          line(x1 + ddx * tq, y1 + ddy * tq, x2 + ddx * tq, y2 + ddy * tq, pulse ? P.red : P.redD, 4, off, k);
        }
        const mc = pulse ? P.red : P.redD;
        if (b.kind === 'row') { drawTri(1, Math.round(y1), 'r', mc); drawTri(LW - 2, Math.round(y1), 'l', mc); }
        else if (b.kind === 'col') { drawTri(Math.round(x1), L(BY) - 9, 'd', mc); drawTri(Math.round(x1), L(BY + BH) + 8, 'u', mc); }
        else { for (const [qx, qy] of [[x1, y1], [x2, y2]]) { const ex = clamp(Math.round(qx), 2, LW - 3), ey = Math.round(qy); fill(ex - 1, ey - 1, 3, 3, mc); pset(ex, ey - 2, mc); pset(ex, ey + 2, mc); pset(ex - 2, ey, mc); pset(ex + 2, ey, mc); } }
      } else {
        const f = 1 - (b.t - b.aim - b.warn) / b.fire, half = Math.max(2, Math.round(11 * (0.55 + 0.45 * f)));
        const flick = Math.random() < 0.3 ? 1 : 0;
        const vx = x2 - x1, vy = y2 - y1, len = Math.hypot(vx, vy), ux = vx / len, uy = vy / len;
        const minX = Math.floor(Math.min(x1, x2) - half - 1), maxX = Math.ceil(Math.max(x1, x2) + half + 1);
        const minY = Math.floor(Math.min(y1, y2) - half - 1), maxY = Math.ceil(Math.max(y1, y2) + half + 1);
        for (let y = Math.max(0, minY); y <= Math.min(LH - 1, maxY); y++) for (let x = Math.max(0, minX); x <= Math.min(LW - 1, maxX); x++) {
          const rx = x - x1, ry = y - y1, along = rx * ux + ry * uy; if (along < -1 || along > len + 1) continue;
          const d = Math.abs(rx * uy - ry * ux);
          if (d <= 1.2 + flick) pset(x, y, P.pure);
          else if (d <= half * 0.4) pset(x, y, P.redL);
          else if (d <= half * 0.75) pset(x, y, P.red);
          else if (d <= half) pdit(x, y, P.redD, 0.8);
          else if (d <= half + 2) pdit(x, y, P.red, 0.25);
        }
        if (Math.random() < 0.9) { const p = Math.random(); parts.push({ x: lerp(x1, x2, p) * K, y: lerp(y1, y2, p) * K, vx: rand(-150, 150), vy: rand(-150, 150), life: 0.25, max: 0.25, color: pick([HEX.pure, HEX.red, HEX.redL]), size: 3, grav: 0 }); }
      }
    }
  }
  function drawPopups() {
    for (const p of popups) {
      const x = L(BX + p.c * STEP) - 2, y = L(BY + p.r * STEP) - 2, w = p.w * TS + (p.w - 1) * 6 + 4, h = p.h * TS + (p.h - 1) * 6 + 4;
      if (p.in < 1) { const k = p.in; fill(x + Math.round(w / 2 * (1 - k)), y + Math.round(h / 2 * (1 - k)), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), P.light); continue; }
      if (p.t < 0.25 && Math.sin(TT * 40) > 0) continue;
      fillA(x + 2, y + 2, w, h, P.black, 0.6);
      fill(x, y, w, h, P.bg3); fill(x + 1, y + 1, w - 2, h - 2, P.bg2);
      fill(x + 1, y + 1, w - 2, 8, P.orangeD); hline(x + 1, y + 1, w - 2, P.orange);
      ptext('!', x + 3, y + 3, P.yellow); ptext('BŁĄD', x + 7, y + 3, P.white);
      ptext('×', x + w - 5, y + 3, P.orangeL);
      if (p.h > 1) { ptext('SYSTEMU', x + 4, y + 12, P.light); ptext('WIRUSIK.EXE', x + w / 2, y + 22, P.grey, { align: 'center' }); ptext('NIE ODPOWIADA', x + w / 2, y + 30, P.grey, { align: 'center' }); ptext(Math.ceil(p.t) + 'S', x + 4, y + h - 9, P.grey); }
      else ptext('SYSTEMU', x + 4, y + h - 9, P.light);
      const bx = x + w - 17, by = y + h - 11;
      fill(bx, by, 14, 9, P.blueD); fill(bx, by, 14, 8, P.blue); ptext('OK', bx + 7, by + 2, P.bg0, { align: 'center' });
      buttons.push({ x: bx - 3, y: by - 3, w: 20, h: 15, id: 'popup', p });
    }
  }

  // ───────────────────────── Efekty ─────────────────────────
  function drawFx() {
    for (const rg of rings) {
      if (rg.t < 0) continue;
      const p = rg.t / rg.dur, r = L(lerp(rg.r0, rg.r1, 1 - Math.pow(1 - p, 2)));
      circle(L(rg.x), L(rg.y), r, mkColCache(rg.color), 1 - p);
      if (rg.width >= 4) circle(L(rg.x), L(rg.y), r - 1, mkColCache(rg.color), (1 - p) * 0.6);
    }
    for (const p of parts) {
      const a = Math.min(1, p.life / p.max * 1.5), s = Math.max(1, Math.round((p.sq ? p.size * (p.life / p.max) : p.size) / K));
      const c = mkColCache(p.color); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) pdit(L(p.x) + i, L(p.y) + j, c, a);
    }
    for (const f of flyers) {
      const p = f.t / f.dur, e = p * p, x = lerp(L(f.x0), LW / 2, e), y = lerp(L(f.y0), 8, e) - Math.sin(p * Math.PI) * 12;
      fill(Math.round(x) - 1, Math.round(y) - 1, 2, 2, f.gold ? P.yellow : P.cyan);
    }
    for (const b of banners) {
      if (b.t > 0.95 && Math.sin(TT * 40) > 0) continue;
      const w = textW(b.str) + 14, x = clamp(L(b.x) - Math.round(w / 2), 2, LW - w - 2), y = L(b.y) - 6 - (b.t < 0.1 ? 2 : 0);
      fillA(x + 1, y + 1, w, 11, P.black, 0.6);
      fill(x, y, w, 11, P.bg3); fill(x + 1, y + 1, w - 2, 9, P.bg2); fill(x + 3, y + 3, 5, 5, P.yellow); pset(x + 3, y + 3, P.bg2); pset(x + 7, y + 3, P.bg2); pset(x + 3, y + 7, P.bg2); pset(x + 7, y + 7, P.bg2);
      ptext(b.str, x + 10, y + 3, P.white);
    }
    for (const f of floats) {
      const p = f.t / f.dur, a = p > 0.75 ? 1 - (p - 0.75) / 0.25 : 1;
      const sc = f.size >= 20 ? 2 : 1;
      const yy = L(f.y) - Math.round(p * 14) - (p < 0.08 ? 2 : 0), xx = clamp(L(f.x), textW(f.str, sc) / 2 + 2, LW - textW(f.str, sc) / 2 - 2);
      if (a < 1 && Math.sin(TT * 50) > (a * 2 - 1)) continue;
      ptext(f.str, xx, yy, mkColCache(f.color), { align: 'center', outline: P.bg0, sc });
    }
  }

  // ───────────────────────── HUD ─────────────────────────
  const HEART_X = i => LW - 28 + i * 9;
  function drawStatusBar(menu) {
    fill(0, 0, LW, 21, P.bg0); hline(0, 21, LW, P.bg3);
    let str;
    if (menu) { const d = new Date(); str = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    else { const s = Math.floor(S.time); str = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
    const cg = S.clockGl; cg.t -= 1 / 60; if (cg.dur > 0) cg.dur -= 1 / 60;
    if (cg.t <= 0) { cg.t = !menu && S.scan > 0.85 ? 0.33 : rand(2, 4); cg.i = pick([0, 1, 3, 4]); cg.ch = pick(['#', '0', '7', '%', '8']); cg.dur = 0.08; }
    let x = 4;
    for (let i = 0; i < str.length; i++) { const gl = cg.dur > 0 && i === cg.i; ptext(gl ? cg.ch : str[i], x + (gl ? 1 : 0), 4 - (gl ? 1 : 0), gl ? P.cyan : P.white); x += textW(str[i]) + 1; }
    // bateria = tarcza
    const sh = menu ? 0.8 : hero.shield / (hero.shieldMax || 4);
    const blink = !menu && hero.shield > 0 && hero.shield < 1 && Math.sin(TT * 30) > 0;
    const bty = menu ? 4 : 14, btx = menu ? 25 : 4;
    spr('bat', btx, bty, { X: sh > 0 ? P.green : P.line });
    if (sh > 0 && !blink) fill(btx + 2, bty + 2, Math.max(1, Math.round(5 * sh)), 1, P.green);
    if (menu) {
      const wt = fmt(save.wallet) + ' B';
      ptext(wt, LW - 4, 4, P.cyan, { align: 'right' });
      spr('floppy', LW - 6 - textW(wt) - 8, 3, { X: P.cyanD, h: P.cyanL, x: P.cyanD });
      return;
    }
    // bajty
    const bump = S.scoreBump > 0.07 ? -1 : 0;
    const st = fmt(S.shown), sw = textW(st, 2);
    ptext(st, LW / 2 - 3, 3 + bump, P.cyan, { align: 'center', sc: 2, shadow: P.cyanDD });
    ptext('B', LW / 2 - 3 + sw / 2 + 3, 8 + bump, P.cyanD);
    // combo
    const mc = S.mult >= 10 ? [P.cyan, P.violet, P.yellow, P.green][Math.floor(TT * 10) % 4] : S.mult >= 5 ? P.yellow : S.mult > 1 ? P.violet : P.violetD;
    if (!(S.comboBreak > 0 && Math.sin(TT * 40) > 0)) {
      ptext('×' + S.mult, LW / 2 - 8, 15, mc, { align: 'right' });
      fill(LW / 2 - 5, 17, 24, 1, P.bg3);
      if (S.comboT > 0) fill(LW / 2 - 5, 17, Math.round(24 * S.comboT / 1.6), 1, S.mult >= 5 ? P.yellow : P.violet);
    }
    // życia
    for (let i = 0; i < 3; i++) {
      const full = i < hero.hp;
      let c = P.cyan;
      if (hero.hp === 1 && full && Math.pow(Math.abs(Math.sin(TT * Math.PI)), 6) > 0.4) c = P.red;
      if (full) { spr('heart', HEART_X(i), 14, { X: c }); pset(HEART_X(i) + 3, 16, P.cyanDD); pset(HEART_X(i) + 1, 15, P.pure); }
      else spr('heart', HEART_X(i), 14, { X: P.bg3 });
    }
    spr(save.muted ? 'muted' : 'speaker', LW - 20, 3, { X: save.muted ? P.grey : P.white });
    buttons.push({ x: LW - 23, y: 0, w: 12, h: 12, id: 'mute' });
    spr('pause', LW - 9, 3, { X: P.white });
    buttons.push({ x: LW - 11, y: 0, w: 11, h: 12, id: 'pause' });
  }
  function drawScanBar() {
    const x0 = 12, x1 = LW - 4, y = 24, v = S.scan, stun = drone.stun > 0;
    let c = P.line; if (v > 0.85) c = P.red; else if (v > 0.6) c = P.orange;
    spr('eye', 3, y - 1, { X: stun ? P.sky : c === P.line ? P.grey : c });
    if (v > 0.6 && !stun) pset(6, y + 1, P.pure);
    const jit = v > 0.85 && Math.random() < 0.3 ? 1 : 0;
    fill(x0, y + jit, x1 - x0, 3, P.bg2);
    const w = Math.round((x1 - x0) * v);
    if (!(v > 0.85 && Math.sin(TT * 19) < -0.3)) { fill(x0, y + jit, w, 3, S.scanFlash > 0 ? P.pure : c); if (v > 0.6) hline(x0, y + jit, w, v > 0.85 ? P.redL : P.orangeL); }
    if (v > 0.6 && v <= 0.85) { const sx = x0 + (Math.floor(TT * 40) % Math.max(1, w)); vline(sx, y, 3, P.pure); }
    for (const m of [0.6, 0.85]) pset(x0 + Math.round((x1 - x0) * m), y + 3 + jit, P.line);
    if (stun) { fillD(x0, y, x1 - x0, 3, P.skyL, 0.5); ptext('ZAMROŻONY', LW / 2, y + 5, P.sky, { align: 'center', outline: P.bg0 }); }
  }
  function drawDock() {
    const x = 6, y = 228, w = LW - 12, h = 25;
    rbox(x, y, w, h, 6, P.bg1, P.bg3, { top: P.bg2 });
    const fx = [];
    if (S.mode === 'play' || S.mode === 'dying' || S.mode === 'paused') {
      if (hero.shield > 0) fx.push(['battery', TCOL.battery, hero.shield, hero.shieldMax]);
      if (hero.speed > 0) fx.push(['music', TCOL.music, hero.speed, upgVal('music')]);
      if (hero.magnet > 0) fx.push(['wifi', TCOL.wifi, hero.magnet, 5]);
      if (drone.stun > 0) fx.push(['camera', TCOL.camera, drone.stun, upgVal('camera')]);
      if (hero.slow > 0) fx.push(['trash', TCOL.trash, hero.slow, upgVal('trash')]);
    }
    for (let i = 0; i < 4; i++) {
      const cx = x + 5 + i * 30, cy = y + 3;
      const f = fx[i];
      if (!f) { rbox(cx, cy, 18, 18, 4, null, P.bg2); continue; }
      const [k, cols, left, max] = f;
      rbox(cx, cy, 18, 18, 4, P.bg2, cols[1]);
      spr(k, cx + 3, cy + 2, { X: cols[0], x: cols[1], h: cols[2], 1: cols[0], 2: cols[0], 3: cols[0], o: P.bg0 });
      fill(cx + 2, cy + 15, 14, 1, P.bg3); fill(cx + 2, cy + 15, Math.round(14 * left / max), 1, cols[0]);
      ptext(left.toFixed(1), cx + 20, cy + 7, cols[0]);
    }
    if (S.mode !== 'menu') ptext(`V${S.phase + 1}.0 · ${PHASES[S.phase].name}`, LW / 2, 260, P.grey, { align: 'center' });
  }

  // ───────────────────────── Ekrany ─────────────────────────
  function dim(a = 0.7) { fillA(0, 0, LW, LH, P.bg0, a); }
  function button(x, y, w, h, label, id, o = {}) {
    const c = o.color || P.cyan, dc = o.dark || P.cyanDD;
    const up = o.pulse && Math.sin(TT * 4) > 0.5 ? 1 : 0;
    if (o.primary) {
      rbox(x, y + 2, w, h, 3, dc, dc);
      rbox(x, y - up, w, h, 3, c, c, { top: o.light || P.cyanL });
      ptext(label, x + w / 2, y - up + Math.round((h - 5 * (o.sc || 1)) / 2), P.bg0, { align: 'center', sc: o.sc || 1 });
    } else {
      rbox(x, y, w, h, 3, P.bg2, o.disabled ? P.line : c, { top: P.bg3 });
      ptext(label, x + w / 2, y + Math.round((h - 5) / 2), o.disabled ? P.grey : c, { align: 'center' });
    }
    buttons.push({ x, y, w, h, id, ...o.data });
  }
  function glitchTitle(str, cx, y, sc) {
    const gl = (TT % 2.8) < 0.16;
    let s = str; if (gl) { const i = Math.floor(TT * 20) % str.length; s = str.slice(0, i) + pick(['1', '!', '#']) + str.slice(i + 1); }
    const w = textW(s, sc), x0 = Math.round(cx - w / 2);
    // cień i obrys
    ptext(s, x0 + 2, y + 2, P.violetD, { sc, outline: P.bg0 });
    ptext(s, x0 + 1, y + 1, P.violet, { sc });
    ptext(s, x0, y, P.cyan, { sc });
    // jasna krawędź u góry liter
    for (let x = x0; x < x0 + w; x++) { const i = (y + oy) * LW + x + ox; if (px[i] === P.cyan.p) pset(x, y, P.cyanL); }
    if (gl) for (let k = 0; k < 3; k++) {
      const ry = y + randi(0, 5 * sc - 2), sh = randi(1, 3), dx = randi(-4, 4);
      for (let j = 0; j < sh; j++) { const row = px.slice((ry + j) * LW, (ry + j + 1) * LW); for (let x = 0; x < LW; x++) { const sx2 = x - dx; if (sx2 >= 0 && sx2 < LW) px[(ry + j) * LW + x] = row[sx2]; } }
    }
  }
  function drawMenu() {
    dim(0.78);
    glitchTitle('WIRUSIK', LW / 2, 34, 4);
    drawHero(114, 21 + (Math.sin(TT * 4) > 0 ? 0 : 1), { R: 5.5, mood: (TT % 5) < 0.4 ? 'star' : 'happy', look: { x: -0.7, y: 0.6 } });
    ptext('ZAINFEKUJ EKRAN. UNIKAJ SKANU.', LW / 2, 62, P.grey, { align: 'center' });
    spr('crown', 30, 75, { X: P.yellow, h: P.yellowD });
    ptext('REKORD ' + fmt(save.best) + ' B', 40, 75, P.yellow);
    // legenda
    const items = [['battery', TCOL.battery, 'TARCZA'], ['camera', TCOL.camera, 'OGŁUSZA'], ['music', TCOL.music, 'TURBO'], ['notif', TCOL.notif, 'BAJTY'],
      ['wifi', TCOL.wifi, 'MAGNES'], ['update', TCOL.update, 'RYZYKO'], ['trash', TCOL.trash, 'PUŁAPKA'], ['beamI', [P.red, P.redD, P.redL], 'UNIKAJ!']];
    hline(4, 92, LW - 8, P.bg3); ptext('LEGENDA', LW / 2, 90, P.grey, { align: 'center', outline: P.bg0 });
    items.forEach(([k, cols, lbl], i) => {
      const x = 4 + (i % 4) * 31, y = 98 + Math.floor(i / 4) * 30;
      rbox(x, y, 29, 27, 4, P.bg1, P.bg3, { top: P.bg2 });
      spr(k, x + 9, y + 3, iconMap(cols, { type: k }, TT + i));
      ptext(lbl, x + 15, y + 19, cols[0], { align: 'center' });
    });
    button(LW / 2 - 34, 166, 68, 20, 'GRAJ', 'start', { primary: true, pulse: true, sc: 2 });
    const bt = [['upgrade', 'ULEPSZ', 'upgrades', TCOL.battery], ['hero', 'SKÓRKI', 'skins', [P.cyan, P.cyanD, P.cyanL]], ['wallpaper', 'MOTYWY', 'themes', TCOL.music], ['gear', 'OPCJE', 'settings', [P.light, P.grey, P.white]]];
    bt.forEach(([k, lbl, id, cols], i) => {
      const x = 8 + i * 30, y = 200;
      rbox(x, y, 24, 24, 4, P.bg1, cols[1], { top: P.bg2 });
      if (k === 'hero') drawHero(x + 12, y + 12, { R: 5.5 }); else spr(k, x + 6, y + 6, { X: cols[0], x: cols[1], h: cols[2] });
      ptext(lbl, x + 12, y + 27, P.light, { align: 'center' });
      if (id === 'upgrades' && UPG.some(u => lvl(u.id) < 5 && save.wallet >= COSTS[lvl(u.id)])) { fill(x + 20, y - 1, 4, 4, P.red); }
      buttons.push({ x, y, w: 24, h: 32, id });
    });
  }
  function panel(x, y, w, h, c = P.bg3) { fillA(x + 3, y + 3, w, h, P.black, 0.6); rbox(x, y, w, h, 5, P.bg1, c, { top: P.bg2 }); }
  function drawRevive() {
    dim(0.6);
    const x = 10, y = 70, w = LW - 20, h = 116;
    panel(x, y, w, h, P.cyanD);
    ptext('PRZYWRÓCIĆ WIRUSIKA?', x + 8, y + 9, P.white);
    const p = Math.max(0, S.reviveT / 5), n = 12;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * Math.PI * 2; pset(x + w - 12 + Math.round(Math.cos(a) * 6), y + 11 + Math.round(Math.sin(a) * 6), i / n < p ? P.green : P.bg3); }
    ptext(String(Math.ceil(S.reviveT)), x + w - 12, y + 9, P.green, { align: 'center' });
    for (let i = 0; i < 12; i++) { const a = TT * 3 + i / 12 * Math.PI * 2; if (((i / 12 + TT) % 1) > 0.3) fill(LW / 2 + Math.round(Math.cos(a) * 14) - 1, y + 42 + Math.round(Math.sin(a) * 14) - 1, 2, 2, i % 3 ? P.cyan : P.violet); }
    drawHero(LW / 2, y + 42, { R: 6.5, mood: 'x' });
    button(x + 12, y + 66, w - 24, 18, 'DRUGIE ŻYCIE ▶', 'ad', { primary: true, color: P.green, dark: P.greenD, light: P.greenL });
    ptext('REKLAMA · START Z TARCZĄ', LW / 2, y + 90, P.grey, { align: 'center' });
    ptext('NIE, DZIĘKI', LW / 2, y + 104, P.light, { align: 'center' });
    buttons.push({ x: LW / 2 - 25, y: y + 99, w: 50, h: 14, id: 'noRevive' });
  }
  function drawAd() {
    px.fill(P.black.p);
    ptext('REKLAMA', LW / 2, 120, P.white, { align: 'center', sc: 3 });
    ptext('TU BĘDZIE REKLAMA NAGRADZANA', LW / 2, 145, P.grey, { align: 'center' });
    fill(20, 160, LW - 40, 2, P.bg3); fill(20, 160, Math.round((LW - 40) * (1 - S.adT / 1.6)), 2, P.yellow);
  }
  function drawOver() {
    fillA(0, 0, LW, LH, mkColCache('#120E26'), 0.86);
    for (let y = 0; y < LH; y += 2) for (let x = 0; x < LW; x++) pblend(x, y, P.black, 0.18);
    const l1 = '> WIRUSIK.EXE W KWARANTANNIE.', l2 = '> ...ALE WRÓCI.';
    const n = Math.floor(S.overT * 40);
    ptext(l1.slice(0, n), 4, 28, P.green); ptext(l2.slice(0, Math.max(0, n - l1.length)), 4, 37, P.green);
    if (n > l1.length + l2.length && Math.sin(TT * 8) > 0) fill(4 + textW(l2) + 2, 37, 3, 5, P.green);
    const k = Math.min(1, S.overT / 0.35), x = 6, w = LW - 12, h = 150, y = 50 + Math.round((1 - (1 - Math.pow(1 - k, 3))) * 220);
    panel(x, y, w, h, P.cyanD);
    ptext('WYNIK', LW / 2, y + 7, P.grey, { align: 'center' });
    const roll = Math.min(1, Math.max(0, (S.overT - 0.4) / 1.2)), shown = S.score * (1 - Math.pow(1 - roll, 3));
    ptext(fmt(shown) + ' B', LW / 2, y + 17, P.cyan, { align: 'center', sc: 3, shadow: P.cyanDD });
    if (S.newBest && roll >= 1) {
      const gl = (TT % 1.2) < 0.1;
      ptext(gl ? 'N0WY REK0RD!' : 'NOWY REKORD!', LW / 2 + (gl ? 2 : 0), y + 38, Math.sin(TT * 8) > 0 ? P.yellow : P.yellowL, { align: 'center' });
      if (Math.random() < 0.5) parts.push({ x: rand(10, W - 10), y: (y - 4) * K, vx: rand(-30, 30), vy: rand(60, 160), life: 1.4, max: 1.4, color: pick([HEX.yellow, HEX.cyan, HEX.violet, HEX.green]), size: 3, grav: 80 });
    } else { spr('crown', LW / 2 - 30, y + 38, { X: P.grey, h: P.bg3 }); ptext('REKORD ' + fmt(save.best), LW / 2 + 4, y + 38, P.grey, { align: 'center' }); }
    const s = Math.floor(S.time);
    const st = [['CZAS', `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`], ['KAFELKI', S.stats.tiles], ['COMBO', '×' + S.bestMult],
      ['FAZA', `V${S.phase + 1}.0`], ['UNIKI', S.stats.dodges], ['FLESZE', S.stats.flashes]];
    st.forEach(([kk, v], i) => {
      const cx = x + 6 + (i % 2) * 56, cy = y + 50 + Math.floor(i / 2) * 11;
      fill(cx, cy, 52, 9, P.bg2); ptext(kk, cx + 2, cy + 2, P.grey); ptext(String(v), cx + 50, cy + 2, P.white, { align: 'right' });
    });
    const wy = y + 88;
    rbox(x + 6, wy, w - 12, 20, 3, mkColCache('#0E2230'), P.cyanDD);
    spr('floppy', x + 10, wy + 7, { X: P.cyanD, h: P.cyanL, x: P.cyanD });
    ptext('+' + fmt(S.gain) + ' B', x + 20, wy + 4, P.cyan);
    ptext('RAZEM ' + fmt(save.wallet), x + 20, wy + 12, P.grey);
    if (!S.doubled) button(x + w - 32, wy + 4, 22, 12, '×2▶', 'double', { color: P.yellow }); else ptext('×2 ✓', x + w - 10, wy + 8, P.yellow, { align: 'right' });
    const next = UPG.map(u => ({ u, c: COSTS[lvl(u.id)] })).filter(o => lvl(o.u.id) < 5).sort((a, b) => a.c - b.c)[0];
    if (next) {
      const py = y + 115, p = Math.min(1, save.wallet / next.c);
      ptext(next.u.name, x + 6, py, P.light); ptext(`${fmt(Math.min(save.wallet, next.c))}/${fmt(next.c)}`, x + w - 6, py, P.grey, { align: 'right' });
      fill(x + 6, py + 8, w - 12, 3, P.bg2); fill(x + 6, py + 8, Math.round((w - 12) * p), 3, p >= 1 ? P.green : P.violet);
      if (p >= 1) ptext('STAĆ CIĘ!', x + w - 6, py + 14, P.green, { align: 'right' });
    }
    ptext('↑ PRZESUŃ = RESTART', x + 6, y + h - 9, P.line);
    const by = y + h + 8;
    button(x, by, w, 22, 'JESZCZE RAZ', 'retry', { primary: true, pulse: true, sc: 2 });
    button(x, by + 30, w / 2 - 2, 16, 'ULEPSZENIA', 'upgrades', { color: P.green });
    button(x + w / 2 + 2, by + 30, w / 2 - 2, 16, 'SKÓRKI', 'skins', { color: P.violet });
    rbox(LW / 2 - 9, by + 52, 18, 14, 3, P.bg2, P.line); spr('home', LW / 2 - 3, by + 55, { X: P.light }); buttons.push({ x: LW / 2 - 9, y: by + 52, w: 18, h: 14, id: 'menu' });
  }
  function drawPause() {
    dim(0.8);
    ptext('PAUZA', LW / 2, 70, P.cyan, { align: 'center', sc: 3, shadow: P.cyanDD });
    drawHero(LW / 2 - 4, 115, { R: 6.5, mood: 'smug', look: { x: 0.8, y: 0.3 } });
    spr('cup', LW / 2 + 6, 111, { X: P.coffee, h: Math.sin(TT * 3) > 0 ? P.light : P.grey });
    button(LW / 2 - 40, 150, 80, 20, 'WZNÓW', 'resume', { primary: true, sc: 2 });
    button(LW / 2 - 40, 178, 80, 16, 'WYJDŹ DO MENU', 'menu', { color: P.light });
  }
  function drawUpgrades() {
    fillA(0, 0, LW, LH, P.bg0, 0.95);
    ptext('ULEPSZENIA', LW / 2, 26, P.green, { align: 'center', sc: 2, shadow: P.greenD });
    const wt = fmt(save.wallet) + ' B'; spr('floppy', LW / 2 - textW(wt) / 2 - 6, 40, { X: P.cyanD, h: P.cyanL, x: P.cyanD }); ptext(wt, LW / 2 + 4, 41, P.cyan, { align: 'center' });
    UPG.forEach((u, i) => {
      const x = 4, y = 52 + i * 29, w = LW - 8, h = 26, Lv = lvl(u.id), maxed = Lv >= 5, cost = COSTS[Lv], afford = !maxed && save.wallet >= cost;
      const cols = TCOL[u.icon];
      rbox(x, y, w, h, 4, P.bg1, P.bg3, { top: P.bg2 });
      rbox(x + 3, y + 3, 20, 20, 3, P.bg2, cols[1]);
      spr(u.icon, x + 7, y + 7, { X: cols[0], x: cols[1], h: cols[2], 1: cols[0], 2: cols[0], 3: cols[0], o: P.bg0 });
      ptext(u.name, x + 27, y + 4, P.white);
      for (let k = 0; k < 5; k++) fill(x + 27 + k * 6, y + 12, 5, 2, k < Lv ? cols[0] : P.bg3);
      ptext(maxed ? u.fmt(u.vals[Lv]) + u.unit + ' MAX' : `${u.fmt(u.vals[Lv])}→${u.fmt(u.vals[Lv + 1])}${u.unit}`, x + 27, y + 17, cols[0]);
      if (!maxed) button(x + w - 31, y + 7, 28, 12, fmt(cost), 'buy', { color: afford ? P.green : P.line, disabled: !afford, data: { u } });
      else ptext('✓', x + w - 10, y + 10, cols[0]);
    });
    button(LW / 2 - 30, 232, 60, 16, '← WRÓĆ', 'back', { color: P.cyan });
  }
  function drawToast() {
    if (!S.toast) return;
    if (S.toast.t > 1.5 && Math.sin(TT * 40) > 0) return;
    const w = textW(S.toast.str) + 12, x = Math.round(LW / 2 - w / 2), y = 266;
    rbox(x, y, w, 11, 3, P.bg2, P.cyanD); ptext(S.toast.str, LW / 2, y + 3, P.white, { align: 'center' });
  }

  // ───────────────────────── Render ─────────────────────────
  function render() {
    buttons = [];
    const sh = S.shake > 0 && !reducedShake ? Math.round(S.shake / 3) : 0;
    ox = 0; oy = 0;
    drawBackground();
    ox = sh ? randi(-sh, sh) : 0; oy = sh ? randi(-sh, sh) : 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawTile(r, c);
    drawBeams(true);
    drawBytes();
    if (hero.alive && !(hero.inv > 0 && Math.sin(TT * 35) > 0.3 && S.mode === 'play')) drawHero(L(hero.x), L(hero.y), { live: true });
    drawPopups();
    drawBeams(false);
    drawDrone();
    drawFx();
    ox = 0; oy = 0;
    const inGame = !(S.mode === 'menu' || (S.mode === 'upgrades' && S.prev === 'menu'));
    drawStatusBar(!inGame); if (inGame) drawScanBar();
    drawDock();
    if (S.flash > 0) fillA(0, 0, LW, LH, P.skyL, Math.min(1, S.flash));
    if (S.hurtV > 0) for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const e = Math.min(x, y, LW - 1 - x, LH - 1 - y); if (e < 8) pdit(x, y, P.red, S.hurtV * (1 - e / 8)); }
    if (S.phaseBanner > 0) {
      const p = S.phaseBanner / 2.2;
      if (!(p > 0.9 && Math.sin(TT * 40) > 0)) {
        const by = 226; fill(0, by, LW, 30, P.bg0); hline(0, by, LW, P.red); hline(0, by + 29, LW, P.red);
        ptext(`ANTYWIRUS V${S.phase + 1}.0`, LW / 2 + (Math.random() < 0.1 ? 2 : 0), by + 5, P.red, { align: 'center', sc: 2, shadow: P.redD });
        ptext('BAZA WIRUSÓW ZAKTUALIZOWANA', LW / 2, by + 20, P.white, { align: 'center' });
      }
    }
    if (S.mode === 'menu') drawMenu();
    else if (S.mode === 'revive') drawRevive();
    else if (S.mode === 'ad') drawAd();
    else if (S.mode === 'over') drawOver();
    else if (S.mode === 'paused') drawPause();
    else if (S.mode === 'upgrades') drawUpgrades();
    drawToast();
    // na ekran
    lctx.putImageData(fb, 0, 0);
    out.imageSmoothingEnabled = false;
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.drawImage(lc, 0, 0, LW * pxScale, LH * pxScale);
    if (S.glitch > 0 && !reducedShake) {
      const amt = S.glitch / 0.3, k = pxScale;
      out.globalCompositeOperation = 'lighter'; out.globalAlpha = 0.22 * amt;
      out.drawImage(lc, -k, 0, LW * k, LH * k); out.drawImage(lc, k, 0, LW * k, LH * k);
      out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1;
      for (let i = 0; i < 4; i++) { const sy = randi(0, LH - 4), sh2 = randi(1, 5), dx = randi(-4, 4) * Math.ceil(amt); out.drawImage(lc, 0, sy, LW, sh2, dx * k, sy * k, LW * k, sh2 * k); }
    }
  }
  const reducedShake = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // ───────────────────────── Wejście ─────────────────────────
  let down = null;
  function toLogical(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); ensureAudio(); down = { ...toLogical(e), t: performance.now() }; });
  cv.addEventListener('pointerup', e => {
    e.preventDefault(); if (!down) return;
    const p = toLogical(e), dx = p.x - down.x, dy = p.y - down.y, d = Math.hypot(dx, dy);
    const start = down; down = null;
    if (d > 28) swipe(dx, dy, start); else tap(start.x, start.y);
  });
  window.addEventListener('keydown', e => {
    const map = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1], q: [-1, -1], e: [-1, 1], z: [1, -1], c: [1, 1] };
    ensureAudio();
    if (S.mode === 'play' && map[e.key]) { const [dr, dc] = map[e.key]; const b = hero.jumping && hero.queue ? hero.queue : hero; requestMove(b.r + dr, b.c + dc); }
    if (e.key === ' ' || e.key === 'Enter') { if (S.mode === 'menu' || S.mode === 'over') startGame(); }
    if (e.key === 'Escape' || e.key === 'p') { if (S.mode === 'play') S.mode = 'paused'; else if (S.mode === 'paused') S.mode = 'play'; }
  });
  function swipe(dx, dy, start) {
    if (S.mode === 'over' && dy < -60 && Math.abs(dy) > Math.abs(dx)) { startGame(); return; }
    if (S.mode !== 'play') { tap(start.x, start.y); return; }
    const k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
    const dc = Math.round(Math.cos(k * Math.PI / 4)), dr = Math.round(Math.sin(k * Math.PI / 4));
    requestMove(hero.r + dr, hero.c + dc);
  }
  function tap(x, y) {
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      const lx = x / K, ly = y / K;
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) { onButton(b); return; }
    }
    if (S.mode !== 'play') return;
    const c = Math.round((x - BX - T / 2) / STEP), r = Math.round((y - BY - T / 2) / STEP);
    if (inBoard(r, c) && Math.abs(x - tileX(c)) < STEP / 2 + 4 && Math.abs(y - tileY(r)) < STEP / 2 + 4) requestMove(r, c);
  }
  function onButton(b) {
    SFX.ui(); buzz(5);
    switch (b.id) {
      case 'start': case 'retry': startGame(); break;
      case 'mute': save.muted = !save.muted; persist(); break;
      case 'pause': S.mode = 'paused'; break;
      case 'resume': S.mode = 'play'; break;
      case 'menu': toMenu(); break;
      case 'popup': popups.splice(popups.indexOf(b.p), 1); burst((b.x + 10) * K, (b.y + 6) * K, C.blue, 8, 80, 3, 0.3, 0); break;
      case 'ad': S.mode = 'ad'; S.adT = 1.6; break;
      case 'noRevive': gameOver(); break;
      case 'double': if (!S.doubled) { S.doubled = true; save.wallet += S.gain; S.gain *= 2; persist(); SFX.buy(); } break;
      case 'upgrades': S.prev = S.mode; S.mode = 'upgrades'; break;
      case 'back': S.mode = S.prev; break;
      case 'buy': {
        const L = lvl(b.u.id), cost = COSTS[L];
        if (L < 5 && save.wallet >= cost) { save.wallet -= cost; save.upg[b.u.id] = L + 1; persist(); SFX.buy(); glitch(C.green, 0.15); burst((b.x + b.w / 2) * K, (b.y + b.h / 2) * K, C.green, 16, 150, 4, 0.5, 0); }
        else { toast('Za mało bajtów'); SFX.bonk(); }
        break;
      }
      case 'skins': toast('Skórki — w następnym kroku prototypu'); break;
      case 'themes': toast('Motywy — w następnym kroku prototypu'); break;
      case 'settings': toast('Ustawienia — w następnym kroku prototypu'); break;
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'play') S.mode = 'paused'; });

  // ───────────────────────── Pętla ─────────────────────────
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); render();
    requestAnimationFrame(frame);
  }
  resetWorld('menu');
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(frame));

  // Haki do testów automatycznych / zrzutów ekranu
  window.WIRUSIK = {
    get S() { return S; }, get hero() { return hero; }, get board() { return board; }, get beams() { return beams; },
    startGame, toMenu, requestMove, launchAttack, launchFull, spawnPopup, makeBeam, gameOver, die,
    setTile(r, c, type) { board[r][c] = newTile(type); },
    beam(kind, idx, aim = 0.6, warn = 0.7) { const b = makeBeam(kind, idx, aim, warn); beams.push(b); aimDrone(b); return b; },
    addScore(n) { addScore(n, false); }, onLand: () => onLand(board[hero.r][hero.c]),
    step(sec) { for (let t = 0; t < sec; t += 1 / 60) update(1 / 60); render(); },
  };
})();
