// bench_frames.mjs — controlled renderer benchmark of the CRIME TRACE scene (run with an idle CPU).
// For each style and size: page set-up time, then the heaviest frames (door open with both rooms in view, the reach
// at the desk, TRACE FREEZE with its mask pass) rendered N times, each timed up to a 1-pixel readback (forces the
// frame to finish). Records browser process-tree RSS, JS heap, three.js memory/draw stats. Writes JSON.
// usage (env.sh sourced): cd $LIB && node <ct>/tools/bench_frames.mjs <lab dir> <out.json> [sizes=720x1280,1080x1920] [styles=A,B,C,D,E]
// local GPU: LEMO_ANGLE=d3d11 (Windows) | gl or vulkan (Linux) | metal (macOS); the JSON records the real WebGL renderer string.
import path from 'path'; import fs from 'fs'; import { execSync } from 'child_process';
const { openDemo, closeServer } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const [ep, out, sizesArg = '720x1280,1080x1920', stylesArg = 'A,B,C,D,E'] = process.argv.slice(2);
const TIMES = [6.6, 10.0, 13.8], REP = 3, res = { renderer: 'three.js r170 · headless Chromium (WebGL backend: see webglRenderer)', cpu: execSync('nproc').toString().trim() + ' vCPU', runs: [] };
const rssTree = pid => { try { const all = execSync('ps -eo pid,ppid,rss --no-headers').toString().trim().split('\n').map(l => l.trim().split(/\s+/).map(Number)); const kids = p => all.filter(r => r[1] === p).flatMap(r => [r, ...kids(r[0])]); const me = all.filter(r => r[0] === pid); return [...me, ...kids(pid)].reduce((s, r) => s + r[2], 0) / 1024; } catch { return null; } };
for (const size of sizesArg.split(',')) for (const st of stylesArg.split(',')) {
  const [w, h] = size.split('x').map(Number), t0 = Date.now(); const r = await openDemo(path.resolve(ep), { w, h, q: `view=bench&style=${st}` }); const page = r.page || r; const openMs = Date.now() - t0;
  const info0 = await page.evaluate(() => { const gl = document.querySelector('#stage canvas').getContext('webgl2'), x = gl.getExtension('WEBGL_debug_renderer_info');
    return { setupMs: window.BENCH.setupMs, tris: window.BENCH.tris, calls: window.BENCH.calls, charTris: window.BENCH.charTris, gpu: x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) }; });
  res.webglRenderer = info0.gpu;   // the ACTUAL backend (SwiftShader here; the GPU's name on a local machine)
  const frames = [];
  for (const t of TIMES) for (let k = 0; k < REP; k++) frames.push([t, await page.evaluate(t => { const c = document.querySelector('#stage canvas'), gl = c.getContext('webgl2'); const s = performance.now(); window.render(t); const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return +(performance.now() - s).toFixed(1); }, t)]);
  const mem = await page.evaluate(() => ({ jsHeapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null }));
  const chromeRss = () => { try { return execSync("ps -eo rss,comm --no-headers | grep -i chrom | awk '{s+=$1} END {print s}'").toString().trim() / 1024; } catch { return null; } };
  const per = t => { const v = frames.filter(f => f[0] === t).map(f => f[1]).slice(1); return +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1); };
  const row = { style: st, size, openMs, setupMs: info0.setupMs, sceneTris: info0.tris, sceneMeshes: info0.calls, ms: Object.fromEntries(TIMES.map(t => [t, per(t)])), msMeanHeavy: +(TIMES.map(per).reduce((a, b) => a + b, 0) / TIMES.length).toFixed(1), browserRssMB: +(+chromeRss()).toFixed(0), charTris: info0.charTris, ...mem };
  res.runs.push(row); console.log(JSON.stringify(row));
  if (r.browser) await r.browser.close();
}
fs.writeFileSync(out, JSON.stringify(res, null, 1)); if (closeServer) closeServer(); process.exit(0);
