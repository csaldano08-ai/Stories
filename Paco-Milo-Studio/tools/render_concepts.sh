#!/bin/sh
# Rebuild every concept sheet with the real engine (three.js, headless Chromium). One command:  sh tools/render_concepts.sh
set -e
HERE=$(cd "$(dirname "$0")/.." && pwd)
LIB=${LIB:-/root/lemo-opuscar}
export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}          # no GPU in the cloud container; drop this on a machine with one
W=$HERE/renders/concepts/parts; OUT=$HERE/renders/concepts; mkdir -p "$W"
cd "$LIB"
still() { node core/render/still.mjs "$HERE" 0 --size "$1" --q "$2" --out "$W" --prefix "$3_" >/dev/null; }
SS=${SSAA:-2}
for c in milo paco; do
  still 1920x1080 "view=lineup&char=$c&ssaa=$SS" "lineup_$c"
  still 1920x1080 "view=turn&char=$c&v=A&ssaa=$SS" "turn_${c}_A"
  for v in A B C; do still 960x1080 "view=head&char=$c&v=$v&ssaa=$SS" "head_${c}_$v"; done
  for e in neutral happy laugh surprised curious skeptical worried singing; do still 720x810 "view=expr&char=$c&v=A&e=$e&ssaa=$SS" "expr_${c}_$e"; done
done
still 1920x1080 "view=pair&ssaa=$SS" "pair"
# sheets
cp "$W/lineup_milo_0.jpg" "$OUT/01_milo_variants.jpg"; cp "$W/lineup_paco_0.jpg" "$OUT/02_paco_variants.jpg"
P=renders/concepts/parts
sheet() { node core/render/still.mjs "$HERE" 0 --size ${SIZE:-1920x1080} --q "app=sheet&$1" --out "$W" --prefix "sheet_$2_" >/dev/null; mv "$W/sheet_$2_0.jpg" "$OUT/$2.jpg"; }
SIZE=1920x1620 sheet "cols=3&imgs=$P/head_milo_A_0.jpg,$P/head_milo_B_0.jpg,$P/head_milo_C_0.jpg,$P/head_paco_A_0.jpg,$P/head_paco_B_0.jpg,$P/head_paco_C_0.jpg&title=PACO %26 MILO — ITALIANO CANTANDO&sub=Head portraits · six variants · three-quarter view" 03_head_portraits
for c in milo paco; do
  N=$(echo $c | tr a-z A-Z)
  sheet "cols=4&imgs=$(for e in neutral happy laugh surprised curious skeptical worried singing; do printf "$P/expr_${c}_${e}_0.jpg,"; done)&title=PACO %26 MILO — ITALIANO CANTANDO&sub=$N A · facial expression test · brows · lids · gaze · jaw · mouth" "04_expressions_$c"
done
cp "$W/turn_milo_A_0.jpg" "$OUT/05_model_sheet_milo_A.jpg"; cp "$W/turn_paco_A_0.jpg" "$OUT/06_model_sheet_paco_A.jpg"
cp "$W/pair_0.jpg" "$OUT/07_milo_paco_pair.jpg"
ls -la "$OUT"/*.jpg
