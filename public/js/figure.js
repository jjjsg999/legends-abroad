// figure.js: the fighters' bodies. A body is a skeleton of joints, a pose is 12 numbers,
// and each body part is either drawn by code (the stand-in look) or painted (public/art/<fighter>/).
// Painted parts are optional and can arrive one at a time. See docs/art-parts-guide.md.
(function (root) {
'use strict';
const INK = '#221a33', RAD = Math.PI / 180, S2 = Math.sin;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const cache = {};
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function mix(a, b, k) { const key = a + b + k; if (cache[key]) return cache[key]; const p = hex(a), q = hex(b); return cache[key] = '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); }

/* ---------- sizes, in game units ----------
   ua/fa = upper arm and forearm, th/sh = thigh and shin, to = hip to neck, hd = neck to middle of the head, hr = fist radius,
   arm/leg = half the limb's thickness, chest/hip = half the body's width. A fighter stands about 100 units tall. */
const LOOK = {
  boxer: { ua: 15, fa: 13, th: 17, sh: 16, to: 27, hd: 13, hr: 10.5, arm: 8, leg: 8.2, chest: 20, hip: 12.5, skin: '#7c4a2c', top: '#e9eef6', low: '#a39a80', boot: '#6a3a22', hand: '#7c4a2c', trim: '#b9c3d4', hair: '#1d1a22' },
  striker: { ua: 13, fa: 12, th: 17, sh: 15, to: 25, hd: 12.5, hr: 6, arm: 5.8, leg: 7.4, chest: 14.5, hip: 10.5, skin: '#e2a677', top: '#f7f4ea', low: '#2e2c36', boot: '#26242c', hand: '#e2a677', trim: '#a79f8a', cuff: '#fffdf4', hair: '#2a2630' },
  archer: { ua: 13, fa: 12, th: 17, sh: 15, to: 25, hd: 12.5, hr: 5.8, arm: 5.2, leg: 6.8, chest: 14, hip: 10, skin: '#ecb78d', top: '#2a3a68', low: '#7b8291', boot: '#e4e6ec', hand: '#ecb78d', trim: '#93abd9', bow: '#ee62a8', guard: '#ff5d6c', cap: '#5b5a5e', hair: '#2b2220' },
  wizard: { ua: 13, fa: 12, th: 16, sh: 15, to: 25, hd: 12.5, hr: 5.8, arm: 6, leg: 6.6, chest: 14, hip: 10.5, skin: '#e8b890', top: '#64489a', low: '#393643', boot: '#2f2c38', hand: '#e8b890', trim: '#cfd6e2', hair: '#b9c2da' }
};
// The Magpies wear a beaked mask and share the heroes' skeletons. BASE = whose clothes and poses they borrow.
const BASE = { runner: 'striker', slinger: 'striker', bruiser: 'boxer', strongbox: 'boxer', lamp: 'boxer', kite: 'striker', chef: 'boxer', smuggler: 'striker' }, base = c => BASE[c] || c;
const gangster = (from, o) => Object.assign({}, LOOK[from], { skin: '#3a3654', top: '#35324a', low: '#26243a', boot: '#e4e1ec', hand: '#3a3654', trim: '#e9e6f2', cuff: '#e9e6f2', hair: '#211f33', mask: '#f1eef6' }, o);
LOOK.runner = gangster('striker', {}); LOOK.slinger = gangster('striker', { top: '#6e2f3f', trim: '#f0b13c', cuff: '#f0b13c', mask: '#ffe9c8' });
LOOK.bruiser = gangster('boxer', { top: '#d8d3e2', trim: '#8f8aa6', chest: 23, hip: 17, arm: 8.8, leg: 9 }); LOOK.strongbox = gangster('boxer', { safe: true, top: '#d8d3e2', trim: '#8f8aa6', chest: 25, hip: 23, arm: 9.4, leg: 9.4, th: 15, sh: 14 });
LOOK.lamp = gangster('boxer', { lamp: true, top: '#b04a5c', low: '#2b2440', trim: '#ffd23f', chest: 24, hip: 18, arm: 9, leg: 9.2, mask: '#fff3d8' }); LOOK.kite = gangster('striker', { wings: true, top: '#2f4a8c', low: '#1d2a55', trim: '#ffb13c', cuff: '#ffb13c', hair: '#1a2145', skin: '#2f3a68', hand: '#2f3a68', mask: '#ffffff' });
LOOK.chef = gangster('boxer', { wok: true, hat: 'toque', top: '#f4f2ec', low: '#4a5a78', trim: '#c2503a', chest: 24, hip: 20, arm: 9.2, leg: 9.2, mask: '#fff3e0' }); LOOK.smuggler = gangster('striker', { hat: 'bowler', scarf: '#ff6b5e', top: '#2f6b5c', low: '#4a3a5c', trim: '#ffd23f', cuff: '#ffd23f', boot: '#8a4a34', mask: '#ffffff' });
// A second set of colours, used when two players pick the same fighter.
const ALT = {
  boxer: { top: '#8fb2d6', low: '#5a5f6e', boot: '#2b2a33', trim: '#5f82a8' }, striker: { top: '#46587c', low: '#3a3742', trim: '#f1ece0', cuff: '#f1ece0' }, archer: { top: '#b5472f', low: '#3a4256', trim: '#e2dccb', bow: '#3fa9e0', guard: '#f0c93a', cap: '#2b2a33' }, wizard: { top: '#2f7a5c', low: '#4a3f38', trim: '#e6d9b0', hair: '#6d4a33' }
};

/* ---------- poses ----------
   Pose = [shift, body lean, head tilt, near upper arm, near forearm, far upper arm, far forearm,
           near thigh, near shin, far thigh, far shin, whole-body turn]. 0 = straight down, 90 = forward. */
const IDLE = {
  boxer: [0, 6, 0, 2, 118, 30, 132, -20, -26, 24, 4, 0], striker: [0, 5, 0, -6, 88, 46, 100, -22, -34, 28, 6, 0],
  archer: [0, 2, 0, -14, 12, 22, 44, -12, -16, 16, 6, 0], wizard: [0, 2, 0, -8, 66, 14, 34, -12, -16, 16, 4, 0]
};
Object.assign(IDLE, { chef: [0, 4, 0, 34, 88, 30, 96, -22, -26, 26, 4, 0], smuggler: [0, 10, 0, -30, 60, 40, 110, -24, -40, 32, 4, 0], runner: [0, 12, 4, -10, 70, 40, 84, -26, -44, 32, 4, 0], slinger: [0, 6, 0, -20, 40, 30, 96, -18, -28, 24, 4, 0], bruiser: [0, 8, 0, -16, 60, 38, 104, -22, -26, 26, 4, 0], strongbox: [0, 4, 0, -34, 34, 46, 92, -24, -20, 26, 2, 0], lamp: [0, 6, 0, 24, 70, 44, 96, -24, -28, 28, 4, 0], kite: [0, 14, 0, -40, -10, 52, 96, -22, -44, 34, 2, 0] });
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
  const c = base(f.cls), boss = f.cls === 'strongbox', t = f.t, idle = IDLE[f.cls]; let p = idle.slice(), k = 0.3, snap = false;
  const S = f.st, m = f.mk;
  if (f.cls === 'kite' && (S === 'fly' || m === 'flap')) { const F = f.fly || {}, a = S2(T * .16) * 6; if (m === 'flap') return t < 50 ? { p: [-4, 30, 4, 110, 150, 120, 160, -30, -70, 60, -20, 0], k: .16 } : { p: [6, 34, -10, 60, 50, 40, 30, -40, -60, 46, 0, 0], k: .6 }; return F.mode === 'swoop' ? { p: [0, 6, -24, 150, 172, 160, 176, -6, -14, 8, -10, 66], k: .3 } : { p: [0, 26 + a, 0, F.mode === 'drop' ? 60 + a * 5 : 40, 80, 70, 100, -14, -64, 10, -50 - a, 8], k: .2 }; }
  if (S === 'free') {
    if (f.running) { legs(p, f.ph, 50, 66, 18); p[1] = 24; const s = S2(f.ph); if (c === 'archer') { p[3] = -s * 50; p[4] = p[3] + 80; } else { const e = c === 'boxer' ? 76 : 88; p[3] = -s * 52; p[4] = p[3] + e; p[5] = s * 52; p[6] = p[5] + e; } k = 0.5; }
    else if (f.moving) { legs(p, f.ph, 28, 34, 8); p[1] = idle[1] + 2; p[3] += S2(f.ph) * 7; p[5] -= S2(f.ph) * 7; k = 0.42; }
    else { const b = S2(T * 0.09 + f.id); p[1] += b * 2.2; p[3] += b * 4; p[5] -= b * 4; p[7] -= 2 + b * 2; p[8] -= 6 + b * 5; p[9] += 2 + b * 2; }
  } else if (S === 'air') { p = JUMP.slice(); if (c === 'archer') { p[5] = 50; p[6] = 76; } k = 0.35; }
  else if (S === 'block') { p = GUARD.slice(); k = 0.6; }
  else if (S === 'roll') { p = TUCK.slice(); p[11] = t / 26 * 360; snap = true; k = 0.6; }
  else if (S === 'hurt') { p = HURT.slice(); if (f.id % 2) p[1] = 20; k = 0.6; }
  else if (S === 'dizzy' && f.stare) { const a = S2(T * .06 + f.id); p = [0, -8 + a, -30, 34, 58, 48, 70, -10, -16, 16, 4, 0]; k = .2; } // gazing up at the light
  else if (S === 'dizzy') { const a = T * 0.13; p = [S2(a) * 3, 10 + S2(a) * 14, 16 * Math.cos(a), 6 + S2(a) * 10, 20, 20 - S2(a) * 10, 34, -14, -40, 22, -10, 0]; k = 0.25; }
  else if (S === 'frozen') { return { p: null, k: 0 }; }
  else if (S === 'fall') { const g = f.back === false ? 1 : -1, s = f.thrown ? 1 : 0; p = g < 0 ? [0, -14, -20, 60, 100, 90, 120, 34, 0, 60, 20, s ? -90 : clamp(-34 - t * 2.4, -92, -30)] : [0, 20, 10, 90, 120, 110, 140, -20, -60, 10, -40, clamp(30 + t * 2.6, 30, 88)]; k = 0.4; }
  else if (S === 'flee') { if (t < 24) { p = [0, 40, 10, 30, 60, 50, 80, 30, -70, 90, -20, 0]; k = 0.2; } else { legs(p, f.ph, 56, 70, 18); p[1] = 30; p[3] = -S2(f.ph) * 60; p[4] = p[3] + 70; p[5] = S2(f.ph) * 60; p[6] = p[5] + 70; k = 0.5; } }
  else if (S === 'splash' || S === 'off') { const a = S2(T * .5) * 14; p = [0, 0, -10, 158 + a, 172, 162 - a, 186, 10, -20, 30, 0, 0]; k = 0.4; }
  else if (S === 'down' || S === 'ko') { p = (f.back === false ? LIEF : LIE).slice(); k = 0.4; }
  else if (S === 'rise') { p = [0, 40, 10, 30, 60, 50, 80, 30, -70, 90, -20, 0]; k = 0.22; }
  else if (S === 'grab') { p = f.jolt > 0 ? (c === 'boxer' ? [5, 12, 0, 60, 84, 84, 104, -26, -44, 34, 4, 0] : [4, 6, 0, 84, 96, 80, 100, 100, -10, -10, -14, 0]) : [0, 14, 0, 80, 98, 84, 102, -24, -44, 32, 4, 0]; if (f.jolt > 0) f.jolt--; k = 0.5; }
  else if (S === 'clinch') { p = f.t > 34 ? [-6, -10, 0, 70, 96, 76, 100, -10, -40, 28, -6, 0] : f.jolt > 0 ? [6, 12, 0, 56, 84, 86, 106, -26, -44, 34, 4, 0] : [-2, 8, 0, -40, 50, 86, 106, -22, -42, 32, 2, 0]; if (f.jolt > 0) f.jolt--; k = 0.6; }
  else if (S === 'held') { p = [f.jolt > 0 ? -7 : 0, f.jolt > 0 ? 24 : -4, -8, 66, 150, 76, 156, 6, -14, 18, -6, 0]; if (f.jolt > 0) f.jolt--; k = 0.45; }
  else if (S === 'hurl') { p = t < 14 ? [8, 34, 0, 86, 80, 92, 86, -36, -60, 44, 6, 0] : idle.slice(); k = 0.5; }
  else if (S === 'win') { const b = Math.abs(S2(T * 0.1)) * 6; p = c === 'boxer' ? [0, -4, -6, 150 + b, 176, 156 + b, 180, -20, -26, 22, 8, 0] : c === 'wizard' ? [0, -4, -8, 150 + b, 168, 20, 60, -8, -16, 12, 2, 0] : c === 'striker' ? [0, -2, 0, 70, 150 + b, 30, 100, -16, -24, 20, 4, 0] : [0, -6, -10, 20, 60, 150 + b, 170, -16, -24, 20, 4, 0]; k = 0.2; }
  else if (S === 'move') {
    k = 0.62; const q = (a, b, at) => t < at ? a : b, len = f.mv.len || 40, end = !boss && t > len * 0.72, first = f.mv.hits ? f.mv.hits[0].a : 0;
    if (boss) { // slow, large wind-ups that can be read from across the room
      const sh = t < 58 ? S2(t * 1.1) * 1.6 : 0;
      if (m === 'swing') { p = q([-10 + sh, -16, 6, -122, -74, 58, 104, -14, -46, 34, -8, 0], [14, 26, 0, 98, 84, -30, 40, -44, -62, 46, 4, 0], 57); k = t < 57 ? 0.12 : 0.6; if (t > 80) { p = idle.slice(); k = 0.12; } }
      else if (m === 'stomp') { p = q([-4 + sh, -14, -8, -60, 20, 70, 120, 96, 14, -8, -14, 0], [2, 24, 6, -30, 30, 30, 60, 16, -34, 40, 2, 0], 61); k = t < 61 ? 0.12 : 0.7; if (t > 92) { p = idle.slice(); k = 0.12; } }
      else { p = [6, 44, -24, 36, 110, 64, 130, 0, 0, 0, 0, 0]; if (t < 62) { p = [-10 + sh * 1.4, 34, -18, -30, 60, 20, 96, -34, -60, 40, -4, 0]; k = 0.14; } else legs(p, t * 0.36, 44, 48, 16); }
    } else if (m === 'shoot' && c === 'striker') p = q([-7, -16, 4, -150, -172, 62, 96, -10, -40, 30, -8, 0], [10, 26, 0, 84, 62, -20, 40, -40, -64, 42, 4, 0], 23);
    else if (f.cls === 'lamp' && m === 'sp_tap') { p = q([-8, -10, -6, 60, 128, 72, 140, -14, -44, 34, -6, 0], [8, 20, 0, 82, 90, 66, 98, -36, -60, 44, 4, 0], 50); k = t < 50 ? .14 : .6; }
    else if ((f.cls === 'bruiser' || f.cls === 'lamp' || f.cls === 'chef') && m !== 'air' && m !== 'sp_tap') p = q(WIND, m === 'a1' ? J1 : m === 'a2' ? J2 : BIG, first - 3);
    else if (f.cls === 'runner' || f.cls === 'slinger') p = m === 'a1' ? q(idle, J1, first - 3) : m === 'a2' ? q(idle, J2, first - 3) : m === 'air' ? [2, -14, 4, -20, 50, 50, 116, 74, 70, 62, -50, 0] : q(KICK0, m === 'a3' ? KICK : [4, -26, 12, -40, 20, 50, 100, 92, 90, 30, -50, 0], m === 'a3' ? first - 4 : 5);
    else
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
function part(x, q, A, B, far) { // lay the picture's from-to line along A-B
  const s = Math.hypot(B[0] - A[0], B[1] - A[1]) / (Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) || 1), r = Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.atan2(q.b[1] - q.a[1], q.b[0] - q.a[0]);
  x.save(); x.translate(A[0], A[1]); x.rotate(r); x.scale(s, s); x.drawImage(far ? q.dark : q.i, -q.a[0], -q.a[1]); x.restore();
}

/* ---------- the stand-in look, drawn by code ----------
   Built like a 90s sprite: three flat tones per colour, light from the upper front, folds and muscles in a darker
   tone of the same colour, and no black lines between body parts. sprite() adds one thin outline around the whole body. */
const dk = (c, k) => mix(c, '#170d2b', k === undefined ? .36 : k), lt = (c, k) => mix(c, '#fff3d2', k === undefined ? .26 : k);
function path(x, pts, dx, dy) { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0] + (dx || 0), p[1] + (dy || 0)) : x.moveTo(p[0] + (dx || 0), p[1] + (dy || 0))); x.closePath(); }
function shape(x, pts, c, k, hi) { // a flat shape with its back edge in shadow. k = how wide the shadow is
  path(x, pts); x.fillStyle = dk(c); x.fill(); x.save(); path(x, pts); x.clip(); path(x, pts, k, -k * .45); x.fillStyle = c; x.fill(); if (hi) { path(x, pts, k * hi, -k * .7 * hi); x.fillStyle = lt(c); x.globalAlpha = .75; x.fill(); } x.restore();
}
function hull(x, A, B, a, b) { const t = Math.atan2(B[1] - A[1], B[0] - A[0]); x.beginPath(); x.arc(A[0], A[1], a, t + Math.PI / 2, t - Math.PI / 2); x.arc(B[0], B[1], b, t - Math.PI / 2, t + Math.PI / 2); x.closePath(); }
function limb(x, A, B, a, b, c, far) { // tapered limb, a wide at A and b wide at B
  if (far) c = dk(c, .24); const r = (a + b) / 2, off = (q, k) => [q[0] + r * k, q[1] - r * k * .8];
  hull(x, A, B, a, b); x.fillStyle = dk(c); x.fill(); x.save(); hull(x, A, B, a, b); x.clip(); hull(x, off(A, .42), off(B, .42), a, b); x.fillStyle = c; x.fill(); hull(x, off(A, .62), off(B, .62), a * .42, b * .42); x.fillStyle = lt(c, far ? .1 : .24); x.fill(); x.restore();
}
function tube(x, A, B, a, b, c, far, plain) { // loose cloth with a straight hem at B
  if (far) c = dk(c, .24); const d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / d, uy = (B[1] - A[1]) / d; shape(x, [[A[0] - uy * a, A[1] + ux * a], [B[0] - uy * b, B[1] + ux * b], [B[0] + uy * b, B[1] - ux * b], [A[0] + uy * a, A[1] - ux * a]], c, (a + b) * .22, plain ? 0 : 1.5);
}
const line = (x, pts, w, c) => { x.strokeStyle = c || INK; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
function poly(x, pts, col, w) { path(x, pts); x.lineJoin = 'round'; if (w !== 0) { x.strokeStyle = INK; x.lineWidth = w || 3.4; x.stroke(); } x.fillStyle = col; x.fill(); } // for signs and markers, not bodies
const mid = (A, B, k) => [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
function fist(x, h, r, a, c, far) { // clenched hand seen from the side: knuckles, fingers, thumb across the front
  if (far) c = dk(c, .24); x.save(); x.translate(h[0], h[1]); x.rotate(a);
  shape(x, [[-r * .95, -r * .55], [-r * .4, -r * .86], [r * .35, -r * .92], [r * .86, -r * .66], [r * 1.02, -r * .1], [r * .96, r * .5], [r * .5, r * .86], [-r * .3, r * .84], [-r * .95, r * .55]], c, r * .3, 1.7);
  for (const k of [-.42, -.04, .34]) line(x, [[r * .5, r * k], [r * .94, r * (k + .03)]], .9, dk(c, .5));
  line(x, [[-r * .5, r * .3], [r * .1, r * .16], [r * .44, r * .44]], r > 8 ? 1.2 : .8, dk(c, .45)); x.restore();
}

function spikes(x, pts, c, k, hi) { shape(x, pts, c, k); if (hi) { x.save(); path(x, pts); x.clip(); x.fillStyle = lt(c, .3); x.globalAlpha = .55; x.beginPath(); x.ellipse(4, -17, 8, 3, -.15, 0, 7); x.fill(); x.restore(); } }
function head(x, cls, L, mood, tail) { // around 0,0, facing right in three-quarter view. The face is small, the hair is big
  const sk = L.skin, big = cls === 'boxer', w = clamp((tail || 0) * .05, -4, 4), pain = mood === 'o', out = mood === 'x', shout = mood === '!', H = L.hair;
  if (big) limb(x, [-.6, 9], [-2, 5], 7.4, 8, sk); else limb(x, [-.6, 14], [-1, 6], 5, 5, sk); // neck
  if (cls === 'wizard') spikes(x, [[-11, -6], [-17 - w, 2], [-14 - w, 5], [-17 - w, 11], [-9, 10], [-5, 14], [-3, 2]], dk(H, .2), 3);
  const f = big ? [[-10, -12], [9, -13], [11.6, -3], [11.8, 4], [9.6, 11], [4, 13.4], [-3, 12], [-9, 6]] : [[-8.6, -8], [8, -9], [10.6, -2], [10.6, 3], [8, 9], [4.4, 12.4], [1, 11.6], [-6.4, 5.6]];
  shape(x, f, sk, 4.6); shape(x, [[-11, -2], [-8.4, -3], [-6.6, 1], [-7.4, 6], [-10, 5]], sk, 1.6); line(x, [[-9.4, 0], [-8.4, 3]], .9, dk(sk, .5)); // ear
  const ey = big ? 0 : .6; // eyes: dark slits under heavy brows
  if (out) for (const q of [3.4, 9]) { line(x, [[q - 1.8, ey - 1.6], [q + 1.8, ey + 1.8]], 1.3); line(x, [[q + 1.8, ey - 1.6], [q - 1.8, ey + 1.8]], 1.3); }
  else if (pain) { line(x, [[1, ey - 2], [5, ey], [1.4, ey + 1.4]], 1.3); line(x, [[11, ey - 2], [7.6, ey], [11, ey + 1.4]], 1.3); }
  else {
    const iris = cls === 'wizard' ? '#2f6fd0' : '#3a2418';
    for (const [a, b] of [[.6, 5.6], [7.2, 10.8]]) { x.fillStyle = '#fff'; path(x, [[a, ey - .4], [b, ey + .5], [b - .5, ey + 2.6], [a + .8, ey + 2.4]]); x.fill(); x.fillStyle = iris; x.fillRect((a + b) / 2 + .1, ey, 1.9, 2.5); x.fillStyle = INK; x.fillRect((a + b) / 2 + .5, ey + .2, 1.1, 1.9); line(x, [[a - .2, ey - .6], [b, ey + .4]], 1); }
    const bc = cls === 'wizard' ? dk(H, .35) : dk(H, .2); if (cls !== 'archer') { line(x, [[-.6, ey - 4.6], [5.4, ey - 2.4]], big ? 2.2 : 1.5, bc); line(x, [[7.4, ey - 2.4], [11, ey - 4]], big ? 2.2 : 1.5, bc); } else { line(x, [[0, ey - 3.2], [5.4, ey - 2.2]], 1.2, bc); line(x, [[7.4, ey - 2.2], [10.6, ey - 3]], 1.2, bc); }
  }
  line(x, [[7.8, ey + 3], [8.8, ey + 5], [7.2, ey + 5.4]], .9, dk(sk, .5));
  if (shout) { x.fillStyle = '#5a1620'; path(x, [[3.6, 7.4], [9, 7], [8, 10.4], [4.8, 10.6]]); x.fill(); x.fillStyle = '#fff'; path(x, [[4, 7.4], [8.9, 7], [8.6, 8.2], [4.3, 8.5]]); x.fill(); } else line(x, pain || out ? [[4, 9.4], [6, 8.2], [8.4, 9.2]] : [[4, 8.6], [8.2, 8.2]], 1.1, dk(sk, .62));
  if (big) { // close-cropped black hair, short beard, plaster across the nose
    shape(x, [[-10.6, -1], [-11.4, -9], [-7, -15], [2, -16.4], [9, -14], [12, -7.6], [9.4, -8.6], [6, -10.6], [-3, -10.2], [-6, -7], [-7, -1]], H, 2.6, 1.6);
    x.fillStyle = H; path(x, [[-8.4, 4], [-5, 7.6], [2, 7.6], [3, 10.4], [9, 10], [10, 6.6], [11.8, 5], [10.4, 12], [4.4, 14.6], [-3, 13]]); x.fill(); line(x, [[4.4, 4.4], [10.8, 5]], 2, '#ead9b8');
  }
  if (cls === 'striker') { // thick black hair swept back in spikes, a few strands loose in front
    spikes(x, [[-8, 4], [-12, 1], [-14 - w, -4], [-19 - w, -5], [-15 - w, -10], [-20 - w, -14], [-13, -16], [-15 - w * .6, -22], [-7, -20], [-5, -26], [1, -21], [6, -25], [8, -19], [14, -19], [13, -12], [15.6, -7], [11.6, -7.4], [11, -2.6], [8, -7.6], [6.4, -3.4], [3, -8], [-.4, -3], [-3, -7], [-6, -1]], H, 4.6, 1.5);
    for (const [a, b] of [[[-10, -11], [-2, -17]], [[-5, -9], [4, -16]], [[1, -10], [9, -14]]]) line(x, [a, b], 1.1, lt(H, .22));
  }
  if (cls === 'archer') { // plain cap over messy black hair
    spikes(x, [[-6.4, 6], [-10, 8], [-11 - w * .4, 3], [-15 - w, 3], [-12.6 - w * .5, -2], [-15 - w, -6], [-10, -9], [-3, -9], [-4, -3], [-7, -1]], H, 2.4); spikes(x, [[-3, -8], [3, -8], [1.6, -3.4], [-.6, -5.4], [-2.4, -1.6]], H, 1.2);
    shape(x, [[-12, -6.4], [-12, -13], [-7, -18.6], [1, -20], [8, -18], [11.6, -12.6], [12, -7], [2, -8.4]], L.cap, 4.4, 1.7); line(x, [[0, -19.6], [1.6, -14], [1.8, -9]], .9, dk(L.cap, .45)); shape(x, [[1, -9.8], [11.8, -9.6], [18.4, -6.6], [20, -4], [12, -5.6], [1, -6.4]], lt(L.cap, .1), 1.4); line(x, [[1, -6.6], [12, -5.8], [19.4, -4.2]], 1, dk(L.cap, .5));
  }
  if (cls === 'wizard') { // long untidy silver hair with one ice-blue streak
    spikes(x, [[-7, 8], [-12, 5], [-13 - w * .5, -3], [-18 - w, -8], [-14, -12], [-17 - w * .6, -19], [-9, -19], [-6, -26], [0, -21], [7, -26], [8, -19.6], [15, -18], [13, -11], [16, -5], [11.4, -5.6], [10.6, 1], [7.6, -6], [5, -1.4], [2, -7], [-1.6, 0], [-4, -6], [-6.4, 2]], H, 4.6, 1.5);
    x.fillStyle = '#58bdf0'; path(x, [[4, -21], [7.4, -23], [9, -13], [7.8, -5.6], [5.4, -12]]); x.fill(); for (const [a, b] of [[[-10, -9], [-3, -17]], [[-4, -9], [2, -16]]]) line(x, [a, b], 1.1, dk(H, .3));
  }
}
// Where every joint is for a pose. The picture code and the art tools both use this.
function skeleton(L, p) {
  const v = a => [S2(a * RAD), Math.cos(a * RAD)], add = (q, a, l) => { const d = v(a); return [q[0] + d[0] * l, q[1] + d[1] * l]; };
  const hip = [p[0], 0], tl = p[1] * RAD, ct = Math.cos(tl), st = S2(tl), neck = [hip[0] + st * L.to, -ct * L.to], hA = tl * 0.5 + p[2] * RAD;
  // the shoulders turn with the arms: whichever arm reaches forward brings its shoulder with it
  const on = (f, d) => [neck[0] + ct * f - st * d, neck[1] + st * f + ct * d], reach = a => clamp((a - 40) / 50, 0, 1), nr = reach(p[3]), fr = reach(p[5]) * (1 - nr);
  const nS = on(L.chest * lerp(-.82, -.2, nr), 6), fS = on(L.chest * lerp(.8, .62, fr), 6), nHip = [hip[0] - L.hip * .46, 0], fHip = [hip[0] + L.hip * .46, 0];
  const nE = add(nS, p[3], L.ua), nH = add(nE, p[4], L.fa), fE = add(fS, p[5], L.ua), fH = add(fE, p[6], L.fa), nK = add(nHip, p[7], L.th), nF = add(nK, p[8], L.sh), fK = add(fHip, p[9], L.th), fF = add(fK, p[10], L.sh);
  const foot = (k, f) => { const d = Math.atan2(f[1] - k[1], f[0] - k[0]) - Math.PI / 2; return [f[0] + Math.cos(d) * 11, f[1] + S2(d) * 11]; }, tip = (e, h) => { const d = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1; return [h[0] + (h[0] - e[0]) / d * L.hr, h[1] + (h[1] - e[1]) / d * L.hr]; };
  const j = { hip, neck, head: [neck[0] + S2(hA) * L.hd, neck[1] - Math.cos(hA) * L.hd], nS, nE, nH, nHip, nK, nF, fS, fE, fH, fHip, fK, fF, nT: foot(nK, nF), fT: foot(fK, fF), nP: tip(nE, nH), fP: tip(fE, fH) };
  const R = p[11] * RAD, cr = Math.cos(R), sr = S2(R), cy = -L.to * 0.4;
  for (const k in j) { const q = j[k], X = q[0], Y = q[1] - cy; q[0] = X * cr - Y * sr; q[1] = X * sr + Y * cr + cy; }
  j.tilt = hA + R; return j;
}
function mask(x, L, mood, big) { // black hood with feather tufts, pale face, orange beak
  const hood = big ? [[-13, 13], [-17, 0], [-15, -11], [-10, -14], [-13, -20], [-5, -17], [-3, -24], [3, -18], [9, -22], [10, -14], [14, -8], [14, 2], [12, 10], [6, 15], [-6, 16]] : [[-11, 13], [-15, 6], [-13, 2], [-18, -3], [-13, -7], [-17, -14], [-9, -14], [-9, -21], [-2, -17], [3, -23], [6, -16], [13, -16], [12, -9], [15, -3], [12, 8], [6, 14], [-5, 15]];
  shape(x, hood, L.hair, 5); path(x, hood.map(q => [q[0] * .74 + 2.4, q[1] * .74 - 2])); x.fillStyle = lt(L.hair, .12); x.fill();
  shape(x, [[-3, -8], [11, -9], [14, -2], [12, 9], [5, 12], [-1, 9], [-5, 1]], L.mask, 2.6); shape(x, [[12.4, -3], [big ? 30 : 27, 5], [12, 8.4]], '#f0a93c', 1.6); path(x, [[12.4, 3.6], [big ? 30 : 27, 5], [12, 8.4]]); x.fillStyle = '#b9782a'; x.fill();
  if (mood === '*') { x.fillStyle = '#211f33'; x.beginPath(); x.arc(5, -1.4, 5.4, 0, 7); x.fill(); path(x, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const r = i % 2 ? 2 : 4.8, a = i * .628 - 1.57; return [5 + Math.cos(a) * r, -1.4 + S2(a) * r]; })); x.fillStyle = '#ffd23f'; x.fill(); } // star-struck
  else if (mood === 'x' || mood === 'o') { line(x, [[1.4, -4], [7.4, 2]], 1.8, '#211f33'); line(x, [[7.4, -4], [1.4, 2]], 1.8, '#211f33'); } else { path(x, [[0, -5], [9.6, -1.8], [8.6, 2.4], [1.6, 1.8]]); x.fillStyle = '#211f33'; x.fill(); path(x, [[3.6, -2.6], [7.4, -1.2], [6.8, 1.2], [4, .8]]); x.fillStyle = '#ff6b5e'; x.fill(); }
}
function hat(x, L) { // a cook's tall hat, or the Smuggler's bowler
  if (L.hat === 'toque') { shape(x, [[-13, -10], [13, -12], [12, -24], [18, -32], [13, -42], [4, -40], [-3, -46], [-11, -40], [-18, -36], [-17, -26], [-12, -22]], '#ffffff', 5); path(x, [[-13, -10], [13, -12], [12.6, -17], [-12.6, -15.4]]); x.fillStyle = '#d9dfe8'; x.fill(); line(x, [[-5, -22], [-6, -36]], 1.2, '#c3ccd8'); line(x, [[4, -23], [5, -36]], 1.2, '#c3ccd8'); }
  else { shape(x, [[-18, -9], [19, -11], [18, -14.6], [12, -15], [11, -25], [4, -30], [-6, -29], [-12, -23], [-12.6, -13.4], [-18, -12.6]], '#33283f', 4); path(x, [[-12.6, -13.4], [12, -15], [11.6, -19], [-12.4, -17.6]]); x.fillStyle = '#ffd23f'; x.fill(); line(x, [[-6, -26], [2, -27]], 1.6, '#6a5a80'); }
}
function wok(x, h) { // a pan as big as he is, held out in front
  const [a, b] = h, E = (u, v, r, q, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(a + u, b + v, r, q, 0, 0, 7); x.fill(); }; line(x, [[a - 6, b + 2], [a + 6, b]], 7, '#8a5a30'); E(12, -2, 17, 33, '#1c1b26'); E(13, -2, 15, 30.6, '#4a4c5e'); E(15, -3, 11, 25, '#6b6f86'); E(17, -8, 6, 14, '#a9afc6'); E(18, -13, 2.6, 6, '#e8ecf8');
}
function safe(x, a, b, tilt) { // the Strongbox's back: a steel safe stuffed with loot
  x.save(); x.translate(a, b); x.rotate(tilt); const Q = (u, v, w, h, c) => { x.fillStyle = c; x.fillRect(u, v, w, h); }; Q(-16, -35, 8, 5, '#ffd23f'); Q(-6, -37, 5, 7, '#ffe58a'); Q(5, -35, 10, 5, '#ffd23f'); Q(-24, -31, 48, 60, '#7c8aa0'); Q(-24, -31, 12, 60, '#55617a'); Q(16, -31, 8, 60, '#a9b6c8'); Q(-18, -25, 35, 47, '#5f6d86'); Q(-16.6, -23.6, 32, 44, '#8896ac');
  for (const [r, c] of [[8, '#3a4258'], [6.4, '#cfa24a'], [2.6, '#8a6424']]) { x.fillStyle = c; x.beginPath(); x.arc(0, -2, r, 0, 7); x.fill(); } for (let i = 0; i < 3; i++) line(x, [[Math.cos(i * 1.05) * 6.4, -2 + S2(i * 1.05) * 6.4], [-Math.cos(i * 1.05) * 6.4, -2 - S2(i * 1.05) * 6.4]], 1.4, '#8a6424'); for (const [u, v] of [[-22, -29], [19, -29], [-22, 24], [19, 24]]) Q(u, v, 3, 3, '#d8e0ea'); x.restore();
}
function wings(x, a, b, tilt, w) { // the Kite: two big paper wings on ribs, and ribbons. w: spread 0..1, lift = angle up
  w = w || { spread: .6, lift: 0, wave: 0 }; x.save(); x.translate(a, b); x.rotate(tilt * .7);
  for (const [s, c] of [[1, [[0, 0], [8, 40], [2, 78], [-8, 112]]], [-1, [[0, 0], [-10, 38], [-4, 74], [-14, 104]]]]) { const v = (w.wave || 0) * 5; x.lineCap = 'round'; for (const [q, col] of [[7, s > 0 ? '#ff8a4a' : '#ffd23f'], [2.4, '#fff3d8']]) { x.strokeStyle = col; x.lineWidth = q; x.beginPath(); x.moveTo(c[0][0] - 4, c[0][1] + 16); x.bezierCurveTo(c[1][0] + v, c[1][1] + 8, c[2][0] - v * 1.6, c[2][1], c[3][0] - 10 + v * 2, c[3][1]); x.stroke(); } }
  for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.rotate(-(w.lift || 0) * .9 + (1 - w.spread) * 1.05); const k = .62 + w.spread * .38, F = q => q.map(([u, v]) => [u * k, v]);
    shape(x, F([[0, -8], [34, -40], [74, -52], [132, -34], [112, -14], [104, 6], [82, -4], [70, 20], [50, 6], [34, 30], [18, 14], [4, 26]]), '#2b3566', 7, 1.8);
    shape(x, F([[6, -8], [36, -34], [74, -44], [118, -31], [84, -18], [44, -10], [10, 8]]), '#f4f1ff', 3); shape(x, F([[20, -14], [44, -28], [72, -34], [88, -30], [62, -20], [38, -12]]), s > 0 ? '#ff7a45' : '#e0563c', 2);
    for (const q of [[[0, -4], [74, -48]], [[0, -4], [128, -34]], [[0, 0], [104, 4]], [[0, 4], [70, 18]], [[0, 8], [34, 28]]]) line(x, F(q), 1.8, '#c98f3a'); line(x, F([[0, -8], [34, -40], [74, -52], [132, -34]]), 3, '#e9b45a'); x.restore(); }
  x.restore();
}
function spotlight(x, h, dir) { // a stolen theatre lamp, carried like a club
  x.save(); x.translate(h[0], h[1]); x.rotate(dir); shape(x, [[-20, -13], [10, -16], [10, 16], [-20, 13]], '#4c5470', 5); shape(x, [[8, -20], [22, -23], [22, 23], [8, 20]], '#69738f', 2.4); x.fillStyle = '#fff6d0'; x.beginPath(); x.ellipse(22, 0, 6, 20, 0, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(23, -2, 3, 12, 0, 0, 7); x.fill(); line(x, [[-14, -13], [-8, -22], [4, -22], [8, -15]], 3.4, '#c9ced8'); for (const q of [-14, -8, -2]) line(x, [[q, -8], [q, 8]], 1.8, '#2c3248'); x.restore();
}
function body(x, cls, L, J, art, o) { // every part, back to front
  const cap = k => 'far' + k[0].toUpperCase() + k.slice(1), pick = (k, far) => far && art[cap(k)] ? [art[cap(k)], false] : art[k] ? [art[k], far] : null, show = (k, far) => !o.only || o.only === (far ? cap(k) : k);
  const bone = (k, A, B, far, draw) => { if (!show(k, far)) return; const q = pick(k, far); if (q) part(x, q[0], A, B, q[1]); else draw(); };
  const ux = J.neck[0] - J.hip[0], uy = J.neck[1] - J.hip[1], ul = Math.hypot(ux, uy) || 1, nx = -uy / ul, ny = ux / ul, dx = -ux / ul, dy = -uy / ul, B = (f, d) => [J.neck[0] + nx * f + dx * d, J.neck[1] + ny * f + dy * d]; // on the body: f forward, d down from the neck
  const knees = [(J.nK[0] + J.fK[0]) / 2 - J.hip[0], (J.nK[1] + J.fK[1]) / 2 - J.hip[1]], kl = Math.hypot(...knees) || 1, wv = clamp((o.tail || 0) * .1, -8, 8), len = 25, E = [J.hip[0] + knees[0] / kl * len + wv, J.hip[1] + knees[1] / kl * len], qx = -knees[1] / kl, qy = knees[0] / kl; J.E = E;
  const c4 = (c, far) => far ? dk(c, .24) : c;
  const leg = (h, k, f, t, far) => {
    const wide = cls === 'striker' ? 2.2 : cls === 'archer' ? .5 : cls === 'boxer' ? .8 : 0;
    const thigh = () => bone('thigh', h, k, far, () => limb(x, h, k, L.leg + .6, L.leg + wide, L.low, far));
    const shoe = () => bone('foot', f, t, far, () => { const a = Math.atan2(t[1] - f[1], t[0] - f[0]), c = c4(L.boot, far), y = L.leg * .1; x.save(); x.translate(f[0], f[1]); x.rotate(a); shape(x, [[-6.4, -5], [2, -5.4], [7, -2.6], [13, -.6], [14.4, 3], [13.6, 6], [-6.6, 6]], c, 2.2, 1.8); line(x, [[-6.4, 5.6 + y], [13.4, 5.6 + y]], 1.5, cls === 'striker' ? c4('#e8e3d6', far) : dk(c, .4)); if (cls === 'archer') line(x, [[1, -2.6], [5, 2.6]], 1.5, c4('#4a78b8', far)); if (cls === 'boxer') { line(x, [[3, -4], [5.4, -1]], 1, dk(c, .45)); line(x, [[5.6, -2.8], [7.4, .2]], 1, dk(c, .45)); } x.restore(); });
    const shin = () => bone('shin', k, f, far, () => {
      if (cls === 'wizard') { limb(x, k, f, L.leg, L.leg * .8, L.low, far); limb(x, mid(k, f, .4), f, L.leg * .96, L.leg * .94, L.boot, far); line(x, [mid(k, f, .36), mid(k, f, .4)], L.leg * 1.9, c4(lt(L.boot, .2), far)); }
      else { if (cls === 'striker') limb(x, mid(k, f, .6), f, 4.6, 4.6, '#e9e4d8', far); tube(x, mid(k, f, .3), mid(k, f, cls === 'striker' ? .74 : 1), L.leg + wide, L.leg + wide * .8, L.low, far, true); limb(x, k, mid(k, f, .52), L.leg + wide, L.leg + wide * .9, L.low, far); const a = mid(k, f, .1), b = mid(k, f, .72); line(x, [[a[0] - 1.6, a[1]], [b[0] - 2.4, b[1]]], 1, dk(L.low, .5)); }
    });
    shoe(); thigh(); shin();
  };
  const arm = (s, e, h, t, far) => {
    const a = Math.atan2(h[1] - e[1], h[0] - e[0]), r = L.arm, sleeve = cls !== 'boxer' && cls !== 'archer';
    bone('upperArm', s, e, far, () => { if (cls === 'archer') { limb(x, s, e, r, r * .86, L.skin, far); limb(x, s, mid(s, e, .58), r * 1.2, r * 1.24, L.top, far); } else limb(x, s, e, r * 1.14, r * 1.04, L.top, far); });
    bone('foreArm', e, h, far, () => {
      limb(x, e, h, r * (sleeve ? .98 : .9), r * (cls === 'wizard' ? 1.16 : cls === 'striker' ? 1.08 : .74), sleeve ? L.top : L.skin, far);
      if (cls === 'striker') limb(x, mid(e, h, .6), mid(e, h, .86), r * 1.18, r * 1.24, L.cuff, far); // turned-back cuffs
      if (cls === 'wizard') limb(x, mid(e, h, .66), mid(e, h, .84), r * 1.24, r * 1.28, L.trim, far);
      if (cls === 'boxer') { limb(x, e, mid(e, h, .3), r * 1.06, r * 1.06, L.top, far); const q = mid(e, h, .3), nx2 = Math.cos(a + Math.PI / 2) * r * .95, ny2 = S2(a + Math.PI / 2) * r * .95; line(x, [[q[0] - nx2, q[1] - ny2], [q[0] + nx2, q[1] + ny2]], 1.1, c4(L.trim, far)); } // rolled-up sleeve
      if (cls === 'archer' && far) { for (const k of [.2, .62]) limb(x, mid(e, h, k), mid(e, h, k + .06), r * .98, r * .96, '#23242c', false); line(x, [mid(e, h, .06), mid(e, h, .8)], r * .95, dk(L.guard, .2)); line(x, [mid(e, h, .08), mid(e, h, .78)], r * .5, L.guard); }
    });
    if (cls === 'wizard' && !far && show('prop')) { const e2 = [h[0] + Math.cos(a - .25) * 24, h[1] + S2(a - .25) * 24]; if (art.prop) part(x, art.prop, h, e2); else { line(x, [h, e2], 2.8, '#5d3a22'); line(x, [[h[0], h[1] - .5], [e2[0], e2[1] - .5]], 1.2, '#a8733f'); x.fillStyle = '#7fd4f5'; x.beginPath(); x.arc(e2[0], e2[1], 2.6, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(e2[0] + .3, e2[1] - .3, 1.3, 0, 7); x.fill(); } J.tip = e2; }
    bone(!far && o.open && art.handOpen ? 'handOpen' : 'hand', h, t, far, () => fist(x, h, L.hr, a, L.hand, far));
  };
  if (show('back')) { // archer: quiver at the hip, behind the body
    if (art.back && cls !== 'wizard') part(x, art.back, J.neck, J.hip); else if (cls === 'archer') { const q = B(-13, 17), w = B(-15, L.to + 12); for (const i of [-3, 0, 3]) { const a = [q[0] + i, q[1]], b = [q[0] + i - 4, q[1] - 11]; line(x, [a, b], 1.4, '#c9ccd6'); line(x, [b, mid(b, a, .4)], 2.6, i ? '#3f9fcf' : '#e8d44a'); } limb(x, q, w, 5, 4, '#33353f'); }
  }
  if (cls === 'wizard' && !art.skirt && !art.torso && !o.only) shape(x, [[J.hip[0] + qx * 11, J.hip[1] + qy * 11], [E[0] + qx * 18 + wv, E[1] + qy * 18], [E[0] - qx * 16, E[1] - qy * 16], [J.hip[0] - qx * 11, J.hip[1] - qy * 11]], dk(L.top, .45), 3);
  if (L.safe) { const q = B(-31, 17); safe(x, q[0], q[1], Math.atan2(ux, -uy)); }
  if (L.wings) { const q = B(-7, 10); wings(x, q[0], q[1], Math.atan2(ux, -uy), o.wing); }
  arm(J.fS, J.fE, J.fH, J.fP, true);
  if (cls === 'archer' && show('prop')) { // a modern recurve, always in the far hand
    const e = J.fE, h = J.fH, l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, rx = (h[0] - e[0]) / l, ry = (h[1] - e[1]) / l, px = -ry, py = rx, at = (u, f) => [h[0] + px * u + rx * f, h[1] + py * u + ry * f], t1 = at(35, -7), t2 = at(-35, -7);
    if (!o.only) line(x, o.draw ? [t1, J.nH, t2] : [t1, t2], .9, '#e7a7ad');
    if (art.prop) part(x, art.prop, t2, t1); else { // Olympic takedown recurve. Up the bow is minus, forward is plus
      const P = L.bow, D = dk(P, .3), K = '#23242c', W = '#c9ced8';
      for (const s of [-1, 1]) { x.lineCap = 'round'; for (const [w, c, f] of [[3.8, K, 0], [1.1, '#e9edf4', -1.1]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(...at(15 * s, 5 + f)); x.quadraticCurveTo(...at(27 * s, 7 + f), ...at(32.6 * s, -4 + f)); x.stroke(); } line(x, [at(32.4 * s, -4), at(35.4 * s, -8), at(36.4 * s, -5.6)], 2, K); } // bolted-on limbs with curled tips
      line(x, [at(9, 5), at(9, 15)], 2.6, K); line(x, [at(9, 14), at(8, 33)], 2.2, K); line(x, [at(8, 30), at(8, 35)], 3.8, P); // extender and long front rod
      line(x, [at(9, 14), at(12.4, -13)], 2.2, K); line(x, [at(12.4, -10), at(12.8, -15.6)], 4, W); line(x, [at(9, 14), at(15, 20)], 2, K); line(x, [at(14, 19), at(16, 21)], 3.6, P); // side rods with weights
      line(x, [at(-17, 4), at(-11, 7), at(-5, 5.6), at(-1, 2.6), at(4, 3.4), at(9, 6.4), at(14, 4.6), at(17, 4)], 5.4, D); line(x, [at(-17, 4.4), at(-11, 7.4), at(-5, 6), at(-1, 3), at(4, 3.8), at(9, 6.8), at(14, 5), at(17, 4.4)], 3.4, P); // machined handle
      for (const [a, b] of [[-13.4, -10], [-8, -5], [5.6, 8], [11, 13.4]]) line(x, [at(a, a < -9 || a > 9 ? 5.8 : 6), at(b, 6.2)], 1.5, dk(P, .62)); for (const s of [-1, 1]) line(x, [at(16.6 * s, 5.4), at(16.8 * s, 5.4)], 4, K); // cut-outs and limb bolts
      line(x, [at(-9, 5), at(-9.6, 18)], 2, K); line(x, [at(-15, 18), at(-5, 18)], 2.6, K); line(x, [at(-14, 17.4), at(-6, 17.4)], .9, W); line(x, [at(-9.6, 18), at(-9.6, 21)], 1.6, W); line(x, [at(15, 3), at(15, -2)], 3, P); // sight on its bar, damper
    }
    if (o.draw) line(x, [J.nH, at(0, 12)], o.draw > 1 ? 2.8 : 1.6, o.draw > 1 ? '#fff3a8' : '#e9e2c8');
  }
  leg(J.fHip, J.fK, J.fF, J.fT, true); leg(J.nHip, J.nK, J.nF, J.nT, false);
  if (show('torso')) { if (art.torso) part(x, art.torso, J.hip, J.neck); else {
    const C = L.chest, Hp = L.hip, T = L.to, P2 = (pts, c, k, hi) => shape(x, pts.map(q => B(...q)), c, k || 1.6, hi), L2 = (pts, w, c) => line(x, pts.map(q => B(...q)), w, c);
    if (cls === 'boxer') { // open-necked white shirt, worn loose over the trousers
      P2([[-9, 0], [9, 0], [C, 5], [C + 1, 13], [Hp + 3.4, T - 4], [Hp + 4, T + 8], [Hp - 1, T + 12.4], [4.8, T + 9], [3.4, T + 9], [-4, T + 13], [-Hp - 1, T + 11.6], [-Hp - 4, T + 6], [-Hp - 3, T - 4], [-C - 1, 13], [-C, 5]], L.top, 6, 0); const d = L.trim;
P2([[-5, -2], [9.6, -2], [8, 5], [5, 12], [-1, 6]], L.skin, 2); P2([[-9.4, -3], [-4.6, -2.4], [4.4, 10.6], [-2.6, 9.6], [-10, 4]], mix(L.top, '#ffffff', .7), 1.2); P2([[9.4, -2.6], [13, -2], [14, 4], [9.8, 9], [5.4, 11]], mix(L.top, '#ffffff', .7), 1.2); L2([[-10, 4.4], [-2.6, 9.8], [4.6, 11], [9.8, 9.2], [14, 4.2]], 1.1, d);
      L2([[4.8, 10], [4.6, T + 6]], 1.1, d); for (const q of [14, 19.6, 25.2]) L2([[6.4, q], [6.5, q]], 1.7, d); L2([[-14, 13], [-6, 17]], 1.1, d); L2([[15, 13], [9, 16.6]], 1.1, d); L2([[-12, T - 2], [-5, T - 6]], 1.1, d); L2([[12, T + 1], [8, T - 4]], 1.1, d);
    } else if (cls === 'striker') { // traditional jacket: high collar, knotted buttons, two hip pockets
      P2([[-6, -1], [7, -1], [C, 4], [C + .4, 11], [Hp + 2, T - 5], [Hp + 3.6, T + 8], [-Hp - 3.6, T + 8], [-Hp - 1.8, T - 5], [-C, 11], [-C, 4]], L.top, 5, 0);
      const d = L.cuff === '#fffdf4' ? L.trim : dk(L.top, .5); L2([[4, 1], [4.6, 12], [4.4, T + 8]], 1.1, d); for (const q of [5, 11, 17, 23]) { L2([[.6, q], [8.4, q]], 1.4, L.trim); L2([[4.4, q], [4.6, q]], 2.3, L.trim); }
      L2([[-10, T - 5], [-2.4, T - 5], [-2.4, T + 4.6], [-11, T + 4.6]], 1, d); L2([[8, T - 5], [12.4, T - 5]], 1, d); L2([[8, T - 5], [8, T + 4.6], [13, T + 4.6]], 1, d); L2([[-10, 11], [-5, 15]], 1, d); P2([[-5, -3.6], [6, -3.6], [7, 1.6], [4, 3], [-5.4, 1.6]], L.top, 1.8); L2([[-5.2, 1.8], [4, 3.2], [7, 1.8]], 1, d);
    } else if (cls === 'archer') { // plain team top, chest guard on a black strap
      P2([[-6, -1], [6, -1], [C, 4], [C, 11], [Hp + 1.4, T - 6], [Hp + 2.4, T + 5], [-Hp - 2.4, T + 5], [-Hp - 1.4, T - 6], [-C, 11], [-C, 4]], L.top, 5, 1.8); const d = dk(L.top, .5); L2([[-8, 14], [-4, 19]], 1, d); L2([[-9, T + 1], [-5, T - 5]], 1, d); L2([[-10, 4], [-13, 16]], 1.8, '#23242c'); L2([[-13, 16], [2, 20]], 2, '#23242c');
      P2([[1.6, 1.6], [8.6, .8], [13.6, 6], [13, 16], [10, 22], [.6, 20.4], [-.6, 10]], L.trim, 2.6, 1.6); P2([[1.6, 1.6], [8.6, .8], [10.4, 2.8], [1.2, 4.6]], '#f1f3f8', .8); P2([[10.6, 8], [13.4, 7], [13, 16], [10.6, 21]], mix(L.trim, '#f1f3f8', .55), .8); L2([[-3.6, -1.4], [1, 1], [5.6, -1.4]], 1.4, dk(L.top, .4));
    } else { // the Doctor: long coat, dark waistcoat, cream neckcloth, bag on a strap
      P2([[-6, -1], [6, -1], [C, 4], [C, 11], [Hp + 1, T - 5], [Hp + 1.6, T + 3], [-Hp - 1.6, T + 3], [-Hp - 1, T - 5], [-C, 11], [-C, 4]], L.top, 5, 1.8); P2([[1, 0], [7.6, 0], [9.6, 12], [9, T + 3], [2, T + 3], [1, 12]], '#34313f', 2, 1.6); for (const q of [13, 18, 23]) L2([[5.2, q], [5.3, q]], 1.9, L.trim); P2([[1, -2], [7.6, -2], [8, 3], [5.4, 9.6], [2, 5]], '#f4efe2', 1.4); L2([[2.6, 2.6], [6.8, 2.2]], 1, '#b9b2a0');
      P2([[-3, 1], [1.4, 0], [2, 12], [-1.4, 15]], lt(L.top, .16), 1); L2([[1.4, 0], [2, 12], [1.8, T + 3]], 1.3, L.trim); L2([[8, 1], [10, 12], [9.6, T + 3]], 1.3, L.trim); const d = dk(L.top, .5); L2([[-9, 13], [-5, 17]], 1, d); L2([[-10, T], [-6, T - 4]], 1, d); L2([[11, 3], [-9, T - 1]], 1.7, '#3b2a22');
    }
  } }
  if (show('skirt')) { if (art.skirt) part(x, art.skirt, J.hip, E); else if (cls === 'wizard' && (!art.torso || o.only)) { const M = [J.hip[0] + knees[0] / kl * 22, J.hip[1] + knees[1] / kl * 22], at = (q, k, w) => [q[0] + qx * k + (w || 0), q[1] + qy * k]; shape(x, [at(J.hip, 1), at(M, -3, wv * .4), at(M, -8, wv * .6), at(M, -19, wv), at(J.hip, -12)], L.top, 4, 1.8); line(x, [at(J.hip, 1), at(M, -3, wv * .4)], 1.4, L.trim); line(x, [at(J.hip, -6), at(M, -12, wv * .8)], 1, dk(L.top, .5)); } }
  if (cls === 'wizard' && show('back')) { const q = [J.hip[0] - 9 + wv * .4, J.hip[1] + 5]; if (art.back) part(x, art.back, q, [q[0], q[1] + 12]); else { shape(x, [[q[0] - 9, q[1] - 5], [q[0] + 7, q[1] - 5], [q[0] + 8, q[1] + 6], [q[0] - 10, q[1] + 6]], '#4a3026', 2.6, 1.7); line(x, [[q[0] - 9, q[1] - 1], [q[0] + 7.4, q[1] - 1]], 1, '#2a1a14'); line(x, [[q[0] - 4, q[1] - 5], [q[0] - 3, q[1] - 8], [q[0] + 2, q[1] - 8], [q[0] + 3, q[1] - 5]], 1.4, '#2a1a14'); for (const a of [0, 1.05, 2.1]) line(x, [[q[0] - 1 - Math.cos(a) * 2.6, q[1] + 2.4 - S2(a) * 2.6], [q[0] - 1 + Math.cos(a) * 2.6, q[1] + 2.4 + S2(a) * 2.6]], .9, '#bfeaff'); } } // snowflake clasp
  if (show('head')) { const hp = art[{ x: 'headOut', o: 'headHurt', '!': 'headShout' }[o.mood]] || art.head; if (hp) part(x, hp, J.neck, J.head); else { x.save(); x.translate(J.head[0], J.head[1]); x.rotate(J.tilt); if (L.mask) mask(x, L, o.mood, cls === 'boxer'); else head(x, cls, L, o.mood, o.tail); if (L.hat) hat(x, L); x.restore(); if (L.scarf) { line(x, [B(-8, -1), B(9, 0)], 6, dk(L.scarf, .25)); line(x, [B(-8, -2), B(9, -1.4)], 3.6, L.scarf); line(x, [B(-7, 0), B(-19, 5), B(-27, 1 + (o.tail || 0) * 6)], 4.6, L.scarf); } if (L.safe) line(x, [B(-13, -1), B(12, 27)], 3.6, '#7a4a2c'); } }
  arm(J.nS, J.nE, J.nH, J.nP, false);
  if (L.wok && o.wok !== false) wok(x, J.nP);
  if (L.lamp) spotlight(x, J.nP, clamp(Math.atan2(J.nP[1] - J.nE[1], J.nP[0] - J.nE[0]), -1.2, .9));
}

/* ---------- from body to sprite ----------
   The body is drawn small, gets one dark outline, and is then blown up without smoothing. */
const SPRITE = 1.7, BOX = { l: 92, r: 92, t: 156, b: 26 }, WIDE = { l: 176, r: 176, t: 210, b: 90 }; let work = null, edge = null, edgeBox = null;
const sheet = (c, w, h) => { c = c || document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else c.getContext('2d').clearRect(0, 0, w, h); return c; };
function figure(x, cls, p, o) { // origin = the floor point under the fighter
  const L = o.alt ? Object.assign({}, LOOK[cls], ALT[cls]) : LOOK[cls], J = skeleton(L, p), art = o.plain ? {} : ART[cls] || {}, sole = 6, BX = L.wings ? WIDE : BOX; cls = base(cls);
  let low = -1e9; const see = (q, r) => { low = Math.max(low, q[1] + r); };
  if (o.air) low = (L.th + L.sh) * 0.95 + sole; else { see(J.nF, sole); see(J.fF, sole); see(J.nK, L.leg); see(J.fK, L.leg); see(J.hip, L.hip); see(J.neck, L.chest * .8); see(J.head, 12); }
  x.save(); x.scale(o.size * o.face, o.size);
  if (o.only) { x.translate(0, -low); body(x, cls, L, J, art, o); }
  else {
    const k = o.fine || SPRITE * (o.size > 1.3 ? o.size : 1), w = Math.round((BX.l + BX.r) * k), h = Math.round((BX.t + BX.b) * k); work = sheet(work, w, h); const a = work.getContext('2d'); a.save(); a.scale(k, k); a.translate(BX.l, BX.t - low); body(a, cls, L, J, art, o); a.restore();
    const wash = o.flash ? 'rgba(255,255,255,.8)' : o.frozen ? 'rgba(150,222,250,.62)' : o.grey ? 'rgba(96,90,120,.5)' : ''; if (wash) { a.globalCompositeOperation = 'source-atop'; a.fillStyle = wash; a.fillRect(0, 0, w, h); a.globalCompositeOperation = 'source-over'; }
    edge = sheet(edge, w, h); const b = edge.getContext('2d'), n = Math.max(1, Math.round(k * .62)); for (const [dx, dy] of [[n, 0], [-n, 0], [0, n], [0, -n]]) b.drawImage(work, dx, dy); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#120c1c'; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'source-over'; b.drawImage(work, 0, 0);
    edgeBox = BX; x.imageSmoothingEnabled = !!o.fine; x.drawImage(edge, -BX.l, -BX.t, BX.l + BX.r, BX.t + BX.b); x.imageSmoothingEnabled = true; x.translate(0, -low);
  }
  if (o.bones) { const Q = (a, b, c) => line(x, [J[a], J[b]], 1.4, c); for (const [a, b] of [['hip', 'neck'], ['neck', 'head'], ['nS', 'nE'], ['nE', 'nH'], ['nHip', 'nK'], ['nK', 'nF'], ['nF', 'nT']]) Q(a, b, '#ff3b4e'); for (const [a, b] of [['fS', 'fE'], ['fE', 'fH'], ['fHip', 'fK'], ['fK', 'fF'], ['fF', 'fT']]) Q(a, b, '#38b6ff'); for (const k of ['hip', 'neck', 'head', 'nS', 'nE', 'nH', 'nK', 'nF', 'fS', 'fE', 'fH', 'fK', 'fF']) { x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = .8; x.beginPath(); x.arc(J[k][0], J[k][1], 1.6, 0, 7); x.fill(); x.stroke(); } }
  x.restore(); const w = q => [q[0] * o.size * o.face, (q[1] - low) * o.size]; return { near: w(J.nP), far: w(J.fP), head: w(J.head), foot: w(J.nT), tip: J.tip ? w(J.tip) : w(J.nP), J, low, E: J.E };
}
function face(x, cls, o) { // just the head, centred on 0,0, for name plates
  const art = ART[cls] || {}, L = o.alt ? Object.assign({}, LOOK[cls], ALT[cls]) : LOOK[cls], hp = o.mood === 'x' && art.headOut || art.head; x.save(); if (o.grey) x.globalAlpha *= .5;
  if (L.mask) { mask(x, L, o.mood, base(cls) === 'boxer'); if (L.hat) hat(x, L); } else if (hp) part(x, hp, [0, L.hd], [0, 0]); else head(x, cls, L, o.mood, 0); x.restore();
}
const last = () => ({ c: edge, b: edgeBox }); // the sprite that was just drawn
root.FIGURE = { last, base, face, LOOK, ALT, IDLE, SHEET, PARTS, ART, load, animate, skeleton, figure, head, poly, line, limb, mix, INK };
})(globalThis);
