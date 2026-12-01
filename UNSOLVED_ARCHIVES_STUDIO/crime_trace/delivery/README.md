# CRIME TRACE 3D V3 — style benchmark

> **Decision (1 Dec 2026): final style C · CRIME GRAPHIC NOVEL.** See `DECISIONE.md` (what changes, open points). Transition demos in C: `clips/*_C.mp4`.
> **Walk reworked (gait v2):** `gait/` — before/after videos, gait metrics, `REPORT_CAMMINATA.md`. The C demos and `gait/SCENA_BENCHMARK_C_camminata_v2.mp4` use the new walk; `clips/CLIP_A…E` and the comparison stay as benchmark history (walk v1).

This covers only the 3D parts: characters, sets, reconstructions and signature transitions.

- The directing pipeline already approved (shots, editing, dossier, maps, narration, sound) is unchanged.
- Mary Celeste was not modified.
- Everything you see is rendered from the real models: there are no AI images.

## What to look at first (5 minutes)

1. `clips/COMPARAZIONE_5_STILI.mp4` — the same 15-second scene in the five styles, side by side.
2. `concept/CONFRONTO_5_STILI.jpg` and `sheets/SCHEDA_A…E.jpg` — character sheets taken from the real model (front, 3/4, profile, back, wireframe).
3. `clips/DEMO_EVIDENCE_TRANSITION_C.mp4` and `clips/DEMO_ARCHIVE_RECONSTRUCTION_C.mp4` (also `_E`, the benchmark version) — the two new transitions. TRACE FREEZE is at the end of every clip.
4. `RACCOMANDAZIONE.md` — which style I recommend and why, plus the three answers I need from you.

## Contents

| Folder / file | Contents |
|---|---|
| `clips/CLIP_A…E.mp4` | Benchmark scene, 15 s, 720×1280, identical in every style. A man walks along the corridor, opens the door, crosses the office, picks up the folder, then TRACE FREEZE. |
| `clips/COMPARAZIONE_5_STILI.mp4` | The five clips side by side, in sync |
| `clips/DEMO_*_C.mp4`, `_E.mp4` | EVIDENCE TRANSITION (8 s), ARCHIVE RECONSTRUCTION (9 s), animation library reel (14 clips, 41 s), in style C (final) and E (benchmark) |
| `concept/` | Comparison board and one concept board per style (real frames) |
| `sheets/` | 5 character sheets: man and woman, shared skeleton, tris / bones / materials stated |
| `animation/` | Animation library sheet (14 clips) and the profile view used for QA |
| `models/` | One GLB per style with the cast (skinned mesh + 33-bone skeleton + 2048² atlas); GLB of the benchmark scene |
| `gait/` | Walk before/after: whole body with joint curves, feet close-up, film strip + chronophotograph, metrics v1/v2, report, C benchmark scene with the new walk |
| `qa/` | Raw measurements (JSON/TSV): animation QA, library QA, renderer benchmark, Blender, flicker, imported models |
| `REPORT_QUALITA.md` | Measured quality vs visual review, defects found and fixed, remaining limits |
| `REPORT_TEMPI.md` | Real benchmarks: three.js on CPU, full clips at 720p and 1080p, Blender 5.3 (Cycles / Eevee / Workbench), Mary Celeste pipeline |
| `PROIEZIONE_COSTI.md` | 5 / 10 / 15 min documentaries, computed from the measurements, with the assumptions stated |

## Hardware actually tested

- Tested: cloud container, 4 vCPU, no GPU — three.js on SwiftShader (CPU) and Blender 5.3 (Cycles CPU, Eevee/Workbench on software OpenGL).
- **Not tested**: AMD integrated GPU, dedicated GPU, VRAM. They are not available here.
- The command to measure them on your PC is in `REPORT_TEMPI.md` §5.

## Reproduce

All commands are in `.claude/skills/unsolved-archives/modules/crime-trace-3d/MODULE.md`.

Code is in `UNSOLVED_ARCHIVES_STUDIO/crime_trace/` (engine/, lab/, tools/). The heavy renders go to `crime_trace/out/`, which is not versioned.
