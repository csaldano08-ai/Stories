#!/bin/sh
# master.sh — premaster (mix.wav) → mix_master.wav for −14 LUFS integrated / ≤ −1 dBTP.
# Step 1: a transparent 4×-oversampled look-ahead limiter trims the few transient peaks (paper slaps, pump clank).
# Step 2: two-pass EBU R128 loudnorm in linear mode (measured, then applied as one gain), true-peak ceiling −1.5 dBTP.
H=$(cd "$(dirname "$0")" && pwd)
ffmpeg -v error -y -i "$H/mix.wav" -af "aresample=192000,alimiter=limit=0.80:attack=3:release=80:level=false,aresample=48000" -c:a pcm_f32le "$H/_lim.wav"
J=$(ffmpeg -hide_banner -nostats -i "$H/_lim.wav" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -v error -y -i "$H/_lim.wav" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -ar 48000 -c:a pcm_s24le "$H/mix_master.wav"
rm -f "$H/_lim.wav"; echo "measured: I=$(g input_i) TP=$(g input_tp)"
