# Prismfall

A 3D action-adventure in a single HTML file. See [PLAN.md](PLAN.md) for the full design and milestones.

**Status:** M0–M4 are done: five Shards, six lenses and five bosses. The M3 vertical slice is still the opening:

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

  Each power works only while its lens is active, so you switch lenses between platforms.
- **Proving Ground** on the title screen is the combat sandbox, with all lenses available.
- Progress is stored in 3 save slots, and Continue resumes from the hub.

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
| Quick lens | 1 Prism · 2 Vector · 3 Pixel · 4 Silhouette · 5 Paper · 6 Toon | – | – |
| Pause | Esc or P | Start | II |
| Debug overlay | ` (then G god, N shardling, B brute, X kill all, M slow-mo, H heal) | Back | – |

## Develop

```
node build.mjs          # concatenates src/*.js + vendor/three into index.html
node tests/smoke.cjs     # 26 checks: controller, combat, lenses (arena)
node tests/story.cjs     # 13 checks: new game, collectibles, checkpoints, death/fall, upgrades, save persistence
node tests/bosses.cjs    # 29 checks: all five bosses: patterns, phases, reflects, lens shield, tiles, cages, slits, gantry
node tests/traverse.cjs  # autopilot runs all five levels spawn -> boss gate with real physics
NOPOWER=1 node tests/traverse.cjs grid,fold,ink   # negative control: each power gate must stop the bot
```

The source lives in `src/` and is numbered by load order:

| File | Contents |
|---|---|
| `00-core` | Core helpers |
| `10-input` | Input handling |
| `20-audio` | Audio |
| `30-render` | Rendering and camera |
| `35-post` | HDR target, bloom and the lens uber-shader |
| `40-world` | Level loader and builder, themes, collision (lens-phased, moving and hazard boxes) |
| `45-props` | Checkpoints, collectibles, pickups, triggers, encounters, exit portal |
| `47-levels` | Arena, hub backdrop, Boot Sector, Cartridge Coast, lore |
| `50-fx` | Effects |
| `60-player` | Player |
| `70-enemies` | Enemies (Shardling, Brute, Sentry, Crab) and projectiles |
| `48-levels2` | Gridline, Foldwood, Inkwell Studio |
| `72-enemies2` | Drone, Paper Crane, Toon |
| `75-bosses` | POST and Sprite King |
| `76-bosses2` | Raster Hydra, The Origamist, Reel Baron |
| `80-ui` | HUD, KERN dialogue, menus |
| `85-lens` | Lens manager, wheel and transitions |
| `88-os` | PRISM OS hub |
| `90-game` | Game loop |

`index.html` is the built output and is committed so the game can be played straight from the repository.

Three.js r158 (MIT) is vendored in `vendor/`.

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

All lenses live in one compiled shader, so switching only changes uniforms. A transition is a radial wipe from Echo with a prismatic fringe; it takes 0.55 s and briefly slows game time.

The music sequencer plays one shared melody and harmony, and each lens re-voices it with its own instruments, rhythm density and drums. Swing and hit sounds change per lens too.
