#!/bin/sh
# render_clips.sh — the five 15 s benchmark clips with identical conditions (size, fps, workers, frames, encoder),
# logging the wall-clock time of each render. usage: SIZE=720x1280 WORKERS=2 [TAG=_h] sh tools/render_clips.sh [styles]
CT=$(cd "$(dirname "$0")/.." && pwd); . /home/user/Stories/LEMO_CINEMATIC_LAB/tools/env.sh; cd "$LIB"
SIZE=${SIZE:-720x1280}; WK=${WORKERS:-2}; OUT=$CT/out; mkdir -p "$OUT"; LOG=$OUT/render_times.tsv
[ -s "$LOG" ] || printf 'style\tsize\tfps\tframes\tworkers\twall_s\tfile_bytes\n' > "$LOG"
for st in ${*:-A B C D E}; do
  s=$(date +%s.%N); RENDER_CRF=12 node /home/user/Stories/UNSOLVED_ARCHIVES_STUDIO/tools/render_long.mjs "$CT/lab" --size $SIZE --fps 30 --workers $WK --q "view=bench&style=$st" --frames 0:450 --out "$OUT/clip_$st$TAG.mp4" 2>&1 | grep -vE "note\]|GL Driver" | tail -1
  e=$(date +%s.%N); printf '%s\t%s\t30\t450\t%s\t%.1f\t%s\n' $st $SIZE $WK $(echo "$e - $s" | bc) $(stat -c %s "$OUT/clip_$st$TAG.mp4" 2>/dev/null || echo 0) >> "$LOG"
done
cat "$LOG"
