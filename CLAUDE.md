# Legends Abroad

Read `docs/plan.md` first: scope, content rule and what is left out on purpose. For artwork, read `docs/art-handoff.md` (the plan) and `docs/art-parts-guide.md` (how to make and install it).

- **Content rule:** no NSFW content, blood, gore or explicit violence, in the game, the art or any prompt.
- `main` publishes to the live game through Cloudflare.
- Plain scripts in `public/js`, no build step and no game libraries. `rules.js` is the fight and must stay free of drawing, touch and network code. It uses its own random numbers, so the same seed gives the same fight.
- Pages: `/screen` (PC), `/pad` (phone as controller), `/solo` (one person on a phone), `/artcheck` and `/artsheet` (artwork tools).
- The big screen runs the whole game. Phones only send thumbs and choices. `src/worker.js` only passes messages.
- Body sizes, joints and poses in `figure.js` are fixed, because the artwork and the fight both depend on them.
- Checks: `npm test` for the rules, `node tests/balance.cjs 240 normal screen` after changing any fighter. With `npm run dev` running and Playwright installed: `node tests/play.cjs` and `node tests/edge.cjs`.
