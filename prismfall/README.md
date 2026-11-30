# Prismfall

A 3D action-adventure in a single HTML file. See [PLAN.md](PLAN.md) for the full design and milestones.

**Status:** v1.0.0. The full campaign is complete, M0–M5:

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
node tests/mobile.cjs    # 58 checks: phone portrait + landscape with touch; overflow, overlap and tap-size audits
node tests/smoke.cjs     # 26 checks: controller, combat, lenses (arena)
node tests/story.cjs     # 15 checks: new game, collectibles, checkpoints, death/fall, encounter watchdog, upgrades, save persistence
node tests/polish.cjs    # 16 checks: draw-call budget per level, quality tiers, accessibility settings, remapping, pad layout, save merge, Swedish coverage
node tests/bosses.cjs    # 43 checks: every boss mechanic, the ending, credits and the Terminal app
node tests/traverse.cjs  # autopilot runs all eight levels spawn -> boss gate with real physics
NOPOWER=1 node tests/traverse.cjs grid,fold,ink,draft,kiln,term   # negative control: each power gate must stop the bot
```

The source lives in `src/` and is numbered by load order:

| File | Contents |
|---|---|
| `00-core` | Core helpers, saves, settings |
| `05-i18n`, `06-i18n-sv` | Localisation and the Swedish dictionary |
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
| `49-levels3` | Draftworks, Kiln Hollow, Terminal Depths |
| `72-enemies2` | Drone, Paper Crane, Toon |
| `73-enemies3` | Compass, Mud / Mudlet, Glitch |
| `75-bosses` | POST and Sprite King |
| `76-bosses2` | Raster Hydra, The Origamist, Reel Baron |
| `77-bosses3` | Architect Prime (+ Plan Nodes), Gorgo the Unbaked, ROOT |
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
| **Blueprint** | Cyanotype paper, white construction lines, screen and world grids |
| **Clay** | Stop-motion jitter at 12 fps, saturated plasticine, world-space fingerprint lumps |
| **ASCII** | The scene re-rendered as phosphor glyphs chosen by brightness, keeping a hint of colour |

All lenses live in one compiled shader, so switching only changes uniforms. A transition is a radial wipe from Echo with a prismatic fringe; it takes 0.55 s and briefly slows game time.

The music sequencer plays one shared melody and harmony, and each lens re-voices it with its own instruments, rhythm density and drums. Swing and hit sounds change per lens too.
