# Hamnljus · Harbor Light

A cozy, story-driven 2D platformer RPG set in the sleepy Swedish harbor village of Saltvik. Everything is in a single file: open `index.html` in any modern browser.

- **Story:** You inherit Grandma Ingrid's farm. Restore the harbor bit by bit and relight the old lighthouse (21-step main quest plus 26 side quests).
- **Activities:** farming (20 crops, 4 seasons, greenhouse), fishing (38 species incl. legendaries, reel minigame), foraging, mining, tree chopping, cooking (28 dishes), crafting, artisan machines, animals.
- **World:** 8 areas (farm, harbor, forest, beach, cliffs, cave, Lighthouse Isle, greenhouse), day/night cycle, weather, 4 seasonal festivals.
- **People:** 12 villagers with schedules, friendship hearts, gift tastes and rewards.
- **Long-term goals:** 9 harbor projects, museum, 30 hidden golden shells, daily requests, 22 achievements, tool upgrades.
- **Languages:** Svenska and English (switch on the title screen or in Settings).
- **Controls:** keyboard, touch (on-screen D-pad and buttons) and gamepad. Gamepad: A jump / back, B use & talk / confirm, Y menu, LB/RB cycle items. Keyboard: E confirm, Space back. Touch: ✋ confirm, ⤒ back. Fullscreen is on by default (entered on your first tap/click; toggle in Settings).
- **Saving:** autosaves to browser storage every 30 seconds, when you sleep, and when the tab is hidden; "Save & exit" in the menu returns to the title screen. Saves can be exported/imported as text in Settings.

---

# NX-93 Field Terminal

A retro console-style personal terminal in a single file: open `nx93-field-terminal.html` in any modern browser. 32 modules (clock, calculator, notes, tasks, calendar, maps, weather, encrypted vault, budget, Unix-style shell, synth, games and more), keyboard, touch and gamepad controls, all data stored locally.

- **Launcher:** press `Ctrl+K` (or `/`) to search modules and commands; also in **Go ▸ Launch…**.
- **Alarms & timers:** running timers, stopwatches and snoozes survive reloads; alarms that were due while the tab was asleep still fire (up to 2 hours late); alarms can be snoozed; system notifications appear when the tab is in the background (permission is asked when you set your first alarm or timer).
- **Security:** the access code is stored as a salted, iterated SHA-256 hash (older saves are upgraded on the next unlock).
- **Offline:** when served over HTTP(S), `nx93-sw.js` caches the terminal so it opens without a connection.
- **Accessibility:** honors the system "reduce motion" setting.
