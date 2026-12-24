// figure.js: the fighters' bodies. A body is a skeleton of joints, a pose is 12 numbers,
// and each body part is either drawn by code (the stand-in look) or painted (public/art/<fighter>/).
// Painted parts are optional and can arrive one at a time. See docs/art-handoff.md.
(function (root) {
'use strict';
const INK = '#221a33', RAD = Math.PI / 180, S2 = Math.sin;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const cache = {};
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function mix(a, b, k) { const key = a + b + k; if (cache[key]) return cache[key]; const p = hex(a), q = hex(b); return cache[key] = '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); }

/* ---------- sizes, in game units ----------
   ua/fa = upper arm and forearm, th/sh = thigh and shin, to = hip to neck, hd = head radius, hr = fist radius,
   arm/leg = half the limb's thickness, chest/hip = half the body's width. A fighter stands about 100 units tall. */
const LOOK = {
  boxer: { ua: 16, fa: 15, th: 15, sh: 14, to: 30, hd: 17, hr: 14, arm: 8.4, leg: 8.6, chest: 24, hip: 16, skin: '#8a5230', top: '#8a5230', low: '#5b3aa8', boot: '#f5efe2', hand: '#d92f3a', trim: '#ffc53d' },
  striker: { ua: 14, fa: 14, th: 18, sh: 18, to: 25, hd: 18.5, hr: 8.4, arm: 5, leg: 6.4, chest: 12.5, hip: 9.5, skin: '#e8b083', top: '#12806a', low: '#2a2636', boot: '#2a2636', hand: '#e8b083', trim: '#ffd23f' },
  archer: { ua: 14, fa: 14, th: 18, sh: 17, to: 24, hd: 18.5, hr: 6.8, arm: 4.6, leg: 5.8, chest: 11, hip: 9.5, skin: '#f3c7a0', top: '#f6f3ec', low: '#1f4f8f', boot: '#e5343f', hand: '#f3c7a0', trim: '#e5343f' },
  wizard: { ua: 14, fa: 14, th: 17, sh: 16, to: 25, hd: 18.5, hr: 6.8, arm: 5.6, leg: 5.6, chest: 12, hip: 10, skin: '#e9bd9a', top: '#27315f', low: '#3a3350', boot: '#5a3a2a', hand: '#e9bd9a', trim: '#c9a24a' }
};
// A second set of colours, used when two players pick the same fighter.
const ALT = {
  boxer: { low: '#1c8f86', hand: '#f0a01e' }, striker: { top: '#b8452f', low: '#3b2f63' }, archer: { top: '#ffd9e2', low: '#7a2f86', boot: '#2a9d8f', trim: '#7a2f86' }, wizard: { top: '#6b2740', low: '#2c3a34', trim: '#d8d2c4' }
};

/* ---------- poses ----------
   Pose = [shift, body lean, head tilt, near upper arm, near forearm, far upper arm, far forearm,
           near thigh, near shin, far thigh, far shin, whole-body turn]. 0 = straight down, 90 = forward. */
const IDLE = {
  boxer: [0, 9, 0, 26, 128, 66, 138, -26, -38, 30, 6, 0], striker: [0, 10, -4, 24, 122, 70, 112, -28, -52, 36, 6, 0],
  archer: [0, 4, -2, -24, 62, 48, 74, -18, -34, 26, 4, 0], wizard: [0, 3, 0, 26, 92, 20, 60, -14, -24, 18, 2, 0]
};
const GUARD = [-3, 6, 8, 62, 162, 74, 168, -28, -54, 36, 10, 0];
const HURT = [-6, -18, -14, 6, 50, 34, 74, -8, -26, 36, 18, 0], LIE = [0, 0, 0, -30, 20, 30, 60, 10, -6, 24, 4, -90], LIEF = [0, 0, 0, 120, 160, 150, 170, -4, -10, 8, 0, 90];
const JUMP = [0, 8, 0, 40, 110, 70, 130, -6, -70, 58, -20, 0], TUCK = [0, 50, 30, 60, 130, 70, 140, 80, -40, 95, -30, 0];
const J1 = [8, 20, 0, 16, 140, 88, 90, -36, -58, 40, 8, 0], J2 = [11, 28, 0, 92, 90, 30, 142, -40, -70, 40, 6, 0];
const WIND = [-7, -8, 0, -75, 8, 58, 130, -10, -40, 26, -8, 0], BIG = [15, 36, 0, 97, 92, -34, 50, -46, -76, 50, 4, 0];
const KICK0 = [-3, -4, 0, 20, 110, 40, 100, 60, -20, -4, -10, 0], KICK = [2, -24, 0, -20, 40, 50, 90, 98, 94, -8, -14, 0], KICKH = [4, -34, 0, -40, 20, 40, 80, 112, 108, -6, -16, 0];
const FLY = [3, -34, 16, -30, 34, 56, 118, 96, 94, 74, -56, 0], KNEE = [2, -6, -8, 104, 166, -30, 40, 112, -14, -8, -54, 0];
const CAST0 = [-4, -6, 0, -40, 40, 10, 60, -16, -36, 24, 0, 0], CAST = [8, 20, 0, 90, 90, 30, 70, -34, -56, 38, 6, 0], UPW = [2, -8, -10, 116, 158, 50, 90, -16, -30, 22, 4, 0];
const BOW = [0, -2, 0, -78, 98, 90, 90, -26, -36, 30, 6, 0], LOOSE = [0, 2, 0, -86, 40, 90, 90, -26, -36, 30, 6, 0];
const UPPER0 = [-2, 26, 8, -34, 44, 60, 140, 12, -50, 42, -10, 0], UPPER = [9, -4, -14, 112, 172, 20, 110, -34, -54, 32, 0, 0];
// One named still per kind of moment. The art reference sheets show these.
const SHEET = {
  boxer: { Ready: IDLE.boxer, Guard: GUARD, Jab: J1, Cross: J2, Haymaker: BIG, 'Big uppercut': UPPER, 'Shoulder charge': [6, 46, -20, 30, 130, 60, 140, -40, -62, 44, 10, 0], 'Ground pound': [0, 46, 0, 20, 10, 40, 30, 40, -40, 60, -10, 0], Hurt: HURT, 'Knocked down': LIE },
  striker: { Ready: IDLE.striker, Guard: GUARD, Jab: J1, Cross: J2, 'Side kick': KICK, 'High kick': KICKH, 'Flying side kick': FLY, 'Rising knee': KNEE, Hurt: HURT, 'Knocked down': LIE },
  archer: { Ready: IDLE.archer, Guard: GUARD, 'Full draw': BOW, Loose: LOOSE, 'Arrow rain': [0, -16, -14, -40, 140, 142, 142, -26, -40, 30, 6, 0], Kick: KICK, Jump: JUMP, 'Running kick': [4, -30, 10, -40, 10, 40, 80, 88, 84, 40, -40, 0], Hurt: HURT, 'Knocked down': LIE },
  wizard: { Ready: IDLE.wizard, Guard: GUARD, 'Wand strike': J2, 'Wind-up': CAST0, Cast: CAST, 'Raise ice': UPW, Blizzard: [0, -8, -12, 120, 152, 104, 128, -12, -22, 16, 4, 0], Jump: JUMP, Hurt: HURT, 'Knocked down': LIE }
};
function legs(p, ph, amp, lift, base) { const a = S2(ph) * amp, b = -a; p[7] = a; p[8] = a - base - lift * Math.max(0, Math.cos(ph)); p[9] = b; p[10] = b - base - lift * Math.max(0, -Math.cos(ph)); }

function target(f, T) { // which pose a fighter should be moving towards
  const c = f.cls, t = f.t, idle = IDLE[c]; let p = idle.slice(), k = 0.3, snap = false;
  const S = f.st, m = f.mk;
  if (S === 'free') {
    if (f.running) { legs(p, f.ph, 50, 66, 18); p[1] = 24; const s = S2(f.ph); if (c === 'archer') { p[3] = -s * 50; p[4] = p[3] + 80; } else { const e = c === 'boxer' ? 76 : 88; p[3] = -s * 52; p[4] = p[3] + e; p[5] = s * 52; p[6] = p[5] + e; } k = 0.5; }
    else if (f.moving) { legs(p, f.ph, 28, 34, 8); p[1] = idle[1] + 2; p[3] += S2(f.ph) * 7; p[5] -= S2(f.ph) * 7; k = 0.42; }
    else { const b = S2(T * 0.09 + f.id); p[1] += b * 2.2; p[3] += b * 4; p[5] -= b * 4; p[7] -= 2 + b * 2; p[8] -= 6 + b * 5; p[9] += 2 + b * 2; }
  } else if (S === 'air') { p = JUMP.slice(); if (c === 'archer') { p[5] = 50; p[6] = 76; } k = 0.35; }
  else if (S === 'block') { p = GUARD.slice(); k = 0.6; }
  else if (S === 'roll') { p = TUCK.slice(); p[11] = t / 26 * 360; snap = true; k = 0.6; }
  else if (S === 'hurt') { p = HURT.slice(); if (f.id % 2) p[1] = 20; k = 0.6; }
  else if (S === 'dizzy') { const a = T * 0.13; p = [S2(a) * 3, 10 + S2(a) * 14, 16 * Math.cos(a), 6 + S2(a) * 10, 20, 20 - S2(a) * 10, 34, -14, -40, 22, -10, 0]; k = 0.25; }
  else if (S === 'frozen') { return { p: null, k: 0 }; }
  else if (S === 'fall') { const g = f.back === false ? 1 : -1, s = f.thrown ? 1 : 0; p = g < 0 ? [0, -14, -20, 60, 100, 90, 120, 34, 0, 60, 20, s ? -90 : clamp(-34 - t * 2.4, -92, -30)] : [0, 20, 10, 90, 120, 110, 140, -20, -60, 10, -40, clamp(30 + t * 2.6, 30, 88)]; k = 0.4; }
  else if (S === 'down' || S === 'ko') { p = (f.back === false ? LIEF : LIE).slice(); k = 0.4; }
  else if (S === 'rise') { p = [0, 40, 10, 30, 60, 50, 80, 30, -70, 90, -20, 0]; k = 0.22; }
  else if (S === 'grab') { p = f.jolt > 0 ? (c === 'boxer' ? [5, 12, 0, 60, 84, 84, 104, -26, -44, 34, 4, 0] : [4, 6, 0, 84, 96, 80, 100, 100, -10, -10, -14, 0]) : [0, 14, 0, 80, 98, 84, 102, -24, -44, 32, 4, 0]; if (f.jolt > 0) f.jolt--; k = 0.5; }
  else if (S === 'clinch') { p = f.t > 34 ? [-6, -10, 0, 70, 96, 76, 100, -10, -40, 28, -6, 0] : f.jolt > 0 ? [6, 12, 0, 56, 84, 86, 106, -26, -44, 34, 4, 0] : [-2, 8, 0, -40, 50, 86, 106, -22, -42, 32, 2, 0]; if (f.jolt > 0) f.jolt--; k = 0.6; }
  else if (S === 'held') { p = [f.jolt > 0 ? -7 : 0, f.jolt > 0 ? 24 : -4, -8, 66, 150, 76, 156, 6, -14, 18, -6, 0]; if (f.jolt > 0) f.jolt--; k = 0.45; }
  else if (S === 'hurl') { p = t < 14 ? [8, 34, 0, 86, 80, 92, 86, -36, -60, 44, 6, 0] : idle.slice(); k = 0.5; }
  else if (S === 'win') { const b = Math.abs(S2(T * 0.1)) * 6; p = c === 'boxer' ? [0, -4, -6, 150 + b, 176, 156 + b, 180, -20, -26, 22, 8, 0] : c === 'wizard' ? [0, -4, -8, 150 + b, 168, 20, 60, -8, -16, 12, 2, 0] : c === 'striker' ? [0, -2, 0, 70, 150 + b, 30, 100, -16, -24, 20, 4, 0] : [0, -6, -10, 20, 60, 150 + b, 170, -16, -24, 20, 4, 0]; k = 0.2; }
  else if (S === 'move') {
    k = 0.62; const q = (a, b, at) => t < at ? a : b, len = f.mv.len || 40, end = t > len * 0.72;
    if (c === 'striker') {
      if (m === 'a1') p = q(idle, J1, 3); else if (m === 'a2') p = q(idle, J2, 3); else if (m === 'a3') p = q(KICK0, KICK, 4); else if (m === 'a4') p = q(KICK0, KICKH, 7);
      else if (m === 'run') p = q(KICK0, [4, -26, 12, -40, 20, 50, 100, 92, 90, 30, -50, 0], 4); else if (m === 'air') p = [2, -14, 4, -20, 50, 50, 116, 74, 70, 62, -50, 0];
      else if (m === 'sp_tap') p = t < 5 ? [0, 36, 6, 10, 70, 50, 120, 30, -50, 70, -20, 0] : t < 27 ? FLY : JUMP;
      else if (m === 'sp_up') p = t < 5 ? [0, 40, 0, -10, 70, 50, 130, 30, -50, 70, -20, 0] : f.y > 0 ? KNEE : [0, 34, 10, 20, 40, 40, 70, 20, -60, 80, -10, 0];
      else if (m === 'sp_down') p = t < 50 ? (Math.floor(t / 3) % 2 ? J1 : J2) : BIG;
      else if (m === 'sp_hold') p = q([-5, 0, 0, 34, 92, -30, 40, -28, -54, 40, 6, 0], [15, 30, 0, 94, 90, -60, 40, -50, -78, 52, 4, 0], 15);
    } else if (c === 'boxer') {
      if (m === 'a1') p = q([-2, 4, 0, 26, 128, 30, 130, -20, -38, 28, 2, 0], J1, 8); else if (m === 'a2') p = q([-4, -4, 0, -20, 80, 66, 138, -14, -40, 26, 0, 0], J2, 9);
      else if (m === 'a3' || m === 'run') p = q(WIND, BIG, m === 'a3' ? 13 : 7); else if (m === 'air') p = [4, 30, 0, 80, 70, 30, 130, -30, -80, 50, -30, 0];
      else if (m === 'sp_tap') { p = [6, 46, -20, 30, 130, 60, 140, 0, 0, 0, 0, 0]; if (t < 36) legs(p, t * 0.42, 46, 50, 16); else { p[7] = -30; p[8] = -56; p[9] = 40; p[10] = 6; } }
      else if (m === 'sp_up') p = q(UPPER0, UPPER, 13); else if (m === 'sp_down') p = q([-2, -12, -10, 150, 170, 160, 176, 88, 20, -4, -10, 0], [0, 46, 0, 20, 10, 40, 30, 40, -40, 60, -10, 0], 16);
      else p = q([-4, -6, 0, 30, 60, 50, 80, -14, -40, 26, 0, 0], [10, 34, 0, 86, 92, 92, 98, -38, -60, 44, 6, 0], 9);
    } else if (c === 'archer') {
      if (m === 'a1' || m === 'a2') p = q(KICK0, KICK, 5); else if (m === 'a3') p = q(KICK0, KICKH, 8); else if (m === 'run') p = [4, -30, 10, -40, 10, 40, 80, 88, 84, 40, -40, 0];
      else if (m === 'air') { p = q([0, 14, 0, -60, 84, 64, 64, -10, -70, 50, -30, 0], [0, 14, 0, -70, 40, 64, 64, -10, -70, 50, -30, 0], 9); }
      else if (m === 'sp_down') { p = t < 26 ? [0, 0, 0, 40, 60, 60, 80, 70, 40, 90, 60, 0] : idle.slice(); p[11] = t < 28 ? -t / 28 * 360 : 0; snap = true; }
      else if (m === 'sp_up') p = q(SHEET.archer['Arrow rain'], [0, -14, -14, -60, 80, 142, 142, -26, -40, 30, 6, 0], 20);
      else p = q(BOW, LOOSE, m === 'sp_hold' ? 22 : 14);
    } else {
      if (m === 'a1') p = q(CAST0, J2, 4); else if (m === 'a2') p = q(idle, [10, 24, 0, 62, 100, 20, 60, -36, -62, 40, 6, 0], 4); else if (m === 'a3' || m === 'run') p = q(CAST0, CAST, 7); else if (m === 'air') p = [0, -20, 0, -30, 30, 40, 80, 84, 70, 40, -30, 0];
      else if (m === 'sp_tap') p = q(CAST0, CAST, 12); else if (m === 'sp_hold') p = q(CAST0, SHEET.wizard.Blizzard, 14); else p = q([0, 26, 10, 20, 20, 40, 30, 0, -50, 50, -20, 0], UPW, 11);
    }
    p = p.slice(); if (end && !snap && f.y <= 0) { k = 0.25; p = idle.slice(); }
  }
  return { p, k, snap };
}
function animate(f, T) {
  const v = f.v || (f.v = { p: IDLE[f.cls].slice(), tail: 0 }), g = target(f, T);
  v.tail += ((-f.vx * 9 - f.vy * 5) - v.tail) * 0.18; if (!g.p) return;
  if (!g.snap && Math.abs(v.p[11]) > 180) v.p[11] -= 360 * Math.sign(v.p[11]);
  for (let i = 0; i < 12; i++) v.p[i] = (g.snap && i === 11) ? g.p[i] : lerp(v.p[i], g.p[i], g.k);
}

/* ---------- painted parts ----------
   public/art/<fighter>/parts.json lists the parts that exist. Each has the file name and two points in it, in pixels:
   from = the joint it hangs from, to = the joint (or tip) at its other end. The game does the sizing and turning. */
const PARTS = ['head', 'headHurt', 'headOut', 'headShout', 'torso', 'upperArm', 'foreArm', 'hand', 'handOpen', 'thigh', 'shin', 'foot', 'farUpperArm', 'farForeArm', 'farHand', 'farThigh', 'farShin', 'farFoot', 'back', 'skirt', 'prop'];
const ART = {};
async function load(cls) {
  try {
    const r = await fetch('/art/' + cls + '/parts.json', { cache: 'no-cache' }); if (!r.ok) return false;
    const list = await r.json(), out = {};
    await Promise.all(PARTS.filter(k => list[k]).map(k => new Promise(done => { const i = new Image(); i.onload = () => { out[k] = { i, a: list[k].from, b: list[k].to, dark: shade(i) }; done(); }; i.onerror = done; i.src = '/art/' + cls + '/' + list[k].file; })));
    ART[cls] = out; return Object.keys(out).length > 0;
  } catch (e) { return false; }
}
function shade(i) { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(29,20,64,.3)'; x.fillRect(0, 0, c.width, c.height); return c; }
let tintBox = null;
function part(x, q, A, B, far) { // lay the picture's from-to line along A-B
  let src = far ? q.dark : q.i; const w = q.i.naturalWidth, h = q.i.naturalHeight;
  if (wash) { tintBox = tintBox || document.createElement('canvas'); tintBox.width = w; tintBox.height = h; const c = tintBox.getContext('2d'); c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = wash; c.fillRect(0, 0, w, h); src = tintBox; }
  const s = Math.hypot(B[0] - A[0], B[1] - A[1]) / (Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) || 1), r = Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.atan2(q.b[1] - q.a[1], q.b[0] - q.a[0]);
  x.save(); x.translate(A[0], A[1]); x.rotate(r); x.scale(s, s); x.drawImage(src, -q.a[0], -q.a[1]); x.restore();
}

/* ---------- the stand-in look, drawn by code ---------- */
let paint = null, wash = null; // colour override for flashes and ice
const C = c => paint ? paint(c) : c, dk = (c, k) => mix(c, '#1d1440', k === undefined ? .28 : k);
function limb(x, pts, r, col, face, edge) {
  x.lineCap = x.lineJoin = 'round';
  const go = (ox, oy) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0] + ox, p[1] + oy) : x.moveTo(p[0] + ox, p[1] + oy)); x.stroke(); };
  if (edge !== 0) { x.strokeStyle = INK; x.lineWidth = r * 2 + 4; go(0, 0); }
  col = C(col); x.strokeStyle = dk(col); x.lineWidth = r * 2; go(0, 0);
  x.strokeStyle = col; x.lineWidth = r * 1.35; go(-r * 0.3, -r * 0.24);
}
function blob(x, X, Y, rx, ry, col) {
  x.fillStyle = INK; x.beginPath(); x.ellipse(X, Y, rx + 2, ry + 2, 0, 0, 7); x.fill(); col = C(col);
  x.fillStyle = dk(col); x.beginPath(); x.ellipse(X, Y, rx, ry, 0, 0, 7); x.fill();
  x.fillStyle = col; x.beginPath(); x.ellipse(X - rx * 0.16, Y - ry * 0.16, rx * 0.8, ry * 0.8, 0, 0, 7); x.fill();
}
function poly(x, pts, col, w) { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.lineJoin = 'round'; if (w !== 0) { x.strokeStyle = INK; x.lineWidth = w || 3.4; x.stroke(); } x.fillStyle = C(col); x.fill(); }
const line = (x, pts, w, col) => { x.strokeStyle = C(col || INK); x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
function glove(x, h, r, a, col, face) { // boxing glove: big mitt and a thumb
  x.save(); x.translate(h[0], h[1]); x.rotate(a); blob(x, 0, 0, r, r * .92, col); blob(x, r * .1, -r * .62, r * .52, r * .38, col); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-r * .3, -r * .15, r * .3, r * .16, -.5, 0, 7); x.fill(); x.restore();
}
function fist(x, h, r, a, col) { x.save(); x.translate(h[0], h[1]); x.rotate(a); x.beginPath(); x.roundRect(-r * .8, -r * .95, r * 1.75, r * 1.9, r * .55); x.fillStyle = C(dk(col)); x.strokeStyle = INK; x.lineWidth = 3.6; x.stroke(); x.fill(); x.fillStyle = C(col); x.beginPath(); x.roundRect(-r * .8, -r * .95, r * 1.5, r * 1.5, r * .5); x.fill(); line(x, [[r * .35, -r * .35], [r * .8, -r * .35]], 1.3); line(x, [[r * .35, r * .15], [r * .8, r * .15]], 1.3); x.restore(); }
function head(x, cls, L, mood, tail) { // drawn around 0,0, facing right, radius about 18
  const sk = L.skin, wind = clamp(tail || 0, -60, 60) * RAD;
  if (cls === 'archer') { const a = [-15, -6], b = [-26 - Math.cos(wind) * 4, -4 - S2(wind) * 10], c = [-31 - Math.cos(wind) * 6, 14 - S2(wind) * 26]; limb(x, [a, b, c], 5.4, '#a8431f'); }
  if (cls === 'wizard') poly(x, [[-16, -12], [-21, 0], [-18, 13], [-10, 12], [-6, -8]], '#b9bfd6');
  // face: wide at the brow, square at the jaw
  const jaw = cls === 'boxer' ? 2.4 : cls === 'archer' ? -1.6 : 0;
  const face = () => { x.beginPath(); x.moveTo(-15.5, -4); x.bezierCurveTo(-16, -23, 15.5, -23, 16.5, -4); x.lineTo(16.6, 4); x.quadraticCurveTo(16.4 + jaw, 10, 12.4 + jaw, 14.6); x.quadraticCurveTo(8, 18.6, 1, 16.4); x.quadraticCurveTo(-11 - jaw, 12, -14, 4); x.closePath(); };
  face(); x.strokeStyle = INK; x.lineWidth = 4; x.lineJoin = 'round'; x.stroke(); x.fillStyle = C(dk(sk, .3)); x.fill();
  x.save(); face(); x.clip(); x.fillStyle = C(sk); x.beginPath(); x.ellipse(4, -3.5, 15.4, 18, .1, 0, 7); x.fill(); x.restore();
  blob(x, -8.4, 3.4, 3, 4.2, sk); // ear
  const pain = mood === 'o', out = mood === 'x', shout = mood === '!';
  if (out) for (const q of [4, 12]) { line(x, [[q - 2.6, -2.4], [q + 2.4, 2.8]], 2.2); line(x, [[q + 2.4, -2.4], [q - 2.6, 2.8]], 2.2); }
  else if (pain) { line(x, [[1, -3], [6, 0], [1, 2.6]], 2.2); line(x, [[15, -3], [10.4, 0], [15, 2.6]], 2.2); }
  else { // narrow, serious eyes under heavy brows
    for (const [q, w] of [[4.2, 3.7], [12, 2.9]]) { x.fillStyle = C('#ffffff'); x.beginPath(); x.moveTo(q - w, -2.6); x.lineTo(q + w, -1.4); x.lineTo(q + w * .7, 3); x.lineTo(q - w * .6, 3); x.closePath(); x.fill(); x.fillStyle = C(cls === 'wizard' ? '#2f7fd0' : cls === 'archer' ? '#1f7a4d' : '#3a2418'); x.beginPath(); x.ellipse(q + .8, .5, 1.7, 2.6, 0, 0, 7); x.fill(); x.fillStyle = INK; x.beginPath(); x.ellipse(q + .9, .8, .9, 1.5, 0, 0, 7); x.fill(); line(x, [[q - w - .4, -2.6], [q + w + .2, -1.4]], cls === 'archer' ? 2.3 : 1.8); }
    const bw = cls === 'archer' ? 1.8 : cls === 'boxer' ? 3.4 : 2.6, bc = cls === 'wizard' ? '#7d84a3' : cls === 'archer' ? '#7a2e14' : INK; line(x, [[-.4, -7.6], [7, -4.6]], bw, bc); line(x, [[9.6, -4.4], [15, -6.8]], bw, bc);
  }
  line(x, [[9.6, 2.4], [10.8, 5.6], [8.8, 6.2]], 1.3); // nose
  if (shout) { x.fillStyle = INK; x.beginPath(); x.moveTo(3.6, 8.6); x.lineTo(13, 8); x.lineTo(11.4, 14); x.lineTo(5.6, 14); x.closePath(); x.fill(); x.fillStyle = C('#ffffff'); x.fillRect(5, 9, 7, 1.7); }
  else line(x, pain || out ? [[4.6, 12], [7.6, 9.8], [11.6, 11.6]] : [[4.8, 10.8], [9, 11], [12.4, 10]], 1.8);
  if (cls === 'boxer') { // cropped hair with a bleached top, full beard, plaster on the nose
    poly(x, [[-16, 0], [-17, -9], [-13, -18], [-4, -22], [8, -22], [15, -16], [16.4, -8], [10, -12], [-2, -12.6], [-10, -8], [-11, 0]], '#2b2030', 3); poly(x, [[-10, -17], [-5, -24], [9, -24.4], [15, -17.4], [6, -15], [-4, -14.6]], '#f3d489', 3);
    const b = shout ? 2 : 0; x.fillStyle = C('#2b2030'); x.beginPath(); x.moveTo(-13, 2); x.quadraticCurveTo(-7, 7, 0, 7.4); x.lineTo(3, 14.6 + b); x.lineTo(12, 14.2 + b); x.lineTo(15.4, 6.6); x.lineTo(18, 7); x.quadraticCurveTo(17, 18, 8, 20.6 + b); x.quadraticCurveTo(-9, 18, -13, 2); x.fill(); line(x, [[6.6, 5.4], [13.4, 6.4]], 2.6, '#ffe9c2');
  }
  if (cls === 'striker') { // swept-back black hair, shaved sides, small tied tail
    limb(x, [[-14, -13], [-22, -12 - S2(wind) * 6], [-26, -5 - S2(wind) * 12]], 2.8, '#1c1a26'); x.fillStyle = C(dk(sk, .45)); x.beginPath(); x.moveTo(-15, 1); x.lineTo(-15, -10); x.lineTo(-5, -11); x.lineTo(-7, -2); x.closePath(); x.fill();
    poly(x, [[-16, -8], [-17, -16], [-9, -24], [2, -27], [15, -25], [21, -18], [17, -10], [13.6, -14.6], [8, -9.6], [4, -14], [-3, -10], [-9, -11]], '#1c1a26', 3); line(x, [[-9, -18], [2, -21.4], [13, -19.8]], 1.8, '#4c5b86');
  }
  if (cls === 'archer') { // auburn hair under a white sun visor
    poly(x, [[-15, 5], [-17.6, -8], [-12, -19], [0, -23.6], [12, -20], [17, -9], [11, -9], [-2, -11], [-8, -4], [-9.6, 5]], '#a8431f', 3); poly(x, [[-16.4, -7], [-15.4, -13], [2, -16.6], [16, -13], [25, -7.6], [15, -7.4], [2, -9.6]], '#ffffff', 3); line(x, [[-13, -10], [2, -13], [15, -10.4]], 2.2, L.trim);
  }
  if (cls === 'wizard') { // untidy silver hair with a frost-blue streak
    poly(x, [[-15, 7], [-20, -4], [-19, -15], [-10, -24], [-2, -22], [3, -28], [9, -22], [17, -22], [18, -9], [13, -13], [11, -5.4], [5, -12], [0, -5], [-4, -10], [-8, -1], [-10, 7]], '#c9cfe2', 3); poly(x, [[3, -26], [8.4, -21], [11, -6.4], [6, -12.6]], '#5cc8ff', 0);
  }
}
// Where every joint is for a pose. The picture code and the art tools both use this.
function skeleton(L, p) {
  const v = a => [S2(a * RAD), Math.cos(a * RAD)], add = (q, a, l) => { const d = v(a); return [q[0] + d[0] * l, q[1] + d[1] * l]; };
  const hip = [p[0], 0], tl = p[1] * RAD, neck = [hip[0] + S2(tl) * L.to, -Math.cos(tl) * L.to], hA = tl * 0.5 + p[2] * RAD;
  const nS = [neck[0] - L.chest * 0.5, neck[1] + 6], fS = [neck[0] + L.chest * 0.46, neck[1] + 6], nHip = [hip[0] - L.hip * 0.4, 0], fHip = [hip[0] + L.hip * 0.4, 0];
  const nE = add(nS, p[3], L.ua), nH = add(nE, p[4], L.fa), fE = add(fS, p[5], L.ua), fH = add(fE, p[6], L.fa), nK = add(nHip, p[7], L.th), nF = add(nK, p[8], L.sh), fK = add(fHip, p[9], L.th), fF = add(fK, p[10], L.sh);
  const foot = (k, f) => { const d = Math.atan2(f[1] - k[1], f[0] - k[0]) - Math.PI / 2; return [f[0] + Math.cos(d) * 9, f[1] + S2(d) * 9 + 1]; }, tip = (e, h) => { const d = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1; return [h[0] + (h[0] - e[0]) / d * L.hr, h[1] + (h[1] - e[1]) / d * L.hr]; };
  const j = { hip, neck, head: [neck[0] + S2(hA) * L.hd * .86, neck[1] - Math.cos(hA) * L.hd * .86], nS, nE, nH, nHip, nK, nF, fS, fE, fH, fHip, fK, fF, nT: foot(nK, nF), fT: foot(fK, fF), nP: tip(nE, nH), fP: tip(fE, fH) };
  const R = p[11] * RAD, cr = Math.cos(R), sr = S2(R), cy = -L.to * 0.4;
  for (const k in j) { const q = j[k], X = q[0], Y = q[1] - cy; q[0] = X * cr - Y * sr; q[1] = X * sr + Y * cr + cy; }
  j.tilt = hA + R; return j;
}
function figure(x, cls, p, o) { // origin = the floor point under the fighter
  const L = o.alt ? Object.assign({}, LOOK[cls], ALT[cls]) : LOOK[cls], J = skeleton(L, p), art = o.plain ? {} : ART[cls] || {};
  let low = -1e9; const see = (q, r) => { low = Math.max(low, q[1] + r); };
  if (o.air) low = (L.th + L.sh) * 0.93 + L.leg; else { see(J.nF, L.leg); see(J.fF, L.leg); see(J.nK, L.leg); see(J.fK, L.leg); see(J.hip, L.hip); see(J.neck, L.chest); see(J.head, L.hd * .9); }
  x.save(); x.scale(o.size * o.face, o.size); x.translate(0, -low);
  paint = wash = null; if (o.flash) { paint = c => mix(c, '#ffffff', 0.78); wash = 'rgba(255,255,255,.78)'; } else if (o.frozen) { paint = c => mix(c, '#a6e8ff', 0.62); wash = 'rgba(166,232,255,.62)'; } else if (o.grey) { paint = c => mix(c, '#6d6684', 0.45); wash = 'rgba(109,102,132,.45)'; }
  const pick = (k, far) => far && art['far' + k[0].toUpperCase() + k.slice(1)] ? [art['far' + k[0].toUpperCase() + k.slice(1)], false] : art[k] ? [art[k], far] : null;
  const show = (k, far) => !o.only || o.only === (far ? 'far' + k[0].toUpperCase() + k.slice(1) : k);
  const bone = (k, A, B, far, draw) => { if (!show(k, far)) return; const q = pick(k, far); if (q) part(x, q[0], A, B, q[1]); else draw(); };
  const sh = (c, far) => far ? dk(c, .3) : c, at = (A, B, k) => [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
  const leg = (h, k, f, t, far) => {
    const shorts = cls === 'boxer', thigh = () => bone('thigh', h, k, far, () => limb(x, shorts ? [at(h, k, .1), at(h, k, .8)] : [h, k], L.leg + (shorts ? 2.6 : cls === 'striker' ? .8 : 0), sh(L.low, far)));
    if (!shorts) thigh();
    bone('foot', f, t, far, () => { limb(x, [f, t], L.leg * .82, sh(L.boot, far)); });
    bone('shin', k, f, far, () => { limb(x, [k, f], L.leg * .94, sh(cls === 'boxer' ? L.skin : cls === 'archer' ? '#f6f3ec' : L.low, far)); if (cls === 'striker') limb(x, [at(k, f, .55), f], L.leg * .9, sh('#f5efe2', far)); else if (cls !== 'archer') limb(x, [at(k, f, .4), f], L.leg * .98, sh(L.boot, far)); });
    if (shorts) thigh();
  };
  const arm = (s, e, h, t, far) => {
    const sleeve = cls === 'wizard', a = Math.atan2(h[1] - e[1], h[0] - e[0]);
    bone('upperArm', s, e, far, () => { limb(x, [s, e], L.arm, sh(sleeve ? L.top : L.skin, far)); if (cls === 'archer') limb(x, [s, at(s, e, .55)], L.arm + 1.4, sh(L.top, far)); if (cls === 'striker') limb(x, [s, at(s, e, .2)], L.arm + 1.4, sh(L.top, far)); });
    bone('foreArm', e, h, far, () => { limb(x, [e, h], L.arm * .96, sh(sleeve ? L.top : L.skin, far)); if (cls === 'striker') limb(x, [at(e, h, .45), h], L.arm, sh('#f5efe2', far)); if (cls === 'archer' && far) limb(x, [at(e, h, .1), at(e, h, .75)], L.arm + .6, '#2a2636'); if (sleeve) limb(x, [at(e, h, .62), at(e, h, .8)], L.arm + 1.8, sh(L.trim, far)); if (cls === 'boxer') limb(x, [at(e, h, .3), at(e, h, .6)], L.arm + .6, sh('#fff6e4', far)); });
    if (cls === 'wizard' && !far && show('prop')) wand(h, a);
    bone(!far && o.open && art.handOpen ? 'handOpen' : 'hand', h, t, far, () => cls === 'boxer' ? glove(x, h, L.hr, a, sh(L.hand, far)) : fist(x, h, L.hr, a, sh(L.hand, far)));
  };
  const wand = (h, a) => { if (art.prop) return part(x, art.prop, h, [h[0] + Math.cos(a) * 24, h[1] + S2(a) * 24]); const e = [h[0] + Math.cos(a - .25) * 25, h[1] + S2(a - .25) * 25]; line(x, [h, e], 5.6); line(x, [h, e], 2.8, '#8a5a34'); x.fillStyle = C('#dff6ff'); x.strokeStyle = '#5cc8ff'; x.lineWidth = 2; x.beginPath(); x.arc(e[0], e[1], 3, 0, 7); x.fill(); x.stroke(); J.tip = e; };
  const ux = J.neck[0] - J.hip[0], uy = J.neck[1] - J.hip[1], ul = Math.hypot(ux, uy) || 1, nx = -uy / ul, ny = ux / ul, dx = -ux / ul, dy = -uy / ul; // n = towards the front, d = down the body
  const B = (f, d) => [J.neck[0] + nx * f + dx * d, J.neck[1] + ny * f + dy * d]; // a point on the body: f forward, d down from the neck
  if (!show('back')) { /* not this one */ } else if (art.back) part(x, art.back, J.neck, J.hip);
  else if (cls === 'archer') { const q = B(-13, 0), w = B(-11, L.to - 4); limb(x, [q, w], 5.4, '#20355f'); for (const i of [-4, 0, 4]) { line(x, [[q[0] + i, q[1]], [q[0] + i - 3, q[1] - 13]], 2, '#ffe9c2'); line(x, [[q[0] + i - 3, q[1] - 13], [q[0] + i - 2, q[1] - 9]], 3.6, L.trim); } }
  const knees = [(J.nK[0] + J.fK[0]) / 2 - J.hip[0], (J.nK[1] + J.fK[1]) / 2 - J.hip[1]], kl = Math.hypot(...knees) || 1, wv = clamp((o.tail || 0) * .1, -8, 8), E = [J.hip[0] + knees[0] / kl * 24 + wv, J.hip[1] + knees[1] / kl * 24], qx = -knees[1] / kl, qy = knees[0] / kl;
  if (cls === 'wizard' && !art.skirt && !art.torso && !o.only) poly(x, [[J.hip[0] + qx * 11, J.hip[1] + qy * 11], [E[0] + qx * 19 + wv, E[1] + qy * 19], [E[0] - qx * 17, E[1] - qy * 17], [J.hip[0] - qx * 11, J.hip[1] - qy * 11]], dk(L.top, .35));
  arm(J.fS, J.fE, J.fH, J.fP, true);
  if (cls === 'archer' && show('prop')) { // the bow is always in the far hand
    const e = J.fE, h = J.fH, l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, rx = (h[0] - e[0]) / l, ry = (h[1] - e[1]) / l, px = -ry, py = rx, b = 27, t1 = [h[0] + px * b - rx * 8, h[1] + py * b - ry * 8], t2 = [h[0] - px * b - rx * 8, h[1] - py * b - ry * 8], hold = [h[0] + rx * 3, h[1] + ry * 3];
    if (!o.only) line(x, o.draw ? [t1, J.nH, t2] : [t1, t2], 1.4, '#fff6e0'); J.b1 = t1; J.b2 = t2;
    if (art.prop) part(x, art.prop, t2, t1); else {
      for (const [w, c] of [[7, INK], [4, C(L.trim)]]) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; for (const [t, s] of [[t1, 1], [t2, -1]]) { x.beginPath(); x.moveTo(hold[0] + px * 7 * s, hold[1] + py * 7 * s); x.quadraticCurveTo(h[0] + px * 19 * s + rx * 9, h[1] + py * 19 * s + ry * 9, t[0] + rx * 2, t[1] + ry * 2); x.stroke(); } }
      line(x, [[hold[0] - px * 8, hold[1] - py * 8], [hold[0] + px * 8, hold[1] + py * 8]], 7.4); line(x, [[hold[0] - px * 8, hold[1] - py * 8], [hold[0] + px * 8, hold[1] + py * 8]], 4.4, '#e8ecf4'); line(x, [hold, [hold[0] + rx * 19, hold[1] + ry * 19]], 3.6); line(x, [hold, [hold[0] + rx * 18, hold[1] + ry * 18]], 1.6, '#c9d2e4');
    }
    if (o.draw) line(x, [J.nH, [h[0] + rx * 13, h[1] + ry * 13]], o.draw > 1 ? 3.6 : 2.2, o.draw > 1 ? '#fff3a8' : '#ffe9c2');
  }
  leg(J.fHip, J.fK, J.fF, J.fT, true); leg(J.nHip, J.nK, J.nF, J.nT, false);
  if (!show('torso')) { /* not this one */ } else if (art.torso) part(x, art.torso, J.hip, J.neck); else {
    const body = g => { x.beginPath(); const pts = [B(-L.chest * .62 - g, 1 - g), B(L.chest * .62 + g, 1 - g), B(L.chest + g, 8), B(L.chest * .92 + g, 14), B(L.hip + g, L.to - 2), B(L.hip * .9 + g, L.to + 5 + g), B(-L.hip * .9 - g, L.to + 5 + g), B(-L.hip - g, L.to - 2), B(-L.chest * .92 - g, 14), B(-L.chest - g, 8)]; pts.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.lineJoin = 'round'; };
    body(0); x.strokeStyle = INK; x.lineWidth = 4.4; x.stroke(); const tc = C(L.top); x.fillStyle = dk(tc); x.fill();
    x.save(); body(0); x.clip(); x.translate(-L.chest * .24, -2); body(-1); x.fillStyle = tc; x.fill(); x.translate(L.chest * .24, 2);
    const P2 = (pts, c) => poly(x, pts.map(q => B(...q)), c, 0), L2 = (pts, w, c) => line(x, pts.map(q => B(...q)), w, c);
    if (cls === 'boxer') { L2([[-2, 14], [6, 16.5], [15, 13]], 2, dk(L.skin, .5)); L2([[6, 16], [5.4, 24]], 1.6, dk(L.skin, .42)); L2([[-1, 20], [11, 20.4]], 1.4, dk(L.skin, .36)); P2([[-22, 24], [22, 24], [22, 40], [-22, 40]], L.low); P2([[-22, 22], [22, 22], [22, 27], [-22, 27]], L.trim); }
    if (cls === 'striker') { P2([[1, -2], [7, -2], [4, 9]], L.skin); L2([[1, 0], [4, 9], [4, 24]], 1.8, dk(L.top, .6)); for (const d of [11, 16.4]) L2([[.6, d], [8, d]], 2.2, L.trim); P2([[-16, 21], [16, 21], [16, 26.4], [-16, 26.4]], '#2a2636'); L2([[-16, 21], [16, 21]], 1.4, L.trim); }
    if (cls === 'archer') { P2([[-14, 5], [-14, 11], [14, 18], [14, 12]], L.trim); P2([[2, 1], [9, 2], [12, 14], [4, 17]], '#2a2636'); P2([[-14, 20], [14, 20], [14, 32], [-14, 32]], L.low); }
    if (cls === 'wizard') { P2([[1, 0], [9, 0], [10, 30], [3, 30]], '#8c4a6b'); L2([[1, 0], [3, 30]], 1.8, L.trim); P2([[2, 0], [8, 0], [5, 7]], '#f5efe2'); for (const d of [11, 16, 21]) { const q = B(6.4, d); x.fillStyle = C(L.trim); x.beginPath(); x.arc(q[0], q[1], 1.4, 0, 7); x.fill(); } }
    x.restore();
    if (cls === 'striker') { const q = B(-3, L.to + 2), s = wv; limb(x, [q, [q[0] - 4 + s * .6, q[1] + 9], [q[0] - 6 + s, q[1] + 15]], 2, L.trim); }
  }
  if (!show('skirt')) { /* not this one */ } else if (cls === 'wizard') { if (art.skirt) part(x, art.skirt, J.hip, E); else if (!art.torso || o.only) { const M2 = [J.hip[0] + knees[0] / kl * 21, J.hip[1] + knees[1] / kl * 21]; poly(x, [[J.hip[0] - qx * 1, J.hip[1] - qy * 1], [M2[0] - qx * 5 + wv * .4, M2[1] - qy * 5], [M2[0] - qx * 19 + wv, M2[1] - qy * 19], [J.hip[0] - qx * 11, J.hip[1] - qy * 11]], L.top); } }
  else if (art.skirt) part(x, art.skirt, J.hip, E);
  const hk = { x: 'headOut', o: 'headHurt', '!': 'headShout' }[o.mood], hp = art[hk] || art.head;
  if (!show('head')) { /* not this one */ } else if (hp) part(x, hp, J.neck, J.head); else {
    if (cls === 'wizard') { x.save(); poly(x, [B(-12, -5), B(-9, 5), B(9, 5), B(11, -4), B(2, 2)], L.top, 3); x.restore(); }
    x.save(); x.translate(J.head[0], J.head[1]); x.rotate(J.tilt); head(x, cls, L, o.mood, o.tail); x.restore();
  }
  arm(J.nS, J.nE, J.nH, J.nP, false);
  if (o.bones) { const Q = (a, b, c) => line(x, [J[a], J[b]], 1.6, c); paint = null; for (const [a, b] of [['hip', 'neck'], ['neck', 'head'], ['nS', 'nE'], ['nE', 'nH'], ['nHip', 'nK'], ['nK', 'nF'], ['nF', 'nT']]) Q(a, b, '#e5343f'); for (const [a, b] of [['fS', 'fE'], ['fE', 'fH'], ['fHip', 'fK'], ['fK', 'fF'], ['fF', 'fT']]) Q(a, b, '#2f7fd0'); for (const k of ['hip', 'neck', 'head', 'nS', 'nE', 'nH', 'nK', 'nF', 'fS', 'fE', 'fH', 'fK', 'fF']) { x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 1; x.beginPath(); x.arc(J[k][0], J[k][1], 1.9, 0, 7); x.fill(); x.stroke(); } }
  paint = wash = null; x.restore();
  const w = q => [q[0] * o.size * o.face, (q[1] - low) * o.size]; return { near: w(J.nP), far: w(J.fP), head: w(J.head), foot: w(J.nT), tip: J.tip ? w(J.tip) : w(J.nP), J, low, E };
}
function face(x, cls, o) { // just the head, centred on 0,0, for name plates
  const art = ART[cls] || {}, L = o.alt ? Object.assign({}, LOOK[cls], ALT[cls]) : LOOK[cls], hp = o.mood === 'x' && art.headOut || art.head;
  if (o.grey) { paint = c => mix(c, '#6d6684', .6); wash = 'rgba(109,102,132,.6)'; }
  if (hp) part(x, hp, [0, L.hd * .86], [0, 0]); else head(x, cls, L, o.mood, 0);
  paint = wash = null;
}
root.FIGURE = { face, LOOK, ALT, IDLE, SHEET, PARTS, ART, load, animate, skeleton, figure, head, poly, line, limb, blob, mix, INK };
})(globalThis);
