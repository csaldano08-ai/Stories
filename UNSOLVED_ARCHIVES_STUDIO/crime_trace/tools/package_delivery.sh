#!/bin/sh
# package_delivery.sh — delivery copies of the renders in out/ (not versioned) → delivery/ (versioned, small):
# 2-pass H.264 at a fixed bitrate (the animated grain makes CRF encodes huge), a side-by-side comparison of the five
# styles with labels, Blender frames as JPG, the benchmark scene GLB. usage: sh tools/package_delivery.sh
set -e
CT=$(cd "$(dirname "$0")/.." && pwd); O=$CT/out; D=$CT/delivery; FF=/usr/bin/ffmpeg; FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
mkdir -p "$D/clips" "$D/qa/blender" "$D/models"; P=$(mktemp -d)
enc() { # in out bitrate
  $FF -v error -y -i "$1" -c:v libx264 -preset slow -b:v $3 -pass 1 -passlogfile "$P/p" -an -f mp4 /dev/null
  $FF -v error -y -i "$1" -c:v libx264 -preset slow -b:v $3 -pass 2 -passlogfile "$P/p" -pix_fmt yuv420p -movflags +faststart -an "$2"; }
for s in A B C D E; do enc "$O/clip_$s.mp4" "$D/clips/CLIP_$s.mp4" 4M; done
for st in C E; do   # C = final art direction; E = the version shown in the benchmark
  [ -f "$O/demo_evidence_$st.mp4" ] && enc "$O/demo_evidence_$st.mp4" "$D/clips/DEMO_EVIDENCE_TRANSITION_$st.mp4" 4M
  [ -f "$O/demo_archive_$st.mp4" ] && enc "$O/demo_archive_$st.mp4" "$D/clips/DEMO_ARCHIVE_RECONSTRUCTION_$st.mp4" 4M
  [ -f "$O/demo_anim_reel_$st.mp4" ] && enc "$O/demo_anim_reel_$st.mp4" "$D/clips/DEMO_LIBRERIA_ANIMAZIONI_$st.mp4" 3M
done
# side by side, in sync: 5 × 432×768 with the style letter and name under each
F=""; i=0; for s in A B C D E; do
  n=$(case $s in A) echo "A RETRO CRIME 3D";; B) echo "B SILENT FIGURES";; C) echo "C GRAPHIC NOVEL";; D) echo "D ANIMATED ARCHIVES";; E) echo "E CRIME TRACE 3D";; esac)
  F="$F[$i:v]scale=432:768,pad=432:820:0:0:color=0x15191b,drawtext=fontfile=$FONT:text='$n':x=(w-tw)/2:y=782:fontsize=24:fontcolor=0xf1ede4[v$i];"; i=$((i+1)); done
$FF -v error -y -i "$O/clip_A.mp4" -i "$O/clip_B.mp4" -i "$O/clip_C.mp4" -i "$O/clip_D.mp4" -i "$O/clip_E.mp4" \
  -filter_complex "${F}[v0][v1][v2][v3][v4]hstack=5[o]" -map "[o]" -c:v libx264 -preset slow -b:v 9M -pix_fmt yuv420p -movflags +faststart "$D/clips/COMPARAZIONE_5_STILI.mp4"
for e in cycles eevee workbench; do $FF -v error -y -i "$O/blender/blender_$e.png" -q:v 3 "$D/qa/blender/blender_$e.jpg"; done
cp "$O/blender/bench_t10_E.glb" "$D/models/SCENA_BENCHMARK_t10_E.glb"
rm -rf "$P"; ls -la "$D/clips"
