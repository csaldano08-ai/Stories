#!/bin/sh
# final_encode.sh — one high-quality encode of the picture for delivery (pixel art: flat colours, hard 4×4 blocks).
# The chunks are rendered near-lossless (RENDER_CRF=4); mux.sh makes the −14 LUFS audio; this script takes the picture
# from the joined chunks and the audio from the muxed file, so the picture is compressed ONCE, with x264's animation tuning.
# usage: sh final_encode.sh <joined_chunks.mp4> <muxed.mp4> <out.mp4> [crf=10]
set -e; CRF=${4:-10}
ffmpeg -v error -y -i "$1" -i "$2" -map 0:v -map 1:a -c:v libx264 -preset slow -tune animation -crf "$CRF" -pix_fmt yuv420p -c:a copy -movflags +faststart -shortest "$3"
ls -la "$3"
