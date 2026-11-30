// qa_models.mjs — runs the ?test=export bench in the browser: writes the measured model QA (JSON) and the GLB files.
// Usage (env.sh sourced): cd $LIB && node <studio>/tools/qa_models.mjs <episode dir> <qa json> <models dir>
import path from 'path'; import fs from 'fs';
const { openDemo, closeServer } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const [ep, qa, mdir] = process.argv.slice(2).map(p => path.resolve(p));
const r = await openDemo(ep, { w: 320, h: 240, q: 'test=export' }); const page = r.page || r;
await page.waitForFunction(() => window.OUT, null, { timeout: 600000 });
const OUT = await page.evaluate(() => window.OUT); fs.mkdirSync(mdir, { recursive: true });
for (const [k, b] of Object.entries(OUT.glb)) if (b) fs.writeFileSync(path.join(mdir, `${k}.glb`), Buffer.from(b, 'base64'));
OUT.glb = Object.fromEntries(Object.entries(OUT.glb).map(([k, b]) => [k, b ? `${k}.glb (${(b.length * .75 / 1e6).toFixed(2)} MB)` : null]));
fs.writeFileSync(qa, JSON.stringify(OUT, null, 1)); console.log(JSON.stringify({ meshes: OUT.meshes, barrels: OUT.barrels, water: OUT.water }, null, 0));
console.log('figures', JSON.stringify(OUT.figures.map(f => [f.role, f.sole_minus_deck_m, f.ik_max_err_m, f.ik_clamped, f.inside_bulwarks])));
console.log('rowers max err', Math.max(...OUT.rowers.map(r => r.ik_max_err_m)), 'clamped', OUT.rowers.filter(r => r.ik_clamped).length);
if (r.browser) await r.browser.close(); if (closeServer) closeServer(); process.exit(0);
