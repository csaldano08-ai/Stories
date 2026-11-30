# EP001 — Come funziona una locomotiva a vapore? (PIXEL ENGINEERING HD)

| Path | Contents |
|---|---|
| `EP001_come_funziona_una_locomotiva_a_vapore.mp4` | The film, **v2** (reference-reel look, crisp pixels): 1080×1920, 60 fps, 42 s, −14.0 LUFS / −2.0 dBTP, 13 Mbit/s. Not published anywhere. v1 is in the git history. |
| `storyboard/` | `STORYBOARD.md` (7 scenes), one frame per scene from the final film, the strip, the art-resolution test |
| `contact_sheet.jpg` | One frame per second (42 frames) |
| `model/locomotive_FS740_style.glb` | The locomotive as built by the film's code, named parts |
| `animations/mechanism_animation_60fps.csv` | Every frame: time, story time, distance, wheel angle, every pin of both sides |
| `shaders/` | GLSL of the pixel pipeline, section caps, particles, sky (verbatim from the engine) |
| `textures/` | Palette and cel ramp (the film uses no bitmap textures — see README there) |
| `audio_stems/` | music, ambience, foley, sfx and the full pre-master mix (FLAC 24-bit 48 kHz) + the sync event list |
| `source/` | The exact code that rendered the film |
| `TECHNICAL_REPORT.md` | Model, kinematics, pipeline, sections, particles, camera, audio, how to reproduce |
| `ENGINEERING_SOURCES.md` | FS 740 data with VERIFIED / ESTIMATED status and sources, simplifications, Italian terms |
| `QA_REPORT.md` + `qa/` | Measured checks and their raw outputs; problems found and fixed |
| `LICENSES.md` | What the episode contains and the commercial-use status of each item |
