#!/usr/bin/env python3
"""EP001 — mix with seven separate stems: narrator · dialogue · music · foley · ambience · sfx_transitions · sfx_graphics.
Every effect is placed from events.json (exported from the page), so it sits on the frame where the picture does it.
No continuous noise bed: ambience exists only where the picture has a place to hear (shore, mine, office window), and
it is built from filtered, modulated sources (swell, gulls), not a hiss. Narrator compressed and ~10 dB over the music;
the music ducks under every line. Master: mux.sh (two-pass loudnorm −14 LUFS, true peak ≤ −1 dBTP)."""
import os, sys, json, numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sfx as X
from scipy.signal import butter, sosfilt
SR = X.SR; HERE = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(HERE)
sys.path.insert(0, EP)
DUR = 84.0; N = int(DUR * SR); rng = np.random.default_rng(7)
ev = json.load(open(os.path.join(EP, 'events.json')))['ev']
buf = lambda: np.zeros((N, 2), np.float32)
NAR, DLG, MUS, FOL, AMB, TRN, GFX = buf(), buf(), buf(), buf(), buf(), buf(), buf()
def put(B, x, t, g=1., pan=0.): X.add(B, np.asarray(x, np.float32), t, g, pan)
def mixs(*xs): L = max(len(x) for x in xs); o = np.zeros(L, np.float32); [o.__setitem__(slice(0, len(x)), o[:len(x)] + x) for x in xs]; return o
T = X.t_
def sweep(d, f0, f1, v=.2): tt = T(d); f = f0 * (f1 / f0) ** (tt / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tt / .03) * np.minimum(1, (d - tt) / .1) * v
def air(d, lo=300, hi=3000, v=.2, shape='swell'):   # a soft air movement (camera moves only where the picture moves a lot)
    tt = T(d); e = np.sin(np.pi * tt / d) ** (1.5 if shape == 'swell' else .7); return X.bp(X.noise(d), lo, hi) * e * v
def tick(v=1., f=2400): tt = T(.03); return np.sin(2 * np.pi * f * tt) * np.exp(-tt * 260) * v * .25
def paper(d=.25, v=1.): tt = T(d); return X.bp(X.noise(d), 1500, 7000) * np.exp(-tt * 14) * (.6 + .4 * np.abs(np.sin(tt * 90))) * v * .25
def engine(d, f=55, v=.12): tt = T(d); x = np.sign(np.sin(2 * np.pi * f * tt + .3 * np.sin(2 * np.pi * 3 * tt))) * .3 + np.sin(2 * np.pi * f * 2 * tt) * .4; return X.lp(x, 600) * np.minimum(1, tt / .2) * np.minimum(1, (d - tt) / .3) * v
def limit(y, ceil=.32, look=.004, rel=.06):   # look-ahead peak limiter for the voices (gain envelope, no clipping)
    from scipy.ndimage import maximum_filter1d
    w = int(look * SR) * 2 + 1; env = maximum_filter1d(np.abs(y), w); g = np.minimum(1, ceil / (env + 1e-9))
    a = np.exp(-1 / (rel * SR)); out = np.empty_like(g); c = 1.
    for i in range(len(g)): c = g[i] if g[i] < c else a * c + (1 - a) * g[i]; out[i] = c
    return (y * out).astype(np.float32)
def gull(v=1.): tt = T(.45); f = 1800 + 700 * np.sin(np.pi * tt / .45) - 300 * tt; return X.bp(np.sin(2 * np.pi * np.cumsum(f) / SR), 900, 4500) * np.exp(-((tt - .2) / .15) ** 2) * .08 * v
def birdflap(): tt = T(.12); return X.bp(X.noise(.12), 300, 1500) * np.exp(-tt * 40) * .12
for e in ev:
    t, k, d = e['t'], e['type'], e.get('dur', 1.0)
    if k == 'thud_soft': put(FOL, X.thump(.5, 90), t, .7)
    elif k == 'coin': put(FOL, X.ding(.4), t, .35, rng.uniform(-.4, .4)); put(FOL, X.click(1.6, .5), t, .4)
    elif k == 'sink': put(FOL, X.lp(X.brown(d), 200) * np.linspace(.0, 1, int(d * SR)) * .25, t, .7)
    elif k == 'rumble': put(FOL, X.lp(X.brown(d), 120) * np.sin(np.linspace(0, np.pi, int(d * SR))) * .5, t, .6)
    elif k in ('whoosh_out', 'whoosh_in'): put(TRN, air(d, 200, 2500, .16), t, .7)
    elif k == 'title': put(GFX, X.thump(.6, 60), t, .6); put(GFX, X.ding(.5), t + .05, .3)
    elif k == 'ping': [put(GFX, X.ding(.5) * (.6 ** i), t + i * .38, .4, .2) for i in range(3)]
    elif k == 'tick_count': [put(GFX, tick(.8, 2200 + 40 * i), t + i * .08, .6) for i in range(int(d / .08))]
    elif k == 'rise': put(FOL, X.lp(X.brown(d), 300) * np.linspace(1, .2, int(d * SR)) * .3, t, .6); put(FOL, X.bp(X.noise(d), 500, 3000) * np.linspace(.2, 1, int(d * SR)) * np.linspace(1, 0, int(d * SR)) * .08, t, .6)
    elif k == 'rewind': put(TRN, sweep(d, 900, 180, .12), t, .6); [put(TRN, tick(.6, 1800), t + i * .05, .5) for i in range(int(d / .05))]
    elif k == 'birds': [put(AMB, birdflap(), t + i * .7 + rng.uniform(0, .3), .5, rng.uniform(-.5, .5)) for i in range(int(d / .7))]
    elif k == 'cut_open': put(TRN, X.bp(X.noise(d), 150, 1800) * np.sin(np.linspace(0, np.pi, int(d * SR))) * .25, t, .7); put(TRN, X.thump(.5, 50), t + d * .9, .6)
    elif k == 'layer': [put(GFX, X.click(.7 + .05 * i, .3), t + i * .22, .35) for i in range(int(d / .22))]
    elif k == 'paper_slide': put(TRN, paper(.4, .8), t, .6)
    elif k == 'paper_pop': put(FOL, X.pop(.6), t, .6); put(FOL, paper(.15, .6), t, .5)
    elif k == 'boing': put(GFX, sweep(.35, 300, 900, .14), t, .6)
    elif k == 'iris': put(TRN, air(d, 600, 5000, .1), t, .6)
    elif k == 'dig': put(FOL, X.bp(X.noise(.35), 200, 2500) * np.exp(-T(.35) * 8) * .3, t, .55, -.2); put(FOL, engine(.6, 70, .08), t, .5, -.2)
    elif k == 'dump': put(FOL, X.lp(X.brown(.7), 400) * np.exp(-T(.7) * 4) * .5, t, .55, -.1)
    elif k == 'truck': put(FOL, engine(d, 48, .14), t, .6, .1)
    elif k == 'tip': put(FOL, X.lp(X.brown(.9), 350) * np.exp(-T(.9) * 3) * .5, t + .3, .6); put(FOL, X.creak(.5), t, .4)
    elif k == 'conveyor': put(FOL, X.bp(X.noise(d), 200, 1200) * (.6 + .4 * np.sin(2 * np.pi * 9 * T(d))) * .12, t, .6, -.3)
    elif k == 'horn': tt = T(1.4); put(FOL, (np.sin(2 * np.pi * 110 * tt) + .5 * np.sin(2 * np.pi * 165 * tt)) * np.minimum(1, tt / .08) * np.minimum(1, (1.4 - tt) / .3) * .1, t, .7)
    elif k == 'ship': put(AMB, X.lp(X.brown(d), 250) * np.sin(np.linspace(0, np.pi, int(d * SR))) * .25, t, .6)
    elif k == 'stamp': put(GFX, X.thump(.6, 110), t, .55); put(GFX, X.clack(1.0, .6), t, .4)
    elif k == 'line_draw': put(GFX, sweep(d, 300, 700, .05), t, .6)
    elif k == 'morph': put(TRN, sweep(d, 500, 1200, .06), t, .6)
    elif k == 'step': put(FOL, X.step(.5), t, .5, .25)
    elif k == 'folder_down': put(FOL, paper(.2, 1), t, .7, .15); put(FOL, X.thump(.3, 140), t, .4)
    elif k == 'paper_grab': put(FOL, paper(.12, .8), t, .6)
    elif k == 'paper_flip': put(FOL, paper(.5, 1.0), t, .7)
    elif k == 'pop_up': put(FOL, paper(.3, .8), t, .6); put(GFX, X.pop(.7), t + .3, .5)
    elif k == 'cash_register': put(GFX, X.ding(.8), t, .45); [put(GFX, X.click(1.4, .4), t - .15 + i * .05, .3) for i in range(3)]
    elif k == 'collapse': put(FOL, paper(.4, .9), t, .6); put(FOL, X.thump(.4, 120), t + .6, .5)
    elif k == 'push': put(TRN, air(d, 200, 1500, .07), t, .6)
    elif k == 'tick_loop': [put(GFX, tick(.4, 1500), t + i * .25, .35, .3) for i in range(int(d / .25))]
    elif k == 'machines': [put(FOL, engine(.9, 60 + 5 * (i % 3), .06), t + i * 1.1, .45, rng.uniform(-.4, .4)) for i in range(int(d / 1.1))]
    elif k == 'chart_fall': put(GFX, sweep(d, 700, 160, .045), t, .6)
    elif k == 'book_open': put(FOL, paper(.45, 1.0), t, .7, .2); put(FOL, X.thump(.25, 160), t + .35, .4)
    elif k == 'chair_creak': put(FOL, X.creak(.35), t, .35)
    elif k == 'window': put(TRN, air(d, 400, 3000, .08), t, .6)
    elif k == 'gulls': [put(AMB, gull(1), t + i * .9 + rng.uniform(0, .4), .6, rng.uniform(-.6, .6)) for i in range(int(d / .9))]
# ambience: the sea where the camera is low over the shore (a modulated swell, low-passed; not a hiss), the office
# window's distant surf (much quieter), nothing in space
def surf(a, b, g):
    d = b - a; tt = T(d); x = X.lp(X.brown(d), 900) * (.55 + .45 * np.sin(2 * np.pi * tt / 5.5) ** 2) * np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .8)
    x2 = X.bp(X.noise(d), 1200, 4000) * (np.sin(2 * np.pi * tt / 5.5 + .8) ** 8) * .05 * np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .8)
    put(AMB, (x * .22 + x2) * g, a, 1, -.1); put(AMB, (np.roll(x, 4000) * .22 + np.roll(x2, 3000)) * g, a, 1, .1)
for a, b, g in [(15.3, 19.6, .8), (22.75, 29.0, .35), (29.0, 35.6, .55), (38.6, 52.7, .12), (64.3, 70.0, .12), (70.0, 77.0, .7)]: surf(a, b, g)
# voices
LINES = [('N1', .5), ('N2', 8.4), ('N3', 15.4), ('A1', 23.5), ('N4', 26.3), ('N5', 29.3), ('A2', 40.7), ('O1', 43.2), ('N6', 46.4), ('N7', 54.3), ('A3', 66.8), ('N8', 70.4), ('N9', 76.8)]
duck = np.ones(N, np.float32)
for vid, t in LINES:
    y, sr = sf.read(os.path.join(EP, 'voices', vid + '.wav'), dtype='float32'); y = y.mean(1) if y.ndim > 1 else y
    if sr != SR: y = soxr.resample(y, sr, SR)
    y = sosfilt(butter(2, 70, 'high', fs=SR, output='sos'), y).astype(np.float32)
    y = X.compress(y, .25, 3.0) if vid[0] == 'N' else X.compress(y, .3, 2.2)
    y = y / (np.sqrt(np.mean(y[np.abs(y) > .01] ** 2)) + 1e-9) * (.13 if vid[0] == 'N' else .125)
    y = limit(y)
    if vid[0] == 'N': put(NAR, y, t, 1.0, 0)
    else: put(DLG, y, t, 1.0, -.12 if vid[0] == 'O' else .12)
    i0, i1 = int((t - .15) * SR), int((t + len(y) / SR + .25) * SR); duck[max(0, i0):min(N, i1)] = .4
k = int(.12 * SR); duck = np.convolve(duck, np.ones(k) / k, 'same').astype(np.float32)
Mu = sf.read(os.path.join(HERE, 'stems', 'music.wav'), dtype='float32')[0][:N]
if len(Mu) < N: Mu = np.pad(Mu, ((0, N - len(Mu)), (0, 0)))
Mu = Mu / (np.abs(Mu).max() + 1e-9) * .5
# under speech the music also loses some 300 Hz–4 kHz (room for the words), not only level
mid = np.stack([sosfilt(butter(2, [300, 4000], 'band', fs=SR, output='sos'), Mu[:, c]) for c in range(2)], 1).astype(np.float32)
Mu = (Mu - mid * (1 - duck[:, None]) * .55) * duck[:, None]
MUS[:] = Mu
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
G = {'narrator': (NAR, 1.0), 'dialogue': (DLG, 1.0), 'music_mixed': (MUS, .62), 'foley': (FOL, .8), 'ambience': (AMB, .7), 'sfx_transitions': (TRN, .7), 'sfx_graphics': (GFX, .65)}
for name, (x, g) in G.items(): sf.write(os.path.join(HERE, 'stems', name + '.wav'), x * g, SR, subtype='FLOAT')
mix = sum(x * g for x, g in G.values())
mix = mix / max(1, np.abs(mix).max() / .89)
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('mix.wav peak', float(np.abs(mix).max()))
