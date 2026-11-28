# EXPERIMENT 002 — phase 1: concepts and rigs (for approval before full animation)

Everything below is drawn or rendered with the production code itself (the same rig functions the films will use),
not with separate illustrations. Nothing has been animated in full yet.

## 01 — THE UNLUCKY MAGICIAN (1930s Rubber Hose, 2D canvas engine)

Project: `LEMO_CINEMATIC_LAB/films/exp002-unlucky-magician/` · treatment: `TREATMENT.md`

| File | What it shows |
|---|---|
| `bible/sheet_magician_0.jpg` | turnaround (front, 3/4, profile, back 3/4, back), silhouette in solid black, rig with hose rest lengths, 8 expressions, gloves (3 fingers + thumb), wand, top hat |
| `bible/sheet_rabbit_0.jpg` | the rabbit: turnaround, silhouette, rig, 8 expressions; signature: leaf ears with a floppy right ear, buck teeth, cotton tail |
| `bible/sheet_magibunny_0.jpg` | the magician as a rabbit: a rabbit body plan that keeps HIS nose, moustache, curl, brows, shirt front and bow tie; the morph in 6 steps |
| `bible/sheet_poses_0.jpg` | key poses: strut, anticipation, bow, line 1, overbalance (intended stretch), line 2; rabbit with the wand, rabbit's bow, the transformed magician |
| `tests/RIG_TESTS_2D.mp4` | 4 animated rig tests, on twos: strut with foot lock (red marks = planted feet), anticipation → bow → bow-tie spring; wand twirl with smear frames; the hat gag (ears rise, grab, duck, overbalance, daze); the transformation, one continuous rig |

How the design avoids the problems of the first film:
- **Eyes**: the head is an ellipsoid; pie eyes, lids, brows, nose, moustache and mouth are placed on it and projected per view, so the front view keeps real eye shapes (tall pie eyes with lids and brows set by inner / outer end), not dots.
- **Limbs keep their length**: every rubber hose is solved to its rest length every frame (check printed on each sheet: 0 limbs off length). A hose stretches only where the gag asks for it (the overbalance), flagged in the data.
- **Hands**: always 3 fingers + thumb, from one glove function.
- **Transformation**: one rig whose proportions interpolate (magician → small rabbit); no cut, no swap of drawings.

## 02 — THE LAST BATTERY (Brick Toy, three.js, physically based)

Project: `LEMO_CINEMATIC_LAB/films/exp002-last-battery/` · treatment: `TREATMENT.md`

| File | What it shows |
|---|---|
| `bible/sheet_robot.jpg` | turnaround, rig overlay (IK joints), 8 expressions (screen face: glowing lenses + sliding, tilting lids), hatch open with the battery in its bay, claw grip, kneel, reach |
| `bible/sheet_dog.jpg` | turnaround, rig overlay, 5 expressions (eyes, lids, ears, jaw, chest LED), lying powered-off, hatch with the battery seated, tail up, scale against the robot |
| `tests/RIG_TESTS_3D.mp4` | robot: walk with foot lock (red marks = plants) → hesitation → opens the hatch with one hand → takes the battery out with the claw (the battery is one persistent object, never swapped); dog: powered on → ears → stands up paw by paw → walk with locked paws → tail; cable: one persistent cable of constant length (16.00 / 16 studs printed live) dragged by the dog's mouth into a port |

Rig rules: every part is a rigid brick; only joints rotate (two-bone IK for legs and arms, hinges for ears, jaw, tail, hatches);
segment lengths are constants, so a limb cannot stretch; planted feet and paws keep their world position (foot lock).

## Not done yet (phase 2, after approval)

Sets (the theatre; the wet brick city on a balcony table), the final animation, voices (Chatterbox Nano), scores, foley, mix,
final renders, full QA and delivery of `01_THE_UNLUCKY_MAGICIAN.mp4` and `02_THE_LAST_BATTERY.mp4`.
