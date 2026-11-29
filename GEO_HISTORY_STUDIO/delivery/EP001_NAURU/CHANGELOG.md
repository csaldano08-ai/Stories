# EP001 — CHANGELOG

## v1.0 (first delivery)
- Research: `SOURCES_FACTS_VERIFIED.md` — every number with verdict and safe wording (per-capita, near-bankrupt, secondary mining continues, ICJ settlement without prejudice).
- Geodata: Natural Earth 50m borders, Blue Marble globe, geoBoundaries/OSM Nauru coastline (220 points; Natural Earth 10m reduced it to an octagon and was rejected).
- Engine: one metric world centred on Nauru — globe, Pacific and island are one continuous camera; island rebuilt from the real coast (relief reconstructed, ×3 vertical exaggeration, declared on screen).
- Characters: two original cut-paper characters (ASSISTANT, OFFICIAL) with hierarchical rigs, 2-bone IK, hand contacts, lip sync from the takes; office scenes labelled as satirical dramatisation.
- Voices: Chatterbox Nano (watermark kept), NARRATOR / ASSISTANT / OFFICIAL cast from synthetic Kokoro prompts.
- Sound: original sampler score, seven stems, −14 LUFS / ≤ −1 dBTP master, real silences after both punchlines, no noise bed, no laugh track.

## Fixes during production
- GLSL reserved word `half` → `halfW`; DataTexture flip removed; globe speckle (derivatives in a branch) removed.
- IK elbows pointing up → automatic elbow-down; held sample hidden by the palm → fingers-only second pass.
- Folder out of reach / stale matrices → set moved, matrices updated before contacts; walk strides → hip drop; rig QA ends at 0 clamps.
- Section shot: closer camera, sea faded so the limestone reads; duplicate charts removed; office framing, flag and chair moved.
- Mined share of the plateau raised from 51 % to 74 % of the island (source: ≈ 80 %).
- Voice peaks 1.8 → look-ahead limiter; render chunk path bug fixed.
