#!/usr/bin/env python3
"""Pick explicit takes from a casting run, clean them (voice_clean.py: trim, de-click, no denoise colouring), and write
<episode>/voices/<id>.wav + voices/dur.json + voices/lipsync.json (mouth envelope, 15 values per second).
    python3 tools/audio/pick_takes.py <episode> <cast_dir> id=take_basename[,…]
Each choice is logged to voices/choices.json with the casting metrics of that take."""
import json, os, sys, subprocess, numpy as np, soundfile as sf
ep, cast = sys.argv[1], sys.argv[2]; here = os.path.dirname(os.path.abspath(__file__))
rep = json.load(open(os.path.join(cast, 'report.json')))
out = os.path.join(ep, 'voices'); os.makedirs(out, exist_ok=True)
dur, lip, ch = {}, {}, {}
for spec in sys.argv[3:]:
    fid, take = spec.split('=')
    src = os.path.join(cast, 'takes', take + '.wav'); dst = os.path.join(out, fid + '.wav')
    subprocess.run([sys.executable, os.path.join(here, 'voice_clean.py'), src, dst, '--pre', '0.04', '--post', '0.2'], check=True, capture_output=True)
    y, sr = sf.read(dst, dtype='float32'); y = y.mean(1) if y.ndim > 1 else y
    hop = sr // 15; env = np.array([np.sqrt(np.mean(y[i:i + hop] ** 2)) for i in range(0, len(y), hop)])
    env = np.clip(env / (np.percentile(env, 95) + 1e-9), 0, 1)
    lip[fid] = [round(float(v), 3) for v in env]; dur[fid] = round(len(y) / sr, 3)
    line, seed = take.rsplit('_s', 1)
    m = next((t for t in rep[line]['takes'] if t['seed'] == int(seed)), {})
    ch[fid] = {'take': take, 'asr': m.get('asr'), 'word_match': m.get('word_match'), 'sim': m.get('sim'), 'f0_spread_st': m.get('f0_spread_st'), 'pause_floor_db': m.get('pause_floor_db'), 'auto_pass': m.get('pass')}
    print(fid, dur[fid], 's')
json.dump(dur, open(os.path.join(out, 'dur.json'), 'w'), indent=1); json.dump(lip, open(os.path.join(out, 'lipsync.json'), 'w'))
json.dump(ch, open(os.path.join(out, 'choices.json'), 'w'), indent=1)
