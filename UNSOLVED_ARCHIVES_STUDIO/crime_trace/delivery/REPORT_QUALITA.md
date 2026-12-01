# REPORT QUALITÀ — CRIME TRACE 3D V3

Two kinds of results are kept separate:

- **MISURATO**: a script computes it on every frame; the numbers come from `delivery/qa/*.json`.
- **VISIVO**: my judgement from frames and stills. It is not a measurement, and it says what was looked at.

## 1. Animation of the benchmark scene (identical for all 5 styles) — MISURATO

Source: `qa/animation_qa.json` (`window.QA_SCAN()`, 451 frames at 30 fps; the motion is the same for all five styles).

| Check | Result | Threshold |
|---|---|---|
| IK error (hands/feet vs target) | max **5.1 mm** | < 1 cm |
| Frames with joints at their limit (knee/elbow 0–150°) | 4 out of 451, at the moment of the reach to the desk | — |
| Foot drift while planted (foot sliding) | **0 mm** | 0 |
| Toe/heel under the floor | **0 mm** | 0 |
| Grip: hand on the door handle | **0 mm** from the handle | < 5 mm |
| Grip: both hands on the folder | **0 mm** / **0 mm** | < 5 mm |
| Body clearance from the door leaf while passing | min **9.3 cm** | > 0 |
| Camera margin from walls | min **18 cm** | > 0 |
| Camera distance from furniture and door (boxes + leaf, check added in this pass) | min **36 cm** (shelf, 5.47 s) | > 0, nothing in front of the lens |
| Camera distance from body | min **1.38 m** | > 0 |
| Bone-length variation (no stretched limbs) | **0** | 0 |
| Steps planned (corridor → desk) | 19 | — |

Two defects found in this last pass by the temporal check (`qa_temporal.py`, unexplained pops), both fixed. The clips in `clips/` contain the fixes:

- **Camera inside the door leaf**: at the end of the TRACE FREEZE orbit (14.8–15 s) the lens passed 16 cm from the open door leaf, which entered the frame as a dark bar in all 5 styles. The QA only measured walls. Fix: the orbit ends at 214° instead of 228°, and the QA now measures the camera against furniture and the door (min 36 cm). Re-rendered frames 372–449 of the 5 clips; the cut is invisible because the earlier frames are identical.
- **Style D, wrong view for one frame at the cuts**: D's cards were oriented using the PREVIOUS frame's camera. At the cuts (5.45 s, 12.4 s), and at the first frame of any segment rendered separately, the figure showed the wrong view (e.g. profile instead of 3/4). Fix: the cards update after the current frame's camera. Clip D re-rendered in full.

## 2. Animation library (14 clips, one engine) — MISURATO

Source: `qa/animation_library_qa.json` (`window.QA_CLIPS()`).

After the fixes, all 14 clips give: IK error **0**, frames at the limit **0**, planted-foot drift **0**.

The first run had found three real defects, now fixed:

| Clip | Defect found | Cause | Fix |
|---|---|---|---|
| pick up an object | the hand stopped **35 cm** short of the object (50 frames) | object on the floor: it needed a 0.78 m reach with a 0.64 m arm | the object sits on a 62 cm cabinet; deeper crouch and lean |
| drive | hands **9 cm** short of the steering wheel (every frame) | wheel too far from the shoulders | wheel moved 14 cm closer |
| open door | **2.2 cm** at the end of the grip | the hand followed the lever while the door was already swinging | the hand lets go before the door opens |

During the visual check of the clip I also found and fixed a bug of my own: an inline comment had disabled the line that added the cabinet, so the object was "floating". The profile view (`animation/LIBRERIA_ANIMAZIONI_PROFILO_QA.jpg`) shows that the knee stays outside the cabinet.

**Not measured automatically** (visual check only, on the profile and 3/4 sheets):

- interpenetration between the body and props (chair, cabinet, steering wheel, oars);
- interpenetration between the body and the clothing.

## 3. Models — MISURATO

Source: `qa/models_blender_import.json`, the GLBs re-imported into Blender 5.3.

| Style | Tris per character | Bones | Materials | Atlas | Import in Blender |
|---|---|---|---|---|---|
| A | ≈ 2,460 | 33 (shared skeleton) | 1 | 2048² | ok, 2 armatures, skinned meshes |
| B | ≈ 8,650 | 33 | 1 | 2048² | ok |
| C | ≈ 5,750 (+ outline hull at render) | 33 | 1 + outline | 2048² | ok |
| D | 15 cards (30 tris) | 33 (shared, not exported: the 3D body is hidden) | 18 small drawings | — | ok, only the cards |
| E | ≈ 5,750 (+ outline hull at render) | 33 | 1 + outline | 2048² | ok |

Every style except D falls within the brief's 3–8k tris per character; B goes slightly over, at 8.6k. D has no 3D body.

## 4. Picture over time — MISURATO

See `REPORT_TEMPI.md` §6 (`qa_temporal.py` on every clip): pops not explained by the motion, and brightness reversals (flicker).

## 5. Visual review by style — VISIVO

What was looked at:

- frames from the 15 s clips at 1.0, 3.0, 5.2, 6.0, 7.5, 9.0, 10.5, 12.0 and 14.5 s;
- the character sheets;
- close-ups of head, hands and shoes;
- the transition demos frame by frame at key moments.

| | A RETRO CRIME 3D | B SILENT FIGURES | C CRIME GRAPHIC NOVEL | D ANIMATED CRIME ARCHIVES | E CRIME TRACE 3D |
|---|---|---|---|---|---|
| Anatomy readability | good at full screen; coarse at a distance (low geometry, ⅓ resolution) | very good, soft volumes | very good, sharp silhouette | **weak**: limbs as plain cards, reads as a "wooden mannequin" | very good |
| Face | painted features, low-res by choice | **none** (ivory, featureless) | minimal ink features | drawn, 3 views | minimal, matte |
| Contacts and grips | correct (same engine) | correct | correct | correct at the joints; card shoes look detached in 3/4 view | correct |
| Documentary tone | retro / video game, risk of "gamey" | elegant, sober, a touch "museum" | strong, graphic novel | illustrated, playful | sober, archival, readable |
| Defects seen | dithering visible on gradients; warm palette off-brief by design | AO halos on the walls; slightly washed-out picture | no specific defect in the frames reviewed; outlines + halftone make the picture busier than E | the woman is the man recoloured (same silhouette); D card textures are low-res (64–256 px), so they would need redrawing for 1080p; in the sheet the 3/4 shoes look detached | no specific defect in the frames reviewed |
| Originality vs references | medium (PS2 look is a known genre) | high | medium-high | medium | high (petrol palette, red reserved for evidence) |

Notes on D:

- It is the only style that risks what the brief asks to avoid ("personaggi assemblati male con sfere e cilindri" — badly assembled sphere-and-cylinder characters).
- The joints are correct, but the look is that of an articulated mannequin.

## 6. Signature transitions — VISIVO + structure

| Transition | Where to see it | How it works | Checked |
|---|---|---|---|
| TRACE FREEZE | all 5 clips, 12.4–15 s | Freeze on the pose. Desaturation outside an evidence mask, rendered from the same scene. The folder turns red with a halo, red footprints appear on the steps actually walked, and the camera keeps moving. | The footprints match the 19 steps planned by the engine (same data). The red is only on the evidence. |
| EVIDENCE TRANSITION | `clips/DEMO_EVIDENCE_TRANSITION.mp4` (8 s) | The folder is isolated (the world loses colour and light, red halo). The same 3D mesh flies onto the dossier desk, interpolated in camera space, with no jump. | Fixed before render: dossier cards outside the 9:16 frame, label text cut off, dossier lamp too strong (cards burnt out), hero object under-lit (paper turned bluish). |
| ARCHIVE RECONSTRUCTION | `clips/DEMO_ARCHIVE_RECONSTRUCTION.mp4` (9 s) | The plan is drawn from the SAME data that builds the set. Walls rise from their lines, furniture from its footprints, the camera cranes down, and the man walks along the dashed route. | Positions match by construction. Fixed before render: plan labels flipped upside down during the camera move, man hidden by the wall in the final shot, ceiling lamps hanging in mid-air. |

## 7. Known residual limits (not hidden)

- **Body and prop interpenetration**: checked by eye only (no automatic collision test between mesh and prop).
- **Temporal aliasing**: B–E render through a 4× MSAA target. A has **no** antialiasing, on purpose (low-res "PS2" look): on fine lines it shows shimmer, which is part of the style but costs readability. Grain is intentional and changes every frame (see flicker in REPORT_TEMPI §6).
- **Blender**:
  - the transferred GLB does not carry the style shaders, so the Blender frames do not show the CRIME TRACE look;
  - with Eevee on software OpenGL, the skinned character comes out black (not investigated: Eevee without a GPU is not a viable route anyway).
- **Not covered by this lab**: cloth, hair and facial expressions (excluded by the brief), and children or elderly figures.
- Every reconstruction is labelled **RICOSTRUZIONE ILLUSTRATIVA** (illustrative reconstruction), in the dossier and on the plan.
