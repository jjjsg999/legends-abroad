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
    intro: ['The cup is here.', 'So is the best flyer in the gang.'], tip: 'Step out of his lane, or hit him as he swoops.', outro: 'He had the cup all along, and throws it up to a waiting airship. The chase leaves Hong Kong.',
    waves: [{ at: 0, lo: 0, hi: 1000, squads: [{ kite: 1 }] }] }
];
// What drives or rolls through a lane: half its length and depth, how high to jump over it, its speed, and what it does to a player and to a Magpie.
const RIG = { taxi: { w: 104, z: 21, y: 46, v: 9.5, dmg: [34, 75] }, minibus: { w: 104, z: 21, y: 46, v: 9.5, dmg: [34, 75] }, case: { w: 30, z: 15, y: 30, v: 6.4, dmg: [20, 60] } };
const MORE = { runner: [1, 1.7, 2.5, 3.3], slinger: [1, 1.6, 2, 3], bruiser: [1, 1.5, 2, 2.5], lamp: [1, 1, 1, 1], strongbox: [1, 1, 1, 1], kite: [1, 1, 1, 1] }, BOSS_HP = { strongbox: [1700, 3300, 4900, 6400], kite: [1000, 1900, 2800, 3700], lamp: [560, 950, 1300, 1650] }, CROWD = [3, 5, 8, 10]; // CROWD: most Magpies on screen at once
/* Hard: the Magpies think as on Easy but hit five times as hard, and energy comes only from beating them. (Smarter ones as well made it unbeatable.) ENERGY = what one is worth to every player.
   It is divided like MORE, so a bigger team is not flooded with it. CALLS = at which shares of the boss's health a few more climb in.
   Each is also a checkpoint: after a loss he comes back with that share, not all of it. */
const HARD = 5, ENERGY = { runner: 45, slinger: 60, bruiser: 130, lamp: 130 }, CALLS = [.8, .6, .4, .2];

function start(o) { // o: { stage, men: [{ cls, human, seat, mp }], level, seed }. mp = energy saved from the stage before, for Hard
  const d = CHAPTER[o.stage], level = o.level === 'practice' ? 'easy' : o.level, hard = level === 'hard';
  const S = R.create({ fighters: o.men.map(m => ({ cls: m.cls, human: m.human, team: 0 })), level: hard ? 'easy' : level, seed: o.seed, w: d.w, d: d.d, coop: true, bite: hard ? HARD * R.LEVELS.easy.dmg : 0, earn: hard });
  S.f.forEach((f, i) => { f.seat = o.men[i].seat; if (hard) f.mp = o.men[i].mp || 0; place(S, f, i, d.w === 1000 ? 120 : 110, d.d); });
  S.edge = !!d.edge; S.hi = Math.min(d.w, VIEW); S.soft = o.men.length === 1 ? .72 : 1; // alone, nobody can help you up
  S.co = { d, stage: o.stage, wave: -1, phase: 'walk', t: 0, queue: [], squads: [], next: 0, side: 0, cars: [], light: 0, lamp: 'red', lane: 0, helps: {}, boss: null, tries: 0, calls: 0, bank: {}, floor: 0, beams: d.show ? [{ x: 520, z: 60, dir: 1, i: 0 }, { x: 860, z: 70, dir: -1, i: 1 }] : [], dark: 0, tilt: 0, wind: 0, gale: { t: 0, dir: 1, on: '' }, pass: null, seed: (o.seed || 1) >>> 0 };
  return S;
}
function place(S, f, i, x, d) { f.x = x + (i % 2) * 46 + (i > 1 ? 24 : 0); f.z = d * [.3, .7, .5, .9][i % 4]; f.face = 1; }
const say = (S, k, o) => S.ev.push(Object.assign({ k }, o));
const heroes = S => S.f.filter(f => f.team === 0), standing = S => heroes(S).filter(f => f.hp > 0 && f.st !== 'ko'), gang = S => S.f.filter(f => f.team === 1 && f.hp > 0);
const rnd = C => { C.seed = C.seed * 48271 % 2147483647 || 7; return C.seed / 2147483647; };
function expand(squad, n) { const out = []; for (const k in squad) for (let i = 0, m = Math.round(squad[k] * MORE[k][n - 1]); i < m; i++) out.push(k); return out; }

function step(S) {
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
    S.f = all; S.shots.length = S.fields.length = 0; C.cars.length = 0; C.squads = []; C.queue = []; C.boss = C.van = C.lampman = C.pass = null; C.wind = 0; C.gale.t = 0; C.gale.on = ''; if (!S.earn) C.calls = 0; if (C.wave >= 0) C.wave--;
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
    if (C.queue.length && --C.next <= 0 && foes.length < CROWD[n - 1] && !(C.van && C.van.x !== C.van.stop) && !(C.pass && C.pass.x > 1)) {
      const cls = C.queue.shift(), boss = R.CLASSES[cls].boss, right = boss || S.lo < 10 || C.side++ % 3 !== 2, f = S.add({ cls, team: 1, x: right ? S.hi + 60 : S.lo - 60, z: d.d * (.15 + rnd(C) * .7), face: right ? -1 : 1, enter: !boss, hp: BOSS_HP[cls] ? BOSS_HP[cls][n - 1] * (cls === 'kite' && S.earn ? .8 : 1) : 0 }); // the Kite is out of reach most of the time, so on Hard he has a little less health

      if (cls === 'lamp') { C.lampman = f; f.mp = 400; }
      if (C.pass) { f.x = [290, 500, 710][C.side++ % 3] + 10; f.z = 2; f.y = 70; f.vy = 1.5; f.enter = false; f.st = 'air'; f.face = rnd(C) < .5 ? 1 : -1; say(S, 'jump', { x: f.x, z: f.z }); } // across from the other tram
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
  const T = d.traffic || d.cases, on = T && C.phase === 'fight' && (d.cases || d.waves[C.wave].traffic);
  if (on) {
    C.light++;
    if (C.light === 420) { const z = up.length ? up[Math.floor(rnd(C) * up.length)].z : 66; C.lane = T.lanes.reduce((a, q) => Math.abs(q - z) < Math.abs(a - z) ? q : a); C.dir = d.cases ? -1 : rnd(C) < .5 ? 1 : -1; C.lamp = 'amber'; say(S, d.cases ? 'bell' : 'horn', { z: C.lane, x: C.dir > 0 ? T.from : T.to }); }
    if (C.light === 510) { C.lamp = 'green'; const kind = d.cases ? 'case' : rnd(C) < .5 ? 'taxi' : 'minibus', far = d.cases ? 60 : 260; C.cars.push({ x: C.dir > 0 ? T.from - far : T.to + far, z: C.lane, v: RIG[kind].v * C.dir, kind, seen: {} }); say(S, d.cases ? 'roll' : 'car', { z: C.lane }); }
    if (C.light === 660) { C.lamp = 'red'; C.light = 0; }
  } else if (C.light) { C.light = 0; C.lamp = 'red'; }
  for (const c of C.cars) {
    const r = RIG[c.kind]; c.x += c.v;
    for (const o of S.f) if (!c.seen[o.id] && o.hp > 0 && o.st !== 'ko' && Math.abs(o.x - c.x) < r.w && Math.abs(o.z - c.z) < r.z && o.y < r.y) { if (S.hit(o, { dmg: r.dmg[o.team ? 1 : 0], stun: 70, kx: d.cases ? 6 : 9, ky: d.cases ? 5.5 : 7.5, guard: 60, zr: 20 }, c.x - c.v * 12)) c.seen[o.id] = 1; }
  }
  if (C.cars.length) C.cars = C.cars.filter(c => c.x > T.from - 300 && c.x < T.to + 300);
  if (d.show) lights(S, C); if (d.cases) slope(S, C, d); if (d.wind) weather(S, C);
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
function join(S, m) { // someone picks up a phone in the middle of a stage
  const f = S.add({ cls: m.cls, human: m.human, team: 0, x: S.lo + 80, z: S.D / 2, face: 1 }); f.seat = m.seat; if (S.earn) f.mp = 0; f.inv = 120; say(S, 'revive', { x: f.x, z: f.z, id: f.id }); return f;
}
root.COOP = { CHAPTER, VIEW, HELP, start, step, join, heroes, standing, gang };
})(typeof globalThis !== 'undefined' ? globalThis : this);
