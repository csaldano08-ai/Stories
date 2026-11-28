#!/bin/sh
# THE LAST BATTERY — rebuild. The picture is long in software WebGL: it renders in resumable 50-frame chunks
# (tools/render_chunks.sh), so a stopped render continues where it was. Voices are cast separately (audio/voice/).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/../../tools/env.sh"   # lab toolchain: ffmpeg 7+ first in PATH
LIB=${LIB:-/root/lemo-opuscar}; export LIB
cd "$LIB"
node core/render/events.mjs "$HERE"
"$LIB/.venv/bin/python" "$HERE/audio/score.py"
"$LIB/.venv/bin/python" "$HERE/audio/mix.py"
sh "$HERE/tools/render_chunks.sh"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/audio/mix.wav" "$HERE/02_THE_LAST_BATTERY.mp4" 30 2
