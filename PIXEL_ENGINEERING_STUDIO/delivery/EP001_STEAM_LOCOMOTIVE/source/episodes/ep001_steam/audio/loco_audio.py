#!/usr/bin/env python3
"""EP001 sound — music + effects from the mechanism's own events (audio/events.json, exported from the page).
Stems (48 kHz stereo float): music, ambience, foley (mechanism: exhaust beats, rod knocks, rail joints, wheel roll),
sfx (sections, fire, boiling, steam pressure), + mix.wav. Music: original, 75 BPM = one wheel turn per beat, so the four
exhaust beats per turn fall on the 16ths. Synth voices are synthesised here (pulse / triangle / detuned saw, filtered);
mallets come from the library sampler (CC0). No white-noise bed: every noisy sound is short, filtered and motivated."""
import os, sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as Smp
from core.audio import sfx as X
SR = X.SR; H = os.path.dirname(os.path.abspath(__file__)); EVF = json.load(open(f'{H}/events.json')); EV = EVF['ev']; DUR = float(EVF['dur']); N = int(DUR * SR)
rng = np.random.default_rng(7)
def buf(): return np.zeros((N, 2))
def put(b, x, at, g=1., pan=0.):
    x = np.asarray(x, float)
    if x.ndim == 1: x = np.stack([x * min(1, 1 - pan), x * min(1, 1 + pan)], 1)
    i = int(at * SR); j = min(N, i + len(x))
    if j > i >= 0: b[i:j] += x[:j - i] * g
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def t_(d): return np.arange(int(round(d * SR))) / SR
def adsr(d, a=.01, r=.1):
    n = int(round(d * SR)); e = np.ones(n); na = min(n, max(1, int(a * SR))); nr = min(n - na, max(1, int(r * SR))); e[:na] = np.linspace(0, 1, na)
    if nr > 0: e[n - nr:] *= np.linspace(1, 0, nr)
    return e
def hz(m): return 440 * 2 ** ((m - 69) / 12)
NOTE = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
def M(s): return NOTE[s[:-1]] + 12 * (int(s[-1]) + 1)
# —— synth voices ——
def pulse(f, d, duty=.25, cut=900):
    t = t_(d); x = np.where((t * f) % 1 < duty, 1., -1.); return lp(x, cut) * adsr(d, .005, .06)
def tri(f, d, vib=0.):
    t = t_(d); ph = f * t + (vib * np.sin(2 * np.pi * 5.5 * t) / 5.5 if vib else 0); x = 2 * np.abs(2 * (ph % 1) - 1) - 1; return x * adsr(d, .01, .12)
def saw_pad(fs, d, cut=1400):
    t = t_(d); x = sum((2 * ((t * f * (1 + dt)) % 1) - 1) for f in fs for dt in (-.004, 0, .004)) / (3 * len(fs)); return lp(x, cut) * adsr(d, .35, .6)
def kick(): t = t_(.25); return np.sin(2 * np.pi * (52 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 14)
def hat(): return X.hp(X.noise(.05), 7000) * np.exp(-t_(.05) * 70) * .5

BEAT = .8; music = buf()
CH = [['D3', 'F3', 'A3', 'C4'], ['A#2', 'D3', 'F3', 'A3'], ['F2', 'A2', 'C3', 'E3'], ['C3', 'E3', 'G3', 'A#3']]   # Dm7 – B♭maj7 – Fmaj7 – C7
SLOW = [22.9, 28.1]
def in_slow(t): return SLOW[0] < t < SLOW[1]
bars = int(DUR / (4 * BEAT)) + 1
for b in range(bars):
    t0 = b * 4 * BEAT; ch = CH[b % 4] if t0 < 37 else ['D3', 'F#3', 'A3', 'D4']
    if t0 >= DUR - .5: break
    # pad, all along (thinner in the intro, full later)
    put(music, saw_pad([hz(M(n)) for n in ch], 4 * BEAT + .4, 900 if t0 < 5 else 1500), t0, .5 if t0 < 5 else .7)
    for k in range(4):
        tb = t0 + k * BEAT
        if tb >= DUR - .3: break
        root = hz(M(ch[0]) - 12)
        if tb >= 5 and not in_slow(tb):
            put(music, pulse(root, BEAT * .45, .25, 700), tb, .5, -.1); put(music, pulse(root * 1.5, BEAT * .3, .25, 700), tb + BEAT / 2, .35, -.1)   # pulse bass on 8ths
        if (tb >= 9 and tb < 22.5) or (tb >= 28.1 and tb < 37):   # arpeggio on the 16ths (= exhaust beats)
            for s16 in range(4):
                n = ch[(s16 + k) % 4]; put(music, pulse(hz(M(n) + 12), BEAT / 4 * .8, .5, 2200), tb + s16 * BEAT / 4, .16, .25)
        if tb >= 28.1 and tb < 40.5:
            put(music, kick(), tb, .55) if k % 2 == 0 else None
            for e in range(2): put(music, hat(), tb + BEAT / 2 * e + BEAT / 4, .25, .3)
# lead theme (triangle with vibrato): first statement in S4, full in S6, resolution in S7
THEME = [('A4', 0, 1.5), ('C5', 1.5, .5), ('D5', 2, 1), ('F5', 3, 1), ('E5', 4, 1.5), ('D5', 5.5, .5), ('C5', 6, 2), ('A4', 8, 1.5), ('G4', 9.5, .5), ('A4', 10, 2), ('F4', 12, 1), ('E4', 13, 3)]
for start, sc in [(16.0, .65), (31.2, 1.0)]:
    for n, b0, d in THEME:
        if start + b0 * BEAT / 2 < (22.4 if start < 20 else 39): put(music, tri(hz(M(n)), d * BEAT / 2 * .95, .006), start + b0 * BEAT / 2, .22 * sc, .05)
for n, b0, d in [('F#4', 0, 1), ('A4', 1, 1), ('D5', 2, 4)]: put(music, tri(hz(M(n)), d * BEAT / 2, .005), 39.2 + b0 * BEAT / 2, .2)
put(music, saw_pad([hz(M(n)) for n in ['D3', 'F#3', 'A3', 'D4', 'F#4']], 3.0, 1600), 39.0, .6)
# mallets (library sampler, CC0): sparkles at the sections and on the energy chain; slow-motion bells
E = []
def m(t, inst, p, d, v=.5, pan=0., g=1.):
    if 0 <= t < DUR: E.append((t, inst, p, d, v, pan, g))
for t, ps in [(5.6, ['D5', 'A5', 'D6']), (24.6, ['A5', 'E6']), (34.2, ['D6', 'A5', 'D5'])]:
    for i, p in enumerate(ps): m(t + i * .1, 'glockenspiel', p, 1.0, .35, .2, .5)
for i, p in enumerate(['D4', 'F4', 'A4', 'C5', 'D5']): m(30.6 + i * .8, 'marimba', p, .8, .5, 0, .6)
for i, p in enumerate(['A4', 'D5', 'F5', 'E5', 'D5']): m(23.4 + i * .9, 'vibraphone', p, 1.6, .35, -.1, .5)
mal = Smp.render(E, dur=DUR + 2)[:N]; music += mal
music = X.limit(music * .5, .9)
fade = np.ones(N); i0 = int(41.0 * SR); fade[i0:] = np.linspace(1, 0, N - i0) ** 1.5; music *= fade[:, None]

# —— foley: the mechanism ——
fol = buf()
def chuff(rate, side):
    d = .16 / max(.35, rate); n = X.noise(d); body = bp(n, 180, 1800) * np.exp(-t_(d) * (18 * rate + 4)); hiss = X.hp(n, 2500) * np.exp(-t_(d) * (28 * rate + 6)) * .25
    return (body + hiss) * (.9 + rng.random() * .2)
outside = lambda t: t < 8.6 or t > 29.8
for e in EV:
    t, s, r = e['t'], e['s'], e.get('rate', 1)
    if s == 'chuff': put(fol, chuff(r, e['side']), t, (.55 if outside(t) else .35) * (1.2 if r < .6 else 1), -.2 if e['side'] == 'L' else .2)
    if s == 'rod_knock': put(fol, X.clack(.7 + .3 * r, .8) * .7, t + .05, .28 if outside(t) else .45, .25)
    if s == 'rail_joint': put(fol, X.click(.8, .9) * .8, t, .22 if outside(t) else .12, .1); put(fol, X.thump(.5, 90) * .4, t, .22 if outside(t) else .12, .1)
# wheel roll on the rails: a low, speed-dependent rumble only while we are near the train outside (motivated, never alone)
roll = lp(X.brown(DUR), 220) * .25
tt = np.arange(N) / SR; env = np.clip((1 - np.abs(tt - 4.0) / 6.0), 0, 1) * .9 + np.clip((tt - 30) / 3, 0, 1) * np.clip((42 - tt) / 4, 0, 1) * .7
fol += np.stack([roll * env, roll * env * .95], 1) * .6

# —— sfx: sections, fire, boiling, steam pressure ——
sfx = buf()
for e in EV:
    t, s = e['t'], e['s']
    if s in ('section_open', 'section_open_small'):   # a precise mechanical slide + a soft latch
        d = 1.8 if s == 'section_open' else .9; sl = bp(X.noise(d), 600, 3000) * np.sin(np.linspace(0, np.pi, int(round(d * SR)))) * .12
        put(sfx, sl, t, .8, .1); put(sfx, X.click(1.3, .8), t + d, .5); put(sfx, X.thump(.4, 140), t + d, .4)
    if s in ('section_close', 'section_close_small'):
        d = 1.8 if s == 'section_close' else .9; sl = bp(X.noise(d), 500, 2500) * np.sin(np.linspace(0, np.pi, int(round(d * SR)))) * .1
        put(sfx, sl, t, .7, -.1); put(sfx, X.click(1.0, .8), t + d, .5)
# fire: crackles (short filtered pops) with density following the shot
for i in range(900):
    t = rng.uniform(7.6, 31); dens = 1. if 9 < t < 15.5 else .25
    if rng.random() > dens: continue
    d = .02 + rng.random() * .05; c = bp(X.noise(d), 1200 + rng.random() * 3000, 7000) * np.exp(-t_(d) * 90); put(sfx, c, t, .18 + rng.random() * .2, rng.uniform(-.4, .4))
fireBody = lp(X.brown(DUR), 400) * .15; fenv = np.clip((tt - 8.5) / 1.0, 0, 1) * np.clip((15.6 - tt) / 1.2, 0, 1) * .8 + .1 * np.clip((tt - 7.6) / 1, 0, 1) * np.clip((31 - tt) / 1, 0, 1)
sfx += np.stack([fireBody * fenv, fireBody * fenv], 1)
# boiling: bubble blips (pitched pops falling quickly), densest in scene 4
for i in range(700):
    t = rng.uniform(14.6, 23); f0 = 300 + rng.random() * 700; d = .03 + rng.random() * .04; tb = t_(d)
    put(sfx, np.sin(2 * np.pi * (f0 + 1500 * np.exp(-tb * 60)) * tb) * np.exp(-tb * 60) * .25, t, .5, rng.uniform(-.5, .5))
# steam under pressure (regulator open, pipes, valve chest): a band-limited breath that swells with each admission
for e in EV:
    if e['s'] == 'chuff' and 22 < e['t'] < 30:
        r = e.get('rate', 1); d = .3 / max(.3, r); put(sfx, X.hp(bp(X.noise(d), 2000, 9000), 3000) * np.sin(np.linspace(0, np.pi, int(round(d * SR)))) * .06, e['t'] - d * .2, .8, .15)
# ambience: valley — sparse bird calls and a soft gust, only in the exterior shots
amb = buf()
for i in range(14):
    t = rng.choice([rng.uniform(.3, 7.5), rng.uniform(36, 41.5)]); f = 2600 + rng.random() * 1800; d = .08 + rng.random() * .1; tb = t_(d)
    for k in range(2 + int(rng.random() * 3)): put(amb, np.sin(2 * np.pi * (f + 600 * np.sin(tb * 40)) * tb) * np.exp(-tb * 25) * .08, t + k * .13, 1, rng.uniform(-.6, .6))
gust = lp(X.brown(DUR), 900) * .06; genv = np.clip(1 - tt / 7, 0, 1) + np.clip((tt - 36) / 3, 0, 1)
amb += np.stack([gust * genv, gust * genv * .9], 1)

stems = {'music': music * .55, 'ambience': amb * 1.4, 'foley': fol * 1.25, 'sfx': sfx * .95}
DCB = butter(2, 20, 'high', fs=SR, output='sos')   # DC / sub-sonic block: the pulse waves are not zero-mean (QA found −0.029 DC on the music stem)
stems = {k: sosfilt(DCB, v, axis=0) for k, v in stems.items()}
os.makedirs(f'{H}/stems', exist_ok=True)
for k, v in stems.items(): sf.write(f'{H}/stems/{k}.wav', v.astype(np.float32), SR, subtype='FLOAT')
mix = X.limit(sum(stems.values()), .9); sf.write(f'{H}/mix.wav', mix.astype(np.float32), SR, subtype='FLOAT')
print({k: round(float(np.abs(v).max()), 3) for k, v in stems.items()}, 'mix peak', round(float(np.abs(mix).max()), 3))
