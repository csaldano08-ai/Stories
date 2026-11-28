#!/usr/bin/env python3
"""THE LAST BATTERY — original score (75 BPM, 4/4: beat 0.8 s, bar 3.2 s), small and acoustic as the style asks:
music box + toy-register piano + glockenspiel + pizzicato; a heartbeat drum for the gift; a reed (harmonica, standing in
for a melodica) holding one note; a short horn-and-strings swell only for the sunlight.
Sections: Alone 0–10 (minor) · Gift 10–17 (heartbeat + one held note) · Silence 17–19 · Return 19–25.6 (pizzicato pulse building)
· Light 25.6–30 (the melody in major). Writes audio/stems/music.wav."""
import os, sys, numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S, pluck as PL
from core.audio.sfx import SR, add
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'stems'); os.makedirs(OUT, exist_ok=True)
B = .8; DUR = 30.0; S.seed(11)
ev, mb = [], []
def n(beat, inst, p, d, v=.5, pan=0., g=1.): ev.append((beat * B, inst, p, None if d is None else d * B, v, pan, g))
def box(beat, p, d=1.5, v=.6, pan=.2): mb.append((beat * B, p, d * B, v, pan))
MEL = [(0, 'E5', 1), (1, 'C5', .5), (1.5, 'D5', .5), (2, 'E5', 1), (3, 'A4', 1), (4, 'G4', 1), (5, 'C5', 1), (6, 'B4', 1.5), (7.5, 'A4', .5),
       (8, 'F5', 1), (9, 'E5', .5), (9.5, 'D5', .5), (10, 'C5', 1), (11, 'A4', 1)]
MAJ = {'C5': 'C#5', 'F5': 'F#5', 'G4': 'G#4', 'C4': 'C#4'}
# —— Alone (0–10 s = beats 0–12.5): music box melody, soft piano chords, pizz bass ——
for b, p, d in MEL: box(b + .5, p, d * 1.6, .55)
for bar, ch in enumerate([['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['D3', 'F3', 'A3']]):
    for p in ch: n(bar * 4 + .5, 'upright', p, 3.5, .28, -.15, .6)
    n(bar * 4 + .5, 'cellos_pizz', ch[0][:-1] + str(int(ch[0][-1]) - 1), 1, .4, -.2, .7)
for b in [2.5, 6.5, 10.5]: n(b, 'glockenspiel', 'E6', 1, .22, .35, .5)
# —— Gift (10–17 s = beats 12.5–21.25): a heartbeat drum and one held reed note ——
for i in range(9): t = 12.6 + i * 1.0; n(t, 'bass_drum', None, None, .38 - i * .02, 0, .8); n(t + .28, 'bass_drum', None, None, .24 - i * .015, 0, .7)
n(13.0, 'harmonica', 'A4', 7.5, .3, .1, .45)
# —— Silence 17–19 s ——
# —— Return (19–25.6 s = beats 23.75–32): pizzicato pulse building ——
for i in range(17):
    b = 24 + i * .5; v = .18 + .3 * i / 16
    n(b, 'violins_pizz', ['A4', 'E5', 'C5', 'E5'][i % 4], .4, v, .25, .6)
    if i % 2 == 0: n(b, 'cellos_pizz', 'A2' if i < 8 else 'F2' if i < 12 else 'E2', .8, v + .05, -.25, .7)
n(30.5, 'glockenspiel', 'B5', 1, .3, .3, .5); n(31.5, 'glockenspiel', 'E6', 1, .35, .3, .5)
# —— Light (25.6–30 s = beats 32–37.5): the melody in A major, music box + glockenspiel, a horn and strings swell ——
for b, p, d in MEL[:9]: box(32 + b * .62, MAJ.get(p, p), d, .62, .15); n(32 + b * .62, 'glockenspiel', MAJ.get(p, p), d * .6, .26, .3, .45)
for p in ['A2', 'E3', 'C#4', 'E4']: n(32, 'cellos' if p < 'C' else 'violins', p, 5.5, .3, 0, .5)
n(33, 'horn', 'E4', 4.5, .32, -.2, .55); n(33, 'horn', 'C#4', 4.5, .28, .2, .5)
for p in ['A3', 'C#4', 'E4', 'A4']: n(36, 'upright', p, 1.6, .35, -.1, .55)
ev = [e for e in ev if e[0] < DUR]
mix = S.render(ev, dur=DUR + 1)
mbx = np.zeros_like(mix)
for t, p, d, v, pan in mb:
    if t >= DUR: continue
    x = PL.pluck('music_box', p, d, vel=v); add(mbx, x * .8, t, 1.0, pan)
mix = mix + mbx
mix[int(17.0 * SR):int(19.0 * SR)] *= 0   # the silence before the dog wakes
mix = S.room(mix, size=.55, mix=.22)
mix[int(17.0 * SR):int(19.0 * SR)] *= 0
mix = mix[:int(DUR * SR)]
sf.write(os.path.join(OUT, 'music.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
used = sorted({e[1] for e in ev}); open(os.path.join(HERE, 'music_instruments.txt'), 'w').write('\n'.join(used) + '\nmusic box (pluck.py modal model)\n')
print('music.wav peak', float(np.abs(mix).max()), used)
