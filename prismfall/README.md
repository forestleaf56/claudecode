# Prismfall

A 3D action-adventure in a single HTML file. See [PLAN.md](PLAN.md) for the full design and milestones.

**Status:** v1.4.0. Every milestone in the plan is done (M0–M8). The full campaign is complete:

- 8 Shards, 9 lenses and 9 boss fights: 7 Renderers, ROOT, and POST in the tutorial.
- An ending with credits.
- A post-game Terminal app.

The opening is the M3 vertical slice:

- **New Game** plays a boot sequence and drops you into **Boot Sector**, Shard 1, a tutorial world drawn in the Silhouette lens. Its boss is POST, a self-test golem.
- Clearing it opens the **PRISM OS** hub, a recovery-mode desktop with these apps:
  - Launcher
  - Echo.cfg (upgrades)
  - Codex (lore and bestiary)
  - Arena.exe
  - Saves
  - Settings
- From the hub you can enter **Cartridge Coast**, Shard 2, an 8-bit beach drawn in the Pixel lens. Its boss is the Sprite King. The Coast is also where you find **Pixel Snap**, a double jump in Pixel lens.
- **M4 adds three more Shards**, each opened by clearing the one before it in the Launcher:

  | Shard | Native lens | Power found there | Renderer (boss) |
  |---|---|---|---|
  | **Gridline** | Vector | **Vector Dash**: dash through wire walls | Raster Hydra |
  | **Foldwood** | Paper, a new lens | **Fold**: glide, and pass through paper slits | The Origamist |
  | **Inkwell Studio** | Toon, a new 1930s rubber-hose lens | **Squash & Stretch**: a much higher jump | Reel Baron |

  | **Draftworks** | **Blueprint** (new) | **X-Ray Plan**: stand on unbuilt plan platforms | Architect Prime: shielded by Plan Nodes you break in Blueprint |
  | **Kiln Hollow** | **Clay** (new) | **Mold**: strike clay columns to raise or lower them | Gorgo the Unbaked: hurt by slamming a column up under him |
  | **Terminal Depths** | **ASCII** (new) | **Command**: run terminal nodes (C / Back / CMD) | **ROOT**: the finale |

  Each power works only while its lens is active, so you switch lenses between platforms. Terminal Depths ends in a gauntlet that needs every power in turn.

  **ROOT** can only be hurt in its aura lens, which keeps changing. It borrows the other Renderers' attacks, and twice it raises a firewall that you take down by running four terminal nodes. Beating it plays the ending and credits, and unlocks the **Terminal** app in PRISM OS, a small shell for checking your save stats and reading the lore glyphs you've collected.
- **Proving Ground** on the title screen is the combat sandbox, with all lenses available.
- Progress is stored in 3 save slots, and Continue resumes from the hub.

## Meta and post-game (M6, M8)

- **Echo levels up.** XP comes from defeats, bosses, glyphs, fragments, collectibles and Shard clears. Each level grants a skill point (up to level 13).
- **Skill tree** in Echo.cfg. Three branches of four skills, bought in order. Respec is free at the hub.

  | Branch | Skills |
  |---|---|
  | Kernel | +15 integrity · half guard chip damage · regenerate out of combat · Second Boot (survive one lethal hit per Shard) |
  | Shader | +8% damage · stronger crits on staggered foes · +20% heavy/spin/plunge · Style Shift (+35% for 3 s after a lens switch) |
  | Driver | +6% speed · +40 ms parry window · pixel magnet (+15% pixels) · an extra air dash |

- **Jobs**, switchable any time at the hub:
  - **Debugger** (melee): +15% combo damage; combo finishers heal.
  - **Compiler** (caster): finishers and charged spins also fire a homing bolt; −10% melee damage.
  - **Overclocker** (speed): +12% speed, longer dodges, an extra air dash; takes 10% more damage.
- **Collectibles.** Every Shard hides 3 **palette swatches** and 1 **developer note**, each visible only in one lens; a spark trail gives them away in other lenses. Most need a return visit with a later lens. Swatches are outfits you wear in the Echo.cfg wardrobe; notes are read in the Codex.
- **New PRISM OS apps:**
  - **Map** (after Shard 1): a survey of each Shard with fog of war that clears as you explore, and markers for glyphs, fragments, swatches, notes, checkpoints and the portal.
  - **Darkroom** (after Shard 2): **photo mode** from the pause menu. Fly the camera, switch lenses (including Gallery styles you have earned), apply filters (Mono, Sepia, Vivid, Cool, Noir), hide Echo and take shots. The roll keeps 8 photos; save any as PNG or set it as the desktop wallpaper.
  - **Arcade.exe** (after Shard 3): three mini-games that pay pixels and award medals: **Snap Catch** (Pixel), **Vector Run** (Vector, after Gridline) and **Ink Beat** (rubber-hose rhythm, after Inkwell Studio).
  - **Gallery** (post-game): the **Style Gallery**, six time-trial rooms drawn in six new lenses: **Pop Art**, **Vaporwave**, **Bauhaus**, **Pointillism**, **Papyrus** and **Comic**. Collect six frames (one is the reward for winning the room's fight), then reach the portal. Bronze for finishing, silver within 135% of par, gold at par.
- **Completion** is tracked in Saves and with the Terminal `completion` command: Shards, glyphs, fragments, swatches, notes, skills, upgrades, arcade medals and gallery medals.
- **New Game+** (Saves, after the ending): the Shards reset and every enemy and Renderer gets +50% health and +35% damage per cycle (up to three). You keep your level, skills, job, upgrades, lenses, powers and collectibles.
- **Speedrun timer** (Settings): an in-game run clock with per-Shard splits against your best. Runs are timed per New Game / New Game+ cycle; the Terminal `speedrun` command lists your splits and best run.

## Play

Open `index.html` in a modern browser. It works offline because Three.js is inlined, though fonts load from Google Fonts when online.

| Action | Keyboard / mouse | Gamepad | Touch |
|---|---|---|---|
| Move / look | WASD / mouse (click to capture) | Sticks | Left / right side drag |
| Attack (3-hit combo) | LMB or J | X | ATK |
| Heavy (hold to charge a spin) | RMB or K | Y / RT | HVY |
| Plunge | Heavy in the air | Y in the air | HVY in the air |
| Jump (hold for height) | Space | A | JUMP |
| Dodge / air dash | Shift | B | DODGE |
| Parry (hold to guard) | Q or F | LB / LT | PARRY |
| Lock-on | Tab, R or MMB | RB / R3 | LOCK |
| Lens wheel (hold, aim, release) | E + mouse/WASD | L3 + stick | LENS, then tap |
| Quick lens | 1 Prism · 2 Vector · 3 Pixel · 4 Silhouette · 5 Paper · 6 Toon · 7 Blueprint · 8 Clay · 9 ASCII | – | – |
| Run terminal command | C | Back | CMD |
| Pause | Esc or P | Start | II |
| Debug overlay | ` (then G god, N shardling, B brute, X kill all, M slow-mo, H heal) | – | – |

## Mobile, gamepad and getting stuck

- **Touch:**
  - The left side of the screen is a virtual stick and the right side is camera look.
  - Action buttons sit along the right edge, and information stays at the top.
  - The **LENS** and **CMD** buttons appear once they do something.
  - Menus scroll on short landscape screens.
- **Gamepad:** every screen works without a mouse: title, save slots, boot skip, gameplay, pause, settings, every PRISM OS app, the lens wheel, terminal nodes, results and credits.
  - **D-pad:** moves focus, and scrolls windows that have nothing to focus.
  - **A:** confirms.
  - **B:** goes back.
  - **Start:** pauses.
  - **Back:** runs terminal nodes.
- **Getting stuck:**
  - Falls return you to the last safe ground.
  - Death returns you to the last checkpoint and resets the fight.
  - Flying enemies stay leashed to their arena.
  - An **encounter watchdog** removes any enemy that ends up stranded outside the arena, or that nobody has touched for 75 s, so a fight's barriers always open.
  - Exit portals arm after a moment, so victory lines always finish before you leave.

## Settings, accessibility and performance

- **Saving:** the game autosaves every 30 seconds of play (a small spinner in the corner shows it), and also on pause, Shard clears, closing the tab and switching away.
- **Fullscreen** is on by default. Browsers only allow it after a user gesture, so it starts on your first click, tap or key press and again whenever you start playing. Turn it off in Settings. iPhone Safari does not support web fullscreen; add the page to the Home Screen there instead.

- **Quality presets:** Low, Medium, High and Auto.
  - Low drops shadows, MSAA and bloom, and halves particle counts.
  - Auto watches frame time and steps down, all the way to Low on weak devices.
  - Static level geometry is batched, so every Shard draws in under 300 draw calls.
- **Accessibility:**
  - Game speed from 50% to 100%.
  - Assist mode: no damage, and falls don't hurt.
  - Reduce motion: no screen shake or camera kick, and fast lens transitions.
  - UI scale and large text.
  - Colour aid: boss weak-lens auras are also named in text.
  - Haptics on/off.
- **Controls:**
  - Every keyboard action can be remapped in Settings → Controls. Esc always pauses.
  - The gamepad layout can be Xbox or Nintendo (swaps A/B and X/Y).
- **Language:** English and Svenska. Everything is translated: UI, KERN's dialogue, all 40 lore entries, boss names and credits.
- **Music and atmosphere:**
  - Every Shard has its own generated song, which shifts into a faster minor boss mode during fights.
  - Every lens re-voices the instruments.
  - Each world has its own ambient particles.

## Develop

```
node build.mjs          # concatenates src/*.js + vendor/three into index.html
node tests/campaign.cjs  # 35 checks: whole game through the real UI: New Game -> 8 Shards -> ROOT -> credits -> Continue
node tests/gamepad.cjs   # 33 checks: every screen driven by a mocked standard gamepad only
node tests/mobile.cjs    # 78 checks: phone portrait + landscape with touch; overflow, overlap and tap-size audits
node tests/smoke.cjs     # 26 checks: controller, combat, lenses (arena)
node tests/story.cjs     # 15 checks: new game, collectibles, checkpoints, death/fall, encounter watchdog, upgrades, save persistence
node tests/fracture.cjs  # 12 checks: a 16-room run with real physics and bosses, every puzzle segment, elites, boons, perks, Phoenix, daily seed, trophies, early-access gating
node tests/meta.cjs      # 34 checks: XP, skills, jobs, collectibles, map, photo mode, arcade, all 6 gallery rooms cleared with real physics, NG+, speedrun, Swedish
node tests/polish.cjs    # 16 checks: draw-call budget per level, quality tiers, accessibility settings, remapping, pad layout, save merge, Swedish coverage
node tests/bosses.cjs    # 43 checks: every boss mechanic, the ending, credits and the Terminal app
node tests/traverse.cjs  # autopilot runs all eight levels spawn -> boss gate with real physics
NOPOWER=1 node tests/traverse.cjs grid,fold,ink,draft,kiln,term   # negative control: each power gate must stop the bot
```

The source lives in `src/` and is numbered by load order:

| File | Contents |
|---|---|
| `00-core` | Core helpers, saves, settings |
| `05-i18n`, `06-i18n-sv`, `07-i18n-sv-meta`, `08-i18n-sv-fracture` | Localisation and the Swedish dictionaries |
| `10-input` | Input handling |
| `20-audio` | Audio |
| `30-render` | Rendering and camera |
| `35-post` | HDR target, bloom and the lens uber-shader |
| `40-world` | Level loader and builder, themes, collision (lens-phased, moving and hazard boxes), bevelled geometry, surface detail |
| `41-backdrop` | Far-field ridges, clouds and landmarks for each Shard |
| `45-props` | Checkpoints, collectibles, pickups, triggers, encounters, exit portal |
| `47-levels` | Arena, hub backdrop, Boot Sector, Cartridge Coast, lore |
| `50-fx` | Effects |
| `60-player` | Player |
| `70-enemies` | Enemies (Shardling, Brute, Sentry, Crab) and projectiles |
| `48-levels2` | Gridline, Foldwood, Inkwell Studio |
| `49-levels3` | Draftworks, Kiln Hollow, Terminal Depths |
| `49-levels4` | Style Gallery: one course generator for six time-trial rooms (geometry, frames, bot route) |
| `72-enemies2` | Drone, Paper Crane, Toon |
| `73-enemies3` | Compass, Mud / Mudlet, Glitch |
| `75-bosses` | POST and Sprite King |
| `76-bosses2` | Raster Hydra, The Origamist, Reel Baron |
| `77-bosses3` | Architect Prime (+ Plan Nodes), Gorgo the Unbaked, ROOT |
| `80-ui` | HUD, KERN dialogue, menus |
| `85-lens` | Lens manager, wheel and transitions |
| `87-meta` | XP and levels, skill tree, jobs, swatches and developer notes, map survey, completion, New Game+, speedrun timer |
| `88-os` | PRISM OS hub |
| `91-fracture` | Fracture Runs (room generator, boons, perks, daily, scoring) and Trophies |
| `89-apps` | Map, Darkroom (photo roll, PNG export, wallpaper), Arcade.exe mini-games, Gallery launcher |
| `90-game` | Game loop |

`index.html` is the built output and is committed so the game can be played straight from the repository.

Three.js r158 (MIT) is vendored in `vendor/`.

## Fracture Runs, elites and trophies (v1.4)

The long-tail mode. Unlocks once Cartridge Coast is restored, in the **Fracture.exe** app.

- **Endless, seeded runs.** Each room is generated from the run's seed and drawn in a random style you own (campaign lenses plus any Style Gallery lens you have a medal in). Rooms are:
  - **Fights:** an arena with cover, locked until cleared; waves and enemy count grow with depth.
  - **Traversals:** four puzzle segments built from Echo's powers: rising stones, moving platforms, pillars, **phase stones** (alternate between two lenses mid-jump), wire walls (Vector Dash), paper slits (Fold), high ledges (Squash & Stretch), unbuilt bridges (X-Ray Plan) and wide gaps (Pixel Snap double jump). Only powers you own are used.
  - **A Renderer every fifth room:** the campaign bosses you have beaten, each with its arena set pieces.
- **Boons** after every room (pick one of three): 18 run upgrades such as Leech Shader, Volatile Pixels, Compiler Core, Glass Cannon, Spare Boot Sector and Style Surge. Bosses offer rare picks; a heal is always offered when you are hurt.
- **Scaling:** enemies gain about 11% health and 6% damage per depth, elites get more common, and damage carries between rooms. Death ends the run.
- **Elites** ("glitched" variants, also in New Game+ campaigns): double health, a halo and one trait: *swift*, *armored* (only heavy attacks get through), *splitting* (bursts into shardlings) or *volatile* (explodes after death).
- **Prisms** are earned from score, elites, bosses and hidden prism pickups, and buy permanent **perks**: Vitality I–III, Head Start, Reroll, Fourth Option, Prism Lens and Phoenix Process.
- **Daily run:** one seed per date for everyone, with a mutator (Glass World, Elite Surge, Bounty, Fragile or Boss Rush), a daily best and a day streak.
- **Trophies app:** 33 long-term goals across every mode (campaign, collectibles, arcade, gallery, New Game+, Fracture depth 5 to 50, elites, dailies), each paying prisms once.

## Art pass (v1.3)

Everything is still generated in code; this pass replaced prototype shapes with designed ones.

- **Echo** is sculpted from lathe-turned and extruded forms on the same animation rig: a helmet with a curved visor band, a breastplate, belt and tabard, shoulder pads, gauntlets, boots, a two-segment cloth scarf with follow-through, a prism pack, and a bevelled Brush blade with a glowing core. Body parts share one vertex-coloured material and are merged per rigid part, so the model costs about the same to draw as the old one. Outfits repaint it by role.
- **Enemies** have real anatomy: crystal-cluster shardlings with blade claws, stone-and-crystal golem brutes, domed crabs with pincers and jointed legs, and lens-eyed sentry turrets.
- **Worlds** get a far field from `41-backdrop`: layered low-poly ridges on both sides and past the end of each Shard (fog turns them into aerial perspective), cloud banks, and themed landmarks (Boot Sector monoliths, Coast palm islands, Gridline neon pylons over wire ranges, Foldwood paper pines, Inkwell smokestacks, Draftworks cranes, Kiln Hollow furnaces, Terminal Depths data towers). All instanced or merged: a few draw calls per Shard.
- **Rendering:** ambient occlusion from depth (half resolution, medium and high quality), a prefiltered environment map built from each world's sky for ambient fill and reflections, bevelled level geometry with world-aligned UVs, and world-space surface variation on level materials.
- **Bosses:** POST is a BIOS golem with a CRT head and pixel face, vented chassis, piston arms and exhaust stacks; the Origamist a paper sorceress with a folded robe, crane wings and a pleated fan; Architect Prime a drafting titan built from a protractor, set square, compass legs and blueprint mantle; ROOT an obsidian crystal colossus whose outline glows in its aura lens, with a mask, shard crown, shard hands and gyroscope rings. The Sprite King, Raster Hydra, Reel Baron and Gorgo keep their existing designs.
- **Style Gallery rooms** have their own horizons too: pop-art hills, vaporwave neon ranges, Bauhaus forms, a pointillist forest, papyrus pyramids and comic-book towers.
- Every level stays under the 300 draw-call budget.

## Rendering pipeline

The scene renders into a half-float target with 4× MSAA and a depth texture. A quarter-resolution bloom (bright pass, then a separable blur) runs on that. A single lens shader then does tone mapping (ACES), conversion to sRGB, and the active lens:

| Lens | How it is drawn |
|---|---|
| **Prism** | Bloom and mild chromatic aberration |
| **Vector** | Edges from the inverse-depth Laplacian and luminance, a neon world-space floor grid, scanlines |
| **Pixel** | A screen grid about 320 cells wide, depth outlines, Bayer dithering, an original 16-colour palette |
| **Silhouette** | Atmospheric depth bands, a banded dusk sky, rim lines, emissive accents kept bright |
| **Paper** | Posterized colour, cream cut-out edges from depth, offset drop shadows, paper-fibre grain |
| **Toon** | Sepia ink tones, outlines that "boil" at 12 fps, film grain, flicker, scratches, vignette |
| **Blueprint** | Cyanotype paper, white construction lines, screen and world grids |
| **Clay** | Stop-motion jitter at 12 fps, saturated plasticine, world-space fingerprint lumps |
| **ASCII** | The scene re-rendered as phosphor glyphs chosen by brightness, keeping a hint of colour |

All lenses live in one compiled shader, so switching only changes uniforms. A transition is a radial wipe from Echo with a prismatic fringe; it takes 0.55 s and briefly slows game time.

The music sequencer plays one shared melody and harmony, and each lens re-voices it with its own instruments, rhythm density and drums. Swing and hit sounds change per lens too.
