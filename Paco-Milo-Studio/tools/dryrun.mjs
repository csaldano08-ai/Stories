// Dry run: call render(t) for every frame without drawing (?dry=1), to catch script errors in minutes instead of
// an hour into a render.   node tools/dryrun.mjs <app> <dur> [fps]   (run with LIB set; default ~/lemo-opuscar)
import path from 'path';
const LIB = process.env.LIB || path.join(process.env.HOME, 'lemo-opuscar');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const [app = 'episodes/ep01', dur = '44.6', fps = '30'] = process.argv.slice(2);
const here = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { browser, page } = await openDemo(here, { w: 540, h: 960, q: `app=${app}&dry=1` });
const res = await page.evaluate(([D, F]) => {
  const bad = []; const N = Math.round(D * F);
  for (let f = 0; f < N; f++) { try { window.render(f / F); } catch (e) { bad.push(`${(f / F).toFixed(3)}s: ${e.message}`); if (bad.length > 20) break; } }
  return { N, bad };
}, [+dur, +fps]);
console.log(`dry run ${app}: ${res.N} frames, ${res.bad.length} errors`); res.bad.forEach(b => console.log('  ' + b));
await browser.close(); closeServer(); process.exit(res.bad.length ? 1 : 0);
