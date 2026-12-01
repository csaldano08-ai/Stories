// gait_metrics.mjs — window.GAIT_METRICS() of the gait lab for one engine → JSON
// usage (env.sh sourced): cd $LIB && node <ct>/tools/gait_metrics.mjs <lab dir> <out.json> [v1|v2]
import path from 'path'; import fs from 'fs';
const { openDemo } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const [ep, out, ver = 'v2'] = process.argv.slice(2);
const r = await openDemo(path.resolve(ep), { w: 540, h: 540, q: `view=gait&engine=${ver}&mode=video` }); const page = r.page || r;
const res = await page.evaluate(() => window.GAIT_METRICS()); fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
if (r.browser) await r.browser.close(); process.exit(0);
