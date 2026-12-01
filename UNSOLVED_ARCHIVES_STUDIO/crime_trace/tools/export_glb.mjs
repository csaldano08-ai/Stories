// export_glb.mjs — saves the benchmark scene posed at time t as GLB (for Blender / other renderers)
import path from 'path'; import fs from 'fs';
const { openDemo } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const [ep, out, t = '10', style = 'E'] = process.argv.slice(2);
const r = await openDemo(path.resolve(ep), { w: 720, h: 1280, q: `view=bench&style=${style}` }); const page = r.page || r;
const b64 = await page.evaluate(async t => await window.EXPORT_GLB(t), +t); fs.writeFileSync(out, Buffer.from(b64, 'base64')); console.log('glb', out, fs.statSync(out).size);
if (r.browser) await r.browser.close(); process.exit(0);
