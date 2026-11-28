#!/bin/sh
# Render the 3D rig tests (1x supersampling to keep them quick) and join them into one reel
HERE=$(cd "$(dirname "$0")/.." && pwd); LIB=${LIB:-/root/lemo-opuscar}; cd "$LIB"
for id in robot dog cable; do
  [ -s "$HERE/tests/rig_$id.mp4" ] || node core/render/video.mjs "$HERE" --fps 30 --workers 3 --q "mode=test&id=$id&ss=1" --out "$HERE/tests/rig_$id.mp4" 2>&1 | grep -v "note\]\|GL Driver" | tail -1
done
cd "$HERE/tests" && printf "file 'rig_robot.mp4'\nfile 'rig_dog.mp4'\nfile 'rig_cable.mp4'\n" > list.txt && ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy RIG_TESTS_3D.mp4 && echo REEL3D_OK
