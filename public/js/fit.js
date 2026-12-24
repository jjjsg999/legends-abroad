// fit.js: sizes the stage to the window. A phone held upright gets the picture turned on its side.
(function (root) {
'use strict';
root.FIT = (stage, canvas, o) => { // o: { sharp, least } least = narrowest stage, in units. The stage is 360 units tall.
  const W = innerWidth, H = innerHeight, touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1, tall = H > W, rot = touch && tall;
  let sw = rot ? H : W, sh = rot ? W : H, T = 0;
  if (!rot && tall) { sh = Math.min(H, W * .62); T = (H - sh) / 2; }
  const u = Math.min(sh / 360, sw / o.least), dpr = Math.min(o.sharp, devicePixelRatio || 1), pad = sw / u > 720 && !rot ? 30 : 15, st = stage.style;
  st.width = sw + 'px'; st.height = sh + 'px'; st.left = '0px'; st.top = T + 'px'; st.transform = rot ? `translateX(${W}px) rotate(90deg)` : 'none';
  st.setProperty('--u', u + 'px'); st.setProperty('--pad', pad * u);
  canvas.width = Math.round(sw * dpr); canvas.height = Math.round(sh * dpr);
  return { rot, u, w: sw / u, h: sh / u, pad, k: u * dpr, local: e => rot ? [e.clientY / u, (W - e.clientX) / u] : [e.clientX / u, (e.clientY - T) / u] };
};
})(globalThis);
