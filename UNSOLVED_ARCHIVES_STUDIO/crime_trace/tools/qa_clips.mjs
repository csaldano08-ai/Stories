// qa_clips.mjs — runs window.QA_CLIPS() of the animation library (anims view) → JSON
// usage (env.sh sourced): cd $LIB && node <ct>/tools/qa_clips.mjs <lab dir> <out.json>
import path from 'path'; import fs from 'fs';
const { openDemo } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const [ep, out] = process.argv.slice(2);
const r = await openDemo(path.resolve(ep), { w: 360, h: 320, q: 'view=anims&mode=sheet' }); const page = r.page || r;
const res = await page.evaluate(() => window.QA_CLIPS()); fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 0));
if (r.browser) await r.browser.close(); process.exit(0);
