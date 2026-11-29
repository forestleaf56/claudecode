# Prismfall

A 3D action-adventure in a single HTML file. See [PLAN.md](PLAN.md) for the full design and milestones.

**Status:** M0 (foundation), M1 (feel) and M2 (lens tech) are done. This build is a playable arena prototype with four switchable art styles, or *lenses*: Prism, Vector, Pixel and Silhouette.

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
| Quick lens | 1 Prism · 2 Vector · 3 Pixel · 4 Silhouette | – | – |
| Pause | Esc or P | Start | II |
| Debug overlay | ` (then G god, N shardling, B brute, X kill all, M slow-mo, H heal) | Back | – |

## Develop

```
node build.mjs          # concatenates src/*.js + vendor/three into index.html
node tests/smoke.cjs    # headless Playwright run: 26 gameplay + lens checks, screenshots in tests/out/
```

The source lives in `src/` and is numbered by load order:

| File | Contents |
|---|---|
| `00-core` | Core helpers |
| `10-input` | Input handling |
| `20-audio` | Audio |
| `30-render` | Rendering and camera |
| `35-post` | HDR target, bloom and the lens uber-shader |
| `40-world` | World and collision |
| `50-fx` | Effects |
| `60-player` | Player |
| `70-enemies` | Enemies |
| `80-ui` | UI |
| `85-lens` | Lens manager, wheel and transitions |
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

All lenses live in one compiled shader, so switching only changes uniforms. A transition is a radial wipe from Echo with a prismatic fringe; it takes 0.55 s and briefly slows game time.

The music sequencer plays one shared melody and harmony, and each lens re-voices it with its own instruments, rhythm density and drums. Swing and hit sounds change per lens too.
