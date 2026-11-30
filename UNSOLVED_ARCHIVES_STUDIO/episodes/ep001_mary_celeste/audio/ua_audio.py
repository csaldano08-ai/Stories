#!/usr/bin/env python3
"""EP001 Mary Celeste — sound. Everything is keyed to the film's own timeline (audio/events.json, exported from the page
with core/render/events.mjs), so a new voice take re-times music and effects with the picture.

Stems (48 kHz stereo float): voice, music, ambience, foley, sfx  →  mix.wav (premaster; master.sh does −14 LUFS / −1 dBTP).

Music: original score in D minor written here, played on sampled orchestral instruments from the library sampler
(VSCO2 CE / VCSL = CC0, Salamander piano = CC BY 3.0 — credits written to audio/CREDITS.txt). One structure per scene:
  S01 the empty ship     low string drone + a four-note piano motif that does not resolve
  S02 departure / map    pizzicato ostinato (76 BPM), i–VI–III–VII; harp on the port, high violins on the voyage
  S03 encounter          tremolo violins pp, cello line falling Bb→A, soft timpani on the boarding
  S04 evidence           hold: drone; desk: quiet repeated piano notes + pizzicato walk, i–iv–VI–V
  S05 hypotheses         suspended high strings (A: still) / slow low pulse (B: heavy sea), never resolved
  S06 unsolved           open fifth, a solo violin phrase, the piano motif again, ending on a suspended chord
Music sits ~8 dB under the narration (envelope ducking from the voice stem), never a riser/whoosh bed.
Effects are motivated by an on-screen event (one frame after it) or by the location; no continuous white-noise bed."""
import os, sys, json, numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio import sfx as X
SR = X.SR; H = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(H)
EVF = json.load(open(f'{H}/events.json')); EV = EVF['ev']; DUR = float(EVF['dur']) + .5; N = int(DUR * SR)
rng = np.random.default_rng(1872); S.seed(1872); FR = 1 / 30
def buf(): return np.zeros((N, 2))
def put(b, x, at, g=1., pan=0.):
    x = np.asarray(x, float)
    if x.ndim == 1: x = np.stack([x * min(1, 1 - pan), x * min(1, 1 + pan)], 1)
    i = int(round(at * SR)); j = min(N, i + len(x))
    if i < 0: x = x[-i:]; j = min(N, len(x)); i = 0
    if j > i: b[i:j] += x[:j - i] * g
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def t_(d): return np.arange(int(round(d * SR))) / SR
def bell(d): return np.sin(np.linspace(0, np.pi, int(round(d * SR))))
def first(s, k=None): return next(e['t'] for e in EV if e['s'] == s and (k is None or e.get('name') == k or e.get('id') == k))
def every(s): return [e for e in EV if e['s'] == s]
SC = {e['name']: e['t'] for e in every('scene')}; END = first('endcard'); LN = {e['id']: e for e in every('line')}
s1, s2, s3, s4, s5, s6 = (SC[k] for k in ('S01', 'S02', 'S03', 'S04', 'S05', 'S06'))
port0 = first('port_in'); route0 = [e['t'] for e in every('map_in')][1]; desk0 = first('photo'); pump0 = first('pump'); fog0 = first('fog')
tt = np.arange(N) / SR
def gate(a, b, fi=1., fo=1.): return np.clip((tt - a) / fi, 0, 1) * np.clip((b - tt) / fo, 0, 1)

# ——————————————————————————————— voice ———————————————————————————————
voice = buf()
for k, e in LN.items():
    y, sr = sf.read(f'{EP}/voice/clean/{k}.wav'); y = y if y.ndim == 1 else y.mean(1)
    if sr != SR: y = soxr.resample(y, sr, SR)
    put(voice, y, e['t'], 1.0)
venv = np.sqrt(np.convolve(voice[:, 0] ** 2, np.ones(int(SR * .25)) / int(SR * .25), 'same'))
duck = 1 - .6 * np.clip(venv / (venv.max() * .12), 0, 1)                      # −8 dB under speech
duck = np.convolve(duck, np.ones(int(SR * .3)) / int(SR * .3), 'same')        # smooth (no pumping)

# ——————————————————————————————— music ———————————————————————————————
ev = []   # (t, inst, pitch, dur, vel, pan[, gain])
def E(t, inst, p, d, v, pan=0., g=1.): ev.append((max(0., t), inst, p, d, v, pan, g))
# S01 — drone + motif (D5 A4 F4 E4 … second time ends on C#5: unresolved)
E(s1 + .2, 'contrabass', 'D1', s2 - s1 + 1.5, .30, 0, .9); E(s1 + .6, 'cellos', 'D2', s2 - s1 + 1.2, .28, -.2, .8); E(s1 + 3.5, 'violas', 'A3', s2 - s1 - 2, .2, .3, .55)
for i, (p, dt) in enumerate([('D5', 0), ('A4', 1.4), ('F4', 2.8), ('E4', 4.2), ('D5', 7.2), ('A4', 8.6), ('F4', 10.0), ('C#5', 11.4)]):
    E(s1 + 1.6 + dt, 'piano', p, 2.4, .32 if i % 4 else .38, .15, .9)
E(LN['L01c']['t'] + LN['L01c']['d'] + .2, 'harp', 'D6', 3, .35, .4, .7)            # the title appears
# S02 — pizzicato ostinato 76 BPM; chords i–VI–III–VII
B = 60 / 76; CH = [('D3', 'F3', 'A3'), ('Bb2', 'D3', 'F3'), ('F2', 'A2', 'C3'), ('C3', 'E3', 'G3')]
OST = {0: ['D2', 'A2', 'D3', 'A2'], 1: ['Bb1', 'F2', 'Bb2', 'F2'], 2: ['F1', 'C2', 'F2', 'C2'], 3: ['C2', 'G2', 'C3', 'G2']}
n = int((s3 - s2) / B) + 2
for i in range(n):
    t = s2 + .4 + i * B; bar = (i // 8) % 4
    E(t, 'cellos_pizz', OST[bar][i % 4], .5, .42 if i % 4 == 0 else .3, -.25, .9)
    if i % 8 == 0:
        for p in CH[bar]: E(t, 'violas', p, 8 * B + .3, .22, .2, .5)
        if port0 <= t < route0: E(t, 'harp', CH[bar][0][:-1] + '4', 2, .3, .45, .5); E(t + B, 'harp', CH[bar][1][:-1] + '4', 2, .26, .45, .45); E(t + 2 * B, 'harp', CH[bar][2][:-1] + '4', 2, .26, .45, .45)
        if t >= route0: E(t, 'violins', 'A4' if bar != 3 else 'G4', 8 * B + .3, .2, .3, .5)
# S03 — encounter
E(s3, 'violins_trem', 'A4', s4 - s3 + .5, .16, .3, .5); E(s3, 'violins_trem', 'D5', s4 - s3 + .5, .12, -.3, .4)
E(s3 + .3, 'cellos', 'Bb2', (s4 - s3) * .55, .28, -.2, .7); E(s3 + .3 + (s4 - s3) * .55, 'cellos', 'A2', (s4 - s3) * .45 + 1, .3, -.2, .75)
E(s3, 'contrabass', 'D1', s4 - s3 + 1, .25, 0, .8)
tb = LN['L03b']['t']
for k in range(5): E(tb + k * .9, 'timpani', 'A1', 1.4, .18 + .05 * k, 0, .7)
# S04 — hold drone, then the desk pulse
E(s4, 'cellos', 'D2', desk0 - s4 + 1, .26, -.2, .7); E(s4, 'contrabass', 'D1', desk0 - s4 + 1, .24, 0, .7); E(s4 + .5, 'violas', 'F3', desk0 - s4, .16, .3, .45)
CH4 = [('D3', 'F3', 'A3'), ('G2', 'Bb2', 'D3'), ('Bb2', 'D3', 'F3'), ('A2', 'C#3', 'E3')]; B4 = 60 / 84
for i in range(int((s5 - desk0) / (B4 / 2))):
    t = desk0 + .3 + i * B4 / 2; bar = (i // 16) % 4
    E(t, 'piano', 'D5' if bar != 3 else 'C#5', .3, .16 + (.05 if i % 4 == 0 else 0), .2, .75)
    if i % 2 == 0: E(t, 'cellos_pizz', CH4[bar][(i // 2) % 3].replace('3', '2') if (i // 2) % 3 else CH4[bar][0].replace('3', '2'), .5, .3, -.3, .8)
    if i % 16 == 0:
        for p in CH4[bar]: E(t, 'violas', p, 16 * B4 / 2 + .3, .18, .25, .45)
# S05 — hypotheses: A still (suspended), B a slow low pulse
E(s5, 'violins', 'E5', pump0 - s5 + .8, .16, .35, .5); E(s5, 'violins', 'A4', pump0 - s5 + .8, .16, -.35, .5); E(s5 + .4, 'violas', 'D4', pump0 - s5, .16, 0, .45)
E(s5, 'cellos', 'G2', pump0 - s5 + .5, .22, -.2, .6)
E(pump0, 'cellos', 'Bb2', s6 - pump0 + .6, .24, -.2, .65); E(pump0, 'violas', 'F3', s6 - pump0 + .6, .18, .2, .45); E(pump0, 'violins', 'C5', s6 - pump0 + .6, .14, .3, .45)
for k in range(int((s6 - pump0) / 1.6)): E(pump0 + .2 + k * 1.6, 'contrabass_pizz', 'Bb0' if k % 4 < 2 else 'A0', .8, .35, 0, .8)   # the swell
# S06 — open fifth, solo violin, the motif, a suspended end (Dsus2: no third — nothing is resolved)
E(s6, 'cellos', 'D2', END - s6 + 4, .26, -.2, .7); E(s6, 'contrabass', 'D1', END - s6 + 4, .22, 0, .7); E(s6 + .3, 'violas', 'A2', END - s6 + 3.5, .18, .2, .5)
for p, dt, d in [('A4', 1.0, 2.2), ('D5', 3.2, 2.0), ('E5', 5.2, 2.6), ('F5', 7.8, 2.0), ('E5', 9.8, 3.6)]: E(s6 + dt, 'violin', p, d, .26, .25, .6)
for i, (p, dt) in enumerate([('D5', 0), ('A4', 1.4), ('F4', 2.8), ('E4', 4.2)]): E(END - 4.6 + dt, 'piano', p, 2.6, .3, .15, .85)
E(END + .2, 'piano', 'D2', 4, .34, 0, .9); E(END + .2, 'piano', 'A3', 4, .26, .1, .7); E(END + .2, 'piano', 'E4', 4, .24, .2, .65); E(END + .25, 'harp', 'D5', 3, .3, .4, .6)
music = S.render([e for e in ev], dur=DUR, master=False)
music = S.room(music, size=.55, mix=.22)
music = music[:N] if len(music) >= N else np.vstack([music, np.zeros((N - len(music), 2))])
music *= (np.clip(tt / .6, 0, 1) * np.clip((DUR - tt) / 1.2, 0, 1) * duck)[:, None]

# ——————————————————————————————— ambience (by location) ———————————————————————————————
amb = buf()
sea = gate(s1, s2 + .8, .4, 1.) + gate(s3 - .4, desk0 + .3, 1., .4) + gate(s5 - .4, DUR, .9, 2.)
hold = gate(s4 + 1.2, desk0, 1.2, .3)
sea = np.clip(sea, 0, 1) * (1 - .55 * hold)
swell = .55 + .45 * np.sin(2 * np.pi * tt / 6.4) ** 2                       # the 64 m swell: period ≈ 6.4 s
w1 = bp(X.brown(DUR + .01)[:N], 120, 900) ; w2 = bp(X.noise(DUR + .01)[:N], 400, 2400) * (.4 + .6 * np.sin(2 * np.pi * tt / 6.4 + 1.1) ** 8)
waves = (X.norm(w1) * .55 + X.norm(w2) * .18) * swell
wind = X.norm(bp(X.brown(DUR + .01)[:N], 250, 1100)) * (.5 + .5 * np.sin(2 * np.pi * tt / 11 + .4)) * .14
fogk = gate(fog0, DUR, 3, 2); seaL = waves * sea * (1 - .35 * fogk) + wind * sea
amb[:, 0] += seaL; amb[:, 1] += np.roll(seaL, int(SR * .013))
inside = lp(X.brown(DUR + .01)[:N], 260); inside = X.norm(inside) * .25 * hold * swell
amb[:, 0] += inside; amb[:, 1] += inside
# port (New York, illustrative): water lapping on the pilings, a far ship's bell, a few gulls, distant wood work
pg = gate(port0, route0 + .6, .8, .8)
lap = X.norm(bp(X.noise(DUR + .01)[:N], 200, 1400)) * (np.sin(2 * np.pi * tt / 2.3) ** 6) * .16 * pg; amb[:, 0] += lap; amb[:, 1] += np.roll(lap, 400)
put(amb, S.note('tubular_bells', 'C5', 2.5, .25), port0 + 1.8, .18, -.6); put(amb, S.note('tubular_bells', 'C5', 2.5, .22), port0 + 2.6, .16, -.6)
def gull(d=.45):
    t = t_(d); f = 1500 + 700 * np.exp(-t * 7) - 250 * t; ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + .35 * np.sin(2 * ph) + .15 * np.sin(3 * ph)) * bell(d) ** .6 * .12
for t0 in (port0 + 1.0, port0 + 1.5, port0 + 4.6, port0 + 6.2): put(amb, gull(.35 + rng.random() * .2), t0, .5, rng.uniform(-.7, .7))
for k in range(6): put(amb, lp(X.thump(.6, 160 + rng.random() * 60), 1800), port0 + 1.2 + k * 1.3 + rng.random() * .4, .12, rng.uniform(-.8, .8))

# ——————————————————————————————— foley ———————————————————————————————
fol = buf()
def flap(d=.6):   # sail canvas: band-limited noise with a 9–12 Hz flutter
    t = t_(d); x = bp(X.noise(d), 180, 1600) * (.5 + .5 * np.sign(np.sin(2 * np.pi * (9 + 3 * rng.random()) * t))) * bell(d); return x * .3
for lo, hi, dens in [(s1 + .5, s2, .35), (s3 + 2, s4, .35), (s6, fog0, .25), (s5, s6, .25)]:   # hull & rigging creaks, canvas
    t = lo
    while t < hi:
        put(fol, X.creak(.5 + .4 * rng.random()), t, .22 if lo != s5 else .14, rng.uniform(-.5, .5))
        if rng.random() < .5: put(fol, flap(.4 + .4 * rng.random()), t + 1.1, .5, rng.uniform(-.6, .6))
        t += 2.2 + rng.random() * 2.5 / dens * .4
for e in every('oar'):   # oar catch: a short splash + the loom knocking in the rowlock
    t = e['t'] + FR; sp = bp(X.noise(.35), 500, 3500) * np.exp(-t_(.35) * 12); put(fol, sp * .5, t, .6, .3); put(fol, X.clack(.7, .6), t - .25, .18, .3)
for e in every('hatch'): put(fol, X.thump(.8, 110), e['t'] + FR, .5); put(fol, X.creak(.8), e['t'] + .2, .3)
def paper(d=.28, lo=1500, hi=7000): return bp(X.noise(d), lo, hi) * bell(d) ** 1.5 * .35
for e in every('card'): put(fol, paper(.3), e['t'] + FR - .15, .5, rng.uniform(-.3, .3)); put(fol, X.click(.8, .5), e['t'] + FR + .12, .22)
for e in every('photo'): put(fol, paper(.22, 1200, 6000), e['t'] + FR, .55); put(fol, X.thump(.35, 220), e['t'] + FR + .18, .2)
for e in every('folder'): put(fol, paper(.55, 400, 3000), e['t'] + FR, .6, -.2); put(fol, X.thump(.45, 150), e['t'] + .9, .3, -.2)
for e in every('pump'):   # iron: the dismantled pump gear knocks; a short metallic ring
    t = e['t'] + FR + .6; ring = np.sin(2 * np.pi * 820 * t_(1.2)) * np.exp(-t_(1.2) * 5) * .12 + np.sin(2 * np.pi * 1310 * t_(1.2)) * np.exp(-t_(1.2) * 7) * .06
    put(fol, X.clack(.55, .8), t, .4); put(fol, ring, t, .5)

# ——————————————————————————————— sfx (transitions and reveals; sparse) ———————————————————————————————
sfx = buf()
for t in [e['t'] for e in every('map_in')]:   # the chart unrolls: a low paper swell, not a whoosh
    put(sfx, bp(X.noise(1.0), 150, 900) * bell(1.0) * .3, t + FR, .6)
for e in every('section'):   # the section slides open + latch
    d = 1.6; put(sfx, bp(X.noise(d), 500, 2600) * bell(d) * .12, e['t'], .8, .1); put(sfx, X.click(1.2, .7), e['t'] + d, .4); put(sfx, X.thump(.35, 130), e['t'] + d, .3)
put(sfx, lp(X.brown(2.4), 300) * bell(2.4) * .5, fog0 + FR, .7)   # fog closes in
put(sfx, lp(X.brown(1.6), 200) * bell(1.6) * .35, END, .6)

stems = {'voice': voice, 'music': music * 2.9, 'ambience': amb * .45, 'foley': fol * .9, 'sfx': sfx * .8}
DCB = butter(2, 25, 'high', fs=SR, output='sos'); stems = {k: sosfilt(DCB, v, axis=0) for k, v in stems.items()}
os.makedirs(f'{H}/stems', exist_ok=True)
for k, v in stems.items(): sf.write(f'{H}/stems/{k}.wav', v.astype(np.float32), SR, subtype='FLOAT')
mix = X.limit(sum(stems.values()), .9); sf.write(f'{H}/mix.wav', mix.astype(np.float32), SR, subtype='FLOAT')
used = sorted({e[1] for e in ev} | {'tubular_bells'})
open(f'{H}/CREDITS.txt', 'w').write('\n'.join(S.credits(used)) + '\n')
print({k: round(float(np.abs(v).max()), 3) for k, v in stems.items()}, 'mix peak', round(float(np.abs(mix).max()), 3), 'instruments', used)
