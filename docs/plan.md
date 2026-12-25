# Legends Abroad: build plan

## Content rule
This game has no NSFW content, no blood, no gore and no explicit violence. It applies to the game, the artwork and every image prompt.
Hits show sparks, stars and dust. Arrows vanish on contact. Knocked-out fighters see stars.

## First build
In:
- One web address. A PC opens the big screen, a phone opens the solo game.
- 1 to 4 phones join the big screen by QR code, as controllers only. One player can use the PC keyboard.
- Free-for-all, with computer fighters filling empty places, so one person can play alone.
- A cup of three fights, decided on points. On the PC, and on a phone alone since the first playtest.
- One arena: the rooftop.
- Four fighters: Heavyweight boxer, Kung fu striker, Olympic archer, Wizard.
- Computer levels: Practice, Easy, Normal, Hard.

Out, for now: co-op, story, special enemies, bosses, pick-up items, more arenas, accounts, saved progress, multiplayer without a big screen.

## After it
Agreed order:
1. Playtest.
2. Co-op stages, with their own design stage first. Light story, and varied stages agreed with the owner before building.

### Next build: agreed, 24 December 2026
1. **Playtest fixes and one matching look.** Fix what the playtest finds. Redraw the rooftop and hit effects in code so they match the fighters.
2. **Co-op basics.** 1 to 4 players on one team against waves of enemies, in a stage that moves along. Difficulty follows the number of players.
3. **Enemies and a boss.** Three enemy types that fight differently, and an easy, high-health first boss.
4. **First chapter: Hong Kong.** Three stages with a light story: the Central crossing in front of IFC, the Star Ferry pier, and the first boss on board the ferry. The mystical place moves to chapter 2. Draft: `docs/coop-design.md`.

It ends at a second playtest.

**Status, 24 December 2026:** all four are built and live, published to `main` with the owner's approval. The version before co-op is commit `7e4cac3`.

### After the co-op playtest, 24 December 2026
The owner played co-op alone on a TV with a phone: "it's wonderful". Asked for a punishing Hard, with Easy kept for family play. Built and live since 25 December 2026, see `docs/coop-design.md`. Not tested yet by the owner: co-op with two or more people.

**Chapter 2** (Tsim Sha Tsui promenade, Peak Tram, the Peak) was built on 25 December 2026 and published to `main` with the owner's approval. The version before it is commit `5a566ba`.

**After the playtest of 25 December 2026** (published the same day):
- Kai hits twice as hard in co-op, as the owner asked. Not in the free-for-all, the cup or the solo phone game: there the four are even (each wins 21 to 28% of fights), and doubling him would win him 68%.
- The big screen keeps the PC awake while the game is in view, and lets it sleep again after 30 minutes without a touch. It cannot stop a manual lock, a closed laptop lid, a work policy or the TV's own timer.

**Chapter 3** (the tower and 天龍軒, Tsing Ma Bridge, the airport) was published to `main` on 25 December 2026 with the owner's approval, together with the group rooms below. The version before all of this is branch `backup-before-library-room` (commit `3296b7e`). Next: the owner's playtest of chapter 3, then agree what to change and chapter 4. Design: `docs/coop-design.md`.

## Frozen requirement
**A PC is always present.** Decided by the owner on 24 December 2026. Design for the big screen with phones as controllers. The solo phone game that is already live stays as it is, and gets no new features.

## Deferred
- **Playing without a PC** (24 December 2026). Least urgent. That covers co-op alone on a phone, and several phones together. Alone on a phone is a small job, because `rules.js` and `coop.js` know nothing about screens. Several phones without a PC is a separate project: each phone would need its own live copy of the fight, kept in step over the internet.
- **Painted artwork** (24 December 2026). The owner is happy with the look drawn in code, and separate artwork is not worth the effort for now. Do not start it unless the owner asks. The notes and tools stay in `docs/art-handoff.md` and `docs/art-parts-guide.md`.

## Rules for original art
All fighters are our own: original faces, names and outfits. No real person's likeness, and no names, characters or signature costumes from films or other games.
No code or art from Little Fighter 2 or from projects based on it.

## Status of the first build, 24 December 2026
Finished, played by the owner on a phone, and live at https://legends-abroad.jjjsg999.workers.dev.

How it differs from the first idea: phones talk to the PC through the Cloudflare room only. A direct phone-to-PC link over home Wi-Fi was planned as well, and is left out until a playtest shows that it is needed. The lobby shows each phone's delay.

## Playtest
1. Open the address on the PC and press J to play alone on the keyboard. Try one cup on Easy and one on Normal.
2. Add phones by scanning the code. Look at the delay on each card in the lobby.
3. Worth noting down: does a press feel instant, can thumbs find the buttons without looking, is any fighter too strong or no fun, can everyone follow their own fighter, is a cup the right length?

### Second playtest: co-op
1. Choose Co-op, stage 1, Easy. Play once alone, then with a second player.
2. Worth noting down: is it clear where to go, can everyone find their fighter in a crowd, are the traffic warning and the boss's wind-ups easy to read, does helping a friend up feel good, which stage is too long or too short?

## Known limits
- In computer-only duels the Boxer beats the Striker about 86% of the time. With four fighters they are even.
- Balance is tuned with computer players, not people.

## Group rooms, for the J Games Library

The owner's library page links straight into a group's own permanent room, so nobody types or scans a code. The library lives in its own repo and is changed only in its own chat. **The game never calls it and works fully without it.**

| Link | Opens |
|---|---|
| `/screen#r.<room>` | the big screen, in the group's room |
| `/pad#r.<room>.<number>.<name>` | that person's phone. It takes a free place by itself |
| `/pad#r.<room>` | a guest's phone. The QR code holds this link. It asks before it joins, like a four-letter code |

- `<room>` is 24 characters, 0-9 and a-f. It is the group's key: never write a real one in this repo (it is public) or on the big screen. The part after `#` is not sent to the server by the browser. The room's name travels in the game's own connection, the person's number and name only in a message after connecting.
- **One big screen at a time.** A second one is told so and can take over with "Use this screen instead". The phones move with it, and the first screen's fight stands still. It can take the room back the same way.
- **No big screen:** phones stay connected and wait, then join by themselves when it opens.
- **The same person in a new tab** on the same phone gets the same place back.
- **`Library`** in `src/worker.js` is what the library may ask: `table(room)` tells who is connected and whether a big screen is open. It only reads. Keep helpers outside that class, because the library can call every method in it.
- Four-letter codes, `/solo` and the keyboard are unchanged: compared side by side with the version before.
- Checks: `npm run test:room` (the relay, with a stand-in library from `tests/library`) and `node tests/group.cjs [address]` (real pages).
- The version before group rooms is on branch `backup-before-library-room`.
