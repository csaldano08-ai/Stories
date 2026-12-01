> **The user's decision (1 Dec 2026): C · CRIME GRAPHIC NOVEL** — see `DECISIONE.md`. This page remains the pre-decision recommendation.

# RECOMMENDATION — final art direction (the decision is yours)

**Recommended: E · CRIME TRACE 3D**, with one variant to decide: smooth faces (the B approach) for real people whose likeness is unknown.

It is the best balance, not the most detailed style.

## Why E

| Criterion | E compared with the others |
|---|---|
| Anatomy readability | Clear silhouette and matte volumes; minimal face. Better than A (coarse) and D (mannequin), on par with B/C. |
| Documentary tone | Petrol / grey palette, red only for evidence: it is the same visual rule as TRACE FREEZE, so the transition comes out "for free" and stays consistent. Less "video game" than A, less "comic" than C. |
| Ease of animation | Same skeleton and engine as all the others (zero IK errors in all 14 library clips). Unlike D, it has no per-view drawings to redo for every pose. |
| Cost | 0.53 s/frame at 720×1280 and 1.1 s/frame at 1080×1920 in the single-frame benchmark. That is half of B (GTAO), on par with C, about 2× D, about 20× A. It costs **less** than the approved Mary Celeste pipeline (1.84 s/frame). Throughput figures for the full 1920×1080 clip are in `PROIEZIONE_COSTI.md`. |
| Originality | High: no style in the references combines this palette with soft toon shading and thin ink lines. |
| Geometry | ≈ 5,750 tris per character, 1 material + outline, 2048² atlas: within the brief's 3–8k. |

## The other four, honestly

- **A — RETRO CRIME 3D**: by far the cheapest (49 ms/frame at 1080p). The look is "PS2 game", which risks feeling disrespectful for real cases. Useful only if cost is the absolute priority.
- **B — SILENT FIGURES**: the most elegant, and featureless faces are ethically strong (they suggest no likeness to real victims or suspects). It is also the most expensive: GTAO alone doubles the cost. Its idea of the smooth face can be carried into E at no extra cost (it is just a different atlas).
- **C — CRIME GRAPHIC NOVEL**: strong and recognisable, and costs about the same as E. Outlines + halftone + hard bands make the picture busier, which is tiring over 8–15 minutes.
- **D — ANIMATED CRIME ARCHIVES**: cheap, but the figures read as wooden mannequins. That is close to what the brief excludes ("assemblati male con sfere e cilindri" — badly assembled sphere-and-cylinder characters). The card drawings would also need to be redone at higher resolution for 1080p.

## What the recommendation does not solve

The **5 hours of production for 8–15 minutes** are **not achievable on this cloud container** with any of the five styles. The real bottleneck is the rest of the approved pipeline (ocean, maps), not the characters. See `PROIEZIONE_COSTI.md`: the numbers and the levers to measure (24 fps, cached static shots, a local GPU).

## What I need from you

1. **The style**: E, or another one.
2. **Faces** for real people: E's minimal faces, or B's ivory smooth faces.
3. Whether to run `tools/bench_frames.mjs` on your PC with its GPU, so the cost projection uses real numbers from your hardware (command in `REPORT_TEMPI.md` §5).
