#!/bin/sh
# before/after animation test (brief §17): same staging, old acting layer (fluid=0) vs the new fluid layer
set -e
HERE=/home/user/Stories/Paco-Milo-Studio; OUT=$HERE/renders/ep04_compare; LIB=$HOME/lemo-opuscar
export PATH=$HERE/tools/bin:$PATH LEMO_ANGLE=swiftshader
A=${A:-2.4}; B=${B:-9.6}
cd $LIB
for f in ${FL:-0 1}; do node core/render/video.mjs $HERE --fps 30 --workers ${WORKERS:-2} --size 540x960 --q "app=episodes/ep04&from=$A&dur=$B&fluid=$f&nohud=1" --out $OUT/fluid$f.mp4 > $OUT/fluid$f.log 2>&1; done
ffmpeg -y -loglevel error -i $OUT/fluid0.mp4 -i $OUT/fluid1.mp4 -ss $A -t $(python3 -c "print($B-$A)") -i $HERE/audio/ep04/master/piano_piano.mp3 \
  -filter_complex "[0:v]drawtext=text='PRIMA (ep03)':x=(w-tw)/2:y=24:fontsize=34:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=10[a];[1:v]drawtext=text='DOPO (fluid ep04)':x=(w-tw)/2:y=24:fontsize=34:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=10[b];[a][b]hstack=2[v]" \
  -map "[v]" -map 2:a -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -b:a 256k -shortest $OUT/confronto_animazioni_ep04.mp4
echo done
