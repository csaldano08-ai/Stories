#!/bin/sh
# Episode 04 — one-command rebuild.   sh episodes/ep04/build.sh [draft|full]     (SSAA=… to change the supersampling)
# draft = the whole film at 540x960 (fast, for QC); full = 1080x1920 final (internal supersampling SSAA, default 2: 2160x3840 downsampled).
# The master soundtrack is never altered: no loudness change, no edit; only encoded to AAC 320 kb/s for the MP4.
# Two cuts from the same frames: the full one (until the music ends, 60.7 s) and a short one that closes on the
# first downbeat after the last line (47.62 s, the soundtrack simply stops there: no fade, no re-mix).
set -e
HERE=$(cd "$(dirname "$0")/../.." && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB PATH="$HERE/tools/bin:$PATH" LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
MODE=${1:-draft}
MASTER="$HERE/audio/ep04/master/piano_piano.mp3"
[ -f "$MASTER" ] || { echo "put the master soundtrack at $MASTER"; exit 1; }
END=60.7; SHORT=47.62
if [ "$MODE" = full ]; then SIZE=1080x1920; NAME=ep04; SS=${SSAA:-2}; else SIZE=540x960; NAME=ep04_draft; SS=${SSAA:-1}; fi
cd "$HERE"
python3 tools/build_lyrics_ep04.py > /dev/null
python3 tools/make_subs.py --end $END --name $NAME --lyrics episodes/ep04/lyrics_timeline.json
OUT="$HERE/renders/ep04_$MODE/out"; mkdir -p "$OUT"
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 30 --workers ${WORKERS:-2} --size $SIZE --q "app=episodes/ep04&dur=$END&ssaa=$SS" --out "$OUT/video_nosound.mp4"
R="$HERE/renders/ep04_$MODE"
ffmpeg -y -loglevel error -i "$OUT/video_nosound.mp4" -t $END -i "$MASTER" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$R/paco_milo_${NAME}.mp4"
ffmpeg -y -loglevel error -t $SHORT -i "$OUT/video_nosound.mp4" -t $SHORT -i "$MASTER" -map 0:v -map 1:a -c:v libx264 -crf 14 -preset medium -pix_fmt yuv420p -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$R/paco_milo_${NAME}_corto.mp4"
cp "$HERE/subtitles/${NAME}_es-it.srt" "$HERE/subtitles/${NAME}_es-it.ass" "$R/" 2>/dev/null || true
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact "$R/paco_milo_${NAME}.mp4"
