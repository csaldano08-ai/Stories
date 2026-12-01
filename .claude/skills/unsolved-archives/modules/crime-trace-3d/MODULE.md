# Unsolved Archives · module CRIME TRACE 3D (V3 lab)

Separate module of the `unsolved-archives` skill: 3D characters, sets and the channel's proprietary transitions.
It does not replace the directing pipeline (shots, editing, dossier, maps, narration, sound stay as in the main
SKILL.md); it provides better reconstructions to put inside it. Code: `UNSOLVED_ARCHIVES_STUDIO/crime_trace/`.
The Mary Celeste engine (`UNSOLVED_ARCHIVES_STUDIO/engine/`) is only READ (dossier kit), never modified.

## Final art direction
**C · CRIME GRAPHIC NOVEL** (user's choice after the benchmark, 1 Dec 2026; `crime_trace/delivery/DECISIONE.md`).
Views default to C; `?style=A..E` still selects any pipeline. Measured: 1.00 s/frame at 1920×1080 on 4 vCPU (no GPU).
Open before the first episode: faces of real people (ink-minimal vs smooth), the detective's oxblood tie reads red
next to the evidence red, halftone density over long runtimes.

## Files
| File | What |
|---|---|
| `engine/rig.js` | shared skeleton (Mixamo-style bone names, 33 bones), A-pose rest, two-bone IK with pole + joint limits, `aim()` |
| `engine/body.js` | character builder: one skinned mesh from parametric surfaces (head with nose/brow/sockets, torso-jacket, sleeves, 4-finger hands + thumb, trousers, shoes, geometric hair); clothing REPLACES body regions (no hidden skin, no clipping); 2048² cast atlas (4 outfits) → 1 material per cast; `lod` 0.55–1.25 (≈2.5k–8.7k tris) |
| `engine/atlas.js` | atlas painting per style (A painted detail + face, B ivory faceless, C inks, E matte + minimal face) |
| `engine/anim.js` | Performer: stateless pose(t); trajectories with eased speed; footstep PLANNER (foot-locked plants); pelvis fitting; leg/arm IK; layered actions (reach, grip, hold, door, look, lean, crouch); per-frame QA numbers |
| `engine/clips.js` | 14 library clips as parameter sets (walk, run, sit, stand up, stairs, door, pick up, drive, read, converse, point, look around, row, balance on boat) |
| `engine/env.js` | environment kit generated from ONE plan (walls with openings, hinged door with lever, lamps, desk, chair, cabinets, shelf, window+blinds, folder) — the same data draws the archive plan |
| `engine/envmats.js` | kit materials per style; screen-space ink lines on box/plane faces (fwidth of UVs: constant pixel width, no extra pass) |
| `engine/styles.js` | the five style pipelines (character material, outline, lights, A low-res) |
| `engine/puppet.js` | style D: 2.5D cut-out driven by the same skeleton (joints projected along camera rays onto a puppet plane) |
| `engine/post.js` | composer + FINAL grade: TRACE FREEZE (desaturation outside an evidence MASK, evidence red + halo), vignette, grain, A dither |
| `lab/src/bench.js` | the 15 s benchmark scene + `QA_SCAN()` + `EXPORT_GLB(t)` |
| `lab/src/evidence.js`, `lab/src/archive.js` | EVIDENCE TRANSITION and ARCHIVE RECONSTRUCTION demos (`?style=`, default C; labels on dark plates so they read on light styles) |
| `lab/src/sheet.js`, `detail.js`, `anims.js` | character sheets, close-ups, animation library sheet/reel + `QA_CLIPS()` |
| `tools/qa_bench.mjs`, `tools/qa_clips.mjs` | animation QA of the benchmark scene / of the 14 library clips (IK error, clamps, foot drift, grips, clearances) |
| `tools/bench_frames.mjs` | renderer benchmark: per-frame time to a 1-px readback, set-up, RAM, heap; records the REAL WebGL renderer string |
| `tools/render_clips.sh`, `tools/render_demos.sh` | the five 15 s clips / the transition demos + library reel, wall time appended to `out/render_times.tsv` |
| `tools/export_glb.mjs`, `tools/export_cast.mjs`, `tools/check_glb.py` | posed scene GLB, per-style cast GLB (mesh + skeleton + atlas), re-import check in Blender |
| `tools/blender_bench.py` | Blender 5.3 (bpy) Cycles CPU / Eevee / Workbench, ONE ENGINE PER PROCESS (Eevee can SIGABRT without GPU) |
| `tools/make_reports.py` | REPORT_TEMPI.md + PROIEZIONE_COSTI.md generated from the measurement files only |
| `lab/src/gait.js`, `tools/gait_metrics.mjs`, `tools/render_gait.sh`, `tools/gait_report.py` | GAIT LAB: the same 8.4 m walk with the current engine or the frozen `engine/anim_v1.js`; film strip + chronophotograph, video with joint curves, per-frame gait metrics, before/after report |
| `tools/check_comments.py` | finds code swallowed by a `//` comment in the middle of a one-line statement list — run before every commit |

## Commands (cloud container; same on a local machine with Node + Chromium)
```sh
. LEMO_CINEMATIC_LAB/tools/env.sh; cd $LIB
node core/render/still.mjs <ct>/lab 0 --q 'view=sheet&style=E' --size 1600x1100 --out <dir>      # character sheet
node core/render/still.mjs <ct>/lab 10 --q 'view=bench&style=E' --size 720x1280 --out <dir>       # a frame
SIZE=720x1280 WORKERS=2 sh <ct>/tools/render_clips.sh E                                           # a 15 s clip
node <ct>/tools/qa_bench.mjs <ct>/lab out.json E                                                  # animation QA
node <ct>/tools/bench_frames.mjs <ct>/lab bench.json 720x1280 A,B,C,D,E                           # renderer benchmark
```
More commands:
```sh
node <ct>/tools/qa_clips.mjs <ct>/lab <ct>/delivery/qa/animation_library_qa.json                  # library QA
node core/render/still.mjs <ct>/lab 0 --q 'view=anims&mode=sheet&side=1' --size 1800x1590 --out <dir> # profile QA view
SIZE=720x1280 WORKERS=2 sh <ct>/tools/render_demos.sh                                               # transitions + reel
node <ct>/tools/export_cast.mjs <ct>/lab <ct>/delivery/models                                       # cast GLBs
python3 <ct>/tools/make_reports.py                                                                  # timing + cost reports
```
Local GPU: the same commands run Chromium with the machine's GPU when `LEMO_ANGLE` is set (see the Lemo core
README: `LEMO_ANGLE=metal` on macOS; on Linux/Windows with AMD integrated graphics use the default ANGLE backend in
a non-headless or GPU-enabled Chromium). Not measured here: the container has no GPU.

## Rules learned in the lab
- Surfaces must be oriented automatically (centroid test) — param surfaces built bottom-up come out inverted.
- Real head: half-width ≈ .045 H, depth ≈ .11 H; a 23 cm wide head reads as a helmet.
- Toon gradient maps must leave the back half (N·L < 0) unlit, or everything looks flat and pale.
- Rim term: view vector is `normalize(vViewPosition)` (not its negation), or the rim washes the whole surface.
- Trousers/sleeves hidden under the jacket must stay INSIDE it (radius budget), or they poke out at the hips.
- Hands reach targets only if the body plan allows it: stop distance and lean are part of the script; the QA
  (`QA_SCAN`) reports IK error and clamps per frame — fix the script, never hide the hand.
- A QA that only checks IK error misses props: the floor pick-up needed a 0.78 m reach from a 0.64 m arm (35 cm
  error) and the steering wheel sat 9 cm out of reach — move the prop or the body plan; and look at the profile view
  (`side=1`) for knees/shins against furniture, which the IK numbers do not see.
- Never put a `//` comment in the middle of a one-line statement list: it silently disabled `props.add(cab)`.
- Hero objects rendered in a separate scene (EVIDENCE TRANSITION) need the light level of the shot they leave: with
  toon bands, too little light pushes the whole object into the shadow tint (paper turned blue-grey).
- 9:16 dossier layouts: half-width visible at 1.6 m with fov 40 is only ±0.33 m — place cards above/below the hero.
- ARCHIVE RECONSTRUCTION: draw plan labels turned 180° and keep camera.up = +z from the top view, so the crane
  never swings the sheet round; final view steep enough to see the corridor floor over the walls; hide pendant
  lamps when there is no ceiling.

## Benchmark results (this container: 4 vCPU, no GPU — see crime_trace/delivery/)
- three.js heavy frame at 1080×1920: A 49 ms · D 0.64 s · C 1.0 s · E 1.1 s · B 2.4 s (GTAO). Full-clip wall
  throughput at 720×1280 and 1920×1080 in `delivery/REPORT_TEMPI.md`.
- Blender 5.3 on the same frame (720×1280): Cycles CPU 32 spp ≈ 30 s, Eevee on Mesa llvmpipe ≈ 28 s, Workbench 3 s
  vs three.js E 0.53 s. Eevee aborts the process without libEGL; with Mesa it runs on software GL.
- Approved Mary Celeste pipeline: 1.84 s/frame (2 workers, 1080×1920) — it, not the characters, dominates the cost of
  a long-form episode; 5 machine-hours do not cover 8–15 min at 1080p30 here (`delivery/PROIEZIONE_COSTI.md`).

## Gait v2 (walk rig rework, measured in the gait lab — `crime_trace/delivery/gait/REPORT_CAMMINATA.md`)
- Foot roll: heel-off hinged on the metatarsal joint (toes stay flat, foot-to-ground ≈ 47° at toe-off — that is the
  FOOT angle, not the ~20° ankle plantar-flexion), swing with the heel ≈ 20 cm up early then the foot ≈ 2 cm over the
  floor, heel strike toes-up ≈ 18°, roll onto the sole in 0.11 s about the heel. QA checks the point actually in
  contact (heel while rolling down, metatarsals otherwise).
- Pelvis height = what both legs reach (with pelvic list and rotation), lower parabolic envelope on a FIXED 1/120 s grid
  (memoised, stateless), Gaussian σ 35 ms soft-min'd with the envelope, linear interpolation (Catmull-Rom overshot).
  Near full extension 1 mm of pelvis ≈ 1–2° of knee: tune heights in millimetres.
- Footsteps land 0.26·speed ahead of the pelvis path (0.32 put the foot 44 cm ahead → 10 cm dips, crouched walk).
- Arms, pelvis rotation, thorax counter-rotation and pelvic list come from a continuous gait phase (heel strikes at
  0 and π) with amplitude ∝ step length — driving them from the swinging foot made 60 m/s² wrist spikes.
- Stairs need their own footsteps (one tread per step, foot fully on the tread); jog ≈ 165 steps/min with 0.1 s flight.
