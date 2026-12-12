/* WIRUSIK — prototyp grywalny (canvas 2D, bez zależności) */
'use strict';
(() => {
  // ───────────────────────── Stałe i paleta ─────────────────────────
  const W = 390, H = 844;
  const C = {
    bg: '#0D1117', bg2: '#161B22', bg3: '#1E2530', cyan: '#00F0FF', violet: '#B14CFF',
    yellow: '#FFE14D', green: '#39FF88', sky: '#7CC8FF', blue: '#3DA9FF', orange: '#FF9A1F',
    red: '#FF2D55', text: '#E6EDF3', muted: '#8B949E', trash: '#8A9A5B', neutral: '#3A4A5C',
  };
  const FONT_T = '"Silkscreen", "JetBrains Mono", monospace';
  const FONT = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';

  const COLS = 4, ROWS = 6, T = 72, GAP = 20, STEP = T + GAP;
  const BW = COLS * T + (COLS - 1) * GAP, BH = ROWS * T + (ROWS - 1) * GAP;
  const BX = (W - BW) / 2, BY = 138;
  const tileX = c => BX + c * STEP + T / 2;
  const tileY = r => BY + r * STEP + T / 2;
  const HERO_R = T * 0.27;

  const PHASES = [
    { score: 0, name: 'Ochrona podstawowa', interval: 6.0, aim: 0.6, warn: 0.7, w: [55, 8, 6, 7, 10, 8, 3, 3] },
    { score: 1500, name: 'Skanowanie w tle', interval: 5.0, aim: 0.5, warn: 0.6, w: [48, 8, 7, 7, 9, 8, 7, 6] },
    { score: 4000, name: 'Ochrona w czasie rzeczywistym', interval: 4.2, aim: 0.45, warn: 0.5, w: [42, 7, 7, 7, 9, 8, 10, 10] },
    { score: 8000, name: 'Tryb paranoi', interval: 3.6, aim: 0.4, warn: 0.45, w: [38, 6, 7, 7, 9, 8, 12, 13] },
    { score: 14000, name: 'Zero Trust', interval: 3.2, aim: 0.35, warn: 0.4, w: [38, 6, 7, 7, 9, 8, 12, 13] },
  ];
  const TYPE_ORDER = ['app', 'battery', 'camera', 'music', 'notif', 'wifi', 'update', 'trash'];
  const TYPE_COLOR = {
    battery: C.green, camera: C.sky, music: C.violet, notif: C.yellow, wifi: C.blue, update: C.orange, trash: C.trash,
  };
  const APPS = [
    { k: 'cal', col: '#6CB6FF' }, { k: 'mail', col: '#8FA8FF' }, { k: 'map', col: '#5FD3B5' },
    { k: 'notes', col: '#E5C07B' }, { k: 'calc', col: '#A7B1C2' }, { k: 'weather', col: '#9AD0FF' },
    { k: 'clock', col: '#C9A0FF' }, { k: 'chat', col: '#7EE0A1' },
  ];
  const NOTIF_TEXTS = ['Masz nowe bajty!', 'Wirusik polubił Twoje zdjęcie', 'Aktualizacja? Nie, dzięki', 'Bateria: 1%… żartuję', 'Nowa wiadomość: hehe'];

  const UPG = [
    { id: 'battery', icon: 'battery', name: 'Pojemna bateria', desc: 'Tarcza trwa dłużej', vals: [4, 4.75, 5.5, 6.25, 7, 8], fmt: v => v.toFixed(2).replace(/0$/, '') + ' s' },
    { id: 'camera', icon: 'camera', name: 'Lampa błyskowa', desc: 'Dłuższe ogłuszenie skanera', vals: [2, 2.4, 2.8, 3.2, 3.6, 4], fmt: v => v.toFixed(1) + ' s' },
    { id: 'music', icon: 'music', name: 'Wzmacniacz', desc: 'Dłuższe przyśpieszenie', vals: [5, 5.5, 6, 6.5, 7, 8], fmt: v => v.toFixed(1) + ' s' },
    { id: 'wifi', icon: 'wifi', name: 'Router 5G', desc: 'Większy zasięg magnesu', vals: [1.5, 1.8, 2.1, 2.5, 3, 6], fmt: v => v.toFixed(1) + ' kaf.' },
    { id: 'notif', icon: 'notif', name: 'Spam', desc: 'Więcej bajtów z powiadomień', vals: [5, 6, 7, 8, 9, 10], fmt: v => v + ' B×' },
    { id: 'trash', icon: 'trash', name: 'Odporność na śmieci', desc: 'Krótsze spowolnienie', vals: [2.5, 2.2, 1.9, 1.6, 1.3, 1.0], fmt: v => v.toFixed(1) + ' s' },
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
    if (S.mult > 1) { S.comboBreak = 0.35; burst(W / 2, 47, C.violet, 10, 90, 3, 0.4, 300); tone(500, 0.2, 'triangle', 0.03, -300); }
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
    if (b.kind === 'row') { drone.tx = hero.c < 2 ? W - 16 : 16; drone.ty = tileY(b.idx); }
    else if (b.kind === 'col') { drone.tx = tileX(b.idx); drone.ty = 104; }
    else if (b.kind === 'full') { drone.tx = W / 2; drone.ty = 104; }
    else { const L = beamLine(b); drone.tx = clamp(L[0], 18, W - 18); drone.ty = 104; }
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
    burst(W - 108 + (hero.hp) * 22, 30, C.red, 12, 120, 3, 0.5, 300);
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

  // ───────────────────────── Ikony ─────────────────────────
  function icon(kind, col, s = 1, anim = 0, extra = {}) {
    g.save(); g.scale(s, s);
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 3.2; g.lineCap = 'round'; g.lineJoin = 'round';
    switch (kind) {
      case 'battery': {
        rr(-15, -10, 27, 20, 4); g.stroke(); g.fillRect(13, -4, 4, 8);
        const lv = (anim * 0.7) % 1; g.globalAlpha = 0.25; g.fillRect(-12, -7, 21 * lv, 14); g.globalAlpha = 1;
        g.beginPath(); g.moveTo(1, -9); g.lineTo(-6, 1); g.lineTo(-1, 1); g.lineTo(-3, 9); g.lineTo(5, -1); g.lineTo(0, -1); g.closePath(); g.fill();
        break;
      }
      case 'camera': {
        rr(-17, -11, 34, 24, 6); g.stroke(); g.fillRect(-7, -16, 14, 5);
        g.beginPath(); g.arc(0, 1, 8.5, 0, Math.PI * 2); g.stroke();
        const ap = 0.5 + 0.5 * Math.abs(Math.sin(anim * 0.8)) ** 8;
        g.beginPath(); g.arc(0, 1, 4.5 * (1 - ap * 0.7) + 1, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(11, -6, 1.6, 0, Math.PI * 2); g.fill();
        break;
      }
      case 'music': {
        const sw = Math.sin(anim * 4.2) * 0.12; g.rotate(sw);
        g.save(); g.translate(-8, 9); g.rotate(-0.4); g.beginPath(); g.ellipse(0, 0, 6, 4.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
        g.save(); g.translate(8, 5); g.rotate(-0.4); g.beginPath(); g.ellipse(0, 0, 6, 4.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
        g.beginPath(); g.moveTo(-3, 8); g.lineTo(-3, -12); g.moveTo(13, 4); g.lineTo(13, -16); g.stroke();
        g.lineWidth = 5.5; g.beginPath(); g.moveTo(-3, -12); g.lineTo(13, -16); g.stroke();
        break;
      }
      case 'notif': {
        const sh = (anim % 2.2) < 0.4 ? Math.sin(anim * 40) * 0.25 : 0; g.save(); g.translate(0, -14); g.rotate(sh); g.translate(0, 14);
        g.beginPath(); g.moveTo(-13, 7); g.lineTo(13, 7); g.quadraticCurveTo(9, 3, 9, -3); g.quadraticCurveTo(9, -13, 0, -13);
        g.quadraticCurveTo(-9, -13, -9, -3); g.quadraticCurveTo(-9, 3, -13, 7); g.closePath(); g.stroke();
        g.beginPath(); g.arc(0, 10, 3.2, 0, Math.PI); g.fill(); g.beginPath(); g.arc(0, -15, 2, 0, Math.PI * 2); g.fill();
        g.restore();
        if (!extra.noBadge) {
          g.shadowBlur = 0; g.fillStyle = extra.dim ? '#5a3040' : C.red; g.beginPath(); g.arc(11, -11, 6.5, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#fff'; g.font = `800 9px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(extra.badge || 1), 11, -10.5);
        }
        break;
      }
      case 'wifi': {
        const lit = Math.floor((anim * 2.5) % 4);
        g.beginPath(); g.arc(0, 11, 2.8, 0, Math.PI * 2); g.fill();
        [7, 14, 21].forEach((rad, i) => {
          g.globalAlpha = extra.static || i < lit ? 1 : 0.3;
          g.beginPath(); g.arc(0, 11, rad, -Math.PI * 0.76, -Math.PI * 0.24); g.stroke();
        });
        g.globalAlpha = 1; break;
      }
      case 'update': {
        g.save(); g.rotate(anim * 1.5);
        g.beginPath(); g.arc(0, 0, 12, -Math.PI * 0.15, Math.PI * 1.45); g.stroke();
        const a = Math.PI * 1.45, ex = Math.cos(a) * 12, ey = Math.sin(a) * 12;
        g.beginPath(); g.moveTo(ex + 6, ey - 1); g.lineTo(ex, ey); g.lineTo(ex + 1, ey + 7); g.stroke(); g.restore();
        g.font = `800 13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 0, 1);
        break;
      }
      case 'scanner': {
        g.beginPath(); g.moveTo(0, -15); g.lineTo(13, -9); g.lineTo(11, 5); g.quadraticCurveTo(6, 12, 0, 16); g.quadraticCurveTo(-6, 12, -11, 5); g.lineTo(-13, -9); g.closePath(); g.stroke();
        g.font = `800 15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 0, 1);
        break;
      }
      case 'trash': {
        g.save(); g.translate(-12, -10); g.rotate(extra.open ? -0.5 : 0); g.translate(12, 10);
        g.beginPath(); g.moveTo(-13, -10); g.lineTo(13, -10); g.stroke(); rr(-4, -15, 8, 5, 1.5); g.stroke(); g.restore();
        g.beginPath(); g.moveTo(-10, -6); g.lineTo(-8, 14); g.lineTo(8, 14); g.lineTo(10, -6); g.stroke();
        g.lineWidth = 2.2; g.beginPath(); g.moveTo(-3.5, -2); g.lineTo(-3, 10); g.moveTo(3.5, -2); g.lineTo(3, 10); g.stroke();
        break;
      }
      case 'lock': {
        g.beginPath(); g.arc(0, -4, 7, Math.PI, 0); g.stroke(); rr(-11, -4, 22, 17, 3); g.fill();
        g.fillStyle = '#1a0a10'; g.beginPath(); g.arc(0, 3, 2.5, 0, Math.PI * 2); g.fill(); g.fillRect(-1, 3, 2, 5); break;
      }
      case 'cal': rr(-13, -12, 26, 25, 4); g.stroke(); g.fillRect(-13, -12, 26, 6); for (let i = 0; i < 6; i++) g.fillRect(-8 + (i % 3) * 7, 0 + Math.floor(i / 3) * 6, 3, 3); break;
      case 'mail': rr(-15, -10, 30, 20, 3); g.stroke(); g.beginPath(); g.moveTo(-14, -8); g.lineTo(0, 3); g.lineTo(14, -8); g.stroke(); break;
      case 'map': g.beginPath(); g.arc(0, -4, 9, Math.PI * 0.8, Math.PI * 2.2); g.lineTo(0, 14); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, -4, 3, 0, Math.PI * 2); g.fill(); break;
      case 'notes': rr(-11, -14, 22, 28, 3); g.stroke(); g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(-6, -6 + i * 7); g.lineTo(i === 2 ? 2 : 6, -6 + i * 7); } g.stroke(); break;
      case 'calc': rr(-12, -15, 24, 30, 4); g.stroke(); g.fillRect(-7, -10, 14, 5); for (let i = 0; i < 6; i++) g.fillRect(-7 + (i % 3) * 5.5, 0 + Math.floor(i / 3) * 6, 3, 3); break;
      case 'weather': g.beginPath(); g.arc(-4, -5, 6, 0, Math.PI * 2); g.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.beginPath(); g.moveTo(-4 + Math.cos(a) * 9, -5 + Math.sin(a) * 9); g.lineTo(-4 + Math.cos(a) * 12, -5 + Math.sin(a) * 12); g.stroke(); } g.fillStyle = C.bg2; rr(-6, 1, 22, 11, 5.5); g.fill(); g.stroke(); break;
      case 'clock': g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -8); g.moveTo(0, 0); g.lineTo(Math.cos(anim) * 6, Math.sin(anim) * 6); g.stroke(); break;
      case 'chat': rr(-14, -12, 28, 19, 8); g.stroke(); g.beginPath(); g.moveTo(-6, 7); g.lineTo(-9, 13); g.lineTo(0, 7); g.stroke(); break;
      case 'beam': { g.setLineDash([5, 4]); g.lineWidth = 2.5; g.beginPath(); g.moveTo(-16, 0); g.lineTo(16, 0); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.moveTo(-18, -6); g.lineTo(-12, 0); g.lineTo(-18, 6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(18, -6); g.lineTo(12, 0); g.lineTo(18, 6); g.closePath(); g.fill(); break; }
      case 'gear': g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g.beginPath(); g.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); g.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); g.stroke(); } g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fill(); break;
      case 'upgrade': rr(-12, -12, 24, 24, 4); g.stroke(); g.beginPath(); g.moveTo(-6, 3); g.lineTo(0, -4); g.lineTo(6, 3); g.moveTo(0, -4); g.lineTo(0, 8); g.stroke(); for (let i = -1; i <= 1; i++) { g.fillRect(-17, i * 7 - 1, 4, 2); g.fillRect(13, i * 7 - 1, 4, 2); } break;
      case 'wallpaper': rr(-13, -13, 26, 26, 4); g.stroke(); g.beginPath(); g.moveTo(-11, 9); g.lineTo(-3, 0); g.lineTo(3, 6); g.lineTo(7, 2); g.lineTo(11, 7); g.stroke(); g.beginPath(); g.arc(5, -5, 3, 0, Math.PI * 2); g.fill(); break;
    }
    g.restore();
  }

  // ───────────────────────── Rysowanie: tło ─────────────────────────
  function drawBackground() {
    g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    // siatka
    const off = (TT * 4) % 32;
    g.strokeStyle = 'rgba(0,240,255,0.06)'; g.lineWidth = 1; g.beginPath();
    for (let x = -32 + off; x < W + 32; x += 32) { g.moveTo(x, 0); g.lineTo(x, H); }
    for (let y = H + 32 - off; y > -32; y -= 32) { g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    // fala danych
    const wave = (TT % 14) / 2;
    if (wave < 1) { const y = H - wave * (H + 100); const gr = g.createLinearGradient(0, y - 40, 0, y + 40); gr.addColorStop(0, 'rgba(0,240,255,0)'); gr.addColorStop(0.5, 'rgba(0,240,255,0.07)'); gr.addColorStop(1, 'rgba(0,240,255,0)'); g.fillStyle = gr; g.fillRect(0, y - 40, W, 80); }
    // zakłócenia tła
    const gl = (TT % 8.3);
    if (gl < 0.12) { for (let i = 0; i < 3; i++) { const y = (Math.sin(Math.floor(TT * 30) * 7.1 + i * 13) * 0.5 + 0.5) * H; g.fillStyle = i % 2 ? 'rgba(255,45,85,0.05)' : 'rgba(0,240,255,0.06)'; g.fillRect(rand(-6, 6), y, W, rand(2, 6)); } }
    // pył
    for (const d of dust) { g.globalAlpha = d.a; g.fillStyle = d.c; g.fillRect(d.x, d.y, d.s, d.s); }
    g.globalAlpha = 1;
    // winieta
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  // ───────────────────────── Rysowanie: kafelki ─────────────────────────
  function tileColor(t) { return t.type === 'app' ? t.app.col : TYPE_COLOR[t.type]; }
  function drawTile(r, c) {
    const t = board[r][c], cx = tileX(c), cy = tileY(r);
    let s = 1;
    if (t.press > 0) { const p = 1 - t.press / 0.25; s = p < 0.4 ? 1 - 0.08 * (p / 0.4) : 0.92 + 0.13 * Math.sin((p - 0.4) / 0.6 * Math.PI) + 0.08 * ((p - 0.4) / 0.6); }
    let sx = s;
    if (t.flip > 0) sx *= Math.abs(Math.cos((1 - t.flip / 0.22) * Math.PI));
    const dx = t.deny > 0 ? Math.sin(t.deny * 60) * 3 : 0;
    const col = tileColor(t), inf = t.state === 'infected', here = hero.r === r && hero.c === c && hero.alive;
    const special = t.type !== 'app' && t.type !== 'trash';
    g.save(); g.translate(cx + dx, cy); g.scale(sx, s);
    // osiągalne
    if (S.mode === 'play' && hero.alive && !here && cheb(r, c, hero.r, hero.c) === 1 && !isBlocked(r, c)) {
      g.strokeStyle = 'rgba(230,237,243,0.22)'; g.lineWidth = 1.5; rr(-T / 2 - 4, -T / 2 - 4, T + 8, T + 8, 19); g.stroke();
    }
    // podstawa
    const pulse = 0.5 + 0.5 * Math.sin(TT * (t.type === 'update' ? 9 : 4.2) + t.ph);
    if (!inf && special) glow(col, 10 + pulse * 14);
    if (!inf && t.type === 'trash' && Math.sin(TT * 23 + t.ph * 5) > 0.6) glow(C.trash, 8);
    const gr = g.createLinearGradient(0, -T / 2, 0, T / 2);
    gr.addColorStop(0, inf ? '#0f1319' : (t.type === 'trash' ? '#1a1d22' : C.bg2)); gr.addColorStop(1, inf ? '#12161d' : (t.type === 'trash' ? '#15181c' : C.bg3));
    g.fillStyle = gr; rr(-T / 2, -T / 2, T, T, 16); g.fill(); noGlow();
    // obrys
    g.lineWidth = 1.2; g.strokeStyle = inf ? 'rgba(0,240,255,0.18)' : hexA(col, special ? 0.55 : 0.32); rr(-T / 2 + 0.5, -T / 2 + 0.5, T - 1, T - 1, 16); g.stroke();
    if (t.type === 'update' && !inf) { // taśma ostrzegawcza
      g.save(); rr(-T / 2, -T / 2, T, T, 16); g.clip();
      g.lineWidth = 4; g.setLineDash([7, 7]); g.lineDashOffset = -TT * 20; g.strokeStyle = hexA(S.scan > 0.85 ? C.red : C.orange, 0.85); rr(-T / 2 + 2, -T / 2 + 2, T - 4, T - 4, 14); g.stroke(); g.setLineDash([]); g.restore();
    }
    // ikona
    if (inf) { g.globalAlpha = 0.28; icon(iconKind(t), '#6b7685', 1, TT + t.ph, { dim: true, badge: t.badge }); g.globalAlpha = 1; }
    else {
      const ic = t.type === 'app' ? t.app.col : col;
      glow(ic, t.type === 'app' ? 6 : 12);
      icon(iconKind(t), ic, 1, TT + t.ph, { badge: t.badge });
      noGlow();
    }
    // infekcja
    if (inf) {
      const k = Math.min(1, (2.5 - t.t) / 0.25);
      drawInfection(0, 2, k * (t.t < 0.5 ? t.t / 0.5 : 1));
      if (t.t < 0.5) { g.strokeStyle = C.cyan; g.lineWidth = 3; g.beginPath(); const a = TT * 9; g.arc(0, 0, 22, a, a + Math.PI * 1.3); g.stroke(); }
    }
    // instalacja
    if (S.install && S.install.r === r && S.install.c === c) {
      const p = Math.min(1, S.install.t / 1.5);
      g.fillStyle = 'rgba(13,17,23,0.85)'; rr(-T / 2 + 6, T / 2 - 18, T - 12, 12, 4); g.fill();
      g.fillStyle = p > 0.7 ? C.red : C.orange; rr(-T / 2 + 8, T / 2 - 16, (T - 16) * p, 8, 3); g.fill();
      text(Math.floor(p * 100) + '%', 0, -T / 2 + 10, 9, C.orange);
    }
    // blokada
    if (t.lock > 0) {
      g.fillStyle = 'rgba(8,10,14,0.78)'; rr(-T / 2, -T / 2, T, T, 16); g.fill();
      g.setLineDash([5, 4]); g.strokeStyle = hexA(C.red, 0.8); g.lineWidth = 2; rr(-T / 2 + 2, -T / 2 + 2, T - 4, T - 4, 14); g.stroke(); g.setLineDash([]);
      glow(C.red, 10); icon('lock', C.red, 1); noGlow();
    }
    // przypalenie po skanie
    if (t.scorch > 0) { g.fillStyle = hexA(C.red, t.scorch * 0.6); rr(-T / 2, -T / 2, T, T, 16); g.fill(); }
    // aktywne pole
    if (here) { glow(C.cyan, 14); g.strokeStyle = C.cyan; g.lineWidth = 2; rr(-T / 2 - 1, -T / 2 - 1, T + 2, T + 2, 17); g.stroke(); noGlow(); }
    g.restore();
  }
  function iconKind(t) { return t.type === 'app' ? t.app.k : (t.type === 'update' && S.install && S.install.scanner) ? 'scanner' : t.type; }
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function drawInfection(x, y, k) {
    if (k <= 0) return;
    g.save(); g.translate(x, y); g.scale(k, k); g.globalAlpha = 0.9;
    glow(C.cyan, 10); g.fillStyle = hexA(C.cyan, 0.8);
    g.beginPath();
    for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, rad = 13 + (i % 4 === 0 ? 5 : 0) + Math.sin(a * 3 + TT * 2) * 1.2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad); }
    g.closePath(); g.fill(); noGlow();
    g.fillStyle = '#0D1117'; g.beginPath(); g.arc(-4.5, -2, 2.6, 0, 7); g.arc(4.5, -2, 2.6, 0, 7); g.fill();
    g.strokeStyle = '#0D1117'; g.lineWidth = 1.8; g.beginPath(); g.arc(0, 2, 4, 0.2, Math.PI - 0.2); g.stroke();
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

  // ───────────────────────── Rysowanie: bajty, dron, wiązki ─────────────────────────
  function drawBytes() {
    for (const b of bytes) {
      if (b.life < 1.5 && b.fd === 0 && Math.sin(TT * 25) > 0) continue;
      const s = (b.gold ? 8 : 6) * (b.life < 1.5 ? 0.6 + 0.4 * (b.life / 1.5) : 1) * (b.pop ? 1 - b.pop / 0.25 : 1);
      const y = b.y + (b.fd ? 0 : Math.sin(b.bob) * 3);
      if (b.fd) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(lerp(b.sx, b.tx, Math.min(1, b.ft / b.fd)), lerp(b.sy, b.ty, Math.min(1, b.ft / b.fd)) + 6, 5, 2, 0, 0, 7); g.fill(); }
      g.save(); g.translate(b.x, y); g.rotate(b.rot);
      const col = b.gold ? C.yellow : C.cyan;
      glow(col, b.gold ? 16 : 10); g.fillStyle = col; g.fillRect(-s, -s, s * 2, s * 2); noGlow();
      g.fillStyle = b.gold ? '#fff7c2' : '#E8FFFF'; g.fillRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8);
      g.restore();
      if (b.gold && Math.sin(TT * 7 + b.bob) > 0.85) { g.fillStyle = '#fff'; g.fillRect(b.x + 9, y - 11, 2, 2); }
    }
  }
  function drawDrone() {
    const { x } = drone; const y = drone.y + Math.sin(TT * 2.4) * 3;
    const stun = drone.stun > 0;
    g.save(); g.translate(x, y + (stun ? 6 : 0)); g.rotate(clamp(drone.vx / 1500, -0.3, 0.3) + (stun ? Math.sin(TT * 9) * 0.25 : 0));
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
  function drawPopups() {
    for (const p of popups) {
      const x = BX + p.c * STEP - 4, y = BY + p.r * STEP - 4, w = p.w * T + (p.w - 1) * GAP + 8, h = p.h * T + (p.h - 1) * GAP + 8;
      const s = 0.6 + 0.4 * easeBack(p.in);
      g.save(); g.translate(x + w / 2, y + h / 2); g.scale(s, s); g.translate(-w / 2, -h / 2);
      if (p.t < 0.3) g.globalAlpha = p.t / 0.3;
      g.fillStyle = 'rgba(0,0,0,0.5)'; rr(4, 6, w, h, 10); g.fill();
      g.fillStyle = '#1b2130'; rr(0, 0, w, h, 10); g.fill(); g.strokeStyle = hexA(C.orange, 0.7); g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#262e40'; rr(0, 0, w, 24, 10); g.fill(); g.fillRect(0, 14, w, 10);
      text('⚠', 14, 12, 12, C.yellow); text('Błąd systemu', 28, 12, 11, C.text, 'left');
      text('×', w - 12, 12, 13, C.muted);
      const by = h - 28;
      text(p.h > 1 ? 'Wirusik.exe nie odpowiada.' : 'Proces nie odpowiada.', w / 2, p.h > 1 ? 60 : 38, 10, C.muted, 'center', FONT, 500);
      if (p.h > 1) text(`Zamknięcie za ${Math.ceil(p.t)} s…`, w / 2, 80, 10, C.muted, 'center', FONT, 500);
      g.fillStyle = C.blue; rr(w - 64, by, 54, 20, 6); g.fill(); text('OK', w - 37, by + 10, 11, '#05101c');
      g.restore();
      buttons.push({ x: x + w - 70, y: y + by - 6, w: 66, h: 32, id: 'popup', p });
    }
  }
  const easeBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  // ───────────────────────── Efekty ─────────────────────────
  function drawFx() {
    for (const rg of rings) {
      if (rg.t < 0) continue;
      const p = rg.t / rg.dur; g.strokeStyle = hexA(rg.color, (1 - p) * 0.9); g.lineWidth = rg.width * (1 - p * 0.5);
      g.beginPath(); g.arc(rg.x, rg.y, lerp(rg.r0, rg.r1, 1 - Math.pow(1 - p, 2)), 0, 7); g.stroke();
    }
    for (const p of parts) { g.globalAlpha = Math.min(1, p.life / p.max * 1.4); g.fillStyle = p.color; const s = p.sq ? p.size * (p.life / p.max) : p.size; g.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
    g.globalAlpha = 1;
    for (const f of flyers) {
      const p = f.t / f.dur, e = p * p, x = lerp(f.x0, W / 2, e), y = lerp(f.y0, 24, e) - Math.sin(p * Math.PI) * 40;
      g.fillStyle = f.gold ? C.yellow : C.cyan; glow(g.fillStyle, 8); g.fillRect(x - 3, y - 3, 6, 6); noGlow();
    }
    for (const b of banners) {
      const a = b.t < 0.15 ? b.t / 0.15 : b.t > 0.85 ? 1 - (b.t - 0.85) / 0.25 : 1;
      g.globalAlpha = Math.max(0, a);
      g.font = `600 10px ${FONT}`; const w = Math.min(230, g.measureText(b.str).width + 34), x = clamp(b.x - w / 2, 8, W - w - 8), y = b.y - 14 - (1 - a) * 8;
      g.fillStyle = 'rgba(30,37,48,0.95)'; rr(x, y, w, 26, 9); g.fill(); g.strokeStyle = hexA(C.yellow, 0.5); g.lineWidth = 1; g.stroke();
      g.fillStyle = C.yellow; g.beginPath(); g.arc(x + 12, y + 13, 5, 0, 7); g.fill();
      text(b.str, x + 22, y + 13.5, 10, C.text, 'left', FONT, 600);
      g.globalAlpha = 1;
    }
    for (const f of floats) {
      const p = f.t / f.dur, pop = p < 0.15 ? easeBack(p / 0.15) * 1.0 : 1, a = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
      g.save(); g.translate(clamp(f.x, 70, W - 70), f.y - p * 50); g.scale(pop, pop); g.globalAlpha = a;
      g.font = `700 ${f.size}px ${FONT_T}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 5; g.strokeStyle = C.bg; g.strokeText(f.str, 0, 0); glow(f.color, 12); g.fillStyle = f.color; g.fillText(f.str, 0, 0); noGlow();
      g.restore();
    }
  }

  // ───────────────────────── HUD ─────────────────────────
  const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  function drawHeart(x, y, full, col, ps = 2.7) {
    for (let r = 0; r < HEART.length; r++) for (let c = 0; c < 7; c++) {
      if (HEART[r][c] !== 'X') continue;
      if (full) { g.fillStyle = (r === 2 && (c === 3 || c === 2)) ? '#0a4a55' : col; g.fillRect(x + c * ps, y + r * ps, ps, ps); }
      else { const edge = r === 0 || c === 0 || c === 6 || HEART[r + 1]?.[c] !== 'X' || HEART[r][c - 1] !== 'X' || HEART[r][c + 1] !== 'X'; if (edge) { g.fillStyle = '#3a4352'; g.fillRect(x + c * ps, y + r * ps, ps, ps); } }
    }
  }
  function drawStatusBar(menu) {
    g.fillStyle = 'rgba(13,17,23,0.85)'; g.fillRect(0, 0, W, 60);
    g.fillStyle = 'rgba(0,240,255,0.2)'; g.fillRect(0, 60, W, 1);
    // zegar z drżeniem
    let str;
    if (menu) { const d = new Date(); str = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    else { const s = Math.floor(S.time); str = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
    const cg = S.clockGl; cg.t -= 1 / 60; if (cg.dur > 0) cg.dur -= 1 / 60;
    if (cg.t <= 0) { cg.t = S.scan > 0.85 ? 0.33 : rand(2, 4); cg.i = randi(0, 4); if (cg.i === 2) cg.i = 3; cg.ch = pick(['#', '0', '7', '%', '8']); cg.dur = 0.08; }
    g.font = `700 16px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
    for (let i = 0; i < str.length; i++) {
      const gl = cg.dur > 0 && i === cg.i;
      g.fillStyle = gl ? C.cyan : C.text; g.fillText(gl ? cg.ch : str[i], 16 + i * 10 + (gl ? 1.5 : 0), 24 + (gl ? -1 : 0));
    }
    // bateria = tarcza
    const bx = 72, by = 17, sh = menu ? 0.8 : hero.shield / (hero.shieldMax || 4);
    const blink = !menu && hero.shield > 0 && hero.shield < 1 && Math.sin(TT * 30) > 0;
    g.strokeStyle = sh > 0 ? C.green : '#4a5363'; g.lineWidth = 1.5; rr(bx, by, 24, 13, 3); g.stroke(); g.fillStyle = g.strokeStyle; g.fillRect(bx + 24.5, by + 4, 2.5, 5);
    if (sh > 0 && !blink) { glow(C.green, 6); g.fillStyle = C.green; g.fillRect(bx + 2.5, by + 2.5, 19 * sh, 8); noGlow(); }
    if (!menu) text(hero.shield > 0 ? hero.shield.toFixed(1) : '', bx + 12, by + 23, 8, C.green);
    if (menu) {
      text('💾', W - 112, 25, 14, C.text);
      text(fmt(save.wallet) + ' B', W - 16, 25, 15, C.cyan, 'right');
      return;
    }
    // bajty
    const bump = 1 + S.scoreBump / 0.15 * 0.15;
    g.save(); g.translate(W / 2, 22); g.scale(bump, bump); glow(C.cyan, 12); text(fmt(S.shown) + ' B', 0, 0, 21, C.cyan); noGlow(); g.restore();
    // combo
    const cx = W / 2, cy = 47;
    if (S.comboBreak > 0) { g.globalAlpha = S.comboBreak / 0.35; }
    g.strokeStyle = 'rgba(177,76,255,0.2)'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.stroke();
    if (S.comboT > 0) { g.strokeStyle = S.mult >= 5 ? C.yellow : C.violet; g.beginPath(); g.arc(cx, cy, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (S.comboT / 1.6)); g.stroke(); }
    const mc = S.mult >= 10 ? `hsl(${(TT * 300) % 360},100%,65%)` : S.mult >= 5 ? C.yellow : C.violet;
    if (S.mult >= 5) glow(mc, 10);
    text('×' + S.mult, cx, cy + 0.5, S.mult >= 10 ? 10 : 11, S.mult > 1 ? mc : '#6d5a85'); noGlow();
    g.globalAlpha = 1;
    // życia
    for (let i = 0; i < 3; i++) {
      const full = i < hero.hp;
      let col = C.cyan;
      if (hero.hp === 1 && full) { const beat = Math.pow(Math.abs(Math.sin(TT * Math.PI)), 6); col = `rgb(${lerp(0, 255, beat) | 0},${lerp(240, 45, beat) | 0},${lerp(255, 85, beat) | 0})`; }
      if (full) glow(col, 6);
      drawHeart(W - 118 + i * 22, 18, full, col); noGlow();
    }
    // dźwięk
    const sx = W - 42, sy = 25;
    g.fillStyle = save.muted ? '#4a5363' : C.text; g.beginPath(); g.moveTo(sx - 7, sy - 3); g.lineTo(sx - 3, sy - 3); g.lineTo(sx + 2, sy - 8); g.lineTo(sx + 2, sy + 8); g.lineTo(sx - 3, sy + 3); g.lineTo(sx - 7, sy + 3); g.closePath(); g.fill();
    g.strokeStyle = save.muted ? C.red : C.text; g.lineWidth = 1.6; g.beginPath();
    if (save.muted) { g.moveTo(sx + 5, sy - 4); g.lineTo(sx + 11, sy + 4); g.moveTo(sx + 11, sy - 4); g.lineTo(sx + 5, sy + 4); } else { g.arc(sx + 3, sy, 5, -0.9, 0.9); g.moveTo(sx + 6.5, sy - 7); g.arc(sx + 3, sy, 9, -0.9, 0.9); }
    g.stroke();
    buttons.push({ x: sx - 14, y: 6, w: 30, h: 38, id: 'mute' });
    // pauza
    g.fillStyle = C.text; g.fillRect(W - 19, 18, 3.5, 14); g.fillRect(W - 12, 18, 3.5, 14);
    buttons.push({ x: W - 26, y: 6, w: 26, h: 38, id: 'pause' });
  }
  function drawScanBar() {
    const x0 = 40, x1 = W - 16, y = 68, h = 7, v = S.scan;
    const stun = drone.stun > 0;
    let col = C.neutral, eyeOpen = 0.3;
    if (v > 0.85) { col = C.red; eyeOpen = 1; } else if (v > 0.6) { col = C.orange; eyeOpen = 0.6; }
    const pulse = v > 0.85 ? 0.6 + 0.4 * Math.sin(TT * 19) : 1;
    // oko
    const ex = 22, ey = y + h / 2;
    g.strokeStyle = stun ? C.sky : col === C.neutral ? '#6a7a8c' : col; g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(ex, ey, 9, 5 * eyeOpen + 1, 0, 0, 7); g.stroke();
    g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(ex, ey, 2.2 * eyeOpen + 0.8, 0, 7); g.fill();
    // belka
    const jit = v > 0.85 ? rand(-1, 1) : 0;
    g.fillStyle = '#1b222c'; rr(x0, y + jit, x1 - x0, h, h / 2); g.fill();
    g.globalAlpha = pulse;
    if (v > 0.6) glow(col, 10);
    g.fillStyle = S.scanFlash > 0 ? '#fff' : col; rr(x0, y + jit, Math.max(h, (x1 - x0) * v), h, h / 2); g.fill(); noGlow();
    g.globalAlpha = 1;
    if (v > 0.6 && v <= 0.85) { const sx = x0 + ((TT * 120) % ((x1 - x0) * v)); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(sx, y + 1, 10, h - 2); }
    if (stun) { g.fillStyle = hexA(C.sky, 0.45); rr(x0, y, x1 - x0, h, h / 2); g.fill(); text('❄ ZAMROŻONY', W / 2, y + 16, 9, C.sky); }
  }
  function drawDock() {
    const x = 22, y = 694, w = W - 44, h = 74;
    g.fillStyle = 'rgba(30,37,48,0.55)'; rr(x, y, w, h, 24); g.fill(); g.strokeStyle = 'rgba(0,240,255,0.12)'; g.lineWidth = 1; g.stroke();
    const fx = [];
    if (S.mode === 'play' || S.mode === 'dying' || S.mode === 'paused') {
      if (hero.shield > 0) fx.push(['battery', C.green, hero.shield, hero.shieldMax]);
      if (hero.speed > 0) fx.push(['music', C.violet, hero.speed, upgVal('music')]);
      if (hero.magnet > 0) fx.push(['wifi', C.blue, hero.magnet, 5]);
      if (drone.stun > 0) fx.push(['camera', C.sky, drone.stun, upgVal('camera')]);
      if (hero.slow > 0) fx.push(['trash', C.trash, hero.slow, upgVal('trash')]);
    }
    const slots = 4, sw = w / slots;
    for (let i = 0; i < slots; i++) {
      const cx = x + sw * (i + 0.5), cy = y + h / 2;
      const f = fx[i];
      if (!f) { g.globalAlpha = 0.12; g.fillStyle = '#2c3442'; rr(cx - 24, cy - 24, 48, 48, 12); g.fill(); g.globalAlpha = 1; continue; }
      const [k, col, left, max] = f;
      g.fillStyle = C.bg2; rr(cx - 24, cy - 24, 48, 48, 12); g.fill();
      g.save(); g.translate(cx, cy); glow(col, 8); icon(k, col, 0.75, TT, { noBadge: true }); noGlow(); g.restore();
      g.strokeStyle = hexA(col, 0.25); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 28, 0, 7); g.stroke();
      g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / max)); g.stroke();
      text(left.toFixed(1) + 's', cx, cy + 32, 8, col);
    }
    if (S.mode !== 'menu') text(`ANTYWIRUS v${S.phase + 1}.0 · ${PHASES[S.phase].name}`, W / 2, 790, 10, C.muted, 'center', FONT, 500);
  }

  // ───────────────────────── Nakładki ─────────────────────────
  function button(x, y, w, h, label, id, o = {}) {
    const col = o.color || C.cyan;
    const pulse = o.pulse ? 1 + Math.sin(TT * 3) * 0.03 : 1;
    g.save(); g.translate(x + w / 2, y + h / 2); g.scale(pulse, pulse);
    if (o.primary) { glow(col, 22); g.fillStyle = col; rr(-w / 2, -h / 2, w, h, h / 2.6); g.fill(); noGlow(); text(label, 0, 1, o.size || 22, '#041016', 'center', FONT_T); }
    else { g.fillStyle = o.disabled ? 'rgba(40,46,58,0.8)' : 'rgba(30,37,48,0.92)'; rr(-w / 2, -h / 2, w, h, 14); g.fill(); g.strokeStyle = hexA(o.disabled ? '#4a5363' : col, 0.6); g.lineWidth = 1.5; g.stroke(); text(label, 0, 1, o.size || 13, o.disabled ? '#5d6675' : col); }
    g.restore();
    buttons.push({ x, y, w, h, id, ...o.data });
  }
  function glitchTitle(str, x, y, size) {
    const cyc = TT % 2.6, gl = cyc < 0.2;
    g.font = `700 ${size}px ${FONT_T}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = str;
    if (gl) { const i = Math.floor(TT * 20) % str.length; s = str.slice(0, i) + pick(['1', '!', '#', '§']) + str.slice(i + 1); }
    g.fillStyle = hexA(C.violet, 0.85); g.fillText(s, x + 4, y + 4);
    if (gl) {
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,0,90,0.8)'; g.fillText(s, x - 5, y); g.fillStyle = 'rgba(0,90,255,0.8)'; g.fillText(s, x + 5, y + 1);
      g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 3; i++) {
        const sy = y - size / 2 + Math.random() * size, sh = rand(4, 10);
        g.save(); g.beginPath(); g.rect(0, sy, W, sh); g.clip(); glow(C.cyan, 16); g.fillStyle = C.cyan; g.fillText(s, x + rand(-12, 12), y); g.restore();
      }
    }
    glow(C.cyan, 22); g.fillStyle = C.cyan; g.fillText(s, x, y); noGlow();
  }
  function dim(a = 0.62) { g.fillStyle = `rgba(13,17,23,${a})`; g.fillRect(0, 0, W, H); }

  function drawMenu() {
    dim(0.66);
    glitchTitle('WIRUSIK', W / 2, 150, 52);
    // mały Wirusik nad tytułem
    drawHero(W / 2 + 108, 112 + Math.sin(TT * 4) * 4, { R: 11, mood: (TT % 5) < 0.4 ? 'star' : 'happy', look: { x: -0.6, y: 0.4 } });
    const cur = Math.sin(TT * 6) > 0 ? '_' : ' ';
    text('Zainfekuj ekran. Unikaj skanu.' + cur, W / 2, 196, 12, C.muted, 'center', FONT, 500);
    text('♛ REKORD: ' + fmt(save.best) + ' B', W / 2, 228, 14, C.yellow);
    // legenda
    const items = [['battery', C.green, 'Tarcza'], ['camera', C.sky, 'Ogłusza'], ['music', C.violet, 'Szybciej'], ['notif', C.yellow, 'Bajty'],
      ['wifi', C.blue, 'Magnes'], ['update', C.orange, 'Ryzyko'], ['trash', C.trash, 'Pułapka'], ['beam', C.red, 'Unikaj!']];
    const cw = 78, ch = 74, gx = (W - cw * 4 - 8 * 3) / 2;
    text('LEGENDA', W / 2, 262, 10, C.muted);
    items.forEach(([k, col, lbl], i) => {
      const x = gx + (i % 4) * (cw + 8), y = 276 + Math.floor(i / 4) * (ch + 8);
      g.fillStyle = 'rgba(22,27,34,0.92)'; rr(x, y, cw, ch, 14); g.fill(); g.strokeStyle = hexA(col, 0.4); g.lineWidth = 1; g.stroke();
      g.save(); g.translate(x + cw / 2, y + 28); glow(col, 10); icon(k, col, 0.82, TT + i, { badge: 3 }); noGlow(); g.restore();
      text(lbl, x + cw / 2, y + ch - 13, 10, C.text, 'center', FONT, 600);
    });
    button(W / 2 - 120, 470, 240, 72, 'GRAJ', 'start', { primary: true, pulse: true, size: 28 });
    // dolne przyciski
    const bt = [['upgrade', 'Ulepszenia', 'upgrades', C.green], ['hero', 'Skórki', 'skins', C.cyan], ['wallpaper', 'Motywy', 'themes', C.violet], ['gear', 'Ustawienia', 'settings', C.muted]];
    bt.forEach(([k, lbl, id, col], i) => {
      const x = 26 + i * 86, y = 576;
      g.fillStyle = 'rgba(22,27,34,0.92)'; rr(x, y, 66, 66, 18); g.fill(); g.strokeStyle = hexA(col, 0.35); g.lineWidth = 1; g.stroke();
      g.save(); g.translate(x + 33, y + 33);
      if (k === 'hero') { g.restore(); drawHero(x + 33, y + 31, { R: 13 }); } else { glow(col, 8); icon(k, col, 0.95); noGlow(); g.restore(); }
      text(lbl, x + 33, y + 80, 10, C.text, 'center', FONT, 600);
      if (id === 'upgrades' && UPG.some(u => lvl(u.id) < 5 && save.wallet >= COSTS[lvl(u.id)])) { g.fillStyle = C.red; g.beginPath(); g.arc(x + 62, y + 4, 6, 0, 7); g.fill(); }
      buttons.push({ x, y, w: 66, h: 66, id });
    });
  }
  function drawRevive() {
    dim(0.55);
    const x = 40, y = 270, w = W - 80, h = 300;
    g.fillStyle = '#161B22'; rr(x, y, w, h, 22); g.fill(); g.strokeStyle = hexA(C.cyan, 0.35); g.lineWidth = 1.5; g.stroke();
    text('Przywrócić Wirusika?', W / 2, y + 40, 17, C.text);
    for (let i = 0; i < 12; i++) { const a = TT * 3 + i / 12 * Math.PI * 2; g.globalAlpha = 0.3 + 0.7 * ((i / 12 + TT) % 1); g.fillStyle = i % 3 ? C.cyan : C.violet; g.fillRect(W / 2 + Math.cos(a) * 30 - 3, y + 105 + Math.sin(a) * 30 - 3, 6, 6); }
    g.globalAlpha = 1;
    drawHero(W / 2, y + 105, { R: 12, mood: 'x', alpha: 0.6 });
    const bx = x + 26, by = y + 170, bw = w - 52, bh = 58;
    button(bx, by, bw, bh, 'DRUGIE ŻYCIE ▶', 'ad', { primary: true, color: C.green, size: 17 });
    text('(reklama) · start z tarczą', W / 2, by + bh + 14, 10, C.muted, 'center', FONT, 500);
    const p = Math.max(0, S.reviveT / 5);
    g.strokeStyle = C.green; g.lineWidth = 4; g.beginPath(); g.arc(x + w - 30, y + 40, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); g.stroke();
    text(String(Math.ceil(S.reviveT)), x + w - 30, y + 41, 12, C.green);
    text('Nie, dzięki', W / 2, y + h - 24, 13, C.muted, 'center', FONT, 600);
    buttons.push({ x: W / 2 - 70, y: y + h - 44, w: 140, h: 40, id: 'noRevive' });
  }
  function drawAd() {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    text('REKLAMA', W / 2, 380, 30, '#fff', 'center', FONT_T);
    text('Tu pojawi się reklama nagradzana', W / 2, 420, 12, C.muted, 'center', FONT, 500);
    g.fillStyle = '#333'; g.fillRect(60, 470, W - 120, 6); g.fillStyle = C.yellow; g.fillRect(60, 470, (W - 120) * (1 - S.adT / 1.6), 6);
  }
  function drawOver() {
    g.fillStyle = 'rgba(20,16,45,0.82)'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 3) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y, W, 1); }
    const l1 = '> Wirusik.exe został poddany kwarantannie.', l2 = '> ...ale wróci.';
    const n = Math.floor(S.overT * 45);
    g.font = `500 11.5px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = C.green;
    g.fillText(l1.slice(0, n), 20, 92); g.fillText(l2.slice(0, Math.max(0, n - l1.length)), 20, 112);
    if (n > l1.length + l2.length && Math.sin(TT * 8) > 0) g.fillRect(20 + g.measureText(l2).width + 3, 105, 7, 14);
    // panel
    const pin = easeBack(Math.min(1, S.overT / 0.5));
    const x = 26, w = W - 52, h = 432, y = 140 + (1 - pin) * 500;
    g.fillStyle = '#161B22'; rr(x, y, w, h, 24); g.fill(); g.strokeStyle = hexA(C.cyan, 0.3); g.lineWidth = 1.5; g.stroke();
    text('WYNIK', W / 2, y + 32, 12, C.muted);
    const roll = Math.min(1, Math.max(0, (S.overT - 0.4) / 1.2)), shown = S.score * (1 - Math.pow(1 - roll, 3));
    glow(C.cyan, 18); text(fmt(shown) + ' B', W / 2, y + 76, 40, C.cyan, 'center', FONT_T); noGlow();
    if (S.newBest && roll >= 1) {
      const gl = (TT % 1.2) < 0.1;
      glow(C.yellow, 14); text(gl ? 'N0WY REK0RD!' : 'NOWY REKORD!', W / 2 + (gl ? 3 : 0), y + 116, 18, C.yellow, 'center', FONT_T); noGlow();
      if (Math.random() < 0.4) parts.push({ x: rand(30, W - 30), y: y - 10, vx: rand(-30, 30), vy: rand(40, 120), life: 1.5, max: 1.5, color: pick([C.yellow, C.cyan, C.violet, C.green]), size: rand(3, 6), grav: 60 });
    } else text('REKORD: ' + fmt(save.best) + ' B', W / 2, y + 116, 13, C.muted);
    // statystyki
    const s = Math.floor(S.time);
    const st = [['Czas', `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`], ['Kafelki', S.stats.tiles], ['Max combo', '×' + S.bestMult],
      ['Faza', `v${S.phase + 1}.0`], ['Uniki', S.stats.dodges], ['Flesze', S.stats.flashes]];
    st.forEach(([k, v], i) => {
      const cx = x + 24 + (i % 2) * (w / 2 - 12), cy = y + 156 + Math.floor(i / 2) * 32;
      g.fillStyle = 'rgba(30,37,48,0.9)'; rr(cx - 6, cy - 13, w / 2 - 24, 26, 8); g.fill();
      text(k, cx + 4, cy, 11, C.muted, 'left', FONT, 500); text(String(v), cx + w / 2 - 38, cy, 12, C.text, 'right');
    });
    // portfel
    const wy = y + 270;
    g.fillStyle = 'rgba(0,240,255,0.07)'; rr(x + 18, wy, w - 36, 52, 14); g.fill();
    text('💾', x + 38, wy + 26, 16, C.text);
    text('+' + fmt(S.gain) + ' B', x + 58, wy + 18, 17, C.cyan, 'left');
    text('do portfela · razem ' + fmt(save.wallet) + ' B', x + 58, wy + 37, 9.5, C.muted, 'left', FONT, 500);
    if (!S.doubled) button(x + w - 98, wy + 11, 72, 30, '×2 ▶', 'double', { color: C.yellow, size: 13 });
    else text('×2 ✓', x + w - 62, wy + 26, 13, C.yellow);
    // postęp do odblokowania
    const next = UPG.map(u => ({ u, c: COSTS[lvl(u.id)] })).filter(o => lvl(o.u.id) < 5).sort((a, b) => a.c - b.c)[0];
    if (next) {
      const py = y + 346, p = Math.min(1, save.wallet / next.c);
      text(`Do ulepszenia „${next.u.name}”: ${fmt(Math.min(save.wallet, next.c))} / ${fmt(next.c)} B`, W / 2, py, 10, C.muted, 'center', FONT, 500);
      g.fillStyle = '#1e2530'; rr(x + 24, py + 12, w - 48, 8, 4); g.fill(); g.fillStyle = p >= 1 ? C.green : C.violet; rr(x + 24, py + 12, Math.max(8, (w - 48) * p), 8, 4); g.fill();
    }
    text('Przesuń w górę = restart', W / 2, y + h - 22, 9, '#5d6675', 'center', FONT, 500);
    const by = y + h + 22;
    button(x, by, w, 64, 'ZAGRAJ PONOWNIE', 'retry', { primary: true, pulse: true, size: 21 });
    button(x, by + 80, w / 2 - 6, 48, '⬆ Ulepszenia', 'upgrades', { color: C.green, size: 13 });
    button(x + w / 2 + 6, by + 80, w / 2 - 6, 48, '☺ Skórki', 'skins', { color: C.violet, size: 13 });
    button(W / 2 - 22, by + 142, 44, 34, '⌂', 'menu', { color: C.muted, size: 16 });
  }
  function drawPause() {
    dim(0.72);
    text('PAUZA', W / 2, 250, 34, C.cyan, 'center', FONT_T);
    drawHero(W / 2, 350, { R: 26, mood: 'smug', look: { x: 0, y: 0.3 } });
    // kubek kawy
    g.fillStyle = '#c9a57a'; rr(W / 2 + 26, 352, 20, 22, 4); g.fill(); g.strokeStyle = '#c9a57a'; g.lineWidth = 3; g.beginPath(); g.arc(W / 2 + 48, 363, 6, -Math.PI / 2, Math.PI / 2); g.stroke();
    for (let i = 0; i < 2; i++) { g.strokeStyle = `rgba(230,237,243,${0.3 + 0.2 * Math.sin(TT * 3 + i)})`; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 + 32 + i * 8, 346); g.quadraticCurveTo(W / 2 + 28 + i * 8, 336, W / 2 + 34 + i * 8, 328 - Math.sin(TT * 2 + i) * 3); g.stroke(); }
    button(W / 2 - 120, 450, 240, 62, 'WZNÓW', 'resume', { primary: true, size: 22 });
    button(W / 2 - 120, 530, 240, 48, 'Wyjdź do menu', 'menu', { color: C.muted });
  }
  function drawUpgrades() {
    g.fillStyle = 'rgba(13,17,23,0.94)'; g.fillRect(0, 0, W, H);
    text('ULEPSZENIA', W / 2, 92, 26, C.green, 'center', FONT_T);
    text('💾 ' + fmt(save.wallet) + ' B', W / 2, 124, 15, C.cyan);
    UPG.forEach((u, i) => {
      const x = 18, y = 148 + i * 92, w = W - 36, h = 82, L = lvl(u.id), maxed = L >= 5, cost = COSTS[L], afford = !maxed && save.wallet >= cost;
      const col = TYPE_COLOR[u.icon];
      g.fillStyle = '#161B22'; rr(x, y, w, h, 16); g.fill(); g.strokeStyle = hexA(col, 0.3); g.lineWidth = 1; g.stroke();
      g.fillStyle = C.bg3; rr(x + 12, y + 15, 52, 52, 13); g.fill();
      g.save(); g.translate(x + 38, y + 41); glow(col, 10); icon(u.icon, col, 0.9, TT, { noBadge: true }); noGlow(); g.restore();
      text(u.name, x + 76, y + 20, 13, C.text, 'left');
      text(u.desc, x + 76, y + 38, 10, C.muted, 'left', FONT, 500);
      for (let k = 0; k < 5; k++) { g.fillStyle = k < L ? col : '#2a3240'; rr(x + 76 + k * 22, y + 54, 18, 7, 3); g.fill(); }
      text(maxed ? u.fmt(u.vals[L]) + ' · MAX' : `${u.fmt(u.vals[L])} → ${u.fmt(u.vals[L + 1])}`, x + 76, y + 72, 9.5, col, 'left', FONT, 600);
      if (!maxed) button(x + w - 88, y + 24, 76, 34, fmt(cost) + ' B', 'buy', { color: afford ? C.green : '#4a5363', disabled: !afford, size: 12, data: { u } });
      else text('✓', x + w - 50, y + 41, 20, col);
    });
    button(W / 2 - 90, 714, 180, 50, '← WRÓĆ', 'back', { color: C.cyan, size: 14 });
  }

  // ───────────────────────── Render ─────────────────────────
  function render() {
    buttons = [];
    const k = scale * dpr;
    g.setTransform(k, 0, 0, k, 0, 0);
    const sh = S.shake > 0 && !reducedShake ? S.shake : 0;
    g.save(); if (sh) g.translate(rand(-sh, sh), rand(-sh, sh));
    drawBackground();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) drawTile(r, c);
    drawBeams(true);
    drawFxUnder();
    drawBytes();
    if (hero.alive) { if (!(hero.inv > 0 && Math.sin(TT * 35) > 0.3 && S.mode === 'play')) drawHero(hero.x, hero.y, { live: true }); }
    drawPopups();
    drawBeams(false);
    drawDrone();
    drawFx();
    g.restore();
    if (S.mode !== 'menu' && S.mode !== 'upgrades' || (S.mode === 'upgrades' && S.prev !== 'menu')) { drawStatusBar(false); drawScanBar(); }
    else drawStatusBar(true);
    drawDock();
    // błysk i winieta
    if (S.flash > 0) { g.fillStyle = `rgba(235,245,255,${S.flash * 0.92})`; g.fillRect(0, 0, W, H); }
    if (S.hurtV > 0) { const vg = g.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7); vg.addColorStop(0, 'rgba(255,45,85,0)'); vg.addColorStop(1, `rgba(255,45,85,${S.hurtV * 0.45})`); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
    if (S.phaseBanner > 0) {
      const p = S.phaseBanner / 2.2, a = p > 0.85 ? (1 - p) / 0.15 : p < 0.2 ? p / 0.2 : 1;
      const by = 690;
      g.globalAlpha = a; g.fillStyle = 'rgba(13,17,23,0.94)'; g.fillRect(0, by, W, 84);
      g.fillStyle = C.red; g.fillRect(0, by, W, 2); g.fillRect(0, by + 82, W, 2);
      glow(C.red, 14); text(`ANTYWIRUS v${S.phase + 1}.0`, W / 2 + (Math.random() < 0.1 ? 4 : 0), by + 30, 26, C.red, 'center', FONT_T); noGlow();
      text('Aktualizacja definicji wirusów… zakończona.', W / 2, by + 62, 10, C.text, 'center', FONT, 500); g.globalAlpha = 1;
    }
    // ekrany
    if (S.mode === 'menu') drawMenu();
    else if (S.mode === 'revive') drawRevive();
    else if (S.mode === 'ad') drawAd();
    else if (S.mode === 'over') drawOver();
    else if (S.mode === 'paused') drawPause();
    else if (S.mode === 'upgrades') drawUpgrades();
    if (S.toast) {
      const a = S.toast.t > 1.5 ? (1.8 - S.toast.t) / 0.3 : Math.min(1, S.toast.t / 0.15);
      g.globalAlpha = a; g.font = `600 12px ${FONT}`; const w = g.measureText(S.toast.str).width + 36;
      g.fillStyle = 'rgba(30,37,48,0.96)'; rr(W / 2 - w / 2, 800 - a * 10, w, 34, 17); g.fill(); g.strokeStyle = hexA(C.cyan, 0.4); g.stroke();
      text(S.toast.str, W / 2, 817 - a * 10, 12, C.text, 'center', FONT, 600); g.globalAlpha = 1;
    }
    // kompozycja z glitchem ekranu
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.clearRect(0, 0, cv.width, cv.height);
    out.drawImage(buf, 0, 0);
    if (S.glitch > 0 && !reducedShake) {
      const amt = S.glitch / 0.3;
      out.globalCompositeOperation = 'lighter'; out.globalAlpha = 0.18 * amt;
      out.drawImage(buf, -5 * k * amt, 0); out.drawImage(buf, 5 * k * amt, 2 * k * amt);
      out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1;
      for (let i = 0; i < 4; i++) {
        const sy = Math.random() * cv.height, sh2 = rand(4, 22) * k, dx = rand(-14, 14) * k * amt;
        out.drawImage(buf, 0, sy, cv.width, sh2, dx, sy, cv.width, sh2);
      }
    }
  }
  function drawFxUnder() { /* zarezerwowane na efekty pod bajtami */ }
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
    get S() { return S; }, get hero() { return hero; }, get board() { return board; }, get beams() { return beams; },
    startGame, toMenu, requestMove, launchAttack, launchFull, spawnPopup, makeBeam, gameOver, die,
    setTile(r, c, type) { board[r][c] = newTile(type); },
    beam(kind, idx, aim = 0.6, warn = 0.7) { const b = makeBeam(kind, idx, aim, warn); beams.push(b); aimDrone(b); return b; },
    addScore(n) { addScore(n, false); }, onLand: () => onLand(board[hero.r][hero.c]),
    step(sec) { for (let t = 0; t < sec; t += 1 / 60) update(1 / 60); render(); },
  };
})();
