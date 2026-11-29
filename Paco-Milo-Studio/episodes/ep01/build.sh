#!/bin/sh
# Episode 01 — one-command rebuild.   sh episodes/ep01/build.sh [preview|full]
# preview = 0 – 44.6 s (opening section, for approval); full = the whole track (after approval).
# The master soundtrack is never altered: no loudness change, no edit; it is only encoded to AAC 320 kb/s for the MP4.
set -e
HERE=$(cd "$(dirname "$0")/../.." && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB PATH="$HERE/tools/bin:$PATH" LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}   # no GPU here; drop LEMO_ANGLE on a GPU machine
MODE=${1:-preview}
MASTER="$HERE/audio/master/en_italiano_cantar_s.mp3"
[ -f "$MASTER" ] || { echo "put the master soundtrack at $MASTER"; exit 1; }
if [ "$MODE" = full ]; then END=66.75; NAME=ep01; else END=44.6; NAME=ep01_preview; fi
cd "$HERE"
python3 tools/build_lyrics.py
python3 tools/make_subs.py --end $END --name $NAME
OUT="$HERE/renders/$MODE/out"; mkdir -p "$OUT"
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 30 --workers ${WORKERS:-2} --size 1080x1920 --q "app=episodes/ep01&dur=$END" --out "$OUT/video_nosound.mp4"
ffmpeg -y -loglevel error -i "$OUT/video_nosound.mp4" -t $END -i "$MASTER" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$HERE/renders/$MODE/paco_milo_${NAME}.mp4"
cp "$HERE/subtitles/${NAME}_es-it.srt" "$HERE/subtitles/${NAME}_es-it.ass" "$HERE/renders/$MODE/"
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact "$HERE/renders/$MODE/paco_milo_${NAME}.mp4"
