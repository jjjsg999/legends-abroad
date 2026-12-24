# Co-op design: chapter 1, Hong Kong

**Agreed with the owner on 24 December 2026:** the three stages, chapter 1 ending with the ferry boss, and building for the PC with phones as controllers.

**Built on 24 December 2026.** The rules are in `public/js/coop.js`, the scenery in `public/js/stages.js`. Pictures from the game: `art/reference/coop-central.png`, `coop-pier.png` and `coop-ferry.png`.

## Story
On the opening night of the tournament, the Legends Cup is stolen by the Magpies, a gang of masked thieves who love anything shiny. The four rivals team up to get it back. The story is told in one or two lines before and after each stage. No long scenes.

## Stages
Stages 1 and 2 move from left to right and last about two to four minutes each. Stage 3 is one room and one fight.

| | Place | Twist | Ends with |
|---|---|---|---|
| 1 | **Central crossing, dusk.** The glass bridge building in front of IFC, the yellow box junction, taxis, minibuses and an open-top bus | **Traffic lights.** On green, a vehicle drives across. It bounces away anyone in its lane, friend or foe | A big Magpie arrives by minibus. Once he is beaten, the gang escapes in it through the harbour tunnel |
| 2 | **Star Ferry pier, Tsim Sha Tsui, evening.** The cream and green pier building, the clock tower, a ferry alongside, Hong Kong Island across the water | **The water's edge.** Knock or throw a Magpie off the pier and he is out at once. A player who falls in climbs back with a little less health | Two big Magpies guard the gangway. Beat them and jump aboard as the ferry leaves |
| 3 | **On board the Star Ferry, night.** Dark timber windows, life rings, wooden benches, city lights outside | **A narrow aisle** between two rows of benches, about half the usual depth. There is little room to step aside | **First boss: the Strongbox** |

The pier photos were taken on the Kowloon side, looking back at Hong Kong Island. The escape through the harbour tunnel explains how everyone gets there from Central.

### The Strongbox
A huge, slow Magpie with the gang's safe strapped to his back. He is a first boss, so he should feel big but be easy to beat.
- **Lots of health, and single light hits do not stagger him.** His health grows with the number of players.
- **Three slow attacks, each with a wind-up of about a second:** a swinging arm, a stomp that shakes the deck, and a charge along the aisle.
- **How to beat him:** roll or jump clear of the charge. He crashes into the end wall and stands dizzy for a few seconds, open to everything.
- **Hits from behind clang off the safe** and do about a third of the damage, so the best place is in front of him.
- **When he falls,** the safe bursts open and coins fly out. The cup is not inside, only a clue that leads to the next chapter.

## The Magpies
Black and white clothes and a beaked mask, so nobody mistakes them for a player.
- **Runner:** quick and weak, comes in groups.
- **Slinger:** keeps away and throws firecrackers. They bang and stun.
- **Bruiser:** big, and shrugs off single hits. Best taken by two players together.

## Rules
- 1 to 4 players on one team. Team-mates cannot hurt each other. The fight's rules already support this.
- More players means more Magpies, not tougher ones.
- A knocked-out player gets up when a team-mate stands beside them for three seconds.
- If everyone is down, the stage restarts from its last checkpoint. No limited lives.
- Hits show stars and sparks. Beaten Magpies drop something shiny and run away.

## As built
- The lobby has a "Start at stage" choice, so any stage can be tried straight away.
- Someone who scans the code in the middle of a stage joins it at once. If a phone drops out, the computer stands in until it is back.
- Players can change fighter between stages. Everyone starts each stage with full health.
- Alone, a player takes 28% less damage, because nobody can help them up.
- On Hard the Strongbox has 30% more health.
- Tested with computer players: a chapter takes about 7 minutes on Easy and Normal, almost without restarts. On Hard expect to try again a few times, most of all with two players on the pier.

## Kept out of this chapter
Pick-up weapons, levelling up, shops, saved progress, computer team-mates, voices.

## Next chapter, not in this build
The mystical place moves here. An idea to keep, which may change when chapter 2 is designed: a temple above the clouds at dawn, where drifting cloud hides part of the fight until someone rings the bell. The boss there would be Madam Magpie, the gang's leader, who steals one player's special move and uses it herself.
