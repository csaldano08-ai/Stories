#!/usr/bin/env python3
"""THE UNLUCKY MAGICIAN — original hot-dance-band score, written to the film's grid (150 BPM, 4/4, beat = 0.4 s).
Real samples (VSCO 2 CE, VCSL, Salamander via the library's sampler) + a physically modelled banjo (pluck.py).
One original 4-bar syncopated theme, stated by the clarinet for the showman, turned sneaky for the hat, smeared for the chaos,
played solo and slow for the puzzled paws, and restated by the full band a semitone higher for the rabbit's triumph.
Two hard stops (11.0–11.2, 22.0–22.8). Writes audio/stems/music.wav (48 kHz stereo, float)."""
import os, sys, numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as PL
from core.audio.sfx import SR, add

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'stems'); os.makedirs(OUT, exist_ok=True)
B = 0.4; DUR = 30.0; S.seed(7)
ev = []          # (t, inst, pitch, dur, vel, pan[, gain])
plk = []         # (t, preset, pitch, dur, vel, pan, gain)
def n(beat, inst, pitch, dur_b, vel=.7, pan=0., g=1.): ev.append((beat * B, inst, pitch, dur_b * B, vel, pan, g))
def hit(beat, inst, var=None, vel=.7, pan=0., g=1.): ev.append((beat * B, inst, var, None, vel, pan, g))
STOPS = [(11.0, 11.2), (22.0, 22.8)]
def stopped(t): return any(a - .02 <= t < b for a, b in STOPS)

# —— harmony (one chord per bar, ragtime changes in Bb) ——
CH = {'Bb': ['Bb2', 'D4', 'F4', 'Bb4'], 'Bb7': ['Bb2', 'D4', 'Ab4', 'Bb4'], 'Eb': ['Eb2', 'G3', 'Bb3', 'Eb4'], 'Edim': ['E2', 'G3', 'Bb3', 'Db4'],
      'F7': ['F2', 'A3', 'C4', 'Eb4'], 'G7': ['G2', 'B3', 'D4', 'F4'], 'C7': ['C2', 'E3', 'Bb3', 'E4'], 'Cm7': ['C2', 'Eb3', 'G3', 'Bb3'],
      'B': ['B2', 'D#4', 'F#4', 'B4'], 'B7': ['B2', 'D#4', 'A4', 'B4'], 'E': ['E2', 'G#3', 'B3', 'E4'], 'F#7': ['F#2', 'A#3', 'C#4', 'E4'], 'G#7': ['G#2', 'C4', 'D#4', 'F#4'], 'C#7': ['C#2', 'F3', 'B3', 'F4']}
PROG = ['Bb', 'Bb7', 'Eb', 'Edim', 'Bb', 'G7', 'C7', 'F7']
PROG_UP = ['B', 'B7', 'E', 'G#7', 'C#7', 'F#7', 'B', 'B']
# —— the theme (4 bars, beats from its start): syncopated, original ——
THEME = [(0, 'D5', .5), (.5, 'Eb5', .5), (1, 'F5', 1), (2.5, 'D5', .5), (3, 'Bb4', 1),
         (4, 'C5', .5), (4.5, 'D5', .5), (5, 'Eb5', 1.5), (6.5, 'C5', .5), (7, 'A4', 1),
         (8, 'Bb4', .5), (8.5, 'C5', .5), (9, 'D5', 1), (10.5, 'F5', .5), (11, 'G5', 1),
         (12, 'F5', .5), (12.5, 'D5', .5), (13, 'Bb4', 1.5), (15, 'F4', 1)]
def tr(p, k): return S.name(S.midi(p) + k)
def theme(b0, inst, k=0, vel=.65, pan=0., g=1., stac=False, upto=16):
    for b, p, d in THEME:
        if b >= upto: continue
        n(b0 + b, inst, tr(p, k), d * (.6 if stac else .95), vel, pan, g)
def band(b0, b1, prog, k=0, tuba=True, banjo=True, piano=True, snare=True, vel=.55):
    for bar in range(int(b0 // 4), int(np.ceil(b1 / 4))):
        ch = CH[prog[bar % len(prog)]]
        for beat in range(4):
            bb = bar * 4 + beat
            if bb < b0 or bb >= b1: continue
            if tuba and beat in (0, 2): n(bb, 'tuba_stac', tr(ch[0], 12 if beat == 2 else 0), .9, vel + .05, -.15, .9)
            if banjo and beat in (1, 3): [plk.append((bb * B + i * .012, 'banjo', tr(p, 12), .3, vel, .35, .5)) for i, p in enumerate(ch[1:])]
            if piano and beat in (1, 3): [n(bb, 'honky_tonk', p, .5, vel - .05, -.05, .55) for p in ch[1:]]
            if piano and beat in (0, 2): n(bb, 'honky_tonk', ch[0], .5, vel, -.1, .6)
            if snare: hit(bb + .5, 'snare', None, .22, .2, .35); hit(bb, 'hihat', None, .25, .3, .3) if beat in (1, 3) else None

# ———————————— S1 0–4.0 (beats 0–10): curtain vamp → strut ————————————
hit(0, 'sus_cymbal', None, .6, .2, .7); n(0, 'trumpet', 'F5', 1.5, .7, .1, .6); n(0, 'trombone', 'D4', 1.5, .65, -.2, .6); n(0, 'clarinet', 'Bb5', 1.5, .6, .3, .5)
band(1, 10, PROG)
for i, b in enumerate(range(1, 6)): n(b, 'xylophone', ['F5', 'G5', 'A5', 'Bb5', 'C6'][i], .4, .45, .3, .5)   # steps on the beat
theme(2, 'clarinet', 0, .62, .25, .9)                 # the showman theme, stated in the strut
n(7, 'trombone', 'F3', .4, .6, -.2, .5); n(7.5, 'trombone', 'Bb3', 1.2, .7, -.2, .6)   # the bow: trombone "ta-daa"
n(8, 'trumpet', 'Bb4', .5, .6, .1, .5); n(8.25, 'trumpet', 'D5', .5, .6, .1, .5); n(8.5, 'trumpet', 'F5', 1.2, .7, .1, .6)
# ———————————— S2 4.0–9.2 (beats 10–23): the hat, the line, the twirl ————————————
band(10, 23, PROG, vel=.45, snare=False)
theme(10, 'trumpet_mute', 0, .5, .2, .55, upto=6)                  # muted trumpet answers ("wah")
for i in range(8): n(15.5 + i * .5, 'clarinet_stac', ['Bb5', 'C6', 'D6', 'Eb6', 'F6', 'Eb6', 'D6', 'C6'][i], .3, .4, .35, .4)   # twirl run
n(22, 'glockenspiel', 'F6', 2, .7, .3, .7); n(22, 'glockenspiel', 'Bb6', 2, .6, .3, .5)       # the point at 8.8 s: ding
# ———————————— S3 9.2–11.0 (beats 23–27.5): sneaky staccato, slide whistle up with the ears ————————————
for i, (b, p) in enumerate([(23, 'Bb2'), (24, 'F2'), (25, 'Bb2'), (26, 'F2'), (27, 'Bb2')]): n(b, 'contrabass_pizz', p, .5, .6, -.1, .8); n(b + .5, 'bassoon_stac', tr(p, 24), .3, .5, .2, .55)
for b in [23.5, 24.5, 25.5, 26.5]: hit(b, 'woodblock', None, .45, .4, .5)
# ———————————— 11.0–11.2 STOP ————————————
# ———————————— 11.2–14.4 (beats 28–36): the grab, the dive, the windmill, the pop, the daze ————————————
hit(28, 'crash', None, .55, .1, .6)
for i in range(12): n(28.5 + i * .25, 'xylophone', S.name(84 - i * 2), .25, .55, -.3 + i * .05, .6)   # tumbling down
band(29, 34, ['Bb', 'F7', 'Bb', 'F7'], vel=.55)
for b in [29, 30.5, 32]: n(b, 'trombone', 'Bb3', 1.2, .7, -.2, .55); n(b + .9, 'trombone', 'F3', .3, .5, -.2, .4)   # smears (pitch-falls added in mix as slide whistle)
for i in range(8): hit(30 + i * .5, 'snare', None, .35, .1, .4)
hit(36 - 1.0, 'woodblock', None, .7, 0, .6); hit(35, 'sus_cymbal', None, .4, .3, .5)     # pop out (13.6)
for i, p in enumerate(['A5', 'Ab5', 'G5', 'Gb5', 'F5']): n(35 + i * .25, 'vibraphone', p, .35, .45, .2, .55)   # dazed wobble
# ———————————— 14.4–16.0 (beats 36–40): the rabbit's cheeky theme, the band answers each wave ————————————
theme(36, 'clarinet_stac', 5, .55, .25, .7, upto=4)
for b in [38, 39]: n(b, 'trumpet_stac', 'F5', .3, .7, .1, .6); n(b + .25, 'trumpet_stac', 'Bb5', .3, .6, .1, .5)
n(36, 'contrabass_pizz', 'Bb2', .5, .6); n(37, 'contrabass_pizz', 'F2', .5, .6); n(38, 'contrabass_pizz', 'Bb2', .5, .6); n(39, 'contrabass_pizz', 'D3', .5, .6)
# ———————————— 16.0–18.4 (beats 40–46): the take (trombone smear + timpani), dread under the line ————————————
n(40, 'timpani', 'Bb2', 1.5, .75, 0, .8); n(40, 'trombone', 'Bb3', .6, .8, -.1, .7); n(40.5, 'trombone', 'E3', 1.0, .75, -.1, .6)
for b in np.arange(41, 46, .25): hit(b, 'snare', None, .14 + .1 * (b - 41) / 5, .1, .3)
n(41, 'tuba', 'E1', 5, .45, -.1, .6)
# ———————————— 18.4 zap stinger; 18.5–20.4 smoke ————————————
hit(46, 'crash', None, .75, 0, .8); n(46, 'trumpet', 'B5', .4, .85, .1, .7); n(46, 'trombone', 'F4', .4, .85, -.1, .7); n(46, 'clarinet', 'F6', .4, .7, .3, .5)
for i in range(10): n(46.5 + i * .25, 'xylophone', S.name(96 - i * 3), .25, .45, .2, .5)
hit(47, 'sus_cymbal', None, .5, -.2, .6)
# ———————————— 19.4–22.0 the shrinking: descending chromatic clarinet ————————————
for i in range(14): n(48.5 + i * .4, 'clarinet', S.name(77 - i), .38, .5, .2, .55)
n(48.5, 'contrabass_pizz', 'Bb2', .5, .5); n(51.5, 'contrabass_pizz', 'F2', .5, .5)
# ———————————— 22.0–22.8 STOP ————————————
# ———————————— 22.8–25.2 the paws: the theme, slow, solo clarinet (puzzled) ————————————
for b, p, d in THEME[:6]: n(57 + b * 1.0, 'clarinet', p, d * .95, .42, .2, .6)
n(57, 'contrabass_pizz', 'Bb2', 1, .4); n(59, 'contrabass_pizz', 'G2', 1, .4); n(61, 'contrabass_pizz', 'C3', 1, .4)
# ———————————— 25.2–29.6 the rabbit's triumph: full band, up a semitone at the bow ————————————
band(63, 66, PROG, vel=.55)
n(63, 'trumpet', 'F5', .5, .65, .1, .6); n(63.5, 'trumpet', 'A5', .5, .65, .1, .6); n(64, 'trumpet', 'C6', 1.6, .7, .1, .6)   # hop + hat on
band(66, 74, PROG_UP, vel=.62)
theme(66, 'trumpet', 1, .7, .1, .75, upto=12); theme(66, 'clarinet', 13, .5, .35, .45, upto=12)
for s in [69.0, 71.0]: hit(s, 'bass_drum', None, .7, 0, .8); n(s, 'tuba_stac', 'B1', .4, .8, -.1, .8)     # stomps answered (27.6, 28.4)
# ———————————— 29.6 final chord + cymbal; the iris closes on it ————————————
for p in ['B2', 'F#3', 'D#4', 'F#4', 'B4', 'D#5']: n(74, 'trombone' if S.midi(p) < 60 else 'trumpet', p, 1.0, .75, 0, .5)
n(74, 'tuba', 'B1', 1, .8, -.1, .7); hit(74, 'crash', None, .7, 0, .8); hit(74, 'bass_drum', None, .8, 0, .9)
n(74, 'clarinet', 'F#6', 1.0, .6, .3, .4)

# render
ev = [e for e in ev if not stopped(e[0]) and e[0] < DUR]
mix = S.render(ev, dur=DUR + 1)
pl = np.zeros_like(mix)
for t, pr, p, d, v, pan, g in plk:
    if stopped(t) or t >= DUR: continue
    x = PL.pluck(pr, p, d, vel=v); add(pl, x * g, t, 1.0, pan)
mix = mix + pl * .9
# slide whistles (synthesised: a sine with vibrato gliding up or down) — ears up, the duck, the smoke
def whistle(t0, d, f0, f1, v=.25):
    tt = np.arange(int(d * SR)) / SR; f = f0 * (f1 / f0) ** (tt / d) * (1 + .012 * np.sin(2 * np.pi * 6 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR; y = np.sin(ph) + .15 * np.sin(2 * ph); env = np.minimum(1, tt / .03) * np.minimum(1, (d - tt) / .06)
    add(mix, (y * env * v).astype(np.float32), t0, 1.0, .25)
whistle(9.8, 1.1, 500, 1600, .18); whistle(11.2, .35, 1500, 380, .22); whistle(18.6, .9, 1800, 300, .18); whistle(19.5, 2.2, 1200, 260, .12)
# hard stops: silence including tails
for a, b in STOPS: mix[int(a * SR):int(b * SR)] = 0
for a, b in STOPS: i = int(b * SR); mix[i:i + int(.01 * SR)] *= np.linspace(0, 1, int(.01 * SR))[:, None]
mix = S.room(mix, size=.35, mix=.14)
for a, b in STOPS: mix[int(a * SR):int(b * SR)] = 0
mix = mix[:int(DUR * SR)]
sf.write(os.path.join(OUT, 'music.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
used = sorted({e[1] for e in ev}); open(os.path.join(HERE, 'music_instruments.txt'), 'w').write('\n'.join(used) + '\nbanjo (pluck.py physical model)\n')
print('music.wav', mix.shape, 'peak', float(np.abs(mix).max()), 'instruments', used)
