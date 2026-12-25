// Co-op on the big screen with phones and the keyboard, against "npm run dev".
// node tests/coop-play.cjs [address] [phones]
const { chromium } = require('playwright'), assert = require('assert'), at = process.argv[2] || 'http://127.0.0.1:8787', N = +(process.argv[3] || 3), out = __dirname + '/out/';
require('fs').mkdirSync(out, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, what, ms = 15000) => { const t = Date.now(); for (;;) { if (await f()) return; if (Date.now() - t > ms) throw Error('Waited too long for: ' + what); await wait(60); } };
(async () => {
  const b = await chromium.launch(), errs = [], watch = (p, n) => { p.on('pageerror', e => errs.push(n + ': ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(n + ': ' + m.text())); };
  const pc = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); watch(pc, 'screen'); await pc.goto(at + '/screen'); await wait(900); const shot = (p, n) => p.screenshot({ path: out + n + '.png' });
  const code = await pc.evaluate(() => __screen.room.code), pads = [], phone = async () => { const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); watch(p, 'phone' + (pads.length + 1)); await p.goto(at + '/pad?c=' + code); await until(() => p.evaluate(() => !!__pad.st), 'phone state'); await p.tap('#s-go'); await until(() => p.evaluate(() => __pad.st && __pad.st.seat >= 0), 'a seat'); pads.push(p); return p; };
  await pc.click('#mode button[data-v="coop"]'); for (let i = 0; i < N; i++) await phone(); await pc.keyboard.press('j'); await wait(200);
  assert(await pc.isHidden('#size'), 'no "Fighters" choice in co-op'); assert.equal(await pc.locator('#level button').count(), 3); if (N) { await pads[0].tap('#sets-open'); await wait(150); await shot(pads[0], 'c0_pad_sets'); await pads[0].tap('#sets-go'); }
  for (const p of pads) await p.tap('#ready'); await wait(200); await pc.keyboard.press('j'); await wait(200); await shot(pc, 'c1_lobby'); if (N) { assert.equal(await pads[0].textContent('#ready'), 'Start'); await pads[0].tap('#ready'); } else await pc.click('#fight');
  await until(() => pc.evaluate(() => __screen.phase === 'fight'), 'stage 1'); await wait(900); await shot(pc, 'c2_story'); assert(await pc.isVisible('#story')); await wait(500); await pc.keyboard.press('j'); await until(() => pc.isHidden('#story'), 'the story to be skipped', 3000); await until(() => pc.evaluate(() => __screen.S.t > 5), 'start');
  assert.equal(await pc.evaluate(() => __screen.S.f.filter(f => f.team === 0).length), N + 1);
  if (N) {
  // someone goes down: their phone says so, a team-mate helps them up
  await pc.evaluate(() => { const S = __screen.S, [a, c] = S.f; window.__q = COOP.step; S.hit(a, { dmg: 9999, stun: 99, kx: 0, ky: 0 }, a.x + 20); }); await until(() => pc.evaluate(() => __screen.S.f[0].st === 'ko'), 'a knockout'); await until(() => pads[0].evaluate(() => __pad.st.out), 'the phone to know'); await wait(120); await shot(pads[0], 'c3_pad_down');
  assert.equal(await pads[0].textContent('#s-title'), 'You are down'); await pc.evaluate(() => { window.__hold = setInterval(() => { const [a, c] = __screen.S.f; if (a.st === 'ko') { c.x = a.x + 20; c.z = a.z; c.inv = 30; } }, 16); }); await wait(1500); await shot(pc, 'c4_help'); await until(() => pc.evaluate(() => __screen.S.f[0].st !== 'ko'), 'helping up', 9000); await pc.evaluate(() => clearInterval(window.__hold)); await until(() => pads[0].evaluate(() => !__pad.st.out), 'the phone to play on');
  }
  // joining and leaving in the middle of a stage
  if (N && N < 3) { const p = await phone(); await until(() => pc.evaluate(n => __screen.S.f.filter(f => f.team === 0).length === n, N + 2), 'joining in'); await until(() => p.evaluate(() => __pad.st.in), 'the new phone to play'); await shot(p, 'c5_pad_play'); await p.evaluate(() => 0); await p.context().close(); pads.pop(); await until(() => pc.evaluate(n => { const s = __screen.seats[n + 1]; return s && s.away; }, N), 'the lost phone', 8000); }
  // the computer plays the rest: every chapter
  const rooms = await pc.evaluate(() => COOP.CHAPTER.map(d => [d.key, d.ch, d.on ? 1 : 0]));
  for (let i = 0; i < rooms.length; i++) { const [key, ch, on] = rooms[i], end = !rooms[i + 1] || rooms[i + 1][1] !== ch;
    assert.equal(await pc.evaluate(() => __screen.S.co.d.key), key); await until(async () => { await pc.evaluate(() => { const S = __screen.S; if (!S || !S.co) return; for (const f of S.f) if (f.team === 0) { f.human = false; if (S.co.phase === 'walk' && f.st === 'free') Object.assign(f.ai, { t: 60, mx: 1, mz: 0, run: true }); } __screen.skip(90); }); return pc.evaluate(() => __screen.S.co.phase === 'clear'); }, key + ' to be cleared', 200000);
    await wait(1200); await shot(pc, 'c6_clear_' + key); if (on) { await until(() => pc.evaluate(k => __screen.S.co.d.key === k, rooms[i + 1][0]), 'the next room', 12000); await wait(400); await shot(pc, 'c9_story_' + rooms[i + 1][0]); continue; }
    await until(() => pc.evaluate(() => __screen.phase !== 'fight'), 'the results', 14000); await wait(300); await shot(pc, 'c7_after_' + key); console.log(key, JSON.stringify(await pc.evaluate(() => [__screen.phase, __screen.game.men.filter(Boolean).map(m => [m.seat, m.k, m.h, m.d])])));
    assert.equal(await pc.evaluate(() => __screen.phase), end ? 'podium' : 'board');
    if (!end) { if (!i && N) { await shot(pads[0], 'c8_pad_board'); await pads[0].tap('#nextf'); } for (const p of pads) await p.tap('#ready'); await pc.keyboard.press('j'); }
    else if (rooms[i + 1]) { if (N) { assert.equal(await pads[0].textContent('#s-title'), 'Chapter ' + ch + ' complete'); assert.equal(await pads[0].textContent('#s-go'), 'Chapter ' + (ch + 1)); await pads[0].tap('#s-go'); } else { assert.equal(await pc.textContent('#again'), 'Chapter ' + (ch + 1)); await pc.click('#again'); } }
    if (rooms[i + 1]) { await until(() => pc.evaluate(() => { const g = __screen.seats.filter(Boolean); return __screen.phase === 'fight' || (__screen.phase === 'board' && g.some(s => s.away) && document.getElementById('next').click(), 0); }), 'the next stage'); await wait(500); await shot(pc, 'c9_story_' + rooms[i + 1][0]); }
  }
  assert.equal(await pc.evaluate(() => __screen.phase), 'podium'); if (N) { assert.equal(await pads[0].textContent('#s-title'), 'Chapter ' + rooms[rooms.length - 1][1] + ' complete'); await pads[0].tap('#s-other'); } else await pc.click('#lobby-go'); await until(() => pc.evaluate(() => __screen.phase === 'lobby'), 'lobby'); await wait(200); await shot(pc, 'ca_lobby');
  console.log('errors:', errs); await b.close(); if (errs.length) process.exit(1); console.log('ok');
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
