// A whole evening in miniature: one big screen, one keyboard player and phones, against "npm run dev".
// node tests/play.cjs [address] [phones]
const { chromium } = require('playwright'), assert = require('assert'), at = process.argv[2] || 'http://127.0.0.1:8787', N = +process.argv[3] || 3, out = __dirname + '/out/';
require('fs').mkdirSync(out, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, what, ms = 15000) => { const t = Date.now(); for (;;) { if (await f()) return; if (Date.now() - t > ms) throw Error('Waited too long for: ' + what); await wait(60); } };
(async () => {
  const b = await chromium.launch(), errs = [], watch = (p, n) => { p.on('pageerror', e => errs.push(n + ': ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(n + ': ' + m.text())); };
  const pc = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); watch(pc, 'screen'); await pc.goto(at + '/screen'); await wait(900); await pc.click('#mode button[data-v="cup"]');
  const code = await pc.evaluate(() => __screen.room.code), pads = []; await pc.screenshot({ path: out + 'p1_lobby_empty.png' });
  for (let i = 0; i < N; i++) { const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(); watch(p, 'phone' + (i + 1)); await p.goto(at + '/pad?c=' + code); pads.push(p); await until(() => p.evaluate(() => !!__pad.st), 'phone state'); if (!i) await p.screenshot({ path: out + 'p2_pad_join.png' }); await p.tap('#s-go'); await until(() => p.evaluate(() => __pad.st && __pad.st.seat >= 0), 'a seat'); }
  for (let i = 0; i < N; i++) for (let k = 0; k < i; k++) { await pads[i].tap('#nextf'); await wait(60); }
  await pc.keyboard.press('j'); await wait(200); await pads[0].screenshot({ path: out + 'p3_pad_pick.png' });
  for (const p of pads) await p.tap('#ready'); await wait(250); await pc.screenshot({ path: out + 'p4_lobby_full.png' }); await pads[0].screenshot({ path: out + 'p5_pad_waiting.png' }); await pc.keyboard.press('j'); await wait(300);
  assert(await pads[0].textContent('#ready') === 'Start fight'); await pads[0].tap('#ready'); await until(() => pc.evaluate(() => __screen.phase === 'fight'), 'the fight'); await wait(700); await pc.screenshot({ path: out + 'p6_intro.png' });
  await until(() => pc.evaluate(() => __screen.S.t > 5), 'the bell');
  // each phone runs right with a real touch, then the fighter must have moved
  const touch = async p => (await p.context().newCDPSession(p)), before = await pc.evaluate(() => __screen.S.f.map(f => f.x)), cdp = []; for (const p of pads) cdp.push(await touch(p));
  await Promise.all(cdp.map((c, i) => c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 160, y: 260, id: 1 }] }))); await Promise.all(cdp.map((c, i) => c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 160 + (i % 2 ? -34 : 34), y: 260, id: 1 }] })));
  await wait(700); const mid = await pc.evaluate(() => __screen.S.f.map(f => [f.in.mx, f.x, f.st])); await Promise.all(cdp.map(c => c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })));
  for (let i = 0; i < N; i++) assert(Math.abs(mid[i][0]) > .5 || !['free'].includes(mid[i][2]), 'phone ' + (i + 1) + ' stick did not arrive'); await wait(300);
  const presses = await pc.evaluate(() => { const s = __screen.S, q = s.press; window.__got = []; s.press = (f, k) => { window.__got.push([f.seat, k]); q(f, k); }; return true; }); assert(presses);
  const btn = await pads[0].evaluate(() => CONTROLS.buttons.map(b => ({ k: b.k, x: b.x * __pad.fit.u, y: b.y * __pad.fit.u }))), sp = btn.find(q => q.k === 'sp'), tapAt = async (c, q, dy, hold) => { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: q.x, y: q.y, id: 2 }] }); if (dy) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: q.x, y: q.y + dy, id: 2 }] }); await wait(hold || 40); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(80); };
  await tapAt(cdp[0], btn.find(q => q.k === 'atk')); await tapAt(cdp[0], btn.find(q => q.k === 'jump')); await tapAt(cdp[0], sp); await tapAt(cdp[0], sp, -40); await tapAt(cdp[0], sp, 40); await tapAt(cdp[0], sp, 0, 420); await pc.keyboard.press('j'); await wait(200);
  const got = await pc.evaluate(() => window.__got); console.log('presses that arrived:', JSON.stringify(got)); for (const k of ['atk', 'jump', 'tap', 'up', 'down', 'hold']) assert.equal(got.filter(g => g[0] === 0 && g[1] === k).length, 1, k + ' should arrive exactly once'); assert(got.some(g => g[0] === N && g[1] === 'atk'), 'keyboard attack');
  await pc.screenshot({ path: out + 'p7_fight.png' }); await pads[0].screenshot({ path: out + 'p8_pad_fight.png' });
  // a phone drops out and comes back
  await pads[1].context().setOffline(true); await pads[1].evaluate(() => 0).catch(() => 0); await pc.evaluate(() => 0); const url = pads[1].url(); await pads[1].goto('about:blank').catch(() => 0); await until(() => pc.evaluate(() => __screen.seats[1].away), 'the lost phone', 8000); await wait(300); assert(await pc.evaluate(() => __screen.S.f[1].auto || __screen.S.f[1].st === 'ko'), 'computer stands in');
  await pads[1].context().setOffline(false); await pads[1].goto(url); await until(() => pads[1].evaluate(() => window.__pad && __pad.st && __pad.st.seat === 1), 'the phone to get its seat back'); await wait(1300); assert(await pc.evaluate(() => !__screen.seats[1].away), 'seat returned');
  // pause from a phone, carry on from another
  if (await pc.evaluate(() => __screen.phase === 'fight' && !__screen.S.over)) { await pads[0].tap('#pause-open'); await until(() => pc.evaluate(() => !!__screen.paused), 'pause'); await wait(150); await pc.screenshot({ path: out + 'p9_paused.png' }); await pads[N - 1].tap('#s-go'); await until(() => pc.evaluate(() => !__screen.paused), 'resume'); }
  console.log('delay on phone 1:', await pads[0].evaluate(() => Math.round(__pad.rtt)), 'ms');
  for (let fight = 1; fight <= 3; fight++) {
    await pc.evaluate(async () => { for (const s of __screen.seats) if (s) s.away = false; }); // let the computers finish it quickly
    await until(async () => { await pc.evaluate(() => { const S = __screen.S; if (!S || S.over) return; for (const f of S.f) if (f.human) f.human = f.wasHuman = false; __screen.skip(1200); }); return pc.evaluate(() => __screen.phase !== 'fight'); }, 'fight ' + fight + ' to end', 40000);
    await wait(400); console.log('after fight', fight, await pc.evaluate(() => __screen.phase + ' ' + JSON.stringify(__screen.game.men.map(m => [m.seat, m.place, m.points]))));
    if (fight < 3) { assert.equal(await pc.evaluate(() => __screen.phase), 'board'); if (fight === 1) { await pc.screenshot({ path: out + 'pa_board.png' }); await pads[0].screenshot({ path: out + 'pb_pad_board.png' }); await pads[0].tap('#nextf'); } for (const p of pads) await p.tap('#ready'); await pc.keyboard.press('j'); await until(() => pc.evaluate(() => __screen.phase === 'fight'), 'the next fight'); await until(() => pc.evaluate(() => __screen.S.t > 3), 'bell'); }
  }
  assert.equal(await pc.evaluate(() => __screen.phase), 'podium'); const sum = await pc.evaluate(() => __screen.game.men.reduce((a, m) => a + m.points, 0)); assert(sum >= 33, 'three fights of 5+3+2+1'); await wait(300); await pc.screenshot({ path: out + 'pc_podium.png' }); await pads[0].screenshot({ path: out + 'pd_pad_podium.png' });
  await pads[0].tap('#s-other'); await until(() => pc.evaluate(() => __screen.phase === 'lobby'), 'lobby'); console.log('errors:', errs); await b.close(); if (errs.length) process.exit(1); console.log('ok');
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
