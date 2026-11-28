# 099_pip-simulation — Blob Simulation (Data & Maps) — QA report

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
 "size_mb": 4.8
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

A crowd-simulation reading of the run: one Pip is one person, colour is speed (OKLab ramp 1.3 to 4.06 m/s); AKI is the yellow Pip at 4.06 m/s, splash ring at 1 s, 11:58 on her watch at 6 s, printed station clock 23:58:47 to 23:58:48, closing overview '1 of 21'. Weak: Pips are not people-shaped, so AKI's gait is not drawn; the last shot's captions are tiny. Contact sheet reviewed.
