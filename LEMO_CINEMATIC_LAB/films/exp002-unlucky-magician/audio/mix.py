#!/usr/bin/env python3
"""THE UNLUCKY MAGICIAN — foley + voices + score → stems + mix (48 kHz stereo).
Stems written separately (dialogue, music, foley, ambience) as the brief asks. No continuous hiss, crackle or projector
clatter (user rule; overrides the style's optical-track bed). The "period" colour is only a gentle band-limit on music and
foley (90 Hz – 9 kHz, no noise, no saturation). Voices: Chatterbox Nano takes (watermarked by the model), lightly EQ'd.
Music ducks under the lines; hard stops are kept silent (no ambience either: the theatre holds its breath)."""
import os, sys, json, numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sfx as X
from core.audio import sampler as S
from scipy.signal import butter, sosfilt
SR = X.SR; HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
DUR = 30.0; N = int(DUR * SR)
def buf(): return np.zeros((N, 2), np.float32)
def band(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0).astype(np.float32)
ev = json.load(open(os.path.join(ROOT, 'events.json')))['ev']
STOPS = [(11.0, 11.2), (22.0, 22.8)]
rng = np.random.default_rng(5)

# ———————— foley (synthesised by material) ————————
F = buf()
def mixs(*xs):   # sum sounds of different lengths
    L = max(len(x) for x in xs); o = np.zeros(L, np.float32)
    for x in xs: o[:len(x)] += x
    return o
def put(x, t, g=1., pan=0.): X.add(F, x.astype(np.float32), t, g, pan)
def shoe(): return mixs(X.click(.55, .9) * .7, X.thump(.5, 140) * .5)          # a big rubber shoe on boards
def woodblock(p=1.0): return S.hit('woodblock', None, .7)
def boing(f0=180, d=.6):
    tt = X.t_(d); f = f0 * (1 + .5 * np.exp(-tt * 8) * np.sin(2 * np.pi * 9 * tt)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 4.5) * .6
def poof(d=1.2): n = X.noise(d); e = np.exp(-X.t_(d) * 2.8) * np.minimum(1, X.t_(d) / .02); return X.lp(n, 900) * e * .5
def swish(d=.18): return X.whoosh(d, .7)
def zapf(d=.45):
    tt = X.t_(d); f = 900 + 2600 * np.abs(np.sin(2 * np.pi * 37 * tt)); s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .25 + X.noise(d) * .15
    return X.bp(s, 300, 6000) * np.exp(-tt * 5)
def squeak(d, f0=900, f1=2400):
    tt = X.t_(d); f = f0 * (f1 / f0) ** (tt / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tt / .02) * np.minimum(1, (d - tt) / .05) * .25
def flutter(): n = X.noise(.12); return X.bp(n, 200, 2500) * np.exp(-X.t_(.12) * 30) * .6
def clap_bed(d, dens=26):
    out = np.zeros(int(d * SR) + SR // 2, np.float32)
    for i in range(int(d * dens)):
        t = rng.uniform(0, d); c = X.bp(X.noise(.03), 900, 5000) * np.exp(-X.t_(.03) * 120) * rng.uniform(.3, 1)
        i0 = int(t * SR); out[i0:i0 + len(c)] += c.astype(np.float32)
    env = np.minimum(1, np.arange(len(out)) / (SR * .25)) * np.minimum(1, (len(out) - np.arange(len(out))) / (SR * .6)); return out * env * .5
A = buf()   # ambience: a very low theatre room tone (filtered, no hiss band), murmur, applause
room = X.lp(X.brown(DUR), 300) * .02; A[:, 0] += room[:N]; A[:, 1] += np.roll(room, 1200)[:N]
for e in ev:
    t, k = e['t'], e['type']
    if k == 'step': put(shoe(), t, .5, -.2)
    elif k == 'curtain': put(X.bp(X.noise(1.4), 400, 4000) * np.linspace(.4, 0, int(1.4 * SR)) * .25, t, 1, 0)
    elif k in ('crouch', 'bow'): put(X.creak(.5) * .4, t, .6, -.1)
    elif k == 'boing': put(boing(), t, .7, .1)
    elif k == 'applause': X.add(A, clap_bed(e.get('dur', 1.5)), t, .55, 0); X.add(A, clap_bed(e.get('dur', 1.5)), t + .03, .5, .3)
    elif k == 'hat_lift' or k == 'hat_on': put(X.bp(X.noise(.15), 300, 3000) * np.exp(-X.t_(.15) * 20), t, .5, .1)
    elif k == 'whoosh': put(X.whoosh(.3, .8), t, .55, .1)
    elif k == 'tap': put(woodblock(), t, .8, .15)
    elif k == 'hat_down': put(mixs(X.thump(.6, 160) * .7, X.click(.8, .5) * .3), t, .7, .2)
    elif k == 'twirl': put(swish(), t, .3, .15)
    elif k == 'ding': pass   # in the score (glockenspiel)
    elif k == 'rustle': put(X.bp(X.noise(.4), 500, 5000) * np.exp(-X.t_(.4) * 6) * .4, t, .6, .2)
    elif k == 'grab': put(X.click(1.3, .8), t, .6, .2)
    elif k == 'thud': put(X.thump(.9, 90), t, .9, .1)
    elif k == 'flutter': put(flutter(), t, .5, .1)
    elif k in ('pop', 'pop_small'): put(X.pop(.9 if k == 'pop' else .6), t, .8, .1)
    elif k == 'land': put(shoe() * 1.3, t, .7, -.1)
    elif k == 'snatch': put(X.whoosh(.15, .9), t, .5, .2); put(boing(320, .3) * .5, t + .05, .4, .2)
    elif k == 'swish': put(swish(.22), t, .45, .25)
    elif k == 'take': put(boing(120, .4), t, .4, -.1)
    elif k == 'zap': put(zapf(), t, .7, 0)
    elif k == 'poof': put(poof(), t, .9, 0); put(poof(.9), t + .25, .6, -.3); put(poof(.8), t + .5, .5, .3)
    elif k == 'shrink': put(squeak(2.3, 1600, 500), t, .4, 0)
    elif k == 'tick': pass   # woodblock ticks are in the foley below (the paws)
    elif k == 'hop': put(boing(260, .35) * .6, t, .5, .3)
    elif k == 'bow_small': put(X.creak(.4) * .3, t, .4, .3)
    elif k == 'stomp': put(mixs(X.thump(1.0, 110), X.click(.6, .6) * .4), t, .85, -.1)
for t in [22.6, 23.0, 23.8, 24.15, 24.45, 24.6]: put(woodblock(), t, .55, -.1)   # each look at the paws: a tick
# hard stops: everything holds its breath (no foley, no ambience inside the stop except the woodblock-free silence)
for a, b in STOPS: A[int(a * SR):int(b * SR)] = 0

# ———————— music ————————
Mu = sf.read(os.path.join(HERE, 'stems', 'music.wav'), dtype='float32')[0][:N]
if len(Mu) < N: Mu = np.pad(Mu, ((0, N - len(Mu)), (0, 0)))

# ———————— voices ————————
Dg = buf(); LINES = [('mag_L1', 5.85), ('mag_L2', 16.4), ('rab_L3', 26.5)]
vdir = os.path.join(ROOT, 'voices'); duck = np.ones(N, np.float32)
for vid, t in LINES:
    p = os.path.join(vdir, vid + '.wav')
    if not os.path.exists(p): print('missing voice', vid); continue
    y, sr = sf.read(p, dtype='float32');
    if y.ndim > 1: y = y.mean(1)
    if sr != SR: y = soxr.resample(y, sr, SR)
    y = sosfilt(butter(2, [110, 7500], 'band', fs=SR, output='sos'), y).astype(np.float32)   # period colour, gentle, no saturation
    y = X.compress(y, .3, 3.0) if hasattr(X, 'compress') else y
    y = y / (np.sqrt(np.mean(y[np.abs(y) > .01] ** 2)) + 1e-9) * .12
    X.add(Dg, y, t, 1.0, -.05 if vid.startswith('mag') else .2)
    i0, i1 = int((t - .15) * SR), int((t + len(y) / SR + .25) * SR); duck[max(0, i0):min(N, i1)] = .4
k = int(.08 * SR); duck = np.convolve(duck, np.ones(k) / k, 'same').astype(np.float32)
Mu = Mu * duck[:, None]
# period band-limit on music + foley (no noise added)
Mu = band(Mu, 90, 9000); F = band(F, 70, 10000)
for a, b in STOPS: Mu[int(a * SR):int(b * SR)] = 0
F[int(STOPS[0][0] * SR):int(STOPS[0][1] * SR)] = 0   # the second stop keeps only the woodblock ticks of the paw looks
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
for name, x in [('dialogue', Dg), ('music_mixed', Mu), ('foley', F), ('ambience', A)]: sf.write(os.path.join(HERE, 'stems', name + '.wav'), x, SR, subtype='FLOAT')
mix = Dg * 1.0 + Mu * .62 + F * .75 + A * .8
pk = np.abs(mix).max(); mix = mix / max(1, pk / .89)
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('mix.wav peak', float(np.abs(mix).max()))
