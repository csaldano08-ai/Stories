// main.js — entry: ?mode=sheet&page=… (model sheets), ?mode=test&id=… (rig tests), default = the film
import * as T from './toon.js';
const Q = new URLSearchParams(location.search), MODE = Q.get('mode') || 'film';
const cv = document.getElementById('c');
const CW = innerWidth, CH = innerHeight;
cv.width = CW; cv.height = CH; cv.style.width = CW + 'px'; cv.style.height = CH + 'px';
T.init(cv);
await document.fonts.ready;
for (const f of ['46px Limelight', '20px "IM Fell English SC"', '40px Shrikhand']) await document.fonts.load(f);
let draw = () => {};
if (MODE === 'sheet') { const M = await import('./sheet.js'); draw = t => M.sheet(Q.get('page') || 'magician', T.g, CW, CH, t); window.DUR = 1; }
if (MODE === 'test') { const M = await import('./tests.js'); const id = Q.get('id') || 'walk'; draw = t => M.test(id, T.g, CW, CH, t); window.DUR = M.DURS[id]; }
if (MODE === 'film') { const M = await import('./film_main.js'); await M.init(cv); draw = M.draw; window.DUR = M.DUR; window.EV = M.EV; window.TEXTS = M.TEXTS; }
window.render = t => draw(t);
const RG = await import('./rig.js'); window.QA = RG.QA;
window.READY = true;
