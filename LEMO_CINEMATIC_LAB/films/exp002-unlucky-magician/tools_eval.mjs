// tools_eval.mjs — open the page, render the given times and print the rig checks from window.QA
// usage: node tools_eval.mjs <project> 'mode=…' t1 t2 …
import { openDemo, closeServer } from '/root/lemo-opuscar/core/render/page.mjs';
const [dir, q, ...ts] = process.argv.slice(2);
const r = await openDemo(dir, { q }), page = r.page || r;
const out = await page.evaluate(async (ts) => { const res = []; for (const t of ts) { window.QA.limbs.length = 0; window.render(+t); const L = window.QA.limbs; res.push({ t: +t, n: L.length, bad: L.filter(l => !l.stretch && Math.abs(l.drawn - l.rest) > 1.5).map(l => `${l.who}.${l.part} rest ${l.rest.toFixed(0)} drawn ${l.drawn.toFixed(1)}`).slice(0, 12), stretched: L.filter(l => l.stretch).length }); } return res; }, ts);
console.log(JSON.stringify(out, null, 1));
process.exit(0);
