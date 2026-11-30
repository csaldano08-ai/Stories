#!/bin/sh
# prep.sh — take the chosen narrator takes (chosen.json: line id → take file; default cast/<id>.wav, the best take the
# casting tool picked), clean them gently (voice_clean.py: HP 75 Hz, isolated-click repair, trim with natural pre-roll
# and tail, fades, 48 kHz; Chatterbox's Perth watermark kept) and write dur.json, which re-times the whole film.
cd "$(dirname "$0")"; . /home/user/Stories/LEMO_CINEMATIC_LAB/tools/env.sh; mkdir -p clean
$TTS_PY - <<'PY'
import json, os, subprocess, soundfile as sf
L = json.load(open('lines.json')); C = json.load(open('chosen.json')); rep = {}
for l in L:
    k = l['id']; src = C.get(k, f'cast/{k}.wav')
    subprocess.run([os.environ['TTS_PY'], '/home/user/Stories/GEO_HISTORY_STUDIO/tools/audio/voice_clean.py', src, f'clean/{k}.wav', '--pre', '0.04', '--post', '0.22', '--report', f'clean/{k}.json'], check=True, capture_output=True)
    rep[k] = {'take': src, 'dur': round(sf.info(f'clean/{k}.wav').duration, 3)}
json.dump({k: v['dur'] for k, v in rep.items()}, open('dur.json', 'w'), indent=0); json.dump(rep, open('clean/takes_used.json', 'w'), indent=1)
print(json.dumps(rep))
PY
