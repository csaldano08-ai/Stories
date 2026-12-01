// atlas.js — paints the cast texture atlas (2048², 4 outfit slots) per style. The same UV layout serves every 3D
// style; only the painting technique changes: A = painted PS2 detail (baked folds, seams, painted face), B = smooth
// ivory faceless, C = flat inks with drawn seams and ink face, E = CRIME TRACE matte fabric + minimal graphic face.
import * as THREE from 'three';
import { ATLAS, rectOf, OUTFITS } from './body.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const shade = (hex, k) => { const c = new THREE.Color(hex); if (k > 0) c.lerp(new THREE.Color('#ffffff'), k); else c.lerp(new THREE.Color('#000000'), -k); return '#' + c.getHexString(); };

export function paintAtlas(style, cast = ['detective', 'clerk']) {
  const cv = document.createElement('canvas'); cv.width = cv.height = ATLAS; const g = cv.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, ATLAS, ATLAS);
  cast.forEach((name, slot) => paintOutfit(g, style, OUTFITS[name], slot));
  return cv;
}
function fill(g, r, c) { g.fillStyle = c; g.fillRect(r[0], r[1], r[2], r[3]); }
function noise(g, r, amt, seed, size = 2, dark = true) { const R = rng(seed); for (let i = 0; i < r[2] * r[3] / 6; i++) { g.fillStyle = `rgba(${dark ? 0 : 255},${dark ? 0 : 255},${dark ? 0 : 255},${amt * R()})`; g.fillRect(r[0] + R() * r[2], r[1] + R() * r[3], size, size); } }
function twill(g, r, col, a) { g.save(); g.beginPath(); g.rect(...r); g.clip(); g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = 1; for (let k = -r[3]; k < r[2]; k += 4) { g.beginPath(); g.moveTo(r[0] + k, r[1] + r[3]); g.lineTo(r[0] + k + r[3], r[1]); g.stroke(); } g.restore(); }
// map (u around, v up) in a rect to canvas px
const at = (r, u, v) => [r[0] + u * r[2], r[1] + (1 - v) * r[3]];

function paintOutfit(g, style, O, slot) {
  const R = n => rectOf(n, slot), J = R('jacket'), T = R('trousers'), HD = R('head');
  const ink = style === 'C', ps2 = style === 'A', ivory = style === 'B';
  const jc = ink ? O.jacket : O.jacket, skin = ivory ? '#e9e1d2' : O.skin;
  // —— jacket ——
  fill(g, J, jc);
  if (ps2) { // baked folds: vertical gradients at the sides, horizontal creases at the waist and elbows
    for (let k = 0; k < 2; k++) { const u0 = k ? .5 : 0, gr = g.createLinearGradient(...at(J, u0, 0), ...at(J, u0 + .5, 0)); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(.5, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = gr; g.fillRect(J[0] + u0 * J[2], J[1], J[2] / 2, J[3]); }
    noise(g, J, .25, 11 + slot, 2); twill(g, J, '#000', .08);
  } else if (!ink) { noise(g, J, ivory ? .04 : .09, 11 + slot, 2); twill(g, J, '#000', ivory ? .02 : .05); }
  // shirt V + tie at the front (u = .25), y from the button point (v≈.42) to the collar
  const vBot = (.615 - O.jacketLen) / (.858 - O.jacketLen), vTop = 1;
  g.fillStyle = O.shirt; g.beginPath(); g.moveTo(...at(J, .25, vBot)); g.lineTo(...at(J, .25 + .085, vTop)); g.lineTo(...at(J, .25 - .085, vTop)); g.closePath(); g.fill();
  if (O.tie) { g.fillStyle = O.tie; g.beginPath(); g.moveTo(...at(J, .25, vBot - .02)); g.lineTo(...at(J, .25 + .014, vBot + .05)); g.lineTo(...at(J, .25 + .009, vTop)); g.lineTo(...at(J, .25 - .009, vTop)); g.lineTo(...at(J, .25 - .014, vBot + .05)); g.closePath(); g.fill(); }
  // lapel edges, buttons, pockets, seams
  const line = ink ? 'rgba(10,12,14,.9)' : ps2 ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.22)', lw = ink ? 3 : ps2 ? 2 : 1.5;
  g.strokeStyle = line; g.lineWidth = lw; g.beginPath(); g.moveTo(...at(J, .25, vBot)); g.lineTo(...at(J, .25 + .1, vTop)); g.moveTo(...at(J, .25, vBot)); g.lineTo(...at(J, .25 - .1, vTop)); g.stroke();
  g.beginPath(); g.moveTo(...at(J, .25, 0)); g.lineTo(...at(J, .25, vBot)); g.stroke();                       // front opening
  g.fillStyle = shade(jc, -.5); for (const vb of [vBot - .03, vBot - .16]) { const [x, y] = at(J, .258, vb); g.beginPath(); g.arc(x, y, ps2 ? 5 : 4, 0, 7); g.fill(); if (ps2) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 2, y - 3, 2, 2); g.fillStyle = shade(jc, -.5); } }
  for (const u of [.17, .33]) { const [x, y] = at(J, u, .2); g.strokeRect(x - 26, y - 6, 52, 12); }                // pocket flaps
  for (const u of [0, .5]) { g.beginPath(); g.moveTo(...at(J, u, 0)); g.lineTo(...at(J, u, 1)); g.stroke(); }     // side seams
  if (O.kind === 'female') { g.strokeStyle = shade(jc, -.35); g.lineWidth = 6; g.beginPath(); g.moveTo(...at(J, 0, .34)); g.lineTo(...at(J, 1, .34)); g.stroke(); }   // belt
  // —— trousers ——
  fill(g, T, O.trousers); if (!ink) { noise(g, T, ps2 ? .2 : .07, 21 + slot); if (ps2) twill(g, T, '#000', .07); }
  g.strokeStyle = ink ? 'rgba(10,12,14,.85)' : 'rgba(0,0,0,.25)'; g.lineWidth = lw; g.beginPath(); g.moveTo(...at(T, .25, 0)); g.lineTo(...at(T, .25, 1)); g.stroke();   // front crease
  if (ps2) { g.fillStyle = 'rgba(0,0,0,.25)'; for (const v of [.48, .52, .56]) g.fillRect(T[0], at(T, 0, v)[1], T[2], 3); }   // knee folds
  // —— skin, hands, ears ——
  for (const n of ['skin', 'hand']) { fill(g, R(n), skin); if (ps2) noise(g, R(n), .12, 31); }
  // —— head (skin + face) ——
  fill(g, HD, skin); if (ps2) { const gr = g.createLinearGradient(HD[0], HD[1], HD[0], HD[1] + HD[3]); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(...HD); }
  const K = HD[2] / 256, Cx = HD[0] + .25 * HD[2], Cy = HD[1] + .6 * HD[3], fx = u => Cx + (u - .25) * 256, fy = v => Cy + (.4 - v) * 256;   // features authored on a 256 px head, scaled ×K around the face centre (u = .25)
  g.save(); g.translate(Cx, Cy); g.scale(K, K); g.translate(-Cx, -Cy);
  if (!ivory) {
    const eye = (side) => { const u = .25 + side * .045, v = .505;
      if (ps2) { g.fillStyle = '#f2ece0'; g.beginPath(); g.ellipse(fx(u), fy(v), 6, 3.2, 0, 0, 7); g.fill(); g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(fx(u), fy(v), 2.6, 0, 7); g.fill(); g.fillStyle = '#000'; g.fillRect(fx(u) - 1, fy(v) - 1, 2, 2);
        g.strokeStyle = 'rgba(40,25,20,.8)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(fx(u), fy(v), 6.5, 3.6, 0, Math.PI, 2 * Math.PI); g.stroke(); }
      else if (ink) { g.strokeStyle = '#121416'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(fx(u) - 6, fy(v)); g.quadraticCurveTo(fx(u), fy(v) - 3, fx(u) + 6, fy(v)); g.stroke(); g.fillStyle = '#121416'; g.beginPath(); g.arc(fx(u), fy(v) + .5, 1.8, 0, 7); g.fill(); }
      else { g.fillStyle = 'rgba(40,30,28,.55)'; g.beginPath(); g.ellipse(fx(u), fy(v), 5.5, 1.7, 0, 0, 7); g.fill(); }   // E: a single soft lid line, no eyeball
      const bu = .25 + side * .046, bv = .575; g.strokeStyle = ink ? '#121416' : shade(O.hair, ps2 ? 0 : .1); g.lineWidth = ink ? 2.6 : ps2 ? 2.6 : 2.2; g.beginPath(); g.moveTo(fx(bu) - 7, fy(bv) + side * 0); g.quadraticCurveTo(fx(bu), fy(bv) - 2.5, fx(bu) + 7, fy(bv) + 1); g.stroke(); };
    eye(1); eye(-1);
    g.strokeStyle = ink ? '#121416' : ps2 ? 'rgba(120,60,55,.8)' : 'rgba(90,50,45,.45)'; g.lineWidth = ps2 ? 2.5 : 1.8; g.beginPath(); g.moveTo(fx(.25) - 7, fy(.2)); g.quadraticCurveTo(fx(.25), fy(.195), fx(.25) + 7, fy(.2)); g.stroke();   // mouth
    if (ps2) { g.fillStyle = 'rgba(90,50,40,.25)'; g.beginPath(); g.ellipse(fx(.25), fy(.36), 4, 6, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(200,90,80,.12)'; for (const s of [1, -1]) { g.beginPath(); g.arc(fx(.25 + s * .07), fy(.33), 9, 0, 7); g.fill(); } }
    if (ink) { g.strokeStyle = '#121416'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(fx(.25) + 1, fy(.48)); g.lineTo(fx(.25) + 3, fy(.36)); g.lineTo(fx(.25) - 2, fy(.35)); g.stroke(); }
    if (!ink && !ps2) { g.fillStyle = 'rgba(70,45,40,.10)'; for (const s of [1, -1]) { g.beginPath(); g.ellipse(fx(.25 + s * .045), fy(.5), 10, 6, 0, 0, 7); g.fill(); } }   // E: soft socket shading
    if (O.kind === 'male' && ps2) { g.fillStyle = 'rgba(40,30,25,.10)'; g.fillRect(fx(.15), fy(.28), fx(.35) - fx(.15), fy(0) - fy(.28)); }   // stubble shadow
  }
  g.restore();
  // —— hair, shoes, shirt, tie, lapel, sole ——
  const HR = R('hair'); fill(g, HR, O.hair); if (!ink) { const Rr = rng(41 + slot); g.strokeStyle = shade(O.hair, ps2 ? .25 : .06); g.globalAlpha = ps2 ? 1 : .5; g.lineWidth = 1; for (let i = 0; i < (ps2 ? 70 : 30); i++) { const x = HR[0] + Rr() * HR[2]; g.beginPath(); g.moveTo(x, HR[1] + HR[3]); g.lineTo(x + 6, HR[1]); g.stroke(); } g.globalAlpha = 1; }
  fill(g, R('shoes'), O.shoes); if (ps2) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(R('shoes')[0], R('shoes')[1] + 10, 64, 6); }
  fill(g, R('sole'), shade(O.shoes, -.4)); fill(g, R('shirt'), O.shirt); fill(g, R('tie'), O.tie || O.shirt); fill(g, R('lapel'), shade(jc, ps2 ? -.12 : -.06));
  if (ink) { g.strokeStyle = '#121416'; g.lineWidth = 3; for (const n of ['lapel', 'tie']) g.strokeRect(...R(n)); }
}

export function atlasTexture(style, cast) { const t = new THREE.CanvasTexture(paintAtlas(style, cast)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (style === 'A') { t.magFilter = THREE.NearestFilter; t.generateMipmaps = true; } return t; }
