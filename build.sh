#!/bin/sh
# Concatenate source parts into the single-file game.
cd "$(dirname "$0")"
cat src/00_head.html src/01_core.js src/02_data.js src/03_world.js src/04_render.js src/05_draw.js src/06_actors.js src/07_story.js src/08_dialogue.js src/09_ui.js src/10_main.js src/99_tail.html > index.html
echo "built index.html ($(wc -c < index.html) bytes)"
