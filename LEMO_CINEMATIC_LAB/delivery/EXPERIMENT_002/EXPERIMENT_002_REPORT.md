# EXPERIMENT 002 — final report

Two original 30 s shorts, 1920×1080, 30 fps, English, made entirely in code with the Lemo-Opuscar library.

| | 01 THE UNLUCKY MAGICIAN | 02 THE LAST BATTERY |
|---|---|---|
| Style | 1930s Rubber Hose (2D, Canvas) | Brick Toy (3D, three.js, physically based) |
| File | `01_THE_UNLUCKY_MAGICIAN.mp4` | `02_THE_LAST_BATTERY.mp4` (19.7 MB) |
| Loudness / peak | −14.1 LUFS / −1.4 dBFS | −14.1 LUFS / −1.5 dBFS |
| Rig QA | 1004 limb measurements, 0 off length, 1 deliberate stretch | 900 frames: 0 foot slides, 0 feet below ground; arms at full reach only at walk-swing peaks and 4 frames of the hug |
| Speech in final mix | 3/3 lines transcribed word for word | 2/2 lines transcribed word for word |
| Render cost | minutes (2D canvas, CPU) | ≈ 13–27 min per 50 frames in software WebGL (SwiftShader, 4 CPUs, ×1.5 supersampling); about 6 h wall clock for 900 frames, split in resumable chunks |
| Folder | `01_THE_UNLUCKY_MAGICIAN/` | `02_THE_LAST_BATTERY/` |

## Real differences between the two techniques

- **Where the difficulty lives.** In rubber hose the hard part is *drawing*: faces read from a projected ellipsoid, hoses solved to a rest length every frame, the gag stretch allowed only where flagged. In brick toy the drawing is free (bricks are rigid); the hard part is *contact*: a claw on a battery, a mouth on a connector, a plug in a port, paws on the street — all solved with IK and world-space targets.
- **Persistence.** 2D can swap a drawing between frames and nobody notices; 3D cannot. The battery and the cable exist once and move between parents (chest bay → claw → dog bay; post → mouth → port), which is why both key actions could be shown in one take without a cut.
- **Light carries emotion in 3D, line and timing in 2D.** The battery film's arc is cold → warm light (sunbeam bookend); the magician's arc is timing — holds, band stops, smear frames.
- **Cost.** 2D iterates in seconds, so the magician went through three face redesigns; 3D renders 30–60× slower, so every fix had to be found on stills before committing to frames, and some framing weaknesses were documented instead of re-rendered.
- **QA.** Both rigs export their own checks (`window.QA`, `qa_rig.mjs`) that run every frame without rendering; that caught real bugs (a 10 % leg shortening in 2D, out-of-reach contacts in 3D) before any final render.

## Limitations (honest)

- No human listened to either film; audio QA is measurement and speech-to-text.
- Lip and eye acting follow loudness envelopes and keyed expressions, not phonemes.
- The Last Battery: the robot's head is cropped by the low camera during line 1 (6.5–9.5 s) and the push-in at 26.5–28.3 s passes too close to the dog's back — both noted, not re-rendered.
- Long software-GL renders hit the container's 2 h background limit twice; one worker crashed once (a null state in the page, not reproducible on stills). Chunked rendering made both recoverable without losing frames.

## Fixes made during production

See each film's `QA_REPORT.md`: magician — face rebuild, hose rest length, waist bend for the bow, coat tails, tighter ending, title placement; battery — scene fixes from rig QA (reach targets, foot lock), white-noise bed removed, resumable chunked renderer.

## Reusable techniques

1. Rig self-check exported from the page (`window.QA` / `QA_RIG()`), run over every frame without rendering, before any final render.
2. One persistent object re-parented between holders, with the contact point solved in world space — never a swap at a cut.
3. Resumable chunked rendering with a deadline and a lock per chunk; re-run the same command to continue.
4. Voice casting with Chatterbox Nano: several prompt voices × several takes, chosen by ASR match, speaker similarity, pitch spread and pause floor; watermark kept.
5. Stills → contact sheet → 0.2 s strips of the hardest move before and after the final render.
6. Two-pass loudness mastering to −14 LUFS / ≤ −1 dBTP with separate stems.
