# 20 More Styles Arcade 3D

A three.js rebuild of *20 More Styles Arcade*: 20 games, each in its own art style and with its own synthesized soundtrack.

- `index.html`: the built, self-contained game. Open it in a browser; it loads three.js r158 from cdnjs.
- `src/`: the 3D engine (`00_engine.js`) and one file per game.
- `original.html`: the 2D original. The soundtracks, menu, input, gamepad and touch code are taken from it.
- `build.py`: assembles `index.html` from the original and `src/`. Run `python3 build.py`.
