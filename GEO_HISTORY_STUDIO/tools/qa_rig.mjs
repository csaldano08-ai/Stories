// qa_rig.mjs — run window.QA_RIG() (every character pose of the film, no rendering) and print the IK clamp spans
// usage: node tools/qa_rig.mjs <episode dir>   (needs $LIB)
import path from 'path';
const { openDemo } = await import(path.join(process.env.LIB || '/root/lemo-opuscar', 'core/render/page.mjs'));
const r = await openDemo(process.argv[2], { w: 1080, h: 1920 }); const page = r.page || r;
console.log(JSON.stringify(await page.evaluate(() => ({ rig: window.QA_RIG(), info: window.QA_INFO() })), null, 1));
process.exit(0);
