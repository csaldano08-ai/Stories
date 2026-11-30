// Evaluate a JS expression inside an app page and print the JSON result (geometry probes, dry-run checks).
//   cd ~/lemo-opuscar && node /home/user/Stories/Paco-Milo-Studio/tools/probe.mjs 'app=episodes/ep03/preview' 'expr'
import path from 'path';
const LIB = process.env.LIB || path.join(process.env.HOME, 'lemo-opuscar');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const [q, expr] = process.argv.slice(2);
const { browser, page } = await openDemo('/home/user/Stories/Paco-Milo-Studio', { w: 216, h: 384, q });
const r = await page.evaluate(e => { try { return JSON.stringify(eval(e)); } catch (err) { return 'ERR ' + err.message; } }, expr);
console.log(r); await browser.close(); closeServer(); process.exit(0);
