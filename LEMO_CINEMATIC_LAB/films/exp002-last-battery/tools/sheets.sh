#!/bin/sh
# Render every model-sheet view with the real scene code (2x supersampled), then tile them into sheets (compose_sheets.py)
HERE=$(cd "$(dirname "$0")/.." && pwd); LIB=${LIB:-/root/lemo-opuscar}; OUT=$HERE/bible/views; mkdir -p "$OUT"
cd "$LIB"
v() { [ -s "$OUT/$1_0.jpg" ] && return; node core/render/still.mjs "$HERE" 0 --q "mode=sheet&ss=2&$2" --out "$OUT" --prefix "$1_" 2>&1 | grep -v "note\]\|GL Driver" | tail -1; }
for y in 0 35 90 180; do v robot_y$y "char=robot&yaw=$y"; done
v robot_rig "char=robot&yaw=35&rig=1"
for e in neutral curious worried hesitant fading off waking happy; do v robot_e_$e "char=robot&cam=face&yaw=12&expr=$e"; done
v robot_p_bay "char=robot&cam=bay&yaw=25&pose=bay"
v robot_p_grip "char=robot&cam=hands&yaw=20&pose=grip"
v robot_p_kneel "char=robot&yaw=60&pose=kneel"
v robot_p_reach "char=robot&yaw=20&pose=reach&expr=curious"
for y in 0 35 90 180; do v dog_y$y "char=dog&yaw=$y"; done
v dog_rig "char=dog&yaw=55&rig=1"
for e in off waking alert happy bite; do v dog_e_$e "char=dog&cam=dogface&yaw=25&expr=$e"; done
v dog_p_lie "char=dog&yaw=40&pose=lie&expr=off"
v dog_p_hatch "char=dog&cam=dogback&yaw=30&pose=hatch&expr=alert"
v dog_p_wag "char=dog&yaw=150&pose=wag&expr=happy"
v pair "char=pair&yaw=10"
echo VIEWS_DONE
