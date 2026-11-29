#!/usr/bin/env python3
"""Episode 1 sound, one part at a time:  ep_audio.py <part 1|2|3>
Reads events_p<part>.json (from the page's EV: narrator lines, music cues, sound events) and writes
stems_p<part>/{narrator,music,foley,sfx}.wav + mix_p<part>.wav (48 kHz stereo float). Matteo never speaks: the only
voice is the narrator (Chatterbox Multilingual, Italian, cleaned). Music = original cues from the library sampler
(CC0 / CC-BY instruments); effects synthesised with core/audio/sfx.py. No noise bed, no laugh track."""
import os, sys, json, numpy as np, soundfile as sf
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as Smp
from core.audio import sfx as X
SR = X.SR; H = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(H)
part = int(sys.argv[1]); ev = json.load(open(f'{H}/events_p{part}.json')); EVS = ev['ev']
DUR = float(ev['dur'])
N = int(DUR * SR); Smp.seed(10 + part)
def buf(): return np.zeros((N, 2))
def put(b, x, at, g=1., pan=0.):
    x = np.asarray(x, float)
    if x.ndim == 1: x = np.stack([x * (1 - max(0, pan)), x * (1 + min(0, pan))], 1)
    i = int(at * SR); j = min(N, i + len(x));
    if j > i: b[i:j] += x[:j - i] * g

# —— narrator ——
nar = buf()
for e in EVS:
    if e.get('s') != 'voice': continue
    x, sr = sf.read(f'{EP}/voice/clean/{e["id"]}.wav'); x = x if x.ndim == 1 else x.mean(1)
    if sr != SR: import soxr; x = soxr.resample(x, sr, SR)
    x = x / (np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)) + 1e-9) * .15; x = X.limit(x, .5); put(nar, x, e['t'])

# —— music cues ——
E = []
def n(t, inst, p, d, v=.5, pan=0., g=1.):
    if 0 <= t < DUR: E.append((t, inst, p, d, v, pan, g))
cues = sorted([e for e in EVS if e.get('s') == 'music'], key=lambda e: e['t'])
def until(i): return cues[i + 1]['t'] if i + 1 < len(cues) else DUR
for i, c in enumerate(cues):
    t0, t1, cue = c['t'], until(i), c['cue']
    if cue == 'night_groove':          # lazy lo-fi groove, 84 bpm
        b = 60 / 84; k = 0
        for t in np.arange(t0, t1 - .05, b):
            n(t, 'upright_bass_pizz', ['D2', 'D2', 'A1', 'C2', 'F2', 'E2', 'A1', 'A1'][k % 8], b, .5, -.15, .85)
            if k % 2 == 0: n(t + b / 2, 'kalimba', ['F4', 'A4', 'C5', 'A4'][(k // 2) % 4], b, .32, .2, .65)
            if k % 4 == 0: [n(t, 'vibraphone', p, b * 3.8, .14, 0, .35) for p in (['D4', 'F4', 'A4'] if (k // 4) % 2 == 0 else ['C4', 'E4', 'G4'])]
            k += 1
    if cue == 'photo_sting':           # dreamy memory: harp gliss + glockenspiel sparkle
        for j, p in enumerate(['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6']): n(t0 + j * .06, 'harp', p, 1.8, .35, -.1, .6)
        for j, p in enumerate(['E6', 'G6', 'C7']): n(t0 + .5 + j * .25, 'glockenspiel', p, 1.2, .3, .25, .5)
        [n(t0, 'violins', p, max(.5, t1 - t0), .14, 0, .35) for p in ['C5', 'E5', 'G5']]
    if cue == 'back_to_reality':       # a tuba blat, then the groove again
        n(t0, 'tuba_stac', 'F1', .5, .6, 0, .9); n(t0 + .25, 'tuba_stac', 'E1', .7, .6, 0, .9)
        b = 60 / 84; k = 0
        for t in np.arange(t0 + 1.0, t1 - .05, b): n(t, 'upright_bass_pizz', ['D2', 'A1', 'C2', 'A1'][k % 4], b, .45, -.15, .8); k += 1
    if cue == 'panic':                 # walking pizz up + woodblock
        for j, t in enumerate(np.arange(t0, min(t1, t0 + 3.0), .25)): n(t, 'cellos_pizz', ['A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'G#3', 'A3', 'B3', 'C4', 'D4'][j % 12], .25, .42, -.1, .85)
        for t in np.arange(t0, min(t1, t0 + 3.0), .5): n(t, 'woodblock', 'a', .1, .32, .3, .6)
    if cue == 'sad_trombone':
        for j, (p, d) in enumerate([('A#3', .45), ('A3', .45), ('G#3', .45), ('G3', 1.1)]): n(t0 + j * .45, 'trombone', p, d, .55, 0, .9)
    if cue == 'morning':               # bright ukulele strum + glock + shaker, 104 bpm
        b = 60 / 104; k = 0
        for t in np.arange(t0, t1 - .05, b):
            ch = [['C4', 'E4', 'G4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4']][(k // 4) % 4]
            [n(t + j * .015, 'ukulele', p, b, .32, .15, .6) for j, p in enumerate(ch)]
            if k % 2 == 1: n(t, 'shaker', 'a', .1, .2, -.3, .4)
            if k % 8 == 0: n(t, 'glockenspiel', ch[2][:-1] + '6', .8, .22, .3, .4)
            k += 1
    if cue == 'boing':
        for j, p in enumerate(['C4', 'G4', 'C5', 'E5']): n(t0 + j * .04, 'marimba', p, .3, .45, 0, .7)
    if cue == 'stink_sting':
        for j, p in enumerate(['F3', 'E3', 'D#3']): n(t0 + j * .3, 'bassoon_stac', p, .35, .55, 0, .9)
    if cue == 'dread':
        [n(t0, 'cellos', p, max(.5, t1 - t0), .3, 0, .55) for p in ['D2', 'G#2']]; n(t0, 'timpani', 'D2', 1.6, .45, 0, .7)
    if cue == 'evening_tension':      # slow pulse: low piano, bowed vibraphone pad, a clock-like tick
        b = 60 / 72; k = 0
        for t in np.arange(t0, t1 - .05, b):
            if k % 2 == 0: n(t, 'piano', ['A1', 'A1', 'F1', 'G1'][(k // 2) % 4], b * 2, .32, 0, .6)
            n(t, 'woodblock', 'b' if k % 2 else 'c', .08, .14, .35, .35)
            if k % 8 == 0: [n(t, 'vibraphone_bowed', p, b * 7.5, .18, 0, .4) for p in ['A3', 'C4', 'E4']]
            k += 1
    if cue == 'vote':                 # upbeat button loop for the vote card (Swiss: on the beat, no bounce)
        b = 60 / 120; k = 0
        for t in np.arange(t0, t1 - .05, b):
            n(t, 'marimba', ['C4', 'G4', 'A4', 'E4'][k % 4], b, .4, 0, .7); n(t, 'bass_drum', 'a', .2, .4 if k % 2 == 0 else 0, 0, .6) if k % 2 == 0 else None
            if k % 2 == 1: n(t, 'claps', 'a', .2, .3, .2, .5)
            k += 1
for e in EVS:   # one-shot stings tied to events
    if e.get('s') == 'sting':
        for p in ['D4', 'F4', 'G#4']: n(e['t'], 'trumpet_stac', p, .5, .5, .1, .8)
        n(e['t'], 'timpani', 'D2', 1.2, .55, 0, .9)
    if e.get('s') == 'despair_hit': [n(e['t'], 'piano', p, 1.2, .5, 0, .7) for p in ['C2', 'C#2', 'D2']]
music = Smp.render(E, dur=DUR + 2) if E else np.zeros((N + 2 * SR, 2)); music = Smp.room(music, size=.35, mix=.14)[:N]
for i, c in enumerate(cues):   # hard stops
    if c['cue'] == 'stop':
        i0, i1 = int(c['t'] * SR), int(until(i) * SR); r = int(.02 * SR); music[i0:i0 + r] *= np.linspace(1, 0, r)[:, None]; music[i0 + r:i1] = 0

# —— foley & sfx ——
fol, fx = buf(), buf()
for e in EVS:
    s, t = e.get('s'), e['t']
    if s == 'typing':
        for k in np.arange(t, t + e.get('d', 2), .09): put(fol, X.click(1.3 + np.sin(k * 7) * .2, .5), k, .25, .1)
    if s == 'crunch':
        for k in range(5): put(fol, X.bp(X.noise(.06), 1800, 7000) * .5, t + k * .14, .7)
    if s == 'defeat':   # a short game-over jingle, synthesised square-ish bleeps
        for k, f in enumerate([660, 520, 392, 262]): tt = X.t_(.16); put(fx, np.sign(np.sin(2 * np.pi * f * tt)) * .12 * np.exp(-tt * 6), t + k * .16, .8, .3)
    if s in ('desk_slam', 'hand_desk'): put(fol, X.thump(.8 if s == 'desk_slam' else .6, 100), t, .8, -.1)
    if s == 'buzz': bz = np.sign(np.sin(2 * np.pi * 175 * X.t_(.4))) * .18 * (np.sin(2 * np.pi * 9 * X.t_(.4)) > 0); put(fx, X.lp(bz, 900), t, .8, .25)
    if s in ('notify', 'msg'): put(fx, X.ding(.9 if s == 'notify' else .6), t, .8 if s == 'notify' else .5, .25)
    if s == 'send': put(fx, X.whoosh(.2, .7), t, .4, .2)
    if s == 'shutter': put(fx, X.click(.8, 1), t, .6); put(fx, X.click(1.1, .8), t + .06, .5)
    if s == 'shuffle': put(fol, X.lp(X.brown(.45), 1200) * .25, t, .9, -.1)
    if s == 'chair_roll': put(fol, X.creak(.5), t, .5, .1); put(fol, X.bp(X.noise(.75), 180, 1400) * np.linspace(.25, 0, int(.75 * SR)), t + .05, .8, .2)
    if s in ('stand_settle', 'buckle_thud', 'chair_plop'): put(fol, X.thump(.6, 70), t, .7); s == 'chair_plop' and put(fol, X.creak(.6), t + .05, .6)
    if s == 'hair_rub':
        for k in range(4): put(fol, X.bp(X.noise(.12), 1500, 5000) * .35, t + k * .22, .6, -.1)
    if s in ('step', 'step_soft'): put(fol, X.step(.7 if s == 'step' else .45), t, .75)
    if s == 'turn_whoosh': put(fx, X.whoosh(.35, .6), t, .5, -.2)
    if s == 'yawn': put(fol, X.creak(.35), t + .3, .4)          # the chair creaks as he stretches (no vocal sound: Matteo is silent)
    if s == 'inhale': put(fol, X.bp(X.noise(.5), 300, 2500) * np.linspace(0, .2, int(.5 * SR)), t, .6)
    if s == 'belly_pop': put(fx, X.pop(.9), t, .7)
    if s == 'sniff':
        for k in range(2): put(fol, X.bp(X.noise(.12), 800, 4000) * np.linspace(.3, 0, int(.12 * SR)), t + k * .2, .5)
    if s == 'strain': put(fol, X.creak(.5), t, .4); put(fol, X.creak(.4), t + .9, .35)
    if s == 'card': put(fx, X.click(1.4, .7), t, .45, .2)
    if s == 'end_card': put(fx, X.pop(.6), t, .5)
# —— mix ——
stems = {'narrator': nar, 'music': music * 1.3, 'foley': fol * .8, 'sfx': fx * .6}
env = np.convolve(np.abs(nar).max(1), np.ones(int(.08 * SR)) / int(.08 * SR), 'same'); stems['music'] *= (1 - np.clip(env * 3.2, 0, .6))[:, None]   # duck under the narrator
os.makedirs(f'{H}/stems_p{part}', exist_ok=True)
for k, v in stems.items(): sf.write(f'{H}/stems_p{part}/{k}.wav', v.astype(np.float32), SR, subtype='FLOAT')
mix = X.limit(sum(stems.values()), .9); sf.write(f'{H}/mix_p{part}.wav', mix.astype(np.float32), SR, subtype='FLOAT')
print('part', part, 'dur', DUR, {k: round(float(np.abs(v).max()), 3) for k, v in stems.items()})
