#!/bin/sh
# copy the reusable parts of the studio into the portable skill (.claude/skills/geo-history-cartoon)
G=$(cd "$(dirname "$0")/.." && pwd); K=$G/../.claude/skills/geo-history-cartoon
mkdir -p "$K/engine" "$K/tools/audio" "$K/examples/ep001-nauru" "$K/assets/voice_refs"
cp -r "$G"/engine/*.js "$G/engine/fonts" "$G/engine/data" "$K/engine/"
cp "$G"/tools/prep_geo.py "$G"/tools/render_chunks.sh "$G"/tools/render_long.mjs "$G"/tools/tile.py "$G"/tools/qa_rig.mjs "$K/tools/"
cp "$G"/tools/audio/*.py "$K/tools/audio/"
cp -r "$G"/episodes/ep001-nauru/src "$G"/episodes/ep001-nauru/audio/score.py "$G"/episodes/ep001-nauru/audio/mix.py "$G"/episodes/ep001-nauru/index.html "$G"/episodes/ep001-nauru/SCRIPT.md "$K/examples/ep001-nauru/"
cp "$G"/episodes/ep001-nauru/audio/voice/voices_cast.json "$K/examples/ep001-nauru/"
cp "$G"/assets/voice_refs/PROVENANCE.md "$K/assets/voice_refs/"
echo "synced to $K"; du -sh "$K"
