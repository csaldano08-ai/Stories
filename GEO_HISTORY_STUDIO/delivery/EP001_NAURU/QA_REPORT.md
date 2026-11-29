# EP001 — THE ISLAND THAT SOLD ITSELF · QA report

Everything below was measured on the delivered file or the source, unless it says "visual review" (my own frame-by-frame look at contact sheets and strips — not an automated check).

## Technical (measured, `qa/`)
| Check | Target | Result |
|---|---|---|
| Format | 1080×1920, 30 fps, H.264 + AAC 48 kHz stereo | 1080×1920, 30/1, H.264 High yuv420p, AAC LC 48 kHz 2 ch (`ffprobe.json`) |
| Duration | 75–85 s | 84.00 s, 2520 frames |
| Loudness | −14 LUFS integrated | **−14.1 LUFS** (EBU R128, `loudness.txt`) |
| True peak | ≤ −1 dBTP | **−1.4 dBTP** |
| File size | < 100 MB (repository limit) | 89.4 MB (two-pass 8.8 Mbit/s from an 18.5 Mbit/s master, kept locally, not committed) |
| Black frames | none unintended | one 0.13 s span at 35.33 s: the camera climbing from the sea surface through the atmosphere to the globe (deliberate, see strip `route_to_chart`) |
| Frozen frames | none > 1.5 s unintended | none detected (`freezedetect.txt` empty) |
| Rig | 0 IK clamps | **0 clamp frames over all 2520 frames** (`rig_tests/rig_qa.json`, every pose evaluated without rendering) |
| Speech vs script | all 13 lines intelligible | faster-whisper on the final mix (`whisper_final_mix.txt`) returns every line in order; differences are spelling only ("Naru", "fertilizers", "kilometers", "Of course, right after…") |

## Content and honesty
- Facts: each on-screen number has a source line; wordings follow `SOURCES_FACTS_VERIFIED.md`. "Per person" is said and shown (never "richest country"); "nearly disappeared", "richest deposits were depleted" — the film never says mining stopped (secondary mining continues).
- ≈ A$1 billion trust is "at its peak (c. 1991)"; ≈ 2 million t/yr is "1970s"; ≈ 80 % is "of the land (the interior plateau)".
- The revenue chart is labelled "illustrative trend — shape only": no reliable annual series was found.
- Badges on screen: RECONSTRUCTION (pre-mining island, mining time-lapse), SCHEMATIC (export routes, cross-section), MACHINES ENLARGED, SATIRICAL DRAMATISATION · IMAGINARY CHARACTERS · NOT A REAL EVENT OR QUOTE (office), PRESENT DAY.
- Geography: the coastline is geoBoundaries / OpenStreetMap (220 points, 21.78 km² polygon; `maps/nauru_coast_districts.svg`); borders Natural Earth; globe Blue Marble. Relief is reconstructed (×3 vertical exaggeration) and is not a survey.
- Characters are original and written as ordinary civil servants; no costume, accessory or caricature attached to a real person or to an ethnic group. Visual review only — this is a judgement, not a measurement.
- No CTA, no laugh track, no permanent noise bed, nothing published.

## Transitions (14, each motivated by an object or a camera move)
wealth sinking into the mine · pull-back off the planet to the title · globe dive to the island rising from the sea · time rewind · ground cut open (section) · section layer → paper stage (match) · iris through the rock sample into the mine · climb from the ship to the globe · export routes morph into the chart · chart → office board · desk model → real island (match) · cut to the ledger · push through the office window onto the island · pull back to Earth for the end title.

## Known limits (not fixed)
- Mined share on the model is **74 %** of the island area (documented ≈ 80 %, mostly the plateau). The mining mask is a reconstruction driven by distance from the coast, not a mapped survey.
- The `≈ 0 → 2 million t/yr` and `≈ 0 → 16/21 km²` numbers count up, so single frames show intermediate values (visible in contact sheets).
- The office "window → island" push passes very close to the flag for ~3 frames (visual review: readable, not a glitch).
- Voice quality: Chatterbox Nano takes prompted with synthetic Kokoro reference voices; its native watermark is kept. I cannot judge timbre/naturalness objectively — ASR and level measurements only.
- Lip sync is amplitude-driven (mouth openness from the loudness envelope), not phoneme-accurate.
- Character drawing is code-generated cut paper (no image generator available) — declared adaptation of the brief.
- Not verified: how the platform UI overlaps the frame on a real phone (safe areas follow the 1080×1920 margins in `engine/overlay.js`, content inside x 70–930, y 170–1600 (`SAFE` in `engine/overlay.js`), subtitles end above y 1600).

## Files
`EP001_THE_ISLAND_THAT_SOLD_ITSELF.mp4` · `subtitles_en.srt` · `SCRIPT.md` · `SOURCES_FACTS_VERIFIED.md` · `REFERENCE_ANALYSIS.md` · `CHANGELOG.md` · `audio_stems/` (narrator, dialogue, music_mixed, foley, ambience, sfx_transitions, sfx_graphics, full_mix_premaster — 24-bit FLAC) · `character_sheets/` · `storyboard/` (one strip per scene, 6 frames each) · `rig_tests/` · `maps/` · `qa/` (contact sheets every 0.5 s, 13 strips, measurements) · `source/GEO_HISTORY_STUDIO_source.tar.gz` (engine, tools, episode, research, raw data). Skill: `/.claude/skills/geo-history-cartoon/`.
