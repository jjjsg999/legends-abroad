// pad.js: a phone as a controller. It sends thumbs and choices to the big screen and shows what comes back.
// It never decides anything about the fight.
{
const $ = id => document.getElementById(id), stage = document.getElementById('stage'), canvas = $('c'), x = canvas.getContext('2d');
const R = RULES, P = PICTURE, C = CONTROLS, CARD = ['#e0a800', '#d9483c', '#3f9fcf', '#7fb53c'];
const GEST = { tap: 'Tap', up: 'Flick up', down: 'Flick down', hold: 'Hold' };
const CHOICES = { mode: [['coop', 'Co-op'], ['cup', 'Cup of 3'], ['single', 'One fight']], chap: [[1, '1'], [2, '2'], [3, '3']], no: [[1, '1'], [2, '2'], [3, '3']], size: [[2, '2'], [3, '3'], [4, '4']], level: [['practice', 'Practice'], ['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']] };
const group = NET.group(), known = !!group && group.m !== null; // opened from the library: a group's room, and whose phone this is
let id = null; try { id = sessionStorage.getItem('la-pad'); } catch (e) { /* private mode */ } if (!/^[a-z0-9]{16}$/.test(id || '')) { id = NET.id(); try { sessionStorage.setItem('la-pad', id); } catch (e) { /* private mode */ } }
if (known) try { const k = 'la-pad-' + group.m, old = localStorage.getItem(k); id = /^[a-z0-9]{16}$/.test(old || '') ? old : NET.id(); localStorage.setItem(k, id); } catch (e) { /* private mode */ } // the same person on this phone gets the same place back, in a new tab too
let code = (new URLSearchParams(location.search).get('c') || '').toUpperCase(), net = null, st = null, asked = known, screenOn = true, fit = { w: 0 }, T = 0, wake = null;
const me = { c: R.CLASSES.striker, hp: 100, mp: 230 }; C.fighter = me; C.style = 'flick';

/* ---------- connection ---------- */
function connect() {
  if (!group && !/^[BCDFGHJKLMNPQRSTVWXZ]{4}$/.test(code)) { code = ''; return show(); }
  if (net) net.stop(); st = null; screenOn = true; problem = '';
  net = NET.connect({ role: 'pad', room: group ? group.room : code, id, open() { problem = ''; if (group) net.send({ k: 'me', m: group.m, name: group.name }); if (asked) want(); show(); }, message: heard, down(c) { st = null; if (c === 4002) { problem = 'other'; show(); return false; } if (c === 4003) { problem = 'full'; show(); return false; } if (c === 4004) problem = 'none'; show(); } });
  show();
}
let problem = '', q = 0, n = 0, sent = '', sentAt = 0, recent = [], hurt = 0;
function heard(m) {
  if (m.k === 'screen') { screenOn = m.on; if (m.on && asked) want(); if (!m.on) st = null; show(); return; }
  if (m.k === 'hud') { if (m.hp < me.hp && navigator.vibrate) navigator.vibrate(m.hp < me.hp - 9 ? 60 : 25); me.hp = m.hp; me.mp = m.mp; if (m.e) rtt = rtt ? rtt * .7 + .3 * (performance.now() - m.e - m.w) : performance.now() - m.e - m.w; return; }
  if (m.k !== 'state') return;
  const was = st; st = m; if (st.now) me.c = R.CLASSES[st.now] || me.c; if (st.phase === 'fight' && (!was || was.phase !== 'fight' && was.phase !== 'paused')) { me.hp = 100; me.mp = 230; C.clear(); } show();
}
let rtt = 0, asking = 0;
function want() { net.send({ k: 'want' }); if (known && !(st && st.seat >= 0)) { clearTimeout(asking); asking = setTimeout(() => { asking = 0; show(); }, 1200); } } // give the big screen a moment before saying that all places are taken
const act = m => { if (net) net.send(m); };
C.press = k => { if (!playing()) return; recent.push([++n, k]); if (recent.length > 5) recent.shift(); thumbs(true); };
const input = { mx: 0, mz: 0, run: false, def: false };
function thumbs(now) { // send on every press, on changes up to 30 times a second, and once a second to say "still here"
  if (!net || !net.ready() || !st || st.seat < 0) return; const t = performance.now(), m = [Math.round(input.mx * 10) / 10, Math.round(input.mz * 10) / 10, input.run ? 1 : 0, input.def ? 1 : 0], s = m.join();
  if (!now && t - sentAt < (s !== sent ? 33 : 1000)) return;
  net.send({ k: 'in', q: ++q, m, p: recent.filter(p => p[2] === undefined).map(p => [p[0], p[1]]), t: Math.round(t), r: Math.round(rtt) }); sent = s; sentAt = t; recent = [];
}

/* ---------- what to show ---------- */
const team = () => st.set.mode === 'coop', fits = (k, v) => !(team() && (k === 'size' || v === 'practice') || !team() && (k === 'chap' || k === 'no')); // as in screen.js
const playing = () => !!st && st.phase === 'fight' && st.in && !st.out;
function say(title, text, go, other, codeBox) { $('say').hidden = false; $('s-title').textContent = title; $('s-text').textContent = text || ''; $('s-go').hidden = !go; $('s-other').hidden = !other; if (go) $('s-go').textContent = go; if (other) $('s-other').textContent = other; $('s-code').hidden = !codeBox; }
function show() {
  const seated = st && st.seat >= 0, picking = seated && (st.phase === 'lobby' || st.phase === 'board'); $('say').hidden = true; $('pick').hidden = !picking; $('pause-open').hidden = !(seated && st.phase === 'fight'); if (!picking || st.phase !== 'lobby') $('sets').hidden = true; C.on = playing(); if (!C.on) C.clear();
  if (group && !screenOn) return say('Waiting for the big screen', 'Open J Games on the PC and tap Legends Abroad.', '', 'Play alone'); // stays connected, and joins by itself when the screen opens
  if (!code && !group) return say('Join a game', 'Type the four letters shown on the big screen.', 'Join', '', true);
  if (problem === 'other') return say('Open in another tab', 'This phone is already playing in another tab.', 'Play here instead');
  if (problem === 'full') return say('Room full', 'Eight phones are already connected.', 'Try again');
  if (problem === 'none') return say('No game found', `There is no big screen open with the code ${code}. Still looking.`, '', 'Type another code');
  if (!screenOn) return say('Big screen closed', 'Waiting for it to come back.');
  if (!st || asking && st.seat < 0) return say('Connecting', '');
  if (!seated) return asked ? say('All four places are taken', 'You can join when someone leaves.', 'Try again') : say('Legends Abroad', 'This phone is your controller. Hold it sideways and watch the big screen.', 'Join');
  if (picking) {
    const c = R.CLASSES[st.cls], lobby = st.phase === 'lobby', others = st.seats.filter(s => s && !s.r && !s.a).length; $('pick').style.setProperty('--c', P.PLAYER[st.seat]); $('pick').style.setProperty('--card', CARD[st.seat]);
    $('who').innerHTML = `Player ${st.seat + 1}<small>${lobby ? '' : team() && st.co ? `Stage ${st.co.no} of 3 is clear` : `${st.points} points after fight ${st.fight[0] - 1} of ${st.fight[1]}`}</small>`; $('i-name').textContent = c.name; $('i-line').textContent = c.style + '. ' + c.line + '.'; $('i-moves').innerHTML = Object.keys(GEST).map(k => `<li><span>${GEST[k]}</span>${c.specials[k].name}</li>`).join('');
    const go = st.ready && lobby && st.can; $('ready').textContent = go ? (team() ? 'Start' : 'Start fight') : 'Ready'; $('ready').hidden = st.ready && !go; $('unready').hidden = !st.ready; $('sets-open').hidden = !lobby;
    $('wait').textContent = st.ready && !go ? `Waiting for ${others} more player${others === 1 ? '' : 's'}.` : go ? 'Everyone is ready. More players can still join.' : '';
    for (const k in CHOICES) $(k).parentNode.hidden = !fits(k); for (const k in CHOICES) $(k).innerHTML = CHOICES[k].filter(([v]) => fits(k, v)).map(([v, t]) => `<button data-v="${v}" aria-pressed="${st.set[k] === v}">${t}</button>`).join('');
  }
  if (st.phase === 'paused') say('Paused', st.why, 'Resume', 'End game');
  else if (st.phase === 'podium') say(st.co ? `Chapter ${st.co.ch} complete` : st.fight[1] > 1 ? `You scored ${st.points} points` : st.place ? 'You came ' + ['1st', '2nd', '3rd', '4th'][st.place - 1] : 'Fight over', 'Look at the big screen.', st.co && st.co.more ? 'Chapter ' + st.co.more : 'Play again', 'Change game');
  else if (st.phase === 'fight' && !st.in) say('Next fight', 'A fight is on. You join the next one.');
  else if (st.phase === 'fight' && st.out && team()) say('You are down', st.others ? 'A team-mate can stand beside you to help you up.' : 'Starting again from the last checkpoint.');
  else if (st.phase === 'fight' && st.out) say('Knocked out', 'Watch the big screen. The next fight starts soon.');
}
$('s-go').onclick = () => {
  awake();
  if (!code && !group) { code = $('s-code').value.trim().toUpperCase(); if (code.length !== 4) { code = ''; return; } asked = true; return connect(); }
  if (problem) { asked = true; return connect(); }
  if (st && st.phase === 'paused') return act({ k: 'resume' }); if (st && st.seat >= 0 && st.phase === 'podium') return act({ k: 'go' });
  asked = true; act({ k: 'want' });
};
$('s-other').onclick = () => { if (group && !screenOn) return location.assign('/solo'); if (problem === 'none') { if (net) net.stop(); net = null; code = ''; problem = ''; return show(); } if (st && st.phase === 'paused') act({ k: 'quit' }); else act({ k: 'lobby' }); };
$('prev').onclick = () => act({ k: 'turn', d: -1 }); $('nextf').onclick = () => act({ k: 'turn', d: 1 });
$('ready').onclick = () => { awake(); act(st.ready ? { k: 'go' } : { k: 'ready', on: true }); }; $('unready').onclick = () => act({ k: 'ready', on: false });
$('leave').onclick = () => { asked = false; act({ k: 'leave' }); }; $('pause-open').onclick = () => act({ k: 'pause' });
$('sets-open').onclick = () => $('sets').hidden = false; $('sets-go').onclick = () => $('sets').hidden = true;
for (const k in CHOICES) $(k).onclick = e => { const b = e.target.closest('button'); if (b) act({ k: 'set', key: k, v: k === 'size' || k === 'chap' || k === 'no' ? +b.dataset.v : b.dataset.v }); };
async function awake() { // keep the phone from sleeping, and fill the screen where the phone allows it
  try { if (!wake && navigator.wakeLock) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } } catch (e) { /* not allowed right now */ }
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen && matchMedia('(pointer:coarse)').matches) { await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); } } catch (e) { /* iPhone */ }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { C.clear(); return; } if (net) net.again(); if (asked) awake(); });

/* ---------- thumbs ---------- */
canvas.addEventListener('pointerdown', e => { e.preventDefault(); if (!wake) awake(); C.down(e.pointerId, ...fit.local(e), performance.now()); C.read(input, performance.now()); try { canvas.setPointerCapture(e.pointerId); } catch (q2) { /* fine */ } });
addEventListener('pointermove', e => C.move(e.pointerId, ...fit.local(e))); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => C.up(e.pointerId, ...fit.local(e), performance.now()));
for (const k of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) canvas.addEventListener(k, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); addEventListener('blur', () => C.clear());

/* ---------- picture ---------- */
function size() { fit = FIT(stage, canvas, { sharp: 2, least: 600 }); C.layout(fit.w, fit.h, fit.pad, 1.24); }
function frame(now) {
  requestAnimationFrame(frame); T++; C.read(input, now); if (!playing()) Object.assign(input, { mx: 0, mz: 0, run: false, def: false }); thumbs(false);
  x.setTransform(fit.k, 0, 0, fit.k, 0, 0); x.fillStyle = '#2a1d36'; x.fillRect(0, 0, fit.w, fit.h); if (!st || st.seat < 0) return;
  const col = P.PLAYER[st.seat], mid = fit.w / 2;
  if (st.phase === 'lobby' || st.phase === 'board') { const f = $('face'), w = f.clientWidth, h = f.clientHeight; if (w) { if (f.width !== w * 2) { f.width = w * 2; f.height = h * 2; } const y = f.getContext('2d'), k = f.width / 170; y.setTransform(k, 0, 0, k, 0, 0); y.clearRect(0, 0, 170, 300); P.portrait(y, st.cls, st.cls === 'boxer' ? 74 : 80, 262, st.cls === 'boxer' ? 1.42 : 1.7, T); } }
  if (st.phase !== 'fight' || !st.in) return;
  x.fillStyle = P.mix('#2a1d36', col, .2); x.beginPath(); x.roundRect(mid - 118, 52, 236, 74, 12); x.fill(); // who you are, health and mana
  P.label(x, 'P' + (st.seat + 1) + ' ' + me.c.name, mid, 70, 17, col);
  const bar = (y, h, k, c) => { x.fillStyle = '#4c3a5e'; x.fillRect(mid - 104, y, 208, h); x.fillStyle = c; x.fillRect(mid - 104, y, 208 * Math.max(0, Math.min(1, k)), h); }; bar(86, 14, me.hp / 100, me.hp < 28 ? '#ff5247' : '#7ddc6a'); bar(106, 9, me.mp / 500, '#5cc8ff');
  if (st.out) return;
  x.font = '700 13px "Barlow Semi Condensed", sans-serif'; x.textBaseline = 'middle'; Object.keys(GEST).forEach((k, i) => { const s = me.c.specials[k], y = 152 + i * 21; x.globalAlpha = s.cost <= me.mp ? 1 : .4; x.textAlign = 'right'; x.fillStyle = '#ffd23f'; x.fillText(GEST[k], mid - 34, y); x.textAlign = 'left'; x.fillStyle = '#fff6e4'; x.fillText(s.name, mid - 24, y); x.globalAlpha = 1; });
  C.draw(x, now);
}
size(); connect(); addEventListener('resize', size); addEventListener('hashchange', () => { if (JSON.stringify(NET.group()) !== JSON.stringify(group)) location.reload(); }); addEventListener('orientationchange', () => setTimeout(size, 120)); if (window.visualViewport) visualViewport.addEventListener('resize', size); requestAnimationFrame(frame);
R.ORDER.forEach(FIGURE.load);
window.__pad = { get st() { return st; }, me, get rtt() { return rtt; }, get fit() { return fit; } }; // for testing
}
