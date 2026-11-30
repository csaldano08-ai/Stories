# EP01 "15 giorni per rimediare" — trilogy report (concept F, hybrid toon)

Direction from the user: concept **F**, the whole trilogy of the episode, **Matteo never speaks**, an Italian **narrator
describes what is happening to him**. Vertical 1080×1920, 30 fps. Not published (the gallery is localhost only).

## The three parts

| Part | File | Length | What happens |
|---|---|---|---|
| 1 · IL MESSAGGIO (night) | `delivery/episodes/EP01_parte1.mp4` | 47.5 s | Gaming at night, a chip, a lost match; Sofia's chat and the 2019 photo (slim Matteo, same rig); her message "Arrivo nella tua città tra 15 giorni!"; silent panic. Ends "CONTINUA NELLA PARTE 2". |
| 2 · LO SPECCHIO (morning) | `delivery/episodes/EP01_parte2.mp4` | 34.9 s | Day 1: the mirror (a real reflection), belly sucked in and let go, the sniff test, the toe touch that stops at the knees, he drops into the chair and eats a chip; Sofia: "Stasera videochiamata? :)". |
| 3 · LA DECISIONE (evening) | `delivery/episodes/EP01_parte3.mp4` | 31.8 s | Pacing, the selfie camera; the narrator lays out three options A/B/C while the cards build up; ends on the **vote card** "COSA DEVE FARE MATTEO?" — the audience decides the next episode. |

Narration (21 lines, Italian) — `episodes/ep01/voice/lines.json`. Sofia appears only in the chat; Matteo has no lines.

## How it was made

* **Character:** concept F rig (shared skeleton, two-bone IK with limits and a clamp log, face controls, 10 expressions,
  blinks, gaze), the same body built as the slim 2019 Matteo for the photo.
* **Room:** `shared/environments/bedroom.js` with night / day / evening light presets; mirror via a real reflector.
* **Choreography:** `src/part1..3.js` (pose keys, locked footsteps, hand waypoints around the shoulders), overlays in
  `src/overlay.js` (title, day badge, chat notification, photo frame, option cards, subtitles, end cards).
* **Narrator — "Adam" (current version, at the user's request):** Chatterbox Multilingual speaking Italian, cloned from a
  10 s reference read by the synthetic Kokoro voice `am_adam` (`shared/audio/voice_refs/kref_narratore_am_adam.wav`), two
  takes per line chosen with an ASR/similarity report (`voice/cast/report.md`). Every transcript was read by hand: two
  automatic picks were wrong and were overridden (P1_08 "il vagazzo", P3_04 "sia rotta"). The first version used a
  Kokoro `im_nicola` reference (in the git history).
* **Music & effects:** `audio/ep_audio.py` — cues per beat of the story (night groove, photo sting, back to reality,
  panic, sad trombone, morning, boing, stink sting, dread, evening tension, vote), foley from the timeline events.
* **Render:** chunked, resumable (`tools/render_chunks.sh`, supersampling 1.5); mux with two-pass loudness normalisation.

## QA (measured on the delivered files, `tools/qa_video.py`; raw output in `delivery/episodes/qa/`)

| Check | Parte 1 | Parte 2 | Parte 3 |
|---|---|---|---|
| Format | 1080×1920, 30 fps, 1426 frames | 1080×1920, 30 fps, 1047 frames | 1080×1920, 30 fps, 953 frames |
| Loudness / true peak | −14.1 LUFS / −1.5 dBTP | −14.1 LUFS / −1.6 dBTP | −14.1 LUFS / −1.5 dBTP |
| Black frames | none | none | none |
| Frozen picture ≥ 1.5 s | only the closing card (45.2 s →) | only the closing card (32.6 s →) | only the closing vote card (27.1 s →) |
| Narration heard back (Whisper small, Italian) vs script | 0.949; numbers as digits (22, 15, 15) and "perda" for the elided "perde a" | 0.957; "1" for "uno", "indentro" | **1.000** |
| Contact sheet (1 frame/s) | `EP01_parte1_contact.jpg` | `EP01_parte2_contact.jpg` | `EP01_parte3_contact.jpg` |

Rig sweep before rendering (every frame of the three parts with the Adam narration timings): 4 minor IK misses, all
under 1.2 cm, none visible.

### Found and fixed during QA

* **Floating chips bag.** In parts 1 and 2 the bag stood at x = −3.9, outside the desk (which ends at −2.5) with nothing
  under it: an orange blob hanging at chest height beside the chair in part 1, and right in front of Matteo's hips in the
  part 2 standing shots. It now lies on the bed, sunk into the duvet (the position part 3 already used); parts 1 and 2
  were re-rendered from scratch.
* One render worker's browser closed mid-run in part 1 (CPU contention); the chunked render resumed.

### Known limits

* The closing cards are deliberately static (2.3 s "CONTINUA", 4.7 s vote card) so they can be read.
* The wording on the vote card ("Accetta la videochiamata / 'La webcam è rotta' / Dice la verità a Sofia") is a short
  form of the option cards shown during the part ("Accetta così com'è / Inventa una scusa / Dice la verità sulle foto").
* Comedy timing, acting and readability on a phone were judged by eye; no tool measures them.

## Credits

Two sample sets need attribution when publishing — see `delivery/CREDITS.md` (Salamander piano, MuldjordKit drums).
