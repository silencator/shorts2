"""Voice + music + a sound for every action and every cut -> audio/mix_pre.wav (then tools/master.sh -> audio/mix.wav, -14 LUFS)."""
import json, os, subprocess, numpy as np
os.chdir(os.path.join(os.path.dirname(__file__), '..')); SR, TOTAL = 48000, 78.0; N = int(SR * TOTAL)
db = lambda x: 10 ** (x / 20)
load = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
voice = load('audio/voice.wav')[:N]; voice = np.pad(voice, ((0, N - len(voice)), (0, 0))); mono = np.abs(voice).mean(1); w = 960
env = np.sqrt((mono[:N // w * w].reshape(-1, w) ** 2).mean(1)); act = env > env.max() * db(-30); vref = np.sqrt((env[act] ** 2).mean())
s = np.repeat(act.astype(np.float32), 20); g = 0.0; o = np.zeros_like(s)
for i, v in enumerate(s): g += (v - g) * (1 - np.exp(-1 / (40 if v > g else 350))); o[i] = g      # duck: fast down, slow up
speak = np.interp(np.arange(N), np.arange(len(o)) * 48, o); bus = np.zeros((N, 2), np.float32); L = {}
def S(n):
    if n not in L: L[n] = load(f'audio/sfx/{n}.mp3')
    return L[n]
def onset(x): m = np.abs(x).mean(1); k = len(m) // 480 * 480; return float(np.argmax((m[:k].reshape(-1, 480) ** 2).mean(1))) * .01
def put(n, at, g=-12, src=0., dur=None, fi=.005, fo=.06, rate=1., hit=False):
    """at = when it is heard; hit=True lands the loudest moment of the sound on `at`."""
    x = S(n)
    if rate != 1: q = np.arange(0, len(x) - 1, rate); x = np.stack([np.interp(q, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
    if hit: pk = onset(x); src = max(0, pk - .12); at -= pk - src
    if at < 0: src -= at; at = 0
    x = x[int(src * SR):]; x = x[:int(dur * SR)] if dur else x; x = x.copy(); m = np.abs(x).mean(1); k = len(m) // 2400 * 2400
    x *= vref / (np.sqrt((m[:k].reshape(-1, 2400) ** 2).mean(1)).max() + 1e-9) if k else 1
    a, b = max(1, int(fi * SR)), min(len(x), int(fo * SR)); x[:a] *= np.linspace(0, 1, a)[:, None]; x[-b:] *= np.linspace(1, 0, b)[:, None]
    i = int(at * SR); j = min(N, i + len(x)); bus[i:j] += x[:j - i] * db(g)
def bed(n, a, b, src=0., under=-18, gap=-12, fi=.05, fo=.1):
    x = S(n)[int(src * SR):]; need = int((b - a) * SR)
    while len(x) < need: x = np.concatenate([x, S(n)])
    x = x[:need].copy(); x *= vref / np.sqrt((x ** 2).mean()); f, q = int(fi * SR), int(fo * SR); x[:f] *= np.linspace(0, 1, f)[:, None]; x[-q:] *= np.linspace(1, 0, q)[:, None]
    i = int(a * SR); d = speak[i:i + need]; bus[i:i + need] += x[:len(d)] * (db(gap) + (db(under) - db(gap)) * d)[:, None]
P = [0., .3, .5, .66]; pop = lambda t, g=-9, k=0: put('pops', t, g, src=P[k % 4], dur=.14, fo=.04)
# music: playful -> scared -> playful -> tension on the card -> win -> dead silence -> playful -> cliffhanger
bed('pizz', 0, 12.35, 0); bed('curious', 12.45, 24.5, 0, gap=-13, fi=.2, fo=.25); bed('pizz', 24.55, 43.0, 0); bed('rising', 43.0, 49.4, 2.6, under=-17, gap=-11, fi=.3, fo=.05)
bed('pizz', 50.1, 56.15, 20, under=-17); bed('pizz', 61.95, 74.45, 2); bed('curious', 74.6, TOTAL, 6, gap=-11, fo=.25)
# the room
for t in (0.4, 5.0, 9.0, 27.2, 28.0): put('drip', t, -16, hit=True, dur=.5, fo=.2)
put('wings', .05, -15, src=1, dur=1.3, fo=.3); pop(.02, -8); pop(1.72, -8, 1); put('ding', 1.85, -17, dur=.7, fo=.4)
put('scratch', 2.42, -13, src=.3, dur=.5); put('scratch', 3.5, -13, src=1.3, dur=.5); pop(4.5, -8, 2); put('boing', 5.5, -11); pop(6.8, -8, 1); put('wings', 6.75, -19, src=4, dur=1.1, fo=.3)
put('fail', 9.3, -17, dur=1.0, fo=.4); put('ding', 10.35, -16, dur=1, fo=.5); put('chew', 11.3, -17, dur=.7, fo=.2, hit=False)
put('rscratch', 12.36, -9, dur=.5, fo=.1); put('boom', 13.92, -11, hit=True, dur=1.4, fo=.8); put('keys', 13.9, -7, src=.4, dur=1.4, fo=.3); put('creak', 14.62, -11, src=.2, dur=1.3, fo=.3); put('keys', 16.1, -17, src=3, dur=.8, fo=.3)
put('boing', 18.1, -12, rate=1.2); put('ding', 20.72, -12, dur=1.2, fo=.6); pop(20.68, -7, 2); put('cricket', 21.2, -19, src=3, dur=.5, fo=.2); put('wings', 22.6, -17, src=6, dur=1.2, fo=.3); pop(23.76, -6, 1)
put('ding', 24.9, -18, dur=.8, fo=.4); put('fall', 26.98, -7, hit=True, dur=.9, fo=.4)
for i in range(9): pop(27.42 + i * .12, -19, 3)
pop(28.62, -9, 1); put('ding', 29.26, -8, dur=1.3, fo=.6); [pop(t, -9, i) for i, t in enumerate((30.0, 30.2, 30.4, 30.55, 30.7))]
for t, g in ((31.62, -8), (32.84, -8), (34.74, -8)): put('kaching', t, g, hit=True, dur=1.1, fo=.5)
for t in (31.56, 32.78, 33.4): pop(t, -9, 1)
put('whoosh', 32.05, -14, hit=True, dur=.6); put('whoosh', 33.1, -15, hit=True, dur=.6, rate=1.2); put('fall', 35.62, -12, hit=True, dur=.6, fo=.3); put('boing', 36.2, -12, rate=.85)
put('coins', 37.0, -12, dur=1.3, fo=.4); put('ding', 39.34, -8, dur=1.3, fo=.6); put('kaching', 39.32, -13, hit=True, dur=1.2, fo=.5); put('chew', 40.6, -19, src=2, dur=.7, fo=.2)
put('scratch', 41.65, -15, src=2.2, dur=.4); put('whoosh', 42.35, -13, hit=True, dur=.7); put('coins', 42.2, -13, dur=.9, fo=.4); put('ding', 43.38, -14, dur=1, fo=.5)
# the card
for a, b in ((44.62, 45.2), (45.98, 46.62), (47.84, 48.35)): put('scratch', a, -7, src=.2, dur=b - a, fo=.04)
put('ding', 45.24, -6, dur=1, fo=.5); put('ding', 46.66, -6, dur=1, fo=.5, rate=1.12); put('boom', 47.9, -10, hit=True, dur=.8, fo=.4); put('boom', 48.6, -8, hit=True, dur=.9, fo=.4); put('boom', 49.48, -4, hit=True, dur=1.4, fo=.8)
put('win', 49.46, -8, dur=4.2, fo=1.6); put('kaching', 49.5, -8, hit=True, dur=1.5, fo=.6); put('coins', 49.7, -11, dur=1.6, fo=.5); put('scream', 51.95, -7, dur=.52, fo=.1); put('scream', 51.92, -12, rate=.8, dur=.6, fo=.2)
put('kiss', 53.76, -6, hit=True, dur=.7, fo=.3); put('run', 54.4, -8, dur=1.45, fo=.1); put('boing', 56.3, -11)
# he turns around: the music stops
put('rscratch', 56.5, -8, dur=.6, fo=.1); put('chew', 58.0, -13, src=1, dur=1.7, fi=.3, fo=.05); put('boom', 59.76, -7, hit=True, dur=1.1, fo=.6); put('chew', 59.75, -9, src=3, dur=1.15, fo=.05); put('burp', 61.02, -4, fo=.03); put('cricket', 61.2, -15, src=2, dur=.72, fi=.05, fo=.1)
put('fail', 61.98, -14, dur=1.9, fo=.7); put('boom', 65.05, -8, hit=True, dur=.8, fo=.4); pop(66.95, -7, 2)
put('dogs', 67.9, -9, src=.3, dur=1.85, fi=.05, fo=.15); put('cluck', 69.85, -9, src=.1, dur=1.6, fo=.3); put('wings', 70.3, -20, src=9, dur=2.3, rate=1.6, fi=.2, fo=.3); put('boing', 70.1, -13)
put('ding', 72.86, -9, dur=1, fo=.5); pop(72.86, -7, 0); put('ding', 73.72, -9, dur=1, fo=.5, rate=1.12); pop(73.72, -7, 1)
put('knock', 74.2, -9, dur=.5, fo=.1); put('creak', 74.5, -11, src=.4, dur=.9, fo=.3); put('keys', 74.9, -17, src=5, dur=.8, fo=.3); pop(75.5, -10, 1); put('boom', 76.68, -10, hit=True, dur=1, fo=.6); pop(77.56, -9, 2); put('boom', 77.56, -11, hit=True, dur=.44, fo=.2)
for t, kind in json.load(open('out/cuts.json')): put('whoosh', t, {'whip': -11, 'zoom': -12}.get(kind.split()[0], -19), hit=True, dur=.55, fo=.3, rate=1 + .12 * ((t * 7) % 1))
mix = voice + bus; mix *= min(1, .98 / np.abs(mix).max())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', 'audio/mix_pre.wav'], input=mix.astype(np.float32).tobytes(), check=True)
print('effects peak', round(20 * np.log10(np.abs(bus).max()), 1), 'dBFS')
