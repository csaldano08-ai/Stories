# 092_dark-documentary — Radar Sweep Documentary (Instruments & Evidence) — QA report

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
 "size_mb": 8.8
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

Dark documentary: the world is black until a scan lights it. First light is AKI's own footfalls and the splash ping, a title written by a scan bar, a plane scan surging ahead of her, the watch written warm as 11:58 at 6 s, a vertical sweep up the clock tower, clock 11:58:48, '71 s to midnight' on the last shot. Weak: very dark overall and AKI small in S1 (first second now lit by brighter footfall pings after the first render was flagged near-black); the clock tower sits low in the frame at 7.5 s. Contact sheet reviewed.
