#!/usr/bin/env python3
"""lips.py — lip-sync curves from the voice takes: per 1/30 s → [open, wide, round].
open = loudness envelope (RMS, normalised, gated); wide / round from the spectral centroid (bright = wide 'e/i',
dark = round 'o/u'). Writes voice/lips.json. Objective envelope only — not phoneme-accurate."""
import json, os, sys, numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); out = {}
for nm in ['M01', 'M02']:
    x, sr = sf.read(f'{H}/voice/clean/{nm}.wav'); x = x if x.ndim == 1 else x.mean(1); hop = sr // 30; fr = []
    rms = np.array([np.sqrt(np.mean(x[i:i + hop * 2] ** 2) + 1e-12) for i in range(0, len(x), hop)]); ref = np.percentile(rms, 95)
    for j, i in enumerate(range(0, len(x), hop)):
        seg = x[i:i + hop * 2]; o = np.clip((20 * np.log10(rms[j] / ref + 1e-9) + 30) / 30, 0, 1); o = 0 if o < .12 else o
        sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) if len(seg) > 32 else np.zeros(2); f = np.fft.rfftfreq(len(seg), 1 / sr) if len(seg) > 32 else np.zeros(2)
        c = float((sp * f).sum() / (sp.sum() + 1e-9)); w = float(np.clip((c - 900) / 1400, -1, 1)); r = float(np.clip((1100 - c) / 700, 0, 1)) * o
        fr.append([round(float(o) * .95, 3), round(w * .7, 3), round(r, 3)])
    # smooth (2-frame) so the mouth does not chatter
    a = np.array(fr); a[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4; out[nm] = {'fps': 30, 'frames': a.round(3).tolist()}
json.dump(out, open(f'{H}/voice/lips.json', 'w')); print({k: len(v['frames']) for k, v in out.items()})
