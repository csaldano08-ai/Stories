#!/bin/sh
# resumable render of an episode: CHUNK-frame chunks with tools/render_long.mjs (--frames a:b), joined losslessly
# usage: EP=<episode dir> FRAMES=2520 SS=1.25 WORKERS=2 [DEADLINE=epoch] sh tools/render_chunks.sh
# usage here: CID=final Q="aw=270" EP=episodes/ep001_steam FRAMES=2520 FPS=60 WORKERS=2 CHUNK=240 [DEADLINE=epoch] sh tools/render_chunks.sh
T=$(cd "$(dirname "$0")" && pwd); EP=$(cd "$EP" && pwd); LIB=${LIB:-/root/lemo-opuscar}; export LIB; cd "$LIB"
SS=${SS:-1.25}; W=${WORKERS:-2}; N=${FRAMES:?}; K=${CHUNK:-60}; C="$EP/out_$CID/chunks"; mkdir -p "$C"; : > "$C/list.txt"
a=0
while [ $a -lt $N ]; do b=$((a + K)); [ $b -gt $N ] && b=$N; f="c_$(printf %04d $a).mp4"
  if [ ! -s "$C/$f" ]; then
    [ -n "$DEADLINE" ] && [ "$(date +%s)" -ge "$DEADLINE" ] && { echo "deadline: stop before $a"; exit 2; }
    s=$(date +%s); node "$T/render_long.mjs" "$EP" --size 1080x1920 --fps ${FPS:-60} --workers $W --q "${Q:-c=$CID}" --frames $a:$b --out "$C/$f" 2>&1 | grep -v "note\]\|GL Driver" | tail -1
    echo "chunk $a:$b $(( $(date +%s) - s )) s"
  fi
  [ -s "$C/$f" ] || { echo "chunk $a missing"; exit 1; }
  echo "file '$f'" >> "$C/list.txt"; a=$b
done
( cd "$C" && ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy ../video.mp4 ) && echo "joined $EP/out_$CID/video.mp4"
