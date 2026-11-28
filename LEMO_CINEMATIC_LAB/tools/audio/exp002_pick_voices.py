#!/usr/bin/env python3
"""EXP002: choose one voice per character from a Chatterbox casting report, clean the chosen takes (voice_clean.py),
and write <project>/voices/<line>.wav + voices/lipsync.json (mouth-opening envelope at 15 values/s, for the 2D film).
Choice rule (objective; a human listen is still recommended): every line of the candidate passes the ASR check,
then the highest mean score (ASR match, speaker similarity, ASR confidence, pitch movement = expressiveness).
    python exp002_pick_voices.py <project> <cast_dir> char_prefix:line_id=final_id[,line_id=final_id] ...
    e.g. exp002_pick_voices.py films/exp002-unlucky-magician audio/voice/cast mag:L1=mag_L1,L2=mag_L2 rab:L3=rab_L3"""
import json, os, sys, subprocess, numpy as np, soundfile as sf
proj, cast = sys.argv[1], sys.argv[2]
rep = json.load(open(os.path.join(proj, cast, 'report.json')))
os.makedirs(os.path.join(proj, 'voices'), exist_ok=True)
here = os.path.dirname(os.path.abspath(__file__))
lip, chosen = {}, {}
lp = os.path.join(proj, 'voices', 'lipsync.json')
if os.path.exists(lp): lip = json.load(open(lp))
for spec in sys.argv[3:]:
    pref, lines = spec.split(':'); m = dict(x.split('=') for x in lines.split(','))
    cands = {}
    for lid, R in rep.items():
        ch, line = lid.split('__')
        if not ch.startswith(pref + '_') or line not in m: continue
        R['chosen_score'] = next((r['score'] for r in R['takes'] if r['seed'] == R['chosen']), 0)
        cands.setdefault(ch, []).append((line, R))
    best = None
    for ch, rows in cands.items():
        ok = all(r['chosen_pass'] for _, r in rows) and len(rows) == len(m)
        sc = np.mean([r.get('chosen_score', 0) for _, r in rows])
        print(f'{pref}: {ch} pass={ok} score={sc:.2f}')
        if ok and (best is None or sc > best[1]): best = (ch, sc, rows)
    if not best: print('NO PASSING CANDIDATE for', pref); continue
    ch, sc, rows = best; chosen[pref] = ch
    for line, R in rows:
        src = os.path.join(proj, cast, f'{ch}__{line}.wav'); dst = os.path.join(proj, 'voices', m[line] + '.wav')
        subprocess.run([sys.executable, os.path.join(here, 'voice_clean.py'), src, dst, '--pre', '0.05', '--post', '0.25'], check=True)
        y, sr = sf.read(dst, dtype='float32'); y = y.mean(1) if y.ndim > 1 else y
        hop = sr // 15; env = np.array([np.sqrt(np.mean(y[i:i + hop] ** 2)) for i in range(0, len(y), hop)])
        env = np.clip(env / (np.percentile(env, 95) + 1e-9), 0, 1)
        lip[m[line]] = [round(float(v), 3) for v in env]
json.dump(lip, open(lp, 'w')); json.dump(chosen, open(os.path.join(proj, 'voices', 'cast_choice.json'), 'w'), indent=1)
print('chosen', chosen)
