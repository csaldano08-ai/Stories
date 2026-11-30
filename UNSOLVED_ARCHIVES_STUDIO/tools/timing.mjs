// timing.mjs — print the film's real timeline (line starts/ends, scene marks, total) from the page
import path from 'path';
const { openDemo } = await import(path.join(process.env.LIB, 'core/render/page.mjs'));
const r = await openDemo(path.resolve(process.argv[2]), { w: 270, h: 480, q: process.argv[3] || '' }); const page = r.page || r;
const T = await page.evaluate(() => window.TIMING); const out = { END: +T.END.toFixed(2), S1e: +T.S1e.toFixed(2), S2: T.S2, S3: T.S3, S4: T.S4, S5: T.S5, S6: T.S6, lines: Object.fromEntries(Object.entries(T.ln).map(([k, v]) => [k, [+v.t.toFixed(2), +v.e.toFixed(2)]])) };
console.log(JSON.stringify(out)); await (r.browser ? r.browser.close() : page.close()); process.exit(0);
