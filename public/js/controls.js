// controls.js: thumbs and keys in, button presses out. On the PC version this file
// moves to the phone and sends the same presses over the network.
(function (root) {
'use strict';
const P = root.PICTURE, INK = P.INK, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const RING = 31, RUN = 45; // stick: past RUN units you run
const C = { style: 'flick', on: false, fighter: null, press: () => {}, flash: 0, buttons: [], stick: { id: null, ox: 0, oy: 0, x: 0, y: 0 }, held: {}, keys: {} };
let v = { w: 640, h: 360, pad: 14 };
const FLICKS = [['tap', 0, 0], ['up', 0, -1], ['down', 0, 1], ['hold', 0, 0]];
C.layout = (w, h, pad, k) => { // k makes everything bigger, for a phone that is only a controller
  k = k || 1; v = { w, h, pad, k }; const R = w - pad, B = h, b = [];
  if (C.style === 'flick') b.push({ k: 'atk', t: 'Attack', x: R - 46, y: B - 50, r: 38, c: '#e5343f' }, { k: 'jump', t: 'Jump', x: R - 128, y: B - 36, r: 28, c: '#1f8a5b' }, { k: 'sp', t: 'Special', x: R - 126, y: B - 107, r: 34, c: '#4250c8' }, { k: 'def', t: 'Defend', x: R - 44, y: B - 128, r: 28, c: '#c77a12' });
  else b.push({ k: 'atk', t: 'Attack', x: R - 44, y: B - 48, r: 36, c: '#e5343f' }, { k: 'jump', t: 'Jump', x: R - 116, y: B - 32, r: 25, c: '#1f8a5b' }, { k: 'def', t: 'Defend', x: R - 34, y: B - 116, r: 25, c: '#c77a12' },
    { k: 'tap', t: '1', x: R - 171, y: B - 42, r: 23, c: '#4250c8', sp: 1 }, { k: 'up', t: '2', x: R - 152, y: B - 95, r: 23, c: '#4250c8', sp: 1 }, { k: 'down', t: '3', x: R - 98, y: B - 112, r: 23, c: '#4250c8', sp: 1 }, { k: 'hold', t: '4', x: R - 82, y: B - 166, r: 23, c: '#4250c8', sp: 1 });
  if (k !== 1) for (const q of b) { q.x = R - (R - q.x) * k; q.y = B - (B - q.y) * k; q.r *= k; }
  C.buttons = b;
};
const nearest = (x, y) => { let best = null, bd = 1e9; for (const b of C.buttons) { const d = Math.hypot(x - b.x, y - b.y) - b.r; if (d < bd) { bd = d; best = b; } } return bd < 26 ? best : null; };
C.down = (id, x, y, t) => {
  if (!C.on) return;
  if (x < v.w * .46) { if (C.stick.id === null) { C.stick = { id, ox: clamp(x, v.pad + 34 * v.k, v.w * .4), oy: clamp(y, 90, v.h - 34 * v.k), x, y }; } return; }
  const b = nearest(x, y); if (!b) return; C.held[id] = { b, x, y, t, done: false };
  if (b.k === 'atk' || b.k === 'jump') C.press(b.k); else if (b.sp) C.press(b.k);
};
C.move = (id, x, y) => {
  if (C.stick.id === id) { C.stick.x = x; C.stick.y = y; const dx = x - C.stick.ox, dy = y - C.stick.oy, d = Math.hypot(dx, dy), far = 62 * v.k; if (d > far) { C.stick.ox += dx * (1 - far / d); C.stick.oy += dy * (1 - far / d); } return; }
  const h = C.held[id]; if (!h || h.done || h.b.k !== 'sp') return; const dy = y - h.y; if (Math.abs(dy) > 17 * v.k) { h.done = true; C.press(dy < 0 ? 'up' : 'down'); }
};
C.up = (id, x, y, t) => { if (C.stick.id === id) { C.stick.id = null; return; } const h = C.held[id]; if (h) { if (h.b.k === 'sp' && !h.done) C.press('tap'); delete C.held[id]; } };
C.clear = () => { C.stick.id = null; C.held = {}; C.keys = {}; };
const KEY = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'n', s: 'n', Shift: 'run', l: 'def' };
const TAP = { j: 'atk', k: 'jump', u: 'tap', i: 'up', o: 'down', p: 'hold' };
C.key = (e, down) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (KEY[k]) { C.keys[KEY[k]] = down; return true; } if (TAP[k]) { if (down && !e.repeat) C.press(TAP[k]); return true; } return false; };
C.read = (input, now) => { // fill in the fighter's input for this step
  const s = C.stick, K = C.keys; let mx = 0, mz = 0, run = false;
  if (s.id !== null) { const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy); if (d > 7 * v.k) { const m = Math.min(1, d / RING / v.k); mx = dx / d * m; mz = dy / d * m; run = d > RUN * v.k && Math.abs(dx) > Math.abs(dy) * .8; } }
  if (K.l || K.r || K.u || K.n) { mx = (K.r ? 1 : 0) - (K.l ? 1 : 0); mz = (K.n ? 1 : 0) - (K.u ? 1 : 0); run = !!K.run; }
  input.mx = mx; input.mz = mz; input.run = run; input.def = !!K.def || Object.values(C.held).some(h => h.b.k === 'def');
  for (const h of Object.values(C.held)) if (h.b.k === 'sp' && !h.done && now - h.t > 300) { h.done = true; C.press('hold'); }
};
C.draw = (x, now) => {
  const f = C.fighter; if (!f || !C.on) return;
  const s = C.stick, live = s.id !== null, z = v.k, ox = live ? s.ox : v.pad + 62 * z, oy = live ? s.oy : v.h - 62 * z, dx = live ? s.x - ox : 0, dy = live ? s.y - oy : 0, d = Math.hypot(dx, dy), run = d > RUN * z && Math.abs(dx) > Math.abs(dy) * .8, k = d > 58 * z ? 58 * z / d : 1;
  x.globalAlpha = live ? .8 : .5; x.fillStyle = 'rgba(34,26,51,.45)'; x.beginPath(); x.arc(ox, oy, 56 * z, 0, 7); x.fill(); x.lineWidth = run ? 5 : 2.5; x.strokeStyle = run ? '#ffd23f' : 'rgba(255,246,228,.55)'; x.beginPath(); x.arc(ox, oy, 54 * z, 0, 7); x.stroke(); x.lineWidth = 1.6; x.strokeStyle = 'rgba(255,246,228,.4)'; x.beginPath(); x.arc(ox, oy, RING * z, 0, 7); x.stroke();
  x.fillStyle = INK; x.beginPath(); x.arc(ox + dx * k, oy + dy * k, 25 * z, 0, 7); x.fill(); x.fillStyle = run ? '#ffd23f' : '#fff6e4'; x.beginPath(); x.arc(ox + dx * k, oy + dy * k, 22 * z, 0, 7); x.fill();
  x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'middle'; if (run) { x.font = '700 11px "Barlow Semi Condensed", sans-serif'; x.fillStyle = INK; x.fillText('Run', ox + dx * k, oy + dy * k); }
  for (const b of C.buttons) {
    const h = Object.values(C.held).find(q => q.b === b), on = !!h, sp = f.c.specials, cost = b.sp ? sp[b.k].cost : b.k === 'sp' ? Math.min(...Object.values(sp).map(q => q.cost)) : 0, poor = cost > f.mp;
    x.globalAlpha = on ? .98 : poor ? .42 : .78; x.fillStyle = INK; x.beginPath(); x.arc(b.x, b.y, b.r + 2.5, 0, 7); x.fill(); x.fillStyle = on ? P.mix(b.c, '#ffffff', .35) : b.c; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.fill(); x.fillStyle = P.mix(b.c, '#ffffff', .22); x.beginPath(); x.ellipse(b.x, b.y - b.r * .42, b.r * .68, b.r * .34, 0, 0, 7); x.fill();
    x.globalAlpha = 1; x.fillStyle = '#fff'; x.font = '700 ' + (b.sp ? 17 : b.r > 33 * z ? 13.5 : 12) * z + 'px "Barlow Semi Condensed", "Arial Narrow", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.t, b.x, b.y + 1);
    if (b.k === 'sp') { // marks for flick up, flick down and hold: bright when there is enough mana
      const tri = (dir, ok) => { x.fillStyle = ok ? '#ffd23f' : 'rgba(255,255,255,.3)'; x.beginPath(); x.moveTo(b.x - 6 * z, b.y + dir * 17 * z); x.lineTo(b.x + 6 * z, b.y + dir * 17 * z); x.lineTo(b.x, b.y + dir * 25 * z); x.fill(); }; tri(-1, f.mp >= sp.up.cost); tri(1, f.mp >= sp.down.cost);
      x.lineWidth = 3.5; x.strokeStyle = f.mp >= sp.hold.cost ? '#ffd23f' : 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(b.x, b.y, b.r - 1.5, 0, 7); x.stroke();
      if (h && !h.done) { x.lineWidth = 7; x.strokeStyle = '#fff'; x.beginPath(); x.arc(b.x, b.y, b.r + 6, -Math.PI / 2, -Math.PI / 2 + clamp((now - h.t) / 300, 0, 1) * Math.PI * 2); x.stroke(); }
    }
  }
  if (C.flash > 0) { C.flash--; const b = C.buttons.find(q => q.k === 'sp' || q.sp); x.globalAlpha = Math.min(1, C.flash / 14); P.label(x, 'Not enough mana', clamp(b.x, 80, v.w - 74), C.style === 'flick' ? v.h - 160 * z : v.h - 205, 12, '#8fe0ff'); x.globalAlpha = 1; }
};
root.CONTROLS = C;
})(globalThis);
