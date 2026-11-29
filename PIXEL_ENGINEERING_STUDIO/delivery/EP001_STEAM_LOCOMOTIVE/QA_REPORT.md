# QA REPORT — EP001 "Come funziona una locomotiva a vapore?"

Every number below was produced by a tool in `tools/` run on the final code and/or the delivered file. Raw outputs are in
`qa/`. Where something could not be checked, it says so.

## Delivered file

`EP001_come_funziona_una_locomotiva_a_vapore.mp4` — H.264 1080×1920, **60 fps, 2520 frames, 42.000 s**, 6.3 Mbit/s,
AAC 48 kHz stereo, 34.6 MB. Audio and video both start at 0.000 s; the delivered audio is offset −3 ms from the
premaster (limiter look-ahead / AAC priming), less than a fifth of one frame. No narrator, no call to action, no logo.

Render: 11 chunks of 240 frames, 2352 s in total on a shared 4-core machine (0.93 s per frame of wall time, two
workers, other renders running alongside).

## Results

| Check | Tool | Result | Pass |
|---|---|---|---|
| Integrated loudness | `qa_audio.py` (ffmpeg ebur128) | **−14.0 LUFS** (LRA 4.2 LU) | ✅ target −14 |
| True peak | idem | **−2.0 dBTP** | ✅ ≤ −1 |
| Clipped samples (≥ 0.999) | idem | 0 | ✅ |
| DC offset | idem | 3·10⁻⁶ / −5·10⁻⁶ | ✅ |
| Mains hum (50/60/100/120/150/180 Hz vs ±8 Hz neighbours) | idem | largest +4.2 dB at 100 Hz (bass notes; a hum shows as a narrow spike of 20 dB or more) | ✅ no hum |
| Hiss | idem | the quietest second (27.5 s) is −22.3 dBFS of **designed** steam/cylinder sound (ambience stem silent there, music stem's quietest 100 ms −60 dBFS); no broadband noise floor in the stems | ✅ |
| Exhaust beats in sync | `qa_audio.py` sfx_sync on stems | 192/192 found, median +0.3 ms, p95 1.4 ms | ✅ |
| Rod knocks in sync | idem | 48/48, median +0.3 ms, p95 1.5 ms | ✅ |
| Rail joints | idem | 87/93 onsets found among the beats (dense mix), median +0.2 ms | ✅ |
| Beats per turn | `qa_kinematics.mjs` | 48.09 turns × 4 = **192** expected = **192** chuff events | ✅ |
| Link lengths, every frame, both sides | `qa_kinematics.mjs` | max error **2.0·10⁻¹⁰ m** (main rod, eccentric rod, link, radius rod, lever, union link, crank) | ✅ |
| Rod meshes land on their pins | idem | max gap **2.0·10⁻¹⁰ m**; coupling-rod pins 0 | ✅ |
| Clearances | idem | piston/covers ≥ **47 mm**, crosshead/slide bars ≥ **102 mm**, valve heads/chest ≥ **55 mm** | ✅ |
| Rolling without slip | idem | ΔX − R·Δθ ≤ 3.4·10⁻¹⁴ m; time monotonic | ✅ |
| Steam acts on the pushing side | idem | 5013/5038 frame pairs; the 25 others are exactly at dead centre (stroke fraction ≤ 0.001, the reversal frame) | ✅ |
| Cut parts are closed solids | `qa_meshes.mjs` | 61 parts: 0 open edges, 0 inconsistent windings, all volumes > 0 | ✅ |
| **Particles never cross walls** | `qa_particles.mjs`, page rendered every 0.05 s (841 samples) | **2 581 721** particle positions checked against their volume (gas in firebox/tubes/smokebox/chimney, steam in steam space/dome/dry pipe/header/steam pipes/chest, exhaust, fire, sparks, bubbles in water, cylinder) — **0 outside** | ✅ |
| Black frames | ffmpeg blackdetect | none | ✅ |
| Frozen picture ≥ 1 s | ffmpeg freezedetect | none | ✅ |
| Single-frame pops / flicker | luma change per frame (signalstats YDIF) | mean 4.75, p99 12.1; **0** frames above 4× their neighbours | ✅ |
| Scenes, labels, sections | contact sheet (1 frame/s) + full frames at 1.0, 2.4, 8.4, 26.0, 33.5, 40.5 s, viewed | all 7 scenes present, labels legible, caps hatched | ✅ |

## Problems found by QA and fixed before the final render

1. **Valve spool off-centre (0.27 m)** in its steam chest, poking out of the chest's rear end. The spool's offset on the
   spindle had been guessed; it is now computed from the solved valve travel (mid-travel = chest centre). Clearance now
   55 mm each end.
2. **Section caps missing for most of the film.** Each cap quad was centred on the world origin; the train travels
   207 m, so after ~30 m no cap covered it and the "water" seen in early stills was in fact a leak (next item). Caps are
   now centred on their own part every frame.
3. **Water-coloured leak through the closed smokebox** (stencil imbalance). The water body's tube holes had the same
   winding as its outline, so their walls faced inward. Holes reversed (and their mirrored z fixed); `qa_meshes.mjs` added
   to prove every cut part closed. The inner firebox (a U-section drawn as a hole touching the border: 8 open edges) was
   rebuilt as one closed outline.
4. **Gas in the water.** Catmull-Rom paths overshot by up to 7 cm along the 4.8 m tubes (9 cm bore). Duct flows now use
   straight segments; the bend into the smokebox starts at the tube mouth. Steam to the cylinders follows the modelled
   pipe's own curve (the pipe now runs into the valve chest); bubbles burst under any tube above them; sparks stop at the
   tube plate; valve-chest steam stays inside the chest bore. First measurement: 17 608 + 1 636 positions outside → 0.
5. **Lopsided tube bank** (z −0.325 … +0.455): made symmetric. The section plane moved to z = −4 cm so it cuts a tube
   column *and* the centre flues (at z = 0 it fell between columns and the small tubes disappeared behind the water cap).
6. **DC offset −0.029 on the music stem** (pulse waves are not zero-mean): 20 Hz high-pass on every stem.
7. **Loudness −14.9 LUFS** at first mux (peak-to-loudness 16.2 dB: the true-peak ceiling stopped the normaliser).
   `audio/master.sh` adds a 4×-oversampled look-ahead limiter on the transients before the −14 LUFS normalisation.

## Known limits (not errors, stated so nobody assumes otherwise)

* Admission/expansion/exhaust states follow the crank angle with a fixed 65 % cut-off; valve ports, lap and lead are not
  modelled, so the valve's position is not what switches the steam in the film.
* No superheater elements are drawn inside the flues (the Schmidt header is), the tube count is reduced (30 + 10 of
  135 + 21), and several dimensions are estimates — all listed in `ENGINEERING_SOURCES.md` §2 and §4.
* The quality of motion, framing and readability on a phone was judged by eye on the contact sheet and stills; no tool
  measures it.
* The reference video mentioned in the brief was not available in this environment, so it was not compared.
