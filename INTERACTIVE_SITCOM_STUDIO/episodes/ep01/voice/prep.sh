#!/bin/sh
# clean the chosen narrator takes (voice_clean.py: HP 75 Hz, click repair, trim, fades, 48 kHz; watermark kept) and write dur.json
cd "$(dirname "$0")"; . /home/user/Stories/LEMO_CINEMATIC_LAB/tools/env.sh; mkdir -p clean
for f in cast/P*.wav; do id=$(basename $f .wav); $TTS_PY /home/user/Stories/GEO_HISTORY_STUDIO/tools/audio/voice_clean.py $f clean/$id.wav --pre 0.04 --post 0.2 > /dev/null 2>&1; done
$TTS_PY -c "
import soundfile as sf, glob, json, os
d={os.path.basename(f)[:-4]: round(sf.info(f).duration, 3) for f in sorted(glob.glob('clean/*.wav'))}
json.dump(d, open('dur.json','w'), indent=0); print(d)"
