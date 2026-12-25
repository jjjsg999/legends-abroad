// picture.js: everything you see in the fight. It only reads the rules' state,
// so a big-screen version can swap the camera and layout without touching the fight.
(function (root) {
'use strict';
const INK = '#221a33', FY = 180;
// The arena. M is scenery past each end: on a phone it keeps the edge clear of thumbs.
// big = the shared screen, where the camera zooms to keep everyone in view instead of following one fighter.
let D = RULES.D, W = RULES.W, M = 170, SW = W + M * 2, big = false, ST = null, full = SW; // ST = a co-op stage's scenery (stages.js), full = the widest view on the big screen
const CLOSE = 700, UNDER = 34; // big screen: narrowest view, and how much wall shows below the roof
const PLAYER = ['#ffd23f', '#ff6b5e', '#6fd3ff', '#b7f06a'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const { LOOK, IDLE, mix, poly, figure, animate, face: portraitFace } = root.FIGURE, S2 = Math.sin;

/* ---------- the rooftop ---------- */
let BG = null, view = { w: 640, h: 360, s: 2, oy: 0, tall: 360 }, cam = { x: 0, w: 640, shake: 0 }, fx = [], calm = false;
const dk = (c, k) => mix(c, '#1b1436', k), lt = (c, k) => mix(c, '#ffe9c4', k); // shade and light: no black lines, as on the fighters
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
function layer(w, h, s, draw) { const c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const x = c.getContext('2d'); x.scale(s, s); draw(x); return { c, w, h }; }
function buildStage() { // a co-op stage: a far layer that lags behind, the stage itself, and sometimes something in front
  const s = Math.min(1.8, view.s), H = view.tall, dy = FY + view.oy - ST.top, L = ST.lean, far = L ? L.w : ST.drift || full + (SW - full) * ST.par + 2, on = draw => x => { x.translate(0, dy); draw(x); };
  BG = { P: { sky: ST.par, mid: 0 }, dy, far, sky: L ? layer(far, L.h, Math.min(1.3, s), x => { x.translate(0, L.up); ST.far(x, far, L.h); }) : layer(far, H, s, x => { x.fillStyle = ST.sky; x.fillRect(0, 0, far, H); on(q => ST.far(q, far))(x); }), floor: layer(SW, H, s, on(ST.near)), front: ST.front && layer(SW, H, s, on(ST.front)) };
}
function build() {
  if (ST) return buildStage();
  const s = Math.min(2, view.s), H = view.tall, oy = view.oy, vw = big ? SW : view.w, r = rng(77), up = big ? 1.75 : 1, at = v => v * W / RULES.W;
  const P = { sky: .12, mid: .42 }, horizon = FY + oy - 12;
  BG = { P };
  BG.sky = layer(vw + (SW - vw) * P.sky + 2, H, s, x => {
    const g = x.createLinearGradient(0, 0, 0, horizon); g.addColorStop(0, '#2b7f96'); g.addColorStop(.45, '#8fc0ae'); g.addColorStop(.75, '#fbd08a'); g.addColorStop(1, '#f78f62'); x.fillStyle = g; x.fillRect(0, 0, 2000, H);
    x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(170, horizon - 52, 34, 0, 7); x.fill(); x.globalAlpha = .28; x.beginPath(); x.arc(170, horizon - 52, 52, 0, 7); x.fill(); x.globalAlpha = 1;
    x.fillStyle = '#ffe7bd'; for (const [a, b, c2] of [[320, 58, 70], [368, 50, 46], [560, 82, 90], [620, 74, 52], [60, 88, 60], [800, 60, 80]]) { x.beginPath(); x.ellipse(a, b + oy * .6, c2, 7, 0, 0, 7); x.fill(); }
    let X = -10; while (X < 1000) { const w = 20 + r() * 34, h = (30 + r() * 62) * up; x.fillStyle = r() < .5 ? '#d98a78' : '#cf7f78'; x.fillRect(X, horizon - h, w, h + 20); if (r() < .3) x.fillRect(X + w / 2 - 1, horizon - h - 14, 2, 14); X += w * .9; }
  });
  BG.mid = layer(vw + (SW - vw) * P.mid + 2, H, s, x => {
    let X = -20, i = 0; const cols = ['#4d6f86', '#6a5a7f', '#3f6a77', '#7a5a74', '#56567c'];
    while (X < 1200) { const w = 74 + r() * 62, h = (56 + r() * 66) * up, c = cols[i++ % cols.length], y = horizon - h + 6; if (r() < .22) { X += 40; }
      x.fillStyle = c; x.fillRect(X, y, w, h + 30); x.fillStyle = mix(c, '#ffd9a0', .3); x.fillRect(X, y, 7, h + 30); x.fillStyle = mix(c, '#1d1440', .3); x.fillRect(X + w - 14, y, 14, h + 30); x.fillStyle = mix(c, '#fff0cf', .35); x.fillRect(X - 3, y - 4, w + 6, 5);
      for (let a = X + 14; a < X + w - 22; a += 15) for (let b = y + 10; b < horizon; b += 17) { const q = r(); x.fillStyle = q < .34 ? '#ffdf8e' : q < .45 ? '#ffb35c' : mix(c, '#1d1440', .38); x.fillRect(a, b, 8.5, 9.5); if (r() < .16) { x.fillStyle = '#d9d4c8'; x.fillRect(a - 1, b + 10, 10, 4); } }
      if (r() < .55) { const tx = X + w * .3; x.fillStyle = '#8a4f3d'; x.fillRect(tx, y - 25, 24, 18); x.fillStyle = '#b8694b'; x.fillRect(tx, y - 25, 9, 18); x.fillStyle = '#5a3440'; x.beginPath(); x.moveTo(tx - 3, y - 25); x.lineTo(tx + 12, y - 34); x.lineTo(tx + 27, y - 25); x.fill(); x.fillRect(tx + 2, y - 7, 3, 5); x.fillRect(tx + 19, y - 7, 3, 5); }
      X += w + 4; }
    const sign = (X2, y, w, h, bg, fg, t, up) => { x.fillStyle = 'rgba(27,20,54,.45)'; x.fillRect(X2 + 3, y + 4, w, h); for (const q of [4, w - 7]) { x.fillStyle = '#4a4260'; x.fillRect(X2 + q, y + h, 3, 26); } x.fillStyle = dk(bg, .45); x.fillRect(X2 - 1.5, y - 1.5, w + 3, h + 3); x.fillStyle = bg; x.fillRect(X2, y, w, h); x.fillStyle = lt(bg, .3); x.fillRect(X2, y, w, 2); x.fillStyle = dk(bg, .22); x.fillRect(X2, y + h - 3, w, 3); x.strokeStyle = fg; x.globalAlpha = .8; x.lineWidth = 1; x.strokeRect(X2 + 3, y + 3.5, w - 6, h - 8); x.globalAlpha = 1; x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '15px "Dela Gothic One", Impact, sans-serif'; if (up) [...t].forEach((c, j) => x.fillText(c, X2 + w / 2, y + 13 + j * 15)); else x.fillText(t, X2 + w / 2, y + h / 2 + 1); };
    sign(214, horizon - 134, 22, 84, '#d92f3a', '#fff0cf', 'HOTEL', 1); sign(452, horizon - 78, 92, 24, '#ffd23f', '#a3202c', 'NOODLES'); sign(700, horizon - 102, 22, 54, '#1c8f86', '#fff0cf', 'TEA', 1); if (!big) sign(905, horizon - 84, 80, 24, '#f5efe2', '#1c6f86', 'LAUNDRY');
  });
  BG.floor = layer(SW, H, s, x => { x.translate(M, 0);
    const f = FY + oy, bot = f + D + 11;
    // back wall
    x.fillStyle = '#8a5b57'; x.fillRect(-M, f - 50, SW, 42); for (let a = -M; a < W + M; a += 24) for (let b = 0; b < 3; b++) { x.fillStyle = r() < .5 ? '#7d5050' : '#96645c'; x.fillRect(a + (b % 2) * 12 + 1, f - 46 + b * 12, 22, 10); }
    x.fillStyle = '#f0c896'; x.fillRect(-M, f - 56, SW, 8); x.fillStyle = '#c4906c'; x.fillRect(-M, f - 48, SW, 3);
    // roof surface
    const g = x.createLinearGradient(0, f - 10, 0, bot); g.addColorStop(0, '#a58f86'); g.addColorStop(1, '#cbb59d'); x.fillStyle = g; x.fillRect(-M, f - 10, SW, bot - f + 10); x.fillStyle = 'rgba(40,24,60,.28)'; x.fillRect(-M, f - 10, SW, 7);
    x.fillStyle = '#55908f'; x.fillRect(110, f - 1, W - 220, D + 4); x.fillStyle = '#4b8385'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(120 + r() * (W - 240), f + 6 + r() * (D - 8), 16 + r() * 50, 3 + r() * 6, 0, 0, 7); x.fill(); }
    x.strokeStyle = '#f4e6c8'; x.lineWidth = 3; x.strokeRect(118, f + 5, W - 236, D - 8); x.beginPath(); x.moveTo(W / 2, f + 5); x.lineTo(W / 2, f + D - 3); x.stroke(); x.beginPath(); x.ellipse(W / 2, f + D / 2 + 1, 74, 29, 0, 0, 7); x.stroke();
    for (const q of [1, -1]) { const e = q > 0 ? 118 : W - 118; x.fillStyle = 'rgba(217,96,70,.75)'; x.fillRect(q > 0 ? e : e - 150, f + 26, 150, 46); x.strokeRect(q > 0 ? e : e - 150, f + 26, 150, 46); x.beginPath(); x.ellipse(e + q * 150, f + 49, 42, 23, 0, 0, 7); x.stroke(); }
    { const sun = x.createLinearGradient(-M, 0, W * .8, 0); sun.addColorStop(0, 'rgba(255,196,120,.30)'); sun.addColorStop(1, 'rgba(255,196,120,0)'); x.fillStyle = sun; x.fillRect(-M, f - 3, SW, D + 14); for (let i = 0; i < 5; i++) { const a = 60 + r() * (W - 120), b = f + 14 + r() * (D - 26), w = 24 + r() * 34; x.fillStyle = '#6fa6ab'; x.beginPath(); x.ellipse(a, b, w, w * .11, 0, 0, 7); x.fill(); x.fillStyle = '#f3c79a'; x.beginPath(); x.ellipse(a - w * .2, b - .8, w * .5, w * .045, 0, 0, 7); x.fill(); } for (let i = 0; i < W / 6; i++) { x.fillStyle = r() < .5 ? 'rgba(255,240,214,.16)' : 'rgba(40,30,66,.14)'; x.fillRect(-M + r() * SW, f + r() * D, 1.4 + r() * 3, 1); } }
    x.strokeStyle = 'rgba(34,26,51,.2)'; x.lineWidth = 1; for (let i = 0; i < 13; i++) { let a = r() * W, b = f + r() * D; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 4; j++) { a += (r() - .3) * 24; b += (r() - .4) * 9; x.lineTo(a, b); } x.stroke(); }
    // things along the back
    const box = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, slab = (a, b, w, h, c, e) => { box(a, b, w, h, c); box(a, b, e || 4, h, dk(c, .28)); box(a + w - (e || 4) * .7, b, (e || 4) * .7, h, lt(c, .3)); box(a, b, w, 2, lt(c, .45)); }, ground = (a, w) => { x.fillStyle = 'rgba(34,24,56,.32)'; x.beginPath(); x.ellipse(a + w / 2 + 4, f - 2, w * .62, 4.4, 0, 0, 7); x.fill(); };
    const post = X => { ground(X - 8, 16); slab(X - 3, f - 118, 6, 116, '#6d7f8c', 2); box(X - 6, f - 7, 12, 5, '#4d5a68'); };
    for (const [X, q] of [[84, 1], [W - 84, -1]]) { post(X); const a = X + (q > 0 ? 3 : -21); slab(a, f - 146, 18, 44, '#ece4d2', 3); box(a + 5, f - 128, 8, 2, '#d9503c'); box(a + 5, f - 116, 8, 2, '#d9503c'); box(a + 5, f - 128, 2, 13, '#d9503c'); box(a + 11, f - 128, 2, 13, '#d9503c'); const h = X + (q > 0 ? 20 : -38); box(h, f - 112, 18, 3.4, '#e0603a'); box(h, f - 112, 18, 1.2, '#ff9a6a'); x.strokeStyle = 'rgba(246,238,220,.85)'; x.lineWidth = .9; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(h + i * 4.4, f - 108); x.lineTo(h + 4 + i * 2.5, f - 92); x.stroke(); } for (const y of [104, 98]) { x.beginPath(); x.moveTo(h + 1.5, f - y); x.lineTo(h + 16, f - y); x.stroke(); } }
    const line = (a, b, cloth) => { for (const q of [a, b]) { ground(q - 5, 10); slab(q - 2, f - 112, 4, 110, '#7a6572', 1.4); box(q - 9, f - 109, 18, 2.4, '#7a6572'); } x.strokeStyle = '#4a3f58'; x.lineWidth = 1; x.beginPath(); x.moveTo(a, f - 108); x.quadraticCurveTo((a + b) / 2, f - 100, b, f - 108); x.stroke(); let X = a + 12; for (const [w, h, c] of cloth) { const y = f - 105 + S2((X - a) / (b - a) * Math.PI) * 3.5; x.fillStyle = c; x.beginPath(); x.moveTo(X, y); x.lineTo(X + w, y); x.lineTo(X + w + 1.6, y + h - 2); x.quadraticCurveTo(X + w * .7, y + h + 3, X + w * .45, y + h - 1); x.quadraticCurveTo(X + w * .2, y + h - 4, X - 1, y + h); x.fill(); box(X, y, w, 2.6, lt(c, .5)); for (const [k, q] of [[.2, .1], [.55, .13], [.8, .2]]) box(X + w * k, y + 3, w * q, h - 5, dk(c, .16)); for (const q of [3, w - 5]) box(X + q, y - 3, 2, 5, '#e8c98a'); X += w + 7; } };
    line(at(236), at(236) + 188, [[30, 34, '#f5efe2'], [22, 26, '#ff8a5c'], [40, 40, '#6fc3cf'], [20, 30, '#ffd23f'], [22, 22, '#f5efe2']]); line(at(1010), at(1010) + 176, [[36, 40, '#d9606b'], [24, 28, '#f5efe2'], [22, 24, '#7fae6a'], [38, 36, '#ffe0a3']]);
    const unit = (X, w, h) => { ground(X, w); for (const q of [4, w - 8]) box(X + q, f - 7, 4, 5, '#4a4660'); slab(X, f - h - 4, w, h - 2, '#cfc8c0', 6); box(X, f - h - 4, w, 4, '#efe8da'); const a = X + w * .4, b = f - h / 2 - 4, q = h * .33; for (const [k, c] of [[q + 1.6, '#a39fa8'], [q, '#4c4a62'], [q * .3, '#8d8a9c']]) { x.fillStyle = c; x.beginPath(); x.arc(a, b, k, 0, 7); x.fill(); } x.strokeStyle = '#b9b4bb'; x.lineWidth = 1; for (let i = -3; i < 4; i++) { const y = b + i * q * .27, k = Math.sqrt(Math.max(0, q * q - (y - b) * (y - b))); x.beginPath(); x.moveTo(a - k, y); x.lineTo(a + k, y); x.stroke(); } for (let i = 0; i < 4; i++) box(X + w * .74, b - 8 + i * 4.4, w * .17, 2, '#9b96a2'); };
    unit(at(520) + (big ? 24 : 0), 48, 34); unit(at(520) + 58 + (big ? 24 : 0), 48, 34); unit(at(868), 54, 38);
    for (const X of big ? [128, 141, 648, 872, 885] : [470, 483, 958, 1246, 1260]) { ground(X - 7, 14); for (let i = 0; i < 15; i++) { const k = i < 6 ? '#2f6b4c' : i < 11 ? '#4b955a' : '#86c169'; x.fillStyle = k; x.beginPath(); x.ellipse(X + (r() - .5) * 15, f - 23 - r() * 15 - (i > 10 ? 3 : 0), 3.6 - (i > 10 ? 1 : 0), 6.4 - (i > 10 ? 2 : 0), (r() - .5) * 1.2, 0, 7); x.fill(); } x.fillStyle = '#b8633f'; x.beginPath(); x.moveTo(X - 7, f - 18); x.lineTo(X + 7, f - 18); x.lineTo(X + 5, f - 3); x.lineTo(X - 5, f - 3); x.fill(); x.fillStyle = '#87432f'; x.beginPath(); x.moveTo(X - 7, f - 18); x.lineTo(X - 3, f - 18); x.lineTo(X - 2.4, f - 3); x.lineTo(X - 5, f - 3); x.fill(); box(X - 8, f - 20, 16, 4, '#d9825a'); box(X - 8, f - 20, 16, 1.2, '#f5b58a'); }
    for (const q of [0, 1]) { // stair huts closing off both ends
      const L = q ? W + 4 : -M, w = M - 4, top = f - 74, lip = bot - 62; x.fillStyle = 'rgba(34,26,51,.3)'; x.fillRect(q ? L - 12 : L + w, f - 8, 12, bot - f + 8); x.fillStyle = '#c98f6d'; x.fillRect(L, top, w, lip - top); x.fillStyle = '#a87058'; x.fillRect(q ? L + w - 9 : L, top, 9, lip - top); x.fillStyle = '#f0c896'; x.fillRect(q ? L : L + w - 7, top, 7, lip - top); x.fillRect(L, lip - 7, w, 7);
      x.fillStyle = '#7d4d50'; x.fillRect(L, lip, w, bot - lip); for (let b = 0; b < 5; b++) for (let a = L; a < L + w; a += 24) { x.fillStyle = r() < .5 ? '#734548' : '#8a5753'; x.fillRect(Math.max(L, a + (b % 2) * 12), lip + 2 + b * 12, Math.min(22, L + w - a - (b % 2) * 12), 10); }
      if (w < 60) continue; const cx = L + w / 2; slab(cx - 25, top + 23, 50, 42, '#b9b1ac', 3); box(cx - 20, top + 28, 40, 32, '#565068'); for (let i = 0; i < 6; i++) { box(cx - 20, top + 28 + i * 5.4, 40, 3, '#8f8a9a'); box(cx - 20, top + 28 + i * 5.4, 40, 1, '#c9c3cc'); } }
    // near wall: a quiet, dark place for thumbs
    x.fillStyle = 'rgba(34,26,51,.22)'; x.fillRect(-M, bot - 6, SW, 6); x.fillStyle = '#f0c896'; x.fillRect(-M, bot, SW, 9); x.fillStyle = '#b98764'; x.fillRect(-M, bot + 9, SW, 3); x.fillStyle = '#3b2947'; x.fillRect(-M, bot + 12, SW, H);
    for (let b = 0; bot + 14 + b * 15 < H; b++) for (let a = -M - 20; a < W + M; a += 40) { x.fillStyle = r() < .5 ? '#453150' : '#40304e'; x.fillRect(a + (b % 2) * 20, bot + 14 + b * 15, 38, 13); }
  });
}
function put(x, L, sx) { x.drawImage(L.c, 0, 0, L.c.width, L.c.height, -sx, 0, L.w, L.h); }

/* ---------- effects ---------- */
function add(o) { if (fx.length < 300) fx.push(Object.assign({ t: 0, life: 20, x: 0, y: 0, z: 0, vx: 0, vy: 0, r: 10 }, o)); }
const puff = (x, z, n, v, c) => { for (let i = 0; i < n; i++) add({ k: 'dust', x: x + (Math.random() - .5) * 20, z, y: 3, vx: (Math.random() - .5) * v, vy: Math.random() * v * .4, life: 18 + Math.random() * 12, r: 5 + Math.random() * 6, c: c || '#e9d8c0' }); };
const shards = (x, y, z, n) => { for (let i = 0; i < n; i++) add({ k: 'shard', x, y, z, vx: (Math.random() - .5) * 8, vy: Math.random() * 6 + 1, g: .35, life: 30, r: 3 + Math.random() * 5, a: Math.random() * 6 }); };
function event(e, S) {
  const h = (big) => { if (!calm) cam.shake = Math.max(cam.shake, big); };
  if (e.k === 'hit') { add({ k: 'star', x: e.x, y: e.y, z: e.z + .5, life: e.big ? 15 : 10, r: e.big ? 34 : 20, c: e.ice ? '#bff0ff' : '#ffd23f', a: Math.random() * 6 }); if (e.big) { h(e.ko ? 9 : 5); for (let i = 0; i < 6; i++) add({ k: 'line', x: e.x, y: e.y, z: e.z, vx: e.dir * (3 + Math.random() * 7), vy: (Math.random() - .4) * 7, life: 12, c: '#fff6d8' }); } }
  if (e.k === 'burst') { for (const r of [22, 40]) add({ k: 'ring', x: e.x, y: e.y, z: e.z, r, life: 16, c: '#ffd23f' }); h(4); }
  if (e.k === 'block') add({ k: 'ring', x: e.x, y: e.y, z: e.z, r: 20, life: 11, c: '#ffffff' });
  if (e.k === 'armour') add({ k: 'star', x: e.x, y: e.y, z: e.z, r: 13, life: 9, c: '#ffffff', a: 1 });
  if (e.k === 'break') { add({ k: 'text', x: e.x, y: 112, z: e.z, s: 'Guard broken', life: 46, c: '#ff6b5e' }); h(4); }
  if (e.k === 'dizzy') add({ k: 'ring', x: e.x, y: 100, z: e.z, r: 16, life: 14, c: '#ffd23f' });
  if (e.k === 'land') { puff(e.x, e.z, e.big ? 8 : 4, e.big ? 5 : 3); if (e.big) h(2.5); }
  if (e.k === 'jump' || e.k === 'step') puff(e.x, e.z, 3, 2.4);
  if (e.k === 'quake') { add({ k: 'wave', x: e.x, z: e.z, r: e.r, life: 22 }); puff(e.x, e.z, 16, 11); h(8); }
  if (e.k === 'freeze') { shards(e.x, 50, e.z, 6); } if (e.k === 'shatter') { shards(e.x, e.y, e.z, 14); h(4); } if (e.k === 'chip') shards(e.x, e.y, e.z, 5);
  if (e.k === 'spike') { shards(e.x, 12, e.z, 2); h(2); } if (e.k === 'drop') puff(e.x, e.z, 2, 2);
  if (e.k === 'glare') { add({ k: 'star', x: e.x + e.dir * 60, y: 78, z: e.z + 1, life: 18, r: 40, c: '#fff3b0', a: .3 }); h(3); }
  if (e.k === 'dazzle') add({ k: 'ring', x: e.x, y: 100, z: e.z, r: 18, life: 18, c: '#fff6c8' });
  if (e.k === 'caught') { add({ k: 'star', x: e.x, y: e.y, z: e.z + 1, life: 22, r: 58, c: '#ffd23f', a: .4 }); add({ k: 'text', x: e.x, y: 170, z: e.z, s: 'Got him', life: 60, c: '#ffd23f' }); h(10); }
  if (e.k === 'gust') { for (const r of [90, 180, 270]) add({ k: 'wave', x: e.x, z: e.z, r, life: 24 }); puff(e.x, e.z, 18, 14, '#e4dcf0'); h(7); }
  if (e.k === 'takeoff') puff(e.x, e.z, 10, 8, '#e4dcf0');
  if (e.k === 'swoop') h(3);
  if (e.k === 'bang') { add({ k: 'star', x: e.x, y: e.y, z: e.z + 1, life: 16, r: 36, c: '#ff8a4a', a: Math.random() * 6 }); for (let i = 0; i < 9; i++) add({ k: 'line', x: e.x, y: e.y, z: e.z, vx: (Math.random() - .5) * 12, vy: Math.random() * 9 - 2, life: 14, c: ['#ffd23f', '#ff5a4a', '#fff6d8'][i % 3] }); puff(e.x, e.z, 5, 6, '#d8d0d8'); h(4); }
  if (e.k === 'clang') { add({ k: 'star', x: e.x, y: e.y + 10, z: e.z + 1, r: 15, life: 10, c: '#dfe8f4', a: 1 }); add({ k: 'text', x: e.x, y: 150, z: e.z, s: 'Clang', life: 24, c: '#dfe8f4' }); }
  if (e.k === 'crash') { add({ k: 'star', x: e.x, y: 90, z: e.z + 1, life: 22, r: 60, c: '#ffd23f', a: .4 }); puff(e.x, e.z, 18, 12); h(14); }
  if (e.k === 'energy') for (const id of e.to) { const f = S.f.find(q => q.id === id); if (f) for (let i = 0; i < 4; i++) add({ k: 'orb', x: e.x, y: 40, z: e.z, to: f, t: -i * 4, life: 34, r: 6 - i, a: 30 + i * 9 }); } // energy flies to the players
  if (e.k === 'revive') { for (const r of [26, 46]) add({ k: 'ring', x: e.x, y: 40, z: e.z, r, life: 22, c: '#b7f06a' }); }
  if (e.k === 'splash') h(3);
  if (e.k === 'push') { add({ k: 'star', x: e.x, y: 40, z: e.z + 1, life: 12, r: 26, c: '#ffd23f', a: .5 }); h(3); } if (e.k === 'thud') { puff(e.x, e.z, 7, 6); h(4); }
  if (e.k === 'wok') { add({ k: 'pan', x: e.x, y: 90, z: e.z + 1, vx: e.dir * 5, vy: 9, g: .34, life: 60 }); add({ k: 'text', x: e.x, y: 176, z: e.z, s: 'No more wok', life: 60, c: '#ffd23f' }); h(8); } if (e.k === 'wokback') add({ k: 'ring', x: e.x, y: 70, z: e.z, r: 40, life: 18, c: '#dfe8f4' });
  if (e.k === 'spill') { puff(e.x, e.z, 12, 8, '#ffffff'); for (let i = 0; i < 6; i++) add({ k: 'bun', x: e.x, y: 40, z: e.z, vx: (Math.random() - .5) * 9, vy: 4 + Math.random() * 5, g: .4, life: 46, r: 5 }); h(4); } if (e.k === 'eat') { add({ k: 'text', x: e.x, y: 130, z: e.z, s: 'Yum', life: 46, c: '#b7f06a' }); add({ k: 'ring', x: e.x, y: 40, z: e.z, r: 34, life: 20, c: '#b7f06a' }); }
  if (e.k === 'found') { add({ k: 'star', x: e.x, y: 70, z: e.z + 1, life: 24, r: 64, c: '#ffd23f', a: .4 }); add({ k: 'text', x: e.x, y: 170, z: e.z, s: 'Found him', life: 64, c: '#ffd23f' }); h(10); } if (e.k === 'wrong') { add({ k: 'text', x: e.x, y: 150, z: e.z, s: 'Wrong trunk', life: 50, c: '#ff8a5c' }); h(6); }
  if (e.k === 'surprise') { add({ k: 'text', x: e.x, y: 170, z: e.z, s: 'Surprise', life: 54, c: '#ff8a5c' }); puff(e.x, e.z, 14, 9); h(7); } if (e.k === 'lid') puff(e.x, e.z, 6, 4); if (e.k === 'ding' || e.k === 'float') h(3);
  if (e.k === 'ko' && e.boss) { for (let i = 0; i < 46; i++) add({ k: 'coin', x: e.x + (Math.random() - .5) * 60, y: 90 + Math.random() * 60, z: e.z + (Math.random() - .5) * 30, vx: (Math.random() - .5) * 13, vy: 3 + Math.random() * 8, g: .38, life: 70 + Math.random() * 40, r: 4 + Math.random() * 3, a: Math.random() * 6 }); h(16); }
  else if (e.k === 'ko' && S.co && S.f.some(f => f.id === e.id && f.team)) { for (let i = 0; i < 3; i++) add({ k: 'coin', x: e.x, y: 20, z: e.z, vx: (Math.random() - .5) * 6, vy: 4 + Math.random() * 3, g: .38, life: 46, r: 4, a: Math.random() * 6 }); return; }
  if (e.k === 'ko') add({ k: 'ko', x: e.x, y: 84, z: e.z, life: 64 });
  if (e.k === 'special') { const f = S.f.find(q => q.id === e.id); if (f && f.human) add({ k: 'text', x: e.x, y: 146, z: e.z, s: f.c.specials[e.key].name, life: 50, c: '#fff6d8', f }); }
}
function star(x, X, Y, r, c, a, n) { for (const [k, col] of [[1, c], [.64, lt(c, .6)], [.32, '#ffffff']]) { x.beginPath(); for (let i = 0; i < n * 2; i++) { const q = a + i * Math.PI / n, R = r * k * (i % 2 ? .4 : i % 4 ? .78 : 1.06); x.lineTo(X + Math.cos(q) * R, Y + S2(q) * R); } x.closePath(); x.fillStyle = col; x.fill(); } }
function ice(x, p, c, w) { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = '#2b6b9a'; x.lineWidth = w; x.stroke(); x.fillStyle = c; x.fill(); }
function crystal(x, X, Y, w, h, lean, a) { x.globalAlpha = a; const t = X + lean, side = (p, c) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.fillStyle = c; x.fill(); }; ice(x, [[X - w, Y], [X - w * .8, Y - h * .55], [t, Y - h], [X + w * .8, Y - h * .5], [X + w, Y]], '#7fd4f5', 1.8); side([[X - w, Y], [X - w * .8, Y - h * .55], [t, Y - h], [X - w * .3, Y - h * .42], [X - w * .3, Y]], '#4fa9da'); side([[X + w * .35, Y], [X + w * .3, Y - h * .46], [t, Y - h], [X + w * .8, Y - h * .5], [X + w, Y]], '#c8f1ff'); side([[X + w * .5, Y - h * .1], [X + w * .46, Y - h * .42], [X + w * .72, Y - h * .46], [X + w * .8, Y - h * .1]], '#ffffff'); x.globalAlpha = 1; }
function iceblock(x, k) { const w = 32 * k, h = 108 * k; x.globalAlpha = .5; ice(x, [[-w, 6], [-w - 5, -h * .45], [-w * .72, -h], [w * .3, -h - 9], [w * .95, -h * .86], [w + 5, -h * .3], [w * .92, 7]], '#8fdcfa', 2.4); x.globalAlpha = .45; x.fillStyle = '#3f97cc'; x.beginPath(); x.moveTo(-w + 2, 4); x.lineTo(-w - 3, -h * .44); x.lineTo(-w * .7, -h + 4); x.lineTo(-w * .5, -h * .4); x.lineTo(-w * .62, 4); x.fill(); x.globalAlpha = .8; x.fillStyle = '#e8fbff'; x.beginPath(); x.moveTo(w * .56, 0); x.lineTo(w * .58, -h * .8); x.lineTo(w * .86, -h * .8); x.lineTo(w * .96, -h * .3); x.lineTo(w * .84, 0); x.fill(); x.globalAlpha = 1; }
function label(x, s, X, Y, size, c, al) { x.font = size + 'px "Dela Gothic One", Impact, sans-serif'; x.textAlign = al || 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = size * .34; x.strokeText(s, X, Y); x.fillStyle = c; x.fillText(s, X, Y); }

/* ---------- one frame ---------- */
function resize(w, h, s) {
  if (big) { const tall = full * h / w; view = { w, h, s: s * w / CLOSE, tall, oy: tall - D - 11 - (ST ? ST.under : UNDER) - FY }; cam.w = clamp(cam.w, CLOSE, full); }
  else { view = { w, h, s, tall: h, oy: Math.max(0, h - 360) * .45 }; cam.w = w; }
  build();
}
function arena(o) { W = o.w; D = o.d; M = o.m; SW = W + M * 2; big = !!o.big; full = Math.min(SW, 1080); ST = o.stage ? root.STAGES[o.stage] : null; }
function reset(S) { fx = []; let q = 1; if (!big) S.f.forEach(f => f.tint = f.human ? 0 : q++); const me = S.f.find(f => f.human) || S.f[0]; if (big) { cam.w = full; cam.x = -M; } else cam.x = clamp(me.x - view.w / 2, -M, W + M - view.w); cam.shake = 0; S.f.forEach(f => animate(f, 0)); }
function tick(S) {
  for (const f of S.f) if (f.hs <= 0) animate(f, S.t);
  if (big) { // keep everyone who is still in, with room around them
    const C = S.co, l = C ? S.f.filter(f => f.team === 0 ? f.st !== 'ko' || S.f.every(o => o.team || o.st === 'ko') : f.c.boss && f.hp > 0 || !f.enter && f.hp > 0 && f.x > S.lo && f.x < S.hi) : S.f.filter(f => f.st !== 'ko' || f.t < 50), xs = (l.length ? l : S.f).map(f => f.x), a = Math.min(...xs), b = Math.max(...xs), w = clamp(b - a + (C ? 420 : 340), C ? ST && ST.wide ? full : 860 : CLOSE, full), left = C ? clamp(S.lo - M, -M, W + M - cam.w) : -M;
    cam.w += (w - cam.w) * (w > cam.w ? .08 : .025); cam.x += (clamp((a + b) / 2 - cam.w / 2, left, W + M - cam.w) - cam.x) * (C ? .06 : .09); cam.x = clamp(cam.x, -M, W + M - cam.w);
  } else {
    let me = S.f.find(f => f.human); if (!me || me.st === 'ko') { const l = S.f.filter(f => f.st !== 'ko'); if (l.length) me = { x: l.reduce((a, f) => a + f.x, 0) / l.length, face: 0, vx: 0 }; }
    const want = clamp(me.x + (me.face || 0) * view.w * .11 + (me.vx || 0) * 10 - view.w / 2, -M, W + M - view.w); cam.x += (want - cam.x) * .07;
  }
  cam.shake *= .86; if (cam.shake < .3) cam.shake = 0;
  for (const p of fx) { p.t++; p.x += p.vx; p.y += p.vy; if (p.g) p.vy -= p.g; if (p.k === 'dust') { p.vx *= .9; p.vy *= .9; } if (p.f) p.x = p.f.x; } fx = fx.filter(p => p.t < p.life);
}
const env = (cx, T, top, z) => ({ cx, T, top, u: 1 / z, X: v => v - cx, y0: FY + view.oy, dy: BG.dy, w: cam.w, H: view.tall, s: view.s, BG, ST, calm, layer, label, airship }); // what a stage needs to draw its own moving parts
let EV = null;
function scene(x, S, T) {
  const cx = cam.x, oy = view.oy, sh = cam.shake, dx = sh ? (Math.random() - .5) * sh : 0, dy = sh ? (Math.random() - .5) * sh : 0, vw = cam.w, z = view.w / vw, top = big ? view.tall - view.h / z : 0;
  x.save(); x.scale(z, z); x.translate(0, -top);
  if (ST) EV = env(cx, T, top, z);
  if (ST && ST.back) ST.back(x, S, EV);
  else if (ST && ST.lean) outside(x, S, cx, T);
  else if (ST) { const sail = ST.drift ? (BG.far - full) * (.5 - .5 * Math.cos(T * .0007)) : 0; x.save(); if (ST.drift) x.translate(0, calm ? 0 : S2(T * .018) * 5); put(x, BG.sky, (cx + M) * BG.P.sky + sail); x.restore(); } // aboard the ferry, the harbour slides past and rocks
  else { put(x, BG.sky, (cx + M) * BG.P.sky); put(x, BG.mid, (cx + M) * BG.P.mid); }
  x.save(); x.translate(dx, dy); put(x, BG.floor, cx + M); if (ST && S && S.co) behind(x, S, cx, T);
  const X = v => v - cx, Y = (z, y) => FY + oy + z - y, on = (v, m) => v > cx - m && v < cx + vw + m;
  if (!S) { x.restore(); x.restore(); return; }
  ctx = x; if (ST && ST.pool) mirror(x, S, X, Y);
  for (const p of S.shots) if (p.mark) { const k = clamp(p.y / 178, 0, 1); x.strokeStyle = 'rgba(255,90,74,.9)'; x.lineWidth = 2.4; x.beginPath(); x.ellipse(X(p.x), Y(p.z, 0), 14 + 26 * k, 5 + 9 * k, 0, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,90,74,.28)'; x.beginPath(); x.ellipse(X(p.x), Y(p.z, 0), 14, 5, 0, 0, 7); x.fill(); } // where a dropped firecracker will land
  for (const f of S.f) if (on(f.x, 60) && f.st !== 'splash' && f.st !== 'off' && !f.hid) { // shadow and ring
    const k = 1 - clamp(f.y / 150, 0, .6), w = (f.st === 'down' || f.st === 'ko' ? 40 : 23) * f.c.size; x.fillStyle = 'rgba(28,18,52,.42)'; x.beginPath(); x.ellipse(X(f.x), Y(f.z, -1), w * k, 7 * k, 0, 0, 7); x.fill();
    if (f.human && f.st !== 'ko') { x.strokeStyle = PLAYER[f.tint]; x.lineWidth = 2.6; x.beginPath(); x.ellipse(X(f.x), Y(f.z, -1), 27 * f.c.size, 9.4, 0, 0, 7); x.stroke(); }
  }
  for (const w of S.fields) {
    if (w.kind === 'rain') for (const d of w.drops) if (w.t < d.t + 26) { x.strokeStyle = 'rgba(217,47,58,.8)'; x.lineWidth = 1.8; if (w.t < d.t) { x.beginPath(); x.ellipse(X(d.x), Y(d.z, 0), 15, 6, 0, 0, 7); x.stroke(); } }
    if (w.kind === 'blizzard') { x.fillStyle = 'rgba(214,244,255,.34)'; x.beginPath(); x.ellipse(X(w.x), Y(w.z, 0), w.r, 38, 0, 0, 7); x.fill(); }
  }
  const cars = S.co ? S.co.cars.map(c => ({ z: c.z + 9, car: c })).concat(extras(S)) : [], items = cars.concat(S.f.map(f => ({ z: f.z + (f.st === 'held' ? -.1 : f.st === 'move' || f.st === 'hurl' ? 5 : f.human ? 2 : 0), f }))).concat(S.shots.map(p => ({ z: p.z + .2, p })), S.fields.filter(w => w.kind === 'wall').map(w => ({ z: w.z, w })), ...S.fields.filter(w => w.kind === 'spikes').map(w => w.list.map(s => ({ z: w.z + .1, s, w }))));
  items.sort((a, b) => a.z - b.z);
  for (const it of items) {
    if (it.art) { if (on(it.x, 120)) it.art(X(it.x), Y(it.z0, 0)); continue; }
    if (it.car) { if (it.car.kind === 'tyre') { const j = Math.abs(S2(it.car.x * .03)) * 7, b = Y(it.car.z, 0); x.fillStyle = 'rgba(28,18,52,.42)'; x.beginPath(); x.ellipse(X(it.car.x), b, 26, 7, 0, 0, 7); x.fill(); root.STAGE_ART.tyre(x, X(it.car.x), b - 27 - j, it.car.x * .038, 1.08); } else if (it.car.kind === 'case') root.STAGE_ART.suitcase(x, X(it.car.x), Y(it.car.z, 0), -it.car.x * .034, ['#b5563a', '#3f7f9c', '#8a5fae'][Math.round(it.car.z) % 3]); else if (on(it.car.x, 220)) root.STAGE_ART.vehicle(x, it.car.kind, X(it.car.x), Y(it.car.z, -12), Math.sign(it.car.v), 2.05); continue; }
    if (it.f && it.f.hid) continue;
    if (it.f && it.f.pit) { pit(x, it.f, X(it.f.x), Y(it.f.z, 0), T); continue; }
    if (it.f && it.f.st === 'splash') { splash(x, it.f, X(it.f.x), Y(D, 0), T); continue; }
    if (it.f) {
      const f = it.f; if (!on(f.x, 110)) continue; if (f.inv > 0 && f.st === 'free' && T % 6 < 3) x.globalAlpha = .55; if (f.st === 'ko' && !f.c.boss) x.globalAlpha = S.co ? 1 : clamp(1.6 - f.t / 150, .28, 1); if (f.st === 'flee') x.globalAlpha = clamp(1.4 - Math.max(0, f.t - 60) / 60, 0, 1);
      const face = f.face;
      const jx = f.hs > 0 && f.flash > 0 ? (T % 2 ? 2 : -2) : 0;
      x.save(); x.translate(X(f.x) + jx, Y(f.z, f.y) + (f.st === 'off' ? f.t * f.t * .05 : 0));
      const hand = figure(x, f.cls, f.v.p, { face, size: f.c.size, air: f.y > 2 && f.st !== 'fall' && f.st !== 'held', wing: f.c.flies && wing(f, T), wok: f.wok, flash: f.flash > 1 && !f.c.boss, frozen: f.st === 'frozen', grey: f.st === 'ko' && !(S.co && f.team), tail: f.v.tail, mood: f.st === 'ko' || f.st === 'down' || f.st === 'flee' ? 'x' : f.st === 'dizzy' && f.stare ? '*' : ['hurt', 'fall', 'dizzy', 'frozen', 'held'].includes(f.st) ? 'o' : f.st === 'win' || f.st === 'clinch' || f.st === 'move' && !/^a[12]$|shoot/.test(f.mk) ? '!' : '', alt: f.alt, draw: f.cls === 'archer' && f.st === 'move' && /shoot|sp_tap|sp_up|sp_hold|air/.test(f.mk) && f.t < (f.mk === 'sp_hold' ? 22 : f.mk === 'sp_up' ? 20 : f.mk === 'air' ? 9 : 14) ? (f.mk === 'sp_hold' ? 2 : 1) : 0 });
      if (f.st === 'frozen') { const q = f.t > 60 && T % 4 < 2 ? 2 : 0; x.translate(q, 0); iceblock(x, f.c.size); }
      if (f.st === 'move') glow(x, f, hand, face);
      if (ST && ST.pool && inPool(f)) keep(f);
      if (f.cls === 'lamp') { f.v.lamp = [X(f.x) + hand.near[0] + face * 26, Y(f.z, f.y) + hand.near[1]]; }
      if (f.st === 'dizzy' && f.stare) for (let i = 0; i < 3; i++) { const q = (T * .03 + i * .34) % 1, u = hand.head[0] + (i - 1) * 17, v = hand.head[1] - 16 - q * 16, r = 7 * S2(q * Math.PI); x.fillStyle = i % 2 ? '#ffffff' : '#ffe98a'; x.beginPath(); for (let j = 0; j < 8; j++) { const m = j % 2 ? r * .28 : r, t = j * Math.PI / 4; x.lineTo(u + Math.cos(t) * m, v + S2(t) * m); } x.fill(); } // sparkles, not stars: he likes the light
      else if (f.st === 'dizzy' && f.c.flies) { x.strokeStyle = '#fff3d8'; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(S2(i * 2 + T * .04) * 5, -30 - i * 17, 34 - i * 3, 9, .3 - i * .2, 0, 7); x.stroke(); } for (let i = 0; i < 4; i++) { const a = T * .12 + i * 1.57; star(x, hand.head[0] + Math.cos(a) * 34, hand.head[1] - 34 + S2(a) * 10, 10, '#ffd23f', a, 5); } }
      else if (f.st === 'dizzy') for (let i = 0; i < (f.c.boss ? 5 : 3); i++) { const z = f.c.boss ? 2 : 1, a = T * .12 + i * (f.c.boss ? 1.26 : 2.1); star(x, hand.head[0] + Math.cos(a) * 20 * z, hand.head[1] - 20 * z + S2(a) * 6 * z, 6 * z, '#ffd23f', a, 5); }
      if (f.st === 'block') { x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3; x.beginPath(); x.ellipse(face * 26, -52, 9, 38, 0, face > 0 ? -1.3 : 1.84, face > 0 ? 1.3 : 4.44); x.stroke(); }
      x.restore(); x.globalAlpha = 1;
      if (f.human && f.st !== 'ko') { const y = Y(f.z, f.y) - 126 * f.c.size - S2(T * .1) * 2; poly(x, [[X(f.x) - 7, y], [X(f.x) + 7, y], [X(f.x), y + 9]], PLAYER[f.tint], 3.4); if (f.tag) label(x, f.tag, X(f.x), y - 9, 14, PLAYER[f.tint]); }
      else if (S.co && f.team) { if (!f.c.boss && f.hp > 0 && f.hp < f.max && f.st !== 'held') { const y = Y(f.z, f.y) - 121 * f.c.size, w = 34 * f.c.size; x.fillStyle = INK; x.fillRect(X(f.x) - w / 2 - 2, y - 2, w + 4, 8); x.fillStyle = '#ff8a5c'; x.fillRect(X(f.x) - w / 2, y, w * clamp(f.hp / f.max, 0, 1), 4); } }
      else if (!S.co && f.st !== 'ko' && f.st !== 'held') { const y = Y(f.z, f.y) - 121 * f.c.size, w = 34; x.fillStyle = INK; x.fillRect(X(f.x) - w / 2 - 2, y - 2, w + 4, 8); x.fillStyle = '#7b2436'; x.fillRect(X(f.x) - w / 2, y, w * f.cap / f.max, 4); x.fillStyle = PLAYER[f.tint]; x.fillRect(X(f.x) - w / 2, y, w * clamp(f.hp / f.max, 0, 1), 4); }
    } else if (it.p) shot(x, it.p, X(it.p.x), Y(it.p.z, it.p.y), T);
    else if (it.s) { const a = it.w.t - it.s.t; if (a > 0) { const h = a < 6 ? a / 6 : a > 34 ? clamp(1 - (a - 34) / 14, 0, 1) : 1; if (h > 0) { crystal(x, X(it.s.x) - 9, Y(it.z, -4), 7, 40 * h, -6, 1); crystal(x, X(it.s.x) + 9, Y(it.z, -4), 7, 46 * h, 7, 1); crystal(x, X(it.s.x), Y(it.z, -6), 10, 70 * h, 2, 1); } } }
    else { const w = it.w, h = Math.min(1, w.t / 7) * clamp(w.life / 16, 0, 1); for (const [a, z, q, l] of [[-8, -26, 70, -4], [6, -14, 84, 3], [-6, 0, 78, -3], [8, 14, 66, 4], [-3, 26, 52, 0]]) crystal(x, X(w.x) + a, Y(w.z + z, 0), 12, q * h * (w.hp < 2 ? .7 : 1), l, .94); }
  }
  if (S.co && ST) night(x, S, X, Y, cx, T); if (S.co && ST && ST.over) ST.over(x, S, EV);
  if (BG.front) put(x, BG.front, cx + M);
  if (S.co && S.co.phase !== 'wipe') for (const f of S.f) if (f.team === 0 && f.st === 'ko' && f.t > 30) help(x, f, X(f.x), Y(f.z, 0), T);
  for (const w of S.fields) {
    if (w.kind === 'rain') for (const d of w.drops) { const a = d.t - w.t; if (a < 9 && a > -22) { const y = Math.max(0, a) * 34; arrow(x, X(d.x) - Math.max(0, a) * 5, Y(d.z, y + 12), 1.36, a < 0 ? clamp(1 + (a + 8) / 14, 0, 1) : 1); } }
    if (w.kind === 'blizzard') { const al = clamp(w.life / 20, 0, 1) * clamp(w.t / 10, 0, 1); x.lineCap = 'round'; for (let i = 0; i < 46; i++) { const a = T * .11 + i * 2.4, q = (i * 37 % 100) / 100, h = (i * 53 + T * 1.5) % 110, r = w.r * (.35 + q * .65) * (.6 + h / 200), px = X(w.x) + Math.cos(a) * r, py = Y(w.z, h) + S2(a) * r * .32; x.strokeStyle = i % 3 ? 'rgba(240,252,255,' + al * .9 + ')' : 'rgba(127,212,245,' + al + ')'; x.lineWidth = i % 4 ? 2.2 : 4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + S2(a) * 11, py - Math.cos(a) * 3.4); x.stroke(); } }
  }
  for (const p of fx) {
    const k = p.t / p.life, px = X(p.x), py = Y(p.z, p.y);
    if (p.k === 'star') star(x, px, py, p.r * (k < .3 ? .6 + k * 1.5 : 1.1 - k * .7), p.c, p.a, 7);
    else if (p.k === 'ring') { x.strokeStyle = p.c; x.globalAlpha = 1 - k; x.lineWidth = 4 * (1 - k) + 1; x.beginPath(); x.arc(px, py, p.r * (.4 + k), 0, 7); x.stroke(); x.globalAlpha = 1; }
    else if (p.k === 'wave') { x.strokeStyle = '#fff0cf'; x.globalAlpha = 1 - k; x.lineWidth = 7 * (1 - k) + 1; x.beginPath(); x.ellipse(px, py, p.r * k * 1.1, p.r * k * .36, 0, 0, 7); x.stroke(); x.globalAlpha = 1; }
    else if (p.k === 'dust') { x.globalAlpha = .75 * (1 - k); x.fillStyle = p.c; x.beginPath(); x.arc(px, py, p.r * (.6 + k * .8), 0, 7); x.fill(); x.globalAlpha = 1; }
    else if (p.k === 'line') { x.strokeStyle = p.c; x.lineWidth = 3 * (1 - k); x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(px - p.vx * 3, py + p.vy * 3); x.stroke(); }
    else if (p.k === 'shard') { x.save(); x.translate(px, Math.min(py, Y(p.z, 0))); x.rotate(p.a + p.t * .2); ice(x, [[-p.r, 0], [0, -p.r * .6], [p.r, 0], [0, p.r * .6]], '#d3f5ff', 1.2); x.restore(); }
    else if (p.k === 'orb') { if (p.t < 0) continue; const q = k * k * (3 - 2 * k), ox = px + (X(p.to.x) - px) * q, oy = py + (Y(p.to.z, p.to.y + 58) - py) * q - S2(k * 3.14) * p.a; for (const [m, c] of [[1.9, 'rgba(98,196,255,.35)'], [1, '#62c4ff'], [.5, '#ffffff']]) { x.fillStyle = c; x.beginPath(); x.arc(ox, oy, p.r * m, 0, 7); x.fill(); } }
    else if (p.k === 'coin') { const w = Math.abs(Math.cos(p.a + p.t * .3)), y = Math.min(py, Y(p.z, 2)); x.globalAlpha = k > .7 ? (1 - k) / .3 : 1; x.fillStyle = '#8a5a1c'; x.beginPath(); x.ellipse(px, y, p.r * w + 1.4, p.r + 1.2, 0, 0, 7); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); x.ellipse(px, y, p.r * w, p.r, 0, 0, 7); x.fill(); x.fillStyle = '#fff6c8'; x.beginPath(); x.ellipse(px - p.r * w * .3, y - p.r * .3, p.r * w * .3, p.r * .4, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
    else if (p.k === 'pan') { x.save(); x.translate(px, py); x.rotate(p.t * .22); for (const [a, b, c] of [[31, 31, '#1c1b26'], [28, 28, '#4a4c5e'], [21, 21, '#6b6f86']]) { x.fillStyle = c; x.beginPath(); x.ellipse(0, 0, a, b * (.35 + .65 * Math.abs(Math.cos(p.t * .15))), 0, 0, 7); x.fill(); } x.fillStyle = '#8a5a30'; x.fillRect(28, -4, 18, 8); x.restore(); }
    else if (p.k === 'bun') { const y = Math.min(py, Y(p.z, 3)); x.globalAlpha = k > .7 ? (1 - k) / .3 : 1; for (const [r, c] of [[p.r + 1.4, '#8a5a30'], [p.r, '#fff8ea']]) { x.fillStyle = c; x.beginPath(); x.arc(px, y, r, 0, 7); x.fill(); } x.globalAlpha = 1; }
    else if (p.k === 'text') { x.globalAlpha = k > .7 ? (1 - k) / .3 : 1; label(x, p.s, clamp(px, 80, vw - 80), Math.max(top + 62 / z, py - k * 12), big ? 15 : 13, p.c); x.globalAlpha = 1; }
    else if (p.k === 'ko') { const s = k < .12 ? k / .12 * 1.25 : k < .2 ? 1.25 - (k - .12) * 3 : 1; x.globalAlpha = k > .75 ? (1 - k) * 4 : 1; label(x, 'KO', clamp(px, 50, vw - 50), Math.max(top + 100 / z, py), 40 * s, '#ff5247'); x.globalAlpha = 1; }
  }
  x.restore(); x.restore();
  if (!big) for (const f of S.f) if (!f.human && f.st !== 'ko' && (f.x < cx - 12 || f.x > cx + vw + 12)) { // who is off-screen
    const l = f.x < cx, ex = l ? 16 : vw - 16, y = clamp(Y(f.z, 50), 70, 240); x.save(); x.translate(ex, y); x.scale(l ? -1 : 1, 1); poly(x, [[-6, -9], [9, 0], [-6, 9]], PLAYER[f.tint], 3.6); x.restore();
  }
}
function behind(x, S, cx, T) { // co-op: things on the ground or at the back of the stage that change
  const C = S.co, X = v => v - cx, y0 = FY + view.oy;
  if (ST.lamps) for (const a of ST.lamps) { const i = { red: 0, amber: 1, green: 2 }[C.lamp], c = ['#ff5a4a', '#ffc24a', '#5fe08a'][i], px = X(a) + 1, py = y0 - 77 + i * 9; if (C.lamp === 'amber' && T % 16 < 6) continue; x.fillStyle = c; x.beginPath(); x.arc(px, py, 3.4, 0, 7); x.fill(); x.globalAlpha = .35; x.beginPath(); x.arc(px, py, 9, 0, 7); x.fill(); x.globalAlpha = 1; }
  const wind = C.wind || 0; if (ST.live) ST.live(x, S, EV);
  if (ST.tops) show(x, C, X, cx, y0, T); if (ST.flags) flags(x, C, cx, y0, T, wind); if (ST.lean) straps(x, C, cx, y0, T);
  { const b = C.boss, K = b && b.fly; if (K && b.st === 'fly' && (K.mode === 'warn' || K.mode === 'swoop')) lane(x, X(S.lo), X(S.hi), y0 + K.z, K.dir, T, K.mode === 'warn' ? 1 : .5); }
  if (C.phase === 'clear' && C.d.boss === 'kite') airship(x, 0, C.t, T);
  if (C.lamp === 'amber' && (C.d.cases || C.d.tyres)) lane(x, X(S.lo), X(S.hi), y0 + C.lane, C.dir, T, 1);
  else if (C.lamp === 'amber') { const y = y0 + C.lane, k = .3 + .3 * Math.abs(S2(T * .16)), d = C.dir; x.fillStyle = `rgba(255,90,74,${k})`; x.fillRect(X(C.d.traffic.from) - 60, y - 20, C.d.traffic.to - C.d.traffic.from + 120, 40); x.fillStyle = `rgba(255,236,190,${k + .25})`; for (let i = 0; i < 12; i++) { const a = X(C.d.traffic.from) + ((i * 96 + T * 5 * d) % 1152 + 1152) % 1152 - 60; x.beginPath(); x.moveTo(a, y - 11); x.lineTo(a + 20 * d, y); x.lineTo(a, y + 11); x.lineTo(a + 9 * d, y); x.fill(); } } // which lane, and from which side
  if (C.van) root.STAGE_ART.vehicle(x, 'minibus', X(C.van.x), y0 + 6, C.phase === 'clear' ? 1 : -1, 2.05);
}
/* ---------- chapter 3: trolleys, trunks, lunch, lost luggage, and falling between the lorries ---------- */
function extras(S) {
  const A = root.STAGE_ART, C = S.co, l = [], b = C.boss, K = b && b.trick, add2 = (x, z, up, art) => l.push({ x, z: z + up, z0: z, art }); let c = null; const T = S.t;
  for (const q of S.props) if (q.cart) add2(q.x, q.z, 1, (u, v) => { ctx.fillStyle = 'rgba(28,18,52,.42)'; ctx.beginPath(); ctx.ellipse(u, v, 40, 8, 0, 0, 7); ctx.fill(); A.cart(ctx, u, v, q, T); });
  if (K && K.trunks) for (const q of K.trunks) if (!q.gone) add2(q.x, q.z, 1, (u, v) => A.trunk(ctx, u, v, q, T));
  for (const m of C.food) add2(m.x, m.z, -1, (u, v) => A.meal(ctx, u, v, m, T)); for (const q of C.drops) add2(q.x, q.z, q.done ? 1 : 40, (u, v) => A.drop(ctx, u, v, q, T)); return l;
}
let ctx = null; // the picture being drawn, for the things above
function pit(x, f, X, Y, T) { // down between the lorries. A Magpie pops a little parachute and sails off; a player climbs back up
  const t = f.t, off = f.st === 'off'; if (off) { const y = Y + 40 + t * 1.5 - S2(Math.min(1, t / 20) * 1.57) * 74, u = X - t * t * .13; x.globalAlpha = clamp((52 - t) / 12, 0, 1); if (t > 7) { const w = 34 * Math.min(1, (t - 7) / 9); x.strokeStyle = '#f4f1e8'; x.lineWidth = 1.4; for (const q of [-1, -.35, .35, 1]) { x.beginPath(); x.moveTo(u, y - 84); x.lineTo(u + q * w, y - 134); x.stroke(); } for (const [q, c] of [[1.08, INK], [1, '#ff8a5c']]) { x.fillStyle = c; x.beginPath(); x.ellipse(u, y - 132, w * q, 27 * q, 0, Math.PI, 0); x.fill(); } x.fillStyle = '#fff3d8'; x.beginPath(); x.ellipse(u, y - 132, w * .4, 27, 0, Math.PI, 0); x.fill(); } x.save(); x.translate(u, y); figure(x, f.cls, f.v.p, { face: f.face, size: f.c.size, air: true, mood: 'o' }); x.restore(); x.globalAlpha = 1; return; }
  if (t < 26) { x.save(); x.translate(X, Y + t * t * .34); figure(x, f.cls, f.v.p, { face: f.face, size: f.c.size, air: true, mood: 'o', alt: f.alt }); x.restore(); } else if (t > 56) { const e = X + f.pit * 24, y = Y + 34 - (t - 56) * .9; x.save(); x.beginPath(); x.rect(X - 90, Y - 220, 180, 226); x.clip(); x.translate(e, y + 40); figure(x, f.cls, f.v.p, { face: f.pit, size: f.c.size, air: true, alt: f.alt }); x.restore(); }
}
/* ---------- chapter 2: what moves in the scenery ---------- */
function lane(x, a, b, y, d, T, k) { const q = (.24 + .14 * S2(T * .1)) * k; x.fillStyle = `rgba(255,90,74,${q})`; x.fillRect(a, y - 19, b - a, 38); x.fillStyle = `rgba(255,236,190,${q + .25 * k})`; const w = b - a + 90; for (let i = 0; i < 11; i++) { const u = a + ((i * w / 11 + T * 5 * d) % w + w) % w - 45; if (u < a || u > b - 20) continue; x.beginPath(); x.moveTo(u, y - 11); x.lineTo(u + 20 * d, y); x.lineTo(u, y + 11); x.lineTo(u + 9 * d, y); x.fill(); } } // which lane, and from which side
function outside(x, S, cx, T) { // seen from the tram: the city leans as the line gets steeper, and the hillside goes by
  const C = S && S.co, L = ST.lean, H = view.tall, dy = BG.dy, px = 540 - cx - M, py = 300 + dy; x.fillStyle = '#141d44'; x.fillRect(0, 0, cam.w, H); x.save(); x.translate(px, py); x.rotate((C ? C.tilt : .5) * .3); const sail = Math.min(L.w - 1500, T * .16); x.drawImage(BG.sky.c, -750 - sail, -300 - L.up, L.w, L.h);
  if (!calm) for (let i = 0; i < 7; i++) { const w = 1700, a = ((i * 243 - T * (C && C.phase === 'clear' ? 3 : 8)) % w + w) % w - 850; if (i % 3 === 1) { x.fillStyle = '#0d1a2c'; x.fillRect(a, -220, 9, 420); x.fillRect(a - 26, -150, 60, 5); } x.fillStyle = i % 2 ? '#12302e' : '#1b443a'; for (const [u, v, r] of [[0, 60, 58], [58, 72, 46], [-52, 76, 44]]) { x.beginPath(); x.ellipse(a + u, v, r, r * .7, 0, 0, 7); x.fill(); } }
  x.restore(); if (C && C.pass) { BG.car = BG.car || layer(1130, 420, Math.min(1.5, view.s), q => root.STAGE_ART.carriage(q, 60, 340, 1010, 262, [4, 7, 11])); x.drawImage(BG.car.c, 5 + C.pass.x - cx - 60, 428 + dy - 340, 1130, 420); } // the other tram alongside
}
function straps(x, C, cx, y0, T) { const top = y0 - 446 + 126; for (let i = 0; i < 13; i++) { const a = 60 + i * 76 - cx; if (a < -30 || a > cam.w + 30) continue; x.save(); x.translate(a, top); x.rotate((C.tilt * .3) + S2(T * .05 + i) * (calm ? 0 : .05)); x.strokeStyle = '#e8c98a'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 58); x.stroke(); x.strokeStyle = '#f4f1e8'; x.lineWidth = 3.4; x.beginPath(); x.arc(0, 66, 8, 0, 7); x.stroke(); x.restore(); } x.fillStyle = '#d5dae6'; x.fillRect(-10, top - 3, cam.w + 20, 4); }
function show(x, C, X, cx, y0, T) { // the light show: slow beams from the towers down to the walk
  const al = 1 - C.dark; if (al <= .02) return; x.save(); x.globalCompositeOperation = 'lighter';
  const top = i => [ST.tops[i][0] - (cx + M) * ST.par, ST.tops[i][1] + BG.dy];
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const [a, b] = top(i), t = -1.57 + S2(T * .006 + i * 1.7 + s) * .7, c = ['120,220,255', '255,150,220', '255,240,190', '190,150,255'][i], g = x.createLinearGradient(a, b, a + Math.cos(t) * 330, b + S2(t) * 330); g.addColorStop(0, `rgba(${c},${.34 * al})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.beginPath(); x.moveTo(a - 2, b); x.lineTo(a + Math.cos(t - .045) * 330, b + S2(t - .045) * 330); x.lineTo(a + Math.cos(t + .045) * 330, b + S2(t + .045) * 330); x.lineTo(a + 2, b); x.fill(); }
  for (const b of C.beams) { const [u, v] = top(b.i ? 3 : 1), px = X(b.x), py = y0 + b.z, c = b.i ? '255,170,225' : '150,230,255', g = x.createLinearGradient(u, v, px, py); g.addColorStop(0, `rgba(${c},${.5 * al})`); g.addColorStop(1, `rgba(${c},${.2 * al})`); x.fillStyle = g; x.beginPath(); x.moveTo(u - 3, v); x.lineTo(px - 78, py); x.lineTo(px + 78, py); x.lineTo(u + 3, v); x.fill(); x.fillStyle = `rgba(${c},${.34 * al})`; x.beginPath(); x.ellipse(px, py, 78, 27, 0, 0, 7); x.fill(); x.fillStyle = `rgba(255,255,255,${.22 * al})`; x.beginPath(); x.ellipse(px, py, 52, 17, 0, 0, 7); x.fill(); }
  x.restore();
}
function flags(x, C, cx, y0, T, wind) { ST.flags.forEach((q, i) => { const a = q - M - cx, top = y0 - 168; x.fillStyle = '#2f2c44'; x.fillRect(a - 2, top, 4, 112); x.fillStyle = '#e0b23c'; x.beginPath(); x.arc(a, top - 3, 4, 0, 7); x.fill(); const s = Math.abs(wind), d = wind < 0 ? -1 : 1, drop = 1.35 * (1 - Math.min(1, s * 1.15 + .12)), n = 8, up = [], dn = []; for (let j = 0; j <= n; j++) { const k = j / n * 54, w = S2(T * (.12 + s * .16) - j * .8 + i) * (2 + s * 4) * j / n, u = Math.cos(drop) * k * d, v = S2(drop) * k + w; up.push([a + u, top + 2 + v]); dn.push([a + u - S2(drop) * 8 * d, top + 32 + v * .96]); } poly(x, up.concat(dn.reverse()), ['#ff8a4a', '#3fb0a8', '#ffd23f', '#e0567a'][i % 4], 1.6); }); }
function airship(x, a, t, T) { const u = cam.w * .52 + t * .7, v = 118 + BG.dy + 60 - t * .16 + S2(T * .03) * 4; x.save(); x.translate(u, v); const E = (a, b, r, q, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, q, 0, 0, 7); x.fill(); }; poly(x, [[-96, -8], [-128, -30], [-122, 0], [-128, 26]], '#8a4c9c', 2); E(0, 0, 104, 35, '#2a1f44'); E(0, 0, 102, 33, '#a85fb8'); E(0, -7, 96, 23, '#c98ad4'); E(-6, -13, 74, 11, '#e8b8ec'); for (const q of [-52, 0, 52]) { x.strokeStyle = 'rgba(70,30,90,.5)'; x.lineWidth = 2; x.beginPath(); x.ellipse(0, 0, Math.abs(q) + 1, 33, 0, q < 0 ? 1.57 : -1.57, q < 0 ? 4.71 : 1.57); x.stroke(); } poly(x, [[-30, 36], [34, 36], [28, 54], [-24, 54]], '#5a3a2c', 2); x.fillStyle = '#ffdf9a'; for (const q of [-18, -2, 14]) x.fillRect(q, 40, 9, 7); if (t > 74) { x.fillStyle = '#ffd23f'; x.fillRect(-4, 24, 12, 9); x.fillRect(0, 32, 4, 5); star(x, 2, 26, 8 + T % 12 * .3, '#fff3a8', T * .05, 4); } x.restore(); }
function wing(f, T) { const K = f.fly || {}, m = f.st === 'fly' ? K.mode : f.mk === 'flap' ? 'flap' : f.st; if (m === 'flap') return f.t < 50 ? { spread: 1, lift: Math.min(1, f.t / 34) * .95, wave: 0 } : { spread: 1, lift: Math.max(-.5, .95 - (f.t - 50) * .24), wave: 1 }; if (m === 'swoop') return { spread: .92, lift: -.1 + S2(T * .3) * .04, wave: S2(T * .4) }; if (f.st === 'fly') return { spread: 1, lift: .22 + S2(T * .2) * .42, wave: S2(T * .16) }; if (f.st === 'dizzy' || f.st === 'ko') return { spread: .35, lift: -.5, wave: 0 }; return { spread: .5, lift: S2(T * .05) * .06, wave: S2(T * .05) }; }
function mirror(x, S, X, Y) { // the black pool in front of the station shows the fight upside down
  const q = ST.pool; if (!q || Math.abs(X(q.x) - cam.w / 2) > cam.w / 2 + q.rx) return; x.save(); x.beginPath(); x.ellipse(X(q.x), Y(q.z, 0), q.rx, q.rz, 0, 0, 7); x.clip(); x.globalAlpha = .34; for (const f of S.f) if (f.v && f.v.im && inPool(f)) { const B = f.v.imB; x.save(); x.translate(X(f.x), Y(f.z, -f.y) + 3); x.scale(f.face * f.c.size, -f.c.size); x.drawImage(f.v.im, -B.l, -B.t, B.l + B.r, B.t + B.b); x.restore(); } x.restore();
}
const inPool = f => Math.abs(f.x - ST.pool.x) < ST.pool.rx + 30 && f.z < ST.pool.z + ST.pool.rz;
function keep(f) { const { c, b } = root.FIGURE.last(), im = f.v.im = f.v.im || document.createElement('canvas'), w = c.width >> 1, h = c.height >> 1; if (im.width !== w || im.height !== h) { im.width = w; im.height = h; } else im.getContext('2d').clearRect(0, 0, w, h); im.getContext('2d').drawImage(c, 0, 0, w, h); f.v.imB = b; } // a small copy of a fighter's sprite, for the reflection in the next frame
let shade = null;
function night(x, S, X, Y, cx, T) { // the stolen spotlight, the blackout, and the wind
  const C = S.co, L = C.lampman, on = L && L.hp > 0 && L.v && L.v.lamp, dark = C.dark || 0; let cone = null;
  if (on) { const [a, b] = L.v.lamp, d = L.face, g = L.mk === 'sp_tap' && L.st === 'move' ? L.t : -1, k = g < 0 ? .2 : g < 54 ? .2 + g / 54 * .25 : Math.max(.2, .85 - (g - 54) * .02), y = Y(L.z, 0); cone = [a, b, d, y, 280]; x.save(); x.globalCompositeOperation = 'lighter'; const q = x.createLinearGradient(a, 0, a + d * 290, 0); q.addColorStop(0, `rgba(255,244,196,${k})`); q.addColorStop(1, 'rgba(255,244,196,0)'); x.fillStyle = q; x.beginPath(); x.moveTo(a, b - 12); x.lineTo(a + d * 290, b - 84); x.lineTo(a + d * 290, y + 52); x.lineTo(a, b + 12); x.fill(); x.restore(); }
  if (dark > .01) { // everything goes dark but the spotlight, the players and the white masks
    const s = .3, w = Math.ceil(cam.w * s), h = Math.ceil(view.tall * s); shade = shade || document.createElement('canvas'); if (shade.width !== w || shade.height !== h) { shade.width = w; shade.height = h; } const c = shade.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.fillStyle = `rgba(5,7,24,${.86 * dark})`; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; c.setTransform(s, 0, 0, s, 0, 0);
    const hole = (a, b, r, k) => { const g = c.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(.5, `rgba(0,0,0,${k * .7})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(a - r, b - r, r * 2, r * 2); };
    for (const f of S.f) if (f.st !== 'flee') { const y = Y(f.z, f.y) - 52 * f.c.size; if (f.team === 0) hole(X(f.x), y, 112, .95); else hole(X(f.x), y - 32 * f.c.size, 34, .75); }
    if (cone) { const [a, b, d, y] = cone; hole(a, b, 120, .95); for (const [m, k] of [[1.15, .4], [1, .5], [.7, .5]]) { const g = c.createLinearGradient(a, 0, a + d * 300, 0); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(.55, `rgba(0,0,0,${k * .8})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(a, b - 10); c.lineTo(a + d * 290, b - 84 * m); c.lineTo(a + d * 290, y + 52 * m); c.lineTo(a, b + 10); c.fill(); } }
    x.drawImage(shade, 0, 0, cam.w, view.tall);
  }
  if (ST.flags && Math.abs(C.wind) > .1 && !calm) { const s = Math.abs(C.wind), d = Math.sign(C.wind); x.lineCap = 'round'; for (let i = 0; i < 16; i++) { const w = cam.w + 300, a = ((i * 137 + T * d * (9 + i % 4 * 2)) % w + w) % w - 150, b = 150 + (i * 71 % 400) + BG.dy; x.strokeStyle = `rgba(255,255,255,${.34 * s})`; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a - d * 50, b - 7, a - d * 110, b + 3); x.stroke(); if (i % 3 === 0) { x.save(); x.translate(a, b + 20 + S2(T * .1 + i) * 12); x.rotate(T * .15 + i); x.fillStyle = i % 2 ? '#d9c15a' : '#8fae5a'; x.beginPath(); x.ellipse(0, 0, 7, 3, 0, 0, 7); x.fill(); x.restore(); } } }
}
function help(x, f, X, Y, T) { // a knocked-out player: a ring that fills while a team-mate stands beside them
  const k = clamp((f.help || 0) / 180, 0, 1), y = Y - 150; x.lineWidth = 6; x.strokeStyle = 'rgba(28,18,52,.75)'; x.beginPath(); x.arc(X, y, 17, 0, 7); x.stroke(); x.strokeStyle = PLAYER[f.tint]; x.lineWidth = 5; x.beginPath(); x.arc(X, y, 17, -1.57, -1.57 + 6.283 * k); x.stroke(); x.fillStyle = 'rgba(28,18,52,.6)'; x.beginPath(); x.arc(X, y, 14, 0, 7); x.fill(); poly(x, [[X - 7, y - 1], [X, y - 9], [X + 7, y - 1], [X + 2.6, y - 1], [X + 2.6, y + 8], [X - 2.6, y + 8], [X - 2.6, y - 1]], '#fff6e4', 2.4); label(x, 'Help ' + (f.tag || f.name), X, y - 30 - Math.abs(S2(T * .1)) * 3, 13, PLAYER[f.tint]);
}
function splash(x, f, X, Y, T) { // in the harbour
  const t = f.t; if (t < 26) for (const [a, h, w] of [[-34, 26, 7], [-20, 44, 8], [-6, 30, 6], [10, 50, 8], [24, 34, 7], [38, 20, 6]]) { const k = S2(Math.min(1, t / 26) * 3.1); x.fillStyle = '#cfeae6'; x.beginPath(); x.moveTo(X + a - w, Y + 24); x.quadraticCurveTo(X + a * 1.3, Y + 10 - h * 1.3 * k, X + a * 1.5, Y + 12 - h * k); x.quadraticCurveTo(X + a * 1.2 + w, Y + 14 - h * .4 * k, X + a + w, Y + 24); x.fill(); }
  if (t > 8) { x.save(); x.beginPath(); x.rect(X - 90, Y - 200, 180, 222); x.clip(); x.translate(X, Y + 74 + S2(T * .2) * 3 + Math.max(0, t - 40) * .7); figure(x, f.cls, f.v.p, { face: f.face, size: f.c.size, mood: 'o', alt: f.alt }); x.restore(); }
  for (const [a, r] of [[-16, 15], [8, 19], [26, 11]]) { x.fillStyle = 'rgba(242,251,248,.9)'; x.beginPath(); x.ellipse(X + a, Y + 22, r, 5, 0, 0, 7); x.fill(); }
}
function arrow(x, X, Y, a, al, big) { x.save(); x.globalAlpha = al; x.translate(X, Y); x.rotate(a); x.lineCap = 'round'; x.strokeStyle = '#4a3044'; x.lineWidth = big ? 6 : 3.8; x.beginPath(); x.moveTo(-17, 0); x.lineTo(13, 0); x.stroke(); x.strokeStyle = big ? '#ffd23f' : '#ffe9c2'; x.lineWidth = big ? 4 : 2.4; x.beginPath(); x.moveTo(-17, 0); x.lineTo(13, 0); x.stroke(); poly(x, [[11, -4.5], [21, 0], [11, 4.5]], '#f5f7fa', 1.4); poly(x, [[-20, -5], [-10, 0], [-20, 5], [-15, 0]], '#d92f3a', 1.2); x.restore(); }
function shot(x, p, X, Y, T) {
  const d = Math.sign(p.vx) || 1;
  if (p.kind === 'cracker') { x.save(); x.translate(X, Y); x.rotate(T * .35 * d); x.fillStyle = '#7a1f24'; x.fillRect(-9, -5, 18, 10); x.fillStyle = '#d8323a'; x.fillRect(-9, -5, 18, 7); x.fillStyle = '#ffd23f'; x.fillRect(-9, -5, 3, 10); x.fillRect(6, -5, 3, 10); x.strokeStyle = '#e9d9a8'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(9, 0); x.quadraticCurveTo(14, -6, 17, -3); x.stroke(); star(x, 18, -3, 5 + T % 3, '#ffd23f', T, 5); x.restore(); return; }
  if (p.kind === 'arrow' || p.kind === 'power') { if (p.kind === 'power') { x.strokeStyle = 'rgba(255,226,120,.6)'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(X - d * 78, Y); x.lineTo(X, Y); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 5; x.beginPath(); x.moveTo(X - d * 58, Y); x.lineTo(X, Y); x.stroke(); } arrow(x, X, Y, Math.atan2(-p.vy + p.vz * .6, p.vx), 1, p.kind === 'power'); }
  else if (p.kind === 'wave') { const k = 1 - p.t / 46; for (const [r, c, o] of [[26, 'rgba(255,138,43,.35)', -3], [21, '#ff8a2b', 0], [16, '#ffd23f', 2], [9, '#fff6d8', 5]]) { x.fillStyle = c; x.beginPath(); x.ellipse(X + d * o, Y, r * .62 * (.7 + k * .3), r * (.7 + k * .3), 0, 0, 7); x.fill(); } x.strokeStyle = '#ffd23f'; x.lineWidth = 3; for (const y of [-12, 0, 12]) { x.beginPath(); x.moveTo(X - d * 18, Y + y); x.lineTo(X - d * (34 + (T * 7 + y) % 12), Y + y); x.stroke(); } }
  else { for (let i = 1; i < 5; i++) { x.fillStyle = 'rgba(191,240,255,' + (.5 - i * .1) + ')'; x.beginPath(); x.arc(X - d * i * 9, Y + S2(T * .3 + i) * 5, 9 - i * 1.4, 0, 7); x.fill(); } x.save(); x.translate(X, Y); x.rotate(T * .12 * d); ice(x, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const a = i * Math.PI / 6, r = i % 2 ? 9 : 18; return [Math.cos(a) * r, S2(a) * r]; }), '#7fd4f5', 1.8); x.fillStyle = '#e8fbff'; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); x.restore(); }
}
function glow(x, f, h, face) { // swooshes and charged hands
  const m = f.mk, t = f.t, c = root.FIGURE.base(f.cls), kick = c === 'striker' && /a3|a4|run|air|sp_tap/.test(m) || c === 'archer', H = kick ? h.foot : m === 'a1' && c !== 'wizard' ? h.far : c === 'wizard' ? h.tip : h.near;
  const streak = (col, w, len) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(H[0] - face * len, H[1]); x.quadraticCurveTo(H[0] - face * len * .4, H[1] - 6, H[0], H[1]); x.stroke(); };
  const hits = f.mv.hits && f.mv.hits.some(q => t >= q.a - 1 && t <= Math.min(q.b, q.a + 14) + 2), big = m[0] === 's' || m === 'a4' || m === 'run' || c === 'boxer' && m === 'a3';
  if (hits && !kick && !/air|sp_up|sp_down/.test(m)) streak('rgba(255,246,216,.85)', 9, big ? 54 : 30);
  if (hits && kick && /air|sp_tap|run/.test(m)) streak('rgba(255,246,216,.85)', 11, 60);
  else if (hits && kick) { x.strokeStyle = 'rgba(255,246,216,.85)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.arc(face * 8, -44, 46, face > 0 ? -.5 : Math.PI + .5, face > 0 ? .75 : Math.PI - .75, face < 0); x.stroke(); }
  if (c === 'striker' && m === 'sp_down' && t < 52) for (let i = 0; i < 3; i++) { x.strokeStyle = 'rgba(255,246,216,.8)'; x.lineWidth = 4; const y = -46 - (t * 13 + i * 19) % 44; x.beginPath(); x.moveTo(face * 26, y); x.lineTo(face * (54 + (t * 5 + i * 9) % 16), y); x.stroke(); }
  const rise = c === 'striker' && f.vy > -2 && t > 4 ? h.foot : c === 'boxer' && t > 12 && t < 30 ? h.near : null; if (m === 'sp_up' && rise) { x.strokeStyle = '#ff8a2b'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(face * 26, -8); x.quadraticCurveTo(face * 60, -50, rise[0], rise[1]); x.stroke(); x.strokeStyle = '#ffe08a'; x.lineWidth = 5; x.stroke(); }
  if (c === 'striker' && m === 'sp_hold' && t < 17) { x.fillStyle = 'rgba(255,170,60,' + t / 22 + ')'; x.beginPath(); x.arc(h.near[0], h.near[1], 5 + t * .8, 0, 7); x.fill(); }
  if (c === 'wizard' && t < 24) { const k = m[0] === 's' ? 7 + t * .5 : 8; x.fillStyle = 'rgba(191,240,255,.7)'; x.beginPath(); x.arc(h.tip[0], h.tip[1], k, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(h.tip[0], h.tip[1], k * .5, 0, 7); x.fill(); }
}
function hud(x, S, pad, right) { // health and mana along the top
  const team = S.co ? S.f.filter(f => f.team === 0) : S.f, n = team.length, order = big ? team : [...S.f].sort((a, b) => b.human - a.human || a.id - b.id), room = view.w - pad - right, gap = 7, w = Math.min(168, (room - gap * (n - 1)) / n), shift = big ? (view.w - n * w - (n - 1) * gap) / 2 - pad : 0;
  order.forEach((f, i) => {
    const X = pad + shift + i * (w + gap), Y = 7, col = PLAYER[f.tint], dead = f.st === 'ko'; x.globalAlpha = dead ? .55 : 1;
    x.fillStyle = 'rgba(34,26,51,.86)'; x.beginPath(); x.roundRect(X, Y, w, 37, 7); x.fill(); x.fillStyle = f.human ? PLAYER[f.tint] : mix(col, '#221a33', .25); x.beginPath(); x.roundRect(X + 2.5, Y + 2.5, 32, 32, 5); x.fill();
    x.save(); x.beginPath(); x.roundRect(X + 2.5, Y + 2.5, 32, 32, 5); x.clip(); x.translate(X + 18, Y + 22); x.scale(.74, .74); portraitFace(x, f.cls, { mood: dead ? 'x' : '', grey: dead, alt: f.alt }); x.restore();
    const bx = X + 39, bw = w - 44; x.font = '700 10.5px "Barlow Semi Condensed", "Arial Narrow", sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff6e4'; x.fillText(big ? f.name : f.human ? 'You' : f.name, bx, Y + 12); if (f.note) { x.textAlign = 'right'; x.fillStyle = PLAYER[f.tint]; x.fillText(f.note, bx + bw, Y + 12); }
    x.fillStyle = '#4c3a5e'; x.fillRect(bx, Y + 16, bw, 9); x.fillStyle = '#8f2a3a'; x.fillRect(bx, Y + 16, bw * clamp(f.cap / f.max, 0, 1), 9); x.fillStyle = f.hp / f.max < .28 ? '#ff5247' : '#7ddc6a'; x.fillRect(bx, Y + 16, bw * clamp(f.hp / f.max, 0, 1), 9);
    x.fillStyle = '#4c3a5e'; x.fillRect(bx, Y + 28, bw, 5); x.fillStyle = '#5cc8ff'; x.fillRect(bx, Y + 28, bw * f.mp / 500, 5); x.globalAlpha = 1;
  });
}
function portrait(x, cls, X, Y, size, T, pose, o) { x.fillStyle = 'rgba(28,18,52,.35)'; x.beginPath(); x.ellipse(X, Y + 1, 27 * size, 6.5 * size, 0, 0, 7); x.fill(); x.save(); x.translate(X, Y); const p = (pose || IDLE[cls]).slice(), b = S2(T * .07 + cls.length); p[1] += b * 2; p[3] += b * 4; p[5] -= b * 4; p[7] -= 2 + b * 2; p[8] -= 6 + b * 5; p[9] += 2 + b * 2; figure(x, cls, p, { face: 1, size: size * RULES.CLASSES[cls].size, tail: b * 6, alt: o && o.alt }); x.restore(); }
function bossBar(x, S) { // along the bottom, for everyone to see
  const b = S.co && S.co.boss; if (!b || b.st === 'ko' && b.t > 90) return; const w = Math.min(420, view.w - 120), X = (view.w - w) / 2, Y = view.h - 34; label(x, b.c.name, view.w / 2, Y - 11, 15, '#fff6e4'); x.fillStyle = 'rgba(28,18,52,.9)'; x.beginPath(); x.roundRect(X - 5, Y, w + 10, 19, 7); x.fill(); x.fillStyle = '#5a2436'; x.fillRect(X, Y + 5, w, 9); x.fillStyle = b.st === 'dizzy' ? '#ffd23f' : '#ff5247'; x.fillRect(X, Y + 5, w * clamp(b.hp / b.max, 0, 1), 9); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(X, Y + 5, w * clamp(b.hp / b.max, 0, 1), 3);
}
function goSign(x) { const X = view.w - 92, Y = view.h * .44; label(x, 'Go', X - 6, Y, 30, '#ffd23f'); poly(x, [[X + 26, Y - 9], [X + 46, Y - 9], [X + 46, Y - 20], [X + 72, Y], [X + 46, Y + 20], [X + 46, Y + 9], [X + 26, Y + 9]], '#ffd23f', 4); }
root.PICTURE = { arena, go: goSign, bossBar, resize, reset, tick, scene, hud, event, portrait, label, poly, PLAYER, INK, mix, cam, get view() { return view; }, set calm(v) { calm = v; } };
})(globalThis);
