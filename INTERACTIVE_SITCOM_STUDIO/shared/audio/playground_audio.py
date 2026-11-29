#!/usr/bin/env python3
"""Animation Playground — sound for the 15 s comparison scene (same for every concept, timed to playground.js EV).
Original score from the library sampler (CC0 / CC-BY instruments, see music_instruments.txt), effects synthesised with
core/audio/sfx.py, dialogue = Chatterbox Multilingual takes (Italian), cleaned. No noise bed, no laugh track.
Writes stems/{dialogue,music,foley,sfx}.wav + mix.wav (48 kHz stereo float). Loudness is set by mux.sh (−14 LUFS)."""
import os, sys, json, numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio import sfx as X
SR = X.SR; DUR = 15.0; H = os.path.dirname(os.path.abspath(__file__)); OUT = f'{H}/stems'; os.makedirs(OUT, exist_ok=True)
N = int(DUR * SR); S.seed(3)
def buf(): return np.zeros((N, 2))
def put(b, x, at, g=1., pan=0.):
    x = np.asarray(x, float); x = x if x.ndim == 2 else np.stack([x * (1 - max(0, pan)) , x * (1 + min(0, pan))], 1)
    i = int(at * SR); j = min(N, i + len(x)); b[i:j] += x[:j - i] * g

# —— music ——
E = []
def n(t, inst, p, d, v=.5, pan=0., g=1.):
    if t < DUR: E.append((t, inst, p, d, v, pan, g))
b = 60 / 92   # lazy groove 92 bpm
for i in range(5):   # 0–3.05 slacker loop: upright bass + kalimba
    t = i * b; n(t, 'upright_bass_pizz', ['D2', 'A2', 'F2', 'A2', 'D2'][i], b, .5, -.15, .9)
    n(t + b / 2, 'kalimba', ['F4', 'A4', 'D5', 'C5', 'A4'][i], b, .38, .2, .7)
n(.0, 'vibraphone', 'D4', 2.8, .18, 0, .4); n(.0, 'vibraphone', 'F4', 2.8, .16, 0, .35)
# 3.4–6.0 tiptoe suspense
for i, t in enumerate(np.arange(3.45, 6.0, .32)): n(t, 'violins_pizz' if i % 2 else 'cellos_pizz', ['E3', 'G3', 'E3', 'A#3', 'A3', 'G3', 'E3', 'C#4'][i % 8], .3, .38, (-.2, .2)[i % 2], .8)
n(3.45, 'clarinet_stac', 'E4', .3, .3, .1, .6); n(4.75, 'clarinet_stac', 'G4', .3, .3, .1, .6)
# 6.0–9.0 rising panic: walking pizz up + woodblock ticks
for i, t in enumerate(np.arange(6.05, 9.0, .25)): n(t, 'cellos_pizz', ['A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'G#3', 'A3', 'B3', 'C4', 'D4'][i % 12], .25, .42, -.1, .85)
for t in np.arange(6.05, 9.0, .5): n(t, 'woodblock', 'a', .1, .32, .3, .6)
# 10.9 sting on "giorni?!", 12.35 despair hit, 13.55 sad trombone, 14.3 button
for p in ['D4', 'F4', 'G#4']: n(10.9, 'trumpet_stac', p, .5, .55, .1, .8)
for p in ['D2', 'G#2']: n(10.9, 'trombone_stac', p, .6, .55, -.1, .8)
n(10.9, 'timpani', 'D2', 1.2, .6, 0, .9)
for p in ['C2', 'C#2', 'D2']: n(12.35, 'piano', p, 1.2, .55, 0, .7)
for i, (p, d) in enumerate([('A#3', .45), ('A3', .45), ('G#3', .45), ('G3', 1.1)]): n(13.55 + i * .45, 'trombone', p, d, .55, 0, .9)
for p in ['D5', 'A5']: n(14.3, 'glockenspiel', p, .7, .35, .2, .55)
music = S.render(E, dur=DUR + 2); music = S.room(music, size=.35, mix=.14)[:N]
for a, c in [(3.03, 3.4), (9.05, 10.85)]:   # hard stops: the notification lands in silence; the line is dry
    i0, i1 = int(a * SR), int(c * SR); r = int(.02 * SR); music[i0:i0 + r] *= np.linspace(1, 0, r)[:, None]; music[i0 + r:i1] = 0
# keep the sting and the hits that start inside the gap
# —— dialogue ——
dia = buf(); lines = [('M01', 9.75), ('M02', 12.5)]
for nm, t in lines:
    x, sr = sf.read(f'{H}/voice/clean/{nm}.wav'); x = x if x.ndim == 1 else x.mean(1)
    if sr != SR: import soxr; x = soxr.resample(x, sr, SR)
    x = x / (np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) + 1e-9) * .16; x = X.limit(x, .5)
    put(dia, x, t, 1.0)
# —— foley (body and props) ——
fol = buf()
put(fol, X.lp(X.brown(.45), 1200) * .25, 6.25, .9, -.1)                       # feet shuffle back under the chair
put(fol, X.thump(.6, 110), 6.55, .7, -.2)                                       # hand on the desk
put(fol, X.creak(.5), 7.0, .5, .1)                                              # chair creak as he stands
roll = X.bp(X.noise(.75), 180, 1400) * np.linspace(.25, 0, int(.75 * SR)); put(fol, roll, 7.05, .8, .2)   # castor roll
put(fol, X.thump(.5, 70), 7.75, .6)                                             # weight lands
for i in range(4): put(fol, X.bp(X.noise(.12), 1500, 5000) * .35, 8.15 + i * .22, .6, -.1)   # hand rubbing the hair
for t in [9.05, 9.55]: put(fol, X.step(.7), t, .8)
put(fol, X.thump(.8, 60), 13.55, .9)                                            # knees buckle
for t in np.arange(12.4, 13.4, .09): put(fol, X.bp(X.noise(.05), 2500, 7000) * .12, t, .5)   # trembling shirt rustle
# —— sfx (phone, transitions, comic) ——
fx = buf()
put(fx, X.ding(.9), 3.05, .8, .25)
bz = np.sign(np.sin(2 * np.pi * 175 * X.t_(.4))) * .18 * (np.sin(2 * np.pi * 9 * X.t_(.4)) > 0); put(fx, X.lp(bz, 900), 3.05, .8, .25)   # vibration
put(fx, X.whoosh(.35, .6), 9.1, .5, -.2)
put(fx, X.whoosh(.25, .8), 12.3, .6)
put(fx, X.pop(.6), 14.3, .5)
# —— mix ——
stems = {'dialogue': dia, 'music': music * 1.5, 'foley': fol * .8, 'sfx': fx * .6}
duck = np.ones(N); env = np.abs(dia).max(1); k = int(.05 * SR); env = np.convolve(env, np.ones(k) / k, 'same'); duck -= np.clip(env * 3, 0, .55); stems['music'] = stems['music'] * duck[:, None]
mix = sum(stems.values()); mix = X.limit(mix, .9)
for k2, v in stems.items(): sf.write(f'{OUT}/{k2}.wav', v.astype(np.float32), SR, subtype='FLOAT')
sf.write(f'{H}/playground_mix.wav', mix.astype(np.float32), SR, subtype='FLOAT')
open(f'{H}/music_instruments.txt', 'w').write('\n'.join(sorted({e[1] for e in E})) + '\n')
print('ok', {k2: float(np.abs(v).max()) for k2, v in stems.items()}, 'mix peak', float(np.abs(mix).max()))
