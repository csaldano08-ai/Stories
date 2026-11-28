#!/bin/sh
# THE UNLUCKY MAGICIAN — one-command rebuild (voices are cast separately: audio/voice/, tools/audio/exp002_pick_voices.py)
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/../../tools/env.sh"   # lab toolchain: ffmpeg 7+ first in PATH
LIB=${LIB:-/root/lemo-opuscar}; export LIB
cd "$LIB"
node core/render/events.mjs "$HERE"
"$LIB/.venv/bin/python" "$HERE/audio/score.py"
"$LIB/.venv/bin/python" "$HERE/audio/mix.py"
node core/render/video.mjs "$HERE" --fps 30 --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/audio/mix.wav" "$HERE/01_THE_UNLUCKY_MAGICIAN.mp4" 30 3
