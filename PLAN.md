# Abyss & Cosmos: build plan

A single-file (`abyss-cosmos.html`), offline-capable, mobile-first interactive museum about the deep sea and outer space.

## 1. Concept and art style
- **Theme: "The Museum of Extremes".** The lobby sits on a horizon line, with the ocean below and the sky above. One wing dives down to 10,935 m and the other flies out to the edge of the observable universe.
- **Art style: "bioluminescent observatory".** Near-black navy backgrounds, glowing line art, glass display cases, and museum-plaque typography (a serif display face with spaced small caps). Ocean pages use cyan and teal. Space pages use violet and gold.
- All artwork is procedural (inline SVG and canvas), so no external images are needed and the file stays self-contained.

## 2. Fullscreen and mobile
- The splash screen has an "Enter the Museum" button that calls `requestFullscreen()`. Browsers require a user gesture for this, so it can't happen automatically on load. It uses the webkit fallback and fails gracefully on iPhone Safari, which has no element fullscreen. Home-screen meta tags let the app run standalone there instead.
- Fullscreen is on by default and is re-requested on the next tap after the user leaves it. There is a toggle in Settings and in the top bar.
- Layout uses `100dvh`, safe-area insets, a bottom tab bar, 44 px touch targets, and a canvas pixel ratio capped at 2. Animations pause when the tab is hidden, and there is a reduced-motion option.

## 3. Sections
| Section | What it does |
|---|---|
| **Lobby** | Horizon hero, daily featured exhibit, continue-where-you-left-off, rank and progress |
| **The Descent** (deep dive) | Scroll 0 → 10,935 m. Live HUD for depth, pressure, temperature, light and zone. The background darkens and marine snow drifts. Creatures sit at their real depths alongside landmarks (scuba record, Titanic, Everest comparison). Zone quick-jump. |
| **The Ascent** (space voyage) | Logarithmic scroll from the Kármán line to 46.5 billion light-years. HUD for distance, AU, light-travel time and Voyager travel time. Stops for planets, moons, comets, stars, nebulae and galaxies. |
| **Collections** | About 40 ocean and 40 space exhibits with search and filters. Each exhibit page has art, a stat plaque, facts, "did you know", related items, read-aloud and a favourite button. |
| **Labs** (7) | Pressure (crushed cup and Boyle's-law balloon), Colour Fade (light absorption with depth), Bioluminescence (touch-glow plankton and a counter-illumination demo), Gravity (weight, jump height, drop test), Light Speed, Orbit Sandbox (fling planets, n-body), Size Lineup |
| **Quiz Hall** | Ocean, Space, Mixed and Daily Challenge modes. A hand-written bank plus questions generated from exhibit data, with explanations, streaks and XP. |
| **Timeline** | About 40 milestones of ocean and space exploration, filterable |
| **Glossary** | About 50 terms with search |
| **Passport** | Stamp grid for every exhibit (silhouette until visited), ranks, about 18 badges, stats |

## 4. Long-term engagement
- Collectible stamps, ranks from Cadet to Legend, and badges, all saved in `localStorage`.
- Daily featured exhibit and daily quiz, both seeded by date.
- Randomised quizzes drawing on more than 150 possible questions, plus open-ended sandbox labs.
- Optional generative ambient audio (WebAudio): a low drone in the ocean and a shimmer pad in space.

## 5. Architecture
- Plain HTML, CSS and JS with no build step and no dependencies. A hash router (`#home`, `#dive`, `#ascent`, `#gallery/ocean`, `#ex/<id>`, `#labs`, `#lab/<id>`, `#quiz`, `#timeline`, `#glossary`, `#passport`).
- `DATA` (exhibits, quiz, timeline, glossary) → `ART` (SVG generators per creature and object kind) → `VIEWS` (one render function per route) → `LABS` (canvas mini-apps with start and stop lifecycle) → `STORE` (progress persistence).

## 6. Build steps
1. Shell: CSS design tokens, splash, top bar, tab bar, router, store.
2. Data: exhibits, landmarks, quiz bank, timeline, glossary.
3. Procedural art generators.
4. Descent and Ascent journeys with HUD and particles.
5. Collections and exhibit pages.
6. Labs.
7. Quiz, timeline, glossary, passport and badges.
8. Test in headless Chromium at phone and desktop sizes, fix issues, commit.

## 7. Later improvements
- Global search (`/` or the magnifier) across exhibits, labs, glossary terms and timeline events, with arrow-key navigation.
- Keyboard shortcuts (`?` lists them): ←/→ between exhibits, `N` for the next journey stop, `1`–`4` and Enter in quizzes, `F` favourite, `L` listen.
- The lobby has a "Continue where you left off" card. Rank-up toasts and a day streak appear in the lobby and Passport.
- Progress backup: export and import as a JSON file from Settings.
- Share button on exhibits (Web Share, or copy link). Galleries can be sorted and show a result count. Glossary deep links (`#glossary/<term>`).
- Accessibility: focusable, keyboard-activatable cards; `role=switch` toggles; dialog focus management; live-region toasts; `aria-current` tabs; reduced motion on by default when the OS asks for it.
- Fixes: exhibit art no longer clipped in the display case; the back button never leaves the app; pointer-cancel no longer leaves labs stuck mid-drag; smooth scrolling respects reduced motion; per-page document titles and a favicon.
