# Broke to $10K, Day 1 "The Ticket"
- `cast.js` every character (Benny, Rita, the moth, the buyer, dogs, chicken suit) + props + scratch card. `set.js` 3D sets: room, front door + hallway, street, stage. `film.js` shot list, transitions, counter, captions, grade.
- Voice: `tools/voice.py` puts the two recordings in story order, cuts pauses to 0.2 s, speeds up (man 1.22x, Rita 1.14x, pitch kept), writes word times + mouth loudness. Longer beats kept at "an egg?", "Ten. Thousand. Dollars!" and before "The moth ate the ticket."
- Recordings, sound effects and videos are not in git (the repo is public). Sounds: Epidemic Sound through Higgsfield.
- Build: `python3 tools/voice.py`, `node render.mjs --cuts`, `python3 tools/mix.py`, `bash tools/master.sh`, `tools/render_final.sh`, `python3 tools/assemble.py`.
- Review: `tools/stills.sh dir n t1,t2`, then `tools/sheet.sh dir out.jpg cols`. Always look at the frames just before and after each cut.
- Speed: matte (Lambert) materials and anisotropy 2 halved the render time. 4680 frames take about 1 hour on 4 cores.
- Story state for Day 2: $8, TV and lamp sold, the mattress is still there, the egg is alive, the moth is fat, Rita found the TV listing. Vote: DOGS or CHICKEN.
