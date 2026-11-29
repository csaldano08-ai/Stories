// qa_lab.mjs — for each concept: draw every sheet + expression view (no capture) and read the rig's IK clamp log,
// plus a 30 fps sweep of the live performance (stand → phone → stand) for clamps. usage: node tools/qa_lab.mjs (needs LIB)
import path from 'path';
const { openDemo } = await import(path.join(process.env.LIB || '/root/lemo-opuscar', 'core/render/page.mjs'));
const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../character_lab'), out = {};
for (const c of ['A', 'B', 'C', 'D', 'E', 'F']) for (const set of ['sheet', 'expr']) {
  const r = await openDemo(dir, { w: 540, h: 960, q: `c=${c}&set=${set}&ss=1` }); const page = r.page || r;
  const res = await page.evaluate(() => { const t0 = performance.now(); for (let i = 0; i < window.DUR; i++) window.render(i); return { ...window.QA_LAB(), ms: Math.round((performance.now() - t0) / window.DUR) }; });
  out[c + '_' + set] = res; await (r.browser ? r.browser.close() : page.close());
}
console.log(JSON.stringify(out, null, 1)); process.exit(0);
