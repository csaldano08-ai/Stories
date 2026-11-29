// CONCEPT E — COMIC PUPPET 2.5D (ref. Comic History Cartoon ✦). The style builds puppets from image-generated part
// sheets; NO image generator is available here (core/image/gen_image.py --check → "codex not found"), so the parts
// are drawn in code — a declared adaptation. What the style asks is kept: separate cut-paper parts pinned at the
// joints (brass pins), a cream card edge on every part, each part casting its own shadow onto the layer below,
// marked ink outlines, printed halftone in the shade, exaggerated comic proportions (huge jaw and nose, tiny
// legs), poses held on twos. Expressions are made by moving face parts on ONE head (no head swaps).
import { makeProjector, makePen } from '../shared/animation/toon2d.js';
import { drawMatteo } from '../shared/animation/puppet2d.js';
import { V } from '../shared/animation/rig.js';
import { drawRig } from '../concept_C_sitcom/concept.js';

export const INFO = { id: 'E', name: 'Comic Puppet 2.5D', kind: '2d', bg: '#F1E8D2',
  tech: 'Canvas2D cut-paper puppet · projected shared 3D skeleton · card edge + per-part cast shadow · halftone shade · brass joint pins · parametric face parts' };
export function style(k) {
  return { k, ink: '#2B2219', lw: 4.2 * k, boil: 0, shadeK: .3, halftone: true, pins: true, font: 'Georgia, serif', pimples: 20,
    card: '#F7EED9', cardW: 15 * k, cast: 'rgba(30,18,6,.38)', castBlur: 14 * k, castX: 7 * k, castY: 10 * k,
    body: { w: 1.1, thigh: [.92, .74], shin: .55, arm: [.72, .62, .5] },
    head: { rx: 2.25, ry: 2.35, rz: 2.0, jawY: -1.55, eyeX: .78, eyeY: .55, eyeR: [.46, .5], glass: [.74, .62], brow: { x: .82, y: 1.25, len: 1.2, arch: .1 }, browW: 2.4,
      mouthY: -1.0, mouthS: 1.65, noseY: -.15, noseR: [.7, .62, .55], hairN: 26, hairEl: [0.55, 1.35], hairR: [.5, .8], wild: .55 },
    col: { skin: '#f0c09a', skinD: '#d19a72', lid: '#e6b28c', nose: '#ef9d86', noseD: '#c9765f', hair: '#4a2f1e', hairHi: '#5e3d28', top: '#6E93D6', topD: '#5674ad', cuff: '#5674ad',
      pants: '#5D6672', pantsD: '#454c56', shoe: '#F1E8D2', shoeD: '#cfc3a6', sole: '#C8463A', headset: '#33302c', ink2: '#1f1c19', string: '#F1E8D2',
      frame: '#2B2219', iris: '#5a6b3a', mouth: '#5a1f1c', tongue: '#d5675c', pimple: '#C8463A', bag: 'rgba(110,70,60,.55)', blush: '#C8463A', blushInk: '#8f2a22',
      sweat: '#A6CCD3', stink: '#8a9a3a', heart: '#C8463A', q: '#D9B158', vein: '#C8463A', dust: '#e0912e' },
    frameShape: (c, g) => { const w = g[0], h = g[1], r = .22; c.moveTo(-w + r, -h); c.lineTo(w - r, -h); c.quadraticCurveTo(w, -h, w, -h + r); c.lineTo(w, h - r); c.quadraticCurveTo(w, h, w - r, h); c.lineTo(-w + r, h); c.quadraticCurveTo(-w, h, -w, h - r); c.lineTo(-w, -h + r); c.quadraticCurveTo(-w, -h, -w + r, -h); c.closePath(); },
    emblem: c => { c.save(); c.fillStyle = '#F1E8D2'; c.strokeStyle = '#2B2219'; c.lineWidth = .07; c.beginPath(); c.arc(0, 0, .85, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#C8463A'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .3 : .7; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.restore();
      c.fillStyle = '#e0912e'; [[1.2, -.5, .2], [-1.1, -.9, .17]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); },
  };
}
function paper(ctx, W, H, k) {   // printed paper table: warm cream with fibres and a faint grid
  ctx.fillStyle = '#F1E8D2'; ctx.fillRect(0, 0, W, H);
  let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  ctx.strokeStyle = 'rgba(120,96,60,.08)'; ctx.lineWidth = 1 * k; for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, a = r() * 6.28, l = (8 + r() * 26) * k; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
}
export async function create(cv) {
  const ctx = cv.getContext('2d'), CW = cv.width, CH = cv.height, k = CH / 1920;
  const pr = makeProjector(CW, CH), st = style(k), pen = makePen(ctx, st);
  return { draw(v, S, t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); paper(ctx, CW, CH, k);
    pr.frame(v.cam, v.yaw); const g = pr.P(V(0, 0, 0));
    ctx.fillStyle = '#7B6A57'; ctx.fillRect(0, g.y, CW, CH - g.y); ctx.fillStyle = 'rgba(30,18,6,.25)'; ctx.beginPath(); ctx.ellipse(g.x + 8 * k, g.y + 6 * k, 3.4 * g.s, .45 * g.s, 0, 0, 7); ctx.fill();
    drawMatteo(pen, pr, S, st, Math.floor(t * 12) / 12);   // poses held on twos
    if (v.rig) drawRig(ctx, pr, S, k);
  } };
}
