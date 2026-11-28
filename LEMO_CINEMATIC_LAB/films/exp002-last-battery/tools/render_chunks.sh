#!/bin/sh
# resumable render: 50-frame chunks with tools/render_long.mjs (--frames a:b, 15-min screenshot timeout), joined losslessly into out/video.mp4
HERE=$(cd "$(dirname "$0")/.." && pwd); LIB=${LIB:-/root/lemo-opuscar}; export LIB; cd "$LIB"
SS=${SS:-2}; W=${WORKERS:-3}; C="$HERE/out/chunks"; mkdir -p "$C"; : > "$C/list.txt"
a=0
while [ $a -lt 900 ]; do b=$((a + 50)); f="c_$(printf %03d $a).mp4"
  if [ ! -s "$C/$f" ]; then
    [ -n "$DEADLINE" ] && [ "$(date +%s)" -ge "$DEADLINE" ] && { echo "deadline: stop before $a"; exit 2; }
    s=$(date +%s); node "$HERE/tools/render_long.mjs" "$HERE" --fps 30 --workers $W --q "ss=$SS" --frames $a:$b --out "$C/$f" 2>&1 | grep -v "note\]\|GL Driver" | tail -1
    echo "chunk $a:$b $(( $(date +%s) - s )) s"
  fi
  [ -s "$C/$f" ] || { echo "chunk $a missing"; exit 1; }
  echo "file '$f'" >> "$C/list.txt"; a=$b
done
( cd "$C" && ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy ../video.mp4 ) && echo "joined $HERE/out/video.mp4"
