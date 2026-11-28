#!/usr/bin/env python3
"""THE LAST BATTERY — foley + ambience + voice + score → separate stems + mix (48 kHz stereo).
Foley is synthesised by material (STYLE.md §7: plastic clicks with resonances near 2.9 / 4.6 kHz, tiny plastic steps, servos,
hinges, a rubber cable dragged on plastic and wood, a connector click), driven by events.json so every sound sits on its frame.
Ambience: after-rain drips and a soft distant wind (filtered, no broadband hiss). The robot's voice: Chatterbox Nano take,
a very light device colour (300 Hz – 6.5 kHz band, no saturation, no metallic ring); line 2 fades because the robot is
powering down (a level ramp on the take, not a filter). Music ducks under the voice; real silence at 17–19 s."""
import os, sys, json, numpy as np, soundfile as sf, soxr
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sfx as X
from scipy.signal import butter, sosfilt
SR = X.SR; HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
DUR = 30.0; N = int(DUR * SR); rng = np.random.default_rng(3)
def buf(): return np.zeros((N, 2), np.float32)
ev = json.load(open(os.path.join(ROOT, 'events.json')))['ev']
F = buf(); Am = buf()
def mixs(*xs):   # sum sounds of different lengths
    L = max(len(x) for x in xs); o = np.zeros(L, np.float32)
    for x in xs: o[:len(x)] += x
    return o
def put(B, x, t, g=1., pan=0.): X.add(B, np.asarray(x, np.float32), t, g, pan)
def brick_click(v=1.):   # short transient + resonances near 2.9 and 4.6 kHz
    d = .09; tt = X.t_(d); x = (np.sin(2 * np.pi * 2900 * tt) * .6 + np.sin(2 * np.pi * 4600 * tt) * .4) * np.exp(-tt * 70) + X.noise(d) * np.exp(-tt * 400) * .5
    return x * v * .5
def step(v=1.): return mixs(X.bp(X.noise(.05), 900, 6000) * np.exp(-X.t_(.05) * 90) * .5 * v, brick_click(.25 * v))
def servo(d=.3, f0=320, f1=520, v=1.):
    tt = X.t_(d); f = f0 + (f1 - f0) * tt / d; x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .3 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * .2
    return X.bp(x, 250, 4000) * np.minimum(1, tt / .03) * np.minimum(1, (d - tt) / .05) * .25 * v
def hinge(v=1.): return mixs(X.creak(.6) * .25 * v, brick_click(.5 * v))
def blip(v=1.): tt = X.t_(.07); return np.sin(2 * np.pi * 1900 * tt) * np.exp(-tt * 50) * .07 * v
def sweep(d, f0, f1, v=.2):
    tt = X.t_(d); f = f0 * (f1 / f0) ** (tt / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .2) * v
def drag(d):   # a rubber cable sliding over plastic studs: band-passed noise with a stud-rate flutter
    tt = X.t_(d); n = X.bp(X.noise(d), 300, 2600) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 11 * tt))); return n * np.minimum(1, tt / .1) * np.minimum(1, (d - tt) / .2) * .16
for e in ev:
    t, k = e['t'], e['type']
    if k == 'step': put(F, step(), t, .6, -.1)
    elif k == 'paw': put(F, step(.6), t, .5, .1)
    elif k == 'servo': put(F, servo(.3), t, .5, -.1)
    elif k == 'servo_small': put(F, servo(.15, 600, 900), t, .4, .15)
    elif k == 'kneel': put(F, brick_click(.8), t, .7, -.1); put(F, X.thump(.4, 120) * .4, t, .5)
    elif k == 'blip': put(F, blip(), t, .6, .25)
    elif k == 'tap': put(F, brick_click(.5), t, .6, .1)
    elif k in ('hinge', 'hinge_close'): put(F, hinge(), t, .6, 0)
    elif k == 'grab_small': put(F, brick_click(.4), t, .5)
    elif k == 'latch': put(F, brick_click(1.0), t, .8)
    elif k == 'slide': put(F, X.bp(X.noise(.35), 800, 5000) * np.exp(-X.t_(.35) * 6) * .2, t, .6)
    elif k == 'alarm_soft': [put(F, blip(1.3), t + i * .35, .4, -.2) for i in range(3)]
    elif k == 'click': put(F, brick_click(1.2), t, .9, .1)
    elif k == 'powerdown': put(F, sweep(e.get('dur', 1.4), 420, 70, .16), t, .7)
    elif k == 'powerup': put(F, sweep(.5, 220, 900, .14), t, .6, .2)
    elif k == 'bite': put(F, brick_click(.9), t, .7, -.2)
    elif k == 'drag': put(F, drag(e.get('dur', 2)), t, .8, -.2)
    elif k == 'plug': put(F, brick_click(1.4), t, 1.0); put(F, X.thump(.5, 160) * .3, t, .6)
    elif k == 'charge': put(F, sweep(e.get('dur', 1.6), 160, 640, .1), t, .6)
    elif k == 'boot': [put(F, blip(1.0), t + i * .12, .5, .1) for i in range(3)]
    elif k == 'wag': [put(F, brick_click(.15), t + i * .16, .4, .25) for i in range(int(e.get('dur', 1.5) / .16))]
    elif k == 'hug': put(F, brick_click(.35), t, .5); put(F, brick_click(.3), t + .08, .5)
# ambience: drips (bright plinks + a tiny splash), a soft wind; a bird when the sun comes out
for i in range(70):
    t = rng.uniform(0, DUR); tt = X.t_(.12); f = rng.uniform(1400, 3200)
    d = mixs(np.sin(2 * np.pi * f * (1 + 2.5 * tt) * tt) * np.exp(-tt * 45) * .1, X.bp(X.noise(.12), 2000, 8000) * np.exp(-tt * 60) * .03)
    put(Am, d, t, rng.uniform(.3, .8), rng.uniform(-.7, .7))
wind = X.lp(X.brown(DUR), 380) * .05; Am[:, 0] += wind[:N]; Am[:, 1] += np.roll(wind, 5000)[:N]
for t0 in [28.0, 28.9]:
    tt = X.t_(.5); f = 3200 + 900 * np.sin(2 * np.pi * 9 * tt); put(Am, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 5) * .06, t0, .6, .5)
# music
Mu = sf.read(os.path.join(HERE, 'stems', 'music.wav'), dtype='float32')[0][:N]
if len(Mu) < N: Mu = np.pad(Mu, ((0, N - len(Mu)), (0, 0)))
Mu = Mu / (np.abs(Mu).max() + 1e-9) * .55
# voice
Dg = buf(); duck = np.ones(N, np.float32)
for vid, t, fade in [('rob_L1', 8.3, False), ('rob_L2', 14.1, True)]:
    p = os.path.join(ROOT, 'voices', vid + '.wav')
    if not os.path.exists(p): print('missing', vid); continue
    y, sr = sf.read(p, dtype='float32'); y = y.mean(1) if y.ndim > 1 else y
    if sr != SR: y = soxr.resample(y, sr, SR)
    y = sosfilt(butter(2, [300, 6500], 'band', fs=SR, output='sos'), y).astype(np.float32)
    y = X.compress(y, .3, 3.0)
    y = y / (np.sqrt(np.mean(y[np.abs(y) > .01] ** 2)) + 1e-9) * .12
    if fade: y = y * np.linspace(1.0, .45, len(y)).astype(np.float32)   # the robot is powering down
    put(Dg, y, t, 1.0, .05)
    i0, i1 = int((t - .2) * SR), int((t + len(y) / SR + .3) * SR); duck[max(0, i0):min(N, i1)] = .55
k = int(.1 * SR); duck = np.convolve(duck, np.ones(k) / k, 'same').astype(np.float32); Mu = Mu * duck[:, None]
Mu[int(17 * SR):int(19 * SR)] = 0
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
for name, x in [('dialogue', Dg), ('music_mixed', Mu), ('foley', F), ('ambience', Am)]: sf.write(os.path.join(HERE, 'stems', name + '.wav'), x, SR, subtype='FLOAT')
mix = Dg + Mu * .7 + F * .8 + Am * .7
mix = mix / max(1, np.abs(mix).max() / .89)
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('mix.wav peak', float(np.abs(mix).max()))
