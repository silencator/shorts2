#!/bin/bash
# film_day02.js = the day 1 engine (film.js head + tail, with the day 2 changes in parts/) + shots_day02.part.js
cd "$(dirname "$0")/.." && cat parts/head_day02.js shots_day02.part.js parts/tail_day02.js > film_day02.js && node --check film_day02.js 2>&1 | head -5
