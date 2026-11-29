#!/bin/sh
# QA for a rendered episode file.   sh tools/qa_video.sh renders/preview/paco_milo_ep01_preview.mp4 44.6
# Prints: stream info, durations, black-frame check, loudness of the MP4's audio vs the master over the same span
# (they must match: the soundtrack is not altered), and writes <file>_contact.jpg (one frame every 2 s).
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd); export PATH="$HERE/tools/bin:$PATH"
F=$1; END=${2:-44.6}; MASTER="${3:-$HERE/audio/master/en_italiano_cantar_s.mp3}"   # 3rd arg: another episode's master
echo "== streams"; ffprobe -v error -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,bit_rate:format=duration,size -of compact "$F"
echo "== black frames (none expected)"; ffmpeg -hide_banner -i "$F" -vf blackdetect=d=0.1:pix_th=0.06 -an -f null - 2>&1 | grep -E "black_start" || echo "none"
lufs() { ffmpeg -hide_banner -nostats -t "$END" -i "$1" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:)" | tr -s ' ' | tr '\n' ' '; echo; }
echo "== loudness, first $END s:  mp4 → $(lufs "$F")"
echo "==                       master → $(lufs "$MASTER")"
ffmpeg -hide_banner -loglevel error -y -i "$F" -vf "fps=1/2,scale=216:384,tile=12x2:padding=4:color=0x1a1a1e" -frames:v 1 "${F%.mp4}_contact.jpg"
echo "== contact sheet: ${F%.mp4}_contact.jpg"
