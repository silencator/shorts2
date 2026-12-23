"""man.mp3 + rita.mp3 -> audio/voice.wav (story order, pauses trimmed, sped up, pitch kept) + audio/words_day01.json [[word, start, end, who]]."""
import json, os, re, subprocess
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
GAP = 0.2; SPEED = {'man': 1.22, 'rita': 1.14}; GAIN = {'man': 0, 'rita': 2.6}
# (file, from, to, pause after it in the finished video)
ORDER = [('man', 0, 21.95, .22), ('rita', 0, 3.62, .2), ('man', 22.2, 24.4, .22), ('rita', 3.62, 7.72, .3), ('man', 24.4, 69.35, .75), ('man', 69.35, 71.35, .8), ('man', 71.35, 87.72, .5), ('rita', 7.72, 11.23, .55)]
KEEP = {55.41: .42, 56.19: .34, 57.158: .34, 23.249: .4, 66.67: .5}   # longer beats: Ten. Thousand. Dollars! / an... egg? / turned around...
sil = {}
for f in SPEED:
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'audio/src/{f}.mp3', '-af', 'silencedetect=-38dB:d=0.2', '-f', 'null', '-'], capture_output=True, text=True).stderr
    sil[f] = list(zip(map(float, re.findall(r'silence_start: ([\d.]+)', e)), map(float, re.findall(r'silence_end: ([\d.]+)', e))))
W = json.load(open('audio/words.json')); out, words, T, cmd = [], [], 0.0, []
for f, a, b, after in ORDER:
    sp = SPEED[f]; s0 = [s for s in sil[f] if s[0] < b and s[1] > a]
    for s in s0:                                       # start and end on speech, not on silence
        if s[0] <= a + .02: a = max(a, s[1] - .03)
        if s[1] >= b - .02: b = min(b, s[0] + .06)
    cuts, x = [], a
    for s in s0:
        if s[0] <= a or s[1] >= b: continue
        g = next((v for k, v in KEEP.items() if f == 'man' and abs(k - s[0]) < .12), GAP) * sp
        if s[1] - s[0] > g: cuts.append((x, s[0] + g / 2)); x = s[1] - g / 2
    cuts.append((x, b)); t = T; m = []
    for p, q in cuts: m.append((p, q, t)); t += (q - p) / sp; cmd.append((f, p, q, sp))
    def at(z):
        for p, q, tt in m:
            if z <= q: return tt + max(0, z - p) / sp
        return t
    for w, ws, we in W[f'audio/src/{f}.mp3']:
        if a - .15 <= ws < b: words.append([w, round(at(ws), 3), round(at(we), 3), f])
    T = t + after; cmd.append((None, 0, after, 1))
import numpy as np
SR = 48000; buf = np.zeros(int((T + .01) * SR), np.float32); pos = 0.0
for f, p, q, sp in cmd:                                # every piece gets exactly its planned length, so word times stay true
    d = q / 1 if f is None else (q - p) / sp
    if f:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'audio/src/{f}.mp3', '-af', f'atrim={p:.4f}:{q:.4f},asetpts=PTS-STARTPTS,atempo={sp},volume={GAIN[f]}dB', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).copy()[:int(d * SR)]; k = min(200, len(x) // 4); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k)
        a = int(pos * SR); buf[a:a + len(x)] += x[:len(buf) - a]
    pos += d
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', 'audio/voice.wav'], input=buf.tobytes(), check=True)
fr = buf[:len(buf) // 800 * 800].reshape(-1, 800); env = np.sqrt((fr ** 2).mean(1)); env = np.clip(env / np.percentile(env, 96), 0, 1)
json.dump([round(float(v), 2) for v in np.convolve(env, np.ones(3) / 3, 'same')], open('audio/env_day01.json', 'w'))   # loudness per 60 fps frame: drives the mouths
# spelling back to the script
fix = {'$10': 'TEN', ',000.': 'THOUSAND DOLLARS.', '15': 'Fifteen'}
words = [[fix.get(w, w), a, b, f] for w, a, b, f in words if w != 'Four.']
json.dump(words, open('audio/words_day01.json', 'w'), indent=0)
d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', 'audio/voice.wav'], capture_output=True, text=True).stdout)
print('planned', round(T, 2), 'real', d); print(' '.join(f'{w}@{a:.2f}' for w, a, b, f in words))
