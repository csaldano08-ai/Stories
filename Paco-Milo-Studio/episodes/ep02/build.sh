#!/bin/sh
# Episode 02 — one-command rebuild.   sh episodes/ep02/build.sh [draft|full]
# draft = the whole film at 540x960 (fast, for the mandatory QC pass); full = 1080x1920 final.
# The master soundtrack is never altered: no loudness change, no edit; only encoded to AAC 320 kb/s for the MP4.
set -e
HERE=$(cd "$(dirname "$0")/../.." && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB PATH="$HERE/tools/bin:$PATH" LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
MODE=${1:-draft}
MASTER="$HERE/audio/ep02/master/aprende_italiano.mp3"
[ -f "$MASTER" ] || { echo "put the master soundtrack at $MASTER"; exit 1; }
END=61.056
if [ "$MODE" = full ]; then SIZE=1080x1920; NAME=ep02; else SIZE=540x960; NAME=ep02_draft; fi
cd "$HERE"
python3 tools/build_lyrics_ep02.py > /dev/null
python3 tools/make_subs.py --end $END --name $NAME --lyrics episodes/ep02/lyrics_timeline.json
OUT="$HERE/renders/ep02_$MODE/out"; mkdir -p "$OUT"
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 30 --workers ${WORKERS:-2} --size $SIZE --q "app=episodes/ep02&dur=$END" --out "$OUT/video_nosound.mp4"
ffmpeg -y -loglevel error -i "$OUT/video_nosound.mp4" -t $END -i "$MASTER" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$HERE/renders/ep02_$MODE/paco_milo_${NAME}.mp4"
cp "$HERE/subtitles/${NAME}_es-it.srt" "$HERE/subtitles/${NAME}_es-it.ass" "$HERE/renders/ep02_$MODE/" 2>/dev/null || true
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact "$HERE/renders/ep02_$MODE/paco_milo_${NAME}.mp4"
