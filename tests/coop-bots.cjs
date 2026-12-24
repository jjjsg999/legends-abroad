// The computer plays the co-op chapter, to see how hard each stage is. node tests/coop-bots.cjs [runs] [skill: easy|normal|hard]
require('../public/js/rules.js'); require('../public/js/coop.js'); const { RULES: R, COOP: K } = globalThis, N = +process.argv[2] || 12, skill = process.argv[3] || 'normal';
const clumsy = process.argv[3] === 'clumsy';
// a clumsy player: walks at people and mashes attack, sometimes a special, never blocks, helps when someone is down
function clumsyStep(S, f, r) { if (S.t % 13 !== f.id * 3) return; const down = K.heroes(S).find(o => o.st === 'ko'), foes = K.gang(S); let b = null, d = 1e9; for (const o of foes) { const e = Math.abs(o.x - f.x) + Math.abs(o.z - f.z); if (e < d) { d = e; b = o; } } const go = down && d > 110 ? down : b, rng = f.c.like > 100; if (!go) { f.in.mx = 1; f.in.mz = 0; f.in.run = false; return; } const dx = go.x - f.x, dz = go.z - f.z, near = go === down ? 10 : rng ? 190 : go.c.boss ? 74 : 40; f.in.mx = Math.abs(dx) > near ? Math.sign(dx) : 0; f.in.mz = Math.max(-1, Math.min(1, dz / 14)); f.in.run = Math.abs(dx) > 260; if (go !== down) { if (Math.abs(dx) < (rng ? 300 : go.c.boss ? 100 : 66) && Math.abs(dz) < 24 && r() < .6) S.press(f, 'atk'); if (r() < .08) S.press(f, ['tap', 'up', 'down', 'hold'][Math.floor(r() * 4)]); } }
for (let stage = 0; stage < K.CHAPTER.length; stage++) for (const n of [1, 2, 3, 4]) for (const level of ['easy', 'normal', 'hard']) {
  let secs = 0, tries = 0, stuck = 0, helps = 0, downs = 0, splash = 0, cars = 0;
  for (let i = 0; i < N; i++) {
    const men = [...R.ORDER, ...R.ORDER].slice(i % 4, i % 4 + n).map((cls, seat) => ({ cls, seat, human: true })), S = K.start({ stage, men, level, seed: i * 131 + 7 }); let q = i + 1; const r = () => (q = (q * 16807 + 11) % 2147483647) / 2147483647;
    for (const f of S.f) { f.auto = !clumsy; f.lv = R.LEVELS[clumsy ? 'easy' : skill]; }
    while (S.co.phase !== 'clear' && S.t < 60 * 60 * 15) {
      if (clumsy) for (const f of K.heroes(S)) { if (f.st !== 'ko') clumsyStep(S, f, r); }
      else if (S.co.phase === 'walk') for (const f of K.heroes(S)) if (f.st === 'free') { f.ai.t = 5; f.ai.mx = 1; f.ai.mz = 0; f.ai.run = true; } // nobody to fight: walk on
      if (!clumsy) { const down = K.heroes(S).find(o => o.st === 'ko'), h = down && K.standing(S)[0]; if (h && h.st === 'free' && S.t % 600 < 330) { h.ai.t = 3; h.ai.mx = Math.abs(down.x - h.x) > 16 ? Math.sign(down.x - h.x) : 0; h.ai.mz = Math.max(-1, Math.min(1, (down.z - h.z) / 10)); h.ai.run = false; } }
      K.step(S); for (const e of S.ev) { if (e.k === 'revive') helps++; if (e.k === 'ko' && S.f.some(f => f.id === e.id && f.team === 0)) downs++; if (e.k === 'splash') splash++; if (e.k === 'car') cars++; } S.ev.length = 0;
      for (const f of S.f) if (!Number.isFinite(f.x + f.y + f.z + f.hp)) throw Error('NaN ' + f.cls + ' ' + f.st);
    }
    secs += S.t / 60; tries += S.co.tries; if (S.co.phase !== 'clear') stuck++;
  }
  console.log(K.CHAPTER[stage].key.padEnd(8), n + ' players', level.padEnd(7), 'minutes', (secs / N / 60).toFixed(1), ' restarts', (tries / N).toFixed(1), ' knocked out', (downs / N).toFixed(1), stage === 1 ? ' overboard ' + (splash / N).toFixed(1) : '', stage === 0 ? ' cars ' + (cars / N).toFixed(1) : '', stuck ? ' NOT FINISHED ' + stuck : '');
}
