# Broke to $10K, Day 1 "The Ticket"
- `cast.js` every character (Benny, Rita, the moth, the buyer, dogs, chicken suit) + props + scratch card. `set.js` 3D sets: room, front door + hallway, street, stage. `film.js` shot list, transitions, counter, captions, grade.
- Voice: `tools/voice.py` puts the two recordings in story order, cuts pauses to 0.2 s, speeds up (man 1.22x, Rita 1.14x, pitch kept), writes word times + mouth loudness. Longer beats kept at "an egg?", "Ten. Thousand. Dollars!" and before "The moth ate the ticket."
- Recordings, sound effects and videos are not in git (the repo is public). Sounds: Epidemic Sound through Higgsfield.
- Build: `python3 tools/voice.py`, `node render.mjs --cuts`, `python3 tools/mix.py`, `bash tools/master.sh`, `tools/render_final.sh`, `python3 tools/assemble.py`.
- Review: `tools/stills.sh dir n t1,t2`, then `tools/sheet.sh dir out.jpg cols`. Always look at the frames just before and after each cut.
- Speed: matte (Lambert) materials and anisotropy 2 halved the render time. 4680 frames take about 1 hour on 4 cores.
- Story state for Day 2: $8, TV and lamp sold, the mattress is still there, the egg is alive, the moth is fat, Rita found the TV listing. Vote: DOGS or CHICKEN.

# Day 2 "The Chicken" (69.6 s, 4176 frames, 50 shots)
- `film_day02.js` is generated: `parts/head_day02.js` (engine) + `shots_day02.part.js` (the shots, edit here) + `parts/tail_day02.js` (counter, captions, pose), joined by `tools/build_day02.sh`. `cast2.js`: front-facing dogs, dog lady, bride, priest, guests, big egg, chick. `set2.js`: MR. CLUCK, fountain, wedding, hiring sign, pizza plan. `cast.js` got `suit`, `oneShoe` and `up` for Benny (day 1 drawings unchanged). `sheet2.html` shows the new cast.
- `index.html` opens day 2; `?day=1` opens day 1.
- Build: `python3 tools/words.py`, `python3 tools/voice_day02.py`, `bash tools/build_day02.sh`, `node render.mjs --cuts`, `python3 tools/mix_day02.py`, `bash tools/master.sh`, `bash tools/render_final.sh 5.8`, `python3 tools/assemble.py out/day02-final.mp4 4176`.
- A page error now stops the renderer at once instead of hanging.
- Story state for Day 3: $8, 13 days left, one shoe lost, still in the chicken suit, the TV is paid back, the egg hatched and the chick thinks Benny is its mother, Rita knows about it, the moth had its day off.
