#!/bin/sh
# render_gait.sh — gait lab videos (before = frozen v1 engine, after = current engine), side view + joint curves and a
# foot close-up, style C, wall times appended to out/render_times.tsv. usage: sh tools/render_gait.sh
CT=$(cd "$(dirname "$0")/.." && pwd); . /home/user/Stories/LEMO_CINEMATIC_LAB/tools/env.sh; cd "$LIB"
OUT=$CT/out; LOG=$OUT/render_times.tsv; mkdir -p "$OUT"
for spec in "gait_v1:view=gait&engine=v1&mode=video:960x960" "gait_v2:view=gait&engine=v2&mode=video:960x960" "gaitfeet_v1:view=gait&engine=v1&mode=video&feet=1:960x540" "gaitfeet_v2:view=gait&engine=v2&mode=video&feet=1:960x540"; do
  name=${spec%%:*}; rest=${spec#*:}; q=${rest%:*}; size=${rest##*:}
  s=$(date +%s.%N); RENDER_CRF=16 node /home/user/Stories/UNSOLVED_ARCHIVES_STUDIO/tools/render_long.mjs "$CT/lab" --size $size --fps 30 --workers 2 --q "$q&style=C" --out "$OUT/$name.mp4" 2>&1 | grep -vE "note\]|GL Driver" | tail -1
  e=$(date +%s.%N); printf '%s\t%s\t30\t%s\t2\t%.1f\t%s\n' "$name" $size 228 $(echo "$e - $s" | bc) $(stat -c %s "$OUT/$name.mp4" 2>/dev/null || echo 0) >> "$LOG"
done
