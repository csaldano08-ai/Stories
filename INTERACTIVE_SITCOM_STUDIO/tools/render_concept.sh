#!/bin/sh
# render every view of one concept from the real model and compose its sheets
# usage: sh tools/render_concept.sh <A..F> [ss]   (needs LIB and the LEMO env)
C=$1; SS=${2:-2}; P=$(cd "$(dirname "$0")/.." && pwd); R=$P/character_lab/renders/$C; mkdir -p "$R"
. /home/user/Stories/LEMO_CINEMATIC_LAB/tools/env.sh
cd "$LIB"
node core/render/still.mjs "$P/character_lab" 0 1 2 3 4 5 6 7 --size 540x960 --q "c=$C&set=sheet&ss=$SS" --out "$R" --prefix sheet_ 2>&1 | grep -iv "GL Driver\|note\]\|jpg " | grep -v "^/" | tail -3
node core/render/still.mjs "$P/character_lab" 0 1 2 3 4 5 6 7 8 9 --size 432x432 --q "c=$C&set=expr&ss=$SS" --out "$R" --prefix expr_ 2>&1 | grep -iv "GL Driver\|note\]" | grep -v "^/" | tail -3
for f in "$R"/sheet_*.0.jpg "$R"/expr_*.0.jpg; do [ -f "$f" ] && mv "$f" "${f%.0.jpg}.jpg"; done
ls "$R" | wc -l
