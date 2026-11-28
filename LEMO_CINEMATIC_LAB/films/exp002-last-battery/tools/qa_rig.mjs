// qa_rig.mjs — rig checks over the whole film at 30 fps (no rendering):
//  slide  : a foot/paw that is on the ground (ankle at its rest height) in two consecutive frames but moved horizontally
//  below  : an ankle below its rest height (a foot sinking into the street)
//  reach  : intervals where an IK target is out of reach (the limb stays at full length: it never stretches, but a hand
//           that should touch something would miss it) — reported as intervals per limb
// usage: node tools/qa_rig.mjs <project>
import { openDemo } from '/root/lemo-opuscar/core/render/page.mjs';
const dir = process.argv[2];
const r = await openDemo(dir, { q: 'ss=1' }), page = r.page || r;
const res = await page.evaluate(() => {
  const REST = { RL: .55, RR: .55, FL: .32, FR: .32, HL: .32, HR: .32 };
  const out = { frames: 0, slide: [], below: [], reach: {} }; let prev = null; const open = {};
  for (let f = 0; f < 900; f++) {
    const t = f / 30, q = window.QA_POSE(t); out.frames++;
    const pts = { RL: q.feet[0], RR: q.feet[1], ...q.paws };
    if (prev) for (const k in pts) { const a = prev[k], b = pts[k]; const g = Math.abs(a[1] - REST[k]) < .01 && Math.abs(b[1] - REST[k]) < .01, d = Math.hypot(a[0] - b[0], a[2] - b[2]);
      if (g && d > .01) out.slide.push([+t.toFixed(2), k, +d.toFixed(3)]); }
    for (const k in pts) if (pts[k][1] < REST[k] - .01) out.below.push([+t.toFixed(2), k, +pts[k][1].toFixed(3)]);
    ['footL', 'footR', 'handL', 'handR'].forEach((k, i) => { const c = q.clamped[i];
      if (c && open[k] === undefined) open[k] = t; if (!c && open[k] !== undefined) { (out.reach[k] ||= []).push([+open[k].toFixed(2), +t.toFixed(2)]); delete open[k]; } });
    prev = pts;
  }
  for (const k in open) (out.reach[k] ||= []).push([+open[k].toFixed(2), 30]);
  return out;
});
console.log(JSON.stringify({ frames: res.frames, slides: res.slide.length, slideList: res.slide, below: res.below.length, belowSample: res.below.slice(0, 10), reach: res.reach }));
process.exit(0);
