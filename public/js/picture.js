// picture.js: everything you see in the fight. It only reads the rules' state,
// so a big-screen version can swap the camera and layout without touching the fight.
(function (root) {
'use strict';
const INK = '#221a33', RAD = Math.PI / 180, FY = 180, D = RULES.D, W = RULES.W, M = 170, SW = W + M * 2; // M: scenery past each end, so thumbs never cover the edge
const PLAYER = ['#ffd23f', '#ff6b5e', '#6fd3ff', '#b7f06a'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const cache = {};
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function mix(a, b, k) { const key = a + b + k; if (cache[key]) return cache[key]; const p = hex(a), q = hex(b); return cache[key] = '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); }

/* ---------- jointed figures ----------
   Pose = [shift, torso lean, head tilt, near upper arm, near forearm, far upper arm, far forearm,
           near thigh, near shin, far thigh, far shin, whole-body turn]. 0 = straight down, 90 = forward. */
const LOOK = {
  boxer: { th: 20, sh: 20, to: 29, ua: 15, fa: 14, leg: 7, arm: 5.6, chest: 12.5, hip: 9, skin: '#a9663a', top: '#f5efe2', low: '#d92f3a', boot: '#f5efe2', hand: '#e5343f', hr: 9.4, hd: 14 },
  heavy: { th: 19, sh: 19, to: 30, ua: 17, fa: 16, leg: 9.4, arm: 8.6, chest: 18.5, hip: 17, skin: '#e2a377', top: '#f2a31b', low: '#f2a31b', boot: '#3a2a4d', hand: '#e2a377', hr: 8.6, hd: 13.5 },
  archer: { th: 21, sh: 21, to: 27, ua: 15, fa: 14, leg: 5.8, arm: 4.9, chest: 10.5, hip: 8.5, skin: '#f0c096', top: '#1f8a5b', low: '#514069', boot: '#7b4a2a', hand: '#7b4a2a', hr: 5.6, hd: 13.5 },
  mage: { th: 20, sh: 20, to: 28, ua: 15, fa: 14, leg: 5.8, arm: 6, chest: 11.5, hip: 10, skin: '#c98e6b', top: '#4250c8', low: '#2c2f78', boot: '#e9f7ff', hand: '#93e6ff', hr: 6, hd: 14 }
};
const IDLE = {
  boxer: [0, 14, -6, 30, 148, 62, 146, -24, -50, 32, 4, 0], heavy: [0, 7, 0, -20, 38, 30, 84, -24, -34, 28, 8, 0],
  archer: [0, 4, -2, -24, 62, 48, 74, -16, -32, 24, 4, 0], mage: [0, 2, 0, 22, 96, 44, 108, -10, -20, 14, 2, 0]
};
const GUARD = [-3, 6, 8, 62, 162, 74, 168, -28, -54, 36, 10, 0];
const HURT = [-6, -18, -14, 6, 50, 34, 74, -8, -26, 36, 18, 0], LIE = [0, 0, 0, -30, 20, 30, 60, 10, -6, 24, 4, -90], LIEF = [0, 0, 0, 120, 160, 150, 170, -4, -10, 8, 0, 90];
const JUMP = [0, 8, 0, 40, 110, 70, 130, -6, -70, 58, -20, 0], TUCK = [0, 50, 30, 60, 130, 70, 140, 80, -40, 95, -30, 0];
const S2 = Math.sin;
function legs(p, ph, amp, lift, base) { const a = S2(ph) * amp, b = -a; p[7] = a; p[8] = a - base - lift * Math.max(0, Math.cos(ph)); p[9] = b; p[10] = b - base - lift * Math.max(0, -Math.cos(ph)); }
const J1 = [6, 20, 0, 16, 140, 88, 90, -36, -58, 40, 8, 0], J2 = [9, 28, 0, 92, 90, 30, 142, -40, -70, 40, 6, 0], HOOK = [8, 24, 0, 104, 58, 26, 140, -36, -62, 42, 8, 0];
const WIND = [-7, -8, 0, -75, 8, 58, 130, -10, -40, 26, -8, 0], BIG = [13, 36, 0, 97, 92, -34, 50, -46, -76, 50, 4, 0];
const KICK0 = [-3, -4, 0, 20, 110, 40, 100, 60, -20, -4, -10, 0], KICK = [0, -24, 0, -20, 40, 50, 90, 98, 94, -8, -14, 0], KICKH = [2, -34, 0, -40, 20, 40, 80, 112, 108, -6, -16, 0];
const PALM0 = [-4, -6, 0, -40, 40, -10, 60, -16, -36, 24, 0, 0], PALM = [8, 22, 0, 90, 90, 84, 92, -34, -56, 38, 6, 0], UPW = [2, -8, -10, 150, 165, 130, 150, -16, -30, 22, 4, 0];
const AXE0 = [-4, -14, -10, 165, 190, 172, 196, -14, -30, 24, 0, 0], AXE = [9, 44, 0, 62, 52, 74, 60, -36, -60, 46, 6, 0];
const BOW = [0, -2, 0, -78, 98, 90, 90, -26, -36, 30, 6, 0], LOOSE = [0, 2, 0, -86, 40, 90, 90, -26, -36, 30, 6, 0];

function target(f, T) { // which pose a fighter should be moving towards
  const c = f.cls, t = f.t, idle = IDLE[c]; let p = idle.slice(), k = 0.3, snap = false;
  const S = f.st, m = f.mk;
  if (S === 'free') {
    if (f.running) { legs(p, f.ph, 50, 66, 18); p[1] = 24; const s = S2(f.ph); if (c === 'archer') { p[3] = -s * 50; p[4] = p[3] + 80; } else { const e = c === 'heavy' ? 56 : 88; p[3] = -s * 52 - (c === 'heavy' ? 14 : 0); p[4] = p[3] + e; p[5] = s * 52; p[6] = p[5] + e; } k = 0.5; }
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
  else if (S === 'grab') { p = f.jolt > 0 ? [4, 6, 0, 84, 96, 80, 100, 100, -10, -10, -14, 0] : [0, 14, 0, 80, 98, 84, 102, -24, -44, 32, 4, 0]; if (f.jolt > 0) f.jolt--; k = 0.5; }
  else if (S === 'held') {
    const b = f.by && f.by.st; if (b === 'slam') { p = [0, 0, -20, 60, 90, 80, 110, 20, -10, 40, 0, -88]; } else if (b === 'swing') { p = [0, 0, 0, 170, 176, 178, 184, 8, 2, 16, 6, 90]; }
    else p = [f.jolt > 0 ? -7 : 0, f.jolt > 0 ? 24 : -4, -8, 66, 150, 76, 156, 6, -14, 18, -6, 0]; if (f.jolt > 0) f.jolt--; k = 0.45;
  } else if (S === 'hurl') { p = t < 14 ? [8, 34, 0, 86, 80, 92, 86, -36, -60, 44, 6, 0] : idle.slice(); k = 0.5; }
  else if (S === 'slam') { p = t < 14 ? [0, 0, -10, 172, 178, 176, 184, -20, -44, 28, -8, 0] : f.vy > 0 ? [0, 0, -10, 172, 178, 176, 184, 10, -50, 40, -20, 0] : [0, 20, 0, 150, 160, 156, 166, 40, -20, 60, 0, 0]; k = 0.5; }
  else if (S === 'swing') { p = [0, -6, 0, 92, 92, 96, 96, -20, -40, 26, 2, 0]; k = 0.6; }
  else if (S === 'win') { const b = Math.abs(S2(T * 0.1)) * 6; p = c === 'heavy' ? [0, -4, -6, 88, 186 + b, 94, 180 + b, -20, -26, 22, 8, 0] : c === 'mage' ? [0, -4, -8, 120 + b, 140, 130, 150 + b, -8, -16, 12, 2, 0] : [0, -6, -10, 160 + b, 176, 30, 146, -16, -24, 20, 4, 0]; k = 0.2; }
  else if (S === 'move') {
    k = 0.62; const q = (a, b, at) => t < at ? a : b, len = f.mv.len || 40, end = t > len * 0.72;
    if (c === 'boxer') {
      if (m === 'a1') p = q(idle, J1, 3); else if (m === 'a2') p = q(idle, J2, 3); else if (m === 'a3') p = q([-3, 4, 0, -20, 90, 50, 140, -20, -46, 30, 0, 0], HOOK, 4);
      else if (m === 'a4' || m === 'run' || m === 'sp_tap') p = q(WIND, BIG, m === 'a4' ? 8 : m === 'run' ? 5 : 8);
      else if (m === 'air') p = [4, 34, 0, 70, 66, 20, 130, -30, -80, 50, -30, 0];
      else if (m === 'sp_up') p = f.y > 0 || t < 5 ? (t < 5 ? [0, 40, 0, -10, 70, 50, 130, 30, -50, 70, -20, 0] : [2, -10, -16, 168, 178, 10, 60, -14, -40, 60, -40, 0]) : [0, 34, 10, 20, 40, 40, 70, 20, -60, 80, -10, 0];
      else if (m === 'sp_down') p = t < 50 ? (Math.floor(t / 3) % 2 ? J1 : J2) : BIG;
      else if (m === 'sp_hold') p = q([-10, -12, 0, -88, -20, 66, 130, -4, -50, 30, -20, 0], [14, 44, -10, 96, 92, -50, 20, -58, -80, 56, 6, 0], 12);
    } else if (c === 'heavy') {
      if (m === 'a1') p = q(WIND, [6, 18, 0, 84, 96, -20, 50, -34, -50, 36, 8, 0], 9); else if (m === 'a2') p = q([-4, -4, 0, 20, 80, -60, 10, -14, -40, 26, 0, 0], [7, 20, 0, -20, 40, 90, 96, -34, -50, 38, 8, 0], 9);
      else if (m === 'a3') p = q(AXE0, AXE, 13); else if (m === 'air') p = [0, 10, 0, 100, 120, 110, 130, -10, -30, 10, -10, 62];
      else if (m === 'run' || m === 'sp_tap') { p = [6, 46, -20, 30, 130, 60, 140, 0, 0, 0, 0, 0]; if (t < 36) legs(p, t * 0.42, 46, 50, 16); else { p[7] = -30; p[8] = -56; p[9] = 40; p[10] = 6; } }
      else if (m === 'sp_down') p = q([-2, -12, -10, 150, 170, 160, 176, 88, 20, -4, -10, 0], [0, 46, 0, 20, 10, 40, 30, 40, -40, 60, -10, 0], 16);
      else p = q([-4, -6, 0, 30, 60, 50, 80, -14, -40, 26, 0, 0], [10, 34, 0, 86, 92, 92, 98, -38, -60, 44, 6, 0], 9);
    } else if (c === 'archer') {
      if (m === 'a1' || m === 'a2') p = q(KICK0, KICK, 5); else if (m === 'a3') p = q(KICK0, KICKH, 8); else if (m === 'run') p = [4, -30, 10, -40, 10, 40, 80, 88, 84, 40, -40, 0];
      else if (m === 'air') { p = q([0, 14, 0, -60, 84, 64, 64, -10, -70, 50, -30, 0], [0, 14, 0, -70, 40, 64, 64, -10, -70, 50, -30, 0], 9); }
      else if (m === 'sp_down') { p = t < 26 ? [0, 0, 0, 40, 60, 60, 80, 70, 40, 90, 60, 0] : idle.slice(); p[11] = t < 28 ? -t / 28 * 360 : 0; snap = true; }
      else if (m === 'sp_up') p = q([0, -16, -14, -40, 140, 142, 142, -26, -40, 30, 6, 0], [0, -14, -14, -60, 80, 142, 142, -26, -40, 30, 6, 0], 20);
      else p = q(BOW, LOOSE, m === 'sp_hold' ? 22 : 14);
    } else {
      if (m === 'a1') p = q(idle, J2, 4); else if (m === 'a2') p = q(idle, J1, 4); else if (m === 'a3' || m === 'run') p = q(PALM0, PALM, 7); else if (m === 'air') p = [0, -20, 0, -30, 30, 40, 80, 84, 70, 40, -30, 0];
      else if (m === 'sp_tap') p = q(PALM0, PALM, 12); else if (m === 'sp_hold') p = q(PALM0, [0, -8, -12, 138, 158, 146, 166, -12, -22, 16, 4, 0], 14); else p = q([0, 26, 10, 20, 20, 40, 30, 0, -50, 50, -20, 0], UPW, 11);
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
let paint = null; // colour override for flashes and ice
const C = c => paint ? paint(c) : c;
function limb(x, pts, r, col, face, edge) {
  x.lineCap = x.lineJoin = 'round';
  const go = (ox, oy) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0] + ox, p[1] + oy) : x.moveTo(p[0] + ox, p[1] + oy)); x.stroke(); };
  if (edge !== 0) { x.strokeStyle = INK; x.lineWidth = r * 2 + 4; go(0, 0); if (edge === 1) return; }
  col = C(col); x.strokeStyle = col; x.lineWidth = r * 2; go(0, 0);
  x.strokeStyle = mix(col, '#1d1440', 0.28); x.lineWidth = r * 0.75; go(r * 0.5 * face, r * 0.52);
  x.strokeStyle = mix(col, '#fff6d8', 0.42); x.lineWidth = r * 0.42; go(-r * 0.46 * face, -r * 0.42);
}
function blob(x, X, Y, rx, ry, col, face) {
  x.fillStyle = INK; x.beginPath(); x.ellipse(X, Y, rx + 2, ry + 2, 0, 0, 7); x.fill(); col = C(col);
  x.fillStyle = mix(col, '#1d1440', 0.26); x.beginPath(); x.ellipse(X, Y, rx, ry, 0, 0, 7); x.fill();
  x.fillStyle = col; x.beginPath(); x.ellipse(X - rx * 0.13 * face, Y - ry * 0.13, rx * 0.86, ry * 0.86, 0, 0, 7); x.fill();
  x.fillStyle = mix(col, '#fff6d8', 0.5); x.beginPath(); x.ellipse(X - rx * 0.4 * face, Y - ry * 0.42, rx * 0.26, ry * 0.2, -0.6 * face, 0, 7); x.fill();
}
function poly(x, pts, col, w) { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = w || 3.4; x.stroke(); x.fillStyle = C(col); x.fill(); }
function head(x, cls, L, face, mood, tail) { // drawn around 0,0, facing right
  const r = L.hd, sk = L.skin;
  if (cls === 'archer') { const s = clamp(tail || 0, -60, 60) * RAD; limb(x, [[-10, -5], [-19 - Math.cos(s) * 5, -1 - S2(s) * 10], [-25 - Math.cos(s) * 7, 13 - S2(s) * 24]], 4.6, '#8c3420', face); }
  if (cls === 'mage') blob(x, -2, 1, r + 3.4, r + 2.6, '#dff3ff', face);
  blob(x, 0, 0, r, r * 0.98, sk, face);
  x.fillStyle = INK; const e = mood;
  if (e === 'x') { x.strokeStyle = INK; x.lineWidth = 2; for (const q of [3, 10]) { x.beginPath(); x.moveTo(q - 2.4, -3.4); x.lineTo(q + 2.4, 1.4); x.moveTo(q + 2.4, -3.4); x.lineTo(q - 2.4, 1.4); x.stroke(); } }
  else if (e === 'o') { x.strokeStyle = INK; x.lineWidth = 1.7; for (const q of [3, 10]) { x.beginPath(); x.moveTo(q - 2.6, -3.6); x.lineTo(q + 1.4, -1); x.lineTo(q - 2.6, 1.6); x.stroke(); } }
  else {
    for (const q of [[3, 3.3], [10, 2.8]]) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(q[0], -1, q[1], 4.2, 0, 0, 7); x.fill(); x.fillStyle = INK; x.beginPath(); x.ellipse(q[0] + 1, -0.6, 1.8, 2.6, 0, 0, 7); x.fill(); }
    x.strokeStyle = INK; x.lineWidth = 2.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(-0.6, -8); x.lineTo(5.4, -5.8); x.moveTo(8.4, -5.8); x.lineTo(12.6, -7.6); x.stroke();
  }
  x.strokeStyle = INK; x.lineWidth = 1.8; x.beginPath(); x.moveTo(5, 7.4); x.quadraticCurveTo(8, e === 'x' || e === 'o' ? 5.6 : 8.6, 10.6, 6.8); x.stroke();
  if (cls === 'boxer') { poly(x, [[-13, -4], [-14, -17], [-4, -20], [10, -19], [13, -8], [2, -10]], '#241c2e'); limb(x, [[-12.6, -6.6], [0, -10.4], [12.4, -7.2]], 2, '#ffd23f', face); }
  if (cls === 'heavy') { poly(x, [[-13, 0], [-9, 5], [1, 5], [6, 3.4], [13.4, 4.6], [12, 14], [3, 20], [-7, 16]], '#6d3a22'); x.fillStyle = C('#8f5232'); x.beginPath(); x.ellipse(3, 9, 6, 2.6, 0, 0, 7); x.fill(); x.fillStyle = INK; x.fillRect(4, 8, 6, 1.8); blob(x, -9, 0, 3, 3.6, sk, face); }
  if (cls === 'archer') { poly(x, [[-13.6, 4], [-14.6, -6], [-8, -15], [3, -16], [12.6, -9], [13.4, -4.6], [5, -8.8], [-3, -7], [-7, 3]], '#8c3420'); limb(x, [[-13, -5.4], [-1, -10.4], [12.6, -7.4]], 1.8, '#ffe9c2', face); }
  if (cls === 'mage') { poly(x, [[-15.4, 6], [-16, -5], [-9, -16.4], [4, -17.4], [13.6, -9.6], [13.8, -3.2], [7, -8.6], [0, -5.6], [-6, -1], [-8, 9]], '#dff3ff'); }
}
function figure(x, cls, p, o) { // origin = the floor point under the fighter
  const L = LOOK[cls], face = o.face, v = a => [S2(a * RAD), Math.cos(a * RAD)], add = (q, a, l) => { const d = v(a); return [q[0] + d[0] * l, q[1] + d[1] * l]; };
  const hip = [p[0], 0], tl = p[1] * RAD, neck = [hip[0] + S2(tl) * L.to, -Math.cos(tl) * L.to];
  const nS = [neck[0] - L.chest * 0.34, neck[1] + 5], fS = [neck[0] + L.chest * 0.4, neck[1] + 5];
  const nE = add(nS, p[3], L.ua), nH = add(nE, p[4], L.fa), fE = add(fS, p[5], L.ua), fH = add(fE, p[6], L.fa);
  const nHip = [hip[0] - L.hip * 0.36, 1], fHip = [hip[0] + L.hip * 0.36, 1];
  const nK = add(nHip, p[7], L.th), nF = add(nK, p[8], L.sh), fK = add(fHip, p[9], L.th), fF = add(fK, p[10], L.sh);
  const hA = tl * 0.5 + p[2] * RAD, hC = [neck[0] + S2(hA) * (L.hd * 0.92), neck[1] - Math.cos(hA) * (L.hd * 0.92)];
  const R = p[11] * RAD, cr = Math.cos(R), sr = S2(R), cy = -L.to * 0.4, all = [nH, nE, nK, nF, fH, fE, fK, fF, hC, neck, hip, nS, fS, nHip, fHip];
  for (const q of new Set(all)) { const X = q[0], Y = q[1] - cy; q[0] = X * cr - Y * sr; q[1] = X * sr + Y * cr + cy; }
  let low = -1e9; const see = (q, r) => { low = Math.max(low, q[1] + r); };
  if (o.air) low = (L.th + L.sh) * 0.93 + L.leg; else { see(nF, L.leg); see(fF, L.leg); see(nK, L.leg); see(fK, L.leg); see(hip, L.hip); see(neck, L.chest); see(hC, L.hd); }
  x.save(); x.scale(o.size * face, o.size); x.translate(0, -low);
  if (o.flash) paint = c => mix(c, '#ffffff', 0.78); else if (o.frozen) paint = c => mix(c, '#a6e8ff', 0.62); else if (o.grey) paint = c => mix(c, '#6d6684', 0.45);
  const sf = face;
  const leg = (h, k, f2, far) => { const lo = far ? mix(L.low, '#1d1440', 0.3) : L.low; limb(x, [h, k, f2], L.leg, cls === 'boxer' ? L.skin : lo, sf); if (cls === 'boxer') { const m = [lerp(h[0], k[0], .72), lerp(h[1], k[1], .72)]; limb(x, [h, m], L.leg + 1.4, far ? mix(L.low, '#1d1440', .3) : L.low, sf); }
    const d = Math.atan2(f2[1] - k[1], f2[0] - k[0]) - Math.PI / 2, b1 = [lerp(k[0], f2[0], .62), lerp(k[1], f2[1], .62)]; const toe = [f2[0] + Math.cos(d) * 6.4, f2[1] + S2(d) * 6.4 + 1]; limb(x, [b1, f2, toe], L.leg * 0.92, far ? mix(L.boot, '#1d1440', .25) : L.boot, sf); };
  const arm = (s, e, h, far) => { const sl = cls === 'mage' || cls === 'archer'; limb(x, [s, e, h], L.arm, sl ? (far ? mix(L.top, '#1d1440', .3) : L.top) : (far ? mix(L.skin, '#1d1440', .22) : L.skin), sf);
    if (cls === 'mage') { const c2 = [lerp(e[0], h[0], .8), lerp(e[1], h[1], .8)]; limb(x, [[lerp(e[0], h[0], .55), lerp(e[1], h[1], .55)], c2], L.arm + 1.6, '#f2fbff', sf); }
    if (cls === 'heavy') limb(x, [[lerp(e[0], h[0], .5), lerp(e[1], h[1], .5)], [lerp(e[0], h[0], .72), lerp(e[1], h[1], .72)]], L.arm + .6, '#3a2a4d', sf);
    if (cls === 'boxer') limb(x, [[lerp(e[0], h[0], .62), lerp(e[1], h[1], .62)], h], 6.4, '#fff6e4', sf);
    blob(x, h[0], h[1], L.hr, L.hr * .95, far ? mix(L.hand, '#1d1440', .2) : L.hand, sf); };
  if (cls === 'archer') { const q = [neck[0] - 9, neck[1] + 1], w = [hip[0] - 10, hip[1] - 8]; limb(x, [q, w], 5, '#a5673a', sf); x.strokeStyle = '#ffe9c2'; x.lineWidth = 2; for (const i of [-3, 1, 4]) { x.beginPath(); x.moveTo(q[0] + i, q[1] - 3); x.lineTo(q[0] + i - 3, q[1] - 12); x.stroke(); } }
  arm(fS, fE, fH, true);
  if (cls === 'archer') { // bow in the far hand
    const a = p[6] * RAD, dx = S2(a), dy = Math.cos(a), rx = dx * cr - dy * sr, ry = dx * sr + dy * cr, nx = -ry, ny = rx, b = 23, t1 = [fH[0] + nx * b - rx * 7, fH[1] + ny * b - ry * 7], t2 = [fH[0] - nx * b - rx * 7, fH[1] - ny * b - ry * 7];
    x.strokeStyle = '#fff6e0'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(...t1); if (o.draw) x.lineTo(...nH); x.lineTo(...t2); x.stroke();
    for (const [w, c2] of [[6.4, INK], [3.4, C('#b9722f')]]) { x.strokeStyle = c2; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(...t1); x.quadraticCurveTo(fH[0] + rx * 8, fH[1] + ry * 8, ...t2); x.stroke(); }
    if (o.draw) { x.strokeStyle = o.draw > 1 ? '#fff3a8' : '#ffe9c2'; x.lineWidth = o.draw > 1 ? 3.6 : 2.2; x.beginPath(); x.moveTo(...nH); x.lineTo(fH[0] + rx * 12, fH[1] + ry * 12); x.stroke(); }
  }
  leg(fHip, fK, fF, true); leg(nHip, nK, nF, false);
  // body: tapered from hips to chest
  const ux = neck[0] - hip[0], uy = neck[1] - hip[1], ul = Math.hypot(ux, uy) || 1, px = -uy / ul, py = ux / ul, ch = [neck[0] - ux / ul * 5, neck[1] - uy / ul * 5];
  const bd = (g, col) => { const a = L.hip + g, b = L.chest + g; x.fillStyle = col; x.beginPath(); x.arc(hip[0], hip[1] - 1, a, 0, 7); x.fill(); x.beginPath(); x.arc(ch[0], ch[1], b * .92, 0, 7); x.fill(); x.beginPath(); x.moveTo(hip[0] - px * a, hip[1] - py * a); x.lineTo(ch[0] - px * b * .92, ch[1] - py * b * .92); x.lineTo(ch[0] + px * b * .92, ch[1] + py * b * .92); x.lineTo(hip[0] + px * a, hip[1] + py * a); x.fill(); };
  bd(2, INK); const tc = C(L.top); bd(0, mix(tc, '#1d1440', .22)); x.save(); x.translate(-1.8, -1.8); bd(-2.4, tc); x.restore();
  if (cls === 'boxer') { limb(x, [[hip[0] - 8, hip[1] - 2], [hip[0] + 8, hip[1] - 2]], 3.4, '#ffd23f', sf); }
  if (cls === 'heavy') { x.save(); x.translate(ch[0] * .4, ch[1] * .42); x.fillStyle = C('#ffc65a'); x.beginPath(); x.ellipse(5, 3, 11, 13, 0, 0, 7); x.fill(); x.restore(); limb(x, [[hip[0] - 15, hip[1] - 2], [hip[0] + 15, hip[1] - 2]], 3.6, '#3a2a4d', sf); x.fillStyle = C('#ffe9c2'); x.beginPath(); x.arc(hip[0] + 6, hip[1] - 2, 4.6, 0, 7); x.fill(); limb(x, [[ch[0] - 9, ch[1] - 13], [ch[0] - 5, ch[1] - 2]], 3, '#f2a31b', sf); }
  if (cls === 'archer') { limb(x, [[ch[0] - 8, ch[1] - 6], [hip[0] + 7, hip[1] - 8]], 2, '#a5673a', sf); limb(x, [[hip[0] - 7, hip[1] - 2], [hip[0] + 7, hip[1] - 2]], 2.6, '#ffe9c2', sf); limb(x, [[neck[0] - 7, neck[1] - 1], [neck[0] + 7, neck[1] - 1]], 3.4, '#ffe9c2', sf); }
  if (cls === 'mage') { const mx = (nK[0] + fK[0]) / 2, my = (nK[1] + fK[1]) / 2, dx = mx - hip[0], dy = my - hip[1], dl = Math.hypot(dx, dy) || 1, qx = -dy / dl, qy = dx / dl, e = 1.22, wv = clamp((o.tail || 0) * .1, -7, 7), E = [hip[0] + dx * e + wv, hip[1] + dy * e];
    poly(x, [[hip[0] + qx * 10, hip[1] + qy * 10], [E[0] + qx * 19, E[1] + qy * 19], [E[0], E[1] + 3], [E[0] - qx * 19, E[1] - qy * 19], [hip[0] - qx * 10, hip[1] - qy * 10]], L.top); limb(x, [[E[0] + qx * 18, E[1] + qy * 18], [E[0], E[1] + 2.4], [E[0] - qx * 18, E[1] - qy * 18]], 2.6, '#f2fbff', sf); limb(x, [[hip[0] - 8, hip[1] - 2], [hip[0] + 8, hip[1] - 2]], 2.4, '#93e6ff', sf); limb(x, [[neck[0] - 9, neck[1] + 1], [neck[0] + 9, neck[1] + 1]], 4.6, '#f2fbff', sf); }
  x.save(); x.translate(hC[0], hC[1]); x.rotate(hA + R); head(x, cls, L, sf, o.mood, o.tail); x.restore();
  arm(nS, nE, nH, false); paint = null; x.restore();
  const w = q => [q[0] * o.size * face, (q[1] - low) * o.size]; return { near: w(nH), far: w(fH), head: w(hC) };
}

/* ---------- the rooftop ---------- */
let BG = null, view = { w: 640, h: 360, s: 2, oy: 0 }, cam = { x: 0, shake: 0 }, fx = [], calm = false;
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
function layer(w, h, s, draw) { const c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const x = c.getContext('2d'); x.scale(s, s); draw(x); return { c, w, h }; }
function build() {
  const s = Math.min(2, view.s), H = view.h, oy = view.oy, vw = view.w, r = rng(77);
  const P = { sky: .12, mid: .42 }, horizon = FY + oy - 12;
  BG = { P };
  BG.sky = layer(vw + (SW - vw) * P.sky + 2, H, s, x => {
    const g = x.createLinearGradient(0, 0, 0, horizon); g.addColorStop(0, '#2b7f96'); g.addColorStop(.45, '#8fc0ae'); g.addColorStop(.75, '#fbd08a'); g.addColorStop(1, '#f78f62'); x.fillStyle = g; x.fillRect(0, 0, 2000, H);
    x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(170, horizon - 52, 34, 0, 7); x.fill(); x.globalAlpha = .28; x.beginPath(); x.arc(170, horizon - 52, 52, 0, 7); x.fill(); x.globalAlpha = 1;
    x.fillStyle = '#ffe7bd'; for (const [a, b, c2] of [[320, 58, 70], [368, 50, 46], [560, 82, 90], [620, 74, 52], [60, 88, 60], [800, 60, 80]]) { x.beginPath(); x.ellipse(a, b + oy * .6, c2, 7, 0, 0, 7); x.fill(); }
    let X = -10; while (X < 1000) { const w = 20 + r() * 34, h = 30 + r() * 62; x.fillStyle = r() < .5 ? '#d98a78' : '#cf7f78'; x.fillRect(X, horizon - h, w, h + 20); if (r() < .3) x.fillRect(X + w / 2 - 1, horizon - h - 14, 2, 14); X += w * .9; }
  });
  BG.mid = layer(vw + (SW - vw) * P.mid + 2, H, s, x => {
    let X = -20, i = 0; const cols = ['#4d6f86', '#6a5a7f', '#3f6a77', '#7a5a74', '#56567c'];
    while (X < 1200) { const w = 74 + r() * 62, h = 56 + r() * 66, c = cols[i++ % cols.length], y = horizon - h + 6; if (r() < .22) { X += 40; }
      x.fillStyle = c; x.fillRect(X, y, w, h + 30); x.fillStyle = mix(c, '#ffd9a0', .3); x.fillRect(X, y, 7, h + 30); x.fillStyle = mix(c, '#1d1440', .3); x.fillRect(X + w - 14, y, 14, h + 30); x.fillStyle = mix(c, '#fff0cf', .35); x.fillRect(X - 3, y - 4, w + 6, 5);
      for (let a = X + 14; a < X + w - 22; a += 15) for (let b = y + 10; b < horizon; b += 17) { const q = r(); x.fillStyle = q < .34 ? '#ffdf8e' : q < .45 ? '#ffb35c' : mix(c, '#1d1440', .38); x.fillRect(a, b, 8.5, 9.5); if (r() < .16) { x.fillStyle = '#d9d4c8'; x.fillRect(a - 1, b + 10, 10, 4); } }
      if (r() < .55) { const tx = X + w * .3; x.fillStyle = '#8a4f3d'; x.fillRect(tx, y - 25, 24, 18); x.fillStyle = '#b8694b'; x.fillRect(tx, y - 25, 9, 18); x.fillStyle = '#5a3440'; x.beginPath(); x.moveTo(tx - 3, y - 25); x.lineTo(tx + 12, y - 34); x.lineTo(tx + 27, y - 25); x.fill(); x.fillRect(tx + 2, y - 7, 3, 5); x.fillRect(tx + 19, y - 7, 3, 5); }
      X += w + 4; }
    const sign = (X2, y, w, h, bg, fg, t, up) => { x.fillStyle = INK; x.fillRect(X2 - 2, y - 2, w + 4, h + 4); x.fillStyle = bg; x.fillRect(X2, y, w, h); x.strokeStyle = fg; x.lineWidth = 1.2; x.strokeRect(X2 + 2.5, y + 2.5, w - 5, h - 5); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '15px "Dela Gothic One", Impact, sans-serif'; if (up) [...t].forEach((c, j) => x.fillText(c, X2 + w / 2, y + 13 + j * 15)); else x.fillText(t, X2 + w / 2, y + h / 2 + 1); };
    sign(214, horizon - 104, 22, 84, '#d92f3a', '#fff0cf', 'HOTEL', 1); sign(452, horizon - 78, 92, 24, '#ffd23f', '#a3202c', 'NOODLES'); sign(700, horizon - 92, 22, 54, '#1c8f86', '#fff0cf', 'TEA', 1); sign(905, horizon - 84, 80, 24, '#f5efe2', '#1c6f86', 'LAUNDRY');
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
    x.strokeStyle = 'rgba(34,26,51,.25)'; x.lineWidth = 1.2; for (let i = 0; i < 13; i++) { let a = r() * W, b = f + r() * D; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 4; j++) { a += (r() - .3) * 24; b += (r() - .4) * 9; x.lineTo(a, b); } x.stroke(); }
    // things along the back
    const post = X => { x.fillStyle = INK; x.fillRect(X - 4, f - 118, 8, 116); x.fillStyle = '#6d7f8c'; x.fillRect(X - 2, f - 116, 4, 112); };
    for (const [X, q] of [[84, 1], [W - 84, -1]]) { post(X); x.fillStyle = INK; x.fillRect(X + (q > 0 ? 2 : -22), f - 146, 20, 44); x.fillStyle = '#f5efe2'; x.fillRect(X + (q > 0 ? 4 : -20), f - 144, 16, 40); x.fillStyle = '#d92f3a'; x.fillRect(X + (q > 0 ? 18 : -36), f - 112, 18, 4); }
    const line = (a, b, cloth) => { x.strokeStyle = INK; x.lineWidth = 4; for (const q of [a, b]) { x.beginPath(); x.moveTo(q, f - 48); x.lineTo(q, f - 112); x.stroke(); } x.lineWidth = 1.4; x.beginPath(); x.moveTo(a, f - 108); x.quadraticCurveTo((a + b) / 2, f - 100, b, f - 108); x.stroke(); let X = a + 12; for (const [w, h, c] of cloth) { const y = f - 105 + S2((X - a) / (b - a) * Math.PI) * 3.5; x.fillStyle = INK; x.fillRect(X - 1.5, y - 1.5, w + 3, h + 3); x.fillStyle = c; x.fillRect(X, y, w, h); x.fillStyle = 'rgba(30,20,64,.18)'; x.fillRect(X + w * .7, y, w * .3, h); X += w + 7; } };
    line(236, 424, [[30, 34, '#f5efe2'], [22, 26, '#ff8a5c'], [40, 40, '#6fc3cf'], [20, 30, '#ffd23f'], [22, 22, '#f5efe2']]); line(1010, 1186, [[36, 40, '#d9606b'], [24, 28, '#f5efe2'], [22, 24, '#7fae6a'], [38, 36, '#ffe0a3']]);
    const unit = (X, w, h) => { x.fillStyle = 'rgba(34,26,51,.3)'; x.fillRect(X - 3, f - 7, w + 12, 6); x.fillStyle = INK; x.fillRect(X - 2, f - h - 4, w + 4, h + 3); x.fillStyle = '#d6cfc4'; x.fillRect(X, f - h - 2, w, h - 1); x.fillStyle = '#efe9dc'; x.fillRect(X, f - h - 2, w, 5); x.fillStyle = '#8d8a94'; x.beginPath(); x.arc(X + w * .4, f - h / 2, h * .34, 0, 7); x.fill(); x.strokeStyle = '#d6cfc4'; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(X + w * .4 - h * .3, f - h / 2 - 8 + i * 5); x.lineTo(X + w * .4 + h * .3, f - h / 2 - 8 + i * 5); x.stroke(); } };
    unit(520, 48, 34); unit(578, 48, 34); unit(868, 54, 38);
    for (const X of [470, 482, 958, 1246, 1260]) { x.fillStyle = INK; x.fillRect(X - 7, f - 20, 14, 17); x.fillStyle = '#b8633f'; x.fillRect(X - 5, f - 18, 10, 13); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#3f8f58' : '#5bb06a'; x.beginPath(); x.ellipse(X + (i - 2.5) * 3.4, f - 26 - (i % 3) * 4, 3.4, 8, (i - 2.5) * .3, 0, 7); x.fill(); } }
    for (const q of [0, 1]) { // stair huts closing off both ends
      const L = q ? W + 4 : -M, w = M - 4, top = f - 74, lip = bot - 62; x.fillStyle = 'rgba(34,26,51,.3)'; x.fillRect(q ? L - 12 : L + w, f - 8, 12, bot - f + 8); x.fillStyle = INK; x.fillRect(L - 2, top - 2, w + 4, bot - top + 4); x.fillStyle = '#c98f6d'; x.fillRect(L, top, w, lip - top); x.fillStyle = '#f0c896'; x.fillRect(q ? L : L + w - 7, top, 7, lip - top); x.fillRect(L, lip - 7, w, 7);
      x.fillStyle = '#7d4d50'; x.fillRect(L, lip, w, bot - lip); for (let b = 0; b < 5; b++) for (let a = L; a < L + w; a += 24) { x.fillStyle = r() < .5 ? '#734548' : '#8a5753'; x.fillRect(Math.max(L, a + (b % 2) * 12), lip + 2 + b * 12, Math.min(22, L + w - a - (b % 2) * 12), 10); }
      const cx = L + w / 2; x.fillStyle = INK; x.fillRect(cx - 26, top + 22, 52, 44); x.fillStyle = '#d6cfc4'; x.fillRect(cx - 23, top + 25, 46, 38); x.fillStyle = '#8d8a94'; for (let i = 0; i < 5; i++) x.fillRect(cx - 19, top + 30 + i * 6.4, 38, 3); }
    // near wall: a quiet, dark place for thumbs
    x.fillStyle = 'rgba(34,26,51,.22)'; x.fillRect(-M, bot - 6, SW, 6); x.fillStyle = '#f0c896'; x.fillRect(-M, bot, SW, 9); x.fillStyle = '#b98764'; x.fillRect(-M, bot + 9, SW, 3); x.fillStyle = '#3b2947'; x.fillRect(-M, bot + 12, SW, H);
    for (let b = 0; bot + 14 + b * 15 < H; b++) for (let a = -M - 20; a < W + M; a += 40) { x.fillStyle = r() < .5 ? '#453150' : '#40304e'; x.fillRect(a + (b % 2) * 20, bot + 14 + b * 15, 38, 13); }
  });
}
function put(x, L, sx) { x.drawImage(L.c, 0, 0, L.c.width, L.c.height, -sx, 0, L.w, L.h); }

/* ---------- effects ---------- */
function add(o) { if (fx.length < 240) fx.push(Object.assign({ t: 0, life: 20, x: 0, y: 0, z: 0, vx: 0, vy: 0, r: 10 }, o)); }
const puff = (x, z, n, v, c) => { for (let i = 0; i < n; i++) add({ k: 'dust', x: x + (Math.random() - .5) * 20, z, y: 3, vx: (Math.random() - .5) * v, vy: Math.random() * v * .4, life: 18 + Math.random() * 12, r: 5 + Math.random() * 6, c: c || '#e9d8c0' }); };
const shards = (x, y, z, n) => { for (let i = 0; i < n; i++) add({ k: 'shard', x, y, z, vx: (Math.random() - .5) * 8, vy: Math.random() * 6 + 1, g: .35, life: 30, r: 3 + Math.random() * 5, a: Math.random() * 6 }); };
function event(e, S) {
  const h = (big) => { if (!calm) cam.shake = Math.max(cam.shake, big); };
  if (e.k === 'hit') { add({ k: 'star', x: e.x, y: e.y, z: e.z + .5, life: e.big ? 15 : 10, r: e.big ? 34 : 20, c: e.ice ? '#bff0ff' : '#ffd23f', a: Math.random() * 6 }); if (e.big) { h(e.ko ? 9 : 5); for (let i = 0; i < 6; i++) add({ k: 'line', x: e.x, y: e.y, z: e.z, vx: e.dir * (3 + Math.random() * 7), vy: (Math.random() - .4) * 7, life: 12, c: '#fff6d8' }); } }
  if (e.k === 'block') add({ k: 'ring', x: e.x, y: e.y, z: e.z, r: 20, life: 11, c: '#ffffff' });
  if (e.k === 'armour') add({ k: 'star', x: e.x, y: e.y, z: e.z, r: 13, life: 9, c: '#ffffff', a: 1 });
  if (e.k === 'break') { add({ k: 'text', x: e.x, y: 112, z: e.z, s: 'Guard broken', life: 46, c: '#ff6b5e' }); h(4); }
  if (e.k === 'dizzy') add({ k: 'ring', x: e.x, y: 100, z: e.z, r: 16, life: 14, c: '#ffd23f' });
  if (e.k === 'land') { puff(e.x, e.z, e.big ? 8 : 4, e.big ? 5 : 3); if (e.big) h(2.5); }
  if (e.k === 'jump' || e.k === 'step') puff(e.x, e.z, 3, 2.4);
  if (e.k === 'quake') { add({ k: 'wave', x: e.x, z: e.z, r: e.r, life: 22 }); puff(e.x, e.z, 16, 11); h(8); }
  if (e.k === 'freeze') { shards(e.x, 50, e.z, 6); } if (e.k === 'shatter') { shards(e.x, e.y, e.z, 14); h(4); } if (e.k === 'chip') shards(e.x, e.y, e.z, 5);
  if (e.k === 'spike') { shards(e.x, 12, e.z, 2); h(2); } if (e.k === 'drop') puff(e.x, e.z, 2, 2);
  if (e.k === 'ko') add({ k: 'ko', x: e.x, y: 84, z: e.z, life: 64 });
  if (e.k === 'special') { const f = S.f[e.id]; if (f.human) add({ k: 'text', x: e.x, y: 146, z: e.z, s: f.c.specials[e.key].name, life: 50, c: '#fff6d8', f }); }
}
function star(x, X, Y, r, c, a, n) { const p = []; for (let i = 0; i < n * 2; i++) { const q = a + i * Math.PI / n, R = i % 2 ? r * .42 : r * (i % 4 ? .8 : 1); p.push([X + Math.cos(q) * R, Y + S2(q) * R]); } x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = 4; x.stroke(); x.fillStyle = c; x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y, r * .3, 0, 7); x.fill(); }
function crystal(x, X, Y, w, h, lean, a) { x.globalAlpha = a; const t = X + lean; poly(x, [[X - w, Y], [X - w * .8, Y - h * .55], [t, Y - h], [X + w * .8, Y - h * .5], [X + w, Y]], '#7fd4f5', 3); x.fillStyle = '#d8f6ff'; x.beginPath(); x.moveTo(X - w * .7, Y - 2); x.lineTo(X - w * .6, Y - h * .52); x.lineTo(t, Y - h + 3); x.lineTo(X - w * .05, Y - 2); x.fill(); x.fillStyle = '#4fa9da'; x.beginPath(); x.moveTo(X + w * .45, Y - 2); x.lineTo(X + w * .5, Y - h * .48); x.lineTo(X + w * .82, Y - h * .42); x.lineTo(X + w * .85, Y - 2); x.fill(); x.globalAlpha = 1; }
function iceblock(x, k) { const w = 32 * k, h = 108 * k; x.globalAlpha = .55; poly(x, [[-w, 6], [-w - 5, -h * .45], [-w * .72, -h], [w * .3, -h - 9], [w * .95, -h * .86], [w + 5, -h * .3], [w * .92, 7]], '#8fdcfa', 4); x.globalAlpha = .75; x.fillStyle = '#e8fbff'; x.beginPath(); x.moveTo(-w + 4, 0); x.lineTo(-w, -h * .44); x.lineTo(-w * .66, -h + 6); x.lineTo(-w * .38, -h + 5); x.lineTo(-w * .62, -4); x.fill(); x.globalAlpha = .5; x.fillStyle = '#4fa9da'; x.beginPath(); x.moveTo(w * .5, 2); x.lineTo(w * .62, -h * .8); x.lineTo(w * .92, -h * .82); x.lineTo(w, -h * .3); x.lineTo(w * .88, 3); x.fill(); x.globalAlpha = 1; }
function label(x, s, X, Y, size, c, al) { x.font = size + 'px "Dela Gothic One", Impact, sans-serif'; x.textAlign = al || 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = size * .34; x.strokeText(s, X, Y); x.fillStyle = c; x.fillText(s, X, Y); }

/* ---------- one frame ---------- */
function resize(w, h, s) { view = { w, h, s, oy: Math.max(0, h - 360) * .45 }; build(); }
function reset(S) { fx = []; let q = 1; S.f.forEach(f => f.tint = f.human ? 0 : q++); const me = S.f.find(f => f.human) || S.f[0]; cam.x = clamp(me.x - view.w / 2, -M, W + M - view.w); cam.shake = 0; S.f.forEach(f => animate(f, 0)); }
function tick(S) {
  for (const f of S.f) if (f.hs <= 0) animate(f, S.t);
  let me = S.f.find(f => f.human); if (!me || me.st === 'ko') { const l = S.f.filter(f => f.st !== 'ko'); if (l.length) me = { x: l.reduce((a, f) => a + f.x, 0) / l.length, face: 0, vx: 0 }; }
  const want = clamp(me.x + (me.face || 0) * view.w * .11 + (me.vx || 0) * 10 - view.w / 2, -M, W + M - view.w); cam.x += (want - cam.x) * .07; cam.shake *= .86; if (cam.shake < .3) cam.shake = 0;
  for (const p of fx) { p.t++; p.x += p.vx; p.y += p.vy; if (p.g) p.vy -= p.g; if (p.k === 'dust') { p.vx *= .9; p.vy *= .9; } if (p.f) p.x = p.f.x; } fx = fx.filter(p => p.t < p.life);
}
function scene(x, S, T) {
  const cx = cam.x, oy = view.oy, sh = cam.shake, dx = sh ? (Math.random() - .5) * sh : 0, dy = sh ? (Math.random() - .5) * sh : 0, vw = view.w;
  put(x, BG.sky, (cx + M) * BG.P.sky); put(x, BG.mid, (cx + M) * BG.P.mid); x.save(); x.translate(dx, dy); put(x, BG.floor, cx + M);
  const X = v => v - cx, Y = (z, y) => FY + oy + z - y, on = (v, m) => v > cx - m && v < cx + vw + m;
  if (!S) { x.restore(); return; }
  for (const f of S.f) if (on(f.x, 60)) { // shadow and ring
    const k = 1 - clamp(f.y / 150, 0, .6), w = (f.st === 'down' || f.st === 'ko' ? 40 : 23) * f.c.size; x.fillStyle = 'rgba(28,18,52,.42)'; x.beginPath(); x.ellipse(X(f.x), Y(f.z, -1), w * k, 7 * k, 0, 0, 7); x.fill();
    if (f.human && f.st !== 'ko') { x.strokeStyle = PLAYER[0]; x.lineWidth = 2.6; x.beginPath(); x.ellipse(X(f.x), Y(f.z, -1), 27 * f.c.size, 9.4, 0, 0, 7); x.stroke(); }
  }
  for (const w of S.fields) {
    if (w.kind === 'rain') for (const d of w.drops) if (w.t < d.t + 26) { x.strokeStyle = 'rgba(217,47,58,.8)'; x.lineWidth = 1.8; if (w.t < d.t) { x.beginPath(); x.ellipse(X(d.x), Y(d.z, 0), 15, 6, 0, 0, 7); x.stroke(); } }
    if (w.kind === 'blizzard') { x.fillStyle = 'rgba(214,244,255,.34)'; x.beginPath(); x.ellipse(X(w.x), Y(w.z, 0), w.r, 38, 0, 0, 7); x.fill(); }
  }
  const items = S.f.map(f => ({ z: f.z + (f.st === 'held' ? -.1 : f.st === 'move' || f.st === 'hurl' ? 5 : f.human ? 2 : 0), f })).concat(S.shots.map(p => ({ z: p.z + .2, p })), S.fields.filter(w => w.kind === 'wall').map(w => ({ z: w.z, w })), ...S.fields.filter(w => w.kind === 'spikes').map(w => w.list.map(s => ({ z: w.z + .1, s, w }))));
  items.sort((a, b) => a.z - b.z);
  for (const it of items) {
    if (it.f) {
      const f = it.f; if (!on(f.x, 110)) continue; if (f.inv > 0 && f.st === 'free' && T % 6 < 3) x.globalAlpha = .55; if (f.st === 'ko') x.globalAlpha = clamp(1.6 - f.t / 150, .28, 1);
      const face = f.st === 'swing' ? (Math.cos(f.t * .42) < 0 ? -1 : 1) : f.st === 'held' && f.by && f.by.st === 'swing' ? (Math.cos(f.spin || 0) < 0 ? 1 : -1) : f.face;
      const jx = f.hs > 0 && f.flash > 0 ? (T % 2 ? 2 : -2) : 0;
      x.save(); x.translate(X(f.x) + jx, Y(f.z, f.y));
      const hand = figure(x, f.cls, f.v.p, { face, size: f.c.size, air: f.y > 2 && f.st !== 'fall' && f.st !== 'held', flash: f.flash > 1, frozen: f.st === 'frozen', grey: f.st === 'ko', tail: f.v.tail, mood: f.st === 'ko' || f.st === 'down' ? 'x' : ['hurt', 'fall', 'dizzy', 'frozen', 'held'].includes(f.st) ? 'o' : '', draw: f.cls === 'archer' && f.st === 'move' && /shoot|sp_tap|sp_up|sp_hold|air/.test(f.mk) && f.t < (f.mk === 'sp_hold' ? 22 : f.mk === 'sp_up' ? 20 : f.mk === 'air' ? 9 : 14) ? (f.mk === 'sp_hold' ? 2 : 1) : 0 });
      if (f.st === 'frozen') { const q = f.t > 60 && T % 4 < 2 ? 2 : 0; x.translate(q, 0); iceblock(x, f.c.size); }
      if (f.st === 'move') glow(x, f, hand, face);
      if (f.st === 'dizzy') for (let i = 0; i < 3; i++) { const a = T * .12 + i * 2.1; star(x, hand.head[0] + Math.cos(a) * 20, hand.head[1] - 20 + S2(a) * 6, 6, '#ffd23f', a, 5); }
      if (f.st === 'block') { x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3; x.beginPath(); x.ellipse(face * 26, -52, 9, 38, 0, face > 0 ? -1.3 : 1.84, face > 0 ? 1.3 : 4.44); x.stroke(); }
      x.restore(); x.globalAlpha = 1;
      if (f.human && f.st !== 'ko') { const y = Y(f.z, f.y) - 126 * f.c.size - S2(T * .1) * 2; poly(x, [[X(f.x) - 7, y], [X(f.x) + 7, y], [X(f.x), y + 9]], PLAYER[0], 3.4); }
      else if (f.st !== 'ko' && f.st !== 'held') { const y = Y(f.z, f.y) - 121 * f.c.size, w = 34; x.fillStyle = INK; x.fillRect(X(f.x) - w / 2 - 2, y - 2, w + 4, 8); x.fillStyle = '#7b2436'; x.fillRect(X(f.x) - w / 2, y, w * f.cap / f.max, 4); x.fillStyle = PLAYER[f.tint]; x.fillRect(X(f.x) - w / 2, y, w * clamp(f.hp / f.max, 0, 1), 4); }
    } else if (it.p) shot(x, it.p, X(it.p.x), Y(it.p.z, it.p.y), T);
    else if (it.s) { const a = it.w.t - it.s.t; if (a > 0) { const h = a < 6 ? a / 6 : a > 34 ? clamp(1 - (a - 34) / 14, 0, 1) : 1; if (h > 0) { crystal(x, X(it.s.x) - 9, Y(it.z, -4), 7, 40 * h, -6, 1); crystal(x, X(it.s.x) + 9, Y(it.z, -4), 7, 46 * h, 7, 1); crystal(x, X(it.s.x), Y(it.z, -6), 10, 70 * h, 2, 1); } } }
    else { const w = it.w, h = Math.min(1, w.t / 7) * clamp(w.life / 16, 0, 1); for (const [a, z, q, l] of [[-8, -26, 70, -4], [6, -14, 84, 3], [-6, 0, 78, -3], [8, 14, 66, 4], [-3, 26, 52, 0]]) crystal(x, X(w.x) + a, Y(w.z + z, 0), 12, q * h * (w.hp < 2 ? .7 : 1), l, .94); }
  }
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
    else if (p.k === 'shard') { x.save(); x.translate(px, Math.min(py, Y(p.z, 0))); x.rotate(p.a + p.t * .2); poly(x, [[-p.r, 0], [0, -p.r * .6], [p.r, 0], [0, p.r * .6]], '#bff0ff', 2); x.restore(); }
    else if (p.k === 'text') { x.globalAlpha = k > .7 ? (1 - k) / .3 : 1; label(x, p.s, clamp(px, 80, vw - 80), Math.max(56, py - k * 12), 13, p.c); x.globalAlpha = 1; }
    else if (p.k === 'ko') { const s = k < .12 ? k / .12 * 1.25 : k < .2 ? 1.25 - (k - .12) * 3 : 1; x.globalAlpha = k > .75 ? (1 - k) * 4 : 1; label(x, 'KO', clamp(px, 50, vw - 50), Math.max(90, py), 40 * s, '#ff5247'); x.globalAlpha = 1; }
  }
  x.restore();
  for (const f of S.f) if (!f.human && f.st !== 'ko' && (f.x < cx - 12 || f.x > cx + vw + 12)) { // who is off-screen
    const l = f.x < cx, ex = l ? 16 : vw - 16, y = clamp(Y(f.z, 50), 70, 240); x.save(); x.translate(ex, y); x.scale(l ? -1 : 1, 1); poly(x, [[-6, -9], [9, 0], [-6, 9]], PLAYER[f.tint], 3.6); x.restore();
  }
}
function arrow(x, X, Y, a, al, big) { x.save(); x.globalAlpha = al; x.translate(X, Y); x.rotate(a); x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = big ? 7 : 5; x.beginPath(); x.moveTo(-17, 0); x.lineTo(13, 0); x.stroke(); x.strokeStyle = big ? '#ffd23f' : '#ffe9c2'; x.lineWidth = big ? 4 : 2.4; x.beginPath(); x.moveTo(-17, 0); x.lineTo(13, 0); x.stroke(); poly(x, [[11, -4.5], [21, 0], [11, 4.5]], '#f5f7fa', 2.4); poly(x, [[-20, -5], [-10, 0], [-20, 5], [-15, 0]], '#d92f3a', 2); x.restore(); }
function shot(x, p, X, Y, T) {
  const d = Math.sign(p.vx) || 1;
  if (p.kind === 'arrow' || p.kind === 'power') { if (p.kind === 'power') { x.strokeStyle = 'rgba(255,226,120,.6)'; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(X - d * 78, Y); x.lineTo(X, Y); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 5; x.beginPath(); x.moveTo(X - d * 58, Y); x.lineTo(X, Y); x.stroke(); } arrow(x, X, Y, Math.atan2(-p.vy + p.vz * .6, p.vx), 1, p.kind === 'power'); }
  else if (p.kind === 'wave') { const k = 1 - p.t / 46; for (const [r, c, o] of [[24, INK, 0], [21, '#ff8a2b', 0], [16, '#ffd23f', 2], [9, '#fff6d8', 5]]) { x.fillStyle = c; x.beginPath(); x.ellipse(X + d * o, Y, r * .62 * (.7 + k * .3), r * (.7 + k * .3), 0, 0, 7); x.fill(); } x.strokeStyle = '#ffd23f'; x.lineWidth = 3; for (const y of [-12, 0, 12]) { x.beginPath(); x.moveTo(X - d * 18, Y + y); x.lineTo(X - d * (34 + (T * 7 + y) % 12), Y + y); x.stroke(); } }
  else { for (let i = 1; i < 5; i++) { x.fillStyle = 'rgba(191,240,255,' + (.5 - i * .1) + ')'; x.beginPath(); x.arc(X - d * i * 9, Y + S2(T * .3 + i) * 5, 9 - i * 1.4, 0, 7); x.fill(); } x.save(); x.translate(X, Y); x.rotate(T * .12 * d); poly(x, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const a = i * Math.PI / 6, r = i % 2 ? 9 : 18; return [Math.cos(a) * r, S2(a) * r]; }), '#7fd4f5', 3.4); x.fillStyle = '#e8fbff'; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); x.restore(); }
}
function glow(x, f, h, face) { // swooshes and charged hands
  const m = f.mk, t = f.t, c = f.cls, H = (c === 'boxer' && m === 'a1') || (c === 'heavy' && m === 'a2') || (c === 'mage' && m === 'a2') ? h.far : h.near;
  const arc = (col, w, len, y) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(H[0] - face * len, H[1] + (y || 0)); x.quadraticCurveTo(H[0] - face * len * .4, H[1] - 6 + (y || 0), H[0], H[1]); x.stroke(); };
  const hits = f.mv.hits && f.mv.hits.some(q => t >= q.a - 1 && t <= Math.min(q.b, q.a + 14) + 2);
  if (hits && !/air|sp_up|sp_down/.test(m) && c !== 'archer') { arc('rgba(255,246,216,.85)', 9, m[0] === 's' || m === 'a4' || m === 'run' ? 54 : 30); }
  if (c === 'boxer' && m === 'sp_down' && t < 52) for (let i = 0; i < 3; i++) { x.strokeStyle = 'rgba(255,246,216,.8)'; x.lineWidth = 4; const y = -46 - (t * 13 + i * 19) % 44; x.beginPath(); x.moveTo(face * 26, y); x.lineTo(face * (54 + (t * 5 + i * 9) % 16), y); x.stroke(); }
  if (c === 'boxer' && m === 'sp_up' && f.vy > -2 && t > 4) { x.strokeStyle = '#ff8a2b'; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(face * 34, -8); x.quadraticCurveTo(face * 48, -70, h.near[0], h.near[1]); x.stroke(); x.strokeStyle = '#ffe08a'; x.lineWidth = 5; x.stroke(); }
  if (c === 'boxer' && m === 'sp_hold' && t < 13) { x.fillStyle = 'rgba(255,170,60,' + t / 16 + ')'; x.beginPath(); x.arc(h.near[0], h.near[1], 8 + t, 0, 7); x.fill(); }
  if (c === 'mage' && m[0] === 's' && t < 22) for (const q of [h.near, h.far]) { x.fillStyle = 'rgba(191,240,255,.7)'; x.beginPath(); x.arc(q[0], q[1], 7 + t * .5, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(q[0], q[1], 4 + t * .15, 0, 7); x.fill(); }
  if (c === 'archer' && hits) { x.strokeStyle = 'rgba(255,246,216,.85)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.arc(face * 8, -44, 44, face > 0 ? -.5 : Math.PI + .5, face > 0 ? .75 : Math.PI - .75, face < 0); x.stroke(); }
}
function hud(x, S, pad, right) { // health and mana along the top
  const n = S.f.length, order = [...S.f].sort((a, b) => b.human - a.human || a.id - b.id), room = view.w - pad - right, gap = 7, w = Math.min(168, (room - gap * (n - 1)) / n);
  order.forEach((f, i) => {
    const X = pad + i * (w + gap), Y = 7, col = PLAYER[f.tint], dead = f.st === 'ko'; x.globalAlpha = dead ? .55 : 1;
    x.fillStyle = 'rgba(34,26,51,.86)'; x.beginPath(); x.roundRect(X, Y, w, 37, 7); x.fill(); x.fillStyle = f.human ? PLAYER[0] : mix(col, '#221a33', .25); x.beginPath(); x.roundRect(X + 2.5, Y + 2.5, 32, 32, 5); x.fill();
    x.save(); x.beginPath(); x.roundRect(X + 2.5, Y + 2.5, 32, 32, 5); x.clip(); x.translate(X + 18, Y + 23); x.scale(.86, .86); if (dead) paint = c => mix(c, '#6d6684', .6); head(x, f.cls, LOOK[f.cls], 1, dead ? 'x' : '', 0); paint = null; x.restore();
    const bx = X + 39, bw = w - 44; x.font = '700 10.5px "Barlow Semi Condensed", "Arial Narrow", sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff6e4'; x.fillText(f.human ? 'You' : f.name, bx, Y + 12); 
    x.fillStyle = '#4c3a5e'; x.fillRect(bx, Y + 16, bw, 9); x.fillStyle = '#8f2a3a'; x.fillRect(bx, Y + 16, bw * clamp(f.cap / f.max, 0, 1), 9); x.fillStyle = f.hp / f.max < .28 ? '#ff5247' : '#7ddc6a'; x.fillRect(bx, Y + 16, bw * clamp(f.hp / f.max, 0, 1), 9);
    x.fillStyle = '#4c3a5e'; x.fillRect(bx, Y + 28, bw, 5); x.fillStyle = '#5cc8ff'; x.fillRect(bx, Y + 28, bw * f.mp / 500, 5); x.globalAlpha = 1;
  });
}
function portrait(x, cls, X, Y, size, T, pose) { x.fillStyle = 'rgba(28,18,52,.35)'; x.beginPath(); x.ellipse(X, Y + 1, 27 * size, 6.5 * size, 0, 0, 7); x.fill(); x.save(); x.translate(X, Y); const p = (pose || IDLE[cls]).slice(), b = S2(T * .07 + cls.length); p[1] += b * 2; p[3] += b * 4; p[5] -= b * 4; p[7] -= 2 + b * 2; p[8] -= 6 + b * 5; p[9] += 2 + b * 2; figure(x, cls, p, { face: 1, size: size * RULES.CLASSES[cls].size, tail: b * 6 }); x.restore(); }
root.PICTURE = { resize, reset, tick, scene, hud, event, portrait, label, poly, PLAYER, INK, mix, cam, get view() { return view; }, set calm(v) { calm = v; } };
})(globalThis);
