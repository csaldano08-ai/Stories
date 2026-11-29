#!/bin/sh
# Re-render only some time ranges of an episode and splice them into the existing render, instead of re-rendering
# everything (a full pass is ~7 s per frame on this CPU-only container).
#   sh tools/patch_render.sh preview 11.9765:14.019 16.63:21.13          (episode 1: preview | full)
#   EP=ep02 sh tools/patch_render.sh full 47.2:59.7                        (episode 2: draft | full)
# Each range a:b (seconds, usually shot boundaries) covers the frames f with a <= f/30 < b, the same frames the
# full render drew for that span. The ranges render in parallel through the page's ?from= parameter; the result
# replaces renders/<mode>/paco_milo_<name>.mp4 (the master soundtrack is muxed again, unaltered).
# Only valid when the change does not affect frames outside the ranges (camera of a shot, acting held inside it).
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB PATH="$HERE/tools/bin:$PATH" LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
MODE=$1; shift
EP=${EP:-ep01}
if [ "$EP" = ep02 ]; then
  RDIR="$HERE/renders/ep02_$MODE"; END=61.056; MASTER="$HERE/audio/ep02/master/aprende_italiano.mp3"
  if [ "$MODE" = full ]; then NAME=ep02; else NAME=ep02_draft; fi
else
  RDIR="$HERE/renders/$MODE"; MASTER="$HERE/audio/master/en_italiano_cantar_s.mp3"
  if [ "$MODE" = full ]; then END=66.75; NAME=ep01; else END=44.6; NAME=ep01_preview; fi
fi
OUT="$RDIR/out"; BASE="$OUT/video_nosound.mp4"
[ -f "$BASE" ] || { echo "no base render at $BASE: run episodes/ep01/build.sh $MODE first"; exit 1; }
FPS=30; N=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$BASE" | tr -dc 0-9)
frame() { python3 -c "import math; print(math.ceil($1 * $FPS - 1e-6))"; }
# 1. render the ranges in parallel (one or two workers each, by length)
PIDS=""; LIST=""
for R in "$@"; do
  A=$(frame "${R%:*}"); B=$(frame "${R#*:}"); W=1; [ $((B - A)) -gt 90 ] && W=2
  P="$OUT/patch_${A}_${B}.mp4"; LIST="$LIST $A:$B"
  if [ -f "$P" ] && grep -q "^done" "$P.log" 2>/dev/null; then echo "range $R → $P already rendered"; continue; fi   # delete it to re-render
  (cd "$LIB" && node core/render/video.mjs "$HERE" --fps $FPS --workers $W --size 1080x1920 \
     --q "app=episodes/$EP&from=$(python3 -c "print($A/$FPS)")&dur=$(python3 -c "print($B/$FPS)")" --out "$P" > "$P.log" 2>&1) &
  PIDS="$PIDS $!"; echo "range $R → frames $A–$((B - 1)) ($((B - A)) frames, $W worker(s)) → $P"
done
for p in $PIDS; do wait $p || { echo "a patch render failed: see $OUT/patch_*.log"; exit 1; }; done
# 2. splice: base [0,A1) + patch1 + base [B1,A2) + … + base [Bn, N); one re-encode at the render's own settings
FC="[0:v]split=$(( $(echo $LIST | wc -w) + 1 ))"; i=0; for _ in $LIST x; do FC="$FC[s$i]"; i=$((i + 1)); done; FC="$FC;"
CAT=""; PREV=0; i=0; j=1; INPUTS=""
for AB in $LIST; do
  A=${AB%:*}; B=${AB#*:}
  FC="$FC[s$i]trim=start_frame=$PREV:end_frame=$A,setpts=PTS-STARTPTS[b$i];[$j:v]setpts=PTS-STARTPTS[p$i];"
  CAT="$CAT[b$i][p$i]"; INPUTS="$INPUTS -i $OUT/patch_${A}_${B}.mp4"; PREV=$B; i=$((i + 1)); j=$((j + 1))
done
FC="$FC[s$i]trim=start_frame=$PREV:end_frame=$N,setpts=PTS-STARTPTS[b$i];$CAT[b$i]concat=n=$((2 * i + 1)):v=1:a=0[v]"
ffmpeg -y -loglevel error -i "$BASE" $INPUTS -filter_complex "$FC" -map "[v]" -r $FPS -c:v libx264 -preset medium -crf 14 -pix_fmt yuv420p "$OUT/video_patched.mp4"
M=$(ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$OUT/video_patched.mp4" | tr -dc 0-9)
[ "$M" = "$N" ] || { echo "frame count changed: $N → $M"; exit 1; }
mv "$OUT/video_patched.mp4" "$BASE"
# 3. mux the master again (unaltered: AAC 320 kb/s, no loudness change), as build.sh does
ffmpeg -y -loglevel error -i "$BASE" -t $END -i "$MASTER" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$RDIR/paco_milo_${NAME}.mp4"
echo "spliced $LIST into $N frames → $RDIR/paco_milo_${NAME}.mp4"
