// stages.js: the co-op stages, drawn in code. Chapter 1 is Hong Kong: the crossing, the pier, the ferry.
// World units: W wide, 607 tall. Each stage says where its walking area is. Our own signs and liveries only, no real brands.
(function (root) {
'use strict';
const mix = root.FIGURE.mix, dk = (c, k) => mix(c, '#141230', k === undefined ? .35 : k), lt = (c, k) => mix(c, '#fff2d0', k === undefined ? .3 : k), lerp = (a, b, k) => a + (b - a) * k;
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
function kit(x, seed) { // small drawing helpers shared by the stages
  const r = rng(seed), R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, P = (pts, c) => { x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fillStyle = c; x.fill(); };
  const L = (a, b, c, d, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'butt'; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }, O = (a, b, rx, ry, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fill(); };
  const G = (a, b, rad, c, al) => { const g = x.createRadialGradient(a, b, 0, a, b, rad); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = al; x.fillStyle = g; x.fillRect(a - rad, b - rad, rad * 2, rad * 2); x.restore(); };
  const V = (a, b, w, h, stops) => { const g = x.createLinearGradient(0, b, 0, b + h); stops.forEach(([k, c]) => g.addColorStop(k, c)); x.fillStyle = g; x.fillRect(a, b, w, h); };
  // an office block with lit windows. night 0 to 1 = how many are lit
  const block = (a, top, base, w, c, night, gap) => { gap = gap || 5; R(a, top, w, base - top, c); R(a, top, w * .24, base - top, dk(c, .24)); R(a + w * .84, top, w * .16, base - top, lt(c, .2)); for (let y = top + 4; y < base - 2; y += gap) { R(a + 1.5, y, w - 3, .9, dk(c, .18)); for (let i = 2; i < w - 4; i += 4.4) if (r() < night) R(a + i, y + 1.4, 2.8, 2.2, r() < .72 ? '#ffe2a0' : '#cfe6ff'); } R(a, top, w, 1.6, lt(c, .35)); };
  const ring = (a, b, q) => { O(a, b, q, q, '#e9e2d2'); for (let i = 0; i < 4; i++) { x.strokeStyle = '#d2503c'; x.lineWidth = q * .42; x.beginPath(); x.arc(a, b, q * .78, i * Math.PI / 2 + .25, i * Math.PI / 2 + .75); x.stroke(); } };
  return { r, R, P, L, O, G, V, block, ring };
}
// The view across Victoria Harbour to Hong Kong Island: hills, towers, the curved convention hall. base = the waterline.
function island(x, K, a0, a1, base, night, s) {
  const { r, P, R, O, L, block, G } = K, w = a1 - a0, X = k => a0 + k * w, hill = (pts, c) => P([[a0, base], ...pts.map(([k, h]) => [X(k), base - h * s]), [a1, base]], c);
  hill([[0, 60], [.07, 78], [.14, 66], [.22, 84], [.3, 70], [.36, 92], [.42, 116], [.47, 110], [.53, 82], [.6, 74], [.68, 80], [.76, 104], [.82, 112], [.88, 92], [.94, 84], [1, 96]], night > .3 ? '#1f2c4a' : '#3b5560'); hill([[0, 40], [.1, 58], [.2, 46], [.3, 56], [.4, 82], [.48, 78], [.56, 54], [.7, 52], [.8, 78], [.9, 60], [1, 66]], night > .3 ? '#26355a' : '#48685f');
  const pal = night > .3 ? ['#33446e', '#3d4a78', '#2f4a6b', '#46466f', '#39527d'] : ['#7f8fa8', '#9a9fb0', '#6f86a0', '#a59a98', '#88a0b4', '#b3aaa2'];
  for (let i = 0; i < 46; i++) { const q = X(i / 46 + (r() - .5) * .012), bw = w * (.014 + r() * .012), h = (30 + r() * 52 + (i % 7 === 3 ? 26 : 0)) * s; block(q, base - h, base, bw, pal[Math.floor(r() * pal.length)], night, 4.4); }
  for (const [k, h, bw, c] of [[.27, 88, .022, '#5f7f9c'], [.335, 74, .03, '#8d8f9e'], [.45, 96, .02, '#6a5a78'], [.545, 112, .026, '#a9b8c6'], [.585, 126, .032, '#2d3142'], [.64, 92, .03, '#74889c'], [.905, 104, .034, '#6f8ba4'], [.955, 86, .034, '#8e95a6']]) block(X(k), base - h * s, base, bw * w, night > .3 ? mix(c, '#26315c', .45) : c, night, 4.6);
  { const a = X(.845), bw = w * .032, c = night > .3 ? '#4c6286' : '#7f9aa4', h = 158 * s; block(a, base - h, base, bw, c, night, 5); P([[a + bw * .12, base - h], [a + bw * .88, base - h], [a + bw * .5, base - h - 26 * s]], night > .3 ? '#c79a55' : '#9c8f6a'); L(a + bw * .5, base - h - 24 * s, a + bw * .5, base - h - 56 * s, 1.4, '#cfd6e2'); if (night > .3) G(a + bw / 2, base - h - 10 * s, 30 * s, '#ffd98a', .5); } // the tall tower with a pyramid top and mast
  { const a = X(.69), bw = w * .155, y = base; R(a + bw * .06, y - 26 * s, bw * .9, 26 * s, night > .3 ? '#5d7fa0' : '#9cc0c6'); for (let i = 0; i < 16; i++) R(a + bw * (.08 + i * .055), y - 25 * s, 1, 25 * s, night > .3 ? '#ffe2a0' : '#6f97a2'); // convention hall: overlapping wing roofs
    const wing = (p, q, h, c) => { x.beginPath(); x.moveTo(a + bw * p, y - 22 * s); x.quadraticCurveTo(a + bw * (p + q) / 2, y - h * s, a + bw * q, y - 24 * s); x.quadraticCurveTo(a + bw * (p + q) / 2, y - (h - 17) * s, a + bw * p, y - 22 * s); x.fillStyle = c; x.fill(); }; wing(.28, 1.06, 62, night > .3 ? '#8ea3bd' : '#c5ccd0'); wing(.06, .78, 74, night > .3 ? '#b9c9dc' : '#e6eaea'); wing(-.06, .42, 54, night > .3 ? '#8ea3bd' : '#cdd5d8'); R(a, y - 3, bw, 3, '#4a5a62'); }
  R(a0, base - 2, w, 2.4, night > .3 ? '#1a2442' : '#5f7a78');
}
function sea(K, a, b, w, h, top, low, glint) { const { r, R, V } = K; V(a, b, w, h, [[0, top], [1, low]]); for (let i = 0; i < w * h / 90; i++) { const k = r(), y = b + k * h; R(a + r() * w, y, 3 + k * 13 * r() + 2, .8 + k * .9, r() < .62 ? mix(top, '#0d1b33', .3) : glint); } }
// A green and white harbour ferry, side on. a, b = left end at the waterline.
function ferry(x, K, a, b, s, night) {
  const { R, P, O, L, G, ring } = K, q = (u, v) => [a + u * s, b - v * s], box = (u, v, w, h, c) => R(a + u * s, b - (v + h) * s, w * s, h * s, c), green = night ? '#1f7a52' : '#2f8f5c', cream = night ? '#d9d6c8' : '#efeadb', glass = night ? '#ffdf9a' : '#3c4a5c';
  P([q(-6, 30), q(526, 30), q(512, 0), q(12, 0)], green); P([q(-6, 30), q(526, 30), q(525, 25), q(-5, 25)], lt(green, .3)); P([q(10, 6), q(514, 6), q(512, 0), q(12, 0)], dk(green, .45)); for (let i = 0; i < 9; i++) O(a + (50 + i * 53) * s, b - 15 * s, 4.4 * s, 4.4 * s, '#26293a');
  box(8, 30, 504, 34, dk(green, .3)); for (let i = 0; i < 25; i++) { box(14 + i * 20, 38, 15, 20, night ? '#e9b96a' : '#4a4038'); box(14 + i * 20, 50, 15, 8, glass); } box(2, 62, 516, 9, green); box(2, 68, 516, 3, lt(green, .4)); // lower deck
  box(10, 71, 500, 14, cream); box(10, 82, 500, 3, dk(cream, .14)); for (let i = 0; i < 17; i++) ring(a + (26 + i * 29.3) * s, b - 78 * s, 5 * s); box(16, 85, 488, 24, dk(cream, .55)); for (let i = 0; i < 24; i++) { box(20 + i * 20.2, 87, 15, 19, glass); box(20 + i * 20.2, 100, 15, 6, night ? '#fff3cf' : '#7f93a8'); } for (let i = 0; i < 25; i++) box(16 + i * 20.2, 85, 3.4, 24, cream); // upper deck
  P([q(-2, 109), q(520, 109), q(498, 117), q(22, 117)], cream); P([q(-2, 109), q(520, 109), q(519, 111.4), q(-1, 111.4)], dk(cream, .3)); box(206, 117, 44, 16, cream); box(206, 130, 44, 3, dk(cream, .2)); box(268, 117, 26, 26, green); box(268, 134, 26, 5, cream); box(268, 117, 7, 26, dk(green, .3)); L(...q(228, 133), ...q(228, 178), 2.4 * s, cream); L(...q(228, 172), ...q(196, 118), 1 * s, dk(cream, .2)); L(...q(228, 172), ...q(262, 118), 1 * s, dk(cream, .2)); L(...q(216, 160), ...q(240, 160), 1.8 * s, cream); // roof, bridge, funnel, mast
  if (night) { G(...q(260, 60), 250 * s, '#ffb95a', .3); G(...q(228, 178), 26 * s, '#fff0c0', .8); }
}

function minibus(x, K) { const { R, P, O, G } = K, wheel = (a, b, s) => { O(a, b, s, s, '#17172a'); O(a, b, s * .55, s * .55, '#8d92a6'); O(a, b, s * .22, s * .22, '#3a3c52'); }; const a = 0, b = 0; R(a + 4, b - 2, 100, 4, 'rgba(12,10,28,.5)'); R(a, b - 48, 104, 44, '#efe6cc'); R(a, b - 48, 104, 10, '#2f9a63'); P([[a, b - 48], [a + 104, b - 48], [a + 98, b - 53], [a + 6, b - 53]], '#4fbf80'); R(a, b - 12, 104, 8, '#c9bfa4'); for (let i = 0; i < 4; i++) { R(a + 6 + i * 19, b - 35, 16, 13, '#3a4a68'); R(a + 6 + i * 19, b - 35, 16, 4, '#6d86ad'); } R(a + 84, b - 35, 18, 15, '#5d78a5'); R(a + 88, b - 34, 5, 12, '#9db8dc'); R(a + 100, b - 16, 5, 5, '#fff3c0'); G(a + 104, b - 14, 30, '#ffe9a8', .6); R(a, b - 17, 4, 6, '#ff5a4a'); wheel(a + 20, b - 4, 7); wheel(a + 82, b - 4, 7); }
function taxi(x, K) { const { R, P, O, G } = K, wheel = (a, b, s) => { O(a, b, s, s, '#17172a'); O(a, b, s * .55, s * .55, '#8d92a6'); O(a, b, s * .22, s * .22, '#3a3c52'); }; const a = 0, b = 0, c = '#cf2f35'; R(a + 4, b - 2, 92, 4, 'rgba(12,10,28,.5)'); P([[a, b - 8], [a + 2, b - 21], [a + 20, b - 24], [a + 30, b - 37], [a + 62, b - 37], [a + 75, b - 23], [a + 93, b - 20], [a + 95, b - 8]], c); P([[a + 30, b - 37], [a + 62, b - 37], [a + 65, b - 34], [a + 27, b - 34]], '#f3efe6'); P([[a + 24, b - 24], [a + 31, b - 33.4], [a + 45, b - 33.4], [a + 45, b - 24]], '#36425f'); P([[a + 48, b - 24], [a + 48, b - 33.4], [a + 61, b - 33.4], [a + 70, b - 24]], '#4b5c82'); R(a + 1, b - 13, 94, 2, '#e8e2d4'); R(a + 40, b - 41, 12, 4, '#ffe9a0'); G(a + 46, b - 39, 18, '#ffd76a', .7); R(a + 91, b - 19, 5, 4, '#fff3c0'); G(a + 95, b - 17, 30, '#ffe9a8', .6); R(a, b - 19, 3, 5, '#ff7a5a'); R(a + 46, b - 23, 1, 13, '#8a1c26'); wheel(a + 21, b - 7, 7.4); wheel(a + 74, b - 7, 7.4); }
const SIZE = { taxi: 96, minibus: 104 };
function vehicle(x, kind, X, Y, dir, s) { // X, Y = middle of the vehicle, on the ground
  x.save(); x.translate(X, Y); x.scale(s * dir, s); x.translate(-SIZE[kind] / 2, 0); (kind === 'taxi' ? taxi : minibus)(x, kit(x, 3)); x.restore();
}

function centralSky(x, W) {
  const { r, R, P, L, O, G } = kit(x, 41); x.save(); const extra = W - 1080; if (extra > 0) { x.translate(extra, 0); W = 1080; }

  /* sky and towers */
  { const g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#22335f'); g.addColorStop(.45, '#54619a'); g.addColorStop(.8, '#c58296'); g.addColorStop(1, '#f2ad82'); x.fillStyle = g; x.fillRect(-extra, 0, W + extra, 320); }
  for (const [a, b, w, h] of [[230, 52, 60, 5], [262, 46, 40, 5], [820, 84, 70, 6], [860, 77, 36, 5], [640, 30, 44, 4], [120, 120, 60, 5]]) { O(a, b, w, h, '#d99aa6'); O(a + 6, b - 2, w * .7, h * .6, '#f0b9ac'); }
  const tower = (a, top, w, c, o) => { // glass office tower with lit floors
    R(a, top, w, 330 - top, c); R(a, top, w * .22, 330 - top, dk(c, .28)); R(a + w * .82, top, w * .18, 330 - top, lt(c, .22)); for (let y = top + 6; y < 320; y += 6) { R(a + 2, y, w - 4, 1, dk(c, .22)); for (let i = 3; i < w - 6; i += 6) if (r() < (o && o.lit || .22)) R(a + i, y + 1.6, 4, 3, r() < .7 ? '#ffe2a0' : '#bfe0ff'); }
  };
  if (extra > 0) for (const [a, t, w, c] of [[-60, 84, 58, '#4f5f92'], [-128, 30, 60, '#546b9b'], [-196, 110, 60, '#5b5a8a'], [-262, 66, 56, '#46618a'], [-330, 122, 62, '#5d5788'], [-400, 48, 60, '#48628f'], [-470, 100, 60, '#4d608e'], [20, 128, 60, '#48628f'], [84, 104, 56, '#5d5788']]) tower(a, t, w, c);
  tower(150, 92, 62, '#4d608e'); tower(248, 60, 54, '#5b5a8a'); tower(316, 112, 70, '#46618a'); tower(640, 96, 58, '#4f5f92'); tower(712, 38, 66, '#546b9b'); tower(792, 118, 60, '#5d5788'); tower(868, 70, 58, '#48628f');
  { const a = 432, w = 104, c = '#6d86b8'; // the tallest tower, stepping in towards a crown of fins
    for (const [i, t] of [[0, 118], [5, 74], [10, 44], [16, 24]]) { R(a + i, t, w - i * 2, 330 - t, c); R(a + i, t, 16, 330 - t, dk(c, .28)); R(a + w - i - 12, t, 12, 330 - t, lt(c, .28)); }
    for (let i = 18; i < w - 18; i += 5) R(a + i, 24, 1.2, 300, dk(c, .16)); for (let y = 34; y < 320; y += 7) for (let i = 20; i < w - 24; i += 7) if (r() < .3) R(a + i, y, 4.6, 3.4, r() < .75 ? '#ffe7ae' : '#d4ecff');
    for (let i = 16; i <= w - 18; i += 6) { const k = Math.abs(i - w / 2) / (w / 2); P([[a + i, 26], [a + i + 3, 26], [a + i + 2.4, 6 + k * 14], [a + i + .8, 6 + k * 14]], lt(c, .5)); } G(a + w / 2, 20, 60, '#cfe2ff', .35); }

  x.restore();
}
function peach(x, a, b, s) { // a plump fruit with a curved seam, a small tip at the bottom and two leaves
  const draw = (c, f) => { x.fillStyle = c; x.beginPath(); f(); x.fill(); }; x.save(); x.translate(a, b); x.scale(s, s);
  const fruit = () => { x.moveTo(-1, -13); x.bezierCurveTo(6, -21, 26, -18, 26, 1); x.bezierCurveTo(26, 15, 13, 22, 2, 27); x.bezierCurveTo(-11, 23, -26, 15, -26, 1); x.bezierCurveTo(-26, -18, -9, -21, -1, -13); };
  draw('#ffffff', fruit); x.save(); x.beginPath(); fruit(); x.clip(); draw('#dfe7f6', () => { x.moveTo(-26, 4); x.bezierCurveTo(-20, 20, -4, 22, 2, 28); x.lineTo(-30, 30); x.lineTo(-30, 4); }); x.restore();
  draw('#2d2c4c', () => { x.moveTo(-1.6, -14); x.bezierCurveTo(-13, -6, -13, 8, -4, 17); x.bezierCurveTo(-9, 7, -8, -5, .6, -13); }); // the seam
  draw('#ffffff', () => { x.moveTo(1, -18); x.bezierCurveTo(4, -31, 17, -34, 28, -29); x.bezierCurveTo(23, -19, 12, -15, 1, -18); }); draw('#ffffff', () => { x.moveTo(-3, -18.4); x.bezierCurveTo(-7, -28, -17, -30, -25, -25); x.bezierCurveTo(-20, -17, -12, -15, -3, -18.4); });
  x.strokeStyle = '#2d2c4c'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(4, -19.4); x.quadraticCurveTo(13, -23, 22, -27); x.moveTo(-6, -19.4); x.quadraticCurveTo(-12, -21.6, -19, -24); x.stroke(); x.restore();
}
function centralNear(x, W) { // the junction: 1080 wide
  const { r, R, P, L, O, G } = kit(x, 57);
  /* stone blocks at each side */
  const stone = (a, top, w, c, flip) => { R(a, top, w, 440 - top, c); for (let y = top, j = 0; y < 440; y += 9, j++) { R(a, y, w, 1, dk(c, .2)); for (let i = (j % 2) * 10; i < w; i += 20) R(a + i, y, 1, 9, dk(c, .16)); } R(flip ? a : a + w - 18, top, 18, 440 - top, 'rgba(20,18,48,.28)'); R(a, top, w, 5, lt(c, .3)); };
  stone(0, 150, 126, '#7d7c90'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) R(12 + j * 34, 176 + i * 18, 24, 6, '#343550');
  stone(954, 96, 126, '#8a8590', true); for (let y = 118; y < 380; y += 7) R(1024, y, 56, 3.4, '#4b4c66');

  /* the bridge building */
  const conc = '#a7abbb', louv = '#656a80';
  for (let i = 0; i < 5; i++) { const a = 176 + i * 152; L(a + 20, 196, a + 34, 158, 3, '#5a5e74'); L(a + 100, 196, a + 84, 158, 3, '#5a5e74'); L(a + 34, 196, a + 60, 160, 2, '#7b8098'); P([[a - 8, 160], [a + 118, 142], [a + 132, 150], [a + 6, 171]], '#7e8398'); P([[a - 8, 160], [a + 6, 171], [a + 6, 174], [a - 8, 163]], '#474b62'); P([[a + 6, 171], [a + 132, 150], [a + 132, 153], [a + 6, 174]], '#4d5168'); for (let k = 1; k < 9; k++) L(a - 8 + k * 14, 160 - k * 2, a + 6 + k * 14, 171 - k * 2.3, 1, '#565b72'); } // sun shades on the roof
  R(126, 196, 828, 16, '#7fb6bb'); R(126, 196, 828, 2, '#d8f2ee'); for (let a = 130; a < 950; a += 22) R(a, 196, 1, 16, '#5f949f'); for (let i = 0; i < 26; i++) O(140 + r() * 800, 194 - r() * 5, 5 + r() * 6, 4 + r() * 3, r() < .5 ? '#3f7a55' : '#5a9a62'); // roof terrace
  R(126, 212, 828, 13, conc); R(126, 212, 828, 3, lt(conc, .4)); R(126, 222, 828, 3, dk(conc, .3));
  R(126, 225, 828, 24, louv); for (let y = 227; y < 249; y += 4) R(126, y, 828, 1.6, '#4a4e66'); R(330, 225, 420, 24, '#ffdf9f'); for (let a = 330; a < 750; a += 30) { R(a, 225, 1.4, 24, '#6c7086'); if (r() < .7) R(a + 6, 228, 18, 4, '#fff6d8'); } R(330, 241, 420, 8, '#8fc0c4'); // restaurant level
  R(118, 249, 844, 11, conc); R(118, 249, 844, 3, lt(conc, .45)); R(118, 257, 844, 3, dk(conc, .35));
  R(126, 260, 118, 112, louv); for (let y = 262; y < 372; y += 5) R(126, y, 118, 2, '#4a4e66'); R(184, 260, 2, 112, '#8d92a8'); R(836, 260, 118, 112, louv); for (let y = 262; y < 372; y += 5) R(836, y, 118, 2, '#4a4e66'); for (const a of [874, 914]) R(a, 260, 2, 112, '#8d92a8'); R(836, 316, 118, 2, '#8d92a8');
  // the lit hall behind glass
  { const a = 244, w = 592; R(a, 260, w, 112, '#e9cf9a'); R(a, 260, w, 52, '#f6e3b6'); R(a, 260, w, 10, '#c9ae83'); for (let i = 0; i < 23; i++) { P([[a + 8 + i * 25, 262], [a + 25 + i * 25, 262], [a + 27 + i * 25, 268], [a + 9 + i * 25, 268]], '#fffbe8'); P([[a + 6 + i * 25, 322], [a + 23 + i * 25, 322], [a + 25 + i * 25, 327], [a + 7 + i * 25, 327]], '#fffbe8'); }
    R(a, 308, w, 10, '#f7f3ea'); R(a, 316, w, 3, '#b9b3ad'); R(a, 298, w, 10, 'rgba(150,200,205,.55)'); R(a, 360, w, 12, '#c8a56c'); for (let i = 0; i < 9; i++) { const q = a + 24 + i * 66; R(q, 354, 38, 3, '#a9713e'); R(q + 3, 357, 2, 9, '#86562f'); R(q + 33, 357, 2, 9, '#86562f'); for (let k = 0; k < 3; k++) R(q + 5 + k * 11, 350, 6, 4, '#5a6b8c'); }
    for (let i = 0; i < 38; i++) { const up = i < 13, q = a + 8 + r() * (w - 16), b = up ? 308 : 368, h = (up ? 13 : 17) + r() * 3, c = ['#3b3f5c', '#7a3f4e', '#2f5a63', '#54456e', '#6b5a4a'][Math.floor(r() * 5)]; O(q, b - h, 2.3, 2.6, '#6d4a3a'); R(q - 2.6, b - h + 2, 5.2, h * .55, c); R(q - 2, b - h * .5, 1.7, h * .5, '#2b2a40'); R(q + .5, b - h * .5, 1.7, h * .5, '#2b2a40'); }
    for (const q of [330, 418, 660, 748]) { R(q, 260, 9, 112, '#cfd2dc'); R(q, 260, 3, 112, '#9a9fb2'); } for (let q = a; q <= a + w; q += 37) { R(q, 260, 1.6, 112, '#6f7690'); R(q + 1.6, 260, .8, 112, '#fffdf0'); } P([[a + 40, 260], [a + 74, 260], [a + 22, 372], [a - 12 + 12, 372], [a, 350]], 'rgba(255,255,255,.12)'); P([[a + 420, 260], [a + 470, 260], [a + 400, 372], [a + 350, 372]], 'rgba(255,255,255,.12)'); }
  R(503, 260, 74, 112, 'rgba(34,34,60,.78)'); peach(x, 540, 317, 1.12); G(540, 314, 84, '#cfe0ff', .5); // our own sign: a white, back-lit peach
  R(118, 372, 844, 12, conc); R(118, 372, 844, 3, lt(conc, .5)); R(118, 381, 844, 3, dk(conc, .4));
  // under the bridge: the road running away
  R(118, 384, 844, 50, '#1d1b31'); for (let a = 140; a < 950; a += 34) R(a, 387, 16, 2, '#ffe6a8'); P([[430, 432], [650, 432], [575, 396], [505, 396]], '#34344c'); R(500, 392, 80, 8, '#f0a77f'); R(500, 396, 80, 5, '#5a4f6d'); L(540, 398, 540, 432, 1.4, '#d9d4c0');
  for (const [a, b, s, c] of [[520, 406, 1.4, '#fff3c0'], [530, 406, 1.4, '#fff3c0'], [508, 418, 2.2, '#fff3c0'], [522, 418, 2.2, '#fff3c0'], [556, 408, 1.5, '#ff5a4a'], [566, 408, 1.5, '#ff5a4a'], [566, 420, 2.2, '#ff5a4a'], [582, 420, 2.2, '#ff5a4a']]) { O(a, b, s, s, c); G(a, b, s * 7, c, .5); }
  for (const a of [118, 300, 770, 932]) { R(a, 384, 30, 50, '#5d6079'); R(a, 384, 8, 50, '#41445d'); R(a + 22, 384, 8, 50, '#787c95'); } R(148, 398, 152, 36, '#2a2840'); for (const a of [170, 220, 262]) R(a, 402, 26, 26, '#453f5e'); R(800, 398, 132, 36, '#2a2840'); R(820, 402, 90, 24, '#3c3856');

  /* the street */
  { const g = x.createLinearGradient(0, 428, 0, 566); g.addColorStop(0, '#3d4056'); g.addColorStop(1, '#5c6076'); x.fillStyle = g; x.fillRect(0, 428, W, 140); } R(0, 426, W, 5, '#9a9cab'); R(0, 430, W, 2, '#2b2c42');
  for (let i = 0; i < 420; i++) R(r() * W, 434 + r() * 126, 1 + r() * 3, 1, r() < .5 ? '#4a4d64' : '#686c84'); for (let i = 0; i < 9; i++) O(r() * W, 440 + r() * 112, 20 + r() * 44, 2 + r() * 3, 'rgba(38,40,60,.35)');
  { const X = (u, v) => lerp(lerp(306, 806, u), lerp(196, 916, u), v), Y = v => lerp(446, 555, Math.pow(v, 1.12)), at = (u, v) => [X(u, v), Y(v)], Yel = '#e9b93a', n = 9, asp = .62; x.save(); x.beginPath(); [at(0, 0), at(1, 0), at(1, 1), at(0, 1)].forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.clip(); // yellow box junction
    for (let i = -n; i <= n * 2; i++) for (const s of [1, -1]) { x.strokeStyle = '#d9a832'; x.lineWidth = 2.3; x.beginPath(); for (let k = 0; k <= 12; k++) { const v = k / 12, u = i / n + s * v * asp; k ? x.lineTo(...at(u, v)) : x.moveTo(...at(u, v)); } x.stroke(); } x.restore(); x.strokeStyle = Yel; x.lineWidth = 4; x.lineJoin = 'miter'; x.beginPath(); [at(0, 0), at(1, 0), at(1, 1), at(0, 1)].forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.stroke(); }
  for (let i = 0; i < 6; i++) P([[958 + i * 24 - 26, 450], [968 + i * 24 - 26, 450], [990 + i * 27, 552], [975 + i * 27, 552]], '#d8d8d4'); for (let i = 0; i < 4; i++) P([[24 + i * 40 + 26, 492], [50 + i * 40 + 26, 492], [46 + i * 40 + 23, 496], [18 + i * 40 + 23, 496]], '#cfcfcd'); // crossing and lane marks
  G(540, 446, 330, '#c98b45', .42); G(230, 440, 150, '#7a6a3a', .3);

  /* things along the back kerb */
  const lamp = (a, top, d) => { R(a, top, 3, 430 - top, '#6a6f86'); R(a, top, 1, 430 - top, '#8f94aa'); L(a + 1.5, top + 1, a + d * 26, top - 5, 2.4, '#6a6f86'); O(a + d * 28, top - 4, 7, 2.4, '#fff4cf'); G(a + d * 28, top - 2, 46, '#ffdf9a', .5); };
  const light = (a, c) => { R(a, 372, 3, 58, '#33364c'); R(a - 5, 350, 12, 28, '#1f2135'); [['#ff5a4a', 0], ['#ffc24a', 1], ['#5fe08a', 2]].forEach(([q, i]) => { O(a + 1, 355 + i * 9, 3, 3, dk(q, .7)); }); };
  const rail = (a, b) => { R(a, 410, b - a, 2, '#9ea3b8'); R(a, 424, b - a, 2, '#7d829a'); for (let q = a; q <= b; q += 5) R(q, 411, 1.2, 16, '#7d829a'); };
  const tree = (a, b, s) => { P([[a - 4 * s, 428], [a + 5 * s, 428], [a + 3 * s, b], [a - 2 * s, b]], '#4a3a3a'); L(a, b + 30 * s, a - 22 * s, b - 6 * s, 4 * s, '#4a3a3a'); L(a, b + 24 * s, a + 24 * s, b - 8 * s, 4 * s, '#4a3a3a'); for (const [c, n, dx, dy, k] of [['#1f4a3c', 26, 0, 6, 1], ['#33704a', 24, 3, -2, .86], ['#5d9a52', 16, 9, -9, .66], ['#93bf62', 8, 15, -14, .5]]) for (let i = 0; i < n; i++) { const t = r() * 6.3, q = Math.sqrt(r()) * 46 * s * k; O(a + dx * s + Math.cos(t) * q * 1.25, b - 16 * s + dy * s + Math.sin(t) * q * .72, (7 + r() * 7) * s, (5 + r() * 4) * s, c); } };
  lamp(330, 268, 1); lamp(792, 262, -1); rail(0, 190); rail(930, 1080); tree(70, 330, 1.25); tree(176, 352, .85); tree(1050, 366, .8);
  const wheel = (a, b, s) => { O(a, b, s, s, '#17172a'); O(a, b, s * .55, s * .55, '#8d92a6'); O(a, b, s * .22, s * .22, '#3a3c52'); };
  x.save(); x.translate(214, 434); minibus(x, kit(x, 3)); x.restore();
  { const a = 640, b = 436, c = '#7a3fa6'; R(a + 4, b - 2, 186, 4, 'rgba(12,10,28,.5)'); R(a, b - 84, 190, 78, c); R(a, b - 84, 190, 4, lt(c, .35)); R(a, b - 34, 190, 28, '#efeaf4'); R(a, b - 34, 190, 3, '#cfc4dc'); P([[a + 40, b - 84], [a + 96, b - 84], [a + 70, b - 34], [a + 18, b - 34]], lt(c, .18)); P([[a + 104, b - 84], [a + 116, b - 84], [a + 90, b - 34], [a + 78, b - 34]], '#ffc64a'); // open-top sightseeing bus, plain livery
    for (let i = 0; i < 5; i++) { R(a + 12 + i * 28, b - 60, 24, 18, '#2c3550'); R(a + 12 + i * 28, b - 60, 24, 5, '#5f78a4'); } R(a + 158, b - 60, 30, 26, '#43557c'); R(a + 164, b - 58, 8, 22, '#8fa9d0'); P([[a + 152, b - 84], [a + 190, b - 84], [a + 184, b - 100], [a + 152, b - 100]], 'rgba(150,190,220,.6)'); R(a, b - 92, 150, 2, '#d8d2e2'); for (let i = 0; i < 8; i++) { R(a + 4 + i * 19, b - 92, 1.4, 8, '#d8d2e2'); if (i % 3) { O(a + 12 + i * 18, b - 95, 3, 3.4, '#7a5240'); R(a + 8.6 + i * 18, b - 92, 7, 8, ['#d9606b', '#6fc3cf', '#ffd23f'][i % 3]); } } R(a + 186, b - 20, 5, 6, '#fff3c0'); G(a + 190, b - 17, 34, '#ffe9a8', .6); wheel(a + 30, b - 6, 10); wheel(a + 118, b - 6, 10); wheel(a + 156, b - 6, 10); }
  x.save(); x.translate(384, 438); taxi(x, kit(x, 3)); x.restore();
  light(612, -1); light(868, -1); // which lamp is lit is drawn live
  /* front kerb */
  R(0, 562, W, 5, '#c9c4bc'); R(0, 567, W, 5, '#8d8992'); R(0, 572, W, 40, '#4d4a60'); for (let a = 0; a < W; a += 30) R(a, 572, 1.4, 40, '#3f3c52'); R(0, 578, W, 9, '#c99a3a'); for (let a = 2; a < W; a += 6) for (const b of [580, 583.4]) R(a, b, 2.6, 1.8, '#e6bd5a');
}

// Stage 2: the ferry pier at Tsim Sha Tsui, looking across to Hong Kong Island. Walking area y 432 to 562, water in front.
function pierSky(x, W) {
  const K = kit(x, 97), { r, R, P, O, V } = K;
  // big evening clouds
  V(0, 0, W, 270, [[0, '#1f3566'], [.45, '#3f659c'], [.8, '#8fa9c4'], [1, '#e2c7ae']]);
  const cloud = (a, b, s, n) => { const puff = []; for (let i = 0; i < n; i++) { const t = i / (n - 1) - .5; puff.push([a + t * 190 * s + (r() - .5) * 20 * s, b - Math.cos(t * 3) * 20 * s * (0.6 + r() * .7), (17 + r() * 19) * s]); } for (const [c, dx, dy, k] of [['#50658f', 0, 9, 1.05], ['#8c9cba', -2, 2, .98], ['#cfd0d6', -5, -5, .8], ['#fbeedd', -8, -10, .52]]) for (const [px, py, q] of puff) O(px + dx * s, py + dy * s, q * k, q * k * .62, c); };
  cloud(150, 86, 1.25, 11); cloud(520, 60, 1.1, 10); cloud(840, 104, 1.35, 12); cloud(660, 146, .8, 8); cloud(1040, 52, .9, 8); cloud(360, 150, .7, 7); if (W > 1100) { cloud(1240, 96, 1.2, 11); cloud(1430, 140, .9, 8); }
  for (const [a, b, w] of [[60, 30, 120], [700, 26, 160], [300, 24, 90]]) O(a, b, w, 5, 'rgba(160,140,190,.35)');
  if (W > 1100) { island(x, K, -300, W - 690, 268, .16, .82); } island(x, K, W - 700, W + 10, 268, .16, 1.02);
  sea(K, 0, 268, W, 180, '#3f7480', '#1f4d57', '#8fc0b8'); P([[560, 268], [760, 268], [820, 300], [520, 300]], 'rgba(250,225,190,.16)');
  x.save(); x.translate(W > 1100 ? W - 1080 : 0, 0); { P([[470, 291], [512, 291], [507, 297], [474, 297]], '#e9e6dc'); R(480, 285, 18, 6, '#cfd6dc'); R(483, 286, 12, 3, '#3c5068'); for (let i = 0; i < 9; i++) O(466 - i * 9, 297 + i * .5, 8, 1.2, 'rgba(235,245,240,' + (.8 - i * .08) + ')'); } x.restore(); // small launch
}
function pierNear(x, W) { // the pier building, the clock tower and the ferry: 1080 wide
  const K = kit(x, 131), { r, R, P, L, O, G, V, ring } = K, cream = '#e8e2d0', green = '#2c8556';
  ferry(x, K, 566, 424, 1.02, .5); for (let i = 0; i < 26; i++) O(566 + r() * 520, 424 + r() * 6, 8 + r() * 12, 1.4, 'rgba(225,240,232,.5)');
  { const a = 404, w = 40, b = 432; R(a - 5, b - 62, w + 10, 62, '#c9bfa8'); R(a, 142, w, b - 142, '#a5543c'); R(a, 142, w * .26, b - 142, dk('#a5543c', .26)); for (let y = 150; y < b - 62; y += 5) R(a, y, w, .8, '#8b4431'); for (const y of [142, 204, 268, 332]) { R(a - 3, y, w + 6, 6, '#ddd3bd'); R(a - 3, y + 5, w + 6, 2, '#a99e86'); } for (const q of [0, w - 5]) R(a + q, 142, 5, b - 142, '#d6ccb6'); // clock tower: red brick, pale stone, dome
    for (const y of [222, 286, 346]) { R(a + 15, y, 10, 26, '#3a2f3c'); R(a + 15, y, 10, 4, '#d6ccb6'); } O(a + w / 2, 178, 13, 13, '#d6ccb6'); O(a + w / 2, 178, 10.5, 10.5, '#fff6dc'); L(a + w / 2, 178, a + w / 2, 170, 1.6, '#2a2436'); L(a + w / 2, 178, a + w / 2 + 6, 181, 1.6, '#2a2436'); G(a + w / 2, 178, 34, '#ffe6a8', .5);
    R(a + 3, 112, w - 6, 30, '#ddd3bd'); for (const q of [7, 17, 27]) R(a + q, 118, 6, 22, '#4b4353'); R(a, 108, w, 5, '#efe7d3'); R(a + 9, 88, w - 18, 20, '#d6ccb6'); for (const q of [12, 20]) R(a + q, 92, 5, 14, '#4b4353'); O(a + w / 2, 88, 12, 9, '#efe7d3'); R(a + w / 2 - 12, 88, 24, 2, '#c4b99f'); L(a + w / 2, 80, a + w / 2, 58, 1.6, '#efe7d3'); }
  // the pier building, along the quay
  { const b = 432, w = 392, bays = W > 1080 ? -8 : 0, from = -4 + bays * 44; R(-4, 172, 128, 60, cream); R(-4, 172, 128, 60 * .16, lt(cream, .5)); R(104, 172, 20, 60, dk(cream, .2)); P([[-4, 166], [138, 166], [132, 175], [-4, 175]], '#c9c1ac'); R(16, 188, 26, 22, '#5a6a72'); R(56, 188, 26, 22, '#5a6a72'); R(150, 196, 74, 36, dk(cream, .08)); P([[144, 191], [234, 191], [230, 198], [148, 198]], '#c9c1ac'); L(262, 230, 262, 150, 2, '#d9d3c2'); L(250, 164, 274, 164, 1.4, '#d9d3c2');
    P([[from, 226], [w + 16, 226], [w + 4, 240], [from, 240]], '#f3eedf'); P([[from, 236], [w + 8, 236], [w + 4, 242], [from, 242]], '#b7ae98'); R(from, 242, w - from - 4, b - 242, '#3a3342'); // roof edge, then the open front
    for (let i = bays; i < 9; i++) { const q = -4 + i * 44; R(q + 10, 250, 34, 74, '#5b4f58'); R(q + 10, 250, 34, 10, '#ffe0a0'); G(q + 27, 258, 34, '#ffca7a', .4); R(q + 12, 268, 30, 40, '#7a6758'); R(q + 12, 300, 30, 3, '#4a3f48'); if ((i + 9) % 3 !== 1) { R(q + 17, 278, 8, 24, '#3d4a66'); O(q + 21, 275, 3.4, 3.8, '#8a5f48'); } R(q + 10, 324, 34, 12, cream); R(q + 10, 333, 34, 3, dk(cream, .25)); R(q + 10, 336, 34, 34, '#4a4150'); R(q + 10, 338, 34, 5, '#ffe6b0'); R(q + 10, 370, 34, 62, green); R(q + 10, 370, 34, 4, lt(green, .35)); for (let k = 0; k < 4; k++) R(q + 13 + k * 8, 378, 5, 48, dk(green, .2)); R(q + 10, 424, 34, 8, dk(green, .45)); }
    for (let i = bays; i <= 9; i++) { const q = -4 + i * 44 - 3; R(q, 240, 14, 192, cream); R(q, 240, 4, 192, dk(cream, .24)); R(q + 10, 240, 4, 192, lt(cream, .6)); R(q, 366, 14, 66, green); R(q, 366, 4, 66, dk(green, .3)); R(q + 10, 366, 4, 66, lt(green, .3)); R(q - 1.5, 240, 17, 5, '#f6f1e4'); } R(228, 340, 34, 26, '#1f5a86'); R(230, 342, 30, 22, '#2c79ae'); P([[238, 358], [252, 358], [249, 362], [241, 362]], '#fff'); L(245, 346, 245, 357, 1.6, '#fff'); P([[246, 346], [252, 355], [246, 355]], '#fff'); } // a plain blue boat sign
  // quay edge
  R(0, 426, W, 7, '#8d8a86'); R(0, 426, W, 2, '#c9c4b8'); R(0, 432, W, 3, '#e0b23c');
  V(0, 435, W, 122, [[0, '#6b5f5c'], [1, '#8b7a6d']]); for (let i = 0; i < 9; i++) { const y = 435 + Math.pow(i / 9, 1.15) * 122; R(0, y, W, 1.3, '#51464a'); R(0, y + 1.3, W, .8, 'rgba(255,235,205,.16)'); } for (let i = 0; i < 9; i++) { const y0 = 435 + Math.pow(i / 9, 1.15) * 122, y1 = 435 + Math.pow((i + 1) / 9, 1.15) * 122; for (let q = (i * 67) % 130; q < W; q += 130) { R(q, y0, 1.3, y1 - y0, '#51464a'); O(q - 5, (y0 + y1) / 2, 1, .8, '#41383f'); O(q + 6, (y0 + y1) / 2, 1, .8, '#41383f'); } } // timber planks
  for (let i = 0; i < 26; i++) R(r() * W, 440 + r() * 112, 20 + r() * 50, 1, r() < .5 ? 'rgba(60,50,56,.35)' : 'rgba(255,230,200,.12)'); for (const [a, b, w, h] of [[330, 524, 90, 7], [842, 470, 76, 5], [610, 548, 70, 5], [120, 478, 60, 4]]) { O(a, b, w, h, '#5d7484'); O(a - 8, b - 1, w * .7, h * .5, '#93adb8'); } // puddles after rain
  G(200, 440, 220, '#d08a4a', .34); G(820, 440, 260, '#c98b45', .26);
  { const a = 778; P([[a, 432], [a + 96, 432], [a + 84, 396], [a + 12, 396]], '#8f8a80'); for (let i = 1; i < 6; i++) L(a + 12 - i * 2, 396 + i * 6, a + 84 + i * 2, 396 + i * 6, 1.4, '#6a655f'); for (const q of [a - 4, a + 92]) { R(q, 352, 8, 82, cream); R(q, 352, 2.4, 82, dk(cream, .25)); R(q, 404, 8, 30, green); } R(a - 8, 344, 112, 11, green); R(a - 8, 344, 112, 3, lt(green, .4)); for (let i = 0; i < 6; i++) O(a + 4 + i * 17.6, 349.6, 2, 2, '#fff0b8'); G(a + 48, 352, 70, '#ffe2a0', .4); } // gangway
  const boll = a => { O(a, 437, 13, 3.4, 'rgba(20,16,30,.45)'); R(a - 6, 420, 12, 17, '#2f3040'); R(a - 6, 420, 4, 17, '#1f2030'); O(a, 420, 9, 3.6, '#43455a'); }; for (const a of [470, 560, 940, 1040]) boll(a); x.strokeStyle = '#d9c79a'; x.lineWidth = 2; x.beginPath(); x.moveTo(560, 420); x.quadraticCurveTo(574, 426, 588, 398); x.moveTo(1040, 420); x.quadraticCurveTo(1050, 424, 1058, 398); x.stroke();
  R(508, 340, 3, 92, '#4d5568'); R(500, 334, 19, 8, '#3a4154'); O(509.5, 343, 7, 2.6, '#fff4cf'); G(509, 346, 60, '#ffdf9a', .55); R(500, 372, 20, 24, '#e7e0cd'); ring(510, 384, 9);
  // the front edge: timber piles and open water, where thrown Magpies end up
  R(0, 556, W, 7, '#4a3f42'); R(0, 556, W, 2, '#e0b23c'); sea(K, 0, 563, W, 44, '#1d4a56', '#123540', '#6fa9a6'); for (let q = 12; q < W; q += 46) { R(q, 560, 13, 47, '#3a2f33'); R(q, 560, 4, 47, '#241d24'); R(q + 9, 560, 3, 47, '#5a4a48'); O(q + 6.5, 560, 7, 2.4, '#6a5852'); }
}

// Stage 3: inside the ferry at night. A narrow aisle between two rows of benches: walking area y 446 to 516 only.
function cabinSky(x, W) {
  const K = kit(x, 23), { r, R, V } = K;
  // outside: the harbour at night
  V(0, 96, W, 190, [[0, '#101a3c'], [.7, '#2c3a72'], [1, '#6a5a8a']]); island(x, K, -20, W > 1100 ? W * .52 : W + 20, 272, .5, .98); if (W > 1100) island(x, K, W * .5, W + 20, 272, .5, .9); sea(K, 0, 272, W, 130, '#1c3a5c', '#0f2440', '#6d8fb8'); for (let i = 0; i < 150; i++) { const q = r() * W; R(q, 276 + r() * 90, 1.6 + r() * 2, 5 + r() * 14, ['rgba(255,214,130,.38)', 'rgba(255,150,130,.3)', 'rgba(150,200,255,.32)'][i % 3]); }
  ferry(x, K, W > 1100 ? 760 : 300, 372, .86, 1);
}
function cabinNear(x, W) {
  const K = kit(x, 29), { r, R, P, L, O, G, V, ring } = K, wood = '#7a4a2c', dark = '#3f2620', cream = '#e6dcc4';
  // ceiling: painted panels, battens and strip lights, running away from us
  const vx = 540, vy = 250, at = (q, y) => vx + (q - vx) * (vy - y) / vy; V(0, 0, W, 104, [[0, '#cfc3a6'], [1, '#efe6cd']]); for (let i = -9; i <= 9; i++) { const q = vx + i * 120; L(q, 0, at(q, 104), 104, 3.4, '#5a3a2c'); L(q + 2.6, 0, at(q + 2.6, 104), 104, 1, '#fff4d6'); } for (const y of [22, 58, 86]) { R(0, y, W, 2.6 - y / 60, '#5a3a2c'); }
  for (const q of [120, 420, 660, 960]) { const a = at(q - 46, 30), b2 = at(q + 46, 30), c = at(q + 46, 46), d = at(q - 46, 46); P([[a - 5, 27], [b2 + 5, 27], [c + 4, 49], [d - 4, 49]], '#8a7a62'); P([[a, 30], [b2, 30], [c, 46], [d, 46]], '#fffbe6'); G((a + b2) / 2, 40, 130, '#ffe7b0', .4); } for (const q of [270, 810]) { const a = at(q - 34, 66), b2 = at(q + 34, 66); P([[a, 64], [b2, 64], [b2 - 3, 80], [a + 3, 80]], '#2c2430'); for (let i = 0; i < 4; i++) R(a + 5, 67 + i * 3.4, b2 - a - 10, 1.2, '#8a7a62'); }
  R(0, 100, W, 14, cream); R(0, 100, W, 3, lt(cream, .6)); R(0, 111, W, 4, dark);
  // window wall: dark timber at both ends, open sides with rails and life rings in the middle
  const post = (q, w, c) => { R(q, 114, w, 300, c); R(q, 114, w * .3, 300, dk(c, .3)); R(q + w * .78, 114, w * .22, 300, lt(c, .22)); };
  for (const [a, b] of [[-6, 238], [842, 1086]]) { R(a, 114, b - a, 34, dark); R(a, 252, b - a, 150, dark); R(a, 114, b - a, 5, lt(dark, .2)); R(a, 252, b - a, 7, '#6b4530'); for (let q = a + 10; q < b - 20; q += 58) { R(q, 268, 46, 122, dk(dark, .2)); R(q + 3, 271, 40, 116, '#4a2d24'); R(q + 3, 271, 40, 2, '#6b4530'); } for (let q = a; q <= b; q += 58) post(q - 5, 14, dark); for (let q = a + 9; q < b - 20; q += 58) { x.fillStyle = 'rgba(170,200,255,.10)'; x.fillRect(q, 148, 44, 104); P([[q + 8, 148], [q + 22, 148], [q + 6, 252], [q, 252], [q, 200]], 'rgba(255,255,255,.10)'); R(q, 148, 44, 3, '#6b4530'); } }
  for (const q of [238, 432, 640, 834]) post(q, 10, cream); R(248, 114, 586, 6, '#c9bd9f'); // open middle
  for (const q of [252, 806]) { P([[q, 120], [q + 28, 120], [q + 22, 200], [q + 26, 268], [q + 8, 268], [q + 4, 200]], '#efe4c8'); for (const k of [8, 15, 21]) L(q + k, 122, q + k - 2, 264, 1.2, '#c4b48f'); } // tied canvas curtains
  R(248, 306, 586, 4, cream); R(248, 334, 586, 4, cream); R(248, 306, 586, 1.4, '#fff8e4'); R(248, 366, 586, 44, cream); R(248, 366, 586, 4, lt(cream, .6)); R(248, 402, 586, 8, dk(cream, .3)); for (const q of [310, 376, 500, 570, 700, 768]) { L(q, 306, q, 316, 3, wood); ring(q, 336, 21); O(q, 336, 11.5, 11.5, '#1b3556'); R(q - 11, 334, 22, 4, cream); }
  // deck
  V(0, 402, W, 205, [[0, '#4d2424'], [.4, '#7a3730'], [1, '#5a2a2a']]); R(0, 402, W, 4, '#2c1518'); for (let i = -14; i <= 14; i++) { const q = vx + i * 92, k = y => vx + (q - vx) * (y - 180) / 330; L(k(404), 404, k(607), 607, 1, 'rgba(40,16,20,.4)'); } for (const q of [120, 420, 660, 960]) { O(q, 478, 88, 13, 'rgba(255,214,160,.13)'); O(q, 478, 48, 7, 'rgba(255,236,200,.16)'); }
  // back row of benches
  for (let i = 0; i < 7; i++) if (i !== 3) bench(x, K, 18 + i * 153, 446, .92, i > 3);
}
function bench(x, K, a, b, s, flip) { // slatted pier-to-pier bench: timber rim, pale seats with a dotted star, swing-over back
  const { R, P, L, O } = K, wood = '#8f5a34', q = (u, v) => [a + (flip ? 124 - u : u) * s, b - v * s], seat = '#dfe3df', leg = '#aebcc4'; O(a + 62 * s, b + 1, 70 * s, 5 * s, 'rgba(20,8,14,.42)');
  for (const u of [8, 60, 112]) { L(...q(u, 30), ...q(u, 0), 3 * s, leg); L(...q(u + 8, 38), ...q(u + 8, 9), 2.4 * s, dk(leg, .28)); } L(...q(8, 8), ...q(112, 8), 2 * s, dk(leg, .15));
  P([q(-3, 30), q(119, 30), q(131, 41), q(9, 41)], wood); for (let i = 0; i < 3; i++) { const u = 1 + i * 39; P([q(u, 31.6), q(u + 35, 31.6), q(u + 45, 39.6), q(u + 10, 39.6)], seat); P([q(u, 31.6), q(u + 35, 31.6), q(u + 36, 32.8), q(u + 1, 32.8)], '#fbfbf4'); for (let k = 0; k < 10; k++) { const t = k * Math.PI / 5 - Math.PI / 2, m = k % 2 ? 1.8 : 4.4, c = q(u + 22.5 + Math.cos(t) * m * 1.5, 35.6 - Math.sin(t) * m * .56); O(c[0], c[1], .7 * s, .5 * s, '#6d7a86'); } } P([q(-3, 30), q(119, 30), q(119, 26), q(-3, 26)], dk(wood, .25));
  for (const u of [14, 66, 118]) L(...q(u, 40), ...q(u + 5, 70), 3 * s, leg); P([q(8, 64), q(130, 64), q(132, 76), q(116, 78.5), q(70, 76), q(24, 78.5), q(8, 76)], wood); P([q(8, 74), q(132, 74), q(132, 76), q(116, 78.5), q(70, 76), q(24, 78.5), q(8, 76)], lt(wood, .3));
}
function cabinFront(x, W) { // the row nearest to us, drawn over the fighters' feet
  const K = kit(x, 5), { R } = K; for (let i = -1; i < 6; i++) bench(x, K, 34 + i * 205, 604, 1.24, i > 2); R(0, 600, W, 7, '#1d0f14');
}
function street(x) { // Central, one block before the junction: 1240 wide. An elevated walkway over lit shops, a tram, a taxi stand
  const K = kit(x, 71), { r, R, P, L, O, G, V } = K, W = 1240, conc = '#a7abbb';
  const front = (a, top, w, c, win) => { R(a, top, w, 440 - top, c); R(a, top, 14, 440 - top, dk(c, .26)); R(a + w - 10, top, 10, 440 - top, lt(c, .16)); R(a, top, w, 5, lt(c, .35)); R(a, top + 5, w, 3, dk(c, .3)); for (let y = top + 18; y < 246; y += 26) for (let q = a + 22; q < a + w - 24; q += 24) { const on = r() < win; R(q, y, 15, 17, on ? '#ffdf9a' : '#3a4166'); R(q, y, 15, 5, on ? '#fff3cf' : '#5b6690'); R(q - 1, y + 17, 17, 2, lt(c, .25)); if (r() < .18) R(q + 1, y + 11, 13, 6, '#b9bccb'); } };
  front(0, 96, 214, '#8b7f8c', .5); front(214, 40, 188, '#6d6f94', .4); front(402, 128, 236, '#9a8478', .55); front(638, 66, 196, '#647a96', .42); front(834, 112, 210, '#87768e', .5); front(1044, 54, 200, '#6f7392', .4);
  const neon = (a, b, w, h, c, t, up) => { R(a - 2, b - 2, w + 4, h + 4, '#1c1b33'); R(a, b, w, h, dk(c, .55)); x.strokeStyle = c; x.lineWidth = 1.6; x.strokeRect(a + 2.5, b + 2.5, w - 5, h - 5); x.fillStyle = lt(c, .55); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '14px "Dela Gothic One", Impact, sans-serif'; if (up) [...t].forEach((q, i) => x.fillText(q, a + w / 2, b + 13 + i * 15)); else x.fillText(t, a + w / 2, b + h / 2 + 1); G(a + w / 2, b + h / 2, Math.max(w, h) * .9, c, .32); };
  neon(196, 138, 22, 102, '#ff5f7a', 'TAILOR', 1); neon(300, 118, 74, 24, '#5fe0d0', 'JADE'); neon(624, 142, 22, 68, '#ffc64a', 'TEAS', 1); neon(700, 156, 92, 24, '#ff8a4a', 'DIM SUM'); neon(1030, 130, 22, 84, '#7fb8ff', 'WATCH', 1); neon(1100, 164, 88, 24, '#ff6fb0', 'OPTICS');
  // shops at street level, under the walkway
  R(0, 336, W, 96, '#2a2740'); for (let i = 0; i < 11; i++) { const a = 8 + i * 113, c = ['#d9606b', '#3f9fb0', '#e0a83a', '#7a5fc0', '#4fae78'][i % 5]; R(a, 352, 98, 74, '#ffe2a4'); R(a, 352, 98, 12, '#fff6da'); G(a + 49, 386, 70, '#ffcf80', .3); for (let k = 0; k < 4; k++) { R(a + 6 + k * 23, 376 + (k % 2) * 6, 17, 40, ['#8a5a7a', '#4a6a8c', '#b5744a', '#5a8a72'][(i + k) % 4]); R(a + 6 + k * 23, 376 + (k % 2) * 6, 17, 6, '#fff2cc'); } R(a, 416, 98, 10, '#7a5a48'); R(a - 3, 352, 4, 76, '#4a4663'); R(a + 48, 364, 2, 62, '#6a6480'); P([[a - 4, 340], [a + 102, 340], [a + 108, 356], [a - 10, 356]], c); for (let k = 0; k < 7; k += 2) P([[a - 4 + k * 15.2, 340], [a + 11 + k * 15.2, 340], [a + 7 + k * 16.9, 356], [a - 10 + k * 16.9, 356]], lt(c, .5)); if (i % 2) { O(a + 60, 398, 4, 4.6, '#6d4a3a'); R(a + 55, 402, 10, 26, ['#3b3f5c', '#7a3f4e'][i % 4 > 1 ? 1 : 0]); } }
  // elevated walkway
  R(0, 268, W, 9, '#8c93aa'); R(0, 268, W, 2, '#dfe4ee'); P([[0, 262], [W, 262], [W, 268], [0, 268]], '#5d637c'); R(0, 277, W, 32, 'rgba(255,214,150,.20)'); for (let a = 20; a < W; a += 80) { R(a, 277, 4, 34, '#7b8098'); R(a + 26, 278, 26, 2.6, '#fff1c4'); G(a + 39, 282, 30, '#ffdf9a', .4); } for (let i = 0; i < 22; i++) { const q = r() * W, c = ['#3b3f5c', '#7a3f4e', '#2f5a63', '#c98a4a', '#54456e'][i % 5]; O(q, 288, 2.8, 3.2, '#6d4a3a'); R(q - 3.2, 291, 6.4, 18, c); }
  R(0, 297, W, 13, 'rgba(130,190,200,.55)'); R(0, 296, W, 2, '#d8f2ee'); R(0, 310, W, 14, conc); R(0, 310, W, 3, lt(conc, .5)); R(0, 321, W, 3, dk(conc, .4)); for (let a = 54; a < W; a += 226) { R(a, 324, 22, 108, '#7f849c'); R(a, 324, 6, 108, '#5a5f78'); R(a + 17, 324, 5, 108, '#a9aec2'); }
  // road
  V(0, 428, W, 140, [[0, '#3d4056'], [1, '#5c6076']]); R(0, 426, W, 5, '#9a9cab'); R(0, 430, W, 2, '#2b2c42'); for (let i = 0; i < 480; i++) R(r() * W, 434 + r() * 126, 1 + r() * 3, 1, r() < .5 ? '#4a4d64' : '#686c84'); for (let i = 0; i < 10; i++) O(r() * W, 444 + r() * 108, 20 + r() * 44, 2 + r() * 3, 'rgba(38,40,60,.35)');
  for (const y of [438, 446]) { R(0, y, W, 1.6, '#23243a'); R(0, y + 1.6, W, 1, '#8a8fa6'); } for (let a = 30; a < W; a += 118) P([[a + 14, 498], [a + 66, 498], [a + 58, 503], [a + 2, 503]], '#cfcfcd'); for (let i = 0; i < 12; i++) G(60 + i * 113, 440, 60, '#d99a4e', .22);
  // tram: double-decker, plain green and cream
  { const a = 470, b = 440, g = '#2c7f5b', c = '#efe6cc'; for (const y of [18]) L(0, y + 232, W, y + 232, 1, '#23243a'); L(a + 90, b - 128, a + 120, 250, 2, '#3a3c52'); R(a + 6, b - 2, 182, 4, 'rgba(12,10,28,.5)'); R(a, b - 122, 188, 114, g); P([[a + 4, b - 128], [a + 184, b - 128], [a + 190, b - 121], [a - 2, b - 121]], lt(g, .3)); R(a, b - 70, 188, 9, c); R(a, b - 18, 188, 10, dk(g, .35)); R(a, b - 122, 5, 104, dk(g, .3)); R(a + 183, b - 122, 5, 104, lt(g, .3)); for (let k = 0; k < 7; k++) { R(a + 9 + k * 25, b - 114, 20, 26, '#ffe2a0'); R(a + 9 + k * 25, b - 114, 20, 6, '#fff6d8'); if (k % 3 !== 1) { O(a + 19 + k * 25, b - 97, 4, 4.6, '#6d4a3a'); R(a + 14 + k * 25, b - 93, 10, 5, ['#3b3f5c', '#7a3f4e', '#2f5a63'][k % 3]); } if (k !== 0 && k !== 6) { R(a + 9 + k * 25, b - 56, 20, 28, '#ffe2a0'); R(a + 9 + k * 25, b - 56, 20, 6, '#fff6d8'); } } for (const q of [6, 158]) { R(a + q, b - 58, 24, 46, '#1f5a42'); R(a + q + 3, b - 54, 18, 24, '#ffe2a0'); } R(a + 44, b - 86, 100, 13, '#e0a83a'); R(a + 44, b - 86, 100, 3, '#f4cf7a'); G(a + 94, b - 80, 130, '#ffcf80', .28); for (const q of [52, 74, 116, 138]) { O(a + q, b - 5, 6, 6, '#17172a'); O(a + q, b - 5, 3, 3, '#8d92a6'); } }
  for (const a of [150, 262]) { x.save(); x.translate(a, 438); taxi(x, kit(x, 3)); x.restore(); } R(136, 352, 3, 80, '#6a6f86'); R(128, 340, 19, 18, '#cf2f35'); x.fillStyle = '#fff'; x.font = '6.4px "Dela Gothic One", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TAXI', 137.5, 349.6);
  for (const [a, d] of [[430, 1], [880, -1], [1190, -1]]) { R(a, 296, 3, 134, '#6a6f86'); L(a + 1.5, 297, a + d * 24, 292, 2.4, '#6a6f86'); O(a + d * 26, 293, 7, 2.4, '#fff4cf'); G(a + d * 26, 296, 46, '#ffdf9a', .5); }
  for (const [a, b] of [[700, 860], [930, 1130]]) { R(a, 410, b - a, 2, '#9ea3b8'); R(a, 424, b - a, 2, '#7d829a'); for (let q = a; q <= b; q += 5) R(q, 411, 1.2, 16, '#7d829a'); }
  R(0, 562, W, 5, '#c9c4bc'); R(0, 567, W, 5, '#8d8992'); R(0, 572, W, 40, '#4d4a60'); for (let a = 0; a < W; a += 30) R(a, 572, 1.4, 40, '#3f3c52'); R(0, 578, W, 9, '#c99a3a'); for (let a = 2; a < W; a += 6) for (const b of [580, 583.4]) R(a, b, 2.6, 1.8, '#e6bd5a');
}
function promenade(x) { // the waterfront before the pier: 1240 wide, open to the harbour
  const K = kit(x, 83), { r, R, P, L, O, G, V, ring } = K, W = 1240, cream = '#e8e2d0';
  // kiosk
  { const a = 60, b = 432; R(a, 330, 210, b - 330, '#c9563f'); R(a, 330, 210 * .2, b - 330, dk('#c9563f', .26)); R(a + 14, 346, 182, 46, '#ffe2a4'); R(a + 14, 346, 182, 10, '#fff8e0'); G(a + 105, 372, 110, '#ffcf80', .4); for (let i = 0; i < 6; i++) { R(a + 22 + i * 29, 364, 16, 20, ['#d98a3a', '#8a5a7a', '#5a8a72'][i % 3]); R(a + 22 + i * 29, 364, 16, 5, '#fff2cc'); } O(a + 120, 366, 5, 6, '#6d4a3a'); R(a + 112, 372, 16, 20, '#f4f1e8'); R(a + 6, 392, 198, 9, '#8a5a3a'); R(a + 6, 392, 198, 3, '#c98f5d'); for (let k = 0; k < 9; k++) P([[a - 8 + k * 25, 312], [a + 17 + k * 25, 312], [a + 18 + k * 25.6, 340], [a - 10 + k * 25.6, 340]], k % 2 ? '#f5efe2' : '#d2503c'); R(a - 10, 338, 230, 3, '#8a2f28'); R(a + 34, 284, 142, 26, '#1c1b33'); x.strokeStyle = '#ffc64a'; x.lineWidth = 1.6; x.strokeRect(a + 37, 287, 136, 20); x.fillStyle = '#ffe9b0'; x.font = '14px "Dela Gothic One", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FISH BALLS', a + 105, 298); G(a + 105, 298, 100, '#ffc64a', .35); }
  const palm = (a, h, s) => { for (let i = 0; i < 12; i++) { const k = i / 12; R(a + Math.sin(k * 1.4) * 8 * s - (5 - k * 2.4) * s * .5, 430 - h * k - h / 12, (6 - k * 2.6) * s, h / 12 + 1, i % 2 ? '#7a6250' : '#8f7560'); } const tx = a + Math.sin(1.4) * 8 * s, ty = 430 - h; for (const [c, n, q, o] of [['#1f4a3c', 9, 58, 0], ['#33704a', 8, 50, .22], ['#6fae56', 6, 38, .4]]) for (let i = 0; i < n; i++) { const t = o + i * 6.28 / n, ex = tx + Math.cos(t) * q * s, ey = ty + Math.sin(t) * q * .5 * s + 16 * s; x.fillStyle = c; x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(tx + Math.cos(t) * q * .55 * s, ty + Math.sin(t) * q * .3 * s - 16 * s, ex, ey); x.quadraticCurveTo(tx + Math.cos(t) * q * .5 * s, ty + Math.sin(t) * q * .3 * s - 5 * s, tx, ty + 4); x.fill(); } };
  // railing along the water
  for (let a = 290; a < 900; a += 54) { R(a, 384, 6, 48, '#4f6f7a'); R(a, 384, 2, 48, '#36505a'); O(a + 3, 383, 5, 4, '#6d8f9a'); } for (const y of [392, 404, 416]) { R(290, y, 600, 2.6, '#7fa0aa'); R(290, y + 2, 600, 1, '#4f6f7a'); }
  for (const [a, h, s] of [[330, 196, 1.1], [520, 168, 1], [716, 204, 1.12]]) palm(a, h, s); for (const a of [426, 632, 836]) { R(a, 300, 4, 132, '#4d5568'); R(a, 300, 1.4, 132, '#7d86a0'); O(a + 2, 292, 10, 11, '#fff4cf'); O(a + 2, 292, 7, 8, '#ffffff'); R(a - 6, 301, 16, 4, '#3a4154'); G(a + 2, 292, 60, '#ffdf9a', .55); }
  for (const a of [474, 770]) { R(a, 392, 5, 40, '#5d6b80'); O(a + 2, 432, 9, 2.6, '#3a4154'); P([[a - 12, 372], [a + 14, 366], [a + 18, 378], [a - 8, 386]], '#c94f3c'); P([[a - 12, 372], [a + 14, 366], [a + 15, 370], [a - 11, 376]], '#ee8a6a'); O(a + 16, 372, 4, 6, '#26293a'); } // coin telescopes
  { const a = 566; R(a, 412, 54, 5, '#8f5a34'); R(a, 400, 54, 4, '#a9713e'); for (const q of [6, 46]) { R(a + q, 402, 3, 30, '#3a4154'); } }
  // paving
  R(0, 426, W, 7, '#8d8a86'); R(0, 426, W, 2, '#c9c4b8'); R(0, 432, W, 3, '#e0b23c'); V(0, 435, W, 122, [[0, '#7a6d6c'], [1, '#97877a']]); for (let i = 0; i < 7; i++) { const y0 = 435 + Math.pow(i / 7, 1.2) * 122, y1 = 435 + Math.pow((i + 1) / 7, 1.2) * 122; R(0, y0, W, 1.2, '#5d5255'); for (let q = (i % 2) * 34; q < W; q += 68) { R(q, y0, 1.2, y1 - y0, '#5d5255'); if (r() < .16) R(q + 1.2, y0 + 1.2, 66, y1 - y0 - 1.2, r() < .5 ? 'rgba(60,46,56,.18)' : 'rgba(255,232,205,.14)'); } }
  for (const [a, b, w, h] of [[250, 520, 86, 6], [640, 474, 70, 5], [980, 536, 90, 6]]) { O(a, b, w, h, '#5d7484'); O(a - 8, b - 1, w * .7, h * .5, '#93adb8'); } G(160, 442, 150, '#d08a4a', .3); for (const a of [426, 632, 836]) G(a, 446, 80, '#c98b45', .24);
  R(0, 556, W, 7, '#4a3f42'); R(0, 556, W, 2, '#e0b23c'); sea(K, 0, 563, W, 44, '#1d4a56', '#123540', '#6fa9a6'); for (let q = 12; q < W; q += 46) { R(q, 560, 13, 47, '#3a2f33'); R(q, 560, 4, 47, '#241d24'); R(q + 9, 560, 3, 47, '#5a4a48'); O(q + 6.5, 560, 7, 2.4, '#6a5852'); }
}
const shift = (x, a, f) => { x.save(); x.translate(a, 0); f(); x.restore(); };
/* What picture.js needs for each stage. top = where the walking area starts, under = what shows below it, par = how far the background lags,
   far, near and front draw the layers. Layers are in screen units: world x plus 40. */
const STAGES = {
  central: { top: 432, under: 34, par: .3, sky: '#22335f', far: centralSky, near: x => { shift(x, 1240, () => centralNear(x, 1080)); street(x); }, lamps: [1812, 2068] },
  pier: { top: 432, under: 34, par: .34, sky: '#1f3566', far: pierSky, near: x => { promenade(x); shift(x, 1240, () => pierNear(x, 1090)); } },
  ferry: { top: 446, under: 80, par: 0, sky: '#cfc3a6', far: cabinSky, near: x => cabinNear(x, 1080), front: x => cabinFront(x, 1080), drift: 2100 }
};
root.STAGES = STAGES; root.STAGE_ART = { vehicle, kit, dk, lt, sea, shift };

})(globalThis);
