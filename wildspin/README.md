# Wildspin Isles

A 3D side-scrolling platformer with a chunky, saturated cartoon look. Pip the red panda runs, spins and boomerangs through four worlds: Jungle Shores, Sunstone Ruins, Frostpeak Glacier and Magma Foundry. That's 12 long levels plus 4 boss fights.

**Play:** serve this folder over HTTP (ES modules don't load from `file://`), for example `python3 -m http.server` inside `wildspin/`, then open `http://localhost:8000/`. Three.js is vendored in `js/`, so the game runs offline. Only the Google Fonts are fetched from the web.

## Long-term content
- **32 stages:** the 16 Classic stages, plus a **Night Remix** of every stage. Each remix is longer and harder, under a moonlit sky with fireflies, and ends in a Nightmare boss with more HP that starts fights angrier. Beating a world's boss unlocks its remixes, and the foundry turns into the toxic-green *Toxic Foundry* at night.
- **12 Time Trials:** each one unlocks once you clear its Classic level. Yellow clock crates freeze the timer for 1–3 seconds. Gold, silver and bronze targets are shown per level, and medals appear on the map.
- **Wild Run:** an endless run in any world you've reached. It is generated as you play, gets harder with distance, and gives you 3 lives per run. Best distances are saved per world. A **Daily Run** uses the same course for every player each day.
- **Apple Bank and Shop:** every apple you collect is also banked. Spend it on 42 cosmetics: 10 furs, 12 hats, 8 scarves, 6 shoes and 6 spin trails. Some items can only be unlocked with trophies (Royal Crown, Halo, Golden fur, Phantom fur).
- **43 Trophies:** each one shows its progress and pays out bonus apples. They cover clears, gems, medals, distances, daily streaks, enemies, crates, playtime and more.
- **Gems:** 48 in total, two per non-boss stage in both Classic and Night Remix.

## Presentation
- **Rendering:** HDR pipeline with 4× MSAA, soft multi-level bloom (collectibles, sparks, lava and night lamps glow), ACES tone mapping, a colour grade per world, vignette and subtle film grain. Damage, explosions and boss hits add a red edge pulse, chromatic aberration and camera flashes. A boss's final blow plays a beat of slow motion, and the camera looks down when you drop fast.
- **Audio:** a shared reverb, detuned pad chords under every song, swing, A-A-B-A song sections with drum fills, crossfades between tracks, and music that muffles while paused. Footsteps change with the surface (grass, sand, snow, stone, wood and metal), common sounds get slight pitch variation, and menus play hover and tick sounds.
- **UI:** branded loading screen with tips and real progress, animated logo, panels that pop in with staggered contents, a blurred game behind menus, results that count up, and an intro banner per level. Includes an app icon and web manifest so the game can be installed.
- **Accessibility:** settings for screen shake (Full / Reduced / Off), camera flashes and bloom & effects. The game respects `prefers-reduced-motion`. The Low graphics preset turns post-processing off for older devices.

## Features
- **Moves:** run, variable-height jump, spin attack, stomp, plus abilities you unlock along the way: **Double Jump** (1-1), **Boomerang** (1-2), **Ground Slam** (2-1) and **Spin Glide** (3-1).
- **Apples:** 100 apples give an extra life. The boomerang collects apples it touches, and the Apple Magnet pulls them in.
- **Crates:** basic, ? (apples or power-up), star (power-up), life, bounce, checkpoint, BOOM (3-second fuse), VOLT (explodes on touch), steel (slam only) and iron. Break every crate in a level for its blue gem. Each level also hides a pink gem.
- **Power-ups:** Spirit Shield (stack 3 for invincibility), Turbo Sneakers, Apple Magnet and Super Star.
- **Enemies:** walkers that change with each world (crab, scorpion, penguin, robot), spiky enemies you can't stomp, flyers, seed-spitting plants and hopping frogs. Hazards include spikes, timed stakes, falling icicles, flame jets, moving lifts, crumbling platforms, ice and bounce mushrooms.
- **Bosses:** King Pincher (crab), Scarabus (flying beetle), Brrrutus (walrus) and Dr. Vexley's hover mech. Each has several phases.
- **Saving:** autosaves every 30 seconds, plus at checkpoints, ability pickups and level clears. Saving also happens when the tab is hidden, and "Continue" resumes mid-level at your last checkpoint.
- **Fullscreen by default:** the game enters fullscreen on your first tap, click or key press and locks landscape on phones. You can switch this off in Settings, and F toggles it.
- **Controls:** keyboard, gamepad (with rumble) and on-screen touch buttons. Graphics quality is automatic, and the resolution scales down dynamically on slower phones.

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | Arrow keys / A D | Stick / D-pad | left / right arrows |
| Jump | Space / W / Z | A | JUMP |
| Spin (hold in air to glide) | X / J / Shift | X | SPIN |
| Boomerang | C / K | Y / RB / RT | boomerang |
| Ground slam (in air) | V / L | B / LB / LT | down arrow |
| Pause | Esc / P | Start | pause button |
| Menus | Arrows · Enter · Esc | D-pad / stick · A select · B back | tap |

Gamepads use the standard layout (Xbox/PlayStation/Switch Pro in Chrome, Edge, Firefox and Safari). Browsers only expose gamepads on secure pages (`https://` or `localhost`) and only after you press a button with the page focused. On-screen touch buttons hide automatically while a gamepad is in use.
