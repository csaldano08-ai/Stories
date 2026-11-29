// qa_episode.mjs — rig sweep of every part of an episode (all frames at 30 fps, no rendering). usage: node tools/qa_episode.mjs <episode dir> [parts]
import path from 'path';
const { openDemo } = await import(path.join(process.env.LIB || '/root/lemo-opuscar', 'core/render/page.mjs'));
const out = {};
for (const p of (process.argv[3] || '1,2,3').split(',')) { const r = await openDemo(path.resolve(process.argv[2]), { w: 270, h: 480, q: `part=${p}&ss=1` }); const page = r.page || r;
  out['part' + p] = await page.evaluate(() => window.QA_SWEEP()); await (r.browser ? r.browser.close() : page.close()); }
console.log(JSON.stringify(out, null, 1)); process.exit(0);
