# PRISMFALL: Game Plan

*A 3D action-adventure in which every world is drawn in a different art style, played from inside a computer that has stopped working properly.*

---

## 1. What the reference files have in common

| File | What it does | What Prismfall takes from it |
|---|---|---|
| **Aetherfall** (7.6 MB) | 3D Three.js RPG: character creator, jobs, HUD, nameplates, parties, encrypted chat, gamepad and touch | 3D third-person core, character creator, job/class system, HUD and panel design language (Cinzel and gold-trim panels) |
| **20 Styles Arcade** and **20 More Styles Arcade** | 40 visual styles (pixel art, neon vector, paper cutout, rubber-hose cartoon, cel-shaded comic, claymation, Ben-Day dots, blueprint, ASCII, papyrus, Bauhaus, vaporwave, pointillism…), each with its own filtered-synth soundscape | **The central hook:** each world is rendered and scored in its own art style |
| **NX-93 Field Terminal**, **Lumen OS**, **Cirrus Linux** | Complete fictional operating systems in the browser, with launchers, apps, a terminal, settings, mini-games and lock screens | The hub is a **diegetic OS**: menus, the map, the codex, saves and settings are "apps" on an in-world desktop |
| All six | One self-contained HTML file, procedural art and WebAudio sound (no external assets), keyboard, touch and gamepad, `localStorage` saves | The same technical rules apply to Prismfall |

## 2. Concept

**Logline:** When an old workstation called *PRISM* crashed, its rendering core split into eight **Shards**. Each Shard became a world drawn in one art style. You play **Echo**, a recovered background process. You travel into each Shard, defeat the corrupted "Renderer" that rules it, and take back its style. Once you own a style, you can switch to it at any time, and each style changes how the game plays.

**Three pillars**
1. **Style is mechanics.** Every art style has rules of its own. In Blueprint you can see hidden geometry, in Paper Cutout you can fold flat to slip through gaps, and in Neon Vector you dash through wireframe edges.
2. **The interface is the world.** The pause menu is a desktop OS. The map, inventory, codex, photo mode and settings are all apps inside it. As you repair PRISM, the OS gets more capable.
3. **One file, built to studio standard.** It opens instantly and runs at 60 fps on a mid-range laptop. It plays fully with keyboard, gamepad or touch. Everything is generated procedurally, and nothing comes from a stock asset pack.

All names, characters, worlds and art are original.

## 3. Core loop

```
Hub OS (PRISM desktop) ──► pick a Shard ──► explore, fight and solve puzzles in that world's style
      ▲                                              │
      │                                  collect Pixels (currency), Fragments (upgrades),
      │                                  Glyphs (lore) ── reach the Renderer boss
      └──── install OS "apps", upgrade Echo, ◄────────┘  win: unlock that style as a power
            and equip owned styles as "lenses"
```

A run inside a Shard takes 25–40 minutes. The full game takes 6–9 hours, plus post-game content.

## 4. The eight Shards

| # | Shard | Art style (render path) | Style power gained | Renderer boss |
|---|---|---|---|---|
| 1 | **Boot Sector** (tutorial) | Flat minimalist silhouettes | Basic lens switch | *POST*, a self-test golem |
| 2 | **Cartridge Coast** | 8/16-bit pixel art (low-res render target, palette quantization) | **Pixel Snap:** you snap to a grid, become immune to knockback and gain a double jump | *Sprite King* |
| 3 | **Gridline** | Neon vector wireframe (edge shader, bloom) | **Vector Dash:** dash through wireframe walls | *Raster Hydra* |
| 4 | **Foldwood** | Paper cutout diorama (flat cards, drop shadows, parallax) | **Fold:** turn paper-thin to slip through cracks or glide | *The Origamist* |
| 5 | **Inkwell Studio** | 1930s rubber-hose cartoon (sepia, film grain, wobbling lines) | **Squash & Stretch:** bounce higher and absorb impacts | *Reel Baron* |
| 6 | **Draftworks** | Blueprint (cyan background, white hidden lines) | **X-Ray Plan:** reveal hidden platforms and weak points | *Architect Prime* |
| 7 | **Kiln Hollow** | Claymation (lumpy vertices, fingerprint normal noise, stepped 12 fps animation) | **Mold:** reshape clay terrain into ramps and walls | *Gorgo the Unbaked* |
| 8 | **Terminal Depths** | ASCII/ANSI (the scene re-rendered as glyphs) | **Command:** type or pick short verbs (`open`, `lift`, `slow`) that edit the world | *ROOT*, the final boss, who cycles through all the styles |

The post-game adds **Style Gallery** challenge rooms built from the remaining arcade styles (pop art, vaporwave, Bauhaus, pointillism, papyrus, comic cel-shade), with a time trial and medals for each room.

## 5. Gameplay systems

- **Movement:** third-person character controller with a coyote-time jump, ledge grab, dodge roll and air dash. The camera is a spring arm with collision and a lock-on target.
- **Combat:** a light/heavy/charge combo string, a parry window (150 ms), a stamina-free dodge, and finishers. Enemies have telegraphs, poise and a stagger state. Each lens changes the attack properties (Pixel gives hitstop on a 1-frame grid, Vector gives piercing, Rubber-hose gives knockback juggles).
- **Lens switching:** you hold one key or button to open a radial wheel with time slowed, then pick a style. On switching, a full-screen transition shader dissolves the world into the new style in 0.4 s. Puzzles in later Shards require switching mid-jump.
- **Progression:** Echo levels up using Fragments. A skill tree has three branches (Kernel, Shader and Driver). Weapons are "Brushes" with modifiers. **Jobs** carry over the Aetherfall idea: you pick *Debugger* (melee), *Compiler* (ranged/caster) or *Overclocker* (speed), and can respec at the hub.
- **Enemies:** 24 base types (3 per Shard), each with a "glitched" elite variant, plus 8 multi-phase bosses with readable patterns. Each boss gets a short intro card in its world's style.
- **Puzzles:** 3–5 per Shard, built around that Shard's style power. Each also gets one cross-style puzzle once you own earlier powers.
- **Collectibles:** 120 Glyphs (lore entries for the Codex app), 40 Palette Swatches (cosmetic recolors), 8 hidden Developer Notes.

## 6. Hub: the PRISM OS

The hub is a full desktop, in the spirit of NX-93, Lumen and Cirrus, that grows as you play:

| App | Function | Unlocks |
|---|---|---|
| **Launcher** | Shard select, with a 3D globe of the shards | Start |
| **Echo.cfg** | Skills, job, gear | Start |
| **Codex** | Lore, bestiary, collected Glyphs | Shard 1 |
| **Map** | Per-Shard map with fog of war | Shard 1 |
| **Darkroom** | Photo mode: free camera, any owned lens, filters, saved to PNG | Shard 2 |
| **Arcade.exe** | Mini-games themed on each style, used to earn Pixels | Shard 3 |
| **Terminal** | Cheat-free console: lore commands, secrets, a speedrun timer | Shard 8 |
| **Settings** | Graphics, audio, controls remapping, accessibility | Start |
| **Saves** | Three slots, export/import as text | Start |

The OS has a boot sequence, wallpapers made from owned styles, notification toasts and a lock screen. The pause menu opens this desktop over a blurred, paused frame of the game.

## 7. Art and rendering

- **Engine:** Three.js, a pinned release minified and inlined so the file works offline, as Aetherfall does. A custom `EffectComposer`-style pass chain is written by hand to keep the size down.
- **Style system:** each style is a `Lens` object made of:
  - a material override function (for example, MeshToon with a 2-tone ramp, or a vertex-wobble ShaderMaterial)
  - a post-process stack (pixelate/quantize, Sobel edges, halftone, ASCII glyph atlas, paper grain, film flicker)
  - fog, light, sky and palette presets
  - a music and SFX patch
  
  Shards use their own lens by default, and owned lenses can be applied anywhere.
- **Geometry:** everything is procedural, built from parametric meshes, SDF-generated terrain chunks, instanced foliage and props, and characters built from primitives with a bone rig for procedural and keyframe animation.
- **UI theme:** the in-game HUD inherits the Aetherfall look (dark glass panels, gold hairlines, Cinzel headings). The OS layer uses the Lumen look (Outfit and JetBrains Mono, accent #7c5cff). Making the two layers contrast on purpose is part of the fiction.

## 8. Audio

- All audio is synthesized live with WebAudio, as in all six references. Each style gets a patch: chiptune square and triangle for Pixel, saw pads with sidechain for Vector, ukulele-and-tuba physical models for Rubber-hose, and so on.
- **Adaptive music:** a stem-based sequencer with explore, combat and boss layers that crossfade by threat level. Switching lens re-voices the same melody into the new style's instruments, so the soundtrack itself changes with the art.
- Positional SFX with a voice pool (max 24 voices), plus a master limiter.

## 9. Input, accessibility and platforms

- **Input:** keyboard and mouse, gamepad (standard mapping with on-screen glyphs that change by device), and touch (twin virtual sticks, contextual buttons, tap-to-lock). All controls can be remapped.
- **Accessibility:** subtitles, colorblind palettes for every lens, a reduce-flash option that softens the transition shaders, hold-to-toggle options, a difficulty slider (Story/Normal/Hard), aim assist, and UI scale.
- **Targets:** desktop Chrome, Firefox and Safari, plus iPad and modern phones. Quality presets are automatic (resolution scale, shadow quality, post-process count), with a manual override.

## 10. Technical architecture

The game is one `prismfall/index.html`, organised internally as clearly separated modules (IIFE namespaces):

```
CORE      loop (fixed 60 Hz sim, interpolated render), time, rng(seeded), events, save/load
INPUT     devices -> action map -> buffered intents
RENDER    renderer, LensManager, post chain, camera rig, particles, decals
WORLD     shard loader, chunk streaming, procedural generators per shard, triggers
ACTOR     character controller, combat, AI behaviour trees, bosses, hit/hurt boxes
UI        HUD, radial wheel, dialog, PRISM OS window manager + apps
AUDIO     synth voices, patches per lens, adaptive sequencer, mixer
DATA      shards, enemies, skills, items, glyph text, localisation (EN + SV)
```

Budgets: 60 fps at 1080p on integrated graphics in the "Medium" preset, under 300 draw calls through instancing, an initial file under 3 MB (excluding the inlined Three.js), and first input in under 2 s.

Saves go to `localStorage` with a versioned schema and migrations. The game autosaves at checkpoints and when the tab is hidden.

## 11. Milestones

Each milestone ends with a playable build that is committed, plus Playwright screenshot and smoke tests.

| M | Deliverable | Acceptance |
|---|---|---|
| ✅ **M0: Foundation** | File skeleton, inlined Three.js, game loop, input layer, debug overlay, save system | Cube moves with keyboard, gamepad and touch at 60 fps; saves round-trip |
| ✅ **M1: Feel** | Echo controller, camera, combat basics, one enemy, hit feedback (hitstop, shake, particles) | 5-minute graybox arena that feels good to play |
| ✅ **M2: Lens tech** | LensManager, transition shader, 3 lenses (Silhouette, Pixel, Vector), audio re-voicing | Switching a lens mid-fight works with no frame drop over 4 ms |
| ✅ **M3: Vertical slice** | Boot Sector and Cartridge Coast fully built, including the Sprite King boss, title screen and a first pass of the PRISM OS hub | 45 minutes of polished play from start to finish |
| ✅ **M4: Shards 3–5** | Gridline, Foldwood, Inkwell, with their powers, enemies and bosses | Each Shard is completable and has a puzzle that uses its power |
| ✅ **M5: Shards 6–8** | Draftworks, Kiln Hollow, Terminal Depths, ROOT finale, ending | The whole campaign can be finished |
| ✅ **M6: OS & meta** | All hub apps, skill tree, jobs, collectibles, Darkroom, Arcade.exe | 100% completion is achievable and tracked |
| ✅ **M7: Polish** | Adaptive music pass, VFX pass, accessibility, localisation, performance presets, mobile UI | Hits the budgets on low-end hardware; no blocking bugs |
| ✅ **M8: Post-game** | Style Gallery rooms, New Game+, speedrun timer | Ready to release |

## 12. Quality process

- A Playwright harness boots the game headless, runs a scripted input path through each Shard, and captures a screenshot per lens. Every milestone is checked for console errors and for frame time.
- A debug menu (backtick key) offers a teleport, a free camera, a lens override, god mode and spawning.
- Balance tables live in `DATA` so tuning does not touch logic.

## 13. Risks and fallbacks

| Risk | Mitigation |
|---|---|
| The size of a single file makes edits slow and error-prone | Strict module sections with banner comments; a small build script that concatenates `src/*.js` into the single HTML. Source stays split, and the output is one file. |
| Post-process cost on mobile | Each lens has a "lite" variant; lower the resolution before cutting effects |
| Scope (8 worlds) | M3 vertical slice is the quality bar. If time runs short, Shards 6–7 merge into one, keeping their mechanics |
| The ASCII and claymation styles are too costly | Fall back to a pre-rendered glyph atlas at quarter resolution, and stepped animation without vertex noise |

## 14. Repository layout

```
prismfall/
  PLAN.md          this document
  src/             modules (core, input, render, lenses, world, actors, ui, audio, data)
  build.mjs        concatenates src -> index.html (no dependencies)
  index.html       the game (built output, committed)
  tests/           Playwright smoke + screenshot tests
```

The existing *Harbor Light* game at the repository root is left untouched.
