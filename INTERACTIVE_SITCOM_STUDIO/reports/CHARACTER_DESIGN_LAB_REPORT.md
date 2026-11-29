# INTERACTIVE SITCOM STUDIO — Character Design Lab v1 · Matteo ("15 giorni per rimediare")

Phase delivered: **six animatable concepts of Matteo**. Each concept is a real model or drawing system with a rig, a
character sheet, a ten-expression sheet and a live animation view in the local gallery.

Per your voice note, I made him deliberately unattractive: the "nerd gamer who never leaves his room" stereotype. That
means many spots, thick lenses that enlarge the eyes, greasy messy hair, sweat, smell lines, a belly squeezed into a
hoodie that is too short, a gaming headset round his neck and orange cheese-snack dust on his fingertips. The gags
are written in from the start. The gaming references are generic (GG, 1v9, a star). There are no logos from League of
Legends or Valorant and no ethnic stereotypes.

**Not done yet, as you asked ("start from the concepts and then I'll tell you which ones I like"):**
- the six 12–15 s comparison clips (the desk, the phone, "Aspetta... tra quindici giorni?!");
- the bedroom set;
- the final Sofia.

I will make them for the concepts you choose. The Italian voice is already working (see "Voice").

## How to view it
- `sh gallery/serve.sh`, then open http://localhost:8080/gallery/. It runs on localhost only and nothing is published.
- Gallery tabs:
  - SCHEDA (sheet), ESPRESSIONI, PRIMO PIANO (close-up).
  - LIVE: the real model animated in real time. Drag to rotate. Choose an expression, or "auto" to cycle through them.
    It has wireframe, rig, rotation and acting toggles, and full-figure / face / hands framing.
  - INFO.
  - CONFRONTO: two concepts side by side, live, with their expression sheets.
- `delivery/character_sheets/`, `delivery/expression_sheets/`, `delivery/comparison/comparison_6_concepts.jpg`.

## Shared architecture (why changes from viewer votes won't break the animation)
- **One skeleton** for all six concepts (`shared/animation/rig.js`):
  - pelvis, two spine segments, neck and head;
  - analytic two-bone IK for arms and legs;
  - **constant segment lengths** (a limb cannot stretch) and joint limits (elbow, knee, spine, head);
  - every clamp is logged.
- **One set of face controls** (`face.js`), with the ten expressions written once:
  - brows (raise, tilt, squash);
  - upper and lower lids;
  - gaze and pupil;
  - mouth (open, smile, wide, round, asym, teeth, tongue) plus Italian visemes (A, E, I, O, U, MBP, FV, S);
  - cheeks (puff, blush);
  - effects (sweat, smell, hearts, shock, ?, vein).
- **Identity as data** (`matteo.js`): weight, hair, glasses, top, headset, pimples and posture. These are the modules
  a vote can change (`MODULES`). Weight changes girth only, never bone length.
- **Views and sheets** are rendered from the models (`character_lab/lab.js` → `tools/render_concept.sh` →
  `tools/compose.py`). The wireframe in the 3D sheets is the real triangle mesh.

## The six concepts

| | Technique (what was actually built) | Strengths | Weaknesses / limits |
|---|---|---|---|
| **A · Stylized Low Poly** (Low-poly Island) | three.js; faceted geometry with 6–10 segments and flat normals; matte material with ±4 % jitter; no outline and no black; orthographic camera; hemisphere light + sun. Hair is faceted wedges; lenses are octagonal; mouth uses morph targets and a jaw morph on the head. He stands on a low-poly island tile. | Strong indie-game identity; very light (≈50 ms per frame in software render); simple to produce in series. | The eyes are less readable at a distance. The faceted face limits subtle acting. The style calls for an orthographic camera (less cinematic). |
| **B · Memphis Cartoon 3D** (Memphis Diorama) | three.js with my own shader: three flat tones, a purple shade with halftone dots, and procedural patterns (zigzag, stripes, dots). Ink outline #25214A. Triangle nose, round red frames, wedge brows, morph-target mouth. Yellow plinth with confetti. | The strongest graphic personality; very recognisable on social; the expressions read well. | **Declared deviation:** the style forbids close-ups and acting (its people are tiny and faceless). The geometric face pulls him away from "ugly" toward "funny". The brows are cones, so they are less fine. |
| **C · Animated Sitcom** (Sci-Fi Sitcom Toon) | Canvas2D vector drawing on the projected 3D skeleton (turnaround and rig are real). 8 px constant ink line that "boils"; hard shadow shapes; huge magnified eyes; parametric mouth with teeth and tongue; curly hair made of blobs. | The most expressive for comedy and lip sync; very fast (≈3–5 ms per frame); the classic animated-series look. | The volumes are ellipses, so the body is a bit "balloon"-like. The phone is not drawn yet in 2D. A 2D look in a 3D world needs care with the set. |
| **D · Isometric Character Plus** (Isometric People Scene) | three.js unlit, three tones from the normal (top / lit side / shade); no outline; orthographic camera. Simple face: dark ovals, small round glasses, line mouth. Carpet floor. | Clean, elegant, cheap to produce; works from any angle. | **Declared deviation:** the style is faceless people seen from behind. It is the least expressive of the six, and the least "ugly" and least comic. |
| **E · Comic Puppet 2.5D** (Comic History Cartoon ✦) | Canvas2D cut-paper puppet: cream card edge and cast shadow on every part, halftone in the shade, brass pins at the joints, huge jaw and nose. Poses held on twos. Expressions move the parts of one head (no head swaps). | The most "comic" and the ugliest in the right sense; the joints are visible (a real puppet); it suits the gags. | **No image generator available** (`gen_image.py --check` → codex not found): the parts are drawn in code, a declared adaptation. The slowest of the six (≈300–400 ms per frame because of the halftone). |
| **F · Hybrid 3D Toon** (our variant) | three.js; cel shading with a three-step ramp; inverted-hull outline at a constant 4 px; matte materials. Bean head with a double chin; potato nose; eyes with real lid shells and gaze; tube brows from control points. Mouth with 7 morph targets; jaw and cheek morphs on the head. Geometric hair; hands with 3 fingers + thumb; interchangeable hoodie and headset. | The best balance between expressiveness, a 3D world, camera and series production. Real morphs and lids. The rig is ready for clothes and accessories. | Hair still varies in quality (clumps). The thick glasses frames cover part of the face. The phone grip still needs a dedicated pose (see QA). |

**My recommendation:**
- **F** for the series, because it handles a real 3D world, camera moves and close-ups.
- **C** if you prefer an animated-series look with maximum comedy.
- **E** as the "ugly comic" alternative.

The choice is yours.

## QA — what I checked (with tools)
- **IK rig:** 0 clamps over every sheet and expression view of all six concepts (`tools/qa_lab.mjs`; IK log on every
  solve).
- **Segment lengths:** constant by construction (rigid parts; IK clamps the distance and never stretches).
- **Render time per view** (software WebGL SwiftShader, 540×960, no supersampling):

  | Concept | ms per view |
  |---|---|
  | A | ≈50 |
  | B | ≈23 |
  | C | ≈3 |
  | D | ≈21 |
  | E | ≈313 |
  | F | ≈49 |

- **Gallery:** loads on localhost and the live view runs for 3D and 2D with no console errors (headless Chromium test).
- **Italian voice:** Chatterbox **Multilingual v3** (`t3_mtl23ls_v3`), not Nano; `language_id = it`.
  - **Reference voice:** a synthetic Kokoro "im_nicola" voice (male, Italian, Apache-2.0), not a real person.
  - **Line 1, "Aspetta... tra quindici giorni?!":** 4 takes. The ASR check marks them "fail" only because Whisper
    writes "15" in digits. The text is correct. Speaker similarity 0.92–0.93, pause floor −80 dB.
  - **Line 2, "No, no, no... sono fregato.":** passes, similarity 0.85.
  - The files are in `delivery/animation_tests/`. Chatterbox's own watermark is kept.

## What a person still has to review (I cannot verify it with the tools)
- Aesthetic judgement, appeal, how "ugly but likeable" he reads, and originality against existing series.
- How the voice sounds to the ear: naturalness, Italian accent, embarrassment and panic.
- **Collisions** were checked by eye on stills, not by a mesh-intersection test. Things to watch:
  - the hands over the hair in the "despair" pose;
  - the phone in F's hands, which is still a basic grip: the phone sits on the palm but the fingers do not wrap its
    edges yet;
  - the thick frames over the eyes in A and F.
- Temporal flicker, aliasing and boil were not measured on video, because no clips have been rendered yet.

## Not yet done (next step, after your choice)
1. The 12–15 s animation playground for the chosen concepts: the same scene, the 1080×1920 bedroom, sitting at the
   desk, holding the phone, standing up, the hand through the hair, the line with lip sync.
2. The bedroom set: desk, PC, monitor, chair, bed, wardrobe, window, gaming gear.
3. The Sofia proposal in the chosen style or styles.
4. Swiss Motion interface (vote, phone messages, countdown, progress), studied but not built.
5. A phone pose with fingers wrapping the edges, foot locking in the walk, eye tracking towards a target.

## Animation Playground — B and F (your choice)
Files: `delivery/animation_tests/playground_B_memphis.mp4` and `playground_F_hybrid_toon.mp4`. Both are 15 s, 1080×1920 at
30 fps, H.264 + AAC. Both have the same scene, timing, camera and audio, so they can be compared directly. Source:
`playground/` (`?c=B|F`), `shared/animation/playground.js`, `shared/environments/bedroom.js`,
`shared/audio/playground_audio.py`.

**Scene beats:**
1. **0–3 s:** seated, reading the phone and smiling.
2. **3–6 s:** the notification arrives (Swiss-style card with "Arrivo nella tua città tra 15 giorni!", a ding and a
   buzz). His face goes from happy to surprised and he pulls the phone closer.
3. **6–9 s:** he slides his feet back, leans forward and pushes on the desk, then stands up. The chair rolls back and
   he runs a hand through his hair.
4. **9–12 s:** he turns to the camera in two steps (each planted foot is locked in world space) and says
   «Aspetta... tra quindici giorni?!».
5. **12–15 s:** despair, «No, no, no... sono fregato.», his knees buckle, then the end card.

**Measured:**
| Check | B (Memphis) | F (Hybrid 3D Toon) |
|---|---|---|
| Integrated loudness | −13.9 LUFS | −13.9 LUFS |
| Peak | −1.5 dBFS | −1.5 dBFS |
| Black frames | none | none |
| Freezes ≥ 1.5 s | none | none |
| File size | 18.0 MB | 12.4 MB |
| Render time (software WebGL) | ≈70 s per 75 frames | ≈70–140 s per 75 frames |

- **Speech:** faster-whisper `small` (Italian) on the B mix returns «Aspetta tra 15 giorni?» and «No, no, no, sono
  fregato.». The digits are Whisper's spelling of "quindici".
- **Audio stems:** dialogue, music, foley and sfx, kept separate in `shared/audio/stems/` (regenerated by the script).
  There is no noise bed and no laugh track.

**Visual review** (contact sheets every 0.5 s and 0.2 s strips of the stand-up; this is my judgement on stills, not a
measurement):
- All five beats read.
- The phone stays in the left hand the whole time.
- The hand pushes on the desk before he stands up, and the chair rolls away.

**Limits:**
- The feet are out of frame during the turn, so the foot lock is guaranteed by the rig but cannot be seen.
- Lip sync follows the loudness envelope, not phonemes.
- In F, when the head bends forward a lot (6.0–6.6 s), the fringe passes in front of the glasses.
- The phone grip has no fingers wrapping the edges yet.
- Nobody has listened to the mix; the checks are measurements and ASR only.
