#!/bin/sh
# master.sh — EP001 premaster → mastered mix for the −14 LUFS / ≤ −1 dBTP delivery.
# The premaster's peak-to-loudness ratio is 16.2 dB (sharp exhaust transients), so loudness normalisation alone is
# stopped by the true-peak ceiling at about −14.9 LUFS. A transparent look-ahead limiter (4× oversampled) takes ~3 dB
# off the transient peaks first; mux.sh's two-pass loudnorm then lands on −14 LUFS with a linear gain.
H=$(cd "$(dirname "$0")" && pwd)
ffmpeg -v error -y -i "$H/mix.wav" -af "volume=3.4dB,aresample=192000,alimiter=limit=0.70:attack=3:release=60:level=false,aresample=48000" -c:a pcm_f32le "$H/mix_master.wav"
