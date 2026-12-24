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
- Tested with computer players: a chapter takes about 7 minutes on Easy and Normal, almost without restarts.

## Hard, as asked by the owner after the co-op playtest, 24 December 2026
Easy stays as it is, because this is a family game. Normal is unchanged too. Hard replaces the old co-op Hard:
- **Every hit from a Magpie, and from traffic, does five times the damage it does on Easy.**
- **Energy starts empty and comes only from beaten Magpies.** It does not refill by itself, from hitting or from being hit. A Runner is worth 45 (about a third of a special move), a Slinger 60, a Bruiser 130. Every player still standing gets it. With more players each Magpie gives each of them a little less, because there are more Magpies.
- Energy is kept for the next stage. After a loss, players get back what they had at the checkpoint.
- During the boss fight, small Magpies climb in four times, so there is energy to earn there. Each time is also a checkpoint: after a loss the boss comes back with the health he had then.
- The Magpies think as on Easy. Tested with smarter ones as well: even the strongest computer player could not finish.
- With computer players a strong team tries again up to about twice in each stage, a weaker one five times or more.
- The free-for-all and the cup keep their own Hard.

## Kept out of this chapter
Pick-up weapons, levelling up, shops, saved progress, computer team-mates, voices.

# Chapter 2, Hong Kong: built 25 December 2026

The owner chose the three places on 24 December 2026, and sent photos of the promenade and the tram station on 25 December. The owner said to build the suggested twists and endings. Scenery: `public/js/stages2.js`. Pictures from the game: `art/reference/coop-promenade.png`, `coop-station.png`, `coop-tram.png` and `coop-peak.png`.

**Link from chapter 1:** the map in the safe is torn in half. The Magpies in Tsim Sha Tsui have the other half.

| | Place | Twist | Ends with |
|---|---|---|---|
| 1 | **Tsim Sha Tsui promenade, nightfall.** The whole skyline across the water under a deep blue sky | **The light show.** Beams from the towers sweep slowly along the promenade. Magpies love shiny things, so any caught in a beam stop and stare, wide open | **Blackout.** A big Magpie pulls the plug and the skyline goes dark. He swings a stolen spotlight, the only light left. Beat him, the city lights up again, and he drops the other half of the map: the Peak |
| 2 | **Peak Tram station, night.** The curved stone front with glowing letters, the red ticket office, the queue posts, the black pool that mirrors the fight. Then on board | **The slope.** Once the tram leaves, the floor tilts and everyone slides towards the back. Suitcases roll down the aisle. A Magpie who slides out of the open end is out | Where the two trams pass each other, a second gang jumps across, led by two big Magpies |
| 3 | **The Peak.** The viewing terrace above the city lights, just before dawn: the pavilion with yellow tiles and red pillars, stone lions on the wall, the city far below | **The wind.** Flags show which way it blows. A gust pushes everyone, carries jumps further, and bends arrows and firecrackers | **Second boss: the Kite** |

**From the photos**
- The promenade must not feel like the pier again. There the water was at the front and people could fall in. Here it lies behind a railing at the back, and the skyline is the show.
- Beams move slowly and lights fade in and out. Nothing flashes, for people who are sensitive to it.
- Left out: the wax museum's name and its figures of real people. The red office only says TICKETS. The stone front carries our own words, such as TO THE PEAK.

### The Kite
The opposite of the Strongbox: thin, quick and up in the air on a big pair of kite wings.
- **Three attacks:** a swoop along one lane (his shadow shows which), firecrackers dropped from above, and a beat of his wings that blows everyone back.
- **How to beat him:** he has to land for a moment after each swoop. A jump attack, an arrow or a special move while he swoops brings him down, tangled in his own strings.
- **When he falls:** he really had the cup, but throws it up to a waiting airship. The chase leaves Hong Kong.

### How it works
- **Light show:** two beams move along the promenade. A Magpie who walks into one stands still for about two seconds, a big one for a little less. After that he is used to it for seven seconds. Players are not affected.
- **Blackout:** the last big Magpie, the Spotlight, brings it. His glare takes a second to build, then stuns anyone in front of him, other Magpies too. Blocking stops it.
- **The tram** is its own room. It follows the station straight away, without a results page, and has three fights that get steeper. A bell and a marked lane warn of a suitcase about 1.5 seconds ahead. A jump clears it.
- **The Kite:** about a second of warning before a swoop. Any hit while he is low brings him down for nearly four seconds. He rests on the ground after each flight, then beats his wings before he takes off.
- **Wind:** a flutter first, then about three seconds of gust.
- On Hard the Kite has 20% less health than on the other levels, because he is out of reach most of the time.
- Computer players finish the chapter in about 6 to 8 minutes on Easy and Normal, almost without restarts. On Hard a strong player tries again up to twice in most stages and up to about four times against the Kite.
- After chapter 1 the last page offers chapter 2. The lobby has a chapter and a stage choice.

# Later chapters: ideas only
- **Chapter 3, another world city.** For example Singapore: a hawker centre, the giant garden trees at night, a boat on the river.
- **Last chapter, the temple above the clouds** at dawn, where drifting cloud hides part of the fight until someone rings the bell. The boss would be Madam Magpie, the gang's leader, who steals one player's special move and uses it herself.
