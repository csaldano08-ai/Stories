# 096_data-physical — Data Physicalization (Data & Maps) — QA report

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
 "size_mb": 6.6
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

The run as a physical data object: one stack of plates per footfall (1 plate = 1 m of run, every 10th plate brass) on a walnut slab; footfall 3 marked in the puddle at 1.5 s, watch read 11:58 at 6 s, station clock 23:58:48 at 8.4 s, final overview 40.7 m in 29 footfalls. Data comes from the rig (footfalls.csv). Weak: AKI herself is not drawn (the style shows the data, not the person); the first 0.3 s is an empty slab; the tall columns crowd the frame in S3. Contact sheet reviewed.
