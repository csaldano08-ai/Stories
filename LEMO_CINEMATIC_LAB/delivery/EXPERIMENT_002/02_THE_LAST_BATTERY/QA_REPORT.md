# QA report — 02 THE LAST BATTERY

File: `../02_THE_LAST_BATTERY.mp4` · source and one-command rebuild: `LEMO_CINEMATIC_LAB/films/exp002-last-battery/` (`build.sh`; the picture renders in resumable 50-frame chunks).

## Measured on the delivered file

| Check | Result | How |
|---|---|---|
| Format | 1920×1080, 30 fps, 900 frames, H.264, AAC 48 kHz stereo, 30.000 s, 19.7 MB | ffprobe |
| Loudness | −14.1 LUFS integrated, peak −1.5 dBFS (true peak limited to ≤ −1 dBTP by the mastering step) | ffmpeg ebur128 |
| Black frames | none | ffmpeg blackdetect (d 0.1 s, pix_th 0.08) |
| Frozen picture | none ≥ 1.5 s | ffmpeg freezedetect |
| Dialogue in the final mix | both lines transcribed back word for word over the music ("Hey, can you hear me?" · "It's okay. You can have mine.") | faster-whisper base.en on the final mp4 (its segment times are coarse) |
| Feet / paws | 0 sliding contacts, 0 feet below the street over 900 frames | `tools/qa_rig.mjs` (rig evaluated at 30 fps, no rendering) |
| Reach | arms at full length (never stretched) only at the peaks of the walk swing (0.6–7.0 s, ≤ 0.2 s each, no contact expected) and 28.60–28.73 s (4 frames at the start of the hug: hands reach full length while closing around the dog) | same tool |
| Subtitles | 8.2–10.85 s and 14.0–18.15 s, each ≥ speech + 0.6 s | `subtitles_en.srt` |

Visual review (my look at the frames, not a metric): contact sheet every 0.5 s (`qa/contact_sheet.png`) and 0.2 s strips of the two
actions the brief says must not be hidden by a cut — `qa/strip_transfer_0.2s.png` (hatch open → battery out → into the dog → hatch
closed, one take) and `qa/strip_plugin_0.2s.png` (connector in the dog's mouth → into the side port → charge light, one take).

## Voice (Chatterbox Nano)

Three candidate references for the robot (bf_emma, af_nicole, am_puck), three takes per line, each checked by speech-to-text, speaker
similarity, pitch movement and pause noise (`audio/voice/cast/report.md`). Chosen: `af_nicole` (both lines pass, similarity 0.83 / 0.93).
References are synthetic Kokoro v1.0 voices (Apache-2.0) used only as prompts; the model's watermark is kept.

## Weak points (visual review, not fixed — each fix means re-rendering 5–20 min per 50 frames)

- 6.5–9.5 s: while the robot kneels by the dog the low camera crops his head at the top of frame during line 1; his acting there is read from the body and the dog, not the face.
- 26.5–28.3 s: the push-in after the plug-in passes very close to the dog's back; for ~1 s the foreground body is out of focus and fills the frame before the hug reads.
- The cable stays one constant-length curve while dragged (by construction); its contact with the ground is judged on frames, not measured.

## What these checks cannot show

- No one listened: audio checks are loudness, silence and speech-to-text, not a human ear.
- Lip/eye acting is driven by the take's loudness envelope and keyed expressions, checked on stills.
- Flicker/aliasing judged on stills and strips, not by a temporal metric.
