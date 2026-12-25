// screen.js: the big screen. It runs the whole game: who is playing, the fight, the cup, the co-op chapter and the picture.
// Phones only send thumbs and choices (see pad.js).
{
const $ = id => document.getElementById(id), stage = document.getElementById('stage'), canvas = $('c'), x = canvas.getContext('2d');
const R = RULES, P = PICTURE, C = CONTROLS, A = SOUND, F = FIGURE;
const ARENA = { w: 1000, d: 130, m: 40, big: true }, POINTS = [5, 3, 2, 1], CUP = 3, KEYS = 'keys';
const CARD = ['#e0a800', '#d9483c', '#3f9fcf', '#7fb53c'];
const store = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)); sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
const CHOICES = { mode: [['coop', 'Co-op'], ['cup', 'Cup of 3'], ['single', 'One fight']], chap: [[1, '1'], [2, '2'], [3, '3']], no: [[1, '1'], [2, '2'], [3, '3']], size: [[2, '2'], [3, '3'], [4, '4']], level: [['practice', 'Practice'], ['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']] };
const set = { mode: 'coop', chap: 1, no: 1, size: 4, level: 'easy' }, coop = () => set.mode === 'coop'; // chap, no = the chapter and stage where a co-op game starts
const fits = (k, v) => !(coop() && (k === 'size' || v === 'practice') || !coop() && (k === 'chap' || k === 'no')); // which choices belong to this kind of game
{ const old = store('la-set') || {}; for (const k in CHOICES) if (CHOICES[k].some(c => c[0] === old[k])) set[k] = old[k]; }

/* ---------- who is here ----------
   Four seats. A seat holds a phone's id or 'keys', and outlives a lost connection. */
const seats = [null, null, null, null], pads = new Map(); // pads: every connected phone, seated or not
let phase = 'lobby', S = null, game = null, fit = { w: 0 }, T = 0, last = 0, acc = 0, slow = 0, pre = 0, after = 0, sharp = 2, paused = '';
const people = () => seats.filter(Boolean), allReady = () => people().length > 0 && people().every(s => s.ready || s.away);
function sit(who) {
  let i = seats.findIndex(s => s && s.who === who); if (i >= 0) { seats[i].away = false; return i; }
  i = seats.indexOf(null); if (i < 0) return -1;
  const used = people().map(s => s.cls), was = game && game.men[i];
  seats[i] = { who, cls: was ? was.cls : R.ORDER.find(c => !used.includes(c)) || R.ORDER[0], ready: false, away: false, seen: performance.now(), m: [0, 0, 0, 0], n: 0, seq: 0, echo: 0, echoAt: 0, rtt: 0 };
  if (phase === 'fight' && S.co && !S.f.some(f => f.seat === i)) { const m = game.men[i] = man(i); m.cls = seats[i].cls; m.human = true; COOP.join(S, { cls: m.cls, human: true, seat: i }); dress(); } // co-op: straight into the stage
  return i;
}
const man = i => ({ seat: i, cls: '', points: 0, kos: 0, dealt: 0, helps: 0, place: 0 });
function leave(i) { seats[i] = null; if (phase === 'fight' && S.co && people().length) { for (const f of S.f) if (f.seat === i) f.gone = true; game.men[i] = null; } if (phase === 'fight' && !people().length) quit(); changed(); }
const turn = (s, d) => { s.cls = R.ORDER[(R.ORDER.indexOf(s.cls) + d + R.ORDER.length) % R.ORDER.length]; };
function choose(k, v) { if (!CHOICES[k] || !CHOICES[k].some(c => c[0] === v)) return; set[k] = v; if (!fits('level', set.level)) set.level = 'easy'; store('la-set', set); changed(); }

/* ---------- phones ---------- */
const group = NET.group(), KEEP = group ? 'la-group' : 'la-room', kept = store(KEEP); // group: opened from the library, in a room that keeps its name
const room = group ? { code: group.room, id: kept && kept.code === group.room ? kept.id : NET.id() } : kept || { code: NET.code(), id: NET.id() }; let net = null, online = false;
function open(take) {
  store(KEEP, room); drawCode();
  net = NET.connect({ role: 'screen', room: room.code, id: room.id, take, open() { online = true; changed(); },
    message(m) { if (Array.isArray(m)) heard(m[0], m[1]); else if (m.k === 'join') { pads.set(m.id, true); const s = seats.find(q => q && q.who === m.id); if (s) { s.away = false; s.seen = performance.now(); s.seq = s.n = 0; } changed(); } else if (m.k === 'left') { pads.delete(m.id); const s = seats.find(q => q && q.who === m.id); if (s) lost(s); changed(); } },
    down(code) { online = false; if (group && (code === 4001 || code === 4002)) { taken(code === 4001); return false; } if (code === 4001) { room.code = NET.code(); setTimeout(open, 50); return false; } if (code === 4002) { why('This game was opened in another tab.'); return false; } changed(); } });
}
function taken(first) { // a group's room is on one screen at a time. first: this screen came second
  pads.clear(); pause('The room was open on another screen.'); $('taken-why').textContent = first ? 'This room is already open on another screen.' : 'This room has moved to another screen.'; $('taken').hidden = false; changed();
}
function take() { $('taken').hidden = true; open(true); }
function lost(s) { s.away = true; s.awayAt = performance.now(); s.m = [0, 0, 0, 0]; }
function heard(id, m) {
  if (!m || typeof m !== 'object') return; pads.set(id, true); const now = performance.now(); let i = seats.findIndex(s => s && s.who === id), s = seats[i];
  if (s) { s.seen = now; if (s.away) { s.away = false; changed(); } if (Number.isFinite(m.t)) { s.echo = m.t; s.echoAt = now; } if (Number.isFinite(m.r)) s.rtt = Math.max(0, Math.min(9999, Math.round(m.r))); }
  if (m.k === 'want') { sit(id); changed(); return; }
  if (!s) return;
  if (m.k === 'in') {
    if (Array.isArray(m.m) && m.q > s.seq) { s.seq = m.q; const n = v => Math.max(-1, Math.min(1, +v || 0)); s.m = [n(m.m[0]), n(m.m[1]), m.m[2] ? 1 : 0, m.m[3] ? 1 : 0]; }
    if (Array.isArray(m.p)) for (const p of m.p) if (Array.isArray(p) && p[0] > s.n) { s.n = p[0]; press(i, p[1]); }
  } else act(i, m);
}
const MOVES = ['atk', 'jump', 'tap', 'up', 'down', 'hold'];
function press(i, k) { if (phase !== 'fight' || paused || !MOVES.includes(k)) return; if (pre > 0) { if (S.co && pre < STORY - 40) pre = Math.min(pre, 34); return; } const f = S.f.find(q => q.seat === i); if (f && f.human && !f.auto) S.press(f, k); }
/* ---------- keep the TV awake ----------
   While this page is in view the PC does not dim, sleep or start a screen saver. After half an hour without anyone touching anything it may again. */
let wake = null, asking = false, used = Date.now(); const AWAKE = 30 * 60e3;
async function stayAwake() {
  const want = !document.hidden && Date.now() - used < AWAKE; if (asking || !navigator.wakeLock || want === !!wake) return; asking = true;
  try { if (want) { const w = wake = await navigator.wakeLock.request('screen'); w.addEventListener('release', () => { if (wake === w) wake = null; }); } else { const w = wake; wake = null; await w.release(); } } catch (e) { /* refused for now, for example on a low battery: asked again in a few seconds */ }
  asking = false;
}
setInterval(stayAwake, 5000); document.addEventListener('visibilitychange', stayAwake); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { used = Date.now(); stayAwake(); }); stayAwake();
function act(i, m) { used = Date.now(); // a choice made on a phone or the keyboard
  const s = seats[i];
  if (m.k === 'turn' && phase !== 'fight') turn(s, m.d < 0 ? -1 : 1); else if (m.k === 'ready') { s.ready = !!m.on; if (phase === 'board' && allReady()) return next(); if (pre > 40 && m.on) pre = 40; }
  else if (m.k === 'set' && phase === 'lobby') return choose(m.key, m.v);
  else if (m.k === 'go') { if (phase === 'lobby') { if (allReady()) return begin(); } else if (phase === 'podium') return again(); }
  else if (m.k === 'lobby' && phase === 'podium') return lobby();
  else if (m.k === 'pause') return pause('Player ' + (i + 1) + ' paused the game.'); else if (m.k === 'resume') return resume();
  else if (m.k === 'quit' && paused) return quit(); else if (m.k === 'leave') return leave(i); else return;
  changed();
}
function tell(hud) { // to every phone: what it should show. hud = just the numbers that move
  if (!online || !pads.size) return; const now = performance.now(), out = [];
  const base = hud ? null : { k: 'state', phase: paused ? 'paused' : phase, set, can: allReady(), fight: game && !game.coop ? [game.i + 1, game.n] : [0, 0], co: game && game.coop ? { ch: was().ch, no: was().no, more: more() ? more().ch : 0 } : null, why: paused, seats: seats.map((s, i) => s ? { c: s.cls, r: s.ready, a: s.away } : phase === 'lobby' && i >= cpuFrom() ? null : 0) };
  for (const id of pads.keys()) {
    const i = seats.findIndex(s => s && s.who === id), s = seats[i], f = S && S.f.find(q => q.seat === i);
    if (hud) { if (s) out.push([id, { k: 'hud', hp: f ? Math.round(100 * Math.max(0, f.hp) / f.max) : 0, mp: f ? Math.round(f.mp) : 0, e: s.echo, w: Math.round(now - s.echoAt) }]); }
    else out.push([id, Object.assign({ seat: i, in: !!(f && f.human), out: !!(f && f.st === 'ko'), others: !!(S && S.co && COOP.standing(S).length), cls: s ? s.cls : null, now: f ? f.cls : null, ready: !!(s && s.ready), points: game && game.men[i] ? game.men[i].points : 0, place: game && game.men[i] ? game.men[i].place : 0 }, base)]);
  }
  for (let a = 0; a < out.length; a += 6) net.send(out.slice(a, a + 6));
}
const cpuFrom = () => coop() ? people().length : Math.max(set.size, people().length), STORY = 460;

/* ---------- the game: one fight, a cup of three, or a co-op chapter ---------- */
function begin() { if (!people().length) return; if (coop()) { game = { coop: true, i: COOP.CHAPTER.findIndex(d => d.ch === set.chap && d.no === set.no), men: [null, null, null, null] }; return stageNow(); } game = { n: set.mode === 'cup' && set.level !== 'practice' ? CUP : 1, i: 0, men: [null, null, null, null] }; fightNow(); }
function fightNow() {
  const free = R.ORDER.filter(c => !people().some(s => s.cls === c)).sort(() => Math.random() - .5), total = Math.max(set.size, people().length);
  let need = total - people().length;
  seats.forEach((s, i) => {
    let m = game.men[i]; if (!m && (s || need > 0)) m = game.men[i] = man(i); if (!m) return;
    if (s) m.cls = s.cls; else { need--; if (!m.cls) m.cls = free.pop() || R.ORDER[i]; } m.human = !!s;
  });
  const men = game.men.filter(Boolean), seen = {};
  S = R.create({ fighters: men.map(m => ({ cls: m.cls, human: m.human })), level: set.level, seed: Math.random() * 1e9 | 0, w: ARENA.w, d: ARENA.d });
  S.f.forEach((f, k) => { const m = men[k]; f.seat = f.tint = m.seat; f.alt = !!seen[m.cls]; seen[m.cls] = 1; f.tag = m.human ? 'P' + (m.seat + 1) : ''; f.name = (m.human ? 'P' + (m.seat + 1) + ' ' : 'CPU ') + f.c.name; f.note = game.n > 1 ? m.points + ' pts' : ''; });
  P.arena(ARENA); start(130);
}
function start(wait) { P.resize(fit.w, fit.h, fit.k); people().forEach(s => { s.ready = false; s.m = [0, 0, 0, 0]; }); C.clear(); paused = ''; pre = wait; after = 0; slow = 0; acc = 0; P.reset(S); go('fight'); }
function dress() { const seen = {}; S.f.forEach(f => { if (f.team !== 0) return; f.tint = f.seat; f.alt = !!seen[f.cls]; seen[f.cls] = 1; f.tag = 'P' + (f.seat + 1); f.name = f.tag + ' ' + f.c.name; }); }
function stageNow() { // co-op: everyone here, on one team, in the next stage
  const d = COOP.CHAPTER[game.i]; seats.forEach((s, i) => { if (!s) { game.men[i] = null; return; } const m = game.men[i] || (game.men[i] = man(i)); m.cls = s.cls; m.human = true; });
  S = COOP.start({ stage: game.i, men: game.men.filter(Boolean), level: set.level, seed: Math.random() * 1e9 | 0 }); dress();
  P.arena({ w: d.w, d: d.d, m: ARENA.m, big: true, stage: d.key }); start(STORY);
}
const was = () => COOP.CHAPTER[Math.max(0, game.i - (phase === 'fight' ? 0 : 1))], more = () => COOP.CHAPTER[game.i]; // the stage just played, and the one to come
function again() { // from the last page: on to the next chapter, or the same game once more
  if (!people().length) return; if (!game || !game.coop || !more()) return begin(); set.chap = more().ch; set.no = 1; store('la-set', set); for (const m of game.men) if (m) m.kos = m.helps = m.dealt = 0; stageNow();
}
function cleared() { for (const f of COOP.heroes(S)) { const m = game.men[f.seat]; if (!m) continue; const k = f.kos, h = S.co.helps[f.id] || 0, q = Math.round(f.dealt), on = game.on; m.k = k + (on ? m.k || 0 : 0); m.h = h + (on ? m.h || 0 : 0); m.d = q + (on ? m.d || 0 : 0); m.mp = f.mp; m.kos += k; m.helps += h; m.dealt += q; m.alt = f.alt; }
  const d = S.co.d; game.on = !!d.on; game.i++; if (d.on) return stageNow(); go(more() && more().ch === d.ch ? 'board' : 'podium'); // d.on: straight on into the next room
}
function finish() {
  R.ranking(S).forEach(({ f, place }) => { const m = game.men[f.seat]; m.place = place; m.got = POINTS[place - 1]; m.points += m.got; m.kos += f.kos; m.dealt += f.dealt; m.k = f.kos; m.alt = f.alt; });
  game.i++; go(game.i < game.n ? 'board' : 'podium');
}
const next = () => { if (phase === 'board') (game.coop ? stageNow : fightNow)(); };
function lobby() { game = null; S = null; P.arena(ARENA); P.resize(fit.w, fit.h, fit.k); people().forEach(s => s.ready = false); go('lobby'); }
function quit() { paused = ''; lobby(); }
function pause(w) { if (phase !== 'fight' || paused) return; paused = w; C.clear(); layers(); changed(); }
function resume() { if (!paused) return; paused = ''; last = performance.now(); layers(); changed(); }
const standing = () => game.men.filter(Boolean).sort((a, b) => game.coop ? a.seat - b.seat : b.points - a.points || b.kos - a.kos || b.dealt - a.dealt);
function go(p) { phase = p; layers(); changed(); }

/* ---------- menus ---------- */
const layers = () => { for (const k of ['lobby', 'board', 'podium']) $(k).hidden = phase !== k; $('paused').hidden = !paused; $('story').hidden = !(phase === 'fight' && S.co && pre > 34); if (paused) why(paused); };
const why = t => { $('pause-why').textContent = t; $('paused').hidden = false; };
const title = m => (m.human ? 'P' + (m.seat + 1) + ' ' : 'CPU ') + R.CLASSES[m.cls].name;
let faces = [], drawn = '';
function portrait(cv, cls, o) { faces.push({ cv, cls, o: o || {} }); }
function changed() { tell(false); draw(); }
function draw() {
  const key = JSON.stringify([phase, paused, set, online, seats.map(s => s && [s.who === KEYS, s.cls, s.ready, s.away, s.rtt > 0 && phase === 'lobby' ? Math.round(s.rtt / 5) : 0]), game && [game.i, game.men]]); if (key === drawn) return; drawn = key; faces = [];
  if (phase === 'lobby') {
    for (const k in CHOICES) $(k).parentNode.hidden = !fits(k); for (const k in CHOICES) $(k).innerHTML = CHOICES[k].filter(([v]) => fits(k, v)).map(([v, t]) => `<button data-v="${v}" aria-pressed="${set[k] === v}">${t}</button>`).join('');
    const from = cpuFrom();
    $('seats').innerHTML = seats.map((s, i) => s
      ? `<div class="seat" style="--c:${CARD[i]}"><canvas class="on"></canvas><i>P${i + 1}</i><div><b>${R.CLASSES[s.cls].name}</b>${s.away ? 'Lost connection' : s.ready ? '<span class="ok">Ready</span>' : s.who === KEYS ? 'A, D choose. J ready' : 'Choosing'}${s.who !== KEYS && !s.away && s.rtt ? `<br>Delay ${s.rtt} ms` : ''}</div></div>`
      : `<div class="seat free"><div><b>${i < from ? 'Computer' : 'Empty'}</b>${i < from ? 'Until someone joins' : 'Join any time'}</div></div>`).join('');
    [...$('seats').children].forEach((el, i) => seats[i] && portrait(el.querySelector('canvas'), seats[i].cls, { alt: seats.findIndex(s => s && s.cls === seats[i].cls) < i }));
    $('fight').disabled = !people().length; $('fight').textContent = people().length ? (coop() ? 'Start' : 'Fight') : 'Join first'; $('scan').textContent = online ? 'Scan to play' : 'Connecting';
  }
  if (phase === 'fight' && S.co) { const d = S.co.d; $('st-when').textContent = `Chapter ${d.ch}, stage ${d.no} of 3. ${d.when}`; $('st-name').textContent = d.name; $('st-text').textContent = d.intro.join(' '); $('st-tip').textContent = d.tip + (S.earn ? ' Hard: hits hurt five times as much, and energy comes only from beaten Magpies.' : ''); }
  if (phase === 'board') { $('b-head').innerHTML = (game.coop ? ['Fighter', 'Knockouts', 'Helped up', 'Damage'] : ['Fighter', 'Place', 'Knockouts', 'This fight', 'Points']).map(t => `<th>${t}</th>`).join(''); $('b-story').hidden = !game.coop; $('next').textContent = game.coop ? 'Next stage' : 'Next fight'; }
  if (phase === 'board' && game.coop) {
    $('b-title').textContent = `${was().name} is clear`; $('b-story').textContent = was().outro;
    $('b-rows').innerHTML = standing().map(m => `<tr style="--c:${P.PLAYER[m.seat]}"><td><i></i>${title(m)}</td><td>${m.k}</td><td>${m.h}</td><td>${m.d}</td></tr>`).join('');
  } else if (phase === 'board') {
    $('b-title').textContent = `After fight ${game.i} of ${game.n}`;
    $('b-rows').innerHTML = standing().map(m => `<tr style="--c:${P.PLAYER[m.seat]}"><td><i></i>${title(m)}</td><td>${m.place}</td><td>${m.k}</td><td>+${m.got}</td><td>${m.points}</td></tr>`).join('');
  }
  if (phase === 'board') {
    $('b-hint').textContent = `Change fighter if you like, then press Ready. ${people().filter(s => s.ready).length} of ${people().length} ready.`;
  }
  $('podium').classList.toggle('team', !!(game && game.coop)); $('again').textContent = phase === 'podium' && game.coop && more() ? 'Chapter ' + more().ch : 'Play again';
  if (phase === 'podium' && game.coop) {
    const st = standing(), best = k => Math.max(...st.map(m => m[k])), note = m => m.helps && m.helps === best('helps') ? `Helped up ${m.helps}` : `${m.kos} knockout${m.kos === 1 ? '' : 's'}`; $('p-title').textContent = `Chapter ${was().ch} complete`; $('p-sub').textContent = was().outro;
    $('steps').innerHTML = st.map(m => `<div style="--c:${P.PLAYER[m.seat]};--h:52"><canvas></canvas><p><b>${title(m)}</b>${note(m)}</p></div>`).join(''); [...$('steps').children].forEach((el, i) => portrait(el.querySelector('canvas'), st[i].cls, { win: true, alt: st[i].alt }));
  } else if (phase === 'podium') {
    const st = standing(), cup = game.n > 1; $('p-title').textContent = title(st[0]) + (cup ? ' wins the cup' : ' wins'); $('p-sub').textContent = cup && st[1] && st[1].points === st[0].points ? 'Level on points, so ' + (st[0].kos > st[1].kos ? 'more knockouts' : 'more damage dealt') + ' decided it.' : '';
    const top = cup ? st : st.slice().sort((a, b) => a.place - b.place), order = [top[1], top[0], top[2], top[3]].filter(Boolean), H = [86, 68, 56, 48];
    $('steps').innerHTML = order.map(m => { const k = top.indexOf(m); return `<div style="--c:${P.PLAYER[m.seat]};--h:${H[k]}"><canvas></canvas><p><b>${title(m)}</b>${cup ? m.points + ' points' : ['1st', '2nd', '3rd', '4th'][m.place - 1]}</p></div>`; }).join('');
    [...$('steps').children].forEach((el, i) => portrait(el.querySelector('canvas'), order[i].cls, { win: top.indexOf(order[i]) === 0, alt: order[i].alt }));
  }
}
function drawFaces() {
  for (const q of faces) {
    const w = q.cv.clientWidth, h = q.cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w) continue; if (q.cv.width !== Math.round(w * d)) { q.cv.width = Math.round(w * d); q.cv.height = Math.round(h * d); }
    const y = q.cv.getContext('2d'), k = q.cv.width / 107; y.setTransform(k, 0, 0, k, 0, 0); y.clearRect(0, 0, 200, 300); const H = q.cv.height / k, up = q.o.win ? Math.abs(Math.sin(T * .09)) * 7 : 0;
    P.portrait(y, q.cls, q.cls === 'boxer' ? 46 : 50, H - 12 - up, (q.cls === 'boxer' ? .84 : 1) * Math.min(1.12, H / 122), T, null, q.o);
  }
}
for (const k in CHOICES) $(k).onclick = e => { const b = e.target.closest('button'); if (b) { A.event({ k: 'tap' }); choose(k, k === 'size' || k === 'chap' || k === 'no' ? +b.dataset.v : b.dataset.v); } };
$('fight').onclick = begin; $('next').onclick = next; $('again').onclick = again; $('lobby-go').onclick = lobby; $('resume').onclick = resume; $('quit').onclick = quit;
$('take').onclick = take; $('how-open').onclick = () => $('how').hidden = false; $('how-go').onclick = () => $('how').hidden = true;
function drawCode() {
  if (group) { $('code').previousSibling.data = ''; $('code').textContent = 'Group room'; $('code').className = 'group'; } else $('code').textContent = room.code; // a group's room name stays off the screen: it is their key
  const q = qrcode(0, 'M'); q.addData(location.origin + (group ? '/pad#r.' + group.room : '/pad?c=' + room.code)); q.make(); const n = q.getModuleCount(), c = $('qr'), s = 12; c.width = c.height = n * s; const y = c.getContext('2d'); y.fillStyle = '#fff6e4'; y.fillRect(0, 0, n * s, n * s); y.fillStyle = '#221a33'; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (q.isDark(a, b)) y.fillRect(b * s, a * s, s, s);
}

/* ---------- keyboard ---------- */
const mine = () => seats.findIndex(s => s && s.who === KEYS);
C.press = k => press(mine(), k);
addEventListener('keydown', e => {
  A.wake(); if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(), i = mine(); if (!$('taken').hidden) return;
  if (!$('how').hidden) { if (k === 'escape' || k === 'enter') { e.preventDefault(); $('how').hidden = true; } return; }
  if (k === 'escape') { if (paused) resume(); else if (phase === 'fight') pause('Press Escape to carry on.'); else if (phase === 'lobby' && i >= 0) leave(i); return; }
  if (phase === 'fight') { if (!paused && i >= 0 && C.key(e, true)) e.preventDefault(); return; }
  if (e.repeat) return;
  if (k === 'enter' && e.target.tagName !== 'BUTTON') { if (phase === 'lobby') begin(); else if (phase === 'board') next(); else begin(); return; }
  if (i < 0) { if (k === 'j' && phase !== 'podium') { sit(KEYS); changed(); } return; }
  if (k === 'a' || k === 'arrowleft') act(i, { k: 'turn', d: -1 }); else if (k === 'd' || k === 'arrowright') act(i, { k: 'turn', d: 1 }); else if (k === 'j') { if (phase === 'lobby' && seats[i].ready && allReady()) begin(); else act(i, { k: 'ready', on: phase === 'lobby' ? true : !seats[i].ready }); }
});
addEventListener('keyup', e => C.key(e, false)); addEventListener('blur', () => C.clear()); addEventListener('pointerdown', () => A.wake());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause('The big screen was hidden.'); });

/* ---------- the clock ---------- */
function size() { const was = fit; fit = FIT(stage, canvas, { sharp, least: 640 }); if (fit.w !== was.w || fit.h !== was.h || fit.k !== was.k) P.resize(fit.w, fit.h, fit.k); C.layout(fit.w, fit.h, fit.pad); }
function advance() {
  const now = performance.now();
  for (const f of S.f) {
    const s = seats[f.seat]; f.auto = f.human && (!s || s.away); if (!f.human || f.auto) continue; if (s.who === KEYS) { C.read(f.in, now); continue; }
    f.in.mx = s.m[0]; f.in.mz = s.m[1]; f.in.run = !!s.m[2]; f.in.def = !!s.m[3];
  }
  if (S.co) return together(); S.step(); let news = false;
  for (const e of S.ev) { P.event(e, S); A.event(e); if (e.k === 'ko') { slow = S.over || S.f.filter(f => f.st !== 'ko').length < 2 ? 40 : e.human ? 26 : 12; news = true; } if (e.k === 'over') { after = 190; A.event({ k: 'won' }); } }
  S.ev.length = 0; P.tick(S); if (news) changed();
}
function together() { // one step of a co-op stage
  COOP.step(S); let news = false;
  for (const e of S.ev) { P.event(e, S); A.event(e); if (e.k === 'ko') { const f = S.f.find(q => q.id === e.id); if (e.boss) slow = 70; else if (f && f.team === 0) { slow = 14; news = true; } } if (e.k === 'revive' || e.k === 'wipe') news = true; if (e.k === 'clear') after = S.co.d.boss === 'kite' ? 430 : S.co.d.boss ? 330 : S.co.d.on ? 170 : 260; }
  S.ev.length = 0; P.tick(S); if (news) changed();
}
let shots = 0, busy = 0;
function team(mid) { // words over a co-op stage
  const C = S.co, d = C.d; P.bossBar(x, S); if (pre > 0) { if (pre <= 34) P.label(x, 'Go!', mid, fit.h * .36, 34 + (34 - pre) * .8, '#ffd23f'); return; }
  if (C.phase === 'walk' && C.t > 30 && (C.wave >= 0 || C.t > 240) && C.t % 60 < 42) P.go(x);
  if (C.phase === 'fight' && C.t < 130 && C.wave === d.waves.length - 1) P.label(x, d.boss ? RULES.CLASSES[d.boss].name : 'Last wave', mid, fit.h * .3, 30, '#ffd23f');
  if (C.phase === 'wipe') { P.label(x, 'Everyone is down', mid, fit.h * .34, 32, '#fff6e4'); P.label(x, 'Trying again from here', mid, fit.h * .34 + 30, 17, '#ffd23f'); }
  if (C.phase === 'clear' && C.t > 40) P.label(x, d.boss ? RULES.CLASSES[d.boss].name + ' is beaten' : d.on ? 'All aboard' : 'Stage clear', mid, fit.h * .3, 34, '#ffd23f');
  if (C.lamp === 'amber' && C.light < 470) P.label(x, d.cases ? 'Suitcases!' : 'Watch out, traffic!', mid, 86, 19, '#ff8a6a');
  if (C.gale.on === 'warn') P.label(x, 'The wind is coming', mid, 86, 19, '#cfe6ff');
  if (C.lampman && C.lampman.hp > 0 && C.dark > 0 && C.dark < 1) P.label(x, 'Lights out', mid, fit.h * .3, 32, '#ffd23f');
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(80, now - last || 16); last = now; T++;
  if (phase === 'fight') { busy += dt; if (++shots === 120) { if (busy / 120 > 21 && sharp > 1) { sharp = Math.max(1, sharp - .5); size(); } shots = busy = 0; } }
  if (phase === 'fight' && !paused) {
    const idle = !S.co && !S.over && !S.f.some(f => f.human && f.st !== 'ko'); // nobody left to play: hurry up
    acc += dt * (slow > 0 ? .34 : idle ? 2.4 : 1); if (slow > 0) slow -= dt / 16.7; let n = 0;
    while (acc >= 1000 / 60 && n++ < 6) { acc -= 1000 / 60; if (pre > 0) { if (pre === 34) { A.event({ k: 'bell' }); layers(); } pre--; P.tick(S); } else { advance(); if (after > 0 && --after === 0) { (S.co ? cleared : finish)(); break; } } } if (n > 6) acc = 0;
  }
  x.setTransform(fit.k, 0, 0, fit.k, 0, 0); P.scene(x, phase === 'lobby' || phase === 'podium' ? null : S, S ? S.t : T);
  if (S && phase === 'fight') {
    P.hud(x, S, 12, 12); const mid = fit.w / 2;
    if (S.co) team(mid); else if (pre > 0) P.label(x, pre > 34 ? (game.n > 1 ? `Fight ${game.i + 1} of ${game.n}` : S.practice ? 'Practice' : 'Get ready') : 'Fight!', mid, fit.h * .36, pre > 34 ? 34 : 34 + (34 - pre) * .8, pre > 34 ? '#fff6e4' : '#ffd23f');
    if (!S.co && S.over && after < 150) P.label(x, S.winner ? S.winner.name + ' wins' : 'Double knockout', mid, fit.h * .33, 34, S.winner ? P.PLAYER[S.winner.tint] : '#fff6e4');
    if (!S.co && S.practice && pre <= 0) P.label(x, 'Practice: nobody can be knocked out. Pause to end it.', mid, 60, 12, '#fff6e4');
    const gone = seats.map((s, i) => s && s.away ? 'P' + (i + 1) : '').filter(Boolean); if (gone.length) P.label(x, gone.join(', ') + ' lost connection. The computer is standing in.', mid, 60, 12, '#fff6e4');
  } else drawFaces();
}
setInterval(() => { // once every 200 ms in a fight, once a second otherwise
  const now = performance.now(); T200++; if (phase === 'fight' && !paused || T200 % 5 === 0) tell(true);
  let hit = false; seats.forEach((s, i) => { if (!s || s.who === KEYS) return; if (!s.away && now - s.seen > 4000) { lost(s); hit = true; } if (s.away && (phase === 'lobby' || phase === 'board' && game.coop) && now - s.awayAt > 15000) { seats[i] = null; hit = true; } });
  if (hit) { if (phase === 'fight' && !paused && people().length && people().every(s => s.away)) pause('Every phone has lost its connection.'); changed(); } else if (T200 % 10 === 0) draw();
  $('sound').hidden = A.awake(); $('sound').className = phase === 'lobby' ? 'up' : '';
}, 200); let T200 = 0;

P.arena(ARENA); const calm = matchMedia('(prefers-reduced-motion:reduce)'); P.calm = calm.matches;
size(); layers(); open(); draw(); addEventListener('resize', size); addEventListener('hashchange', () => { const g = NET.group(); if ((g && g.room) !== (group && group.room)) location.reload(); });
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('20px "Dela Gothic One"'), document.fonts.load('700 12px "Barlow Semi Condensed"')]).then(() => P.resize(fit.w, fit.h, fit.k)).catch(() => {});
R.ORDER.forEach(F.load); requestAnimationFrame(frame);
window.__screen = { get S() { return S; }, get phase() { return phase; }, get game() { return game; }, seats, room, set, begin, skip(n) { pre = 0; layers(); for (let i = 0; i < n && !S.over && !(S.co && S.co.phase === 'clear'); i++) advance(); }, get paused() { return paused; }, idle(ms) { used = Date.now() - ms; return stayAwake(); } }; // for testing
}
