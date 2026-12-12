/* WIRUSIK — prototyp grywalny. Styl: realistyczny ekran główny smartfona (canvas 2D, bez zależności). */
'use strict';
(() => {
  // ───────────────────────── Stałe i paleta ─────────────────────────
  const W = 390, H = 844;
  const C = {
    bg: '#0D1117', bg2: '#161B22', bg3: '#1E2530', cyan: '#00E5FF', violet: '#B14CFF',
    yellow: '#FFD60A', green: '#30D158', sky: '#7CC8FF', blue: '#0A84FF', orange: '#FF9F0A',
    red: '#FF3B30', text: '#FFFFFF', muted: 'rgba(235,235,245,0.6)', trash: '#8E8E93', neutral: '#8E8E93',
  };
  const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, Roboto, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  const FONT_T = FONT;

  // siatka ikon jak na ekranie głównym: 4 kolumny × 6 rzędów, ikony 60 px z podpisami
  const COLS = 4, ROWS = 6, T = 60, SX = 94, SY = 88, STEP = 90;
  const BW = (COLS - 1) * SX + T, BH = (ROWS - 1) * SY + T;
  const BX = (W - BW) / 2, BY = 182;
  const tileX = c => BX + c * SX + T / 2;
  const tileY = r => BY + r * SY + T / 2;
  const HERO_R = 15.5;
  const DRONE_Y = 170;
  // pozycje elementów widżetu (do efektów lecących do HUD)
  const WG = { x: 16, y: 58, w: W - 32, h: 108 };
  const SCORE_POS = { x: WG.x + 20, y: WG.y + 52 };
  const COMBO_POS = { x: WG.x + 190, y: WG.y + 52 };
  const HEART_POS = i => ({ x: WG.x + WG.w - 86 + i * 26, y: WG.y + 52 });

  const PHASES = [
    { score: 0, name: 'Ochrona podstawowa', interval: 6.0, aim: 0.6, warn: 0.7, w: [55, 8, 6, 7, 10, 8, 3, 3] },
    { score: 1500, name: 'Skanowanie w tle', interval: 5.0, aim: 0.5, warn: 0.6, w: [48, 8, 7, 7, 9, 8, 7, 6] },
    { score: 4000, name: 'Ochrona w czasie rzeczywistym', interval: 4.2, aim: 0.45, warn: 0.5, w: [42, 7, 7, 7, 9, 8, 10, 10] },
    { score: 8000, name: 'Tryb paranoi', interval: 3.6, aim: 0.4, warn: 0.45, w: [38, 6, 7, 7, 9, 8, 12, 13] },
    { score: 14000, name: 'Zero Trust', interval: 3.2, aim: 0.35, warn: 0.4, w: [38, 6, 7, 7, 9, 8, 12, 13] },
  ];
  const TYPE_ORDER = ['app', 'battery', 'camera', 'music', 'notif', 'wifi', 'update', 'trash'];
  const TYPE_COLOR = { battery: '#30D158', camera: '#7CC8FF', music: '#B14CFF', notif: '#FFD60A', wifi: '#0A84FF', update: '#FF9F0A', trash: '#8E8E93' };
  // wygląd ikon: nazwa pod ikoną i gradient tła
  const ICON = {
    battery: { name: 'Bateria', g: ['#5EF08F', '#16B356'] },
    camera: { name: 'Aparat', g: ['#F2F4F7', '#AEB5BF'] },
    music: { name: 'Muzyka', g: ['#D07BFF', '#7B2FE3'] },
    notif: { name: 'Powiadomienia', g: ['#FFE566', '#FFB000'] },
    wifi: { name: 'Wi-Fi', g: ['#6AC1FF', '#1474F0'] },
    update: { name: 'Aktualizacja', g: ['#FFBA4D', '#FF6A00'] },
    trash: { name: 'Kosz', g: ['#6B7380', '#2E333C'] },
  };
  const APPS = [
    { k: 'cal', name: 'Kalendarz', g: ['#FFFFFF', '#ECECEF'], col: '#FF3B30' },
    { k: 'mail', name: 'Poczta', g: ['#5AB0FF', '#1767E6'], col: '#3D8BFF' },
    { k: 'map', name: 'Mapy', g: ['#A6E8A0', '#4DBE6B'], col: '#4DBE6B' },
    { k: 'notes', name: 'Notatki', g: ['#FFFFFF', '#F1F1F4'], col: '#FFD60A' },
    { k: 'calc', name: 'Kalkulator', g: ['#3A3A3C', '#151517'], col: '#FF9F0A' },
    { k: 'weather', name: 'Pogoda', g: ['#58B3FF', '#1F5FD9'], col: '#58B3FF' },
    { k: 'clock', name: 'Zegar', g: ['#2A2A2D', '#000000'], col: '#FFFFFF' },
    { k: 'chat', name: 'Wiadomości', g: ['#6BF27F', '#1FC24A'], col: '#30D158' },
    { k: 'photos', name: 'Zdjęcia', g: ['#FFFFFF', '#F1F1F4'], col: '#FF9F0A' },
    { k: 'files', name: 'Pliki', g: ['#5AB0FF', '#1767E6'], col: '#5AB0FF' },
  ];
  const NOTIF_TEXTS = ['Masz 3 nowe bajty!', 'Wirusik polubił Twoje zdjęcie', 'Aktualizacja? Nie, dzięki', 'Bateria 1%… żartuję', 'Nowa wiadomość: hehe'];

  const UPG = [
    { id: 'battery', icon: 'battery', name: 'Pojemna bateria', desc: 'Tarcza trwa dłużej', vals: [4, 4.75, 5.5, 6.25, 7, 8], fmt: v => (+v.toFixed(2)).toString().replace('.', ',') + ' s' },
    { id: 'camera', icon: 'camera', name: 'Lampa błyskowa', desc: 'Dłuższe ogłuszenie skanera', vals: [2, 2.4, 2.8, 3.2, 3.6, 4], fmt: v => v.toFixed(1).replace('.', ',') + ' s' },
    { id: 'music', icon: 'music', name: 'Wzmacniacz', desc: 'Dłuższe przyśpieszenie', vals: [5, 5.5, 6, 6.5, 7, 8], fmt: v => v.toFixed(1).replace('.', ',') + ' s' },
    { id: 'wifi', icon: 'wifi', name: 'Router 5G', desc: 'Większy zasięg magnesu', vals: [1.5, 1.8, 2.1, 2.5, 3, 6], fmt: v => v.toFixed(1).replace('.', ',') + ' pola' },
    { id: 'notif', icon: 'notif', name: 'Spam', desc: 'Więcej bajtów z powiadomień', vals: [5, 6, 7, 8, 9, 10], fmt: v => v + ' bajtów' },
    { id: 'trash', icon: 'trash', name: 'Filtr kosza', desc: 'Krótsze spowolnienie', vals: [2.5, 2.2, 1.9, 1.6, 1.3, 1.0], fmt: v => v.toFixed(1).replace('.', ',') + ' s' },
  ];
  const COSTS = [300, 750, 1600, 3200, 6000];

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

  // ───────────────────────── Canvas ─────────────────────────
  const cv = document.getElementById('game');
  const out = cv.getContext('2d');
  const buf = document.createElement('canvas');
  const g = buf.getContext('2d');
  let scale = 1, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = buf.width = Math.round(W * scale * dpr);
    cv.height = buf.height = Math.round(H * scale * dpr);
  }
  window.addEventListener('resize', resize); resize();

  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function text(str, x, y, size, color, align = 'center', font = FONT, weight = 700) {
    g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(str, x, y);
  }
  function glow(color, blur) { g.shadowColor = color; g.shadowBlur = blur; }
  function noGlow() { g.shadowBlur = 0; g.shadowColor = 'transparent'; }

  // ───────────────────────── Stan gry ─────────────────────────
  let TT = 0; // czas globalny
  let S, hero, board, bytes, parts, floats, rings, beams, popups, flyers, banners, buttons, drone;
  const dust = Array.from({ length: 22 }, () => ({ x: rand(0, W), y: rand(0, H), s: rand(2, 3.5), v: rand(4, 12), a: rand(0.08, 0.2), c: pick([C.cyan, C.violet, C.yellow, C.green]) }));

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
    drone = { x: W / 2, y: DRONE_Y, tx: W / 2, ty: DRONE_Y, stun: 0, vx: 0 };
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
    if (np > S.phase) { S.phase = np; S.phaseBanner = 2.6; SFX.phase(); buzz([30, 40, 30]); glitch(C.red, 0.25); }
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
    if (S.mult > 1) { S.comboBreak = 0.35; burst(COMBO_POS.x + 20, COMBO_POS.y, C.violet, 10, 90, 3, 0.4, 300); tone(500, 0.2, 'triangle', 0.03, -300); }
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
    const col = t.type === 'app' ? t.app.col : TYPE_COLOR[t.type];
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
        for (let i = 0; i < 3; i++) ring(x, y, C.violet, STEP * 2.1, 0.55, 4 - i, 10, i * 0.09);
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
    let vx = tileX(z[1]) - tileX(a[1]), vy = tileY(z[0]) - tileY(a[0]);
    if (!vx && !vy) { vx = b.kind === 'd1' ? SX : -SX; vy = SY; }
    const l = Math.hypot(vx, vy), e = STEP * 0.7;
    return [tileX(a[1]) - vx / l * e, tileY(a[0]) - vy / l * e, tileX(z[1]) + vx / l * e, tileY(z[0]) + vy / l * e];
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
    if (b.kind === 'row') { drone.tx = hero.c < 2 ? W - 16 : 16; drone.ty = tileY(b.idx); }
    else if (b.kind === 'col') { drone.tx = tileX(b.idx); drone.ty = DRONE_Y; }
    else if (b.kind === 'full') { drone.tx = W / 2; drone.ty = DRONE_Y; }
    else { const L = beamLine(b); drone.tx = clamp(L[0], 18, W - 18); drone.ty = DRONE_Y; }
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
      const c = clamp(Math.round((by.x - BX - T / 2) / SX), 0, COLS - 1), r = clamp(Math.round((by.y - BY - T / 2) / SY), 0, ROWS - 1);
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
    { const hp0 = HEART_POS(hero.hp); burst(hp0.x, hp0.y, C.red, 12, 120, 3, 0.5, 300); }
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
    if (!beams.some(b => b.phase !== 'fire' || b.t < b.aim + b.warn + 0.1)) { drone.tx = W / 2 + Math.sin(TT * 0.45) * 140; drone.ty = DRONE_Y + Math.sin(TT * 1.3) * 4; }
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

  // ───────────────────────── Pomocnicze ─────────────────────────
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
  const DAYS = ['NIEDZ.', 'PON.', 'WT.', 'ŚR.', 'CZW.', 'PT.', 'SOB.'];
  const DAYS_LONG = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
  const MONTHS = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];

  // ───────────────────────── Tapeta ─────────────────────────
  let wall = null, wallBlur = null, wallK = 0;
  function makeWallpaper(k) {
    const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k);
    const x = c.getContext('2d'); x.scale(k, k);
    const base = x.createLinearGradient(0, 0, 0, H); base.addColorStop(0, '#1A1446'); base.addColorStop(0.55, '#0E1530'); base.addColorStop(1, '#07101C');
    x.fillStyle = base; x.fillRect(0, 0, W, H);
    const blob = (bx, by, r, col, a) => { const gr = x.createRadialGradient(bx, by, 0, bx, by, r); gr.addColorStop(0, hexA(col, a)); gr.addColorStop(1, hexA(col, 0)); x.fillStyle = gr; x.fillRect(0, 0, W, H); };
    blob(40, 230, 300, '#7B3FE4', 0.55); blob(380, 520, 300, '#00B8D4', 0.38); blob(90, 800, 260, '#2B5BFF', 0.38);
    blob(350, 90, 200, '#FF4FA3', 0.22); blob(200, 420, 180, '#4A2BD0', 0.25);
    // delikatne fale
    x.globalAlpha = 0.06; x.strokeStyle = '#ffffff'; x.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) { x.beginPath(); for (let px2 = -10; px2 <= W + 10; px2 += 10) { const py2 = 300 + i * 38 + Math.sin(px2 / 70 + i * 0.7) * 26 + Math.sin(px2 / 23 + i) * 4; px2 < 0 ? x.moveTo(px2, py2) : x.lineTo(px2, py2); } x.stroke(); }
    x.globalAlpha = 1;
    // ziarno
    const img = x.getImageData(0, 0, c.width, c.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 7; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    x.putImageData(img, 0, 0);
    // rozmyta wersja do „szkła”
    const s = document.createElement('canvas'); s.width = 24; s.height = 52; const sx = s.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, 24, 52);
    const b = document.createElement('canvas'); b.width = Math.round(W * k / 2); b.height = Math.round(H * k / 2); const bx = b.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(s, 0, 0, b.width, b.height);
    wall = c; wallBlur = b; wallK = k;
  }
  function frost(x, y, w, h, r, tint = 'rgba(30,32,44,0.52)', border = 0.09) {
    g.save(); rr(x, y, w, h, r); g.clip();
    g.drawImage(wallBlur, 0, 0, W, H);
    g.fillStyle = tint; g.fillRect(x, y, w, h);
    g.restore();
    if (border) { rr(x + 0.5, y + 0.5, w - 1, h - 1, r); g.strokeStyle = `rgba(255,255,255,${border})`; g.lineWidth = 1; g.stroke(); }
  }

  // ───────────────────────── Ikony aplikacji ─────────────────────────
  function iconBg(cols) {
    const gr = g.createLinearGradient(0, -30, 0, 30); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]);
    g.fillStyle = gr; rr(-30, -30, 60, 60, 13.5); g.fill();
  }
  function iconGloss() {
    const gr = g.createLinearGradient(0, -30, 0, 4); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; rr(-30, -30, 60, 60, 13.5); g.fill();
  }
  function bell(fill) {
    g.fillStyle = fill; g.beginPath(); g.moveTo(-15, 9); g.lineTo(15, 9); g.quadraticCurveTo(11, 5, 11, -2); g.quadraticCurveTo(11, -15, 0, -15);
    g.quadraticCurveTo(-11, -15, -11, -2); g.quadraticCurveTo(-11, 5, -15, 9); g.closePath(); g.fill();
    g.beginPath(); g.arc(0, 12, 4, 0, Math.PI); g.fill(); g.beginPath(); g.arc(0, -16, 2.6, 0, 7); g.fill();
  }
  function appIcon(kind, cx, cy, size = 60, o = {}) {
    const k = size / 60, now = new Date();
    g.save(); g.translate(cx, cy); g.scale(k, k);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    if (o.shadow !== false) { g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 10; g.shadowOffsetY = 3; }
    const def = ICON[kind] || APPS.find(a => a.k === kind) || { g: ['#888', '#444'] };
    iconBg(def.g); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
    const W2 = '#FFFFFF', a = o.anim || 0;
    g.lineCap = 'round'; g.lineJoin = 'round';
    switch (kind) {
      case 'cal':
        text(DAYS[now.getDay()], 0, -15, 9.5, '#FF3B30', 'center', FONT, 600);
        text(String(now.getDate()), 0, 6, 29, '#1C1C1E', 'center', FONT, 400); break;
      case 'mail':
        g.fillStyle = W2; rr(-18, -12, 36, 25, 4); g.fill();
        g.strokeStyle = def.g[1]; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-16, -9); g.lineTo(0, 3); g.lineTo(16, -9); g.stroke(); break;
      case 'map':
        g.save(); rr(-30, -30, 60, 60, 13.5); g.clip();
        g.fillStyle = '#F4EFD8'; g.beginPath(); g.moveTo(-30, -30); g.lineTo(8, -30); g.lineTo(-30, 10); g.closePath(); g.fill();
        g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.beginPath(); g.moveTo(-34, 22); g.lineTo(34, -12); g.stroke();
        g.strokeStyle = '#FFCC00'; g.lineWidth = 2; g.beginPath(); g.moveTo(-34, 22); g.lineTo(34, -12); g.stroke();
        g.fillStyle = '#4FA3FF'; g.beginPath(); g.moveTo(14, 30); g.quadraticCurveTo(18, 14, 34, 12); g.lineTo(34, 30); g.closePath(); g.fill();
        g.restore();
        g.fillStyle = '#FF3B30'; g.beginPath(); g.arc(4, -8, 8, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(4, 6); g.closePath(); g.fill();
        g.fillStyle = W2; g.beginPath(); g.arc(4, -8, 3, 0, 7); g.fill(); break;
      case 'notes':
        g.save(); rr(-30, -30, 60, 60, 13.5); g.clip(); g.fillStyle = '#FFD60A'; g.fillRect(-30, -30, 60, 15); g.restore();
        g.strokeStyle = '#D1D1D6'; g.lineWidth = 1.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-22, -5 + i * 8); g.lineTo(22, -5 + i * 8); g.stroke(); }
        g.fillStyle = '#C7C7CC'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-18 + i * 9, -15, 1.3, 0, 7); g.fill(); } break;
      case 'calc': {
        const cells = [[-10, -10, '#A5A5AA', '−'], [10, -10, '#FF9F0A', '÷'], [-10, 10, '#636366', '+'], [10, 10, '#FF9F0A', '=']];
        for (const [x, y, c, s] of cells) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 8.5, 0, 7); g.fill(); text(s, x, y + 0.5, 12, c === '#A5A5AA' ? '#000' : '#fff', 'center', FONT, 700); }
        break;
      }
      case 'weather':
        g.fillStyle = '#FFD60A'; g.beginPath(); g.arc(-7, -7, 10, 0, 7); g.fill();
        g.fillStyle = W2; g.beginPath(); g.arc(-4, 9, 8, 0, 7); g.arc(6, 4, 10, 0, 7); g.arc(15, 10, 7, 0, 7); g.fill(); g.fillRect(-4, 9, 19, 8);
        g.beginPath(); g.arc(-4, 9, 8, 0, 7); g.fill(); break;
      case 'clock': {
        g.fillStyle = W2; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill();
        g.strokeStyle = '#1C1C1E'; g.lineWidth = 1.4;
        for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(an) * 20, Math.sin(an) * 20); g.lineTo(Math.cos(an) * 22.5, Math.sin(an) * 22.5); g.stroke(); }
        const hA = ((now.getHours() % 12) + now.getMinutes() / 60) / 12 * Math.PI * 2 - Math.PI / 2, mA = now.getMinutes() / 60 * Math.PI * 2 - Math.PI / 2, sA = (now.getSeconds() + now.getMilliseconds() / 1000) / 60 * Math.PI * 2 - Math.PI / 2;
        g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(hA) * 11, Math.sin(hA) * 11); g.stroke();
        g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(mA) * 17, Math.sin(mA) * 17); g.stroke();
        g.strokeStyle = '#FF9F0A'; g.lineWidth = 1; g.beginPath(); g.moveTo(-Math.cos(sA) * 4, -Math.sin(sA) * 4); g.lineTo(Math.cos(sA) * 19, Math.sin(sA) * 19); g.stroke();
        g.fillStyle = '#FF9F0A'; g.beginPath(); g.arc(0, 0, 1.8, 0, 7); g.fill(); break;
      }
      case 'chat':
        g.fillStyle = W2; g.beginPath(); g.ellipse(0, -2, 19, 15, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(-11, 9); g.quadraticCurveTo(-14, 16, -20, 17); g.quadraticCurveTo(-8, 17, -3, 11); g.closePath(); g.fill(); break;
      case 'photos': {
        const cols = ['#FF9F0A', '#FFD60A', '#30D158', '#5AC8FA', '#0A84FF', '#BF5AF2', '#FF2D55', '#FF3B30'];
        g.globalCompositeOperation = 'multiply';
        for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * Math.PI * 2); g.fillStyle = hexA(cols[i], 0.85); g.beginPath(); g.ellipse(0, -10, 6.5, 11, 0, 0, 7); g.fill(); g.restore(); }
        g.globalCompositeOperation = 'source-over'; break;
      }
      case 'files':
        g.fillStyle = W2; g.beginPath(); g.moveTo(-19, -12); g.lineTo(-6, -12); g.lineTo(-2, -8); g.lineTo(19, -8); g.lineTo(19, 15); g.lineTo(-19, 15); g.closePath(); g.fill();
        g.fillStyle = hexA('#1767E6', 0.25); g.fillRect(-19, -3, 38, 2); break;
      case 'battery':
        g.strokeStyle = W2; g.lineWidth = 3.2; rr(-17, -11, 31, 22, 6); g.stroke(); g.fillStyle = W2; rr(15.5, -4, 3.5, 8, 1.5); g.fill();
        g.beginPath(); g.moveTo(1, -9); g.lineTo(-7, 2); g.lineTo(-1, 2); g.lineTo(-3, 9); g.lineTo(6, -2); g.lineTo(0, -2); g.closePath(); g.fill(); break;
      case 'camera':
        g.fillStyle = '#1C1C1E'; rr(-21, -12, 42, 28, 7); g.fill(); rr(-8, -16, 16, 6, 2.5); g.fill();
        g.fillStyle = '#3A3A3C'; g.beginPath(); g.arc(0, 2, 10.5, 0, 7); g.fill();
        { const lg = g.createRadialGradient(-2, -1, 1, 0, 2, 8); lg.addColorStop(0, '#5E8BFF'); lg.addColorStop(0.5, '#1B2A55'); lg.addColorStop(1, '#05070C'); g.fillStyle = lg; g.beginPath(); g.arc(0, 2, 8, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(-3, -1, 2, 0, 7); g.fill();
        g.fillStyle = '#FFD60A'; g.beginPath(); g.arc(14, -6, 2.2, 0, 7); g.fill(); break;
      case 'music':
        g.fillStyle = W2; g.save(); g.rotate(Math.sin(a * 4.2) * 0.08);
        g.save(); g.translate(-9, 11); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, 7, 5.2, 0, 0, 7); g.fill(); g.restore();
        g.save(); g.translate(10, 7); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, 7, 5.2, 0, 0, 7); g.fill(); g.restore();
        g.fillRect(-4, -13, 3.2, 24); g.fillRect(14.5, -17, 3.2, 24);
        g.beginPath(); g.moveTo(-4, -13); g.lineTo(17.7, -18); g.lineTo(17.7, -11); g.lineTo(-4, -6); g.closePath(); g.fill(); g.restore(); break;
      case 'notif': {
        const sh = (a % 2.4) < 0.45 ? Math.sin(a * 38) * 0.22 : 0;
        g.save(); g.translate(0, -16); g.rotate(sh); g.translate(0, 16); bell(W2); g.restore(); break;
      }
      case 'wifi': {
        const lit = Math.floor((a * 2.2) % 4);
        g.strokeStyle = W2; g.lineWidth = 4.6;
        [8, 15.5, 23].forEach((rad, i) => { g.globalAlpha = (o.alpha ?? 1) * (o.static || i < lit ? 1 : 0.4); g.beginPath(); g.arc(0, 12, rad, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); });
        g.globalAlpha = o.alpha ?? 1; g.fillStyle = W2; g.beginPath(); g.arc(0, 12, 3.2, 0, 7); g.fill(); break;
      }
      case 'update': case 'scanner': {
        g.strokeStyle = W2; g.fillStyle = W2; g.lineWidth = 3.6;
        if (kind === 'scanner') {
          g.beginPath(); g.moveTo(0, -18); g.lineTo(15, -11); g.lineTo(13, 4); g.quadraticCurveTo(8, 14, 0, 19); g.quadraticCurveTo(-8, 14, -13, 4); g.lineTo(-15, -11); g.closePath(); g.fill();
          text('!', 0, 1, 20, '#FF6A00', 'center', FONT, 800); break;
        }
        g.save(); g.rotate(a * 1.2);
        for (const s of [0, Math.PI]) {
          g.save(); g.rotate(s); g.beginPath(); g.arc(0, 0, 14, -Math.PI * 0.05, Math.PI * 0.75); g.stroke();
          const ex = Math.cos(Math.PI * 0.75) * 14, ey = Math.sin(Math.PI * 0.75) * 14;
          g.beginPath(); g.moveTo(ex - 5, ey - 3); g.lineTo(ex + 1, ey - 1); g.lineTo(ex - 1, ey + 6); g.closePath(); g.fill(); g.restore();
        }
        g.restore();
        g.fillRect(-1.8, -7, 3.6, 9); g.beginPath(); g.arc(0, 6.5, 2, 0, 7); g.fill(); break;
      }
      case 'trash':
        g.fillStyle = W2; rr(-14, -12, 28, 4, 2); g.fill(); rr(-5, -17, 10, 6, 2); g.fill();
        g.beginPath(); g.moveTo(-12, -6); g.lineTo(-10, 18); g.lineTo(10, 18); g.lineTo(12, -6); g.closePath(); g.fill();
        g.fillStyle = '#3F4550'; for (const x of [-5, 0, 5]) rr(x - 1.1, -2, 2.2, 15, 1.1), g.fill(); break;
      case 'hero': iconBg(['#22E7FF', '#0077B6']); g.restore(); drawHero(cx, cy + 1, { R: 12.5 * k, mood: o.mood || 'happy' }); return;
      case 'upgrade':
        g.fillStyle = W2; g.beginPath(); g.moveTo(0, -17); g.lineTo(14, -2); g.lineTo(5, -2); g.lineTo(5, 15); g.lineTo(-5, 15); g.lineTo(-5, -2); g.lineTo(-14, -2); g.closePath(); g.fill(); break;
      case 'gear':
        g.fillStyle = W2; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * Math.PI * 2); rr(-3.5, -20, 7, 9, 2); g.fill(); g.restore(); }
        g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); g.fillStyle = def.g[1]; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); break;
      case 'shield':
        g.fillStyle = W2; g.beginPath(); g.moveTo(0, -18); g.lineTo(15, -11); g.lineTo(13, 4); g.quadraticCurveTo(8, 14, 0, 19); g.quadraticCurveTo(-8, 14, -13, 4); g.lineTo(-15, -11); g.closePath(); g.fill();
        g.strokeStyle = '#D70015'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-1, 5); g.lineTo(7, -5); g.stroke(); break;
    }
    if (o.gloss !== false) iconGloss();
    g.restore();
  }
  ICON.hero = { g: ['#22E7FF', '#0077B6'] }; ICON.upgrade = { g: ['#5EF08F', '#16B356'] }; ICON.gear = { g: ['#9A9AA0', '#5A5A60'] }; ICON.shield = { g: ['#FF6B6B', '#D70015'] };
  function badge(x, y, str, col = '#FF3B30') {
    g.font = `600 13px ${FONT}`; const w = Math.max(20, g.measureText(str).width + 12);
    g.fillStyle = col; rr(x - w / 2, y - 10, w, 20, 10); g.fill(); text(str, x, y + 0.5, 13, '#fff', 'center', FONT, 600);
  }
  function labelText(str, x, y, color = '#FFFFFF', a = 1) {
    g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 4; g.shadowOffsetY = 1;
    text(str, x, y, 11.5, color, 'center', FONT, 500); g.restore();
  }

  // ───────────────────────── Kafelki ─────────────────────────
  function iconKind(t) { return t.type === 'app' ? t.app.k : (t.type === 'update' && S.install && S.install.scanner && S.install.r === t.r && S.install.c === t.c) ? 'scanner' : t.type; }
  function tileName(t) { return t.type === 'app' ? t.app.name : ICON[t.type].name; }
  function drawTile(r, c) {
    const t = board[r][c]; t.r = r; t.c = c;
    const cx = tileX(c), cy = tileY(r);
    const inf = t.state === 'infected', here = hero.r === r && hero.c === c && hero.alive;
    let s = 1;
    if (t.press > 0) { const p = 1 - t.press / 0.25; s = p < 0.35 ? 1 - 0.1 * (p / 0.35) : 0.9 + 0.1 * Math.min(1, (p - 0.35) / 0.4) + 0.05 * Math.sin((p - 0.35) / 0.65 * Math.PI); }
    if (t.flip > 0) { const p = 1 - t.flip / 0.22; s *= p < 0.7 ? 0.4 + 0.75 * (p / 0.7) : 1.15 - 0.15 * ((p - 0.7) / 0.3); }
    if (!inf && t.type !== 'app' && t.type !== 'trash' && !t.lock) s *= 1 + Math.sin(TT * 3 + t.ph) * 0.018;
    const dx = t.deny > 0 ? Math.sin(t.deny * 60) * 3 : 0;
    // osiągalne pola: delikatna obwódka
    if (S.mode === 'play' && hero.alive && !here && cheb(r, c, hero.r, hero.c) === 1 && !isBlocked(r, c)) {
      rr(cx - T / 2 - 4, cy - T / 2 - 4, T + 8, T + 8, 17); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1.5; g.stroke();
    }
    if (here) { rr(cx - T / 2 - 4, cy - T / 2 - 4, T + 8, T + 8, 17); g.fillStyle = 'rgba(0,229,255,0.16)'; g.fill(); g.strokeStyle = 'rgba(0,229,255,0.7)'; g.lineWidth = 2; g.stroke(); }
    g.save(); g.translate(cx + dx, cy); g.scale(s, s);
    appIcon(iconKind(t), 0, 0, T, { anim: TT + t.ph });
    // odznaki jak w prawdziwym systemie
    if (!inf && !t.lock && t.type === 'notif') badge(T / 2 - 4, -T / 2 + 4, String(t.badge));
    if (!inf && !t.lock && t.type === 'update') badge(T / 2 - 4, -T / 2 + 4, '!', S.scan > 0.85 ? '#FF3B30' : '#FF3B30');
    // zainfekowane: wyszarzenie + naklejka wirusa + kółko instalacji
    if (inf) {
      g.save(); rr(-T / 2, -T / 2, T, T, 13.5); g.clip();
      g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(-T / 2, -T / 2, T, T);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(-T / 2, -T / 2, T, T);
      g.restore();
      if (t.t >= 0.5) drawInfection(0, 0, Math.min(1, (2.5 - t.t) / 0.2));
      else {
        const p = 1 - t.t / 0.5;
        g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 10.5, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.closePath(); g.fill();
      }
    }
    // instalacja aktualizacji (ryzyko)
    if (S.install && S.install.r === r && S.install.c === c) {
      const p = Math.min(1, S.install.t / 1.5);
      g.fillStyle = 'rgba(0,0,0,0.55)'; rr(-T / 2, -T / 2, T, T, 13.5); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.stroke();
      g.strokeStyle = p > 0.7 ? '#FF3B30' : '#FF9F0A'; g.beginPath(); g.arc(0, 0, 16, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); g.stroke();
      text(Math.floor(p * 100) + '%', 0, 1, 11, '#fff', 'center', FONT, 700);
    }
    // blokada (limit aplikacji)
    if (t.lock > 0) {
      g.save(); rr(-T / 2, -T / 2, T, T, 13.5); g.clip(); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(-T / 2, -T / 2, T, T); g.restore();
      g.fillStyle = 'rgba(0,0,0,0.55)'; rr(-T / 2, -T / 2, T, T, 13.5); g.fill();
      g.fillStyle = '#FF3B30'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, -3, 4.5, Math.PI, 0); g.stroke(); g.fillStyle = '#fff'; rr(-6.5, -3, 13, 10, 2); g.fill();
    }
    if (t.scorch > 0) { g.fillStyle = `rgba(255,59,48,${t.scorch * 0.7})`; rr(-T / 2, -T / 2, T, T, 13.5); g.fill(); }
    g.restore();
    // podpis
    let name = tileName(t), lc = '#FFFFFF', la = 1;
    if (inf) { name = t.t < 0.5 ? 'Ładowanie…' : 'Zainfekowane'; lc = '#7DF4FF'; la = 0.85; }
    if (t.lock > 0) { name = 'Zablokowane'; lc = '#FF8A80'; }
    if (S.install && S.install.r === r && S.install.c === c) { name = 'Instalowanie…'; lc = '#FFB340'; }
    labelText(name, cx, cy + T / 2 + 11, lc, la);
  }
  function drawInfection(x, y, k) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k);
    g.shadowColor = 'rgba(0,229,255,0.6)'; g.shadowBlur = 10;
    const gr = g.createRadialGradient(-4, -5, 2, 0, 0, 18); gr.addColorStop(0, '#B8FBFF'); gr.addColorStop(0.5, '#00E5FF'); gr.addColorStop(1, '#0096B4');
    g.fillStyle = gr; g.beginPath();
    for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, rad = 13 + (i % 4 === 0 ? 5 : 0) + Math.sin(a * 3 + TT * 2) * 1.2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); }
    g.closePath(); g.fill(); g.shadowBlur = 0;
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-4.5, -2.5, 3.2, 3.8, 0, 0, 7); g.ellipse(4.5, -2.5, 3.2, 3.8, 0, 0, 7); g.fill();
    g.fillStyle = '#0D1117'; g.beginPath(); g.arc(-4, -2, 1.8, 0, 7); g.arc(5, -2, 1.8, 0, 7); g.fill();
    g.strokeStyle = '#0D1117'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 3, 3.5, 0.2, Math.PI - 0.2); g.stroke();
    g.restore();
  }

  // ───────────────────────── Rysowanie: bohater ─────────────────────────
  function drawHero(x, y, o = {}) {
    const R = (o.R || HERO_R);
    let sx = 1, sy = 1, rot = 0, lift = 0;
    if (o.live) {
      if (hero.jumping) {
        const p = Math.min(1, hero.jt / hero.jd), k = Math.sin(Math.PI * p);
        rot = Math.atan2(hero.dir.y, hero.dir.x); sx = 1 + 0.25 * k; sy = 1 - 0.18 * k; lift = k;
      } else {
        const a = 0.32 * Math.exp(-hero.landT * 9) * Math.cos(hero.landT * 26);
        rot = 0; sx = 1 + a; sy = 1 - a;
      }
      if (hero.spawn) { const k = 1 - hero.spawn / 0.5; sx *= k; sy *= k; }
      if (hero.nope) x += Math.sin(hero.nope * 50) * 4;
    }
    const breathe = 1 + Math.sin(TT * 3.1) * 0.025;
    const lsc = 1 + lift * 0.14;
    // cień
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x, y + R * 0.95, R * (0.9 - lift * 0.3), R * 0.28, 0, 0, 7); g.fill();
    y -= lift * 10;
    g.save(); g.translate(x, y);
    if (o.alpha != null) g.globalAlpha = o.alpha;
    g.rotate(rot); g.scale(sx * lsc, sy * lsc); g.rotate(-rot); g.scale(breathe, 1 / breathe);
    const skin = o.skin || {};
    const base = skin.base || C.cyan, dark = skin.dark || '#00A8C0';
    // RGB rozwarstwienie
    if (o.live && S.glitch > 0) {
      g.globalCompositeOperation = 'lighter';
      const k = S.glitch * 30;
      g.fillStyle = 'rgba(255,0,80,0.55)'; g.beginPath(); g.arc(-k, 0, R, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,120,255,0.55)'; g.beginPath(); g.arc(k, k * 0.3, R, 0, 7); g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    // poświata
    const gl = g.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 2.3);
    gl.addColorStop(0, hexA(base, 0.35 + Math.sin(TT * 3.1) * 0.08)); gl.addColorStop(1, hexA(base, 0));
    g.fillStyle = gl; g.beginPath(); g.arc(0, 0, R * 2.3, 0, 7); g.fill();
    // kolce
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.26 + Math.sin(TT * 1.3 + i) * 0.06, len = R * (1.32 + 0.08 * Math.sin(TT * 4 + i * 1.7));
      g.strokeStyle = dark; g.lineWidth = R * 0.24; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7); g.lineTo(Math.cos(a) * len, Math.sin(a) * len); g.stroke();
      g.fillStyle = skin.tip || '#A8FCFF'; g.beginPath(); g.arc(Math.cos(a) * len, Math.sin(a) * len, R * 0.17, 0, 7); g.fill();
    }
    // ciało
    const bg = g.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R * 1.05);
    bg.addColorStop(0, skin.core || '#E8FFFF'); bg.addColorStop(0.35, base); bg.addColorStop(1, dark);
    g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, R * 1.04, R * 0.96, 0, 0, 7); g.fill();
    g.strokeStyle = hexA('#ffffff', 0.25); g.lineWidth = 1.2; g.stroke();
    // oczy
    const mood = o.mood || (o.live ? heroMood() : 'happy');
    const lk = o.live ? hero.look : (o.look || { x: 0, y: 0 });
    const blink = o.live ? hero.blink > 0 : false;
    for (const sgn of [-1, 1]) {
      const ex = sgn * R * 0.4, ey = -R * 0.12;
      if (mood === 'x') {
        g.strokeStyle = '#0D1117'; g.lineWidth = R * 0.12; g.beginPath();
        g.moveTo(ex - R * 0.16, ey - R * 0.16); g.lineTo(ex + R * 0.16, ey + R * 0.16); g.moveTo(ex + R * 0.16, ey - R * 0.16); g.lineTo(ex - R * 0.16, ey + R * 0.16); g.stroke(); continue;
      }
      if (mood === 'star') { g.fillStyle = C.yellow; star(ex, ey, R * 0.28, R * 0.12); continue; }
      const scared = mood === 'scared' ? 1.18 : 1, ry = R * 0.38 * scared * (blink ? 0.12 : mood === 'sleepy' ? 0.45 : mood === 'smug' ? 0.7 : 1);
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, R * 0.3 * scared, ry, 0, 0, 7); g.fill();
      if (!blink) {
        const pr = R * (mood === 'scared' ? 0.11 : 0.16);
        const px = ex + lk.x * R * 0.12, py = ey + lk.y * R * 0.14 + (mood === 'sleepy' ? R * 0.08 : 0);
        g.fillStyle = '#0D1117'; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(px - pr * 0.35, py - pr * 0.4, pr * 0.38, 0, 7); g.fill();
      }
      if (mood === 'smug') { g.strokeStyle = '#0D1117'; g.lineWidth = R * 0.09; g.beginPath(); g.moveTo(ex - R * 0.25, ey - R * 0.38 - sgn * 2); g.lineTo(ex + R * 0.25, ey - R * 0.38 + sgn * 2); g.stroke(); }
    }
    // buzia
    g.strokeStyle = '#0D1117'; g.fillStyle = '#0D1117'; g.lineWidth = R * 0.09;
    if (mood === 'scared' || mood === 'x') { g.beginPath(); g.ellipse(0, R * 0.42, R * 0.1, R * 0.13, 0, 0, 7); g.fill(); }
    else if (mood === 'sleepy') { g.beginPath(); g.moveTo(-R * 0.12, R * 0.42); g.lineTo(R * 0.12, R * 0.42); g.stroke(); }
    else {
      g.beginPath(); g.arc(0, R * 0.3, R * 0.17, 0.15, Math.PI - 0.15); g.stroke();
      if (mood === 'star' || mood === 'smug') { g.fillStyle = '#FF6B9A'; g.beginPath(); g.arc(R * 0.06, R * 0.5, R * 0.08, 0, 7); g.fill(); }
    }
    // dodatki skórki
    if (skin.glasses) { g.fillStyle = '#05070a'; rr(-R * 0.75, -R * 0.35, R * 0.62, R * 0.38, 3); g.fill(); rr(R * 0.13, -R * 0.35, R * 0.62, R * 0.38, 3); g.fill(); g.fillRect(-R * 0.15, -R * 0.25, R * 0.3, R * 0.07); }
    if (skin.horns) { g.fillStyle = '#ff5bd1'; for (const sgn of [-1, 1]) { g.beginPath(); g.moveTo(sgn * R * 0.35, -R * 0.8); g.lineTo(sgn * R * 0.65, -R * 1.45); g.lineTo(sgn * R * 0.7, -R * 0.62); g.closePath(); g.fill(); } }
    // słuchawki (Muzyka)
    if (o.live && hero.speed > 0) {
      g.strokeStyle = C.violet; g.lineWidth = R * 0.16; g.beginPath(); g.arc(0, -R * 0.1, R * 1.05, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      g.fillStyle = C.violet; rr(-R * 1.18, -R * 0.35, R * 0.34, R * 0.55, 4); g.fill(); rr(R * 0.84, -R * 0.35, R * 0.34, R * 0.55, 4); g.fill();
    }
    // przyklejony plik (Kosz)
    if (o.live && hero.slow > 0) { g.save(); g.rotate(0.4); g.fillStyle = '#d8d8c8'; g.fillRect(R * 0.35, R * 0.2, R * 0.45, R * 0.55); g.fillStyle = '#9a9a8a'; g.fillRect(R * 0.42, R * 0.35, R * 0.3, R * 0.06); g.fillRect(R * 0.42, R * 0.5, R * 0.22, R * 0.06); g.restore(); }
    g.restore();
    // elementy nad głową (bez skalowania)
    if (o.live) {
      if (hero.slow > 0) { g.strokeStyle = '#9aa7b8'; g.lineWidth = 3; g.beginPath(); const a = TT * 6; g.arc(x, y - R * 2.1, 7, a, a + Math.PI * 1.4); g.stroke(); }
      if (hero.hp === 1 && hero.alive && S.mode === 'play' && (TT % 2.4) < 0.8) { const p = (TT % 2.4) / 0.8; g.fillStyle = hexA(C.sky, 1 - p); g.beginPath(); g.ellipse(x + R * 1.1, y - R * 0.6 + p * 10, 3, 4.5, 0, 0, 7); g.fill(); }
      if (hero.magnet > 0) {
        const mr = upgVal('wifi') * STEP; g.save(); g.translate(x, y); g.rotate(TT * 0.8);
        g.setLineDash([6, 8]); g.strokeStyle = hexA(C.blue, 0.45); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, mr, 0, 7); g.stroke(); g.setLineDash([]); g.restore();
        g.strokeStyle = C.blue; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - R); g.lineTo(x, y - R * 1.7); g.stroke();
        for (let i = 1; i <= 2; i++) { g.globalAlpha = 0.5 + 0.5 * Math.sin(TT * 8 - i); g.beginPath(); g.arc(x, y - R * 1.7, i * 5, -Math.PI * 0.8, -Math.PI * 0.2); g.stroke(); }
        g.globalAlpha = 1;
      }
      if (hero.shield > 0) drawShield(x, y, R);
    }
  }
  function star(x, y, r1, r2) {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? r2 : r1; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill();
  }
  function heroMood() {
    if (hero.hitT > 0) return 'x';
    if (hero.starT > 0) return 'star';
    if (hero.slow > 0) return 'sleepy';
    if (beams.some(b => b.delay <= 0 && b.phase !== 'fire' && inBeam(b, hero.r, hero.c))) return 'scared';
    if (hero.shield > 0) return 'smug';
    return 'happy';
  }
  function drawShield(x, y, R) {
    const left = hero.shield;
    if (left < 1 && Math.sin(TT * 40) > 0) return;
    const rad = R * 1.9;
    g.save(); g.translate(x, y);
    g.fillStyle = hexA(C.green, 0.1); g.beginPath(); g.arc(0, 0, rad, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, rad, 0, 7); g.clip();
    g.strokeStyle = hexA(C.green, 0.28); g.lineWidth = 1;
    const hs = 8;
    for (let row = -5; row <= 5; row++) for (let col = -5; col <= 5; col++) {
      const hx = col * hs * 1.75 + (row % 2 ? hs * 0.87 : 0), hy = row * hs * 1.5;
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](hx + Math.cos(a) * hs, hy + Math.sin(a) * hs); } g.closePath(); g.stroke();
    }
    g.restore();
    glow(C.green, 14); g.strokeStyle = C.green; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, rad, 0, 7); g.stroke(); noGlow();
    for (let i = 0; i < 3; i++) { const a = TT * 3 + i * 2.1; g.fillStyle = '#d6ffe8'; g.fillRect(Math.cos(a) * rad - 1.5, Math.sin(a) * rad - 1.5, 3, 3); }
    g.restore();
  }

  function drawDrone() {
    const { x } = drone; const y = drone.y + Math.sin(TT * 2.4) * 3;
    const stun = drone.stun > 0;
    g.save(); g.translate(x, y + (stun ? 6 : 0)); g.scale(0.82, 0.82); g.rotate(clamp(drone.vx / 1500, -0.3, 0.3) + (stun ? Math.sin(TT * 9) * 0.25 : 0));
    // wirniki
    for (const sgn of [-1, 1]) {
      g.fillStyle = '#2a303b'; g.fillRect(sgn * 16 - (sgn > 0 ? 0 : 8), -2, 8, 4);
      g.strokeStyle = 'rgba(200,210,230,0.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(sgn * 27, -3, 10 * Math.abs(Math.sin(TT * 30 + sgn)), 2.5, 0, 0, 7); g.stroke();
    }
    // korpus
    glow(C.red, stun ? 4 : 14);
    g.fillStyle = '#151a22'; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 18, Math.sin(a) * 18); }
    g.closePath(); g.fill(); g.strokeStyle = hexA(C.red, 0.85); g.lineWidth = 2; g.stroke(); noGlow();
    g.strokeStyle = hexA(C.red, 0.35); g.lineWidth = 1; g.beginPath(); g.moveTo(-14, 6); g.lineTo(-8, 6); g.lineTo(-5, 10); g.moveTo(14, -6); g.lineTo(9, -6); g.lineTo(6, -10); g.stroke();
    // oko
    if (stun) {
      g.strokeStyle = C.sky; g.lineWidth = 2; g.beginPath();
      for (let i = 0; i < 30; i++) { const a = i * 0.5 + TT * 8, r = i * 0.3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
      for (let i = 0; i < 3; i++) { const a = TT * 4 + i * 2.1; g.fillStyle = C.yellow; star(Math.cos(a) * 24, -18 + Math.sin(a) * 6, 4.5, 2); }
    } else {
      const dx = hero.x - x, dy = hero.y - y, l = Math.hypot(dx, dy) || 1;
      const aiming = beams.some(b => b.delay <= 0 && b.phase !== 'fire');
      glow(C.red, 20); const eg = g.createRadialGradient(0, 0, 1, 0, 0, 9); eg.addColorStop(0, '#ffd0da'); eg.addColorStop(0.5, C.red); eg.addColorStop(1, '#8a0020');
      g.fillStyle = eg; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); noGlow();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(dx / l * 3.5, dy / l * 3.5, aiming ? 1.6 + Math.sin(TT * 30) * 0.5 : 3, 0, 7); g.fill();
    }
    g.restore();
  }
  function drawBeams(under) {
    for (const b of beams) {
      if (b.delay > 0) continue;
      const pulse = 0.5 + 0.5 * Math.sin(TT * 22);
      if (under) { // podświetlenie kafelków
        const k = b.phase === 'aim' ? b.t / b.aim * 0.25 : b.phase === 'warn' ? 0.25 + (b.t - b.aim) / b.warn * 0.25 : 0;
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          const safe = b.kind === 'full' && b.safe.has(r * COLS + c);
          if (safe && b.phase !== 'fire') {
            glow(C.green, 14); g.strokeStyle = C.green; g.lineWidth = 3; rr(tileX(c) - T / 2 - 3, tileY(r) - T / 2 - 3, T + 6, T + 6, 18); g.stroke(); noGlow();
            g.fillStyle = C.green; g.beginPath(); g.arc(tileX(c) + T / 2 - 6, tileY(r) - T / 2 + 6, 9, 0, 7); g.fill();
            g.strokeStyle = C.bg; g.lineWidth = 2.5; g.beginPath(); g.moveTo(tileX(c) + T / 2 - 10, tileY(r) - T / 2 + 6); g.lineTo(tileX(c) + T / 2 - 7, tileY(r) - T / 2 + 9); g.lineTo(tileX(c) + T / 2 - 2, tileY(r) - T / 2 + 3); g.stroke();
          } else if (inBeam(b, r, c) && b.phase !== 'fire') { g.fillStyle = hexA(C.red, k * (0.7 + 0.3 * pulse)); rr(tileX(c) - T / 2, tileY(r) - T / 2, T, T, 16); g.fill(); }
        }
        continue;
      }
      if (b.kind === 'full') {
        if (b.phase === 'fire') {
          const f = 1 - (b.t - b.aim - b.warn) / b.fire;
          for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (inBeam(b, r, c)) { glow(C.red, 20); g.fillStyle = hexA('#ff8aa0', f * 0.85); rr(tileX(c) - T / 2 - 4, tileY(r) - T / 2 - 4, T + 8, T + 8, 18); g.fill(); noGlow(); }
        }
        continue;
      }
      const [x1, y1, x2, y2] = beamLine(b);
      if (b.phase === 'warn' || b.phase === 'aim') {
        const k = b.phase === 'aim' ? 0.3 : 0.5 + (b.t - b.aim) / b.warn * 0.5;
        g.strokeStyle = hexA(C.red, (0.45 + 0.55 * pulse) * k); g.lineWidth = b.phase === 'aim' ? 1.5 : 2 + k * 4;
        g.setLineDash([10, 8]); g.lineDashOffset = -TT * 60; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
        // znaczniki krawędzi
        const ang = Math.atan2(y2 - y1, x2 - x1);
        g.fillStyle = hexA(C.red, 0.5 + 0.5 * pulse);
        for (const [px, py, a] of [[x1, y1, ang], [x2, y2, ang + Math.PI]]) {
          const ex = clamp(px, 8, W - 8), ey = clamp(py, BY - 20, BY + BH + 20);
          g.save(); g.translate(ex, ey); g.rotate(a); g.beginPath(); g.moveTo(9, 0); g.lineTo(-5, -8); g.lineTo(-5, 8); g.closePath(); g.fill(); g.restore();
        }
      } else {
        const f = 1 - (b.t - b.aim - b.warn) / b.fire, wdt = T * 0.95 * (0.6 + 0.4 * f);
        g.save(); g.lineCap = 'round';
        glow(C.red, 30); g.strokeStyle = hexA(C.red, 0.55 * f + 0.2); g.lineWidth = wdt; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        g.strokeStyle = hexA('#ff9fb2', 0.9 * f); g.lineWidth = wdt * 0.45; g.stroke();
        g.strokeStyle = hexA('#ffffff', f); g.lineWidth = wdt * 0.15; g.stroke(); noGlow();
        g.restore();
        if (Math.random() < 0.8) { const p = Math.random(); parts.push({ x: lerp(x1, x2, p), y: lerp(y1, y2, p), vx: rand(-120, 120), vy: rand(-120, 120), life: 0.25, max: 0.25, color: pick(['#fff', C.red, '#ffb3c1']), size: rand(2, 4), grav: 0 }); }
      }
    }
  }
  // ───────────────────────── Bajty (monety danych) ─────────────────────────
  function drawBytes() {
    for (const b of bytes) {
      if (b.life < 1.5 && b.fd === 0 && Math.sin(TT * 25) > 0) continue;
      const s = (b.gold ? 9 : 7) * (b.life < 1.5 ? 0.6 + 0.4 * (b.life / 1.5) : 1) * (b.pop ? 1 - b.pop / 0.25 : 1);
      const y = b.y + (b.fd ? 0 : Math.sin(b.bob) * 3);
      if (b.fd) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(lerp(b.sx, b.tx, Math.min(1, b.ft / b.fd)), lerp(b.sy, b.ty, Math.min(1, b.ft / b.fd)) + 8, 6, 2, 0, 0, 7); g.fill(); }
      const sq = Math.abs(Math.cos(b.rot * 0.9)) * 0.75 + 0.25; // obrót monety
      g.save(); g.translate(b.x, y); g.scale(sq, 1);
      g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 4; g.shadowOffsetY = 2;
      const gr = g.createLinearGradient(0, -s, 0, s);
      if (b.gold) { gr.addColorStop(0, '#FFF1A6'); gr.addColorStop(0.5, '#FFC400'); gr.addColorStop(1, '#C98A00'); }
      else { gr.addColorStop(0, '#C9FBFF'); gr.addColorStop(0.5, '#22D3EE'); gr.addColorStop(1, '#0891B2'); }
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); noGlow(); g.shadowOffsetY = 0;
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, s * 0.72, 0, 7); g.stroke();
      if (sq > 0.5) text('B', 0, 0.5, s * 1.05, b.gold ? '#8A5A00' : '#035968', 'center', FONT, 800);
      g.restore();
      if (b.gold && Math.sin(TT * 7 + b.bob) > 0.85) { g.fillStyle = '#fff'; star(b.x + 9, y - 10, 3.5, 1.2); }
    }
  }

  // ───────────────────────── Okienka „Błąd systemu” (alert) ─────────────────────────
  function drawPopups() {
    for (const p of popups) {
      const x = BX + p.c * SX - 6, y = BY + p.r * SY - 6, w = (p.w - 1) * SX + T + 12, h = (p.h - 1) * SY + T + 12;
      const s = 0.7 + 0.3 * easeBack(p.in);
      g.save(); g.translate(x + w / 2, y + h / 2); g.scale(s, s); g.translate(-w / 2, -h / 2);
      if (p.t < 0.3) g.globalAlpha = p.t / 0.3;
      g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
      g.fillStyle = 'rgba(44,44,48,0.97)'; rr(0, 0, w, h, 14); g.fill(); noGlow(); g.shadowOffsetY = 0;
      const okH = 40;
      if (p.h > 1) {
        g.fillStyle = '#FF9F0A'; g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w / 2 + 13, 36); g.lineTo(w / 2 - 13, 36); g.closePath(); g.fill();
        text('!', w / 2, 29, 13, '#000', 'center', FONT, 800);
        text('Błąd systemu', w / 2, 56, 16, '#fff', 'center', FONT, 600);
        text('Wirusik.exe nie odpowiada.', w / 2, 80, 12.5, 'rgba(235,235,245,0.7)', 'center', FONT, 400);
        text(`Zamknięcie za ${Math.ceil(p.t)} s`, w / 2, 98, 12.5, 'rgba(235,235,245,0.7)', 'center', FONT, 400);
      } else {
        text('Błąd systemu', w / 2, 15, 14, '#fff', 'center', FONT, 600);
        text('Aplikacja nie odpowiada.', w / 2, 33, 11.5, 'rgba(235,235,245,0.7)', 'center', FONT, 400);
      }
      g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, h - okH, w, 1);
      text('OK', w / 2, h - okH / 2 + 1, 16, '#0A84FF', 'center', FONT, 600);
      g.restore();
      buttons.push({ x, y: y + h - okH, w, h: okH, id: 'popup', p });
    }
  }
  const easeBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  // ───────────────────────── Efekty ─────────────────────────
  function drawFx() {
    for (const rg of rings) {
      if (rg.t < 0) continue;
      const p = rg.t / rg.dur; g.strokeStyle = hexA(rg.color, (1 - p) * 0.8); g.lineWidth = rg.width * (1 - p * 0.5);
      g.beginPath(); g.arc(rg.x, rg.y, lerp(rg.r0, rg.r1, 1 - Math.pow(1 - p, 2)), 0, 7); g.stroke();
    }
    for (const p of parts) {
      g.globalAlpha = Math.min(1, p.life / p.max * 1.4); g.fillStyle = p.color;
      const s = (p.sq ? p.size * (p.life / p.max) : p.size) * 0.55; g.beginPath(); g.arc(p.x, p.y, s, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    for (const f of flyers) {
      const p = f.t / f.dur, e = p * p, x = lerp(f.x0, SCORE_POS.x + 40, e), y = lerp(f.y0, SCORE_POS.y, e) - Math.sin(p * Math.PI) * 40;
      g.fillStyle = f.gold ? '#FFC400' : '#22D3EE'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
    }
    for (const b of banners) { // mini‑powiadomienie nad ikoną
      const a = b.t < 0.15 ? b.t / 0.15 : b.t > 0.85 ? 1 - (b.t - 0.85) / 0.25 : 1;
      g.globalAlpha = Math.max(0, a);
      g.font = `500 12px ${FONT}`; const w = Math.min(250, g.measureText(b.str).width + 44), x = clamp(b.x - w / 2, 10, W - w - 10), y = b.y - 18 - (1 - a) * 8;
      g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
      g.fillStyle = 'rgba(245,245,247,0.96)'; rr(x, y, w, 32, 12); g.fill(); noGlow(); g.shadowOffsetY = 0;
      appIcon('notif', x + 17, y + 16, 20, { shadow: false, static: true });
      text(b.str, x + 33, y + 16.5, 12, '#1C1C1E', 'left', FONT, 500);
      g.globalAlpha = 1;
    }
    for (const f of floats) {
      const p = f.t / f.dur, pop = p < 0.15 ? easeBack(p / 0.15) : 1, a = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
      g.save(); g.translate(clamp(f.x, 80, W - 80), f.y - p * 50); g.scale(pop, pop); g.globalAlpha = a;
      g.font = `800 ${f.size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(f.str, 0, 0); g.fillStyle = f.color; g.fillText(f.str, 0, 0);
      g.restore();
    }
  }

  // ───────────────────────── Tło i elementy ekranu głównego ─────────────────────────
  function drawBackground() {
    const k = scale * dpr;
    if (!wall || wallK !== k) makeWallpaper(k);
    g.drawImage(wall, 0, 0, W, H);
  }
  function clockStr() {
    const d = new Date(); let s = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    if (S.mode === 'play' && (TT % 5) < 0.14) { const i = Math.floor(TT * 50) % s.length; if (s[i] !== ':') s = s.slice(0, i) + pick(['#', '7', '%', '0']) + s.slice(i + 1); }
    return s;
  }
  function drawStatusBar() {
    text(clockStr(), 54, 27, 16.5, '#fff', 'center', FONT, 600);
    // wyspa
    g.fillStyle = '#000'; rr(W / 2 - 62, 11, 124, 35, 17.5); g.fill();
    g.fillStyle = '#16161a'; g.beginPath(); g.arc(W / 2 + 44, 28.5, 6, 0, 7); g.fill();
    g.fillStyle = '#1d2a4a'; g.beginPath(); g.arc(W / 2 + 44, 28.5, 3, 0, 7); g.fill();
    // zasięg
    const bx = 288;
    for (let i = 0; i < 4; i++) { g.fillStyle = '#fff'; rr(bx + i * 5, 32 - (i + 1) * 3 - 1, 3, (i + 1) * 3 + 1, 1); g.fill(); }
    // wi‑fi
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = 'round';
    for (const r of [4, 8, 12]) { g.beginPath(); g.arc(323, 33, r, -Math.PI * 0.76, -Math.PI * 0.24); g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(323, 32, 1.6, 0, 7); g.fill();
    // bateria = życie (zielona z piorunem przy tarczy)
    const sh = S.mode !== 'menu' && hero.shield > 0, lv = S.mode === 'menu' ? 0.82 : Math.max(0.08, hero.hp / 3);
    const col = sh ? '#30D158' : lv < 0.4 ? '#FF3B30' : '#fff';
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1; rr(341.5, 21.5, 25, 12, 3.5); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.45)'; rr(368, 25, 2, 5, 1); g.fill();
    g.fillStyle = col; rr(343.5, 23.5, 21 * (sh ? 1 : lv), 8, 2); g.fill();
    if (sh) { g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(355, 19); g.lineTo(350, 28); g.lineTo(354, 28); g.lineTo(352, 36); g.lineTo(359, 26); g.lineTo(355, 26); g.closePath(); g.fill(); g.stroke(); }
  }
  function heart(x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s / 16, s / 16); g.fillStyle = col; g.beginPath();
    g.moveTo(0, 6); g.bezierCurveTo(-9, -1, -8, -9, -3.5, -8); g.bezierCurveTo(-1.5, -7.6, 0, -6, 0, -4.5); g.bezierCurveTo(0, -6, 1.5, -7.6, 3.5, -8); g.bezierCurveTo(8, -9, 9, -1, 0, 6); g.fill(); g.restore();
  }
  function iconBtn(x, y, r, kind, id) {
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.lineCap = 'round';
    if (kind === 'pause') { rr(x - 5, y - 6.5, 3.4, 13, 1.2); g.fill(); rr(x + 1.6, y - 6.5, 3.4, 13, 1.2); g.fill(); }
    if (kind === 'sound') {
      g.beginPath(); g.moveTo(x - 8, y - 3); g.lineTo(x - 4, y - 3); g.lineTo(x + 1, y - 8); g.lineTo(x + 1, y + 8); g.lineTo(x - 4, y + 3); g.lineTo(x - 8, y + 3); g.closePath(); g.fill();
      if (save.muted) { g.beginPath(); g.moveTo(x + 4, y - 4); g.lineTo(x + 10, y + 4); g.moveTo(x + 10, y - 4); g.lineTo(x + 4, y + 4); g.stroke(); }
      else { g.beginPath(); g.arc(x + 1, y, 5, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(x + 1, y, 9, -0.9, 0.9); g.stroke(); }
    }
    buttons.push({ x: x - r - 6, y: y - r - 6, w: r * 2 + 12, h: r * 2 + 12, id });
  }
  function drawWidget() {
    const { x, y, w, h } = WG;
    frost(x, y, w, h, 24);
    // nagłówek
    appIcon('hero', x + 26, y + 20, 22, { shadow: false });
    text('WIRUSIK', x + 44, y + 20.5, 12, 'rgba(255,255,255,0.75)', 'left', FONT, 600);
    text(`Antywirus v${S.phase + 1}.0`, x + 104, y + 20.5, 12, S.phase >= 3 ? '#FF6961' : 'rgba(255,255,255,0.45)', 'left', FONT, 500);
    iconBtn(x + w - 58, y + 21, 13, 'sound', 'mute');
    iconBtn(x + w - 24, y + 21, 13, 'pause', 'pause');
    // wynik
    const bump = 1 + S.scoreBump * 0.6;
    g.save(); g.translate(SCORE_POS.x, SCORE_POS.y + 2); g.scale(bump, bump);
    text(fmt(S.shown), 0, 0, 30, '#fff', 'left', FONT, 700);
    g.font = `700 30px ${FONT}`; const sw = g.measureText(fmt(S.shown)).width;
    text('B', sw + 5, 4, 15, 'rgba(255,255,255,0.55)', 'left', FONT, 600);
    g.restore();
    // combo
    if (S.mult > 1 || S.comboBreak > 0) {
      const brk = S.comboBreak > 0, cx = COMBO_POS.x + (brk ? Math.sin(TT * 70) * 3 : 0);
      g.fillStyle = brk ? 'rgba(255,59,48,0.85)' : '#AF52DE'; rr(cx - 4, SCORE_POS.y - 11, 58, 26, 13); g.fill();
      text(brk ? '×1' : '×' + S.mult, cx + 16, SCORE_POS.y + 2.5, 15, '#fff', 'center', FONT, 800);
      if (!brk) {
        g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx + 39, SCORE_POS.y + 2, 6.5, 0, 7); g.stroke();
        g.strokeStyle = '#fff'; g.beginPath(); g.arc(cx + 39, SCORE_POS.y + 2, 6.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(S.comboT / 1.6, 0, 1)); g.stroke();
      }
    }
    // życia
    for (let i = 0; i < 3; i++) {
      const p = HEART_POS(i), on = i < hero.hp;
      const beat = on && hero.hp === 1 ? 1 + Math.max(0, Math.sin(TT * 7)) * 0.15 : 1;
      heart(p.x, p.y + 2, 20 * beat, on ? '#FF375F' : 'rgba(255,255,255,0.18)');
    }
    // skan systemu
    const sy = y + 88, scan = S.scan, hi = scan > 0.85, mid = scan > 0.6;
    const col = hi ? '#FF3B30' : mid ? '#FF9F0A' : 'rgba(255,255,255,0.85)';
    const st = drone.stun > 0 ? 'Ogłuszony' : hi ? 'Wykryto!' : mid ? 'Skanowanie…' : 'Bezpieczny';
    text('Skan systemu', x + 20, sy, 12, 'rgba(255,255,255,0.6)', 'left', FONT, 500);
    const bx = x + 108, bw = w - 108 - 120;
    g.fillStyle = 'rgba(255,255,255,0.14)'; rr(bx, sy - 3, bw, 6, 3); g.fill();
    g.save(); if (hi && Math.sin(TT * 18) > 0) g.globalAlpha = 0.55;
    g.fillStyle = drone.stun > 0 ? '#7CC8FF' : col; rr(bx, sy - 3, Math.max(6, bw * scan), 6, 3); g.fill(); g.restore();
    if (S.scanFlash > 0) { g.fillStyle = `rgba(255,255,255,${S.scanFlash * 2})`; rr(bx, sy - 3, bw, 6, 3); g.fill(); }
    text(st, x + w - 20, sy, 12, drone.stun > 0 ? '#7CC8FF' : hi ? '#FF6961' : mid ? '#FFB340' : 'rgba(255,255,255,0.6)', 'right', FONT, 600);
  }
  function drawPageDots(y = 714) {
    frost(W / 2 - 30, y - 9, 60, 18, 9, 'rgba(30,32,44,0.3)', 0);
    for (let i = 0; i < 3; i++) { g.fillStyle = i === 1 ? '#fff' : 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(W / 2 - 14 + i * 14, y, 3.4, 0, 7); g.fill(); }
  }
  function drawDock() {
    const x = 12, y = 730, w = W - 24, h = 92;
    frost(x, y, w, h, 32, 'rgba(40,42,56,0.42)', 0.07);
    const menu = S.mode === 'menu' || (S.mode === 'upgrades' && S.prev === 'menu');
    const items = [['battery', hero.shield, hero.shieldMax], ['camera', drone.stun, upgVal('camera')], ['music', hero.speed, upgVal('music')], ['wifi', hero.magnet, 5]];
    items.forEach(([k, v, max], i) => {
      const cx = x + w / 2 + (i - 1.5) * 84, cy = y + h / 2 - 2, on = v > 0;
      const pulse = on ? 1 + Math.max(0, Math.sin(TT * 6)) * 0.03 : 1;
      g.save(); g.translate(cx, cy); g.scale(pulse, pulse);
      appIcon(k, 0, 0, 58, { anim: on ? TT : 0, alpha: menu || on ? 1 : 0.42, static: !on });
      g.restore();
      if (on && !menu) {
        g.fillStyle = 'rgba(0,0,0,0.45)'; rr(cx - 22, cy + 34, 44, 5, 2.5); g.fill();
        g.fillStyle = '#fff'; rr(cx - 22, cy + 34, 44 * clamp(v / max, 0, 1), 5, 2.5); g.fill();
      }
    });
  }
  function drawHomeBar(dark) { g.fillStyle = dark ? 'rgba(0,0,0,0.85)' : 'rgba(255,255,255,0.9)'; rr(W / 2 - 67, H - 9, 134, 5, 2.5); g.fill(); }

  // ───────────────────────── Przyciski systemowe ─────────────────────────
  function button(x, y, w, h, label, id, o = {}) {
    const st = o.style || 'filled';
    const pressScale = o.pulse ? 1 + Math.sin(TT * 3) * 0.02 : 1;
    g.save(); g.translate(x + w / 2, y + h / 2); g.scale(pressScale, pressScale);
    const r = o.r != null ? o.r : 14;
    if (st === 'filled') { g.fillStyle = o.color || '#0A84FF'; rr(-w / 2, -h / 2, w, h, r); g.fill(); }
    if (st === 'gray') { g.fillStyle = 'rgba(120,120,128,0.32)'; rr(-w / 2, -h / 2, w, h, r); g.fill(); }
    if (st === 'tinted') { g.fillStyle = hexA(o.color || '#0A84FF', 0.2); rr(-w / 2, -h / 2, w, h, r); g.fill(); }
    const tc = st === 'filled' ? '#fff' : st === 'gray' ? '#fff' : (o.color || '#0A84FF');
    if (o.icon) { appIcon(o.icon, -w / 2 + 26, 0, 24, { shadow: false }); text(label, 6, 0.5, o.size || 16, tc, 'center', FONT, 600); }
    else text(label, 0, 0.5, o.size || 17, o.disabled ? 'rgba(255,255,255,0.35)' : tc, 'center', FONT, 600);
    g.restore();
    buttons.push({ x, y, w, h, id, ...o.data });
  }
  function dim(a = 0.5) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H); }
  function wrapText(str, x, y, maxW, size, color, lh, weight = 400, align = 'center') {
    g.font = `${weight} ${size}px ${FONT}`; const words = str.split(' '); let line = '', yy = y;
    for (const wd of words) { const t2 = line ? line + ' ' + wd : wd; if (g.measureText(t2).width > maxW && line) { text(line, x, yy, size, color, align, FONT, weight); line = wd; yy += lh; } else line = t2; }
    if (line) text(line, x, yy, size, color, align, FONT, weight);
    return yy;
  }
  // alert w stylu systemowym: przyciski pionowo
  function alertBox(title, msg, acts, extra) {
    const w = 270, x = (W - w) / 2;
    g.font = `400 13px ${FONT}`;
    const lines = Math.ceil(g.measureText(msg).width * 1.08 / (w - 32));
    const bodyH = 20 + 22 + lines * 17 + (extra ? extra.h : 0) + 14;
    const h = bodyH + acts.length * 44, y = (H - h) / 2;
    frost(x, y, w, h, 14, 'rgba(40,40,46,0.78)', 0);
    text(title, W / 2, y + 30, 17, '#fff', 'center', FONT, 600);
    wrapText(msg, W / 2, y + 54, w - 32, 13, 'rgba(255,255,255,0.85)', 17, 400);
    if (extra) extra.draw(y + 54 + lines * 17);
    acts.forEach((a, i) => {
      const by = y + bodyH + i * 44;
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(x, by, w, 0.8);
      text(a.label, W / 2, by + 22.5, 17, a.color || '#0A84FF', 'center', FONT, a.bold ? 600 : 400);
      buttons.push({ x, y: by, w, h: 44, id: a.id });
    });
  }

  // ───────────────────────── Ekran blokady (menu) ─────────────────────────
  function drawMenu() {
    const now = new Date();
    // kłódka
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 2.2;
    g.beginPath(); g.arc(W / 2, 72, 5.5, Math.PI, 0); g.stroke(); rr(W / 2 - 8, 72, 16, 12, 3); g.fill();
    text(`${DAYS_LONG[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`, W / 2, 108, 19, 'rgba(255,255,255,0.9)', 'center', FONT, 500);
    const clk = now.getHours() + ':' + String(now.getMinutes()).padStart(2, '0');
    g.save(); g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 20;
    text(clk, W / 2, 172, 92, 'rgba(255,255,255,0.95)', 'center', FONT, 700); g.restore();
    // powiadomienie gry
    const nx = 14, ny = 248, nw = W - 28, nh = 148;
    frost(nx, ny, nw, nh, 22, 'rgba(40,42,56,0.5)', 0.06);
    appIcon('hero', nx + 30, ny + 32, 38, { shadow: false, mood: (TT % 4) < 0.3 ? 'smug' : 'happy' });
    text('WIRUSIK', nx + 58, ny + 23, 13, 'rgba(255,255,255,0.6)', 'left', FONT, 500);
    text('teraz', nx + nw - 16, ny + 23, 13, 'rgba(255,255,255,0.5)', 'right', FONT, 400);
    text('Ekran główny jest bezbronny', nx + 58, ny + 42, 15, '#fff', 'left', FONT, 600);
    text(save.best ? `Rekord: ${fmt(save.best)} B · Portfel: ${fmt(save.wallet)} B` : 'Zainfekuj aplikacje, zanim wykryje Cię skaner.', nx + 58, ny + 61, 13, 'rgba(255,255,255,0.75)', 'left', FONT, 400);
    button(nx + 14, ny + 86, nw - 28, 46, 'Graj', 'start', { pulse: true, r: 13 });
    // jak grać
    const hx = 14, hy = 410, hw = W - 28, hh = 228;
    frost(hx, hy, hw, hh, 22, 'rgba(40,42,56,0.5)', 0.06);
    text('Jak grać', hx + 18, hy + 24, 15, '#fff', 'left', FONT, 600);
    text('Stuknij ikonę obok lub przesuń palcem', hx + hw - 16, hy + 24, 12, 'rgba(255,255,255,0.55)', 'right', FONT, 400);
    const items = [['cal', 'Aplikacja', '+10 B'], ['battery', 'Bateria', 'tarcza'], ['camera', 'Aparat', 'oślepia'], ['music', 'Muzyka', 'szybciej'],
      ['notif', 'Powiadom.', 'bajty'], ['wifi', 'Wi‑Fi', 'magnes'], ['update', 'Aktualiz.', 'ryzyko'], ['trash', 'Kosz', 'unikaj!']];
    items.forEach(([k, n, d], i) => {
      const cx = hx + hw / 2 + ((i % 4) - 1.5) * 84, cy = hy + 70 + Math.floor(i / 4) * 92;
      appIcon(k, cx, cy, 44, { anim: TT + i, static: true });
      text(n, cx, cy + 32, 12, '#fff', 'center', FONT, 500);
      text(d, cx, cy + 48, 11, k === 'trash' ? '#FF8A80' : 'rgba(255,255,255,0.55)', 'center', FONT, 400);
    });
    // skróty
    for (const [cx, kind, label, id] of [[58, 'upgrade', 'Ulepszenia', 'upgrades'], [W - 58, 'hero', 'Skórki', 'skins']]) {
      frost(cx - 26, 690, 52, 52, 26, 'rgba(40,42,56,0.5)', 0);
      appIcon(kind, cx, 716, 30, { shadow: false });
      text(label, cx, 756, 11, 'rgba(255,255,255,0.75)', 'center', FONT, 500);
      buttons.push({ x: cx - 34, y: 682, w: 68, h: 84, id });
    }
    // hero „spaceruje” po ekranie blokady
    const hp = (TT * 0.25) % 2, hxp = lerp(130, 260, hp < 1 ? hp : 2 - hp), hop = Math.abs(Math.sin(TT * 5)) * 10;
    drawHero(hxp, 716 - hop, { R: 13, mood: 'happy', look: { x: hp < 1 ? 1 : -1, y: 0 } });
    const a = 0.55 + 0.45 * Math.sin(TT * 2.5);
    text('Przesuń w górę, aby grać', W / 2, 800 - a * 3, 14, `rgba(255,255,255,${0.4 + a * 0.5})`, 'center', FONT, 500);
    buttons.push({ x: 0, y: 772, w: W, h: H - 772, id: 'start' });
  }

  // ───────────────────────── Drugie życie / reklama ─────────────────────────
  function drawRevive() {
    dim(0.45);
    const left = Math.max(0, S.reviveT);
    alertBox('Przywrócić Wirusika?', 'Obejrzyj krótką reklamę i wróć z 1 życiem oraz tarczą.', [
      { label: `Obejrzyj reklamę (${Math.ceil(left)})`, id: 'ad', bold: true },
      { label: 'Nie, dzięki', id: 'noRevive' },
    ], {
      h: 62, draw: y => {
        const cx = W / 2, cy = y + 32;
        g.strokeStyle = 'rgba(255,255,255,0.15)'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 24, 0, 7); g.stroke();
        g.strokeStyle = '#0A84FF'; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / 5)); g.stroke();
        drawHero(cx, cy, { R: 11, mood: 'x' });
      },
    });
  }
  function drawAd() {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 120, 0, 700); gr.addColorStop(0, '#FF8A3D'); gr.addColorStop(1, '#E0306B');
    g.fillStyle = gr; rr(24, 140, W - 48, 520, 28); g.fill();
    text('RAM PLUS', W / 2, 230, 40, '#fff', 'center', FONT, 800);
    text('Pobierz więcej pamięci.', W / 2, 272, 18, 'rgba(255,255,255,0.9)', 'center', FONT, 500);
    text('(To nie działa. Nigdy.)', W / 2, 298, 13, 'rgba(255,255,255,0.7)', 'center', FONT, 400);
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(255,255,255,0.2)'; rr(64, 350 + i * 70, W - 128, 50, 12); g.fill(); g.fillStyle = '#fff'; rr(64, 350 + i * 70, (W - 128) * clamp((1.6 - S.adT) / 1.6 * (3 - i) / 1.5, 0, 1), 50, 12); g.fill(); text(['4 GB', '16 GB', '∞ GB'][i], W / 2, 375 + i * 70, 18, '#E0306B', 'center', FONT, 800); }
    g.fillStyle = 'rgba(255,255,255,0.18)'; rr(16, 60, 72, 26, 13); g.fill(); text('Reklama', 52, 73.5, 12, '#fff', 'center', FONT, 600);
    g.fillStyle = 'rgba(255,255,255,0.18)'; rr(W - 106, 60, 90, 26, 13); g.fill(); text(`Wróć za ${Math.ceil(S.adT)} s`, W - 61, 73.5, 12, '#fff', 'center', FONT, 600);
    drawHomeBar(false);
  }

  // ───────────────────────── Koniec gry (arkusz) ─────────────────────────
  function drawOver() {
    const p = Math.min(1, S.overT / 0.35), e = 1 - Math.pow(1 - p, 3);
    dim(0.5 * e);
    const top = lerp(H, 118, e);
    g.save(); g.translate(0, top);
    g.fillStyle = '#1C1C1E'; rr(0, 0, W, H + 40, 28); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; rr(W / 2 - 18, 7, 36, 5, 2.5); g.fill();
    appIcon('hero', W / 2, 62, 64, { mood: 'x' });
    text('Wirusik.exe przeniesiony', W / 2, 122, 20, '#fff', 'center', FONT, 700);
    text('do kwarantanny', W / 2, 146, 20, '#fff', 'center', FONT, 700);
    text('…ale wróci.', W / 2, 170, 14, 'rgba(235,235,245,0.6)', 'center', FONT, 400);
    text(fmt(S.score), W / 2 - 10, 222, 50, '#fff', 'center', FONT, 800);
    g.font = `800 50px ${FONT}`; text('B', W / 2 - 10 + g.measureText(fmt(S.score)).width / 2 + 16, 230, 22, 'rgba(235,235,245,0.5)', 'center', FONT, 700);
    if (S.newBest) { g.fillStyle = 'rgba(48,209,88,0.2)'; rr(W / 2 - 64, 254, 128, 26, 13); g.fill(); text('Nowy rekord!', W / 2, 267.5, 13, '#30D158', 'center', FONT, 700); }
    else text(`Rekord: ${fmt(save.best)} B`, W / 2, 267, 13, 'rgba(235,235,245,0.6)', 'center', FONT, 500);
    // statystyki
    const sx = 16, sw = W - 32;
    g.fillStyle = '#2C2C2E'; rr(sx, 296, sw, 66, 14); g.fill();
    const st = [[S.stats.tiles, 'Infekcje'], [S.stats.dodges, 'Uniki'], ['×' + S.bestMult, 'Max combo'], [Math.floor(S.time) + ' s', 'Czas']];
    st.forEach(([v, l], i) => {
      const cx = sx + sw / 8 + i * sw / 4;
      if (i) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(sx + i * sw / 4, 310, 1, 38); }
      text(String(v), cx, 320, 19, '#fff', 'center', FONT, 700); text(l, cx, 344, 11.5, 'rgba(235,235,245,0.55)', 'center', FONT, 400);
    });
    // portfel
    g.fillStyle = '#2C2C2E'; rr(sx, 372, sw, 92, 14); g.fill();
    appIcon('notif', sx + 30, 400, 32, { shadow: false, static: true });
    text('Zarobione bajty', sx + 56, 393, 15, '#fff', 'left', FONT, 500);
    text(`Portfel: ${fmt(save.wallet)} B`, sx + 56, 411, 12.5, 'rgba(235,235,245,0.55)', 'left', FONT, 400);
    text('+' + fmt(S.gain) + ' B', sx + sw - 16, 400, 17, '#30D158', 'right', FONT, 700);
    const nxt = UPG.map(u => lvl(u.id) < 5 ? COSTS[lvl(u.id)] : Infinity).reduce((a, b) => Math.min(a, b), Infinity);
    if (nxt < Infinity) {
      const pr = clamp(save.wallet / nxt, 0, 1);
      g.fillStyle = 'rgba(255,255,255,0.1)'; rr(sx + 16, 434, sw - 32 - (S.doubled ? 0 : 120), 6, 3); g.fill();
      g.fillStyle = pr >= 1 ? '#30D158' : '#0A84FF'; rr(sx + 16, 434, (sw - 32 - (S.doubled ? 0 : 120)) * pr, 6, 3); g.fill();
      text(pr >= 1 ? 'Stać Cię na ulepszenie!' : `Do ulepszenia: ${fmt(nxt - save.wallet)} B`, sx + 16, 452, 11.5, pr >= 1 ? '#30D158' : 'rgba(235,235,245,0.55)', 'left', FONT, 500);
    }
    if (!S.doubled) {
      g.restore(); button(sx + sw - 120, top + 428, 104, 30, '×2 · Reklama', 'double', { style: 'tinted', size: 13, r: 15 }); g.save(); g.translate(0, top);
    }
    g.restore();
    button(sx, top + 482, sw, 54, 'Jeszcze raz', 'retry', { r: 14, pulse: S.overT > 1 });
    button(sx, top + 546, sw / 2 - 5, 48, 'Ulepszenia', 'upgrades', { style: 'gray', size: 15, icon: 'upgrade' });
    button(sx + sw / 2 + 5, top + 546, sw / 2 - 5, 48, 'Skórki', 'skins', { style: 'gray', size: 15, icon: 'hero' });
    text('Wróć do menu', W / 2, top + 626, 15, '#0A84FF', 'center', FONT, 500);
    buttons.push({ x: W / 2 - 80, y: top + 606, w: 160, h: 40, id: 'menu' });
    drawHomeBar(false);
  }
  function drawPause() {
    dim(0.4);
    alertBox('Pauza', 'Antywirus też czeka. Na razie.', [
      { label: 'Wznów', id: 'resume', bold: true },
      { label: 'Wyjdź do menu', id: 'menu', color: '#FF453A' },
    ]);
  }

  // ───────────────────────── Ulepszenia (ustawienia) ─────────────────────────
  function drawUpgrades() {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    drawStatusBar();
    text('‹ Wróć', 16, 74, 17, '#0A84FF', 'left', FONT, 400);
    buttons.push({ x: 0, y: 54, w: 110, h: 40, id: 'back' });
    text('Ulepszenia', 16, 120, 34, '#fff', 'left', FONT, 700);
    g.fillStyle = '#1C1C1E'; rr(W - 150, 106, 134, 30, 15); g.fill();
    appIcon('notif', W - 134, 121, 20, { shadow: false, static: true });
    text(fmt(save.wallet) + ' B', W - 26, 121.5, 15, '#fff', 'right', FONT, 600);
    text('ULEPSZENIA ZOSTAJĄ NA ZAWSZE', 32, 166, 12.5, 'rgba(235,235,245,0.5)', 'left', FONT, 400);
    const x = 16, w = W - 32, rh = 86, y0 = 180;
    g.fillStyle = '#1C1C1E'; rr(x, y0, w, rh * UPG.length, 14); g.fill();
    UPG.forEach((u, i) => {
      const y = y0 + i * rh, L = lvl(u.id), max = L >= 5, cost = COSTS[L], can = !max && save.wallet >= cost;
      if (i) { g.fillStyle = 'rgba(84,84,88,0.5)'; g.fillRect(x + 66, y, w - 66, 0.8); }
      appIcon(u.icon, x + 34, y + rh / 2, 38, { shadow: false, static: true });
      text(u.name, x + 66, y + 22, 16, '#fff', 'left', FONT, 500);
      text(u.desc, x + 66, y + 42, 12.5, 'rgba(235,235,245,0.6)', 'left', FONT, 400);
      text(max ? u.fmt(u.vals[L]) : `${u.fmt(u.vals[L])} → ${u.fmt(u.vals[L + 1])}`, x + 66, y + 62, 12.5, max ? '#30D158' : '#64D2FF', 'left', FONT, 500);
      for (let d = 0; d < 5; d++) { g.fillStyle = d < L ? '#30D158' : 'rgba(255,255,255,0.16)'; rr(x + w - 104 + d * 19, y + 64, 15, 5, 2.5); g.fill(); }
      if (max) text('MAKS.', x + w - 56, y + 34, 14, '#30D158', 'center', FONT, 700);
      else button(x + w - 104, y + 18, 90, 32, fmt(cost) + ' B', 'buy', { style: can ? 'filled' : 'gray', size: 14, r: 16, data: { u } });
    });
    wrapText('Bajty zdobywasz w każdej rozgrywce. Reklama po grze podwaja wypłatę.', 32, y0 + rh * UPG.length + 22, W - 64, 12.5, 'rgba(235,235,245,0.45)', 17, 400, 'left');
    drawHomeBar(false);
  }

  // ───────────────────────── Baner nowej fazy (powiadomienie) ─────────────────────────
  function drawPhaseBanner() {
    if (S.phaseBanner <= 0) return;
    const p = S.phaseBanner / 2.6, a = p > 0.88 ? (1 - p) / 0.12 : p < 0.12 ? p / 0.12 : 1, e = 1 - Math.pow(1 - clamp(a, 0, 1), 3);
    const x = 10, w = W - 20, h = 76, y = lerp(-h, 52, e);
    g.save(); g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 24; g.shadowOffsetY = 6;
    g.fillStyle = 'rgba(30,30,34,0.97)'; rr(x, y, w, h, 22); g.fill(); g.restore();
    appIcon('shield', x + 32, y + h / 2, 40, { shadow: false });
    text('ANTYWIRUS', x + 62, y + 20, 13, 'rgba(255,255,255,0.55)', 'left', FONT, 500);
    text('teraz', x + w - 16, y + 20, 13, 'rgba(255,255,255,0.45)', 'right', FONT, 400);
    text('Zaktualizowano bazę wirusów', x + 62, y + 40, 15, '#fff', 'left', FONT, 600);
    text(`Wersja ${S.phase + 1}.0 · ${PHASES[S.phase].name}`, x + 62, y + 58, 13, '#FF6961', 'left', FONT, 500);
  }

  // ───────────────────────── Render ─────────────────────────
  function render() {
    buttons = [];
    const k = scale * dpr;
    g.setTransform(k, 0, 0, k, 0, 0);
    drawBackground();
    const upFromMenu = S.mode === 'upgrades' && S.prev === 'menu';
    if (S.mode === 'menu' || upFromMenu) {
      drawStatusBar(); drawMenu(); drawHomeBar(false);
      if (upFromMenu) drawUpgrades();
    } else {
      const sh = S.shake > 0 && !reducedShake ? S.shake : 0;
      drawStatusBar();
      drawWidget();
      drawPageDots();
      drawDock();
      drawHomeBar(false);
      g.save(); if (sh) g.translate(rand(-sh, sh), rand(-sh, sh));
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawTile(r, c);
      drawBeams(true);
      drawBytes();
      if (hero.alive) { if (!(hero.inv > 0 && Math.sin(TT * 35) > 0.3 && S.mode === 'play')) drawHero(hero.x, hero.y, { live: true }); }
      drawPopups();
      drawBeams(false);
      drawDrone();
      drawFx();
      g.restore();
      drawPhaseBanner();
      if (S.flash > 0) { g.fillStyle = `rgba(255,255,255,${S.flash * 0.92})`; g.fillRect(0, 0, W, H); }
      if (S.hurtV > 0) { const vg = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7); vg.addColorStop(0, 'rgba(255,45,85,0)'); vg.addColorStop(1, `rgba(255,45,85,${S.hurtV * 0.45})`); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
      if (S.mode === 'revive') drawRevive();
      else if (S.mode === 'ad') drawAd();
      else if (S.mode === 'over') drawOver();
      else if (S.mode === 'paused') drawPause();
      else if (S.mode === 'upgrades') drawUpgrades();
    }
    if (S.toast) {
      const a = S.toast.t > 1.5 ? (1.8 - S.toast.t) / 0.3 : Math.min(1, S.toast.t / 0.15);
      g.globalAlpha = Math.max(0, a); g.font = `500 14px ${FONT}`; const w = g.measureText(S.toast.str).width + 40;
      g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 16;
      g.fillStyle = 'rgba(44,44,48,0.96)'; rr(W / 2 - w / 2, 650 - a * 10, w, 40, 20); g.fill(); noGlow();
      text(S.toast.str, W / 2, 670.5 - a * 10, 14, '#fff', 'center', FONT, 500); g.globalAlpha = 1;
    }
    // kompozycja z glitchem ekranu
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.clearRect(0, 0, cv.width, cv.height);
    out.drawImage(buf, 0, 0);
    if (S.glitch > 0 && !reducedShake) {
      const amt = S.glitch / 0.3;
      out.globalCompositeOperation = 'lighter'; out.globalAlpha = 0.14 * amt;
      out.drawImage(buf, -4 * k * amt, 0); out.drawImage(buf, 4 * k * amt, 2 * k * amt);
      out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1;
      for (let i = 0; i < 3; i++) {
        const sy = Math.random() * cv.height, sh2 = rand(3, 16) * k, dx = rand(-12, 12) * k * amt;
        out.drawImage(buf, 0, sy, cv.width, sh2, dx, sy, cv.width, sh2);
      }
    }
  }
  const reducedShake = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ───────────────────────── Wejście ─────────────────────────
  let down = null;
  function toLogical(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale }; }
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
    if (S.mode === 'menu' && dy < -60 && Math.abs(dy) > Math.abs(dx)) { startGame(); return; }
    if (S.mode === 'over' && dy < -60 && Math.abs(dy) > Math.abs(dx)) { startGame(); return; }
    if (S.mode !== 'play') { tap(start.x, start.y); return; }
    const k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
    const dc = Math.round(Math.cos(k * Math.PI / 4)), dr = Math.round(Math.sin(k * Math.PI / 4));
    requestMove(hero.r + dr, hero.c + dc);
  }
  function tap(x, y) {
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { onButton(b); return; }
    }
    if (S.mode !== 'play') return;
    const c = Math.round((x - BX - T / 2) / SX), r = Math.round((y - BY - T / 2) / SY);
    if (inBoard(r, c) && Math.abs(x - tileX(c)) < SX / 2 + 2 && Math.abs(y - tileY(r)) < SY / 2 + 6) requestMove(r, c);
  }
  function onButton(b) {
    SFX.ui(); buzz(5);
    switch (b.id) {
      case 'start': case 'retry': startGame(); break;
      case 'mute': save.muted = !save.muted; persist(); break;
      case 'pause': S.mode = 'paused'; break;
      case 'resume': S.mode = 'play'; break;
      case 'menu': toMenu(); break;
      case 'popup': popups.splice(popups.indexOf(b.p), 1); burst(b.x + 30, b.y + 10, C.blue, 8, 80, 3, 0.3, 0); break;
      case 'ad': S.mode = 'ad'; S.adT = 1.6; break;
      case 'noRevive': gameOver(); break;
      case 'double': if (!S.doubled) { S.doubled = true; save.wallet += S.gain; S.gain *= 2; persist(); SFX.buy(); } break;
      case 'upgrades': S.prev = S.mode; S.mode = 'upgrades'; break;
      case 'back': S.mode = S.prev; break;
      case 'buy': {
        const L = lvl(b.u.id), cost = COSTS[L];
        if (L < 5 && save.wallet >= cost) { save.wallet -= cost; save.upg[b.u.id] = L + 1; persist(); SFX.buy(); glitch(C.green, 0.15); burst(b.x + b.w / 2, b.y + b.h / 2, C.green, 16, 150, 4, 0.5, 0); }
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
    get S() { return S; }, get hero() { return hero; }, get board() { return board; }, get beams() { return beams; }, get buttons() { return buttons; },
    startGame, toMenu, requestMove, launchAttack, launchFull, spawnPopup, makeBeam, gameOver, die,
    setTile(r, c, type) { board[r][c] = newTile(type); },
    beam(kind, idx, aim = 0.6, warn = 0.7) { const b = makeBeam(kind, idx, aim, warn); beams.push(b); aimDrone(b); return b; },
    addScore(n) { addScore(n, false); }, onLand: () => onLand(board[hero.r][hero.c]),
    step(sec) { for (let t = 0; t < sec; t += 1 / 60) update(1 / 60); render(); },
  };
})();
