// coop.js: the co-op chapter. Which Magpies come when, moving along the stage, helping each other up, traffic, winning and losing.
// Like rules.js it knows nothing about screens, phones or drawing, so any page can run it.
(function (root) {
'use strict';
const R = root.RULES, VIEW = 1000, HELP = 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- the chapters ----------
   ch, no = chapter and stage number. on = goes straight on into the next room, without a results page.
   w, d = length and depth of the walking area. A wave starts when the leading player passes `at`, and holds everyone between lo and hi
   until its squads are beaten. Numbers are for one player; more players bring more Magpies. */
const CHAPTER = [
  { ch: 1, no: 1, key: 'central', name: 'Central crossing', when: 'Hong Kong, dusk', w: 2240, d: 130, van: true, traffic: { from: 1240, to: 2240, lanes: [26, 66, 106] },
    intro: ['The Legends Cup was stolen on opening night.', 'The thieves are the Magpies, and they love anything shiny.'], tip: 'Watch the traffic lights.', outro: 'The gang escapes in a minibus, through the harbour tunnel.',
    waves: [
      { at: 330, lo: 0, hi: 1000, squads: [{ runner: 2 }, { runner: 3 }, { runner: 3 }] },
      { at: 860, lo: 460, hi: 1460, squads: [{ runner: 2, slinger: 1 }, { runner: 3 }, { runner: 2, slinger: 1 }] },
      { at: 1600, lo: 1240, hi: 2240, traffic: true, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { runner: 3 }, { bruiser: 1, runner: 1 }] }] },
  { ch: 1, no: 2, key: 'pier', name: 'Star Ferry pier', when: 'Tsim Sha Tsui, evening', w: 2240, d: 130, edge: true,
    intro: ['Across the harbour, the Magpies run for the ferry.'], tip: 'Knock them off the edge of the pier.', outro: 'The gangway lifts. Everyone jumps aboard.',
    waves: [
      { at: 330, lo: 0, hi: 1000, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { runner: 3 }] },
      { at: 860, lo: 460, hi: 1460, squads: [{ runner: 2, slinger: 1 }, { runner: 3 }, { bruiser: 1 }] },
      { at: 1600, lo: 1240, hi: 2240, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { bruiser: 2 }] }] },
  { ch: 1, no: 3, key: 'ferry', name: 'On board the Star Ferry', when: 'Victoria Harbour, night', w: 1000, d: 70, boss: 'strongbox',
    intro: ['The gang\'s strongman blocks the aisle.', 'He carries everything they ever stole.'], tip: 'Roll or jump clear of his charge.', outro: 'The safe is full of coins, but the cup is gone. Inside is a single feather, and half a map.',
    waves: [{ at: 0, lo: 0, hi: 1000, squads: [{ strongbox: 1 }] }] },

  { ch: 2, no: 1, key: 'harbour', name: 'The promenade', when: 'Tsim Sha Tsui, nightfall', w: 2240, d: 130, show: true,
    intro: ['The map from the safe is torn in half.', 'The Magpies on the promenade have the other half.'], tip: 'Magpies stare at bright lights. Lead them into the beams.', outro: 'The city lights up again. The other half of the map falls out of his pocket, and it leads to the Peak.',
    waves: [
      { at: 330, lo: 0, hi: 1000, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { runner: 3 }] },
      { at: 860, lo: 460, hi: 1460, squads: [{ runner: 3 }, { runner: 1, slinger: 2 }, { bruiser: 1, runner: 1 }] },
      { at: 1600, lo: 1240, hi: 2240, squads: [{ runner: 3, slinger: 1 }, { lamp: 1, runner: 2 }] }] },
  { ch: 2, no: 2, key: 'station', name: 'Peak Tram station', when: 'Central, night', w: 1760, d: 130, on: true,
    intro: ['The last tram up the mountain is about to leave.', 'The Magpies did not buy tickets.'], tip: 'Fight your way to the tram.', outro: '',
    waves: [
      { at: 330, lo: 0, hi: 1000, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { runner: 3 }] },
      { at: 1080, lo: 760, hi: 1760, squads: [{ runner: 2, slinger: 1 }, { bruiser: 1, runner: 2 }] }] },
  { ch: 2, no: 2, key: 'tram', name: 'On board the tram', when: 'Halfway up the mountain', w: 1000, d: 70, cases: { from: 0, to: 1000, lanes: [13, 35, 57] },
    intro: ['The line climbs steeper and steeper.'], tip: 'Everyone slides to the back. Knock Magpies out of the open end, and jump over the suitcases.', outro: 'The tram reaches the top, just before dawn.',
    waves: [
      { at: 0, lo: 0, hi: 1000, tilt: .4, squads: [{ runner: 3 }, { runner: 3 }] },
      { at: 0, lo: 0, hi: 1000, tilt: .7, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { runner: 3 }] },
      { at: 0, lo: 0, hi: 1000, tilt: 1, pass: true, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { bruiser: 2 }] }] },
  { ch: 2, no: 3, key: 'peak', name: 'The Peak', when: 'Above the city, before dawn', w: 1000, d: 110, boss: 'kite', wind: true,
    intro: ['The cup is here.', 'So is the best flyer in the gang.'], tip: 'Step out of his lane, or hit him as he swoops.', outro: 'He had the cup all along, and throws it up to a waiting airship. It turns towards the tallest tower in the city.',
    waves: [{ at: 0, lo: 0, hi: 1000, squads: [{ kite: 1 }] }] },

  { ch: 3, no: 1, key: 'lift', name: 'The glass lift', when: 'The tallest tower, morning', w: 1000, d: 70, on: true, lift: true, drop: [260, 500, 740], from: 230,
    intro: ['The airship is tied to the top of the tower.', 'The Magpies have stopped for lunch.'], tip: 'When the lift brakes, everyone floats.', outro: '',
    waves: [
      { at: 0, lo: 0, hi: 1000, to: 66, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }] },
      { at: 0, lo: 0, hi: 1000, to: 130, squads: [{ runner: 3 }, { bruiser: 1, runner: 2 }] }] },
  { ch: 3, no: 1, key: 'dimsum', name: '\u5929\u9f8d\u8ed2', when: 'Floor 130, lunchtime', w: 2000, d: 130, carts: true,
    intro: ['The Magpies have taken every table.'], tip: 'Hit a trolley and send it into them.', outro: 'The cup is not on the menu, but a delivery note is: to the airport, tonight.',
    waves: [
      { at: 330, lo: 0, hi: 1000, squads: [{ runner: 3 }, { runner: 3, slinger: 1 }] },
      { at: 760, lo: 400, hi: 1400, squads: [{ runner: 3, slinger: 1 }, { bruiser: 1, runner: 2 }] },
      { at: 1360, lo: 1000, hi: 2000, squads: [{ runner: 3 }, { chef: 1, runner: 2 }] }] },
  { ch: 3, no: 2, key: 'bridge', name: 'Tsing Ma Bridge', when: 'On the road to the airport, night', w: 1000, d: 96, convoy: true, tyres: { from: 0, to: 1000, lanes: [16, 48, 80] }, drop: [180, 330, 680, 830], from: 260,
    intro: ['The Magpies race for the airport by lorry.', 'You land on the roof.'], tip: 'Knock them into the gap between the lorries, and jump over it.', outro: 'You take their lorry, straight to Departures.',
    waves: [
      { at: 0, lo: 0, hi: 1000, squads: [{ runner: 3 }, { runner: 3 }] },
      { at: 0, lo: 0, hi: 1000, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { runner: 3 }] },
      { at: 0, lo: 0, hi: 1000, truck: true, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { bruiser: 2 }] }] },
  { ch: 3, no: 3, key: 'hall', name: 'The airport', when: 'Departures, late', w: 1760, d: 130, on: true, board: true,
    intro: ['The last flight of the night is about to leave.'], tip: 'Watch the departures board.', outro: '',
    waves: [
      { at: 330, lo: 0, hi: 1000, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { runner: 3 }] },
      { at: 1080, lo: 760, hi: 1760, squads: [{ runner: 3, slinger: 1 }, { bruiser: 1, runner: 2 }] }] },
  { ch: 3, no: 3, key: 'gate', name: 'The last gate', when: 'Boarding now', w: 1000, d: 110, boss: 'smuggler', board: true,
    intro: ['The Smuggler packs up everything the Magpies steal.'], tip: 'Keep your eye on the trunk he hides in.', outro: 'The cup is yours again. But the plane behind him is full of trophies, stolen from all over the world.',
    waves: [{ at: 0, lo: 0, hi: 1000, squads: [{ smuggler: 1 }] }] }
];
// What drives or rolls through a lane: half its length and depth, how high to jump over it, its speed, and what it does to a player and to a Magpie.
const RIG = { taxi: { w: 104, z: 21, y: 46, v: 9.5, dmg: [34, 75] }, minibus: { w: 104, z: 21, y: 46, v: 9.5, dmg: [34, 75] }, case: { w: 30, z: 15, y: 30, v: 6.4, dmg: [20, 60] }, tyre: { w: 24, z: 14, y: 34, v: 5.6, dmg: [20, 60] } };
const MORE = { runner: [1, 1.7, 2.5, 3.3], slinger: [1, 1.6, 2, 3], bruiser: [1, 1.5, 2, 2.5], lamp: [1, 1, 1, 1], strongbox: [1, 1, 1, 1], kite: [1, 1, 1, 1], chef: [1, 1, 1, 1], smuggler: [1, 1, 1, 1] }, BOSS_HP = { chef: [480, 850, 1200, 1500], smuggler: [1900, 3500, 5000, 6400], strongbox: [1700, 3300, 4900, 6400], kite: [1000, 1900, 2800, 3700], lamp: [560, 950, 1300, 1650] }, CROWD = [3, 5, 8, 10]; // CROWD: most Magpies on screen at once
/* Hard: the Magpies think as on Easy but hit five times as hard, and energy comes only from beating them. (Smarter ones as well made it unbeatable.) ENERGY = what one is worth to every player.
   It is divided like MORE, so a bigger team is not flooded with it. CALLS = at which shares of the boss's health a few more climb in.
   Each is also a checkpoint: after a loss he comes back with that share, not all of it. */
const HARD = 5, ENERGY = { runner: 45, slinger: 60, bruiser: 130, lamp: 130, chef: 130 }, CALLS = [.8, .6, .4, .2];

function start(o) { // o: { stage, men: [{ cls, human, seat, mp }], level, seed }. mp = energy saved from the stage before, for Hard
  const d = CHAPTER[o.stage], level = o.level === 'practice' ? 'easy' : o.level, hard = level === 'hard';
  const S = R.create({ fighters: o.men.map(m => ({ cls: m.cls, human: m.human, team: 0 })), level: hard ? 'easy' : level, seed: o.seed, w: d.w, d: d.d, coop: true, bite: hard ? HARD * R.LEVELS.easy.dmg : 0, earn: hard });
  S.f.forEach((f, i) => { f.seat = o.men[i].seat; if (hard) f.mp = o.men[i].mp || 0; place(S, f, i, d.w === 1000 ? 120 : 110, d.d); });
  S.edge = !!d.edge; S.hi = Math.min(d.w, VIEW); S.soft = o.men.length === 1 ? .72 : 1; // alone, nobody can help you up
  S.co = { d, stage: o.stage, wave: -1, phase: 'walk', t: 0, queue: [], squads: [], next: 0, side: 0, cars: [], light: 0, lamp: 'red', lane: 0, helps: {}, boss: null, tries: 0, calls: 0, bank: {}, floor: 0, beams: d.show ? [{ x: 520, z: 60, dir: 1, i: 0 }, { x: 860, z: 70, dir: -1, i: 1 }] : [], dark: 0, tilt: 0, floor3: 1, float: 0, left: 1, food: [], stock: 0, made: 0, gapT: 0, truck: null, board: { t: 0, on: '', n: 0, beat: 0 }, drops: [], wind: 0, gale: { t: 0, dir: 1, on: '' }, pass: null, seed: (o.seed || 1) >>> 0 };
  return S;
}
function place(S, f, i, x, d) { f.x = x + (i % 2) * 46 + (i > 1 ? 24 : 0); f.z = d * [.3, .7, .5, .9][i % 4]; f.face = 1; }
const say = (S, k, o) => S.ev.push(Object.assign({ k }, o));
const heroes = S => S.f.filter(f => f.team === 0), standing = S => heroes(S).filter(f => f.hp > 0 && f.st !== 'ko'), gang = S => S.f.filter(f => f.team === 1 && f.hp > 0);
const rnd = C => { C.seed = C.seed * 48271 % 2147483647 || 7; return C.seed / 2147483647; };
function expand(squad, n) { const out = []; for (const k in squad) for (let i = 0, m = Math.round(squad[k] * MORE[k][n - 1]); i < m; i++) out.push(k); return out; }

function step(S) { // the departures board can slow the whole fight down, or speed it up by half
  const B = S.co.board, on = S.co.phase === 'fight' ? B.on : ''; if (on === 'late' && B.beat++ % 2) return; once(S); if (on === 'fast' && B.beat++ % 2) once(S);
}
function once(S) {
  const C = S.co, d = C.d; S.step(); C.t++;
  const all = heroes(S), up = standing(S), foes = gang(S), n = clamp(all.length, 1, 4);

  /* a knocked-out player gets up when a team-mate stands beside them for three seconds */
  for (const f of all) if (f.st === 'ko') {
    const by = up.find(o => Math.abs(o.x - f.x) < 46 && Math.abs(o.z - f.z) < 30 && o.y < 5 && !['hurt', 'fall', 'down', 'dizzy', 'frozen', 'held', 'splash'].includes(o.st));
    f.help = by ? (f.help || 0) + 1 : Math.max(0, (f.help || 0) - 2); if (by && f.help >= HELP) { f.help = 0; C.helps[by.id] = (C.helps[by.id] || 0) + 1; S.revive(f, .45); }
  }

  /* Hard: a beaten Magpie's energy goes to everyone still standing */
  if (S.earn) for (const f of S.f) if (f.team === 1 && !f.paid && ENERGY[f.cls] && (f.st === 'ko' || f.st === 'splash' || f.st === 'off')) {
    f.paid = true; const m = ENERGY[f.cls] / MORE[f.cls][n - 1], to = up.filter(o => o.hp > 0); for (const o of to) o.mp = Math.min(500, o.mp + m); say(S, 'energy', { x: f.x, z: f.z, to: to.map(o => o.id) });
  }

  /* everyone down: start this wave again */
  if (C.phase !== 'wipe' && C.phase !== 'clear' && all.length && all.every(f => f.st === 'ko' || f.hp <= 0)) { C.phase = 'wipe'; C.t = 0; C.tries++; say(S, 'wipe', {}); }
  if (C.phase === 'wipe') {
    if (C.t < 170) return;
    const cook = S.f.find(f => f.cls === 'chef' && f.hp > 0); if (cook) C.left = clamp(C.left * cook.hp / cook.max, .35, 1); // on Hard the Head Chef stays as tired as you left him
    S.f = all; S.shots.length = S.fields.length = 0; C.cars.length = 0; C.squads = []; C.queue = []; C.boss = C.van = C.lampman = C.pass = C.truck = null; S.props = []; C.drops = []; C.food = []; C.stock = 0; C.gapT = 0; Object.assign(C.board, { t: 0, on: '' }); C.wind = 0; C.gale.t = 0; C.gale.on = ''; if (!S.earn) C.calls = 0; if (C.wave >= 0) C.wave--;
    all.forEach((f, i) => { S.revive(f, 1); if (S.earn) f.mp = C.bank[f.id] || 0; place(S, f, i, S.lo + 110, d.d); f.help = 0; }); C.phase = 'walk'; C.t = 0; return;
  }

  /* moving along, and starting a wave */
  const w = d.waves[C.wave + 1], lead = up.length ? Math.max(...up.map(f => f.x)) : S.lo;
  if (C.phase === 'walk') {
    S.hi = w ? w.hi : d.w; C.floor = Math.max(C.floor, lead - VIEW + 140);
    if (w && lead >= w.at && C.t > 30) { C.wave++; C.phase = 'fight'; C.t = 0; C.floor = Math.max(C.floor, w.lo); C.squads = w.squads.map(q => expand(q, n)); C.next = 20; for (const f of all) C.bank[f.id] = f.mp; say(S, 'wave', { n: C.wave }); }
  }
  if (S.lo < C.floor) S.lo = Math.min(C.floor, S.lo + 9); // brings anyone left behind along

  if (C.phase === 'fight') {
    if (!C.queue.length && C.squads.length && foes.length <= (n > 2 ? 2 : n > 1 ? 1 : 0)) { C.queue = C.squads.shift(); if (d.van && C.queue.includes('bruiser')) { C.van = { x: S.hi + 300, stop: S.hi - 170, z: -6 }; say(S, 'horn', { z: 0, x: S.hi }); }
      if (C.queue.includes('lamp')) say(S, 'plug', { x: S.hi - 60, z: 0 }); }
    if (d.waves[C.wave].pass && !C.pass) { C.pass = { x: 1500, v: 0 }; say(S, 'bell', {}); } // the other tram comes down and stops alongside
    if (d.waves[C.wave].truck && !C.truck) { C.truck = { x: 1500, v: 0 }; say(S, 'horn', { z: 0, x: S.hi }); } // the third lorry
    if (C.queue.length && --C.next <= 0 && foes.length < CROWD[n - 1] && !(C.van && C.van.x !== C.van.stop) && !(C.pass && C.pass.x > 1)) {
      const cls = C.queue.shift(), boss = R.CLASSES[cls].boss, right = boss || S.lo < 10 || C.side++ % 3 !== 2, f = S.add({ cls, team: 1, x: right ? S.hi + 60 : S.lo - 60, z: d.d * (.15 + rnd(C) * .7), face: right ? -1 : 1, enter: !boss, hp: BOSS_HP[cls] ? BOSS_HP[cls][n - 1] * (S.earn ? { kite: .8, chef: .6 * C.left, smuggler: 1.15 }[cls] || 1 : 1) : 0 }); // the Kite is out of reach most of the time, so on Hard he has a little less health

      if (cls === 'lamp') { C.lampman = f; f.mp = 400; }
      if (C.pass) { f.x = [290, 500, 710][C.side++ % 3] + 10; f.z = 2; f.y = 70; f.vy = 1.5; f.enter = false; f.st = 'air'; f.face = rnd(C) < .5 ? 1 : -1; say(S, 'jump', { x: f.x, z: f.z }); } // across from the other tram
      if (d.drop && !boss) { const off = C.truck && cls === 'bruiser'; f.x = d.drop[C.side++ % d.drop.length] + (S.gap ? (f.x < 500 ? -1 : 1) : (rnd(C) - .5) * 60); if (off) { f.z = 2; f.y = 60; f.vy = 2; } else { f.y = d.from; f.vy = 0; f.z = d.d * (.2 + rnd(C) * .6); } f.enter = false; f.st = 'air'; f.face = f.x < 500 ? 1 : -1; say(S, 'jump', { x: f.x, z: f.z }); } // through the roof hatch, or off the bridge
      if (C.van && cls === 'bruiser') { f.x = C.van.x - 70; f.z = 12; f.enter = false; } // out of the minibus
      if (boss && S.earn && C.calls) f.hp = f.max * CALLS[C.calls - 1];
      if (boss) { f.x = S.hi - 150; f.z = d.d / 2; f.ai.rest = 90; C.boss = f; } C.next = boss ? 60 : 34 - n * 3; if (boss && cls === 'kite') { f.x = S.hi - 260; f.z = d.d * .45; f.ai.rest = 70; }
    }
    const calls = S.earn ? CALLS : [.5]; if (C.boss && C.boss.hp > 0 && C.boss.hp < C.boss.max * calls[C.calls]) { C.calls++; for (const f of all) C.bank[f.id] = f.mp; C.queue = C.queue.concat(expand({ runner: S.earn ? 2 : 1 }, n)); C.next = 10; } // a little help climbs in
    if (!foes.length && !C.queue.length && !C.squads.length && C.t > 60) {
      C.t = 0; for (const f of up) { f.cap = Math.min(f.max, f.cap + 90); f.hp = Math.min(f.cap, f.hp + 90); } // catch your breath
      if (C.wave === d.waves.length - 1) { C.phase = 'clear'; for (const f of all) if (f.st === 'ko') S.revive(f, .3); S.shots.length = 0; say(S, 'clear', {}); } else { C.phase = 'walk'; say(S, 'go', {}); }
    }
  }
  if (C.van) { if (C.phase === 'clear') C.van.x += 7; else if (C.van.x > C.van.stop) C.van.x = Math.max(C.van.stop, C.van.x - 7); } // arrives with a Bruiser, leaves with the gang
  if (C.phase === 'clear') { for (const f of up) if (f.st === 'free' && C.t > 50) { f.st = 'win'; f.t = 0; } }

  /* traffic, or suitcases on the tram: red, then a warning, then something comes through one lane */
  const T = d.traffic || d.cases || d.tyres, roll = d.cases ? 'case' : d.tyres ? 'tyre' : '', on = T && C.phase === 'fight' && (d.cases || d.waves[C.wave].traffic || C.truck && C.truck.x < 2);
  if (on) {
    C.light++;
    if (C.light === 420) { const z = up.length ? up[Math.floor(rnd(C) * up.length)].z : 66; C.lane = T.lanes.reduce((a, q) => Math.abs(q - z) < Math.abs(a - z) ? q : a); C.dir = d.cases ? -1 : rnd(C) < .5 ? 1 : -1; C.lamp = 'amber'; say(S, roll === 'case' ? 'bell' : 'horn', { z: C.lane, x: C.dir > 0 ? T.from : T.to }); }
    if (C.light === 510) { C.lamp = 'green'; const kind = roll || (rnd(C) < .5 ? 'taxi' : 'minibus'), far = roll ? 60 : 260; C.cars.push({ x: C.dir > 0 ? T.from - far : T.to + far, z: C.lane, v: RIG[kind].v * C.dir, kind, seen: {} }); say(S, roll ? 'roll' : 'car', { z: C.lane }); }
    if (C.light === 660) { C.lamp = 'red'; C.light = 0; }
  } else if (C.light) { C.light = 0; C.lamp = 'red'; }
  for (const c of C.cars) {
    const r = RIG[c.kind]; c.x += c.v;
    for (const o of S.f) if (!c.seen[o.id] && o.hp > 0 && o.st !== 'ko' && Math.abs(o.x - c.x) < r.w && Math.abs(o.z - c.z) < r.z && o.y < r.y) { if (S.hit(o, { dmg: r.dmg[o.team ? 1 : 0], stun: 70, kx: roll ? 6 : 9, ky: roll ? 5.5 : 7.5, guard: 60, zr: 20 }, c.x - c.v * 12)) c.seen[o.id] = 1; }
  }
  if (C.cars.length) C.cars = C.cars.filter(c => c.x > T.from - 300 && c.x < T.to + 300);
  if (d.show) lights(S, C); if (d.cases) slope(S, C, d); if (d.wind) weather(S, C);
  if (d.lift) lift(S, C, d); if (d.carts) trolleys(S, C, n); if (d.board) departures(S, C, n); if (d.convoy) convoy(S, C);
}
function lights(S, C) { // the light show. Magpies who step into a beam stop and stare. When the plug is pulled the whole city goes dark
  const out = C.lampman && C.lampman.hp > 0 && C.phase === 'fight'; if (C.lampman && !out && C.dark >= 1) say(S, 'lights', {}); C.dark = clamp(C.dark + (out ? 1 / 70 : -1 / 70), 0, 1);
  for (const f of S.f) if (f.lit > 0) f.lit--;
  if (C.dark > .2) return;
  for (const b of C.beams) {
    b.x += b.dir * 1.25; if (b.x < S.lo + 130) b.dir = 1; if (b.x > S.hi - 130) b.dir = -1; b.z = S.D / 2 + Math.sin(S.t * .011 + b.i * 2.4) * 34;
    for (const f of gang(S)) if (f.st === 'free' && !f.enter && !(f.lit > 0) && f.y < 2 && Math.hypot((f.x - b.x) / 78, (f.z - b.z) / 27) < 1) { f.lit = 420; S.daze(f, f.c.armour ? 80 : 135, true); say(S, 'dazzle', { x: f.x, z: f.z, id: f.id }); }
  }
}
const LOOSE = { free: 1, block: 1, hurt: 1, dizzy: 1, move: 1, air: 1, fall: 1.7, down: 1.9, rise: 1, ko: 1.5, roll: 1, hurl: 1 };
function slide(S, v) { for (const f of S.f) if (LOOSE[f.st] && !f.enter && !f.c.boss) { f.x += v * LOOSE[f.st] * (f.y > 2 && f.st !== 'fall' ? .5 : 1); f.x = clamp(f.x, S.lo + 26, S.hi - 26); } }
function slope(S, C, d) { // the tram climbs to the right, so everyone slides to the left, where the back is open
  const w = d.waves[Math.max(0, C.wave)], to = C.phase === 'clear' ? 0 : w.tilt; C.tilt += clamp(to - C.tilt, -.004, .004); slide(S, -.95 * C.tilt);
  for (const f of gang(S)) if ((f.st === 'fall' || f.st === 'down') && f.x < S.lo + 44) S.tip(f);
  const P = C.pass; if (P) { if (C.phase === 'fight') P.x = Math.max(0, P.x - clamp(P.x * .03, 1.2, 13)); else { P.v = Math.min(12, P.v + .12); P.x -= P.v; } }
}
function weather(S, C) { // calm, then the flags stir, then a gust pushes everyone one way
  const G = C.gale; if (C.phase !== 'fight') { C.wind *= .96; G.on = ''; return; } G.t++;
  if (G.t === 330) { G.dir = rnd(C) < .5 ? 1 : -1; G.on = 'warn'; say(S, 'breeze', {}); } if (G.t === 410) { G.on = 'blow'; say(S, 'gale', {}); } if (G.t > 590) { G.t = 0; G.on = ''; }
  C.wind += ((G.on === 'blow' ? G.dir : G.on === 'warn' ? G.dir * .22 : 0) - C.wind) * .05;
  if (G.on === 'blow') { for (const f of S.f) if (LOOSE[f.st] && !f.enter && !f.c.boss) f.x = clamp(f.x + C.wind * (f.y > 2 ? 2 : 1.05), S.lo + 26, S.hi - 26); for (const p of S.shots) p.vx += C.wind * .05; }
}
function lift(S, C, d) { // climbs all the way to floor 130. Now and then it brakes, and everyone is light for two seconds
  const w = d.waves[Math.max(0, C.wave)], to = C.phase === 'clear' ? 130 : w.to - 1; C.floor3 = Math.min(to, C.floor3 + clamp((to - C.floor3) * .004, .02, .12) * (C.phase === 'clear' ? 6 : 1));
  if (C.phase !== 'fight') { S.grav = 1; C.float = 0; return; } C.float++;
  if (C.float === 420) say(S, 'ding', {}); if (C.float === 480) { S.grav = .24; say(S, 'float', {}); for (const f of S.f) if (LOOSE[f.st] && f.y < 1 && f.hp > 0 && !f.vic) { f.vy = 2.3 + rnd(C) * .5; f.y = .5; } }
  if (C.float === 620) { S.grav = 1; C.float = 0; }
}
function trolleys(S, C, n) { // hit one and it shoots down the room. After three goes it falls apart, and what is left of lunch does you good
  const want = n > 2 ? 3 : 2, here = S.props.length; if (here < want && C.phase !== 'clear' && --C.stock <= 0) { // the kitchen sends another
    const right = C.made % 2 === 0, x = right ? S.hi + 60 : S.lo - 60, q = { id: 'C' + C.made++, cart: true, x, z: S.D * (.22 + rnd(C) * .6), y: 0, w: 30, h: 70, v: 0, vz: 0, left: 3, by: null, seen: {}, to: S.lo + 1000 * (right ? .56 + rnd(C) * .22 : .24 + rnd(C) * .2), turn: 0 };
    q.hit = (a, dir) => { if (Math.abs(q.v) > 3 || q.left <= 0) return false; q.to = 0; q.v = dir * 12.5; q.by = a; q.seen = {}; q.left--; let b = null; for (const o of gang(S)) { const dx = (o.x - q.x) * dir; if (dx > 0 && Math.abs(o.z - q.z) < 60 && (!b || o.wok || dx < Math.abs(b.x - q.x) && !b.wok)) b = o; } q.vz = b ? clamp((b.z - q.z) / Math.max(4, Math.abs(b.x - q.x) / 12), -2.2, 2.2) : 0; say(S, 'push', { x: q.x, z: q.z }); return true; };
    S.props.push(q); C.stock = 150;
  }
  for (const q of S.props) if (q.cart) {
    if (q.to) { const dx = q.to - q.x; q.x += clamp(dx, -3.2, 3.2); q.turn += Math.min(3.2, Math.abs(dx)); if (Math.abs(dx) < 1) q.to = 0; continue; }
    if (!q.v) { if (q.left <= 0) q.gone = true; continue; } q.x += q.v; q.z = clamp(q.z + q.vz, 6, S.D - 6); q.turn += Math.abs(q.v); q.v *= .984; if (Math.abs(q.v) < 1.2) q.v = 0;
    if (Math.abs(q.v) > 3.5) for (const o of gang(S)) if (!q.seen[o.id] && !o.enter && Math.abs(o.x - q.x) < 42 && Math.abs(o.z - q.z) < 24 && o.y < 60) { q.seen[o.id] = 1; const at = o.hp; if (S.hit(o, { dmg: o.wok ? 60 : 72, stun: 80, kx: 8.5, ky: 6.4, guard: 60, zr: 24, cart: true }, q.x - q.v * 6)) { if (q.by && at > 0) { o.last = q.by; q.by.dealt += at - o.hp; } if (o.cls === 'chef') { q.v *= -.3; q.vz = 0; } } }
    if (q.x < S.lo + 34 && q.v < 0 || q.x > S.hi - 34 && q.v > 0) { q.v *= -.35; q.vz = 0; say(S, 'thud', { x: q.x, y: 30, z: q.z }); if (q.left <= 0) q.gone = true; }
  }
  for (const q of S.props) if (q.gone) { say(S, 'spill', { x: q.x, z: q.z }); C.food.push({ x: clamp(q.x, S.lo + 60, S.hi - 60), z: q.z, t: 0 }); }
  S.props = S.props.filter(q => !q.gone && q.x > S.lo - 90);
  for (const m of C.food) { m.t++; if (m.t > 20) for (const f of standing(S)) if (!m.by && f.y < 10 && Math.abs(f.x - m.x) < 30 && Math.abs(f.z - m.z) < 18 && f.hp < f.max) { m.by = f; f.cap = Math.min(f.max, f.cap + 70); f.hp = Math.min(f.cap, f.hp + 70); say(S, 'eat', { x: f.x, z: f.z, id: f.id }); } }
  C.food = C.food.filter(m => !m.by && m.t < 900);
}
const LEN = 416; // each lorry's roof
function convoy(S, C) { // two lorries, bumper to bumper, then further apart. Whoever stands on one moves with it
  if (!S.gap) { S.gap = { x: 500, w: 12 }; } const G = S.gap; if (C.phase === 'fight') C.gapT++; else if (C.gapT % 780 > 30) C.gapT = Math.max(C.gapT, 660) + 1;
  const t = C.gapT % 780, was = G.w; if (C.phase === 'fight' && t === 210) say(S, 'horn', { z: 0, x: 500 });
  G.warn = C.phase === 'fight' && t > 205 && t < 300; const to = t > 270 && t < 660 ? 148 : 12; G.w += clamp(to - G.w, -1.7, 1.3); const half = (G.w - was) / 2;
  if (half) for (const f of S.f) if (!f.pit && f.st !== 'held' && !f.enter) f.x += f.x < G.x ? -half : half;
  S.lo = G.x - G.w / 2 - LEN; S.hi = G.x + G.w / 2 + LEN;
  const P = C.truck; if (P) { if (C.phase === 'fight') P.x = Math.max(0, P.x - clamp(P.x * .03, 1.2, 13)); else { P.v = Math.min(12, P.v + .12); P.x += P.v; } }
}
const SIGNS = ['late', 'bags', 'fast'];
function departures(S, C, n) { // the board flips over, then the whole hall does what it says
  const B = C.board, hid = C.boss && C.boss.trick && C.boss.trick.mode !== 'run'; if (C.phase !== 'fight') { B.on = ''; B.flip = ''; B.t = 0; } else if (!(hid && B.t < 330)) {
    B.t++; if (B.t === 330) { B.flip = SIGNS[B.n++ % 3]; say(S, 'flip', {}); }
    if (B.t === 420) { B.on = B.flip; say(S, 'sign', { on: B.on }); } if (B.t >= 420 + (B.on === 'late' ? 190 : B.on === 'fast' ? 460 : 330)) { B.t = 0; B.on = B.flip = ''; say(S, 'signoff', {}); }
    if (B.on === 'bags' && B.t < 700 && B.t % (n > 2 ? 16 : 22) === 0) { const l = gang(S).filter(o => !o.enter && !o.hid), o = rnd(C) < .7 && l.length ? l[Math.floor(rnd(C) * l.length)] : null; C.drops.push({ x: o ? clamp(o.x + (rnd(C) - .5) * 50, S.lo + 40, S.hi - 40) : S.lo + 60 + rnd(C) * (S.hi - S.lo - 120), z: o ? o.z : S.D * (.1 + rnd(C) * .8), y: 520, t: 0, kind: C.drops.length % 3 }); }
  }
  for (const q of C.drops) { q.t++; if (q.t > 34) q.y = Math.max(0, q.y - 13); if (!q.y && !q.done) { q.done = q.t; say(S, 'thud', { x: q.x, y: 20, z: q.z }); for (const o of S.f) if (o.hp > 0 && o.st !== 'ko' && Math.abs(o.x - q.x) < 38 && Math.abs(o.z - q.z) < 22 && o.y < 70) S.hit(o, { dmg: o.team ? 60 : 18, stun: 70, kx: 4, ky: 4.5, guard: 60, zr: 22 }, q.x); } }
  C.drops = C.drops.filter(q => !q.done || q.t < q.done + 40);
}
function join(S, m) { // someone picks up a phone in the middle of a stage
  const f = S.add({ cls: m.cls, human: m.human, team: 0, x: S.lo + 80, z: S.D / 2, face: 1 }); f.seat = m.seat; if (S.earn) f.mp = 0; f.inv = 120; say(S, 'revive', { x: f.x, z: f.z, id: f.id }); return f;
}
root.COOP = { CHAPTER, VIEW, HELP, start, step, join, heroes, standing, gang };
})(typeof globalThis !== 'undefined' ? globalThis : this);
