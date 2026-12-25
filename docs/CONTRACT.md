# THORNWAKE: build contract

An original third-person open-world dark-fantasy RPG in Three.js (WebGL2).

## Identity (binding on every module)
- Hero: Isaura Venn, a bell-warden and former bell-founder. Woman in her late thirties, weathered brown skin, dark umber hair
  going grey, coiled and pinned up under a founder's leather cap band: no braid, no loose face strands. Waxed ochre hooded cloak
  with the wardens' cast-ring mark on the back, slate-blue quilted coat, a wooden bell-yoke across the shoulders with a coil of
  rope and one small bronze bell. Weapon: the Clapper, a long-hafted axe with a bell-clapper as its counterweight. Shield: a tall
  curved segment of a broken bronze bell, green at the rim. Rune-lantern on the hip. The bell must read first at any distance.
- Magic is bell tones: Toll (shockwave), Ember (fire), Stillness (slow field).
- World: the Sallow Reach, a drowned fen rising through birch and fir to highland crags. Villages use
  turf roofs, tarred planks, whalebone-like arched ridge beams and bell-posts. Gables end in small bell-frames, never crossed
  horns. Marks are cast rings and tally notches, never spirals or runic knotwork.
- Enemies: mire-stag (antlered bog giant), husks (reed-bound drowned), gale-hounds.
- Everything is ours: names, story, characters, HUD layout, icons, music. Do not imitate any existing
  game's characters, props, places, HUD, quests or text. Reference screenshots measure rendering quality only.

## Rules
- Units are metres, Y up. Sun, wind, time and quality come from `ctx`; never create your own.
- A module exports `async function createX(ctx)` returning `{ update(dt, t), dispose? }`.
- Modules talk through `ctx` and `ctx.events`. Edit only the files you own; ask the lead for contract changes.
- `src/world/heightfield.js` is the only source of ground height, slope, roads, water and biome masks.
- Assets are CC0 or authored here. Record each in `public/assets/CREDITS.md`. Textures are webp, 2K at most.
  Total assets stay under 200 MB, and distant places stream in.
  What loads before play starts stays under 100 MB on high and 45 MB on low. Heavy downloads go to `.cache/`, which git ignores.
- Instancing and LOD for anything repeated. Target 60 fps at 1080p on a mid-range GPU:
  under 1500 draw calls and under 4M triangles per frame.
- No per-frame allocation in update loops.

## Verification
- `node tools/shot.mjs --view <name> --out .shots/x.png` renders a named view.
- This container has software rendering only, so never claim a frame rate measured here.
- A builder does not grade its own work. A separate critic looks at the image.

## Platforms (binding)
- Desktop, gamepad and phones/tablets in landscape are all first class. `ctx.platform.touch` says which UI to show.
- `ctx.platform.setFullscreen(bool)` / `.fullscreen` / `.canFullscreen`. Fullscreen is on by default from the first gesture.
- `ctx.events` emits `autosave` every 30 s and whenever the page is hidden. The save module listens; the handler must be synchronous.
- Phones default to quality `low`: under 350 draw calls, 700k triangles and about 350 MB of GPU memory, textures at 1K or less,
  a 30 fps target, and dynamic resolution. Every module must honour `ctx.quality`.
- Input switches live between touch, gamepad and keyboard; prompts follow the last device used.

## Gameplay interfaces (binding)
- `ctx.timeScale` (0..1) is set by the game modules. main.js already scales `dt` for player, creatures, npcs and the clock; nobody else should.
- `ctx.inputLocked` is true while a menu, dialogue or title is open.
- `ctx.combat.damagePlayer(amount, attackerPosition)` returns 'dodged' | 'parried' | 'blocked' | 'hit'. Creatures call it and never lower player health themselves.
- `ctx.spawnCreature(kind, x, z)`, kind 'husk' | 'hound' | 'stag', returns the object also held in `ctx.creatures`.
- `src/game/cast.js` exports the named NPCs (id, name, position, look) for actors/npcs.

## World interfaces (binding)
- `ctx.vegetation.clear(x, z, r)` removes grass, plants, trees and rocks, with their colliders, inside r metres. Vegetation loads before
  the village, which calls it up to about 900 times at load, so calls only record circles and the rebuild happens once.
- `ctx.decks = [{ x, z, hx, hz, yaw, y0, y1 }]` are walkable tops (boardwalks, causeway). Height runs y0 to y1 along local +X.
  Standing height is the higher of ground and deck, unless the walker is clearly below the deck.
- `ctx.village.restore('tarnhold', room, on)` returns a promise. Rooms: hall, forge, maproom, beds, belloft, garden, walls.
  Saved rooms are restored at load, before the player can reach them. `ctx.village.places[id].spots` gives people positions per site.
