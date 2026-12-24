// solo.js: the game for one person on a phone. Menus, screen fitting and the clock that ties rules, picture and controls together.
{
const $ = id => document.getElementById(id), stage = $('stage'), canvas = $('c'), x = canvas.getContext('2d');
const R = RULES, P = PICTURE, C = CONTROLS, A = SOUND;
const GEST = { tap: 'Tap', up: 'Flick up', down: 'Flick down', hold: 'Hold' }, NUM = { tap: 'Button 1', up: 'Button 2', down: 'Button 3', hold: 'Button 4' };
const CARD = { boxer: '#7a3f86', striker: '#c9333c', archer: '#c98222', wizard: '#2f7fa3' };
const POINTS = [5, 3, 2, 1], CUP = 3; // the same cup as on the big screen
const set = { cls: 'striker', mode: 'single', foes: 2, level: 'easy', style: 'flick', sound: true, seen: false };
try { Object.assign(set, JSON.parse(localStorage.getItem('legends') || '{}')); } catch (e) { /* start fresh */ }
if (!R.CLASSES[set.cls]) set.cls = 'striker'; if (!R.LEVELS[set.level]) set.level = 'easy'; set.foes = Math.min(3, Math.max(1, set.foes | 0));
const save = () => { try { localStorage.setItem('legends', JSON.stringify(set)); } catch (e) { /* private mode */ } };
const calm = matchMedia('(prefers-reduced-motion:reduce)'); P.calm = calm.matches; calm.addEventListener('change', () => P.calm = calm.matches);
let fit = { w: 0 }, S = null, mode = 'menu', sharp = 3, T = 0, last = 0, acc = 0, slow = 0, turned = false, ended = false, cup = null; // cup: { i: fights finished, men: [{cls, human, points, kos, dealt}] }

function size() {
  const was = fit; fit = FIT(stage, canvas, { sharp, least: 600 });
  if (fit.w !== was.w || fit.h !== was.h || fit.k !== was.k) P.resize(fit.w, fit.h, fit.k);
  C.layout(fit.w, fit.h, fit.pad); $('turn').hidden = !(fit.rot && !turned);
  if (fit.rot && mode === 'fight' && !turned) pause();
}
const local = e => fit.local(e);

/* ---------- menus ---------- */
const moves = (cls, el) => { const s = R.CLASSES[cls].specials, g = set.style === 'flick' ? GEST : NUM; el.innerHTML = Object.keys(GEST).map(k => `<li><span>${g[k]}</span>${s[k].name}</li>`).join(''); };
function seg(el, list, get, put) { const draw = () => el.innerHTML = list.map(([v, t]) => `<button data-v="${v}" aria-pressed="${String(get()) === String(v)}">${t}</button>`).join(''); draw(); el.onclick = e => { const b = e.target.closest('button'); if (!b) return; A.wake(); A.event({ k: 'tap' }); put(b.dataset.v); save(); draw(); }; return draw; }
function menu() { $('cast').innerHTML = R.ORDER.map(c => `<button data-c="${c}" aria-pressed="${c === set.cls}">${R.CLASSES[c].name}</button>`).join(''); const c = R.CLASSES[set.cls]; $('a-name').textContent = c.name; $('a-line').textContent = c.style + '. ' + c.line + '.'; moves(set.cls, $('a-moves')); }
$('cast').onclick = e => { const b = e.target.closest('button'); if (!b) return; A.wake(); A.event({ k: 'tap' }); set.cls = b.dataset.c; save(); menu(); };
seg($('mode'), [['single', 'One fight'], ['cup', 'Cup of 3']], () => set.mode, v => set.mode = v === 'cup' ? 'cup' : 'single');
seg($('foes'), [[1, 1], [2, 2], [3, 3]], () => set.foes, v => set.foes = +v);
seg($('level'), [['practice', 'Practice'], ['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], () => set.level, v => set.level = v);
seg($('style'), [['flick', 'One button, flicks'], ['four', 'Four buttons']], () => set.style, v => { set.style = v; C.style = v; C.layout(fit.w, fit.h, fit.pad); moves(set.cls, $('p-moves')); menu(); });
seg($('sound'), [['on', 'On'], ['off', 'Off']], () => set.sound ? 'on' : 'off', v => { set.sound = v === 'on'; A.on = set.sound; });
C.style = set.style; A.on = set.sound; menu();
const show = m => { mode = m; $('menu').hidden = m !== 'menu'; $('pause').hidden = m !== 'pause'; $('pause-open').hidden = m !== 'fight'; $('end').hidden = !(ended && m === 'fight'); C.on = m === 'fight' && !ended; if (m !== 'fight') C.clear(); };
let then = null;
const how = f => { then = f; $('how').hidden = false; $('how-go').textContent = f ? 'Start' : 'Got it'; };
$('how-open').onclick = () => { A.wake(); how(null); };
$('how-go').onclick = () => { A.wake(); $('how').hidden = true; set.seen = true; save(); const f = then; then = null; if (f) f(); };
function start() {
  if (!cup || cup.i >= CUP) { // a new game, not the next fight of a cup
    const rest = R.ORDER.filter(c => c !== set.cls).sort(() => Math.random() - .5).slice(0, set.foes), list = [{ cls: set.cls, human: true }, ...rest.map(c => ({ cls: c }))];
    if (list.length === 4) [list[0], list[1]] = [list[1], list[0]]; // start with room on both sides
    men = list.map(m => ({ ...m, points: 0, kos: 0, dealt: 0 })); cup = set.mode === 'cup' && set.level !== 'practice' ? { i: 0, men } : null;
  }
  S = R.create({ fighters: men, level: set.level, seed: Date.now() & 0xffffff }); ended = false; slow = 0; C.clear(); C.fighter = S.f.find(f => f.human); C.press = k => { if (S && mode === 'fight') S.press(C.fighter, k); };
  if (cup) S.f.forEach((f, i) => f.note = men[i].points + ' pts');
  P.reset(S); show('fight'); A.event({ k: 'bell' });
}
let men = [];
function next() { // after a fight: the next one of the cup, or the same again
  if (cup && !S.over) { while (!S.over && S.t < 60 * 600) { S.step(); S.ev.length = 0; } score(); if (cup.i >= CUP) return finish(); } // knocked out early: no need to wait for the rest
  start();
}
function score() { // count a finished cup fight once
  if (!cup || !S.over || S.scored) return; S.scored = true;
  R.ranking(S).forEach(({ f, place }) => { const m = men[f.id]; m.points += POINTS[place - 1]; m.kos += f.kos; m.dealt += f.dealt; }); cup.i++;
}
const standing = () => men.slice().sort((a, b) => b.points - a.points || b.kos - a.kos || b.dealt - a.dealt), title = m => m.human ? 'You' : R.CLASSES[m.cls].name;
function pause() { if (mode !== 'fight') return; moves(set.cls, $('p-moves')); show('pause'); }
$('fight').onclick = () => { A.wake(); if (set.seen) start(); else how(start); };
$('again').onclick = () => { A.wake(); next(); }; $('restart').onclick = () => { A.wake(); start(); };
$('change').onclick = $('change2').onclick = () => { S = null; ended = false; cup = null; show('menu'); };
$('resume').onclick = () => { A.wake(); show('fight'); }; $('pause-open').onclick = pause;
$('turned').onclick = () => { turned = true; A.wake(); $('turn').hidden = true; };
const nth = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
function finish() {
  const me = C.fighter, n = S.f.length, out = S.f.filter(f => f.st === 'ko').length, won = S.winner === me, place = won ? 1 : n - (S.place.length - 1 - S.place.indexOf(me));
  if (!ended) { ended = true; me.placed = won ? 1 : n - out + 1; A.event({ k: won ? 'won' : 'lost' }); show('fight'); C.clear(); }
  $('e-title').textContent = won ? 'You win' : S.winner ? S.winner.name + ' wins' : S.over ? 'Double knockout' : 'Knocked out';
  $('e-line').textContent = (won || n === 2 ? '' : `You came ${nth(me.placed)} of ${n}. `) + `Knockouts: ${me.kos}. Damage dealt: ${Math.round(me.dealt)}.`;
  score(); const last = cup && cup.i >= CUP; $('again').textContent = !cup ? 'Rematch' : last ? 'New cup' : !S.over && cup.i === CUP - 1 ? 'See result' : 'Next fight'; $('change2').textContent = cup && !last ? 'Leave cup' : 'Change fighter'; if (!cup) return;
  if (S.over) { const st = standing(); $('e-line').textContent = (last ? '' : `After fight ${cup.i} of ${CUP}: `) + st.map(m => `${title(m)} ${m.points}`).join(', ') + '.'; if (last) $('e-title').textContent = st[0].human ? 'You win the cup' : title(st[0]) + ' wins the cup'; }
  else $('e-line').textContent = `You came ${nth(me.placed)} of ${n}. The others are still fighting.`;
}

/* ---------- touch, mouse, keys ---------- */
canvas.addEventListener('pointerdown', e => { e.preventDefault(); A.wake(); C.down(e.pointerId, ...local(e), performance.now()); try { canvas.setPointerCapture(e.pointerId); } catch (q) { /* fine */ } });
addEventListener('pointermove', e => C.move(e.pointerId, ...local(e))); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => C.up(e.pointerId, ...local(e), performance.now()));
for (const k of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) canvas.addEventListener(k, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => { if (e.key === 'Escape') { mode === 'fight' ? pause() : mode === 'pause' && show('fight'); return; } if (mode === 'fight' && C.key(e, true)) { A.wake(); e.preventDefault(); } }); addEventListener('keyup', e => C.key(e, false));
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', () => C.clear());
addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 120)); if (window.visualViewport) visualViewport.addEventListener('resize', size);

/* ---------- the clock ---------- */
let shots = 0, busy = 0;
function advance(now) {
  const cur = S, later = ms => setTimeout(() => S === cur && mode !== 'menu' && finish(), ms);
  C.read(C.fighter.in, now); if (ended) Object.assign(C.fighter.in, { mx: 0, mz: 0, run: false, def: false });
  S.step(); for (const e of S.ev) { P.event(e, S); A.event(e); if (e.k === 'nomana' && e.id === C.fighter.id) C.flash = 40; if (e.k === 'ko') { slow = S.over || e.human ? 34 : 12; if (e.human) later(700); } if (e.k === 'over') later(900); }
  S.ev.length = 0; P.tick(S);
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(80, now - last || 16); last = now; T++;
  if (mode === 'fight') { busy += dt; if (++shots === 120) { if (busy / 120 > 21 && sharp > 1.5) { sharp -= .75; size(); } shots = busy = 0; } } // slower phones: draw a little softer
  if (S && mode === 'fight') { acc += dt * (slow > 0 ? .34 : ended && !S.over ? 1.8 : 1); if (slow > 0) slow -= dt / 16.7; let n = 0; while (acc >= 1000 / 60 && n++ < 5) { acc -= 1000 / 60; advance(now); } if (n > 5) acc = 0; }
  x.setTransform(fit.k, 0, 0, fit.k, 0, 0); P.scene(x, S, S ? S.t : T);
  if (S) { P.hud(x, S, fit.pad, fit.pad + 38); if (cup && S.t < 90 && mode === 'fight' && !ended) P.label(x, `Fight ${cup.i + 1} of ${CUP}`, fit.w / 2, 92, 26, '#fff6e4'); if (mode === 'fight' && !ended) C.draw(x, now); }
  else { const ox = (fit.w - 600) / 2, oy = (fit.h - 360) / 2; x.fillStyle = 'rgba(34,26,51,.16)'; x.fillRect(0, 0, fit.w, fit.h);
    R.ORDER.forEach((c, i) => { const X = ox + 16 + i * 92, Y = oy + 58; x.save(); x.beginPath(); x.roundRect(X, Y, 85, 186, 11); x.clip(); x.fillStyle = CARD[c]; x.fillRect(X, Y, 85, 186); x.fillStyle = 'rgba(255,246,228,.16)'; x.beginPath(); x.arc(X + 42, Y + 74, 52, 0, 7); x.fill(); x.fillStyle = 'rgba(34,26,51,.8)'; x.fillRect(X, Y + 149, 85, 40); P.portrait(x, c, X + (c === 'boxer' ? 36 : 40), Y + 139, (c === set.cls ? 1.02 : .92) * (c === 'boxer' ? .8 : 1), T); x.restore(); }); }
}
size(); show('menu'); if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('20px "Dela Gothic One"'), document.fonts.load('700 12px "Barlow Semi Condensed"')]).then(() => P.resize(fit.w, fit.h, fit.k)).catch(() => {});
R.ORDER.forEach(FIGURE.load); // painted fighters, where they exist
requestAnimationFrame(frame);
window.__game = { get S() { return S; }, get fit() { return fit; }, start, set, get mode() { return mode; } }; // for testing
}
