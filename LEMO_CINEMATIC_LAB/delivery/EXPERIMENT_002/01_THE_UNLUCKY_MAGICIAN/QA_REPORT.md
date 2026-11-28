# QA report — 01 THE UNLUCKY MAGICIAN

File: `../01_THE_UNLUCKY_MAGICIAN.mp4` · source and one-command rebuild: `LEMO_CINEMATIC_LAB/films/exp002-unlucky-magician/` (`build.sh`).

## Measured on the delivered file

| Check | Result | How |
|---|---|---|
| Format | 1920×1080, 30 fps, 900 frames, H.264 yuv420p, AAC 48 kHz stereo, 30.000 s | ffprobe |
| Loudness | −14.1 LUFS integrated, sample peak −1.4 dBFS (true peak limited to ≤ −1 dBTP by the mastering step) | ffmpeg ebur128 |
| Black frames | only 29.67–29.97 s: the closing iris (intended, the brief asks for an iris close) | ffmpeg blackdetect |
| Dialogue intelligibility in the final mix | all 3 lines transcribed back word for word over the music ("Ladies and gentlemen, prepare to be amazed." · "Wait, don't touch that." · "Thank you.") | faster-whisper base.en on the final mp4 |
| Rubber-hose limbs keep their length | 150 times (every 0.2 s), 1004 limbs measured: 0 off their rest length; 1 deliberate stretch (the rabbit's arm snatching the wand, flagged in the rig) | `tools_eval.mjs` (rig QA from `window.QA`) |
| Hands | one glove function everywhere: 3 fingers + thumb (point/fist/grab are the same hand closed) | by construction |
| Silences | the two band stops (11.0–11.2, 22.0–22.8 s) are true silence for music and ambience (−240 dB); the second keeps only the woodblock ticks of the paw looks | measured on `stems/` |
| Noise | no hiss / crackle / projector bed (the style's optical-track bed was removed on the user's instruction); voice takes measured at a pause floor of −80 to −102 dB | casting report + mix |
| Subtitles | every card ≥ speech + 0.6 s: 5.8–9.8 (speech 3.34 s), 16.35–18.85 (1.85 s), 26.4–28.4 (0.91 s) | `subtitles_en.srt` |

Visual review: contact sheet every 0.5 s (`qa/contact_sheet.png`) and 0.2 s strips of the two hardest moves (`qa/strip_dive_0.2s.png`, `qa/strip_morph_0.2s.png`), viewed.

## Voices (Chatterbox Nano)

Cast from 3 candidate voices for the magician and 2 for the rabbit, 3 takes per line, each take checked by
speech-to-text (must match), speaker similarity to the reference, pitch movement and pause noise
(`films/exp002-unlucky-magician/audio/voice/cast/report.md`). Chosen: MAGICIAN = `bm_george` reference (score 13.20),
RABBIT = `af_bella` reference (12.61). References are synthetic Kokoro v1.0 voices (Apache-2.0) used only as speaker
prompts; the model's own Perth watermark is left in place. Light period EQ only (110 Hz – 7.5 kHz), no saturation.

## What was fixed during production

- Face design (3 rounds): eyes too small and covered by the hair cap and the nose; the moustache read as a black mask; brows hidden. Rebuilt the head proportions (taller head, hairline raised, moustache under the nose drawn before it).
- Limb rest-length bug: a leg-bend factor scaled the hose bend → legs drew 10 % short; fixed (the QA counter caught it).
- The bow was a shear and looked like leaning back: added a real waist bend about the hips.
- Coat tails rotated with the bend and flew upward: they now hang from the hip with gravity.
- Ending too wide (gags unreadable, the style's own pitfall): the pull-back now stops on a packed medium-full; the paw scene was pushed in.
- Title billboard partly hidden by the side curtain: moved onto the stage.

## What these checks cannot show

- Nobody listened to the film: the audio checks are measurements and speech-to-text, not a human ear.
- Lip sync is driven by each take's loudness envelope (mouth opening per drawing), checked on stills, not frame-accurate phoneme matching.
- Aliasing/flicker was judged on stills and contact sheets, not by an automatic temporal metric.
