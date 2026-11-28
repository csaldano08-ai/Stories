# 091_security-xray — Security X-ray (Instruments & Evidence) — QA report

Style construction: Canvas 2D, three.js 3D (WebGL). Narrative adaptation: yes.

## Automated checks (measured on final.mp4)
```
{
 "frames": 300,
 "fps": "30/1",
 "size": "1920x1080",
 "codec": "h264",
 "pix_fmt": "yuvj420p",
 "duration_s": 10.0,
 "audio": "aac 48000 Hz 2 ch",
 "black": [],
 "frozen_ge_0.7s": [],
 "lufs": -14.2,
 "true_peak_dbtp": -1.0,
 "size_mb": 7.0
}
```
## Rig QA (all 300 frames, `shared/qa/rig_check.mjs`)
```
{
 "bone": {
  "thigh": [
   150,
   150
  ],
  "shin": [
   144,
   144
  ],
  "upper": [
   108,
   108
  ],
  "fore": [
   92,
   92
  ]
 },
 "kneeBackward": 0,
 "slideMaxU": 3.907985046680551e-14,
 "slideFrames": 0,
 "belowGround": 0,
 "adjustments": 22,
 "lifted": 0,
 "pass": true
}
```
bone = [min, max] measured length in u over all frames (constant ⇒ no stretching); slide = planted-foot drift between frames.
## Visual review (done by the agent on stills / strips — not full-speed playback)
viewed contact sheet

## Needs a human
- full-speed viewing; listening to the mix

**Automated result:** PASS

Airport-style security X-ray: AKI runs past the console (S1), tray scan with dual-energy colours (S2), watch read in the image as 11:58 (S3), CLEAR stamp on the chime (S4); console clock 23:58:39 to 23:58:49 matches the film's 11:58 pm. Weak: AKI tiny in S1 and absent from S2/S3 by design (the style shows the object, not the person). Contact sheet reviewed.
