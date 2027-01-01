# LINKFIELD

An original first-person spatial puzzle game. The whole game lives in one HTML file. Open linked gateways, carry momentum through them, and escape the calibration chambers.

**Play:** https://linkfield.vercel.app, or open `index.html` in a modern browser (WebGL 2). The 3D engine and fonts load from CDNs on first run; on the live site a service worker then keeps the game playable offline and installable.

## Features
- 26 hand-built campaign chambers in two acts: cubes, buttons, scrub fields, gratings, plasma pellets, hard-light bridges, launch plates, moving platforms, coolant pits, and floor-to-ceiling gateway drops in Act II (Extended Calibration)
- Endless Calibration: procedurally generated chambers from 9 puzzle blueprints, getting harder with depth
- Daily Calibration: a date-seeded run, the same for everyone that day
- Bronze, silver and gold medals per chamber (par time and gateway count), 20 achievements, and a hint that reveals usable panels
- Baked area lighting with soft shadows, volumetric light shafts, multisampled HDR rendering with bloom, and animated coolant and gateways
- Signal conduits on the floor that trace every switch to what it powers, and a reticle that shows whether a panel accepts a gateway
- Results screen after each chamber with medal, targets, personal best, and instant retry
- Adaptive generative score, positional sound, surface-aware footsteps, controller rumble
- Accessibility: colour-blind gateway palettes, reduced camera motion, subtitle size and toggle
- Voiced facility announcer: every narrator line is spoken with the best English voice on the device, with subtitles synced to the speech, music ducking while it talks, and settings for announcer volume and voice choice
- Keyboard and mouse, gamepad, and touch controls (mobile-friendly, landscape)
- Fullscreen by default, and autosave every 30 seconds plus on pause or close

## Controls
| Action | Keyboard / mouse | Gamepad | Touch |
|---|---|---|---|
| Move / look | WASD / mouse | Left / right stick | Left thumb pad / drag right side |
| Teal / magenta gateway | Left / right click | LT or LB / RT or RB | A / B buttons |
| Jump | Space | A | Arrow button |
| Grab / drop | E | X | GRAB |
| Hint | H | Y | Pause menu |
| Restart / pause | R / Esc | Hold Back / Start | Pause button |

Every texture, model and sound is generated in code. Voiceovers use the browser's built-in speech synthesis (Web Speech API), so there are no audio files. Available voices depend on the device and browser.

## Files
`index.html` is the complete game. `sw.js`, `manifest.webmanifest`, the icons and `og.jpg` only add offline play, installation and link previews.
