# Wildspin Isles

A 3D side-scrolling platformer with a chunky, saturated cartoon look. Pip the red panda runs, spins and boomerangs through four worlds: Jungle Shores, Sunstone Ruins, Frostpeak Glacier and Magma Foundry. That's 12 long levels plus 4 boss fights.

**Play:** serve this folder over HTTP (ES modules don't load from `file://`), for example `python3 -m http.server` inside `wildspin/`, then open `http://localhost:8000/`. Three.js is vendored in `js/`, so the game runs offline. Only the Google Fonts are fetched from the web.

## Features
- **Moves:** run, variable-height jump, spin attack, stomp, plus abilities you unlock along the way: **Double Jump** (1-1), **Boomerang** (1-2), **Ground Slam** (2-1) and **Spin Glide** (3-1).
- **Apples:** 100 apples give an extra life. The boomerang collects apples it touches, and the Apple Magnet pulls them in.
- **Crates:** basic, ? (apples or power-up), ★ power, life, bounce, checkpoint, BOOM (3-second fuse), VOLT (explodes on touch), steel (slam only) and iron. Break every crate in a level for its blue gem. Each level also hides a pink gem.
- **Power-ups:** Spirit Shield (stack 3 for invincibility), Turbo Sneakers, Apple Magnet and Super Star.
- **Enemies:** walkers that change with each world (crab, scorpion, penguin, robot), spiky enemies you can't stomp, flyers, seed-spitting plants and hopping frogs. Hazards include spikes, timed stakes, falling icicles, flame jets, moving lifts, crumbling platforms, ice and bounce mushrooms.
- **Bosses:** King Pincher (crab), Scarabus (flying beetle), Brrrutus (walrus) and Dr. Vexley's hover mech. Each has several phases.
- **Saving:** autosaves every 30 seconds, plus at checkpoints, ability pickups and level clears. Saving also happens when the tab is hidden, and "Continue" resumes mid-level at your last checkpoint.
- **Fullscreen by default:** the game enters fullscreen on your first tap, click or key press and locks landscape on phones. You can switch this off in Settings, and F toggles it.
- **Controls:** keyboard, gamepad (with rumble) and on-screen touch buttons. Graphics quality is automatic, and the resolution scales down dynamically on slower phones.

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | ← → / A D | Stick / D-pad | ◀ ▶ |
| Jump | Space / W / Z | A | JUMP |
| Spin (hold in air to glide) | X / J / Shift | X | SPIN |
| Boomerang | C / K | Y / RB / RT | boomerang |
| Ground slam (in air) | V / L | B / LB / LT | ⬇ |
| Pause | Esc / P | Start | ❚❚ |
| Menus | Arrows · Enter · Esc | D-pad / stick · A select · B back | tap |

Gamepads use the standard layout (Xbox/PlayStation/Switch Pro in Chrome, Edge, Firefox and Safari). Browsers only expose gamepads on secure pages (`https://` or `localhost`) and only after you press a button with the page focused. On-screen touch buttons hide automatically while a gamepad is in use.
