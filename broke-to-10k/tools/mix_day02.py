"""Voice + music + a sound for every action and every cut -> audio/mix_pre.wav (then tools/master.sh -> audio/mix.wav, -14 LUFS)."""
import json, os, subprocess, numpy as np
os.chdir(os.path.join(os.path.dirname(__file__), '..')); SR, TOTAL = 48000, 69.6; N = int(SR * TOTAL)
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
# music: playful -> the dogs notice -> playful -> the chase -> silence for the egg -> playful and rich -> dead stop -> Rita -> playful -> cliffhanger
bed('pizz', 0, 2.95, 0); bed('suspense', 3.0, 3.88, 2, under=-15, gap=-9, fo=.05); bed('pizz', 3.9, 29.35, 3.7); bed('suspense', 29.5, 33.85, 0, under=-17, gap=-11, fi=.2)
bed('chase', 33.9, 41.35, 0, under=-16, gap=-10); bed('pizz', 43.4, 52.5, 18.5, under=-17, gap=-11); bed('curious', 53.5, 61.2, 0, gap=-13, fi=.2); bed('suspense', 62.0, 64.35, 3, fi=.2, fo=.04); bed('pizz', 67.2, TOTAL, 0, gap=-10, fo=.15)
# hook
pop(.02, -8); put('cluck', .75, -13, src=.16, dur=.9, fo=.2); put('wings', .1, -20, src=1, dur=1.2, fo=.3); put('dogs', 1.85, -12, src=.3, dur=1.1, fo=.15); put('boom', 3.04, -9, hit=True, dur=1.0, fo=.6); put('gasp', 3.3, -15, src=.17, dur=.5, fo=.1)
pop(4.22, -9, 1); put('boing', 4.24, -16, rate=1.2); put('ding', 5.04, -15, dur=.7, fo=.4); put('wings', 5.0, -20, src=4, dur=.8, fo=.2)
for a in (5.95, 6.42, 6.85): put('rscratch', a, -17, dur=.32, fo=.08, rate=1.5)
put('keys', 7.95, -9, src=.4, dur=1.3, fo=.3); put('creak', 7.8, -15, src=.2, dur=1.0, fo=.3); put('boom', 8.76, -11, hit=True, dur=1.1, fo=.6)
# the job and the suit
put('bells', 9.3, -21, dur=1.2, fo=.4); put('ding', 10.05, -12, dur=1, fo=.5); put('boing', 11.08, -12); put('kaching', 11.56, -6, hit=True, dur=1.3, fo=.5); put('rscratch', 12.36, -10, dur=.5, fo=.1)
put('fly', 11.0, -20, dur=1.3, fi=.2, fo=.2); put('fly', 12.5, -17, src=1, dur=2.4, fi=.1, fo=.2); put('fly', 15.0, -17, src=3, dur=1.0, fi=.1, fo=.2); put('fly', 17.4, -21, dur=2.4, fi=.1, fo=.3)
put('gasp', 14.55, -11, src=2.05, dur=.7, fo=.2); put('fail', 15.6, -17, dur=.55, fo=.1); put('gasp', 16.1, -15, src=3.75, dur=.5, fo=.1); put('kaching', 16.7, -7, hit=True, dur=1.1, fo=.5)
for a in (18.6, 18.8, 19.0): put('boing', a, -15, rate=1.5, dur=.3)
put('ding', 19.5, -13, dur=1, fo=.5); put('whoosh', 20.1, -15, hit=True, dur=.5, rate=1.3); put('kaching', 20.27, -6, hit=True, dur=1.1, fo=.5); put('whoosh', 20.6, -15, hit=True, dur=.5, rate=1.4); put('coins', 20.55, -13, dur=.7, fo=.3)
put('boom', 21.5, -13, hit=True, dur=.8, fo=.4); put('coins', 22.0, -14, dur=1.2, fo=.4); put('ding', 22.22, -11, dur=1, fo=.5)
put('dogs', 23.7, -20, src=3.1, dur=1.4, fo=.2); put('kaching', 25.36, -6, hit=True, dur=1.2, fo=.5); put('dogs', 26.1, -13, src=.3, dur=1.0, fo=.2); put('boing', 27.1, -13); put('ding', 28.16, -11, dur=.9, fo=.5); pop(28.14, -8, 1)
put('fly', 28.9, -19, dur=1.4, fi=.1, fo=.2); put('rscratch', 29.36, -9, dur=.45, fo=.1)
# he is not a real chicken
put('growl', 30.55, -16, src=.73, dur=.5, fo=.1); put('cluck', 31.95, -7, src=.97, dur=.55, fo=.1); put('growl', 32.55, -7, src=.73, dur=1.35, fo=.15); put('growl', 32.7, -11, src=2.2, dur=1.2, fo=.15, rate=.85); put('dogs', 33.55, -7, src=.3, dur=.45, fo=.05)
# the chase
put('dogs', 33.95, -10, src=.3, dur=2.6, fo=.1); put('dogs', 36.3, -14, src=5.6, dur=1.3, fo=.2); put('run', 34.0, -12, dur=1.5, rate=1.3); put('scream', 34.05, -13, dur=.9, fo=.3); put('run', 36.2, -13, src=2, dur=.95, rate=1.3); put('run', 39.75, -13, src=4, dur=1.7, rate=1.2, fo=.2)
put('splash', 35.5, -9, hit=True, dur=1.2, fo=.4); put('splash', 36.02, -12, hit=True, dur=.8, fo=.3, rate=1.2); put('gasp', 36.35, -8, src=.17, dur=.8, fo=.2); put('bells', 36.25, -14, dur=3.2, fi=.02, fo=.4); put('scream', 36.75, -15, src=1, dur=.35, fo=.1)
put('whoosh', 37.42, -14, hit=True, dur=.5, rate=1.2); pop(37.72, -6, 2); put('cheer', 37.76, -10, dur=1.0, fo=.3); put('shutter', 39.32, -4, src=.34, dur=.25, fo=.05); put('ding', 39.36, -15, dur=.8, fo=.4); put('dogs', 39.8, -17, src=.3, dur=1.6, fo=.25)
put('bells', 42.0, -16, src=6, dur=1.4, fi=.3, fo=.6); put('ding', 42.72, -8, dur=1, fo=.5)
# rich
put('creak', 43.4, -11, src=.2, dur=1.0, fo=.3); put('boing', 44.4, -15, rate=.85); put('kaching', 44.96, -6, hit=True, dur=1.3, fo=.5); put('coins', 45.2, -10, dur=1.2, fo=.4); put('ding', 45.45, -13, dur=.9, fo=.5)
put('cheer', 46.86, -10, dur=.95, fo=.4); put('boom', 46.88, -8, hit=True, dur=.9, fo=.5); put('coins', 47.0, -13, dur=.9, fo=.4); put('kiss', 48.0, -6, hit=True, dur=.5, fo=.1); put('ding', 48.95, -12, dur=.8, fo=.4, rate=1.12); put('wings', 49.45, -17, src=6, dur=.9, fo=.2); pop(50.16, -8, 1); put('ding', 50.2, -12, dur=.9, fo=.5)
put('tick', 51.2, -12, dur=1.38, fo=.02); put('coins', 51.4, -18, dur=.9, fo=.3); put('rscratch', 52.55, -5, dur=.5, fo=.1); put('knock', 52.72, -5, dur=.72, fo=.05)
# Rita
put('creak', 53.4, -9, src=.3, dur=.95, fo=.3); put('boom', 53.62, -12, hit=True, dur=1, fo=.6); pop(54.65, -11, 1); put('keys', 55.4, -17, src=3.2, dur=1, fo=.3); put('whoosh', 56.5, -9, hit=True, dur=.6, rate=1.1); put('coins', 56.4, -9, dur=1.0, fo=.3); put('fail', 56.85, -13, dur=.62, fo=.08)
put('boom', 57.8, -11, hit=True, dur=.7, fo=.4); pop(58.98, -10, 0); put('boom', 61.35, -5, hit=True, dur=1.0, fo=.6); put('cricket', 61.5, -17, src=2, dur=.5, fo=.15)
# the egg: shivering, silence, crack
put('tick', 63.5, -20, dur=.7, rate=1.6); put('crack', 64.44, -3, hit=True, dur=.5, fo=.15); put('crack', 64.85, -6, hit=True, dur=.5, fo=.15, rate=1.2); pop(65.05, -8, 2); put('chick', 65.12, -11, src=.3, dur=.5, fo=.1)
put('chick', 67.3, -17, src=2, dur=.4, fo=.1); put('gasp', 67.78, -13, src=.17, dur=.35, fo=.1); put('chick', 68.2, -5, src=.3, dur=1.35, fo=.12); pop(68.2, -9, 1); pop(69.0, -8, 2); put('boom', 69.0, -12, hit=True, dur=.5, fo=.25)
for t, kind in json.load(open('out/cuts.json')): put('whoosh', t, {'whip': -11, 'zoom': -12}.get(kind.split()[0], -19), hit=True, dur=.55, fo=.3, rate=1 + .12 * ((t * 7) % 1))
mix = voice + bus; mix *= min(1, .98 / np.abs(mix).max())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', 'audio/mix_pre.wav'], input=mix.astype(np.float32).tobytes(), check=True)
print('effects peak', round(20 * np.log10(np.abs(bus).max()), 1), 'dBFS')
