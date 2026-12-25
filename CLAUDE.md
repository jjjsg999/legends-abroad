# Legends Abroad

Read `docs/plan.md` first: scope, content rule and what is left out on purpose. Painted artwork is deferred: all art is drawn in code, in `figure.js` and `picture.js`. Notes for later are in `docs/art-handoff.md` and `docs/art-parts-guide.md`.

- **Content rule:** no NSFW content, blood, gore or explicit violence, in the game, the art or any prompt.
- `main` publishes to the live game through Cloudflare.
- Plain scripts in `public/js`, no build step and no game libraries. `rules.js` is the fight and must stay free of drawing, touch and network code. It uses its own random numbers, so the same seed gives the same fight.
- `coop.js` is the co-op chapters on top of `rules.js`, with the same limits. `stages.js`, `stages2.js` and `stages3.js` draw the scenery of chapters 1, 2 and 3. Read `docs/coop-design.md` before changing either.
- Pages: `/screen` (PC), `/pad` (phone as controller), `/solo` (one person on a phone), `/artcheck` and `/artsheet` (artwork tools).
- The big screen runs the whole game. Phones only send thumbs and choices. `src/worker.js` only passes messages.
- Two kinds of room: four-letter codes, and a group's permanent room (`#r.<24 characters>`) that the J Games Library links to. Read "Group rooms" in `docs/plan.md` before touching `worker.js`, `net.js`, or the connection parts of `screen.js` and `pad.js`. Never write a real room name in this public repo.
- Body sizes, joints and poses in `figure.js` are fixed, because the artwork and the fight both depend on them.
- Checks: `npm test` for the rules, `node tests/balance.cjs 240 normal screen` after changing any fighter. With `npm run dev` running and Playwright installed: `node tests/play.cjs`, `node tests/edge.cjs`, `node tests/solo.cjs`, `node tests/group.cjs` and `node tests/coop-play.cjs [address] [phones]`. After changing the relay: `npm run test:room`. After changing co-op waves or enemies: `node tests/coop-bots.cjs 6 clumsy`.
