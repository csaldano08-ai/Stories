#!/bin/sh
# Episode 1 rebuild: narrator prep → events → sound → chunked render → mux (−14 LUFS, ≤ −1 dBTP). PARTS="1 2 3" sh build.sh
set -e; HERE=$(cd "$(dirname "$0")" && pwd); P=$(cd "$HERE/../.." && pwd); . /home/user/Stories/LEMO_CINEMATIC_LAB/tools/env.sh
sh "$HERE/voice/prep.sh"
for n in ${PARTS:-1 2 3}; do
  (cd "$LIB" && node core/render/events.mjs "$HERE" --q "part=$n" --out "$HERE/audio/events_p$n.json")
  "$LEMO_PY" "$HERE/audio/ep_audio.py" $n
  (cd "$P" && CID=p$n Q="part=$n" EP=episodes/ep01 FRAMES=$("$LEMO_PY" -c "import json;print(int(json.load(open('$HERE/audio/events_p$n.json'))['dur']*30))") SS=${SS:-1.5} WORKERS=${WORKERS:-2} sh tools/render_chunks.sh)
  (cd "$LIB" && sh core/render/mux.sh "$HERE/out_p$n/video.mp4" "$HERE/audio/mix_p$n.wav" "$P/delivery/episodes/EP01_parte$n.mp4" 30 0)
done
