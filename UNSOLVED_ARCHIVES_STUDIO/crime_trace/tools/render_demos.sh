#!/bin/sh
# render_demos.sh — transition demos (EVIDENCE TRANSITION, ARCHIVE RECONSTRUCTION) and the animation-library reel,
# with wall-clock times appended to out/render_times.tsv. usage: SIZE=720x1280 WORKERS=2 STYLE=C sh tools/render_demos.sh
CT=$(cd "$(dirname "$0")/.." && pwd); . /home/user/Stories/LEMO_CINEMATIC_LAB/tools/env.sh; cd "$LIB"
SIZE=${SIZE:-720x1280}; WK=${WORKERS:-2}; ST=${STYLE:-C}; OUT=$CT/out; mkdir -p "$OUT"; LOG=$OUT/render_times.tsv
for spec in "evidence:view=evidence:240" "archive:view=archive:270" "anim_reel:view=anims&mode=reel:1248"; do
  name=${spec%%:*}; rest=${spec#*:}; q=${rest%:*}; n=${rest##*:}
  s=$(date +%s.%N); RENDER_CRF=16 node /home/user/Stories/UNSOLVED_ARCHIVES_STUDIO/tools/render_long.mjs "$CT/lab" --size $SIZE --fps 30 --workers $WK --q "$q&style=$ST" --frames 0:$n --out "$OUT/demo_${name}_$ST.mp4" 2>&1 | grep -vE "note\]|GL Driver" | tail -1
  e=$(date +%s.%N); printf '%s\t%s\t30\t%s\t%s\t%.1f\t%s\n' "demo_${name}_$ST" $SIZE $n $WK $(echo "$e - $s" | bc) $(stat -c %s "$OUT/demo_${name}_$ST.mp4" 2>/dev/null || echo 0) >> "$LOG"
done
