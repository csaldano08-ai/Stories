---
name: geo-history-cartoon
description: Produce a vertical (1080×1920) animated geography / history / economics explainer for social video — a narrator who talks WITH cartoon characters, a continuous 3D globe→island camera built on real geodata, cut-paper characters with real rigs, data overlays, Chatterbox voices, and an autonomous QA. Use when the user wants a new episode of the GEO_HISTORY_STUDIO format (another country, period, topic or cast), or wants to reuse its map system, character rig, transitions, overlay or audio pipeline.
---

# geo-history-cartoon

A portable production kit distilled from **GEO_HISTORY_STUDIO / EP001 "The Island That Sold Itself" (Nauru)**.
It runs on top of the Lemo-Opuscar library (render tools, sampler, sfx, mux) and never redistributes its files:
the library is referenced at `$LIB` (default `~/lemo-opuscar`).

## What is in here

| Path | What it is |
|---|---|
| `engine/geo.js` | One metric world (km) centred on the story's place: `makeFrame(lon0, lat0)`, Earth sphere at (0,−R,0), `geoCamera(F, cam, {lon,lat,d,tilt,heading,alt})`. Globe, region and a 5 km island are the same place at different heights — no map hand-off, no float jitter near the subject. |
| `engine/globe.js` | Blue Marble globe sampled from the surface normal (seam moved to Greenwich), terminator, Fresnel atmosphere, Natural Earth borders as cased screen-width lines that fade with altitude, stars. |
| `engine/island.js` | An island rebuilt from its **real coastline** (signed-distance field): reef flat, coastal belt, escarpment, plateau, lagoon; land-cover textures; a `mined` history uniform (0…1) with a crisp anti-aliased front, pinnacle fields, trees, palms, houses (instanced); a depth-coloured sea with foam on the reef. Everything reconstructed is declared on screen. |
| `engine/world.js` | Renderer (log depth, shadows, NeutralToneMapping), sky dome, sun, per-shot shadow frustum, altitude fades. |
| `engine/props.js` | Low-poly articulated props: excavator (turret/boom/stick/bucket), dump truck (tipping bed, rolling wheels), bulk carrier (cargo level), cantilever loader, generic car, cash, coin, bird (flapping), cloth flag. |
| `engine/paperRig.js` | Cut-paper characters drawn in Canvas2D with a hierarchy (hips→torso→neck→head; shoulder→arm→forearm→hand; hip→thigh→shin→shoe), analytic 2-bone IK (never stretches; clamps logged), elbow-down auto solution, one hand (palm + thumb + 3 fingers) in 6 poses, held props drawn between palm and finger wrap, expression system (eyes, lids, blink, brows, mouth open/smile/round), card edge + soft shadow, and a split **near-arm layer** that can be laid over desks. |
| `engine/paperSet.js` | The lightbox: canvases as lit cards in 3D, `toCanvas(world, cam)` (which canvas pixel lies under a 3D point — the contact solver), paper grain, the Nauru flag from its official description. |
| `engine/overlay.js` | Vertical-safe 2D layer: subtitles (keyword highlight, speaker tags), pinned labels, count-up numbers with source lines, year tags, badges (RECONSTRUCTION / DRAMATISATION / SCHEMATIC), scale bar, title, a line chart that can **morph out of any screen polyline** (route → chart). All text registered in `TEXTS`. |
| `engine/anim.js` | Hermite key tracks (log distance, monotone guard, `stop` keys), pose keys with eases/overshoot, lip sync from a loudness envelope, blink schedule, on-twos. |
| `engine/noise.js` | Deterministic noise/RNG (every render worker draws the same world). |
| `engine/fonts/`, `engine/data/` | OFL fonts (Barlow Condensed, Inter, Lilita One) and prepared geodata (see Licences). |
| `tools/prep_geo.py` | Rebuilds `engine/data/` for any place: Natural Earth rings, the place's coastline in local km, textures. |
| `tools/audio/` | `cbx_tts.py` (Chatterbox casting with ASR/similarity/pitch/noise checks), `voice_clean.py`, `pick_takes.py` (clean + lip envelope + durations). |
| `tools/render_chunks.sh` + `render_long.mjs` | Resumable chunked rendering (survives container limits). |
| `examples/ep001-nauru/` | The whole first episode: story, shots, field stage, office, animation, score, mix. Copy it to start a new one. |
| `docs/QA_STANDARD.md` | What to check, how, and what tools cannot check. |
| `docs/TRANSITIONS.md` | The transition library and when each is motivated. |

## Making a new episode

1. **Facts first.** Write `research/FACTS_VERIFIED.md`: every number/claim with verdict, source URL, date, safe wording.
   Per-capita ≠ total; dramatisations are labelled; reconstructions are labelled; never present satellite-era
   imagery as historical.
2. **Geodata.** Get a detailed coastline of the place (geoBoundaries / OSM — ODbL attribution), Natural Earth
   admin-0 for borders, Blue Marble for the globe. `python3 tools/prep_geo.py` (edit the input names). A world
   map at 50 m scale can turn a small island into an octagon: always check the place's own polygon.
3. **Script against real takes.** Cast voices (`cbx_tts.py`, 2–3 candidates per role, ≥2 takes), pick by the
   report (an ASR "fail" can be spelling only — read the transcript), `pick_takes.py`, then set every line's
   start in `story.js` from `voices/dur.json`.
4. **Copy `examples/ep001-nauru/`**, symlink `engine` into it, rewrite `story.js` (lines, blocks, transitions,
   key moments), `worldShots.js` (camera keys in island km or lon/lat; history state), the sets (`field.js`,
   `office.js`) and `characters.js` (new cast — sheet with `?mode=sheet&who=…`).
5. **Stills before frames.** `node $LIB/core/render/still.mjs <ep> t1 t2 … --size 1080x1920` for every shot
   and every transition midpoint; tile them (`tools/tile.py`) and look.
6. **Events → sound.** `node $LIB/core/render/events.mjs <ep> --size 1080x1920`; `audio/score.py`;
   `audio/mix.py` (seven stems); `sh $LIB/core/render/mux.sh out/video.mp4 audio/mix.wav <final>.mp4 30 0`.
7. **Render** with `tools/render_chunks.sh` (EP, FRAMES, SS, WORKERS, DEADLINE); resume by re-running.
8. **QA** per `docs/QA_STANDARD.md`; fix and re-render only the chunks affected (delete them, re-run).

## Rules that came from mistakes (keep them)

- In GLSL never name a variable `half` (reserved); never take derivatives inside a branch; on SwiftShader
  `textureGrad` + anisotropy produced pixel noise on the globe — plain `texture()` with the seam moved away is clean.
- DataTextures are not flipped (v = row / rows); CanvasTextures are. Mixing them inverted the mining map once.
- Card positions: call `scene.updateMatrixWorld(true)` before projecting from a set you have not rendered yet.
- IK default must choose the elbow-down solution; a fixed bend sign puts elbows up on the other side.
- A prop held in a hand: palm → prop → fingers (second pass without the palm), grip point ~30 px past the wrist.
- Contacts are solved with `card.toCanvas(contactPoint, camera)`; the near arm on a separate no-depth card goes
  over desks; the object exists once (in the hand until laid down, then the 3D object at that exact point).
- Clipping planes on shared materials leak into other sets: reset them whenever another set renders.
- Workers render frames in any order: no state may carry between frames (no caches filled "the first time").
- Voices: normalise by RMS and then a look-ahead limiter — RMS alone left a 1.8 peak that pushed the whole mix down 9 dB.
- Container limits kill long jobs: chunked renders with a deadline, re-run to resume.

## Licences and attribution (keep the on-screen source line)

Natural Earth (public domain) · NASA Blue Marble via three-globe example imagery (public domain) · geoBoundaries
gbOpen ADM0 from OpenStreetMap — **© OpenStreetMap contributors, ODbL 1.0** (credit on screen; share-alike applies to
the database, not to the film) · fonts OFL (licence files in `engine/fonts/`) · instruments from the Lemo-Opuscar
sampler (VSCO 2 CE / VCSL CC0, Salamander CC BY 3.0 — credit if used) · voices: Chatterbox Nano (its Perth watermark
is kept) prompted with synthetic Kokoro v1.0 voices (Apache-2.0). three.js MIT (from `$LIB/node_modules`).
