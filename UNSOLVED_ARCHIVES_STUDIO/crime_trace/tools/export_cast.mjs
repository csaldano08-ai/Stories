// export_cast.mjs — saves each style's cast (detective + clerk: skinned mesh, shared skeleton, painted atlas) as GLB
// usage (env.sh sourced): cd $LIB && node <ct>/tools/export_cast.mjs <lab dir> <out dir> [styles=A,B,C,D,E]
import path from 'path'; import fs from 'fs';
const { openDemo, closeServer } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const [ep, outDir, styles = 'A,B,C,D,E'] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
for (const st of styles.split(',')) {
  const r = await openDemo(path.resolve(ep), { w: 800, h: 550, q: `view=sheet&style=${st}` }); const page = r.page || r;
  await page.evaluate(() => window.render(0));
  const b64 = await page.evaluate(async () => await window.EXPORT_GLB()); const f = path.join(outDir, `CRIME_TRACE_${st}_cast.glb`); fs.writeFileSync(f, Buffer.from(b64, 'base64')); console.log(f, fs.statSync(f).size);
  if (r.browser) await r.browser.close();
}
if (closeServer) closeServer(); process.exit(0);
