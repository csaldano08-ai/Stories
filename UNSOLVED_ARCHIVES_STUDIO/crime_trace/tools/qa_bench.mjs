// qa_bench.mjs — runs window.QA_SCAN() of the benchmark scene (animation QA, style-independent) → JSON
import path from 'path'; import fs from 'fs';
const { openDemo } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const [ep, out, style = 'E'] = process.argv.slice(2);
const r = await openDemo(path.resolve(ep), { w: 270, h: 480, q: `view=bench&style=${style}` }); const page = r.page || r;
const res = await page.evaluate(() => window.QA_SCAN()); fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
if (r.browser) await r.browser.close(); process.exit(0);
