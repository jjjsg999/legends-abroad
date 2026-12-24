// coop.js: the co-op chapter. Which Magpies come when, moving along the stage, helping each other up, traffic, winning and losing.
// Like rules.js it knows nothing about screens, phones or drawing, so any page can run it.
(function (root) {
'use strict';
const R = root.RULES, VIEW = 1000, HELP = 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- chapter 1 ----------
   w, d = length and depth of the walking area. A wave starts when the leading player passes `at`, and holds everyone between lo and hi
   until its squads are beaten. Numbers are for one player; more players bring more Magpies. */
const CHAPTER = [
  { key: 'central', name: 'Central crossing', when: 'Hong Kong, dusk', w: 2240, d: 130, van: true, traffic: { from: 1240, to: 2240, lanes: [26, 66, 106] },
    intro: ['The Legends Cup was stolen on opening night.', 'The thieves are the Magpies, and they love anything shiny.'], tip: 'Watch the traffic lights.', outro: 'The gang escapes in a minibus, through the harbour tunnel.',
    waves: [
      { at: 330, lo: 0, hi: 1000, squads: [{ runner: 2 }, { runner: 3 }, { runner: 3 }] },
      { at: 860, lo: 460, hi: 1460, squads: [{ runner: 2, slinger: 1 }, { runner: 3 }, { runner: 2, slinger: 1 }] },
      { at: 1600, lo: 1240, hi: 2240, traffic: true, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { runner: 3 }, { bruiser: 1, runner: 1 }] }] },
  { key: 'pier', name: 'Star Ferry pier', when: 'Tsim Sha Tsui, evening', w: 2240, d: 130, edge: true,
    intro: ['Across the harbour, the Magpies run for the ferry.'], tip: 'Knock them off the edge of the pier.', outro: 'The gangway lifts. Everyone jumps aboard.',
    waves: [
      { at: 330, lo: 0, hi: 1000, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { runner: 3 }] },
      { at: 860, lo: 460, hi: 1460, squads: [{ runner: 2, slinger: 1 }, { runner: 3 }, { bruiser: 1 }] },
      { at: 1600, lo: 1240, hi: 2240, squads: [{ runner: 3 }, { runner: 2, slinger: 1 }, { bruiser: 2 }] }] },
  { key: 'ferry', name: 'On board the Star Ferry', when: 'Victoria Harbour, night', w: 1000, d: 70, boss: 'strongbox',
    intro: ['The gang\'s strongman blocks the aisle.', 'He carries everything they ever stole.'], tip: 'Roll or jump clear of his charge.', outro: 'The safe is full of coins, but the cup is gone. Inside is a single feather, and a map to the mountains.',
    waves: [{ at: 0, lo: 0, hi: 1000, squads: [{ strongbox: 1 }] }] }
];
const MORE = { runner: [1, 1.7, 2.5, 3.3], slinger: [1, 1.6, 2, 3], bruiser: [1, 1.5, 2, 2.5], strongbox: [1, 1, 1, 1] }, BOSS_HP = [1700, 3300, 4900, 6400], CROWD = [3, 5, 8, 10]; // CROWD: most Magpies on screen at once
/* Hard: the Magpies think as on Easy but hit five times as hard, and energy comes only from beating them. (Smarter ones as well made it unbeatable.) ENERGY = what one is worth to every player.
   It is divided like MORE, so a bigger team is not flooded with it. CALLS = at which shares of the boss's health a few more climb in.
   Each is also a checkpoint: after a loss he comes back with that share, not all of it. */
const HARD = 5, ENERGY = { runner: 45, slinger: 60, bruiser: 130 }, CALLS = [.8, .6, .4, .2];

function start(o) { // o: { stage, men: [{ cls, human, seat, mp }], level, seed }. mp = energy saved from the stage before, for Hard
  const d = CHAPTER[o.stage], level = o.level === 'practice' ? 'easy' : o.level, hard = level === 'hard';
  const S = R.create({ fighters: o.men.map(m => ({ cls: m.cls, human: m.human, team: 0 })), level: hard ? 'easy' : level, seed: o.seed, w: d.w, d: d.d, coop: true, bite: hard ? HARD * R.LEVELS.easy.dmg : 0, earn: hard });
  S.f.forEach((f, i) => { f.seat = o.men[i].seat; if (hard) f.mp = o.men[i].mp || 0; place(S, f, i, d.w === 1000 ? 120 : 110, d.d); });
  S.edge = !!d.edge; S.hi = Math.min(d.w, VIEW); S.soft = o.men.length === 1 ? .72 : 1; // alone, nobody can help you up
  S.co = { d, stage: o.stage, wave: -1, phase: 'walk', t: 0, queue: [], squads: [], next: 0, side: 0, cars: [], light: 0, lamp: 'red', lane: 0, helps: {}, boss: null, tries: 0, calls: 0, bank: {}, floor: 0, seed: (o.seed || 1) >>> 0 };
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
  if (S.earn) for (const f of S.f) if (f.team === 1 && !f.paid && ENERGY[f.cls] && (f.st === 'ko' || f.st === 'splash')) {
    f.paid = true; const m = ENERGY[f.cls] / MORE[f.cls][n - 1], to = up.filter(o => o.hp > 0); for (const o of to) o.mp = Math.min(500, o.mp + m); say(S, 'energy', { x: f.x, z: f.z, to: to.map(o => o.id) });
  }

  /* everyone down: start this wave again */
  if (C.phase !== 'wipe' && C.phase !== 'clear' && all.length && all.every(f => f.st === 'ko' || f.hp <= 0)) { C.phase = 'wipe'; C.t = 0; C.tries++; say(S, 'wipe', {}); }
  if (C.phase === 'wipe') {
    if (C.t < 170) return;
    S.f = all; S.shots.length = S.fields.length = 0; C.cars.length = 0; C.squads = []; C.queue = []; C.boss = C.van = null; if (!S.earn) C.calls = 0; if (C.wave >= 0) C.wave--;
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
    if (!C.queue.length && C.squads.length && foes.length <= (n > 2 ? 2 : n > 1 ? 1 : 0)) { C.queue = C.squads.shift(); if (d.van && C.queue.includes('bruiser')) { C.van = { x: S.hi + 300, stop: S.hi - 170, z: -6 }; say(S, 'horn', { z: 0, x: S.hi }); } }
    if (C.queue.length && --C.next <= 0 && foes.length < CROWD[n - 1] && !(C.van && C.van.x !== C.van.stop)) {
      const cls = C.queue.shift(), boss = R.CLASSES[cls].boss, right = boss || S.lo < 10 || C.side++ % 3 !== 2, f = S.add({ cls, team: 1, x: right ? S.hi + 60 : S.lo - 60, z: d.d * (.15 + rnd(C) * .7), face: right ? -1 : 1, enter: !boss, hp: boss ? BOSS_HP[n - 1] : 0 });
      if (C.van && cls === 'bruiser') { f.x = C.van.x - 70; f.z = 12; f.enter = false; } // out of the minibus
      if (boss && S.earn && C.calls) f.hp = f.max * CALLS[C.calls - 1];
      if (boss) { f.x = S.hi - 150; f.z = d.d / 2; f.ai.rest = 90; C.boss = f; } C.next = boss ? 60 : 34 - n * 3;
    }
    const calls = S.earn ? CALLS : [.5]; if (C.boss && C.boss.hp > 0 && C.boss.hp < C.boss.max * calls[C.calls]) { C.calls++; for (const f of all) C.bank[f.id] = f.mp; C.queue = C.queue.concat(expand({ runner: S.earn ? 2 : 1 }, n)); C.next = 10; } // a little help climbs in
    if (!foes.length && !C.queue.length && !C.squads.length && C.t > 60) {
      C.t = 0; for (const f of up) { f.cap = Math.min(f.max, f.cap + 90); f.hp = Math.min(f.cap, f.hp + 90); } // catch your breath
      if (C.wave === d.waves.length - 1) { C.phase = 'clear'; for (const f of all) if (f.st === 'ko') S.revive(f, .3); S.shots.length = 0; say(S, 'clear', {}); } else { C.phase = 'walk'; say(S, 'go', {}); }
    }
  }
  if (C.van) { if (C.phase === 'clear') C.van.x += 7; else if (C.van.x > C.van.stop) C.van.x = Math.max(C.van.stop, C.van.x - 7); } // arrives with a Bruiser, leaves with the gang
  if (C.phase === 'clear') { for (const f of up) if (f.st === 'free' && C.t > 50) { f.st = 'win'; f.t = 0; } }

  /* traffic: red, then a warning, then something drives through one lane */
  const T = d.traffic, on = T && C.phase === 'fight' && d.waves[C.wave].traffic;
  if (on) {
    C.light++;
    if (C.light === 420) { const z = up.length ? up[Math.floor(rnd(C) * up.length)].z : 66; C.lane = T.lanes.reduce((a, q) => Math.abs(q - z) < Math.abs(a - z) ? q : a); C.dir = rnd(C) < .5 ? 1 : -1; C.lamp = 'amber'; say(S, 'horn', { z: C.lane, x: C.dir > 0 ? T.from : T.to }); }
    if (C.light === 510) { C.lamp = 'green'; C.cars.push({ x: C.dir > 0 ? T.from - 260 : T.to + 260, z: C.lane, v: 9.5 * C.dir, kind: rnd(C) < .5 ? 'taxi' : 'minibus', seen: {} }); say(S, 'car', { z: C.lane }); }
    if (C.light === 660) { C.lamp = 'red'; C.light = 0; }
  } else if (C.light) { C.light = 0; C.lamp = 'red'; }
  for (const c of C.cars) {
    c.x += c.v;
    for (const o of S.f) if (!c.seen[o.id] && o.hp > 0 && o.st !== 'ko' && Math.abs(o.x - c.x) < 104 && Math.abs(o.z - c.z) < 21 && o.y < 46) { if (S.hit(o, { dmg: o.team ? 75 : 34, stun: 70, kx: 9, ky: 7.5, guard: 60, zr: 20 }, c.x - c.v * 12)) c.seen[o.id] = 1; }
  }
  if (C.cars.length) C.cars = C.cars.filter(c => c.x > T.from - 300 && c.x < T.to + 300);
}
function join(S, m) { // someone picks up a phone in the middle of a stage
  const f = S.add({ cls: m.cls, human: m.human, team: 0, x: S.lo + 80, z: S.D / 2, face: 1 }); f.seat = m.seat; if (S.earn) f.mp = 0; f.inv = 120; say(S, 'revive', { x: f.x, z: f.z, id: f.id }); return f;
}
root.COOP = { CHAPTER, VIEW, HELP, start, step, join, heroes, standing, gang };
})(typeof globalThis !== 'undefined' ? globalThis : this);
