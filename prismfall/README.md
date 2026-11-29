# Prismfall

A 3D action-adventure in a single HTML file. See [PLAN.md](PLAN.md) for the full design and milestones.

**Status:** M0 (foundation) and M1 (feel) are done. This build is a playable arena prototype.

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
| Pause | Esc or P | Start | II |
| Debug overlay | ` (then 1–6: god, spawn, brute, kill all, slow-mo, heal) | Back | – |

## Develop

```
node build.mjs          # concatenates src/*.js + vendor/three into index.html
node tests/smoke.cjs    # headless Playwright run: 19 gameplay checks + screenshots in tests/out/
```

The source lives in `src/` and is numbered by load order:

| File | Contents |
|---|---|
| `00-core` | Core helpers |
| `10-input` | Input handling |
| `20-audio` | Audio |
| `30-render` | Rendering and camera |
| `40-world` | World and collision |
| `50-fx` | Effects |
| `60-player` | Player |
| `70-enemies` | Enemies |
| `80-ui` | UI |
| `90-game` | Game loop |

`index.html` is the built output and is committed so the game can be played straight from the repository.

Three.js r158 (MIT) is vendored in `vendor/`.
