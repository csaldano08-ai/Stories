#!/bin/sh
# anti-aliasing test (brief §16): the same second at 1080x1920 with ssaa 1 / 1.5 / 2, timed
set -e
HERE=/home/user/Stories/Paco-Milo-Studio; OUT=$HERE/renders/ep04_aa; LIB=$HOME/lemo-opuscar
export PATH=$HERE/tools/bin:$PATH LEMO_ANGLE=swiftshader
cd $LIB
for s in 1 1.5 2; do st=$(date +%s); node core/render/video.mjs $HERE --fps 30 --workers 2 --size 1080x1920 --q "app=episodes/ep04&from=3.3&dur=4.3&ssaa=$s&nohud=1" --out $OUT/aa_$s.mp4 > $OUT/aa_$s.log 2>&1; echo "ssaa=$s $(( $(date +%s) - st ))s for 30 frames" >> $OUT/times.txt; done
echo done
