#!/bin/sh
# deliver.sh — assemble delivery/EP001_MARY_CELESTE from the episode (run after render, mux, encode and QA).
# usage: sh tools/deliver.sh   (from UNSOLVED_ARCHIVES_STUDIO)
set -e
S=$(cd "$(dirname "$0")/.." && pwd); E="$S/episodes/ep001_mary_celeste"; D="$S/delivery/EP001_MARY_CELESTE"
mkdir -p "$D/sources" "$D/models" "$D/maps" "$D/animations" "$D/audio_stems" "$D/assets" "$D/qa" "$D/skill" "$D/source"
cp "$E/out_final/EP001_MARY_CELESTE.mp4" "$D/"
cp "$E/SCRIPT.md" "$E/STORYBOARD.md" "$E/CHANGELOG.md" "$D/"; cp "$E/README_DELIVERY.md" "$D/README.md"
cp "$S/research/FACT_REGISTER.md" "$D/sources/"
cp "$E/models/"*.glb "$E/qa/models.json" "$D/models/"
cp "$E/MAPS.md" "$S/engine/data/atlantic.json" "$E/src/places.js" "$D/maps/"
cp "$E/audio/events.json" "$D/animations/events.json"; cp "$E/qa/timing.json" "$D/animations/timeline.json"
for s in voice music ambience foley sfx; do ffmpeg -v error -y -i "$E/audio/stems/$s.wav" -c:a flac -sample_fmt s32 -bits_per_raw_sample 24 "$D/audio_stems/$s.flac"; done
ffmpeg -v error -y -i "$E/audio/mix_master.wav" -c:a flac "$D/audio_stems/mix_master.flac"; cp "$E/audio/CREDITS.txt" "$D/audio_stems/"
cp "$S/engine/palette.js" "$D/assets/"; ls "$S/engine/fonts" > "$D/assets/FONTS.txt"; cp "$S/engine/fonts/"*LICENSE* "$D/assets/" 2>/dev/null || true
cp "$E/qa/"*.json "$E/qa/QA_REPORT.md" "$D/qa/"; cp "$E/qa/"*contact*.jpg "$D/" 2>/dev/null || true; cp "$E/qa/"stills_*.jpg "$D/qa/" 2>/dev/null || true
cp "$S/../.claude/skills/unsolved-archives/SKILL.md" "$D/skill/"; cp "$S/research/SKILLS_AUDIT.md" "$D/skill/"
( cd "$S" && tar -czf "$D/source/unsolved_archives_source.tar.gz" --exclude='node_modules' --exclude='out_*' --exclude='*.wav' --exclude='tools/.venv-geo' --exclude='delivery' --exclude='voice/cast*' --exclude='*.log' . )
du -sh "$D"; ls -R "$D" | head -80
