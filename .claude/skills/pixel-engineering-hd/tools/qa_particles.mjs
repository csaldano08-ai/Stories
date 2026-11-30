// qa_particles.mjs — "particles never cross walls", measured on the real page: renders the film at sampled times,
// reads every interior particle back (loco-local coordinates) and tests it against the volume it belongs to.
// Volumes come from the same constants the model is built from (engine/locomotive.js DIM / GEAR, tube list).
// Usage: node tools/qa_particles.mjs [step_s=0.05] > qa/particles.json   (needs $LIB; node_modules → $LIB/node_modules)
import path from 'path'; import * as THREE from 'three';
import { DIM as D, GEAR, buildLocomotive } from '../engine/locomotive.js';
const LM = buildLocomotive();   // the model's own tube list and pipe curves
const { openDemo, closeServer } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const STEP = +(process.argv[2] || .05), dir = path.resolve(new URL('../episodes/ep001_steam', import.meta.url).pathname);
// —— volumes (inner faces of walls), metres, loco-local ——
const FB = { x0: D.fireBox[0] + .12, x1: D.fireBox[1] - .02, y0: 1.55, y1: D.boilerY + .25, w: .52 };        // inner firebox box
const inFirebox = (x, y, z) => x >= FB.x0 && x <= FB.x1 && y >= FB.y0 && y <= FB.y1 && Math.abs(z) <= FB.w;
const boilerIn = (y, z) => Math.hypot(y - D.boilerY, z) < D.boilerR - .03;
const TUBES = [...LM.P.tubes, ...LM.P.flues].map(({ y, z, r }) => ({ y, z, r }));
const inTube = (x, y, z) => x >= FB.x1 - .05 && x <= D.barrel[1] + .02 && TUBES.some(t => Math.hypot(y - t.y, z - t.z) < t.r - .008);
const inSmokebox = (x, y, z) => x >= D.barrel[1] - .02 && x <= D.smokebox[1] && Math.hypot(y - D.boilerY, z) < D.boilerR + .02;
const chimBase = D.boilerY + D.boilerR - .1, chimTop = chimBase + .75;
const inChimney = (x, y, z) => y >= D.boilerY && y <= chimTop + .02 && Math.hypot(x - D.chimneyX, z) < .15;
const aboveChimney = (x, y, z) => y > chimTop - .02 && Math.hypot(x - D.chimneyX, z) < .15 + (y - chimTop) * 1.5;   // free air over the stack
const inSteamSpace = (x, y, z) => x >= FB.x0 && x <= D.barrel[1] && y > D.waterY - .01 && boilerIn(y, z);
const inDome = (x, y, z) => Math.abs(x - D.domeX) < .42 && y > D.waterY && y < D.boilerY + D.boilerR + .45 && Math.abs(z) < .42;
const inDryPipe = (x, y, z) => x >= D.domeX - .05 && x <= D.barrel[1] + .3 && Math.hypot(y - (D.boilerY + .55), z) < .04 + .005;
const inHeader = (x, y, z) => Math.abs(x - (D.barrel[1] + .3)) < .14 && Math.abs(y - (D.boilerY + .45)) < .12 && Math.abs(z) < .47;
const PIPE = [-1, 1].map(s => LM.P.steamPipes[s].getSpacedPoints(600));
const inSteamPipe = (x, y, z) => PIPE.some(pts => pts.some(p => Math.hypot(p.x - x, p.y - y, p.z - z) < .06));
const SAD = { x0: 4.5, x1: 5.5, y0: 1.0, y1: 1.9, z: .95 };                                                    // saddle block (film.js)
const inSaddle = (x, y, z) => x >= SAD.x0 && x <= SAD.x1 && y >= SAD.y0 && y <= SAD.y1 && Math.abs(z) <= SAD.z;
const cx0 = D.L + D.pistonRod - D.rc - .11, cl = D.stroke + .22;
const inChest = (x, y, z) => x >= cx0 + .05 && x <= cx0 + cl - .05 && Math.hypot(y - GEAR.valveY, Math.abs(z) - D.cylZ) < .13;
const inBore = (x, y, z) => x >= cx0 && x <= cx0 + cl && Math.hypot(y - D.yc, Math.abs(z) - D.cylZ) < D.bore / 2;
const inBlast = (x, y, z) => Math.hypot(x - D.chimneyX, z) < .05 && y >= D.boilerY - .55 && y <= D.boilerY + .2;
const inWater = (x, y, z) => (x >= FB.x1 + .05 && x <= D.barrel[1] && y < D.waterY && boilerIn(y, z) && !TUBES.some(t => Math.hypot(y - t.y, z - t.z) < t.r + .003))
  || (x >= FB.x0 - .16 && x <= FB.x1 && y < D.waterY && Math.abs(z) < .61 && !(Math.abs(z) < FB.w + .03 && y < FB.y1 + .03 && y > FB.y0 - .03));   // water legs + over the crown
const belowGrate = (x, y, z) => x >= FB.x0 && x <= -.3 && y >= .45 && y <= FB.y0 + .13 && Math.abs(z) < .5;   // open space under the grate, between the frames
const GROUPS = [   // [name, from, to, allowed volumes]
  ['combustion gas', 0, 700, [inFirebox, inTube, inSmokebox, inChimney, aboveChimney, inBlast]],
  ['steam (boiler → cylinders)', 700, 1120, [inSteamSpace, inDome, inDryPipe, inHeader, inSteamPipe, inSaddle, inChest]],
  ['exhaust (cylinders → chimney)', 1120, 1380, [inChest, inSaddle, inSmokebox, inBlast, inChimney, aboveChimney]],
  ['fire', 1380, 1900, [inFirebox]], ['sparks', 1900, 1960, [inFirebox]], ['bubbles (barrel)', 1960, 2380, [inWater]], ['bubbles (firebox)', 2380, 2500, [inWater]], ['primary air (under the grate)', 2500, 2600, [belowGrate, inFirebox]]];
const CYG = [['cylinder steam/exhaust', 0, 600, [inBore]], ['valve-chest steam', 600, 700, [inChest]]];
const { browser, page } = await openDemo(dir, { w: 270, h: 480, q: 'aw=270' });
const stats = {}, worstAt = {}; let samples = 0;
const check = (arr, groups, t) => { for (const [name, a, b, vols] of groups) { const s = stats[name] ??= { checked: 0, outside: 0, examples: [] };
  for (let i = a; i < b; i++) { const x = arr[i * 3], y = arr[i * 3 + 1], z = arr[i * 3 + 2]; if (y < -1e4) continue; s.checked++;
    if (!vols.some(v => v(x, y, z))) { s.outside++; if (s.examples.length < 6) s.examples.push({ t: +t.toFixed(3), i, p: [x, y, z].map(v => +v.toFixed(3)) }); } } } };
const DUR = await page.evaluate(() => window.DUR);
for (let t = 0; t <= DUR + 1e-9; t += STEP) {
  const r = await page.evaluate(async t => { await window.render(t); return window.QA_PARTS(); }, t); samples++;
  check(r.IN, GROUPS, t); check(r.CY, CYG, t);
}
await browser.close(); closeServer?.();
console.log(JSON.stringify({ step_s: STEP, samples, groups: stats }, null, 1));
