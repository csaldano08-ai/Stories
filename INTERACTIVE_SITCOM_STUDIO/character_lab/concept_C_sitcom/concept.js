// CONCEPT C — ANIMATED SITCOM (ref. Sci-Fi Sitcom Toon). Canvas2D vector cartoon: flat fills, hard shadow shapes,
// one ink colour #1b1422 at a constant 8 px (1920 tall) with line boil (3 drawings cycled at 12 fps), caricatured
// proportions (big egg head, tiny feet), huge magnified eyes in round glasses, mobile brows, articulated mouth with
// teeth and tongue. Every frame is drawn from the projected 3D skeleton (toon2d.js / puppet2d.js): rotation,
// close-ups and the rig are real, not pre-drawn pictures. Original design (no existing show's characters).
import { makeProjector, makePen } from '../shared/animation/toon2d.js';
import { drawMatteo } from '../shared/animation/puppet2d.js';
import { V } from '../shared/animation/rig.js';

export const INFO = { id: 'C', name: 'Animated Sitcom', kind: '2d', bg: '#f1e3c6',
  tech: 'Canvas2D vector · projected shared 3D skeleton · constant 8 px boiling ink · hard shadow shapes · parametric mouth/lids/brows · depth-sorted parts' };
export function style(k) {
  return { k, ink: '#1b1422', lw: 8 * k, boil: 1.7 * k, shadeK: .26, font: 'Arial Black, sans-serif', pimples: 16, blushLines: true,
    body: { w: 1.0, thigh: [.95, .78], shin: .58, arm: [.74, .64, .52] },
    head: { rx: 2.35, ry: 2.55, rz: 2.15, jawY: -1.35, eyeX: .82, eyeY: .35, eyeR: [.62, .7], glass: [.82, .84], brow: { x: .86, y: 1.2, len: 1.1, arch: .2 }, browW: 1.5,
      mouthY: -1.05, mouthS: 1.45, noseY: -.3, noseR: [.55, .42, .45], hairN: 30, hairEl: [0.55, 1.35], hairR: [.55, .9], wild: .35 },
    col: { skin: '#e9b48a', skinD: '#c98f66', lid: '#dfa77d', nose: '#ec9f85', noseD: '#c97e66', hair: '#4b3424', hairHi: '#6a4a33', top: '#6f8f5a', topD: '#56704a', cuff: '#56704a',
      pants: '#3b3247', pantsD: '#2a2335', shoe: '#f4f1ea', shoeD: '#cfc8b8', sole: '#ff4f9a', headset: '#2a2a32', ink2: '#16161c', string: '#f4f1ea',
      frame: '#3a2a20', iris: '#6b5236', mouth: '#4a1a2a', tongue: '#e8637a', pimple: '#d24a47', bag: 'rgba(120,70,110,.55)', blush: '#ef6a7a', blushInk: '#b8384e',
      sweat: '#9fe0ff', stink: '#b8f03c', heart: '#ff4f9a', q: '#b8f03c', vein: '#e0303a', dust: '#ff9d2e' },
    frameShape: (c, g) => { c.ellipse(0, 0, g[0], g[1], 0, 0, 7); },
    emblem: c => { c.save(); c.fillStyle = '#b8f03c'; c.strokeStyle = '#1b1422'; c.lineWidth = .08; c.beginPath(); c.moveTo(-.9, .5); c.lineTo(.9, .5); c.lineTo(.6, -.5); c.lineTo(-.6, -.5); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#1b1422'; c.font = '900 .62px Arial Black, sans-serif'; c.textAlign = 'center'; c.scale(1, -1); c.fillText('1v9', 0, .2); c.restore();
      c.fillStyle = '#ff9d2e'; [[1.1, -.3, .22], [-1.2, -.8, .16], [.4, -1.0, .12]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); },
  };
}
export async function create(cv, { W, H, SS }) {
  const ctx = cv.getContext('2d'), CW = cv.width, CH = cv.height, k = CH / 1920;
  const pr = makeProjector(CW, CH), st = style(k), pen = makePen(ctx, st);
  return { draw(v, S, t) {
    pen.boil = Math.floor(t * 12) % 3;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#f1e3c6'; ctx.fillRect(0, 0, CW, CH);                       // flat sky band
    pr.frame(v.cam, v.yaw);
    const g = pr.P(V(0, 0, 0)); ctx.fillStyle = '#a7c3b1'; ctx.fillRect(0, g.y, CW, CH - g.y);   // floor band
    ctx.strokeStyle = st.ink; ctx.lineWidth = st.lw * .6; ctx.beginPath(); ctx.moveTo(0, g.y); ctx.lineTo(CW, g.y); ctx.stroke();
    ctx.fillStyle = 'rgba(27,20,34,.18)'; ctx.beginPath(); ctx.ellipse(g.x, g.y + 4 * k, 3.4 * g.s, .5 * g.s, 0, 0, 7); ctx.fill();
    drawMatteo(pen, pr, S, st, t);
    if (v.rig) drawRig(ctx, pr, S, k);
  } };
}
export function drawRig(ctx, pr, S, k) {   // the shared skeleton, projected (same joints as the 3D concepts)
  const L = (a, b) => { const p = pr.P(a), q = pr.P(b); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); };
  const J = (a, c) => { const p = pr.P(a); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p.x, p.y, 9 * k, 0, 7); ctx.fill(); };
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 4 * k;
  L(S.pelvis.p, S.chest.p); L(S.chest.p, S.neck.p); L(S.neck.p, S.head.p);
  for (const s of ['L', 'R']) { const A = S.arm[s], G = S.leg[s]; L(S.chest.p, A.sh); L(A.sh, A.el); L(A.el, A.wr); L(S.pelvis.p, G.hip); L(G.hip, G.kn); L(G.kn, G.an); [A.sh, A.el, G.hip, G.kn].forEach(p => J(p, '#ff3355')); J(A.wr, '#ffc83d'); J(G.an, '#ffc83d'); }
  [S.pelvis.p, S.chest.p, S.neck.p, S.head.p].forEach(p => J(p, '#ff3355')); ctx.restore();
}
