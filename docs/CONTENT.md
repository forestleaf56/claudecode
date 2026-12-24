# Content plan: a game worth staying in

All original to Thornwake: no plots, names, creatures, places, card games or lines from existing works.
Quality first. A quest ships only if it has a reason, a turn and a consequence. No fetch quests with a coat of paint.

## New sites (x, z). Flat pad, road or path to each, waypoint, clearing
| id | place | what it is |
|---|---|---|
| saltmarket | 730,210 | Walled salt traders' camp, second hub: shops, moot, contracts |
| oxbow | -560,250 | Flooded farmstead |
| lowreach | 121,763 | Lamp-keeper's hamlet on stilts |
| tarnhold | -570,-340 | Ruined warden house the player restores as a home |
| glassquarry | 660,-280 | Quarry of black glass, delve entrance |
| rookery | -470,-20 | Forest camp of the Unlisted, people struck from the parish rolls |
| parish | -460,570 | Nether Sallow: drowned streets, delve entrance |
| windstair | 120,-720 | Mountain pass ruin, delve entrance |
| eelweirs | 400,600 | Eel-fishers' platforms |
| blackmere | -740,-140 | Tarn where something large lives |
| kilns | 500,-50 | Charcoal kilns, always smoking |

## Story
- Main quest in three acts, 14 or more stages: the bell at Marrow (exists), the warden order's own part in the drowning, and
  the Fourth Bell. Choices in act one change people, places and dialogue in act three. Four endings.
- At least 16 side quests with choices, each tied to a named person who remembers the outcome.
- Three companions' threads (Tamsin, Joss, an Unlisted scout) with trust that unlocks help in the field.
- Three standings (Harrowmere, Saltmarket, the Unlisted) that alter prices, access, patrols and quests, and pull against each other.

## Systems that keep giving
- Restoring bells: 12 small wayside bells. Each one repaired visibly changes its district: safer roads, returning people, new trade.
- Hunts: 10 authored named beasts with clues, a weakness to discover and a reward that changes play, then an endless board of
  seeded hunts that combine creature, trait, place, weather and hour.
- Delves: three handmade underground places with puzzles built on the tones, plus one seeded delve that gets deeper and harder.
- Tarnhold: rebuild it room by room; each room adds something (garden, forge, map room, bell loft, beds for guests).
- Crafting: gear tiers, 20 or more tinctures and oils, 24 bell-runes that alter tones and axe skills so builds feel different.
- Living world: day and night schedules, weather that changes encounters, roaming events (at least 20 authored, state-aware),
  seasons of the fen that move water level and forage.
- Our own table game, Ninefold, played with tally sticks: simple rules, real decisions, opponents with habits.
- Bestiary, songs, and 60 or more short readable finds that together tell the story of the flood.
- Level cap 40 with scaling encounters, four difficulty levels, and a Second Ringing after the ending that keeps the build, adds
  new enemy behaviour and changes scenes.

## Creatures to add (silhouettes first, all ours)
reed-widow (stilt-legged weaver of the shallows), kiln-wight (ash body, ember seams), slate-ram (armoured crag charger),
lantern-eel (ambushes from water), the Unrung (hollow armoured wardens, elite), the Tarn Mother (boss), the Fourth Ringer (final boss).

## Engineering
- Content is data: one file per quest under src/game/quests/, loaded on demand; a validator checks every id, place, item and branch.
- Everything reads from a seeded generator so a hunt or delve can be saved and reloaded exactly.
- Old saves migrate; never drop progress.
- tools/content-test.mjs simulates every quest to every outcome without rendering, in under a minute.
- State the honest playtime from measured quest lengths. Do not pad it.
