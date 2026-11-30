---
name: pixel-engineering-hd
description: Produce a vertical (1080×1920, 60 fps, 35–45 s) "PIXEL ENGINEERING HD" explainer of how a machine works — a real 3D model with separate parts and correct kinematics, rendered at a controlled low resolution (true pixel art, not a filter), real cutaway sections with solid hatched caps, particle flows that stay inside their ducts, Swiss-style Italian labels, no narrator, instrumental music and effects synced to the mechanism, and a measured QA. Use when the user wants a new episode of the PIXEL_ENGINEERING_STUDIO format (another machine: engine, pump, turbine, gearbox, lock, clock…) or wants to reuse its pixel pipeline, cutaway caps, linkage solver, particle containment or sync audio.
---

# pixel-engineering-hd

A production kit distilled from **PIXEL_ENGINEERING_STUDIO / EP001 "Come funziona una locomotiva a vapore?"**.
It runs on the Lemo-Opuscar library (`$LIB`: render tools, sampler, mux) and never redistributes its files.

## What is in here

| Path | What it is |
|---|---|
| `engine/pixel.js` | The pipeline: scene → internal target (art × ss, depth + stencil) → downsample to art resolution (`pick: true` keeps ONE real sample per art pixel, the one nearest the cell mean: hard edges, no blended colours, stable in time) → 1-px depth-edge ink outline (`inkK: 1` = full ink; optional OKLab palette snap) → nearest ×k upscale. Labels are drawn afterwards at full resolution. |
| `engine/cutaway.js` | Real sections: clipping plane + stencil caps (back +1 / front −1, depth test off) with world-space 45° hatching. **Each cap is centred on its own part** (a travelling model leaves an origin-centred cap behind). |
| `engine/kinematics.js` | Planar linkage solver: crank pin, exact slider-crank, circle–circle joints, Walschaerts valve gear (combination-lever fixed point), `verify()` link lengths, double-acting admission state. |
| `engine/particles.js` | Stateless hash-based particles (any frame renders identically in any worker), per-material clip plane, `pathFlow(... { linear: true })` for ducts. |
| `engine/puffs.js` | 3-tone cel puffs (clouds, smoke) and the stateless smoke trail: one puff per exhaust beat, left behind as the train moves. |
| `engine/flames.js` | Posterised noise flames on sheets inside the firebox (5 tones, flowing up). |
| `engine/materials.js` | Functional palette (structure dark, moving parts warm/bright, energy colour-coded) + 3-step cel ramp. |
| `engine/locomotive.js`, `engine/world.js` | EP001's model (FS 740 proportions) and sunset valley — examples of closed-solid modelling. |
| `tools/render_chunks.sh`, `render_long.mjs` | Resumable chunked render at any fps (`FPS=60`). |
| `tools/qa_kinematics.mjs` | Every frame: link-length errors, mesh-end-to-pin gaps, clearances (piston/covers, crosshead/slide bars, valve/chest), steam side vs piston direction, rolling without slip, beats per turn vs the audio events. |
| `tools/qa_meshes.mjs` | Every cuttable mesh: open edges, inconsistent winding, signed volume (caps leak otherwise). |
| `tools/qa_particles.mjs` | Renders the page at sampled times, reads every particle back and tests it against the volume it belongs to. |
| `tools/qa_audio.py` | Loudness / true peak, clipping, DC, hum spikes, hiss in the quietest second, per-stem levels, SFX onset vs event time. |
| `tools/final_encode.sh` | The single picture encode (x264 crf 10, `-tune animation`) from near-lossless chunks (`RENDER_CRF=4`), audio from mux.sh. |
| `tools/export_model.mjs` | GLB of the built model with named parts + per-frame mechanism CSV. |
| `examples/ep001_steam/` | The whole first episode: page, film timeline, labels, audio script, events. Copy it to start a new one. |

## Start a new episode

```bash
. LEMO_CINEMATIC_LAB/tools/env.sh                       # LIB, Python env, ffmpeg (or run the lemo-opuscar setup)
mkdir -p PIXEL_ENGINEERING_STUDIO && cd PIXEL_ENGINEERING_STUDIO
cp -r ../.claude/skills/pixel-engineering-hd/{engine,tools} . && mkdir -p episodes research
cp -r ../.claude/skills/pixel-engineering-hd/examples/ep001_steam episodes/ep00N_<machine>   # then rewrite it
ln -sfn "$LIB/node_modules" node_modules                # three.js for the node QA tools
```

The page contract is the library's (`window.render(t)`, `DUR`, `EV`, `READY`); preview a frame with
`cd $LIB && node core/render/still.mjs <abs episode dir> 12 26 --size 540x960 --q "aw=270"`.
`qa_kinematics.mjs`, `qa_particles.mjs` and `export_model.mjs` import EP001's model and film paths
(`../engine/locomotive.js`, `../episodes/ep001_steam/...`): point them at the new episode's model and timeline, and
rewrite the volume table in `qa_particles.mjs` for the new machine's ducts.

## Workflow (what EP001 taught)

1. **Research first** (`ENGINEERING_SOURCES.md`): pick one real reference machine, tabulate dimensions with VERIFIED /
   ESTIMATED status and sources, list the allowed simplifications and the things that would be *wrong*.
2. **Model closed solids.** Every part a section can cut must be watertight and consistently wound — run
   `qa_meshes.mjs` before looking at a single frame. Lathe a closed profile for shells; for an extruded section with holes,
   make the holes the opposite orientation of the outline (three.js only fixes holes when it reverses the outline);
   a U-section is ONE closed outline, never a hole touching the border.
3. **One driving variable.** A story clock τ(t) (slow motion lives here) → position → angle → every link, particle and
   sound event. Export the event list from the page and build the audio from it.
4. **Choose the art resolution on a test frame** with the smallest important part in view; use an **even** scale
   (×2/×4): ×3 blocks bleed across H.264 blocks. EP001: 270×480 (×4).
5. **Sections:** place the plane where it cuts the interesting interior (EP001: z = −4 cm through a tube column *and* the
   centre flues, not between them). Caps follow their parts.
6. **Particles in ducts:** straight segments between waypoints (splines overshoot); bends only where the duct is wide;
   paths through modelled pipes are sampled from the pipe's own curve. Prove containment with `qa_particles.mjs`.
7. **Labels:** few, Swiss (flush left, white card, colour chip, 2-px leader to a re-projected 3D anchor), ≤ 3 at once.
8. **Audio:** music tempo locked to the mechanism (EP001: one wheel turn per beat), foley at event times, ambience only
   outside, DC-block the stems, master −14 LUFS / ≤ −1 dBTP; no whoosh on camera moves.
9. **Render** with `render_chunks.sh` (60 fps, chunks of 240), mux with `$LIB/core/render/mux.sh … 60 0`.
10. **QA with numbers** (all four tools + contact sheet + a look at every scene), then write QA_REPORT with what failed
    and how it was fixed. Never claim a check that was not run.

## Pitfalls found in EP001 (each one was visible on screen or measured)

* Cap quad centred on the world origin → no section caps once the train had travelled 30 m.
* Water body holes wound like the outline → hole walls inverted → water-coloured stencil leak through the closed smokebox.
* Valve spool 0.27 m off-centre in its chest (spindle offset guessed) → compute offsets from the solved travel.
* Catmull-Rom gas paths overshoot 7 cm inside 9 cm tubes → gas in the water.
* Pulse-wave synth voices are not zero-mean → −0.029 DC on the music stem.
* Ordered dither on a cel ramp → line artefacts; leave dither at 0.
* SwiftShader draws size-0 points as 1 px → park hidden particles far away.
* (v2) Averaging samples per art pixel + two lossy encodes = soft, smeared edges that read as "aliasing" → pick-downsample
  and encode the picture once.
* (v2) With a full-ink outline, every 1-px particle in front of its surroundings becomes a black dot → particles must not
  write depth (draw them last, still depth-tested).
* (v2) A `//` comment pasted mid-line can swallow a closing brace in these one-line-heavy files → `/* */` only, and run
  `node --check` before rendering.
* (v2) Matching a reference look: measure its pixel pitch first (dither period / stair steps) before changing resolution —
  the reference's look came from edges, palette, sky dither, puff smoke and shape flames, not from bigger pixels.
