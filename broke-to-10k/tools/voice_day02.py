"""Day 2: man.mp3 + rita.mp3 -> audio/voice.wav + audio/words_day02.json + audio/env_day02.json. Same method as voice.py (day 1)."""
import json, os, re, subprocess
import numpy as np
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
GAP = 0.2; SPEED = {'man': 1.22, 'rita': 1.14}; GAIN = {'man': 0, 'rita': 2.6}; SR = 48000
# (file, from, to, pause after it in the finished video, who)
ORDER = [('man', 0, 39.45, .22, 'man'), ('man', 39.45, 42.4, .25, 'benny'), ('man', 42.4, 69.15, .55, 'man'), ('rita', 0, 4.1, .5, 'rita'), ('man', 69.15, 78.68, .75, 'man'), ('rita', 4.1, 7.39, 1.5, 'rita')]
KEEP = {1.832: .3, 54.933: .42, 73.708: .62, 77.457: .6}   # longer beats: a chicken... / The egg / now has... / the egg...
sil = {}
for f in SPEED:
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', f'audio/src/{f}.mp3', '-af', 'silencedetect=-38dB:d=0.2', '-f', 'null', '-'], capture_output=True, text=True).stderr
    sil[f] = list(zip(map(float, re.findall(r'silence_start: ([\d.]+)', e)), map(float, re.findall(r'silence_end: ([\d.]+)', e))))
W = json.load(open('audio/words.json')); words, T, cmd = [], 0.0, []
for f, a, b, after, who in ORDER:
    sp = SPEED[f]; s0 = [s for s in sil[f] if s[0] < b and s[1] > a]; a0, b0 = a, b
    for s in s0:
        if s[0] <= a + .02 or s[0] < a0 < s[1]: a = max(a, s[1] - .03)
        if s[1] >= b - .02: b = min(b, s[0] + .06)
    cuts, x = [], a
    for s in s0:
        if s[0] <= a or s[1] >= b: continue
        g = next((v for k, v in KEEP.items() if f == 'man' and abs(k - s[0]) < .12), GAP) * sp
        if s[1] - s[0] > g: cuts.append((x, s[0] + g / 2)); x = s[1] - g / 2
        elif s[1] - s[0] < g - .05: cuts.append((x, s[0] + .1)); cuts.append((None, 0, g / sp - (s[1] - s[0]) / sp)); x = s[0] + .1
    cuts.append((x, b)); t = T; m = []
    for c in cuts:
        if c[0] is None: cmd.append((None, 0, c[2], 1)); t += c[2]; continue
        p, q = c; m.append((p, q, t)); t += (q - p) / sp; cmd.append((f, p, q, sp))
    def at(z):
        for p, q, tt in m:
            if z <= q: return tt + max(0, z - p) / sp
        return t
    for w, ws, we in W[f'audio/src/{f}.mp3']:
        if not (a0 - .1 <= ws < b0 - .05): continue
        for s in sil[f]:
            if s[0] - .2 <= ws < s[1] < we: ws = s[1]              # a word never starts inside a silence
        words.append([w, round(at(ws), 3), round(at(we), 3), who])
    T = t + after; cmd.append((None, 0, after, 1))
buf = np.zeros(int((T + .01) * SR), np.float32); pos = 0.0
for f, p, q, sp in cmd:
    d = q if f is None else (q - p) / sp
    if f:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'audio/src/{f}.mp3', '-af', f'atrim={p:.4f}:{q:.4f},asetpts=PTS-STARTPTS,atempo={sp},volume={GAIN[f]}dB', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).copy()[:int(d * SR)]; k = min(200, len(x) // 4); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k)
        i = int(pos * SR); buf[i:i + len(x)] += x[:len(buf) - i]
    pos += d
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', 'audio/voice.wav'], input=buf.tobytes(), check=True)
fr = buf[:len(buf) // 800 * 800].reshape(-1, 800); env = np.sqrt((fr ** 2).mean(1)); env = np.clip(env / np.percentile(env, 96), 0, 1)
json.dump([round(float(v), 2) for v in np.convolve(env, np.ones(3) / 3, 'same')], open('audio/env_day02.json', 'w'))
out = []
for w in words:
    if w[0] == ',000,': out[-1][0] = '$10,000,'; out[-1][2] = w[2]
    else: out.append(w)
fix = {'mom?': 'Mom?', 'So,': 'So'}
for w in out: w[0] = fix.get(w[0], w[0])
json.dump(out, open('audio/words_day02.json', 'w'), indent=0)
print('total', round(T, 2)); print(' '.join(f'{w}@{a:.2f}' for w, a, b, f in out))
