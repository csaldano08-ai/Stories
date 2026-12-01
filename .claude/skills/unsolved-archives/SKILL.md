---
name: unsolved-archives
description: Produce an episode of UNSOLVED ARCHIVES, an Italian "Cinematic Investigation 3D" documentary about a real unsolved historical case — a verified fact register (fact / testimony / hypothesis / illustrative reconstruction / legend), real 3D reconstructions (ships, buildings, objects) with true cutaway sections, a real-data cartography system (globe → region → place, documented vs indicative vs unknown routes, a map token that becomes the 3D model), an investigation-desk dossier with evidence cards, stylised faceless period figures with IK, Chatterbox Italian narration, an original sampled score and event-synced sound, and a measured QA. Use for a new episode (vertical 90–110 s short or a horizontal 8–15 min chapter film) of the UNSOLVED_ARCHIVES_STUDIO format, or to reuse its ship/ocean/map/dossier/figure systems.
---

# UNSOLVED ARCHIVES — Cinematic Investigation 3D

Studio: `UNSOLVED_ARCHIVES_STUDIO/` (engine shared by all episodes, one folder per episode). Reference episode:
`episodes/ep001_mary_celeste/` (Mary Celeste, 1872 — vertical, 30 fps, ~100 s).
Runtime: the Lemo-Opuscar page contract (`window.render(t)`, `DUR`, `EV`, `READY`), three.js r170 from the
library's `node_modules`, headless Chromium (SwiftShader in the cloud container, ~1 s per frame at 540×960).

```sh
. /home/user/Stories/LEMO_CINEMATIC_LAB/tools/env.sh      # LIB, LEMO_PY, TTS_PY
cd $LIB && node core/render/still.mjs <abs episode dir> 12 40.5 --size 540x960 --out <dir> --prefix s_
```

## Editorial rules (non-negotiable)

1. Research first, into `research/FACT_REGISTER.md`: one row per claim with source, date, certainty
   (DOC / TESTIMONY / HYPOTHESIS / ILLUSTRATIVE / LEGEND), discrepancies, and how it may be shown. Say plainly what
   could not be opened (in the cloud container, many sites are reachable only through search excerpts).
2. Every on-screen statement carries its category badge (`overlay.badge(text, 'doc'|'test'|'hyp'|'ill')`, card tags
   in `dossier.TAG`). Hypotheses are always «IPOTESI — NON CONFERMATA» and drawn as illustrations, never as events.
3. Do not invent events, dialogue, thoughts or gestures of real people. People appear faceless and only where a source
   places them. Reconstructed documents are labelled as reconstructions; no fake classifications or secret stamps.
4. No spectacular theory presented as the answer; no false reveal; no conspiracy ending.
5. Legibility over mood: palette (petrol, dark grey, black, archive beige, off-white, one desaturated red for
   evidence/links); no blanket VHS/grain/glitch/darkness. Never hide a bad animation in shadow.

## Engine (`engine/`)

| Module | What it gives you |
|---|---|
| `palette.js` | `PAL` colours, `mat(colorKey, opts)` |
| `loft.js` | `loftRings(rings)` closed solids from cross-sections; `orientConsistently(g)` (flood-fill winding), `signedVolume(g)` |
| `ship.js` | `buildShip({ barrels, waterLevel, pumpDismantled })` — separate named parts (hull shell with thickness, deck with hatch holes, cabin, house, pumps, masts, yards, sails, furls, rigging, barrels instanced only where they fit, hold water body inside the inner skin); `setSailPlan(P,'full'|'found')`; `updateSails` (CPU billow + normals); `makeBoat()` |
| `ocean.js` | Gerstner sea, identical in GLSL and JS (`heightAt`, `floatPose` for heave/pitch/roll); hull footprints discarded (no water inside hulls); contact foam scaled per hull size; distance LOD of short waves (no streak aliasing) |
| `finish.js` | multisampled HalfFloat targets, supersampling, DOF (`focus`, `aperture`; set `near/far` from the camera every shot), transitions `blend` with `mode` 0 dissolve / 1 iris / 2 fog wipe, vignette, light grain |
| `mapsys.js` + `geo.js` | Natural Earth vector map painted in layers (world/region/detail) on a km sphere; `addMarker`, `addRoute(id, pts, {style:'doc'|'ind'|'unknown'})`, `along(id,u)`; `geoCamera` |
| `dossier.js` | desk, cards (real thickness), photos showing live renders of the 3D world (duotone, 'develop'), folder with hinged cover (opens with **positive** `pivot.rotation.z`), pins, red threads, `cardText` |
| `figures.js` | faceless period figures by role (`ROLES`), two-bone IK `reach`, `poseStand` (soles on the ground ±2 mm), `poseRower` |
| `overlay.js` | all type at output resolution: subtitles (no box, outline, `*word*` highlight), badges, pin labels, stamps, in-scene title, end card, source line; safe areas `SAFE.v` / `SAFE.h` |
| `worlds.js` | persistent worlds: `buildSea` (ships, boats, section plane with stencil caps, vapour, fog), `buildPort`, `buildDeskScene` |

## Module: CRIME TRACE 3D (characters, sets, signature transitions)

Better 3D reconstructions to put INSIDE this pipeline (it does not replace shots, editing, dossier, maps, narration
or sound): shared 33-bone skeleton with IK, skinned characters with modular clothing and one atlas, a 14-clip
animation library with per-frame QA, an environment kit built from one floor plan, five style pipelines and the
transitions TRACE FREEZE, EVIDENCE TRANSITION, ARCHIVE RECONSTRUCTION. Read `modules/crime-trace-3d/MODULE.md`;
code in `UNSOLVED_ARCHIVES_STUDIO/crime_trace/`, benchmark and reports in `crime_trace/delivery/`. **Final art
direction (user's choice, 1 Dec 2026): style C · CRIME GRAPHIC NOVEL** (`crime_trace/delivery/DECISIONE.md`, with
the open points: faces of real people, tie colour vs red-for-evidence). Use C for episodes unless the user says otherwise.

## Episode pipeline (one shot, persistent checkpoints)

1. Fact register → 2. script with spoken text (numbers as words) and subtitle text in `voice/lines.json` →
3. storyboard (`STORYBOARD.md`) → 4. places (`src/places.js`) and map data (`tools/prep_map.py`, shapely venv) →
5. models (reuse `ship.js`, or a new builder with the same rules: named parts, closed solids, real sections) →
6. `src/film.js`: lines → timing from `voice/dur.json`; scene marks; `shot(a, b, world, fn)` with keyed cameras;
   transitions table `TR`; overlay; `EV` event list (scenes, map, hatch, section, cards, folder, pump, oars, lines…) →
7. voice: `cbx_tts.py voices.json lines.json cast` (Chatterbox Multilingual, Italian, 2–3 seeds per line, ASR
   word match + speaker similarity); pick by reading the transcripts; re-phrase lines the model mispronounces
   (e.g. «la Mary» → «la nave Mary Celeste», and «Meri» in the spoken text where the model still mangles it); `voice/prep.sh` cleans and writes `dur.json` →
8. stills review at key times (`still.mjs`) after every camera change →
9. model QA: `node tools/qa_models.mjs <ep> qa/models.json models/` (closure/winding/volume of cuttable parts,
   barrels vs hull and each other, water inside the skin, soles vs deck, IK errors) + GLB export →
10. events: `node $LIB/core/render/events.mjs <ep> --out <ep>/audio/events.json` →
11. sound: `audio/ua_audio.py` (voice, original sampled score by scene, location ambience, event foley/sfx one frame
    after the picture, music ducked ~8 dB under speech) → `audio/master.sh` (−14 LUFS, ≤ −1 dBTP) →
12. render: `tools/render_chunks.sh` (resumable chunks, DEADLINE for the 2 h background cap) → mux → `final_encode.sh` →
13. QA on the exported file (`tools/qa_audio.py`, black/freeze, temporal pops, Whisper back-transcription,
    contact sheet) → `qa/QA_REPORT.md`, stating what was NOT checked →
14. delivery folder `delivery/<EP>/`.

## Lessons from EP001 (pitfalls already hit)

- A camera's `near/far` persists between shots: reset them in `renderShot` and pass them to the DOF.
- A map token is a metre-scale model on a km-scale map: scale it from camera distance.
- Paint map layers with the same flat ocean colour and grid, or the layer seams show.
- Stack casks nested («bilge and cantline», tier step 2R·1.01·0.866, alternate tiers offset by R) — a 0.97 step interpenetrates.
- Earcut caps can come out with either winding: always run `orientConsistently` before the volume flip.
- Chatterbox produces garbage after long clauses: split long lines; numbers spoken as words; check every transcript.
- Short waves alias into streaks seen from high cameras: fade them with distance in the vertex shader.
- Stencil-counted section caps flickered on thin shells (hull, deck) from frame to frame: every ship cap is now an exact
  geometric cap computed from the hull profile (`sectionCaps` in ship.js, box/cylinder rectangles in worlds.js), with
  the cut plane fixed to the ship frame. Use the same approach for any new model with thin walls.
- Render targets that show sections need `stencilBuffer: true`; print cameras go in the model's frame, not world.
- Never let a camera key cross the sea surface or a wave crest outside the hull footprint (you see the sky below).
- Run `tools/qa_temporal.py` on the joined render before encoding: it found 16 real jumps and a 120-frame flicker in
  EP001 that the stills had not shown. Check every flag frame by frame; motion of a large object is not a defect.
- The light animated grain makes CRF encodes huge (1.2 GB at CRF 16): deliver with a 2-pass ~6.4 Mbit/s encode.
