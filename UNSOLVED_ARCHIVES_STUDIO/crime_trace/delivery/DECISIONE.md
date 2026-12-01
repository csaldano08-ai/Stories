# FINAL ART DIRECTION — decision

**Chosen style: C · CRIME GRAPHIC NOVEL** (user's choice, 1 December 2026, after the five-style benchmark).

This differs from my recommendation (E). The choice is the user's; the benchmark remains as documentation.

## What it means in practice

- **Look:**
  - cel shading with hard bands and a light halftone in the shadows;
  - 6.5 mm inverted-hull outline on the characters;
  - 1.6 px ink lines on the set;
  - characters at ≈ 5,750 tris, 1 material + outline, 2048² atlas.
- **Same engine as everything else:**
  - 33-bone skeleton, IK, the 14-clip library;
  - environment kit generated from the plan;
  - the TRACE FREEZE / EVIDENCE / ARCHIVE transitions.
  - Nothing to redo.
- **Default in code:** the `sheet`, `detail`, `anims`, `evidence` and `archive` views open in C (`?style=` still picks any other style).
- **Measured cost (4 vCPU, no GPU):**
  - **1.00 s/frame** at 1920×1080 (full clip);
  - 0.46 s/frame at 720×1280;
  - less than the approved Mary Celeste pipeline (1.84 s/frame).
- **Transition demos in C:** `clips/DEMO_EVIDENCE_TRANSITION_C.mp4`, `clips/DEMO_ARCHIVE_RECONSTRUCTION_C.mp4`, `clips/DEMO_LIBRERIA_ANIMAZIONI_C.mp4`. The `_E` versions are the ones shown in the benchmark.

## Open points (to decide before the first episode)

1. **Faces of real people**: C's minimal ink face, or a smooth face (B's approach) when the likeness is unknown? It is a different atlas, at no extra render cost.
2. **Red only for evidence**: the detective's tie (`#6b2b28`, oxblood) reads as red in C. It competes with the red of the evidence (`#c23b2e`) in TRACE FREEZE. Proposal: dark petrol or ochre tie. The same applies to E.
3. **Busy picture over long runtimes**: outlines + halftone + hard bands are tiring over 8–15 minutes. Possible lever: halftone only in close-ups. Not tested.
4. **5-hour budget**: still not achievable on this container (see `PROIEZIONE_COSTI.md`: with C, 5 h of machine time cover ≈ 4.5 min of film). Measuring on a local GPU (`REPORT_TEMPI.md` §5) is the next useful datapoint.
