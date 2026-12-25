// rules.js: the fight itself. No drawing and no touch here, so the same file
// can run on a phone, on a PC with phones as controllers, or on a server.
// 60 steps a second. x = along the roof, z = depth lane, y = height above the floor.
// Every fighter has a team. In a free-for-all each is a team of one.
(function (root) {
'use strict';
const LONG = 1500, DEEP = 94, G = 0.45;
const SOLID = { free: 1, move: 1, block: 1, hurt: 1, dizzy: 1, frozen: 1, grab: 1 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const sgn = v => v < 0 ? -1 : 1;

/* ---------- the four fighters ----------
   A move: len = steps it lasts, next = step from which it can chain,
   hits = when and where it hurts, go = forward speed, on = things that happen at a step. */
const box = (a, b, x0, x1, dmg, stun, kx, ky, o) =>
  Object.assign({ a, b, x0, x1, y0: 0, y1: 105, zr: 17, dmg, stun, kx, ky, guard: stun > 45 ? 34 : 9 }, o);

const CLASSES = {
  boxer: {
    name: 'Frank', style: 'Heavyweight boxer', line: 'Slow, huge and hard to stop', hp: 540, walk: 1.7, run: 3.5, jump: 6.9, size: 1.16, armour: 16, reach: 50, like: 34,
    moves: {
      a1: { len: 25, next: 17, hits: [box(10, 13, 0, 60, 19, 26, 1.6, 0)] },
      a2: { len: 28, next: 19, hits: [box(11, 14, 0, 60, 21, 26, 1.6, 0)] },
      a3: { len: 42, next: 99, go: [[6, 14, 1.8]], hits: [box(15, 19, -4, 64, 44, 70, 6, 5.5, { guard: 45 })] },
      run: { len: 42, next: 99, go: [[0, 20, 4]], hits: [box(8, 20, 0, 58, 38, 70, 6.5, 4.8, { guard: 45 })] },
      air: { hits: [box(8, 60, -14, 52, 46, 70, 3, 3)] }
    },
    specials: {
      tap: { name: 'Shoulder charge', cost: 125, len: 68, next: 99, go: [[13, 36, 5.6]], armour: [8, 34], hits: [box(13, 36, 0, 52, 38, 70, 7, 4.6, { guard: 45 })] },
      up: { name: 'Big uppercut', cost: 130, len: 56, next: 99, go: [[6, 14, 3.4]], armour: [2, 13], hits: [box(14, 20, -6, 62, 88, 70, 2.6, 11.4, { zr: 20, guard: 45 })] },
      down: { name: 'Ground pound', cost: 110, len: 48, next: 99, armour: [2, 18], on: { 18: s => s.quake(120, 44, 46) } },
      hold: { name: 'Clinch and hurl', cost: 155, len: 40, next: 99, seize: { a: 10, b: 16, x1: 66, then: 'clinch' } }
    }
  },
  striker: {
    name: 'Sing', style: 'Kung fu striker', line: 'Fast hands, faster feet', hp: 550, walk: 2.5, run: 4.9, jump: 7.9, size: 1, armour: 0, reach: 46, like: 40,
    moves: {
      a1: { len: 17, next: 9, hits: [box(5, 7, 4, 56, 18, 20, 1.2, 0)] },
      a2: { len: 17, next: 9, hits: [box(5, 7, 4, 56, 18, 20, 1.2, 0)] },
      a3: { len: 21, next: 12, hits: [box(6, 9, 4, 60, 20, 22, 1.4, 0)] },
      a4: { len: 36, next: 99, go: [[4, 12, 2.2]], hits: [box(9, 13, 4, 64, 46, 70, 5, 5.2)] },
      run: { len: 36, next: 99, go: [[0, 15, 4.4]], hits: [box(6, 15, 4, 60, 44, 70, 5.5, 4.6)] },
      air: { hits: [box(5, 60, 0, 52, 36, 46, 3, 3)] }
    },
    specials: {
      tap: { name: 'Flying side kick', cost: 85, len: 44, next: 99, go: [[5, 24, 7.4]], on: { 5: s => { s.f.vy = 4.3; s.f.y = 1; } }, hits: [box(7, 24, 0, 58, 52, 70, 7, 4.6, { guard: 26, crack: 1 })] },
      up: { name: 'Rising knee', cost: 115, len: 68, next: 99, inv: [1, 11], on: { 5: s => { s.f.vy = 8.4; s.f.y = 1; s.f.vx = s.f.face * 1.6; } },
        hits: [box(4, 16, -4, 52, 82, 70, 2.4, 10.5, { zr: 19 })] },
      down: { name: 'Rapid punches', cost: 95, len: 70, next: 99, go: [[4, 52, 1.1]],
        hits: [box(6, 46, 4, 62, 14, 7, 0.8, 0, { every: 6, guard: 6 }), box(52, 56, 4, 66, 42, 70, 6, 5)] },
      hold: { name: 'One-inch punch', cost: 125, len: 50, next: 99, on: { 16: s => s.burst() }, hits: [box(16, 19, 0, 56, 92, 70, 12.5, 5, { zr: 20, guard: 60, crack: 1 })] }
    }
  },
  archer: { // coop = his damage in co-op, times this. The same in the free-for-all would win him two fights in three
    name: 'Kai', style: 'Olympic archer', line: 'Keeps everyone at a distance', coop: 2, hp: 455, walk: 2.4, run: 4.6, jump: 7.9, size: 0.98, armour: 0, reach: 44, like: 215,
    moves: {
      shoot: { len: 33, next: 25, on: { 14: s => s.shot('arrow', 26, 66, 9.5, 34, box(0, 0, 0, 0, 17, 18, 1.6, 0)) } },
      a1: { len: 20, next: 12, hits: [box(6, 8, 0, 52, 13, 25, 1.6, 0)] },
      a2: { len: 20, next: 12, hits: [box(6, 8, 0, 52, 13, 25, 1.6, 0)] },
      a3: { len: 36, next: 99, hits: [box(9, 13, 0, 58, 30, 70, 7, 4)] },
      run: { len: 36, next: 99, go: [[0, 15, 4.4]], hits: [box(6, 15, 0, 56, 36, 70, 5.5, 4.4)] },
      air: { on: { 9: s => s.shot('arrow', 22, 56, 8.6, 34, box(0, 0, 0, 0, 24, 28, 2, 0), { vy: -2.1 }) }, len: 26 }
    },
    specials: {
      tap: { name: 'Three-way shot', cost: 70, len: 36, next: 99, on: { 14: s => { for (const vz of [-0.75, 0, 0.75]) s.shot('arrow', 26, 66, 9.5, 36, box(0, 0, 0, 0, 22, 28, 2.4, 0), { vz }); } } },
      up: { name: 'Arrow rain', cost: 140, len: 44, next: 99, on: { 20: s => s.rain() } },
      down: { name: 'Backflip kick', cost: 55, len: 40, next: 99, inv: [1, 16], on: { 3: s => { s.f.vy = 6.2; s.f.y = 1; s.f.vx = -s.f.face * 5.4; } }, hits: [box(2, 9, -14, 62, 36, 70, 7, 4.2)] },
      hold: { name: 'Power shot', cost: 130, len: 48, next: 99, on: { 22: s => s.shot('power', 28, 66, 13, 34, box(0, 0, 0, 0, 54, 70, 9.5, 4.4, { guard: 45 }), { pierce: 1 }) } }
    }
  },
  wizard: {
    name: 'Doctor', style: 'Wizard', line: 'Freezes people, blocks the way', hp: 510, walk: 2.3, run: 4.5, jump: 7.8, size: 0.98, armour: 0, reach: 44, like: 185,
    moves: {
      a1: { len: 19, next: 11, hits: [box(5, 8, 0, 56, 17, 25, 1.2, 0)] },
      a2: { len: 19, next: 11, hits: [box(5, 8, 0, 56, 17, 25, 1.2, 0)] },
      a3: { len: 34, next: 99, hits: [box(9, 13, 0, 64, 44, 70, 6, 4.4)] },
      run: { len: 36, next: 99, go: [[0, 15, 4]], hits: [box(6, 15, 0, 54, 34, 70, 5, 4.4)] },
      air: { hits: [box(5, 60, -6, 50, 28, 46, 3, 3)] }
    },
    specials: {
      tap: { name: 'Freezing bolt', cost: 75, len: 31, next: 99, on: { 14: s => s.shot('frost', 32, 58, 4.8, 76, box(0, 0, 0, 0, 28, 20, 1, 0, { ice: 1, zr: 20 })) } },
      up: { name: 'Ice spikes', cost: 110, len: 40, next: 99, on: { 12: s => s.spikes() } },
      down: { name: 'Ice wall', cost: 80, len: 30, next: 99, on: { 12: s => s.wall() } },
      hold: { name: 'Blizzard', cost: 180, len: 46, next: 99, on: { 20: s => s.blizzard() } }
    }
  }
};
// The Magpies, the gang in the co-op stages. acts = which hero's habits the computer borrows.
const shove = { a1: { len: 24, next: 14, hits: [box(9, 11, 4, 52, 10, 17, 1, 0)] }, a2: { len: 24, next: 14, hits: [box(9, 11, 4, 52, 10, 17, 1, 0)] }, a3: { len: 38, next: 99, hits: [box(14, 17, 4, 56, 17, 46, 4, 4)] },
  run: { len: 40, next: 99, go: [[4, 17, 4]], hits: [box(9, 17, 0, 54, 17, 46, 4.5, 4)] }, air: { hits: [box(6, 60, 0, 48, 14, 26, 2, 2)] } };
const GANG = {
  runner: { name: 'Runner', style: 'Magpie', hp: 110, walk: 2.1, run: 4.3, jump: 7.4, size: .95, armour: 0, reach: 46, like: 40, acts: 'gang', moves: shove, specials: {} },
  slinger: { name: 'Slinger', style: 'Magpie', hp: 95, walk: 2, run: 4.2, jump: 7.4, size: .95, armour: 0, reach: 44, like: 230, acts: 'gang', specials: {},
    moves: Object.assign({}, shove, { shoot: { len: 58, next: 99, on: { 24: s => s.shot('cracker', 20, 80, 4.4, 110, box(0, 0, 0, 0, 15, 30, 2, 0), { vy: 3.1, g: .15, bang: 1 }) } } }) },
  bruiser: { name: 'Bruiser', style: 'Magpie', hp: 390, walk: 1.5, run: 3, jump: 6, size: 1.34, armour: 26, reach: 58, like: 36, acts: 'boxer',
    moves: { a1: { len: 40, next: 28, hits: [box(19, 22, 0, 58, 17, 26, 1.6, 0)] }, a2: { len: 42, next: 30, hits: [box(20, 23, 0, 58, 18, 26, 1.6, 0)] }, a3: { len: 58, next: 99, go: [[14, 24, 1.6]], hits: [box(26, 30, -4, 62, 32, 70, 6, 5, { guard: 30 })] },
      run: { len: 46, next: 99, go: [[0, 22, 3.6]], hits: [box(10, 22, 0, 56, 28, 70, 6, 4.6, { guard: 30 })] }, air: { hits: [box(8, 60, -14, 52, 30, 70, 3, 3)] } },
    specials: { tap: { name: 'Charge', cost: 125, len: 90, next: 99, go: [[28, 52, 5]], armour: [14, 50], hits: [box(28, 52, 0, 54, 30, 70, 7, 4.6, { guard: 30 })] } } },
  // The first boss. Big, slow and easy to read: every attack winds up for about a second.
  strongbox: { name: 'The Strongbox', style: 'Boss', hp: 1500, walk: 1.2, run: 1.2, jump: 0, size: 1.86, armour: 0, reach: 90, like: 60, boss: true, specials: {},
    moves: { swing: { len: 104, next: 999, hits: [box(58, 66, -14, 62, 36, 70, 8, 4.8, { zr: 26, guard: 30 })] }, stomp: { len: 118, next: 999, on: { 62: s => s.quake(175, 80, 30) } },
      charge: { len: 420, next: 999, go: [[62, 420, 5.8]], hits: [box(62, 420, -6, 44, 34, 70, 8, 5.4, { zr: 24, dy: 44, guard: 30 })] } } }
};
// Chapter 2: a big Magpie with a stolen spotlight. His glare stuns anyone in front of him, other Magpies too.
GANG.lamp = Object.assign({}, GANG.bruiser, { name: 'Spotlight', hp: 600, size: 1.42, armour: 30, specials: { tap: { name: 'Glare', cost: 100, len: 100, next: 99, armour: [0, 60], on: { 54: s => s.glare() } } } });
// The second boss. He flies: out of reach up high, open to any hit while he swoops, and after he lands.
GANG.kite = { name: 'The Kite', style: 'Boss', hp: 1000, walk: 0, run: 0, jump: 0, size: 1.3, armour: 0, reach: 60, like: 60, boss: true, flies: true, specials: {}, moves: { flap: { len: 86, next: 999, on: { 50: s => s.gust() } } } };
// Chapter 3: a cook behind a giant wok. Nothing gets through from the front unless he is swinging, or a trolley has knocked it away.
GANG.chef = Object.assign({}, GANG.bruiser, { name: 'Head Chef', hp: 600, size: 1.46, armour: 30, wok: true });
// The third boss. Quick and cheeky: throws firecrackers, then hides in one of three trunks and shuffles them.
GANG.smuggler = { name: 'The Smuggler', style: 'Boss', hp: 900, walk: 2.3, run: 4.4, jump: 8, size: 1.06, armour: 0, reach: 44, like: 190, boss: true, tricks: true, specials: {}, moves: { shoot: { len: 40, next: 999, on: { 18: s => { for (const v of s.earn ? [3.2, 5.8] : [4.4]) s.shot('cracker', 20, 92, v, 200, box(0, 0, 0, 0, 14, 60, 4, 3.4), { vy: 4.4, g: .2, bang: 1 }); } } }, kick: { len: 34, next: 999, hits: [box(8, 13, 0, 60, 18, 70, 7, 4)] } } };
GANG.strongbox.safe = true;
Object.assign(CLASSES, GANG);
const ORDER = ['boxer', 'striker', 'archer', 'wizard'];
const LEVELS = {
  practice: { think: 30, block: 0, spec: 0, hit: 0 },
  easy: { think: 34, block: 0.1, spec: 0.2, hit: 0.45, dmg: 0.7 },
  normal: { think: 21, block: 0.27, spec: 0.48, hit: 0.7, dmg: 0.85 },
  hard: { think: 10, block: 0.6, spec: 0.85, hit: 1, dmg: 1 }
};

function create(opt) {
  // opt: { fighters: [{cls, human, team, name}], level, seed, w, d, coop }. w and d are the arena's length and depth.
  // coop: the fight never ends by itself. coop.js decides that, and uses S.add, S.revive, S.hit, S.lo, S.hi and S.edge.
  const W = opt.w || LONG, D = opt.d || DEEP;
  let seed = (opt.seed || 1) >>> 0;
  const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const lvl = LEVELS[opt.level] || LEVELS.normal, practice = opt.level === 'practice', bite = opt.bite || lvl.dmg; // bite = how hard computer fighters hit people
  const n = opt.fighters.length;
  const S = { t: 0, W, D, ev: [], f: [], shots: [], fields: [], over: false, winner: null, practice, level: opt.level, earn: !!opt.earn, place: [], lo: 0, hi: W, edge: false, props: [], grav: 1, gap: null };
  const say = (k, o) => S.ev.push(Object.assign({ k }, o));

  let made = 0;
  const make = (o, x, z) => {
    const c = CLASSES[o.cls], hp = o.hp || c.hp;
    return {
      id: made++, team: o.team === undefined ? made - 1 : o.team, cls: o.cls, c, human: !!o.human, auto: false, name: o.name || c.name, x, z, y: 0, vx: 0, vy: 0, vz: 0,
      face: x < W / 2 ? 1 : -1, hp, cap: hp, max: hp, mp: practice ? 500 : 230, st: 'free', t: 0, mv: null, mk: '', hit: {}, landed: false,
      fall: 0, guard: 0, poise: c.armour, poiseT: 0, inv: 0, hs: 0, cd: 0, chain: 0, chainT: 0, chill: 0, running: false, ph: 0,
      vic: null, by: null, knees: 0, thrown: null, juggle: 0, flash: 0, last: null, dealt: 0, kos: 0, used: {}, wok: !!c.wok, wokT: 0,
      in: { mx: 0, mz: 0, run: false, def: false, atk: 0, jump: 0, sp: null, spT: 0 },
      ai: { t: Math.floor(rnd() * 20) + 40, mx: 0, mz: 0, run: false, def: 0, tgt: null, stuck: 0, side: rnd() < .5 ? 1 : -1 }
    };
  };
  opt.fighters.forEach((o, i) => { const x = n === 1 ? W / 2 : W / 2 + (i - (n - 1) / 2) * Math.min(n === 2 ? 260 : 190, (W - 160) / (n - 1)); S.f.push(make(o, x, D * (i % 2 ? 0.7 : 0.35))); });
  S.add = o => { const f = make(o, o.x, o.z); if (o.face) f.face = o.face; f.enter = !!o.enter; f.ai.t = 6 + Math.floor(rnd() * 20); S.f.push(f); return f; };
  S.revive = (f, share) => { f.hp = f.cap = Math.max(1, f.max * share); if (!S.earn) f.mp = Math.max(f.mp, 150); set(f, 'rise'); f.vx = f.vy = f.vz = f.y = 0; f.fall = f.guard = 0; f.inv = 110; f.thrown = null; say('revive', { x: f.x, z: f.z, id: f.id }); };
  const gain = (f, n) => { if (!S.earn || f.team !== 0) f.mp = Math.min(500, f.mp + n); }; // S.earn (co-op on Hard): heroes get energy only from beaten Magpies, see coop.js
  const WORLD = { team: -1, human: false, x: 0, hs: 0, mp: 0, dealt: 0, kos: 0 }; // who gets the credit for traffic
  S.daze = (o, t, stare) => { drop(o); set(o, 'dizzy'); o.daze = t; o.vx = 0; o.stare = !!stare; }; // stare: a Magpie who cannot look away from a bright light
  S.tip = o => { drop(o); set(o, 'off'); o.hp = 0; o.thrown = null; if (o.last && o.last.kos !== undefined) o.last.kos++; say('off', { x: o.x, z: o.z, id: o.id }); }; // out of the open end of the tram
  S.hit = (o, h, fromX) => strike(WORLD, o, box(0, 0, 0, 0, h.dmg, h.stun, h.kx, h.ky, h), fromX, { shot: 1 });

  const alive = f => f.st !== 'ko' && f.st !== 'splash' && f.hp > 0;
  const foes = f => S.f.filter(o => o.team !== f.team && alive(o));
  const set = (f, st) => { f.st = st; f.t = 0; f.mv = null; f.mk = ''; };
  const free = f => { set(f, 'free'); f.running = false; };

  /* ---------- helpers that moves use ---------- */
  const api = f => ({
    f, earn: S.earn,
    shot(kind, dx, y, v, life, h, o) {
      S.shots.push(Object.assign({ kind, o: f, x: f.x + f.face * dx, y: f.y + y * f.c.size, z: f.z, vx: f.face * v, vy: 0, vz: 0, t: 0, life, h, seen: {} }, o));
      say('shoot', { kind, x: f.x, z: f.z });
    },
    quake(rx, rz, dmg) {
      say('quake', { x: f.x, z: f.z, r: rx });
      for (const o of foes(f)) if (Math.abs(o.x - f.x) < rx && Math.abs(o.z - f.z) < rz && o.y < 12) strike(f, o, box(0, 0, 0, 0, dmg, 70, 4, 7, { guard: 45 }), f.x);
    },
    glare() {
      say('glare', { x: f.x, z: f.z, dir: f.face });
      for (const o of S.f) { const dx = (o.x - f.x) * f.face; if (o === f || !alive(o) || o.c.boss || o.enter || dx < 6 || dx > 270 || Math.abs(o.z - f.z) > 18 + dx * .12 || o.inv > 0 || ['fall', 'down', 'rise', 'held'].includes(o.st)) continue; if (o.team === f.team) S.daze(o, 110, true); else if (o.st === 'block' && o.face === -f.face) { o.guard += 14; say('block', { x: o.x + o.face * 20, y: 62, z: o.z }); } else { hurt(f, o, 7 * bite); if (o.hp > 0) { S.daze(o, 62); say('dizzy', { x: o.x, z: o.z }); } else knock(o, f.face * 4, 5); } }
    },
    gust() { say('gust', { x: f.x, z: f.z }); for (const o of foes(f)) if (Math.abs(o.x - f.x) < 270 && o.y < 60) strike(f, o, box(0, 0, 0, 0, 13, 70, 9.5, 4.6, { guard: 20 }), f.x, { shot: 1 }); },
    burst() { say('burst', { x: f.x + f.face * 44, y: 56 * f.c.size, z: f.z, dir: f.face }); },
    rain() {
      let best = null, bd = 400;
      for (const o of foes(f)) { const d = (o.x - f.x) * f.face; if (d > 20 && d < bd) { bd = d; best = o; } }
      const x = clamp(best ? best.x : f.x + f.face * 210, 40, W - 40), z = best ? best.z : f.z;
      const drops = []; for (let i = 0; i < 13; i++) drops.push({ x: x + (rnd() - .5) * 150, z: clamp(z + (rnd() - .5) * 56, 0, D), t: 16 + i * 4 });
      S.fields.push({ kind: 'rain', o: f, x, z, t: 0, life: 82, drops });
    },
    spikes() {
      const list = []; for (let i = 0; i < 5; i++) list.push({ x: f.x + f.face * (46 + i * 36), t: i * 5, seen: {} });
      S.fields.push({ kind: 'spikes', o: f, z: f.z, x: f.x, t: 0, life: 60, list }); say('ice', { x: f.x, z: f.z });
    },
    wall() {
      S.fields = S.fields.filter(w => !(w.kind === 'wall' && w.o === f));
      const x = clamp(f.x + f.face * 58, 20, W - 20);
      S.fields.push({ kind: 'wall', o: f, x, z: f.z, t: 0, life: 330, hp: 3 }); say('ice', { x, z: f.z });
      for (const o of foes(f)) if (Math.abs(o.x - x) < 26 && Math.abs(o.z - f.z) < 34) strike(f, o, box(0, 0, 0, 0, 24, 70, 4, 5), f.x);
    },
    blizzard() {
      let best = null, bd = 300; for (const o of foes(f)) { const d = (o.x - f.x) * f.face; if (d > 0 && d < bd) { bd = d; best = o; } }
      S.fields.push({ kind: 'blizzard', o: f, x: clamp(best ? f.x + f.face * clamp(bd, 70, 240) : f.x + f.face * 130, 60, W - 60), z: best ? best.z : f.z, t: 0, life: 130, r: 96 }); say('wind', { x: f.x, z: f.z });
    }
  });

  /* ---------- one hit ---------- */
  function strike(a, o, h, fromX, o2) {
    if (o.c.boss) return hitBoss(a, o, h, fromX, o2);
    if (o.inv > 0 || o.st === 'down' || o.st === 'rise' || !alive(o)) return false;
    if (o.st === 'fall' && (o.juggle >= 3 || o.y < 8)) return false;
    if (o.st === 'held' && o.by !== a) { const by = o.by; if (by) { by.vic = null; free(by); } o.by = null; }
    let dmg = h.dmg * (a.human || S.level === 'practice' ? 1 : (o.human ? bite * (S.soft || 1) : 1));
    const front = (fromX >= o.x ? 1 : -1) === o.face, away = fromX <= o.x ? 1 : -1, shot = !!(o2 && o2.shot);
    const heavy = h.stun >= 46;
    if (o.wok) { // the Head Chef's wok: only a trolley knocks it away
      if (h.cart) { o.wok = false; o.wokT = 520; say('wok', { x: o.x, y: 90, z: o.z, dir: away }); }
      else if (front && (o.st === 'free' || o.st === 'block' || o.st === 'hurt')) { hurt(a, o, dmg * .1); o.vx = away * .8; if (!shot) a.hs = 4; say('clang', { x: o.x - away * 30, y: 74, z: o.z + 1 }); if (o.hp <= 0) knock(o, away * 4, 4); return true; }
    }
    if (o.st === 'block' && front) {
      hurt(a, o, dmg * 0.1); o.guard += h.guard; o.vx = away * (heavy ? 3 : 1.4);
      if (o.guard > 42) { set(o, 'dizzy'); o.fall = 45; o.guard = 0; say('break', { x: o.x, y: 60, z: o.z }); }
      else say('block', { x: o.x + o.face * 20, y: 62, z: o.z });
      if (!shot) a.hs = 4; o.hs = 4;
      if (o.hp <= 0) knock(o, away * 4, 4);
      return true;
    }
    const mvArm = o.st === 'move' && o.mv && o.mv.armour && o.t >= o.mv.armour[0] && o.t <= o.mv.armour[1];
    const passive = o.c.armour && o.poise > 0 && !heavy && (o.st === 'free' || o.st === 'move' || o.st === 'grab' || o.st === 'block');
    if (!h.ice && !h.crack && (mvArm || passive)) {
      hurt(a, o, dmg * (mvArm ? 0.75 : 1)); o.poise -= h.stun; o.poiseT = 150; o.flash = 6;
      say('armour', { x: o.x - away * 12, y: 62, z: o.z }); if (!shot) a.hs = 4;
      if (o.hp <= 0) { drop(o); knock(o, away * 4, 5); }
      return true;
    }
    const wasFrozen = o.st === 'frozen';
    drop(o);
    hurt(a, o, dmg * (wasFrozen ? 1.25 : 1));
    gain(a, dmg * 0.4); gain(o, dmg * 0.25);
    const stop = o.hp <= 0 ? 14 : heavy ? 8 : 4;
    if (!shot) a.hs = stop; o.hs = stop; o.flash = 5;
    say(wasFrozen ? 'shatter' : 'hit', { x: o.x - away * 6, y: o.y + (h.sy || 62), z: o.z, big: heavy, ko: o.hp <= 0, dir: away, ice: h.ice });
    if (o.hp <= 0) { knock(o, away * Math.max(5, h.kx), Math.max(5.5, h.ky)); return true; }
    if (h.ice && !wasFrozen && o.chill <= 0 && o.y < 4) { set(o, 'frozen'); o.vx = 0; o.chill = 230; say('freeze', { x: o.x, z: o.z }); return true; }
    o.fall += h.stun;
    if (wasFrozen || o.y > 2 || o.fall > 60) knock(o, away * h.kx, Math.max(3.4, h.ky));
    else { set(o, o.fall > 40 ? 'dizzy' : 'hurt'); o.vx = away * h.kx; if (o.st === 'dizzy') say('dizzy', { x: o.x, z: o.z }); }
    return true;
  }
  function hitBoss(a, o, h, fromX, o2) { // never staggered; only a missed charge leaves him open. The safe on his back shrugs hits off
    if (!alive(o) || o.inv > 0) return false;
    if (o.c.flies && o.st === 'fly') { // only within reach while he swoops, and then any hit brings him down
      if (o.fly.mode !== 'swoop' || o.y > 110) return false;
      hurt(a, o, h.dmg * 1.5); set(o, 'dizzy'); o.daze = 230; o.vx *= .3; o.vy = 2; o.flash = 4; if (!(o2 && o2.shot)) a.hs = 6; say('caught', { x: o.x, y: o.y + 60, z: o.z, id: o.id });
      if (o.hp <= 0) { set(o, 'ko'); if (a.kos !== undefined) a.kos++; say('ko', { x: o.x, z: o.z, id: o.id, boss: 1 }); } return true;
    }
    const open = o.st === 'dizzy', clang = !open && o.c.safe && (fromX >= o.x ? 1 : -1) !== o.face, big = h.stun >= 46, away = fromX <= o.x ? 1 : -1, dmg = h.dmg * (open ? 1.5 : clang ? 0.3 : 1);
    hurt(a, o, dmg); gain(a, dmg * 0.4); o.flash = 4; if (!(o2 && o2.shot)) a.hs = big ? 6 : 4;
    say(clang ? 'clang' : 'hit', { x: o.x - away * 30, y: o.y + (h.sy || 74), z: o.z + 1, big: big && !clang, ko: o.hp <= 0, dir: away });
    if (o.hp <= 0) { drop(o); set(o, 'ko'); o.vx = 0; o.outT = S.t; if (a.kos !== undefined) a.kos++; say('ko', { x: o.x, z: o.z, id: o.id, boss: 1 }); if (o.trick) { o.trick = null; o.hid = false; } }
    return true;
  }
  function hurt(a, o, dmg) {
    if (opt.coop && a && a.c && a.c.coop) dmg *= a.c.coop;
    if (practice && o.human) dmg *= 0.5;
    o.hp -= dmg; o.cap = Math.max(1, o.cap - dmg / 3); a.dealt += dmg; o.last = a;
    if (practice && o.hp < 1) o.hp = 1;
  }
  function knock(o, vx, vy) {
    if (o.st !== 'fall') o.juggle = 0; else o.juggle++;
    set(o, 'fall'); o.vx = vx / (o.c.armour ? 1.25 : 1); o.vy = vy; o.y = Math.max(o.y, 1); o.fall = 0; o.back = sgn(vx) !== o.face; o.bounced = false;
  }
  function drop(f) { // let go of whoever is being held
    if (f.vic) { const v = f.vic; f.vic = null; v.by = null; if (v.st === 'held') knock(v, f.face * 2, 3); }
    if (f.by) { const b = f.by; f.by = null; b.vic = null; if (alive(b)) free(b); }
  }
  function toss(f, dir, dz, v, vy, dmg) {
    const o = f.vic; if (!o) return; f.vic = null; o.by = null;
    f.face = dir; knock(o, dir * v * (o.c.armour ? 1.25 : 1), vy); o.vz = dz * 1.6; o.thrown = { by: f, dmg, seen: {} }; say('throw', { x: f.x, z: f.z });
  }

  /* ---------- starting actions ---------- */
  function aim(f, reach) { // light help for thumbs: face and line up with the nearest person in range
    let best = null, bs = 1e9;
    for (const o of foes(f)) {
      if (o.st === 'down' || o.st === 'rise') continue;
      const dx = o.x - f.x, dz = Math.abs(o.z - f.z), wrong = f.in.mx && sgn(dx) !== sgn(f.in.mx) && Math.abs(dx) > 14;
      if (Math.abs(dx) > reach || dz > 36 || wrong) continue;
      const s = Math.abs(dx) + dz * 2 + (sgn(dx) === f.face ? 0 : 30); if (s < bs) { bs = s; best = o; }
    }
    if (best) { if (Math.abs(best.x - f.x) > 4) f.face = sgn(best.x - f.x); f.lock = { o: best, t: 9 }; }
    return best;
  }
  function begin(f, mv, key) { f.st = 'move'; f.t = 0; f.mv = mv; f.mk = key; f.hit = {}; f.landed = false; f.vx *= 0.3; f.vz = 0; say('swing', { x: f.x, z: f.z, big: !/^a[12]$/.test(key) }); }
  function attack(f) {
    f.in.atk = 0;
    const m = f.c.moves;
    if (f.running) { aim(f, 110); begin(f, m.run, 'run'); f.running = false; return; }
    const near = aim(f, m.shoot ? 60 : 92);
    if (m.shoot && !near) { aim(f, 330); begin(f, m.shoot, 'shoot'); return; }
    let i = f.chainT > 0 ? f.chain + 1 : 1; if (!m['a' + i]) i = 1;
    if (near && near.st === 'dizzy') { i = m.a4 ? 4 : 3; }
    f.chain = i; f.chainT = 34; begin(f, m['a' + i], 'a' + i);
  }
  function special(f) {
    const k = f.in.sp, s = f.c.specials[k]; f.in.sp = null;
    if (!s) return false;
    if (f.cd > 0) return false;
    if (f.mp < s.cost) { say('nomana', { id: f.id }); return false; }
    if (!practice) f.mp -= s.cost; f.cd = 32; f.used[k] = (f.used[k] || 0) + 1;
    aim(f, f.c.like > 100 && k !== 'down' ? 420 : 130); begin(f, s, 'sp_' + k); f.running = false;
    say('special', { id: f.id, key: k, x: f.x, z: f.z }); return true;
  }

  /* ---------- one fighter, one step ---------- */
  function step(f) {
    const I = f.in;
    if (f.flash > 0) f.flash--;
    if (f.wokT > 0 && --f.wokT === 0) { f.wok = true; say('wokback', { x: f.x, z: f.z }); }
    if (f.hs > 0) { f.hs--; return; }
    if (I.atk > 0) I.atk--; if (I.jump > 0) I.jump--; if (I.spT > 0 && --I.spT === 0) I.sp = null;
    for (const k of ['inv', 'cd', 'chainT', 'chill']) if (f[k] > 0) f[k]--;
    if (f.fall > 0 && f.st !== 'dizzy') f.fall = Math.max(0, f.fall - 0.24);
    if (f.guard > 0) f.guard = Math.max(0, f.guard - 0.25);
    if (f.poiseT > 0) f.poiseT--; else if (f.poise < f.c.armour) f.poise = Math.min(f.c.armour, f.poise + 1.5);
    if (f.hp > 0) {
      if (f.hp < f.cap && !f.c.tricks) f.hp = Math.min(f.cap, f.hp + 0.045); // the Smuggler gets no better while he hides
      gain(f, practice ? 4 : 0.21 + 0.22 * (1 - f.hp / f.max));
      if (practice && !f.human && S.t % 3 === 0 && f.st === 'free') { f.hp = Math.min(f.max, f.hp + 3); f.cap = f.max; }
    }
    f.t++;
    if (f.lock) { const L = f.lock; f.z += clamp(L.o.z - f.z, -2.6, 2.6); if (--L.t <= 0 || !alive(L.o)) f.lock = null; }

    switch (f.st) {
      case 'free': {
        const m = Math.hypot(I.mx, I.mz), c = f.c;
        f.running = I.run && Math.abs(I.mx) > 0.45;
        if (Math.abs(I.mx) > 0.22) f.face = sgn(I.mx);
        const tx = f.running ? sgn(I.mx) * c.run : (m > 0.12 ? I.mx * c.walk : 0), tz = m > 0.12 ? I.mz * c.walk * (f.running ? 0.75 : 0.66) : 0;
        f.vx += (tx - f.vx) * (f.running ? 0.22 : 0.4); f.vz += (tz - f.vz) * 0.45;
        f.ph += Math.hypot(f.vx, f.vz * 1.3) * (f.running ? 0.052 : 0.075);
        f.moving = Math.hypot(f.vx, f.vz) > 0.35;
        if (I.sp && special(f)) break;
        if (I.atk > 0) { attack(f); break; }
        if (I.jump > 0) { I.jump = 0; f.vy = c.jump; f.y = 1; if (f.running) f.vx = f.face * c.run * 1.12; set(f, 'air'); f.leap = Math.abs(f.vx) > 3; say('jump', { x: f.x, z: f.z }); break; }
        if (I.def) { if (f.running) { set(f, 'roll'); say('swing', { x: f.x, z: f.z }); } else { set(f, 'block'); f.vx *= 0.4; f.vz = 0; } break; }
        if (Math.abs(I.mx) > 0.3) for (const o of foes(f)) if (!o.c.boss) { // walk into someone dizzy to grab them; the Boxer can also grab a blocker
          const dx = (o.x - f.x) * f.face;
          if (dx > 0 && dx < 52 && Math.abs(o.z - f.z) < 15 && o.y < 2 && (o.st === 'dizzy' || (c.armour && o.st === 'block'))) {
            seize(f, o); set(f, 'grab'); f.knees = 0; f.left = 150; say('grab', { x: o.x, z: o.z }); break;
          }
        }
        break;
      }
      case 'air': {
        f.vx += I.mx * 0.09; f.vx = clamp(f.vx, -5.6, 5.6); f.vz = I.mz * 1.1;
        if (I.atk > 0) { I.atk = 0; const mv = f.c.moves.air; aim(f, 120); f.st = 'move'; f.mk = 'air'; f.mv = mv; f.t = 0; f.hit = {}; say('swing', { x: f.x, z: f.z, big: 1 }); }
        break;
      }
      case 'move': {
        const mv = f.mv, t = f.t;
        if (mv.go) for (const g of mv.go) if (t >= g[0] && t <= g[1]) f.vx = f.face * g[2];
        if (mv.inv && t >= mv.inv[0] && t <= mv.inv[1]) f.inv = Math.max(f.inv, 1);
        if (mv.on && mv.on[t]) mv.on[t](api(f));
        if (mv.hits) mv.hits.forEach((h, i) => {
          if (t < h.a || t > h.b) return;
          const turn = h.every ? Math.floor((t - h.a) / h.every) : 0;
          for (const o of foes(f)) {
            const key = o.id + '_' + i + '_' + turn; if (f.hit[key]) continue;
            const dx = (o.x - f.x) * f.face, pad = 8 * o.c.size;
            if (dx > h.x0 * f.c.size - pad && dx < h.x1 * f.c.size + pad && Math.abs(o.z - f.z) < h.zr && Math.abs(o.y - f.y) < (h.dy || 74)) {
              const g = f.mk === 'air' && f.leap ? Object.assign({}, h, { dmg: h.dmg * 1.25, stun: 70 }) : h;
              if (strike(f, o, g, f.x - f.face * 4)) { f.hit[key] = 1; f.landed = true; }
            }
          }
          if (f.team === 0) for (const p of S.props) { const dx = (p.x - f.x) * f.face; if (!f.hit['p' + p.id] && dx > -14 && dx < h.x1 * f.c.size + p.w && Math.abs(p.z - f.z) < h.zr + 6 && f.y < p.h) { f.hit['p' + p.id] = 1; if (p.hit(f, f.face)) { f.landed = true; f.hs = 4; } } } // trolleys and trunks
          for (const w of S.fields) if (w.kind === 'wall' && w.o.team !== f.team && !f.hit['w' + turn] && (w.x - f.x) * f.face > -10 && (w.x - f.x) * f.face < h.x1 + 14 && Math.abs(w.z - f.z) < 38) { f.hit['w' + turn] = 1; chip(w, h.stun >= 46 ? 2 : 1); f.hs = 3; }
        });
        if (mv.seize && t >= mv.seize.a && t <= mv.seize.b) for (const o of foes(f)) if (!o.c.boss) {
          const dx = (o.x - f.x) * f.face;
          if (dx > -6 && dx < mv.seize.x1 && Math.abs(o.z - f.z) < 20 && o.y < 14 && o.inv <= 0 && !['down', 'rise', 'fall', 'held'].includes(o.st)) {
            seize(f, o); f.st = mv.seize.then; f.t = 0; f.mv = null; f.mk = ''; f.hit = {}; say('grab', { x: o.x, z: o.z }); return;
          }
        }
        if (f.mk === 'air') { if (mv.len && t >= mv.len && f.y > 0) { f.st = 'air'; f.mv = null; f.mk = ''; } break; } // lands below
        if (t >= mv.next && f.landed !== null) {
          if (I.sp && f.landed && special(f)) return;
          if (I.atk > 0 && t >= mv.next) { attack(f); return; }
        }
        if (t >= mv.len && f.y <= 0) free(f);
        break;
      }
      case 'block':
        f.vx *= 0.8; if (Math.abs(I.mx) > 0.5 && f.t > 3) f.face = sgn(I.mx);
        if (I.sp && special(f)) break;
        if (I.jump > 0 && Math.abs(I.mx) > 0.3) { I.jump = 0; set(f, 'roll'); break; }
        if (!I.def && f.t > 8) free(f); break;
      case 'roll': f.vx = f.face * 5.3 * (1 - f.t / 40); f.vz = I.mz * 1.6; if (f.t > 2 && f.t < 20) f.inv = Math.max(f.inv, 1); if (f.t > 26) free(f); break;
      case 'hurt': f.vx *= 0.86; if (f.t > 20) free(f); break;
      case 'dizzy': f.vx *= 0.8; if (f.t > (f.daze || 84)) { f.fall = 0; f.daze = 0; free(f); } break;
      case 'frozen': f.vx *= 0.8; if (f.t > (f.human ? 78 : 95)) { free(f); say('shatter', { x: f.x, y: 50, z: f.z }); f.inv = 14; } break;
      case 'grab': {
        const o = f.vic; f.vx = f.vz = 0; if (!o) { free(f); break; }
        if (o.in.atk > 0) { o.in.atk = 0; f.left -= 9; }
        if (f.kneeT > 0) f.kneeT--;
        if (--f.left <= 0) { toss(f, f.face, 0, 3, 3.5, 10); free(f); f.t = 0; break; }
        const far = Math.abs(I.mx) > 0.45 || Math.abs(I.mz) > 0.6;
        if (I.atk > 0 && !(f.kneeT > 0)) {
          I.atk = 0;
          if (far || f.knees >= 3) { const p = f.c.armour ? [10.5, 5.6, 62] : [8, 5.2, 42]; toss(f, Math.abs(I.mx) > 0.3 ? sgn(I.mx) : f.face, I.mz, p[0], p[1], p[2]); set(f, 'hurl'); }
          else { f.knees++; f.kneeT = 15; hurt(f, o, 16 * (o.human && !f.human ? bite : 1)); o.hs = 0; o.jolt = 8; f.jolt = 10; say('hit', { x: o.x, y: 48, z: o.z, dir: f.face }); if (o.hp <= 0) { toss(f, f.face, 0, 5, 5.5, 0); set(f, 'hurl'); } }
        } else if (I.sp === 'hold' && f.c.armour && f.mp >= f.c.specials.hold.cost && f.cd <= 0) {
          I.sp = null; if (!practice) f.mp -= f.c.specials.hold.cost; f.cd = 32; set(f, 'clinch');
        }
        break;
      }
      case 'hurl': f.vx = 0; if (f.t > 22) free(f); break;
      case 'held': { const b = f.by; if (!b || b.vic !== f) { free(f); break; } f.vx = f.vy = f.vz = 0; break; }
      case 'clinch': { // three body blows up close, then hurl them across the roof
        const o = f.vic; if (!o) { free(f); break; } f.inv = Math.max(f.inv, 1); f.vx = f.vz = 0;
        if (f.t === 10 || f.t === 19 || f.t === 28) {
          hurt(f, o, 16 * (o.human && !f.human ? bite : 1)); o.jolt = 8; f.jolt = 7; f.blow = (f.blow || 0) + 1; say('hit', { x: o.x, y: 50, z: o.z, dir: f.face });
          if (o.hp <= 0) { toss(f, f.face, 0, 7, 6, 0); set(f, 'hurl'); break; }
        }
        if (f.t > 40) { toss(f, Math.abs(I.mx) > 0.2 ? sgn(I.mx) : f.face, I.mz, 12, 5.4, 66); set(f, 'hurl'); }
        break;
      }
      case 'fall': {
        const T = f.thrown;
        if (T) for (const o of S.f) if (o !== f && o.team !== T.by.team && alive(o) && !T.seen[o.id] && Math.abs(o.x - f.x) < 30 && Math.abs(o.z - f.z) < 20 && Math.abs(o.y - f.y) < 60) {
          T.seen[o.id] = 1; if (strike(T.by, o, box(0, 0, 0, 0, 44, 70, Math.abs(f.vx) * 0.7, 5), f.x - sgn(f.vx) * 8, { shot: 1 })) { f.vx *= 0.6; f.hs = 6; }
        }
        break;
      }
      case 'down': f.vx *= 0.85; if (f.t > (f.human ? 26 : 36)) { set(f, 'rise'); f.inv = 48; } break;
      case 'rise': f.vx = 0; if (f.t > 20) { free(f); f.inv = 26; } break;
      case 'ko': f.vx *= 0.85; if (opt.coop && f.team !== 0 && !f.c.boss && f.t > 40) { set(f, 'flee'); f.face = f.x > (S.lo + S.hi) / 2 ? 1 : -1; } break;
      case 'flee': f.vx = f.t < 24 ? 0 : f.face * 5; f.ph += 0.26; if (f.t > 220 || f.x < S.lo - 70 || f.x > S.hi + 70) f.gone = true; break; // beaten Magpies pick themselves up and run
      case 'splash': f.vx = f.vz = 0; if (f.team !== 0) { if (f.t > 60) f.gone = true; } else if (f.t > 84) { if (f.pit) { f.x = S.gap.x + f.pit * (S.gap.w / 2 + 46); f.pit = 0; } else f.z = D - 28; hurt(WORLD, f, Math.min(40, f.hp - 1)); set(f, 'rise'); f.inv = 80; } break;
      case 'win': f.vx = f.vz = 0; break;
      case 'off': f.vx = f.pit ? 0 : -5; if (f.t > 50) f.gone = true; break;
      case 'fly': f.vx = f.vz = f.vy = 0; break; // kiteThink moves him
    }

    /* movement and landing */
    if (f.st === 'move' && f.y <= 0 && !(f.mv && f.mv.go && f.mv.go.some(g => f.t >= g[0] && f.t <= g[1]))) f.vx *= 0.82;
    if (f.st === 'held') {
      const b = f.by, s = b.c.size; f.z = b.z - 0.5; f.face = -b.face;
      f.x = b.x + b.face * 33 * s; f.y = 0;
    } else {
      f.x += f.vx; f.z += f.vz;
      if (f.st !== 'fly' && (f.y > 0 || f.vy > 0)) {
        f.y += f.vy; f.vy -= G * S.grav;
        if (f.y <= 0) {
          f.y = 0; const v = f.vy; f.vy = 0;
          if (f.st === 'fall') {
            if (f.thrown) { const T = f.thrown; f.thrown = null; if (T.dmg && alive(f)) hurt(T.by, f, T.dmg * (f.human && !T.by.human ? bite : 1)); }
            say('land', { x: f.x, z: f.z, big: v < -5 });
            if (!f.bounced && v < -4.5) { f.bounced = true; f.vy = -v * 0.36; f.y = 0.5; f.vx *= 0.6; f.vz = 0; }
            else if (f.hp <= 0) { set(f, 'ko'); f.vz = 0; f.outT = S.t; S.place.unshift(f); if (f.last && f.last !== f) f.last.kos++; say('ko', { x: f.x, z: f.z, id: f.id, human: f.human }); }
            else { set(f, 'down'); f.vz = 0; }
          } else if (f.st === 'air' || f.mk === 'air') { free(f); f.vx *= 0.5; f.vz = 0; say('step', { x: f.x, z: f.z }); }
          else f.vx *= 0.3;
        }
      }
    }
    if (S.gap && f.y <= 0 && !f.enter && !f.c.boss && Math.abs(f.x - S.gap.x) < S.gap.w / 2 - 7 && !['splash', 'off', 'flee', 'held'].includes(f.st) && !(f.st === 'ko' && f.team === 0)) { // between the lorries
      f.pit = f.x < S.gap.x ? -1 : 1; f.thrown = null; f.vy = 0; if (f.team !== 0) S.tip(f); else { drop(f); set(f, 'splash'); say('pit', { x: f.x, z: f.z, id: f.id }); } }
    if (S.edge && f.st === 'fall' && f.z > D - 16) { f.vz = Math.max(f.vz, 1); if (f.z >= D) { set(f, 'splash'); f.y = f.vy = 0; f.thrown = null; say('splash', { x: f.x, z: D, id: f.id }); if (f.team !== 0) { f.hp = 0; if (f.last && f.last.kos !== undefined) f.last.kos++; } } } // over the edge of the pier
    const wide = f.c.boss ? 58 : 26, away = f.enter || f.st === 'flee' || f.st === 'off' || f.st === 'fly', lo = away ? -999 : S.lo + wide, hi = away ? 99999 : S.hi - wide; if (f.enter && f.x > S.lo + 40 && f.x < S.hi - 40) f.enter = false;
    if (f.x < lo || f.x > hi) { const left = f.x < lo; if (f.mk === 'charge' && f.t > 62) { set(f, 'dizzy'); f.daze = 230; say('crash', { x: left ? lo - 30 : hi + 30, z: f.z }); } f.x = left ? lo : hi; if (f.st === 'fall') f.vx = (left ? 1 : -1) * Math.abs(f.vx) * 0.5; }
    f.z = clamp(f.z, 0, D);
    for (const w of S.fields) if (w.kind === 'wall' && w.o.team !== f.team && f.st !== 'held' && f.y < 60 && Math.abs(f.z - w.z) < 32 && Math.abs(f.x - w.x) < 20) f.x = w.x + (f.x < w.x ? -20 : 20);
  }
  function seize(f, o) { drop(o); if (o.st === 'frozen') say('shatter', { x: o.x, y: 50, z: o.z }); f.vic = o; o.by = f; set(o, 'held'); o.vx = o.vy = o.vz = 0; f.z = clamp(f.z, 0, D); }
  function chip(w, n2) { w.hp -= n2; say('chip', { x: w.x, y: 40, z: w.z }); if (w.hp <= 0) { w.life = 0; say('shatter', { x: w.x, y: 40, z: w.z, big: 1 }); } }

  function bang(p) { say(p.thud ? 'thud' : 'bang', { x: p.x, y: Math.max(10, p.y), z: p.z }); for (const o of foes(p.o)) if (Math.abs(o.x - p.x) < 44 && Math.abs(o.z - p.z) < 26 && o.y < 70) strike(p.o, o, p.h, p.x, { shot: 1 }); }
  function stepShots() {
    for (const p of S.shots) {
      p.t++; p.x += p.vx; p.y += p.vy; p.z += p.vz; if (p.g) p.vy -= p.g; if (p.y < 4) { if (p.bang) bang(p); p.life = 0; continue; }
      if (p.z < -6 || p.z > D + 6 || p.x < 0 || p.x > W) p.life = 0;
      for (const w of S.fields) if (w.kind === 'wall' && w.o.team !== p.o.team && Math.abs(p.x - w.x) < 14 && Math.abs(p.z - w.z) < 34) { chip(w, p.pierce ? 2 : 1); p.life = 0; }
      if (p.o.team === 0) for (const q of S.props) if (p.life > 0 && Math.abs(q.x - p.x) < q.w + Math.abs(p.vx) / 2 && Math.abs(q.z - p.z) < p.h.zr + 8 && p.y < q.h && !p.seen['p' + q.id]) { p.seen['p' + q.id] = 1; if (q.hit(p.o, sgn(p.vx)) && !p.pierce) p.life = 0; }
      for (const o of foes(p.o)) {
        if (p.life <= 0) break;
        if (p.seen[o.id] || Math.abs(o.x - p.x) > 15 * o.c.size + Math.abs(p.vx) / 2 || Math.abs(o.z - p.z) > p.h.zr || p.y < o.y - 6 || p.y > o.y + 108 * o.c.size) continue;
        if (p.bang) { bang(p); p.life = 0; break; }
        if (strike(p.o, o, Object.assign({ sy: p.y - o.y }, p.h), p.x - sgn(p.vx) * 30, { shot: 1 })) { p.seen[o.id] = 1; if (!p.pierce) p.life = 0; }
      }
      p.life--;
    }
    S.shots = S.shots.filter(p => p.life > 0);
  }
  function stepFields() {
    for (const w of S.fields) {
      w.t++;
      if (w.kind === 'rain') for (const d of w.drops) if (w.t === d.t) { say('drop', { x: d.x, z: d.z }); for (const o of foes(w.o)) if (Math.abs(o.x - d.x) < 24 && Math.abs(o.z - d.z) < 18) strike(w.o, o, box(0, 0, 0, 0, 14, 22, 0.6, 0), d.x, { shot: 1 }); }
      if (w.kind === 'spikes') for (const s of w.list) { if (w.t === s.t + 1) say('spike', { x: s.x, z: w.z }); if (w.t > s.t && w.t < s.t + 9) for (const o of foes(w.o)) if (!s.seen[o.id] && Math.abs(o.x - s.x) < 24 && Math.abs(o.z - w.z) < 20 && o.y < 40) { if (strike(w.o, o, box(0, 0, 0, 0, 62, 70, 2.5, 8.4), w.x, { shot: 1 })) w.list.forEach(q => q.seen[o.id] = 1); } }
      if (w.kind === 'blizzard' && w.t > 10) for (const o of foes(w.o)) {
        const dx = w.x - o.x, dz = w.z - o.z; if (Math.abs(dx) > w.r || Math.abs(dz) > 42 || o.inv > 0 || o.st === 'held') continue;
        if (o.st !== 'frozen' && !o.c.boss) { o.x += clamp(dx, -1, 1) * 0.9; o.z += clamp(dz, -1, 1) * 0.4; }
        if ((w.t + o.id * 5) % 26 === 0 && o.st !== 'frozen') { w.n = w.n || {}; w.n[o.id] = (w.n[o.id] || 0) + 1; strike(w.o, o, box(0, 0, 0, 0, 24, 10, 0.2, 0, w.n[o.id] >= 2 ? { ice: 1 } : {}), w.x, { shot: 1 }); }
      }
      w.life--;
    }
    S.fields = S.fields.filter(w => w.life > 0);
  }

  /* ---------- computer fighters ---------- */
  function bossThink(f) { // walk up, wind up, hit, rest. Now and then a charge down the room
    const A = f.ai, I = f.in; Object.assign(I, { mx: 0, mz: 0, run: false, def: false, atk: 0, sp: null }); A.charge = A.charge === undefined ? 300 : A.charge - 1;
    if (f.st === 'move' && f.mk === 'charge' && f.t < 50 && A.tgt) { f.z += clamp(A.tgt.z - f.z, -1.1, 1.1); return; }
    if (f.st !== 'free') { A.rest = f.st === 'dizzy' ? 30 : S.level === 'hard' ? 26 : S.level === 'normal' ? 44 : 62; return; }
    let best = null, bd = 1e9; for (const o of foes(f)) { const d = Math.abs(o.x - f.x) + Math.abs(o.z - f.z); if (d < bd) { bd = d; best = o; } } A.tgt = best; if (!best) return;
    const dx = best.x - f.x, ax = Math.abs(dx), az = Math.abs(best.z - f.z); if (ax > 20) f.face = sgn(dx); if (A.rest > 0) { A.rest--; return; }
    const go = k => { begin(f, f.c.moves[k], k); say('windup', { x: f.x, z: f.z, key: k }); };
    if (A.charge <= 0 && ax > 130 || A.charge < -150) { // from close up too, if nobody backs off
      A.charge = 640; go('charge'); return; }
    if (ax < 112 && az < 30) { go(rnd() < 0.6 ? 'swing' : 'stomp'); return; }
    I.mx = ax > 90 ? sgn(dx) : 0; I.mz = clamp((best.z - f.z) / 14, -1, 1);
  }
  function kiteThink(f) { // rest on the ground, beat the wings, take off, drop firecrackers, swoop along a lane or two, land again
    const A = f.ai, K = f.fly = f.fly || { mode: 'rest', t: 0, plan: [], n: 0 }, near = () => foes(f).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0], to = (mode) => { K.mode = mode; K.t = 0; }, slow = S.level === 'easy' ? 1.25 : 1;
    Object.assign(f.in, { mx: 0, mz: 0, run: false, def: false, atk: 0, sp: null }); K.t++;
    const next = () => { const m = K.plan.shift(); if (m === 'swoop') { K.dir = f.x < (S.lo + S.hi) / 2 ? 1 : -1; to('away'); } else to(m || 'land'); if (K.mode === 'land') K.at = clamp(f.x, S.lo + 190, S.hi - 190); };
    if (f.st !== 'fly') {
      if (f.st !== 'free') { if (f.st === 'dizzy') { K.mode = 'rest'; A.rest = 24; } return; }
      const o = near(); if (o && Math.abs(o.x - f.x) > 20) f.face = sgn(o.x - f.x); if (A.rest > 0) { A.rest--; return; }
      if (K.mode === 'rest') { K.mode = 'flap'; begin(f, f.c.moves.flap, 'flap'); say('windup', { x: f.x, z: f.z, key: 'flap' }); return; }
      set(f, 'fly'); K.n++; K.plan = f.hp < f.max / 2 ? ['drop', 'swoop', 'swoop', 'swoop'] : K.n % 2 ? ['swoop', 'swoop'] : ['drop', 'swoop']; to('rise'); say('takeoff', { x: f.x, z: f.z }); return;
    }
    const m = K.mode;
    if (m === 'rise') { f.y += (205 - f.y) * .06; if (K.t > 62) next(); }
    else if (m === 'drop') { // back and forth overhead; the shadow of each firecracker shows where it will land
      if (K.t === 1) K.dir = f.x < (S.lo + S.hi) / 2 ? 1 : -1; f.face = K.dir; f.x += K.dir * 5.4; f.y = 205 + Math.sin(K.t * .12) * 8;
      if (K.t % 30 === 12 && f.x > S.lo + 40 && f.x < S.hi - 40) { const o = near(), z = o ? o.z : D / 2; S.shots.push({ kind: 'cracker', o: f, x: f.x, y: 178, z: clamp(z + (rnd() - .5) * 30, 6, D - 6), vx: K.dir * .6, vy: 0, vz: 0, t: 0, life: 200, g: .12, bang: 1, mark: 1, h: box(0, 0, 0, 0, 18, 50, 2.5, 3), seen: {} }); say('shoot', { kind: 'cracker', x: f.x, z }); }
      if (f.x < S.lo + 30 && K.dir < 0 || f.x > S.hi - 30 && K.dir > 0) next();
    } else if (m === 'away') { // out of sight on one side, then a warning along the lane
      K.side = -K.dir; f.face = K.side; f.x += K.side * 8; f.y += (170 - f.y) * .05; if (f.x < S.lo - 210 || f.x > S.hi + 210) { const o = near(); K.z = clamp(o ? o.z : D / 2, 12, D - 12); f.z = K.z; f.face = K.dir; to('warn'); say('windup', { x: K.dir > 0 ? S.lo : S.hi, z: K.z, key: 'swoop' }); }
    } else if (m === 'warn') { f.z = K.z; if (K.t > 66 * slow) { to('swoop'); say('swoop', { x: f.x, z: f.z }); K.seen = {}; K.x0 = f.x; } }
    else if (m === 'swoop') {
      f.x += K.dir * 10.5; f.z = K.z; const u = clamp((f.x - S.lo) / (S.hi - S.lo), 0, 1); f.y = 24 + 150 * Math.pow(Math.abs(2 * u - 1), 5);
      if (f.y < 90) for (const o of foes(f)) if (!K.seen[o.id] && Math.abs(o.x - f.x) < 46 && Math.abs(o.z - f.z) < 21 && o.y < 70) { if (strike(f, o, box(0, 0, 0, 0, 34, 70, 7, 6, { guard: 34 }), f.x - K.dir * 30, { shot: 1 })) K.seen[o.id] = 1; }
      if (f.x < S.lo - 200 && K.dir < 0 || f.x > S.hi + 200 && K.dir > 0) { next(); }
    } else if (m === 'land') {
      const dx = K.at - f.x; f.face = sgn(dx || 1); f.x += clamp(dx * .06, -8, 8); f.z += (D * .5 - f.z) * .05; if (Math.abs(dx) < 60 || K.t > 160) f.y -= 3.4; else f.y += (150 - f.y) * .05;
      if (f.y <= 0) { f.y = 0; f.x = clamp(f.x, S.lo + 60, S.hi - 60); set(f, 'free'); K.mode = 'rest'; A.rest = (S.level === 'easy' ? 190 : S.level === 'normal' ? 165 : 130) - (f.hp < f.max / 2 ? 30 : 0); say('land', { x: f.x, z: f.z, big: true }); }
    }
  }
  function trickThink(f) { // run about and throw things, whistle for the trunks, hide in one, shuffle, wait to be found
    const A = f.ai, I = f.in, K = f.trick = f.trick || { mode: 'run', t: 0, n: 0 }, near = () => foes(f).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0], to = m => { K.mode = m; K.t = 0; };
    Object.assign(I, { mx: 0, mz: 0, run: false, def: false, atk: 0, sp: null }); K.t++;
    if (K.mode === 'run') {
      if (f.st !== 'free') return; const o = near(); if (!o) return; const dx = o.x - f.x, ax = Math.abs(dx); K.wait = (K.wait || 60) - 1;
      if (K.t > (S.level === 'easy' ? 420 : 340) && f.x > S.lo + 90 && f.x < S.hi - 90) { to('call'); set(f, 'win'); say('whistle', { x: f.x, z: f.z }); return; }
      if (K.wait <= 0) { f.face = sgn(dx); K.wait = S.earn ? 48 : S.level === 'easy' ? 110 : 80; begin(f, ax < 62 ? f.c.moves.kick : f.c.moves.shoot, ax < 62 ? 'kick' : 'shoot'); return; }
      if (K.t % 34 === 1 || !K.go) { const away = f.x < S.lo + 150 ? 1 : f.x > S.hi - 150 ? -1 : -sgn(dx); K.go = [ax < 170 ? away : ax > 330 ? sgn(dx) : rnd() < .5 ? 0 : away, clamp((rnd() * D - f.z) / 40, -1, 1), ax < 120]; }
      I.mx = K.go[0]; I.mz = K.go[1]; I.run = K.go[2]; return;
    }
    if (K.mode === 'call') { // the trunks drop from above, and he hops into one
      if (K.t === 26) { const n = f.hp < f.max / 2 ? 4 : 3, w = (S.hi - S.lo - 260) / (n - 1); K.trunks = Array.from({ length: n }, (_, i) => ({ id: 'T' + K.n + i, x: S.lo + 130 + i * w, z: D * .5, y: 320 + i * 40, w: 34, h: 74, trunk: true, in: false, hit: (a, dir) => open(f, K, i, a) })); say('trunks', {}); }
      if (K.t > 26) for (const q of K.trunks) q.y = Math.max(0, q.y - 13);
      if (K.t === 74) { const q = K.trunks.slice().sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0]; q.in = true; K.home = q; set(f, 'fly'); f.vy = 0; K.from = [f.x, f.z]; }
      if (K.t > 74) { const k = clamp((K.t - 74) / 24, 0, 1); f.inv = 3; f.x = K.from[0] + (K.home.x - K.from[0]) * k; f.z = K.from[1] + (K.home.z - K.from[1]) * k; f.y = Math.sin(k * Math.PI) * 90 + 30 * k; if (k >= 1) { f.hid = true; f.y = 0; say('lid', { x: f.x, z: f.z }); K.swaps = (S.earn ? 5 : S.level === 'easy' ? 3 : S.level === 'normal' ? 4 : 5) + (f.hp < f.max / 2 ? 1 : 0); K.sw = null; to('shuffle'); } }
      return;
    }
    f.inv = 3; f.x = K.home.x; f.z = clamp(K.home.z, 0, D);
    if (K.mode === 'shuffle') {
      if (!K.sw) { if (K.swaps-- <= 0) { S.props.push(...K.trunks); to('wait'); say('ready', {}); return; } const l = K.trunks, a = l[Math.floor(rnd() * l.length)]; let b = a; while (b === a) b = l[Math.floor(rnd() * l.length)]; K.sw = { a, b, ax: a.x, bx: b.x, t: 0, n: S.earn ? 32 : S.level === 'easy' ? 46 : 36 }; say('slide', { x: (a.x + b.x) / 2 }); }
      const s = K.sw, k = clamp(++s.t / s.n, 0, 1), e = k * k * (3 - 2 * k); s.a.x = s.ax + (s.bx - s.ax) * e; s.b.x = s.bx + (s.ax - s.bx) * e; s.a.z = D * .5 + Math.sin(k * Math.PI) * D * .36; s.b.z = D * .5 - Math.sin(k * Math.PI) * D * .36; if (k >= 1) K.sw = null; return;
    }
    if (K.mode === 'wait') { K.home.shake = K.t % (S.level === 'easy' ? 90 : 150) < 14 ? 1 : 0; if (K.t > (S.earn ? 260 : 480)) { burst(f, K); out(f, K); f.inv = 30; free(f); } } // nobody found him: he pops out laughing
  }
  const out = (f, K) => { S.props = S.props.filter(p => !K.trunks.includes(p)); K.trunks = null; K.home = null; f.hid = false; f.y = 0; K.mode = 'run'; K.t = 0; K.wait = 70; K.n++; };
  function burst(f, K) { say('surprise', { x: f.x, z: f.z }); for (const v of [-4.4, -2.2, 2.2, 4.4]) S.shots.push({ kind: 'cracker', o: f, x: f.x, y: 70, z: f.z, vx: v, vy: 4.6, vz: 0, t: 0, life: 200, g: .2, bang: 1, h: box(0, 0, 0, 0, 14, 60, 4, 3.4), seen: {} }); }
  function open(f, K, i, a) { // a player hits a trunk
    const q = K.trunks && K.trunks[i]; if (!q || K.mode !== 'wait' || q.gone) return false;
    if (q.in) { const x = q.x, z = q.z; out(f, K); f.x = x; f.z = z; f.inv = 0; set(f, 'dizzy'); f.daze = S.earn ? 190 : S.level === 'easy' ? 270 : 230; say('found', { x, z, y: 80 }); return true; }
    q.gone = true; S.props = S.props.filter(p => p !== q); bang({ x: q.x, y: 30, z: q.z, o: f, h: box(0, 0, 0, 0, 16, 60, 4, 4) }); say('wrong', { x: q.x, z: q.z }); return true;
  }
  function overGap(f) { // the computer jumps the gap between the lorries
    const I = f.in, g = S.gap, d = g.x - f.x, near = Math.abs(d) - g.w / 2; if (f.y > 0 || f.st !== 'free' || near > 130) return; if (Math.abs(I.mx) > .2 && sgn(I.mx) === sgn(d)) { if (g.w > 18) { I.run = true; I.mx = sgn(d); if (near < 30) I.jump = 3; } } else if (near < 14) I.mx = -sgn(d);
  }
  function think(f) {
    const A = f.ai, I = f.in, lv = f.lv || lvl;
    if (f.enter) { const right = f.x < S.lo + 40; f.face = right ? 1 : -1; Object.assign(I, { mx: f.face, mz: 0, run: true, def: false }); return; } // coming in from off screen
    if (A.def > 0) A.def--;
    if (--A.t <= 0) {
      A.t = Math.round(lv.think * (0.7 + rnd() * 0.7));
      A.mx = A.mz = 0; A.run = false;
      let best = null, bs = 1e9;
      for (const o of foes(f)) {
        const crowd = S.f.filter(q => q !== f && !q.human && q.ai.tgt === o && alive(q)).length;
        let s = Math.abs(o.x - f.x) + Math.abs(o.z - f.z) * 1.5 + crowd * (S.level === 'easy' && o.human ? 320 : 130) + (o === A.tgt ? -70 : 0) + (o === f.last ? -60 : 0) + (o.st === 'down' || o.st === 'rise' ? 120 : 0) + (o.st === 'fly' ? 400 : 0);
        if (s < bs) { bs = s; best = o; }
      }
      A.tgt = best; if (!best || practice) return;
      const o = best, dx = o.x - f.x, ax = Math.abs(dx), dz = o.z - f.z, az = Math.abs(dz), dir = sgn(dx), cls = f.c.acts || f.cls, ready = f.cd <= 0 && f.st === 'free';
      const can = k => ready && f.c.specials[k] && f.mp >= f.c.specials[k].cost && rnd() < lv.spec;
      const use = k => { if (Math.abs(dx) > 6) f.face = dir; I.sp = k; I.spT = 14; };
      if (f.st === 'grab') { I.atk = 8; if (rnd() < 0.5 || f.knees > 1) { const q = S.f.find(p => p !== f && p !== f.vic && alive(p)); A.mx = q ? sgn(q.x - f.x) : dir; } A.t = 16; return; }
      if (f.st === 'held') { if (rnd() < lv.hit) I.atk = 4; A.t = 9; return; }
      // danger close by
      const threat = foes(f).find(q => q.st === 'move' && Math.abs(q.x - f.x) < 96 && Math.abs(q.z - f.z) < 24 && sgn(f.x - q.x) === q.face);
      const shot = S.shots.find(p => p.o.team !== f.team && Math.abs(p.z - f.z) < 20 && sgn(f.x - p.x) === sgn(p.vx) && Math.abs(p.x - f.x) < 190);
      if ((threat || shot) && rnd() < lv.block) {
        const from = threat ? threat.x : shot.x; if (cls === 'archer' && threat && can('down')) { f.face = sgn(from - f.x); I.sp = 'down'; I.spT = 10; return; }
        if (shot && rnd() < 0.5) { A.mz = f.z > D / 2 ? -1 : 1; A.t = 12; return; }
        f.face = sgn(from - f.x); A.def = 22; return;
      }
      const lined = az < 14, soft = o.st === 'down' || o.st === 'rise' || o.inv > 8;
      if (soft && ax < 110) { A.mx = -dir * 0.8; A.mz = rnd() < .5 ? A.side : 0; A.t = 14; return; }
      if (lined && !soft) {
        if (cls === 'striker') {
          if (ax < 62 && (o.y > 14 || o.mk === 'sp_tap' && o.cls === 'boxer') && can('up')) return use('up'); if (ax < 50 && rnd() < (o.st === 'block' || o.st === 'dizzy' || o.c.armour ? 0.7 : 0.25) && can('hold')) return use('hold');
          if (ax < 62 && rnd() < 0.5 && can('down')) return use('down'); if (ax < 56 && rnd() < 0.35 && can('up')) return use('up'); if (ax > 80 && ax < 190 && rnd() < 0.5 && can('tap')) return use('tap');
        } else if (cls === 'boxer') {
          if (ax < 60 && can(rnd() < 0.5 ? 'up' : 'hold')) return use(f.mp >= 155 && rnd() < 0.5 ? 'hold' : 'up');
          if (ax < 100 && foes(f).filter(q => Math.abs(q.x - f.x) < 115 && Math.abs(q.z - f.z) < 40).length > 1 && can('down')) return use('down'); if (ax > 70 && ax < 175 && can('tap')) return use('tap');
        } else if (cls === 'archer') {
          if (ax < 56 && can('down')) return use('down'); if (ax > 110 && ax < 380 && rnd() < 0.4 && can('hold')) return use('hold'); if (ax > 90 && ax < 330 && rnd() < 0.5 && can('tap')) return use('tap');
        } else if (cls === 'wizard') {
          if (o.st === 'frozen') { if (ax > 40 && ax < 190 && f.mp >= 110 && ready) return use('up'); if (ax < 60) { f.face = dir; f.chain = 2; f.chainT = 20; I.atk = 8; A.t = 10; return; } A.mx = dir; A.run = ax > 90; A.t = 8; return; }
          if (o.chill < 60 && ax > 60 && ax < 330 && can('tap')) return use('tap'); if (ax < 190 && ax > 40 && can('up')) return use('up'); if (ax < 80 && rnd() < 0.3 && can('down')) return use('down');
        }
      }
      if (cls === 'archer' && ax > 100 && ax < 380 && rnd() < 0.3 && can('up')) return use('up');
      if (cls === 'wizard' && ax < 240 && az < 40 && rnd() < 0.3 && can('hold')) return use('hold');
      const like = f.c.like;
      if (like > 100) { // ranged: line up, keep away
        if (f.c.moves.shoot && lined && ax > 62 && ax < 310) { if (rnd() < lv.hit) { f.face = dir; I.atk = 8; } A.t = Math.max(A.t, cls === 'gang' ? 70 : 16); if (ax < 120) { A.mx = -dir; } return; }
        if (ax < 58 && lined) { f.face = dir; if (rnd() < lv.hit) I.atk = 8; A.t = Math.min(A.t, 11); return; }
        if (cls === 'wizard' && f.mp < 120 && !soft) { A.mx = dir * (ax > 60 ? 1 : 0); A.mz = clamp(dz / 12, -1, 1); A.run = ax > 160; return; }
        if (ax < like - 70) { const edge = f.x < 90 || f.x > W - 90; A.mx = edge ? dir : -dir; A.run = rnd() < 0.5; A.mz = edge ? A.side : clamp(dz / 20, -1, 1) * 0.6; }
        else { A.mx = ax > like + 40 ? dir : 0; A.mz = clamp(dz / 12, -1, 1); A.run = ax > 330; }
        return;
      }
      if (o.st === 'dizzy' && ax < 90) { if (ax < 56 && rnd() < 0.5) { f.face = dir; I.atk = 8; } else { A.mx = dir; A.mz = clamp(dz / 8, -1, 1); } A.t = 8; return; }
      if (ax < f.c.reach + 10 && az < 17) { if (rnd() < lv.hit) { f.face = dir; I.atk = 8; } A.t = Math.min(A.t, S.level === 'hard' ? 8 : S.level === 'normal' ? 11 : 17); return; }
      A.mx = ax > 34 ? dir : 0; A.mz = clamp(dz / 10, -1, 1); A.run = ax > 190 && rnd() < 0.8;
      if (A.run && ax < 260 && az < 14 && rnd() < 0.4) { I.atk = 0; A.t = 20; }
      if (cls === 'striker' && ax < 130 && ax > 80 && rnd() < 0.12) I.jump = 6;
    }
    if (f.running && A.tgt && Math.abs(A.tgt.x - f.x) < 84 && Math.abs(A.tgt.z - f.z) < 17 && rnd() < 0.3) I.atk = 6;
    if (f.st === 'air' && A.tgt && Math.abs(A.tgt.x - f.x) < 60 && f.vy < 1) I.atk = 4;
    if (S.t % 30 === 0) { if (f.st === 'free' && (A.mx || A.mz) && Math.abs(f.x - (A.px || 0)) + Math.abs(f.z - (A.pz || 0)) < 5) { A.side = -A.side; A.mz = A.side; A.t = 24; if (rnd() < 0.6) I.atk = 8; } A.px = f.x; A.pz = f.z; }
    I.mx = A.mx; I.mz = A.mz; I.run = A.run; I.def = A.def > 0;
    if (S.gap) overGap(f); if (f.team === 0 && S.props.length && f.st === 'free') useProp(f);
  }
  function useProp(f) { // a computer team-mate looks for the Smuggler in the trunks, and sends trolleys into Magpies
    const A = f.ai, I = f.in, go = (x, z, face, r) => { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) < r && Math.abs(dz) < 10) { f.face = face; I.mx = I.mz = 0; I.run = false; if (S.t % 20 === 0) I.atk = 8; } else { I.mx = Math.abs(dx) < r ? 0 : clamp(dx / 20, -1, 1); I.mz = clamp(dz / 10, -1, 1); I.run = Math.abs(dx) > 180; } I.def = false; };
    const T = S.props.filter(p => p.trunk); if (T.length) { let q = T.find(p => p.id === A.pick); if (!q) { q = T[Math.floor(rnd() * T.length)]; A.pick = q.id; } const s = f.x < q.x ? 1 : -1; go(q.x - s * 38, clamp(q.z, 4, D - 4), s, 14); return; }
    const o = A.tgt; if (!o || !o.hp || o.hp <= 0) return; const p = S.props.find(q => q.cart && !q.v && Math.abs(q.x - f.x) < (o.wok ? 260 : 70) && Math.abs(q.z - o.z) < 26 && Math.abs(o.x - q.x) > 50 && Math.abs(o.x - q.x) < 420); if (p) { const s = sgn(o.x - p.x); go(p.x - s * 34, p.z, s, 12); }
  }

  S.press = (f, k) => { if (k === 'atk') f.in.atk = 12; else if (k === 'jump') f.in.jump = 10; else { f.in.sp = k; f.in.spT = 16; } };
  S.step = () => {
    S.t++;
    for (const f of S.f) if ((!f.human || f.auto) && !S.over && alive(f)) (f.c.flies ? kiteThink : f.c.tricks ? trickThink : f.c.boss ? bossThink : think)(f);
    for (const f of S.f) step(f);
    for (const a of S.f) for (const b of S.f) if (a.id < b.id && SOLID[a.st] && SOLID[b.st] && a.y < 20 && b.y < 20 && a.hs <= 0 && b.hs <= 0) { const dx = b.x - a.x, gap = 19 * (a.c.size + b.c.size) + (a.c.armour || b.c.armour ? 5 : 0); if (Math.abs(dx) < gap && Math.abs(a.z - b.z) < 12) { const p = (gap - Math.abs(dx)) * 0.16 * (dx < 0 ? -1 : 1); if (!a.c.boss && !a.enter) a.x = clamp(a.x - p, S.lo + 26, S.hi - 26); if (!b.c.boss && !b.enter) b.x = clamp(b.x + p, S.lo + 26, S.hi - 26); } }
    stepShots(); stepFields();
    if (opt.coop) { if (S.f.some(f => f.gone)) S.f = S.f.filter(f => !f.gone); }
    else if (!S.over && !practice) {
      const left = S.f.filter(f => f.st !== 'ko' && f.hp > 0);
      if (new Set(left.map(f => f.team)).size <= 1 && S.f.every(f => f.hp > 0 || f.st === 'ko')) { S.over = true; S.endT = S.t; S.winner = left[0] || null; for (const f of left) { drop(f); S.place.unshift(f); } say('over', {}); }
    }
    if (S.over) for (const f of S.f) if (alive(f)) {
      if (f.st === 'free' && S.t > S.endT + 20) set(f, 'win');
      Object.assign(f.in, f.human && !f.auto ? { atk: 0, jump: 0, sp: null } : { mx: 0, mz: 0, run: false, def: false, atk: 0, jump: 0, sp: null });
    }
  };
  return S;
}
// Finishing order of a fight that is over: [{ f, place }], best first. Knocked out at the same moment = same place.
function ranking(S) {
  const out = [];
  S.place.forEach((f, i) => { const up = out[i - 1]; out.push({ f, place: up && up.f.outT && up.f.outT === f.outT ? up.place : i + 1 }); });
  return out;
}
root.RULES = { create, ranking, CLASSES, GANG, ORDER, LEVELS, W: LONG, D: DEEP };
})(typeof globalThis !== 'undefined' ? globalThis : this);
