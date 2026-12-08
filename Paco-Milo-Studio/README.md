# Paco-Milo-Studio

Independent production folder for **Paco & Milo — Italiano Cantando**, in the custom style **Mediterranean Low Poly** (draft in `style/`), built with the Lemo-Opuscar toolchain.

## Status

| Step | State |
|---|---|
| Lemo-Opuscar installed (plugin `lemo-opuscar@lemolab`, library `~/lemo-opuscar` @ 439b98a, core tier) | ✅ |
| Guides read: AGENTS.md, TECHNIQUE.md, DIRECTOR.md, MY-STYLES.md | ✅ |
| lowpoly-island style + demo source studied (technique base) | ✅ |
| Character engine, rigs, face rig, visemes, expressions | ✅ |
| **Concept round 1** (`renders/concepts/`) | ✅ **waiting for approval** |
| Master audio analysed (`audio/AUDIO_NOTES.md`) | ✅ with open questions |
| Piazza set, vocabulary props, acting + lip-sync engine, karaoke, SRT/ASS | ✅ |
| **Episode 01 preview** (0–44.6 s, 1080×1920, 30 fps): `sh episodes/ep01/build.sh preview` | ✅ v2 in `renders/preview/` (three shots fixed with `tools/patch_render.sh`) — **waiting for approval** |
| Second half (44.6–66.75 s) staged in `timeline.js` / `main.js` | ✅ stills checked, not rendered; `build.sh full` renders only these 665 frames and appends them to the approved preview |
| Style saved to `~/lemo-my-styles/mediterranean-low-poly/` | ⏳ after approval (MY-STYLES.md §6) |
| Full episode 01 | ⏳ after approval of the preview |
| **Episode 02 — Aprende Italiano** (61.06 s): audio pipeline, lyric timeline (copione verified), market + gelateria set, 6 hand-held food props, rap staging on the measured beat grid, strict per-singer lip-sync (numeric QC per line) | ✅ final 1080×1920 delivered → `renders/ep02_full/paco_milo_ep02.mp4` (git-ignored) + `subtitles/ep02_es-it.{srt,ass}` + `episodes/ep02/QC_REPORT.md` |
| **Episode 03 — La Ropa** (60.0 s): forced-aligned timeline, shopping street, clothes props with IK grabs + carry system, mirror with live reflection, new kinetic typography (`engine/kinetic.js`), mouse head −10 % | ✅ final 1080×1920 → `renders/ep03_full/paco_milo_ep03.mp4` (git-ignored) + `subtitles/ep03_es-it.{srt,ass}` + `episodes/ep03/QC_REPORT.md` |
| **Episode 04 — Freestyle italiano** (60.7 s + short cut 47.6 s): two-voice audio verification, studio set, instrument props with fingertip IK, FLUID acting layer (overlap, anticipation, drag, foot locking), MICROFONO→¿TELÉFONO? typography, 2× supersampling | ✅ delivered → `renders/ep04_full/` (+ `renders/ep04_compare/confronto_animazioni_ep04.mp4`) |

## Concept round 1

`renders/concepts/`: `01_milo_variants`, `02_paco_variants`, `03_head_portraits`, `04_expressions_{milo,paco}`, `05/06_model_sheet_*_A`, `07_milo_paco_pair`. Rebuild all: `sh tools/render_concepts.sh` (≈ 6.5 min on CPU).

## Folders

| Folder | Holds |
|---|---|
| `assets/characters/models/` | `heads.js` (cat, mouse), `body.js` (assembler, clothing), `milo.js`, `paco.js` (variants A/B/C) |
| `assets/characters/rigs/` | `rig.js` (skeleton, hands, pose blend), `face.js` (eyes, lids, brows, jaw, mouth, ears), `poses.js` |
| `assets/characters/expressions/` | `expressions.js` (10 presets) |
| `assets/characters/lipsync/` | `visemes.js` (Spanish/Italian mouth shapes, letter → viseme) |
| `assets/environments/` | `piazza.js` (buildings, bell tower, fountain, café, olive trees, bunting, cobbles, sky) |
| `assets/props/` | `vocab.js` (vocabulary objects: mouse figurine, cheese wedge, handshake) |
| `assets/lighting/` | `studio.js` (studio, golden, noon rigs) |
| `assets/cameras/` | `presets.js` (lenses, shot sizes, `aim()`) |
| `audio/` | ep01: `master/`, `analysis/`; ep02: `ep02/master/`, `ep02/analysis/` (masters untouched, not committed); `AUDIO_NOTES.md` |
| `subtitles/` | SRT / ASS (episode) |
| `episodes/ep02/` | `timeline.js`, `main.js`, `lyrics_timeline.json`, `build.sh` (draft/full) — Aprende Italiano |
| `episodes/ep03/` | `timeline.js`, `main.js`, `lyrics_timeline.json`, `build.sh`, `QC_REPORT.md` — La Ropa |
| `episodes/ep04/` | `timeline.js`, `main.js`, `lyrics_timeline.json`, `build.sh`, `QC_REPORT.md`, `CHANGELOG_ANIMAZIONE.md` — Freestyle italiano |
| `avatars/` | `main.js` (square portrait scene, `?app=avatars&v=a|b`) + `out/` — social profile pictures 1080×1080 |
| `episodes/ep01/` | `TREATMENT.md`, `timeline.js` (acting, props, shots), `act.js` (pose/walk/groove/gaze/blink/lip-sync), `main.js` (scene, cameras, karaoke), `lyrics.json`, `build.sh` |
| `renders/` | `concepts/`, `final/` |
| `engine/` | `facet.js` (faceted geometry kit), `palette.js` |
| `concepts/`, `sheet/` | pages rendered by the engine (`index.html?app=…`) |
| `style/` | draft `STYLE.md`, `CHANGES.md`, `style.json` |
| `tools/` | `render_concepts.sh`, `analyze_audio.py`, WebGL check; local venvs and ffmpeg (git-ignored) |

## Rendering environment (verified 2026-11-29)

| Dependency | Found | Status |
|---|---|---|
| Node.js | 22.23.5 | ✅ |
| Python | 3.13.18 (system); 3.12 venvs via uv | ✅ |
| FFmpeg | system 6.1.1 — **library needs ≥ 7** (6.x under-reports length through `loudnorm`) | ⚠ worked around: ffmpeg 9.0.2 static in `tools/bin/` (imageio-ffmpeg) |
| three.js | r170 (library `node_modules`) | ✅ |
| WebGL | WebGL2 via ANGLE → **SwiftShader (software, no GPU)** | ✅ works, slow |
| Headless browser | Chromium headless shell (Playwright) | ✅ |
| Lemo-Opuscar packages | core ✅ · voice ✗ · music ✗ (not needed: the soundtrack is supplied) | ✅ |
| Audio analysis | faster-whisper 1.2.1 + large-v3, librosa 1.0.1, audio-separator (MDX), torch 2.5.1 CPU, SpeechBrain ECAPA | ✅ |
| Network | HuggingFace, PyPI, PyTorch CPU index, GitHub: reachable. `dl.fbaipublicfiles.com` (demucs weights): **blocked** → MDX model used instead | ⚠ |

**Render cost (measured):** 1920×1080 still with GTAO + DOF ≈ 3.5–6 s at 1× SSAA; 960×1080 at 2× SSAA ≈ 7.5 s. A 66.75 s episode at 30 fps is 2 003 vertical frames: ≈ 3 h at 1× SSAA, ≈ 10–12 h at 2×, on this CPU-only container. A machine with a GPU renders the same in minutes.

## Technique base: what was taken from lowpoly-island

Flat shading with `MeshStandardMaterial({ flatShading })` and no textures; per-facet lightness jitter; GTAO to draw seams between faceted parts; the post chain (MSAA → AO → DOF → bloom → grade → Neutral tone mapping, 2× SSAA); deterministic hashed jitter. Not taken: the orthographic island, hex tiles, story, shots, score. The camera is perspective and the subject is characters.

Copyright: the reference image (a green papercraft cat) was used for the facet style only; Milo and Paco are new designs (species, palette, costumes, faces, proportions) and do not reproduce it.
