#!/usr/bin/env python3
"""EP001 — original score, sampled CC0/CC-BY instruments from the library (no generated music, no third-party tracks).
Arc (from the brief): curiosity → lively, ironic wealth → serious, contemplative crisis → reflective ending.
  0.0–7.7   OPEN      D minor ostinato (pizz + marimba), glock sparkles on the falling wealth, a low swell as it sinks
  7.7–15.4  WHERE     curious: vibraphone + harp arpeggios, flute line, the dive
  15.4–22.7 TREASURE  nature and deep time: harp, bowed vibraphone, hand chimes, soft frame drum
  22.7–29.0 SAMPLE    comic: pizz staccato + woodblock; HARD STOP at her question; a glock 'ding' on the reaction
  29.0–38.6 BOOM      F major march: oom-pah tuba + marimba + trumpet staccato + snare, building
  38.6–52.7 OFFICE    ironic: clarinet staccato + pizz walking bass; a fanfare on the pop-up, a trombone fall on the collapse
  52.7–64.3 CRISIS    slow D minor: cellos/basses, timpani, bowed vibraphone (tempo halves)
  64.3–70.0 PLAN B    a low pedal that ends before the line: real silence after it (no laugh track)
  70.0–84.0 REFLECT   D major hope: harp, horn, strings; resolves under the end title
Writes audio/stems/music.wav (48 kHz stereo float)."""
import os, sys, numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'stems'); os.makedirs(OUT, exist_ok=True)
DUR = 84.0; S.seed(5); E = []
def n(t, inst, p, d, v=.5, pan=0., g=1.):
    if t < DUR: E.append((t, inst, p, d, v, pan, g))
def arp(t0, t1, step, inst, notes, v=.4, pan=0., g=1., d=None):
    i = 0; t = t0
    while t < t1: n(t, inst, notes[i % len(notes)], d or step * 1.5, v, pan, g); i += 1; t += step
# OPEN 0–7.7 (beat .5)
for i in range(15):
    t = i * .5; n(t, 'cellos_pizz', ['D3', 'D3', 'A2', 'C3'][i % 4], .5, .45, -.2, .8)
    n(t + .25, 'marimba', ['D4', 'F4', 'A4', 'F4', 'D5', 'A4'][i % 6], .4, .35, .2, .6)
for t, p in [(.25, 'A6'), (.55, 'D7'), (.85, 'F6'), (1.15, 'A6')]: n(t, 'glockenspiel', p, 1.2, .3, .35, .5)
for p in ['D2', 'A2']: n(3.4, 'contrabass', p, 3.6, .38, 0, .7)
n(3.4, 'cellos', 'D3', 3.6, .3, -.1, .6); n(5.3, 'timpani', 'D2', 2, .5, 0, .8)
n(5.9, 'horn', 'A3', 2.2, .3, .1, .6); n(5.9, 'horn', 'D4', 2.2, .28, -.1, .55)
# WHERE 7.7–15.4 (curious)
arp(7.8, 15.2, .27, 'harp', ['D4', 'A4', 'E5', 'F5', 'A5', 'E5'], .3, .25, .6)
for t, p in [(8.4, 'A4'), (9.5, 'C5'), (10.6, 'E5'), (11.7, 'D5'), (12.8, 'F5'), (13.9, 'E5')]: n(t, 'vibraphone', p, 1.4, .38, -.15, .65)
n(10.4, 'flute', 'A5', 2.0, .25, .1, .5); n(12.5, 'flute', 'D6', 2.4, .25, .1, .5)
for t in [8.2, 10.4, 12.6]: n(t, 'cellos', 'D3', 2.2, .22, -.2, .5)
n(12.7, 'violins', 'A4', 2.6, .2, .2, .45); n(12.7, 'violins', 'D5', 2.6, .18, -.2, .4)
# TREASURE 15.4–22.7 (deep time)
arp(15.5, 22.4, .36, 'harp', ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], .28, -.2, .55)
for t, p in [(15.6, 'F#4'), (18.0, 'A4'), (20.2, 'D5')]: n(t, 'vibraphone_bowed', p, 2.6, .3, .15, .55)
for t in [18.0, 18.6, 19.2, 19.8]: n(t, 'hand_chimes', ['D6', 'A5', 'F#5', 'E5'][int((t - 18) / .6)], 1.5, .3, .3, .45)
for t in np.arange(19.4, 22.6, .72): n(t, 'frame_drum', 'large_muted', None, .3, 0, .6)
n(19.4, 'cellos', 'D2', 3.2, .25, 0, .5)
# SAMPLE 22.7–25.85 comic, hard stop, ding
for i, t in enumerate(np.arange(22.8, 25.8, .3)): n(t, 'violins_pizz', ['D5', 'F5', 'A5', 'F5', 'E5', 'G5'][i % 6], .3, .28, .25, .5); n(t + .15, 'woodblock', 'a' if i % 2 else 'b', None, .18, -.3, .5)
n(27.75, 'glockenspiel', 'A6', 1.5, .45, .2, .6); n(27.75, 'xylophone', 'D6', 1, .35, -.2, .5)
# BOOM 29.0–38.6 (F major march, beat .46)
b = .46
for i in range(int((38.6 - 29.0) / b)):
    t = 29.0 + i * b; bar = i // 4; ch = [['F2', 'A3', 'C4'], ['C2', 'G3', 'C4'], ['D2', 'A3', 'D4'], ['A#1', 'A#3', 'D4']][bar % 4]
    if i % 2 == 0: n(t, 'tuba_stac', ch[0], .4, .5, -.1, .8)
    else: n(t, 'marimba', ch[1], .3, .38, .2, .55); n(t, 'marimba', ch[2], .3, .32, .2, .5)
    if t > 31.6 and i % 4 == 3: n(t, 'snare', 'on', None, .25, 0, .5)
    if t > 33.5: n(t + b / 2, 'shaker', 'down', None, .18, .3, .4)
mel = [('C5', 0), ('F5', 1), ('A5', 2), ('G5', 3), ('F5', 4), ('A5', 5), ('C6', 6), ('A5', 7)]
for k in range(2):
    for p, s in mel: n(33.6 + (k * 8 + s) * b, 'trumpet_stac', p if k == 0 else p, b * .9, .32 + .05 * k, .1, .5)
n(37.3, 'trumpet', 'F5', 1.3, .35, 0, .5); n(37.3, 'horn', 'A4', 1.3, .3, -.1, .5)
# OFFICE 38.6–52.7 (ironic; walking pizz bass + clarinet staccato, light)
for i, t in enumerate(np.arange(38.7, 46.3, .42)):
    n(t, 'contrabass_pizz', ['F2', 'A2', 'C3', 'D3', 'C3', 'A2'][i % 6], .4, .4, -.2, .7)
    if i % 2: n(t, 'clarinet_stac', ['A4', 'C5', 'F5', 'E5', 'D5', 'C5'][(i // 2) % 6], .3, .26, .2, .45)
n(40.65, 'woodblock', 'c', None, .3, .3, .5)
for k, p in enumerate(['C5', 'F5', 'A5', 'C6']): n(44.05 + k * .1, 'trumpet_stac', p, .25, .38, .1, .5)
n(44.45, 'trumpet', 'F6' if False else 'C6', .9, .35, 0, .45); n(44.45, 'glockenspiel', 'C7', 1.2, .3, .3, .5)
for i, t in enumerate(np.arange(46.4, 49.0, .52)): n(t, 'contrabass_pizz', ['F2', 'C3', 'D3', 'A2', 'A#2'][i % 5], .45, .32, -.2, .6)
for k, p in enumerate(['D4', 'C#4', 'C4', 'B3', 'A#3']): n(49.0 + k * .16, 'trombone_stac', p, .2, .4, 0, .6)
n(49.85, 'trombone', 'A3', .9, .38, 0, .6)
for t in [50.2, 51.4]: n(t, 'cellos', 'D3', 1.4, .25, -.1, .5)
# CRISIS 52.7–64.3
for t, ch in [(52.8, ['D2', 'A2', 'F3']), (55.6, ['A#1', 'F2', 'D3']), (58.4, ['G1', 'D2', 'A#2']), (61.2, ['A1', 'E2', 'C#3'])]:
    for p in ch: n(t, 'contrabass' if p[-1] == '1' or p in ('D2', 'F2', 'E2') else 'cellos', p, 3.0, .32, 0, .6)
    n(t, 'timpani', ch[0] if ch[0][-1] != '1' else 'D2', 2, .45, 0, .7)
for t, p in [(54.3, 'F4'), (57.0, 'D4'), (59.8, 'A#3'), (62.4, 'A3')]: n(t, 'vibraphone_bowed', p, 2.5, .28, .2, .5)
for t, p in [(56.0, 'A4'), (58.8, 'F4'), (61.6, 'E4')]: n(t, 'violins', p, 2.4, .18, .15, .4)
# PLAN B 64.3–66.6 low pedal, then nothing until 70.0
n(64.35, 'contrabass', 'D2', 2.2, .22, 0, .45); n(64.35, 'cellos', 'A2', 2.2, .16, 0, .4)
# REFLECT 70.0–84.0 (D major, hope with weight)
arp(70.1, 80.5, .48, 'harp', ['D3', 'A3', 'F#4', 'A4', 'D5', 'A4'], .26, -.2, .5)
for t, ch in [(70.2, ['D3', 'A3', 'F#4']), (73.0, ['B2', 'F#3', 'D4']), (75.8, ['G2', 'D3', 'B3']), (78.6, ['A2', 'E3', 'C#4']), (80.9, ['D3', 'A3', 'F#4', 'D4'])]:
    for p in ch: n(t, 'cellos' if p[-1] in '23' else 'violas', p, 3.0 if t < 80 else 3.4, .26, 0, .5)
for t, p, d in [(71.2, 'A3', 1.6), (73.0, 'B3', 1.4), (74.6, 'D4', 2.0), (77.0, 'C#4', 1.4), (78.6, 'E4', 1.8), (80.9, 'F#4', 2.8)]: n(t, 'horn', p, d, .3, -.1, .5)
for t, p in [(76.0, 'F#5'), (78.6, 'A5'), (80.9, 'D6')]: n(t, 'violins', p, 2.4, .18, .15, .4)
n(80.9, 'hand_chimes', 'D6', 2.5, .3, .2, .45); n(80.9, 'contrabass', 'D2', 3.2, .3, 0, .55)
mix = S.render(E, dur=DUR + 2)
mix = S.room(mix, size=.6, mix=.2)
mix = mix[:int(DUR * SR)]
# hard stops (the reverb tails are cut too): before the narrator's answer, and the Plan B silence
for a, b2 in [(25.85, 26.3), (66.6, 70.0)]:
    i0, i1 = int(a * SR), int(b2 * SR); r = int(.03 * SR)
    mix[i0:i0 + r] *= np.linspace(1, 0, r)[:, None]; mix[i0 + r:i1] = 0
sf.write(os.path.join(OUT, 'music.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
used = sorted({e[1] for e in E}); open(os.path.join(HERE, 'music_instruments.txt'), 'w').write('\n'.join(used) + '\n')
print('music.wav', mix.shape, 'peak', float(np.abs(mix).max()), used)
