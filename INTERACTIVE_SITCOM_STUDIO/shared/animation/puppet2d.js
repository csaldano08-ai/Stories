// puppet2d.js — Matteo drawn in 2.5D on the solved skeleton (see toon2d.js). One function, two very different
// looks driven by a STYLE object (C: sitcom boil line + hard shadow shapes; E: paper puppet cards with pins,
// card edges, cast shadows and halftone). Proportions and face design also come from the style.
import * as THREE from 'three';
import { V, BODY } from './rig.js';
import { handFrame } from './body3d.js';
import { mouthRing, browCurve } from './headkit.js';
import { projEllipsoid, planeXf } from './toon2d.js';
import { mulberry } from './util.js';

const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const ax = (q, v, k) => v.clone().applyQuaternion(q).multiplyScalar(k);

export function drawMatteo(pen, pr, S, st, t = 0) {
  const ctx = pen.ctx, C = st.col, K = st.k, parts = [];
  const add = (z, fn) => parts.push({ z, fn });
  const shadeFn = (pts, dx, dy, col) => () => { ctx.fillStyle = col; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0] - dx, p[1] - dy) : ctx.moveTo(p[0] - dx, p[1] - dy)); ctx.closePath(); ctx.fillStyle = st._base; ctx.fill();
    if (st.halftone) { ctx.save(); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0] - dx, p[1] - dy) : ctx.moveTo(p[0] - dx, p[1] - dy)); ctx.closePath(); ctx.rect(ctx.canvas.width, 0, -ctx.canvas.width, ctx.canvas.height); ctx.clip('evenodd');
      ctx.fillStyle = 'rgba(43,34,25,.28)'; const g = 9 * K; for (let y = 0; y < ctx.canvas.height; y += g) for (let x = (y / g % 2) * g / 2; x < ctx.canvas.width; x += g) { ctx.beginPath(); ctx.arc(x, y, 1.9 * K, 0, 7); ctx.fill(); } ctx.restore(); } };
  // a shaded volume (ellipse) — hard shadow crescent toward the lower right
  function blob(e, fill, shade, o = {}) { const pts = pen.ellPts(e, 44); st._base = fill; const k = Math.min(e.rx, e.ry) * (st.shadeK || .22);
    pen.poly(pts, fill, { ...o, shade: shade ? shadeFn(pts, -k * .9, -k * .7, shade) : null }); }
  function limb(a, b, ra, rb, fill, shade, o = {}) { const pts = pen.capsule(a, b, ra, rb); st._base = fill; const k = Math.min(ra, rb) * .45; pen.poly(pts, fill, { ...o, shade: shade ? shadeFn(pts, -k, -k * .4, shade) : null }); }
  const E3 = (c, q, r) => projEllipsoid(pr, c, [ax(q, X, r[0]), ax(q, Y, r[1]), ax(q, Z, r[2])]);
  const pin = p => { if (!st.pins) return; const q = pr.P(p); ctx.save(); ctx.fillStyle = '#D9B158'; ctx.strokeStyle = st.ink; ctx.lineWidth = 1.6 * K; ctx.beginPath(); ctx.arc(q.x, q.y, 5 * K, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(q.x - 1.5 * K, q.y - 1.5 * K, 1.6 * K, 0, 7); ctx.fill(); ctx.restore(); };
  const B = st.body;

  // —— legs and feet ——
  for (const s of ['L', 'R']) { const L = S.leg[s]; const h = pr.P(L.hip), k = pr.P(L.kn), a = pr.P(L.an);
    add((h.z + k.z) / 2, () => { limb(h, k, B.thigh[0] * h.s, B.thigh[1] * k.s, C.pants, C.pantsD); pin(L.kn); });
    add((k.z + a.z) / 2 - .01, () => { limb(k, a, B.thigh[1] * k.s, B.shin * a.s, C.pants, C.pantsD); pin(L.an); });
    const fq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, L.yaw || 0, 0)); const fc = L.an.clone().add(ax(fq, Z, .55)).add(V(0, -.2, 0));
    add(pr.P(fc).z - .02, () => { blob(E3(fc, fq, [.8, .48, 1.4]), C.shoe, C.shoeD); const so = E3(fc.clone().add(V(0, -.33, 0)), fq, [.85, .16, 1.5]); blob(so, C.sole, null); }); }
  // —— torso ——
  const pel = S.pelvis.p, q1 = S.chest.q1, q2 = S.chest.q;
  add(pr.P(pel).z + .8, () => { blob(E3(pel.clone().add(ax(S.pelvis.q, Y, -.1)), S.pelvis.q, [2.4 * B.w, 1.35, 1.95 * B.w]), C.pants, C.pantsD); pin(S.leg.L.hip); pin(S.leg.R.hip); });
  const bc = pel.clone().add(ax(q1, V(0, 1.75, .3), 1));
  add(pr.P(bc).z - .3, () => {
    blob(E3(pel.clone().add(ax(q1, V(0, .78, .25), 1)), q1, [2.45 * B.w, .42, 2.35 * B.w]), C.skin, C.skinD);   // belly showing under the short hoodie
    blob(E3(bc, q1, [2.75 * B.w, 2.3, 2.5 * B.w]), C.top, C.topD);
    // emblem + stains on the hoodie front (decals on the belly's tangent plane)
    const n = ax(q1, Z, 1), fc = bc.clone().add(ax(q1, V(0, .35, 2.45 * B.w), 1)); if (n.dot(pr.toCam(fc)) > .15) {
      ctx.save(); ctx.setTransform(...planeXf(pr, fc, ax(q1, X, 1), ax(q1, Y, 1))); st.emblem(ctx); ctx.restore(); } });
  const cc = S.chest.p.clone().add(ax(q2, V(0, .2, 0), 1));
  add(pr.P(cc).z - .2, () => { blob(E3(cc, q2, [2.85 * B.w, 1.45, 2.05 * B.w]), C.top, C.topD);
    // drawstrings
    const n = ax(q2, Z, 1); if (n.dot(pr.toCam(cc)) > .2) for (const s of [-1, 1]) { const a = pr.P(cc.clone().add(ax(q2, V(s * .45, .7, 1.9), 1))), b = pr.P(cc.clone().add(ax(q2, V(s * .5, -.6, 2.05), 1))); ctx.strokeStyle = st.ink; ctx.lineWidth = st.lw * .5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.fillStyle = C.string; ctx.beginPath(); ctx.arc(b.x, b.y, 4 * K, 0, 7); ctx.fill(); ctx.stroke(); } });
  // headset resting on the shoulders: two ear cups under the jaw (the band is hidden by the hood)
  for (const s of [-1, 1]) { const cp = S.chest.p.clone().add(ax(q2, V(s * 1.55, 1.0, .45), 1)); add(pr.P(cp).z - .1, () => blob(E3(cp, q2, [.28, .6, .6]), C.headset, C.ink2)); }
  // neck
  add(pr.P(S.neck.p).z + .4, () => { const a = pr.P(S.neck.p.clone().add(ax(q2, Y, -.2))), b = pr.P(S.neck.p.clone().add(ax(S.head.q, Y, 1.0))); limb(a, b, .95 * a.s, .9 * b.s, C.skin, C.skinD); });
  // —— arms and hands ——
  for (const s of ['L', 'R']) { const A = S.arm[s], sg = s === 'L' ? 1 : -1; const sh = pr.P(A.sh), el = pr.P(A.el), wr = pr.P(A.wr);
    add((sh.z + el.z) / 2 - .05, () => { limb(sh, el, B.arm[0] * sh.s, B.arm[1] * el.s, C.top, C.topD); pin(A.el); });
    add((el.z + wr.z) / 2 - .06, () => { limb(el, wr, B.arm[1] * el.s, B.arm[2] * wr.s, C.top, C.topD); const cf = pr.P(A.wr.clone().lerp(A.el, .08)); blob({ x: cf.x, y: cf.y, rx: B.arm[2] * 1.05 * cf.s, ry: B.arm[2] * .7 * cf.s, rot: Math.atan2(wr.y - el.y, wr.x - el.x) + Math.PI / 2 }, C.cuff, null); pin(A.wr); });
    const hf = handFrame(A, s, q2); const hq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hf.x.clone().multiplyScalar(sg), hf.y, hf.z));
    const pc = A.wr.clone().add(hf.y.clone().multiplyScalar(-.55));
    add(pr.P(pc).z - .08, () => {
      const g = A.grip; const fing = [];
      [-.3, 0, .3].forEach(x => { let p = pc.clone().add(hf.x.clone().multiplyScalar(x * sg)).add(hf.y.clone().multiplyScalar(-.4));
        let d = hf.y.clone().negate().applyAxisAngle(hf.x, -g * 1.25 * sg * 0 + 0); d = hf.y.clone().negate().multiplyScalar(Math.cos(g * 1.25)).add(hf.z.clone().multiplyScalar(Math.sin(g * 1.25)));
        const m = p.clone().addScaledVector(d, .4); let d2 = hf.y.clone().negate().multiplyScalar(Math.cos(g * 2.6)).add(hf.z.clone().multiplyScalar(Math.sin(g * 2.6))); const e = m.clone().addScaledVector(d2, .32); fing.push([p, m, e]); });
      const tb = pc.clone().add(hf.x.clone().multiplyScalar(.45 * sg)).add(hf.y.clone().multiplyScalar(.15)), td = hf.x.clone().multiplyScalar(.6 * sg).add(hf.y.clone().multiplyScalar(-.5)).add(hf.z.clone().multiplyScalar(.3 + g * .5)).normalize(), te = tb.clone().addScaledVector(td, .55);
      const draws = []; const pz = pr.P(pc).z;
      fing.forEach(([p, m, e]) => { const z = pr.P(m).z; draws.push([z, () => { const a = pr.P(p), b = pr.P(m), c = pr.P(e); limb(a, b, .16 * a.s, .15 * b.s, C.skin, null, { noCard: true }); limb(b, c, .15 * b.s, .14 * c.s, C.skin, null, { noCard: true }); if (C.dust) { ctx.fillStyle = C.dust; ctx.beginPath(); ctx.arc(c.x, c.y, .12 * c.s, 0, 7); ctx.fill(); } }]); });
      draws.push([pz, () => blob(E3(pc, hq, [.5, .55, .28]), C.skin, C.skinD)]);
      draws.push([pr.P(te).z, () => { const a = pr.P(tb), b = pr.P(te); limb(a, b, .16 * a.s, .13 * b.s, C.skin, null, { noCard: true }); }]);
      draws.sort((a, b) => b[0] - a[0]).forEach(d => d[1]());
    }); }
  // —— head ——
  const hq = S.head.q, hc = S.head.p, H = st.head;
  const toLocal = p => p.clone().sub(hc).applyQuaternion(hq.clone().invert());
  const local = (x, y, z) => hc.clone().add(ax(hq, V(x, y, z), 1));
  const surfZ = (x, y) => { const u = 1 - (x / H.rx) ** 2 - (y / H.ry) ** 2; return u > 0 ? Math.sqrt(u) * H.rz : 0; };
  const nrm = (x, y, z) => ax(hq, V(x / (H.rx * H.rx), y / (H.ry * H.ry), z / (H.rz * H.rz)).normalize(), 1);
  // decal: draw fn(ctx) in head-local plane units at (x,y) on the face, offset `off` along the normal
  function decal(x, y, fn, off = 0, minFace = .08) { const z = surfZ(x, y); const n = nrm(x, y, z); const c = local(x, y, z).addScaledVector(n, off);
    const face = n.dot(pr.toCam(c)); if (face < minFace) return false; const u = Y.clone().applyQuaternion(hq).cross(n).normalize(), v = n.clone().cross(u).normalize();
    ctx.save(); ctx.setTransform(...planeXf(pr, c, u, v)); fn(ctx, face); ctx.restore(); return true; }
  const strokeId = (lw, col = st.ink) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(); ctx.restore(); };
  const F = S.face; const R = mulberry(7);
  // hair blobs (seeded on the scalp), split behind / in front of the head
  const hairPts = []; for (let i = 0; i < H.hairN; i++) { const a = R() * Math.PI * 2, el = H.hairEl[0] + R() * (H.hairEl[1] - H.hairEl[0]);
    const d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el) - .25).normalize(); hairPts.push({ p: local(d.x * H.rx * 1.02, d.y * H.ry * 1.02 + .1, d.z * H.rz * 1.02), r: H.hairR[0] + R() * (H.hairR[1] - H.hairR[0]), spike: R() < H.wild }); }
  const hcz = pr.P(hc).z;
  const hairGroup = list => () => { const P = list.map(h => ({ ...pr.P(h.p), r: h.r, spike: h.spike, p: h.p }));
    const shape = (h, grow) => { ctx.beginPath(); if (h.spike) { const a0 = Math.atan2(h.y - pr.P(hc).y, h.x - pr.P(hc).x); for (let k = 0; k < 7; k++) { const a = a0 - 1.2 + k / 6 * 2.4, rr = (k % 2 ? 1.65 : .85) * h.r * h.s + grow; ctx.lineTo(h.x + Math.cos(a) * rr, h.y + Math.sin(a) * rr); } ctx.closePath(); } else ctx.arc(h.x, h.y, h.r * h.s + grow, 0, 7); };
    if (st.card) { ctx.save(); ctx.fillStyle = st.card; ctx.shadowColor = st.cast; ctx.shadowBlur = st.castBlur; ctx.shadowOffsetX = st.castX; ctx.shadowOffsetY = st.castY; P.forEach(h => { shape(h, st.cardW / 2 + st.lw / 2); ctx.fill(); }); ctx.restore(); }
    ctx.fillStyle = st.ink; P.forEach(h => { shape(h, st.lw / 2 + .5); ctx.fill(); });
    ctx.fillStyle = C.hair; P.forEach(h => { shape(h, 0); ctx.fill(); });
    ctx.fillStyle = C.hairHi; P.forEach(h => { if (h.spike) return; ctx.beginPath(); ctx.ellipse(h.x - h.r * h.s * .25, h.y - h.r * h.s * .3, h.r * h.s * .35, h.r * h.s * .18, -.5, 0, 7); ctx.fill(); }); };
  const back = hairPts.filter(h => pr.P(h.p).z > hcz), front = hairPts.filter(h => pr.P(h.p).z <= hcz);
  add(hcz + .6, hairGroup(back));
  // ears
  for (const s of [-1, 1]) { const ec = local(s * H.rx * .98, .05, -.2); add(pr.P(ec).z + .05, () => blob(E3(ec, hq, [.25, .55, .4]), C.skin, C.skinD)); }
  add(hcz, () => {
    blob(E3(hc, hq, [H.rx, H.ry, H.rz]), C.skin, C.skinD);
    blob(E3(local(0, H.jawY, H.rz * .45), hq, [H.rx * .92, H.ry * .45, H.rz * .7]), C.skin, C.skinD, { noCard: true });   // jowls / double chin
    // pimples, eye bags, blush, stubble
    const RP = mulberry(13); for (let i = 0; i < st.pimples; i++) { const x = (RP() - .5) * H.rx * 1.6, y = -.2 + (RP() - .5) * H.ry * 1.1; if (Math.abs(y - H.eyeY) < .7 && Math.abs(Math.abs(x) - H.eyeX) < .8) continue;
      decal(x, y, c => { c.fillStyle = C.pimple; c.beginPath(); c.arc(0, 0, .08 + RP() * .05, 0, 7); c.fill(); if (i % 3 === 0) { c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(0, .02, .035, 0, 7); c.fill(); } }); }
    for (const s of [-1, 1]) decal(s * H.eyeX, H.eyeY - .68, c => { c.beginPath(); c.arc(0, .35, .5, Math.PI * .2, Math.PI * .8); strokeId(st.lw * .45, C.bag); });
    for (const s of [-1, 1]) decal(s * H.rx * .58, -.55, c => { c.fillStyle = C.blush; c.globalAlpha = .75 * F.cheek.blush; c.beginPath(); c.ellipse(0, 0, .5, .28, 0, 0, 7); c.fill(); if (st.blushLines && F.cheek.blush > .3) { c.globalAlpha = 1; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-.3 + k * .25, .15); c.lineTo(-.4 + k * .25, -.15); strokeId(st.lw * .35, C.blushInk); } } });
    // mouth (parametric lip curve, interior, teeth, tongue)
    const m = F.mouth; decal(0, H.mouthY - m.open * .12, c => { const ring = mouthRing(m); const s = H.mouthS;
      c.beginPath(); ring.forEach((p, i) => i ? c.lineTo(p.x * s, p.y * s) : c.moveTo(p.x * s, p.y * s)); c.closePath(); c.fillStyle = C.mouth; c.fill();
      c.save(); c.clip(); if (m.teeth >= 1) { c.fillStyle = '#fffbee'; c.fillRect(-1.2 * s, (ring[14].y - .12) * s, 2.4 * s, .2 * s); } if (m.teeth >= 2) { c.fillStyle = '#fffbee'; c.fillRect(-1.2 * s, (ring[42].y - .06) * s, 2.4 * s, .18 * s); }
      if (m.open > .3) { c.fillStyle = C.tongue; c.beginPath(); c.ellipse(0, (ring[42].y + .1) * s, .35 * s, .2 * s, 0, 0, 7); c.fill(); } c.restore();
      c.beginPath(); ring.forEach((p, i) => i ? c.lineTo(p.x * s, p.y * s) : c.moveTo(p.x * s, p.y * s)); c.closePath(); strokeId(st.lw * (m.open > .05 ? .8 : .7)); }, 0, .05);
  });
  // nose (its own volume: it breaks the silhouette in 3/4 and profile)
  const nc = local(0, H.noseY, H.rz * .92 + H.noseR[2] * .4); add(pr.P(nc).z - .02, () => blob(E3(nc, hq, H.noseR), C.nose, C.noseD));
  // eyes, lids, glasses (on the face plane, glasses floating in front)
  const eyeZ = pr.P(local(0, H.eyeY, H.rz)).z;
  add(eyeZ - .05, () => { for (const s of [1, -1]) { const L = s === 1 ? F.lidL : F.lidR, Bw = s === 1 ? F.browL : F.browR;
    decal(s * H.eyeX, H.eyeY, (c, face) => { const er = H.eyeR, jit = F.tremble ? Math.sin(t * 70 + s) * .03 : 0;
      c.beginPath(); c.ellipse(0, 0, er[0], er[1], 0, 0, 7); c.fillStyle = '#fffdf6'; c.fill(); c.save(); c.clip();
      const gx = F.gaze[0] * er[0] * .45 + jit, gy = F.gaze[1] * er[1] * .4; c.fillStyle = C.iris; c.beginPath(); c.arc(gx, gy, er[0] * .48, 0, 7); c.fill(); c.fillStyle = '#16121c'; c.beginPath(); c.arc(gx, gy, er[0] * .28 * F.pupil, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(gx + er[0] * .14, gy + er[1] * .16, er[0] * .1, 0, 7); c.fill();
      // lids: skin shapes from the top / bottom, tilted with the brow
      const tl = (Bw.tilt || 0) * -.35 * s; c.fillStyle = C.lid; c.save(); c.rotate(tl); c.beginPath(); c.rect(-er[0] * 1.3, er[1] * (1 - 2 * L.up) , er[0] * 2.6, er[1] * 2.4); c.fill();
      c.beginPath(); c.moveTo(-er[0] * 1.3, er[1] * (1 - 2 * L.up)); c.lineTo(er[0] * 1.3, er[1] * (1 - 2 * L.up)); c.restore(); if (L.up > .04) strokeId(st.lw * .6);
      c.fillStyle = C.lid; c.beginPath(); c.rect(-er[0] * 1.3, -er[1] * 1.3, er[0] * 2.6, er[1] * (.3 + 2 * L.lo * .5)); c.fill(); c.restore();
      c.beginPath(); c.ellipse(0, 0, er[0], er[1], 0, 0, 7); strokeId(st.lw * .7); }); }
    // brows
    for (const s of [1, -1]) { const Bw = s === 1 ? F.browL : F.browR; const pts = browCurve(s, Bw, H.brow); const mid = pts[1];
      decal(mid.x, mid.y, c => { c.beginPath(); c.moveTo(pts[0].x - mid.x, pts[0].y - mid.y); c.quadraticCurveTo(0, 0, pts[2].x - mid.x, pts[2].y - mid.y); strokeId(st.lw * H.browW + st.lw, st.ink); strokeId(st.lw * H.browW, C.hair); }, .05); }
  });
  add(eyeZ - .35, () => { for (const s of [1, -1]) decal(s * H.eyeX, H.eyeY, (c, face) => { const g = H.glass; c.beginPath(); st.frameShape(c, g); c.fillStyle = 'rgba(214,243,255,.16)'; c.fill(); strokeId(st.lw * 2.2, C.frame);
      c.beginPath(); st.frameShape(c, g); strokeId(st.lw * .55, st.ink); c.beginPath(); c.arc(g[0] * .1, g[1] * .05, Math.min(g[0], g[1]) * .7, Math.PI * 1.15, Math.PI * 1.45); strokeId(st.lw * .5, 'rgba(255,255,255,.85)');
      c.beginPath(); c.arc(0, 0, Math.min(g[0], g[1]) * .55, 0, 7); strokeId(1.4 * K, 'rgba(255,255,255,.45)'); }, .38, -.4);
    decal(0, H.eyeY + .1, c => { c.beginPath(); c.moveTo(-.25, 0); c.lineTo(.25, 0); strokeId(st.lw * 1.6, C.frame); c.fillStyle = '#f3f0e6'; c.save(); c.rotate(.25); c.fillRect(-.18, -.22, .36, .44); c.restore(); c.beginPath(); c.save(); c.rotate(.25); c.rect(-.18, -.22, .36, .44); c.restore(); strokeId(st.lw * .4); }, .4); });
  add(hcz - 1.0, hairGroup(front));
  // fringe strands over the forehead (greasy)
  add(hcz - 1.05, () => { for (let i = 0; i < 6; i++) { const x = -1.2 + i * .48; decal(x, H.ry * .62, c => { c.beginPath(); c.moveTo(0, .25); c.quadraticCurveTo(.15 + (i % 2) * .2, -.1, (i % 3 - 1) * .15, -.45); strokeId(st.lw * 2.2 + st.lw, st.ink); strokeId(st.lw * 2.2, C.hair); }, .12); } });
  // fx in screen space around the head
  add(-1e9, () => { const hp = pr.P(hc), s = hp.s; ctx.save(); ctx.lineCap = 'round';
    if (F.fx.sweat > .05) for (const [x, y, k] of [[-1.7, 1.2, .05], [1.8, .9, .3], [-1.95, .2, .6]]) { if (F.fx.sweat < k) continue; const p = pr.P(local(x, y, .6)); ctx.fillStyle = C.sweat; ctx.strokeStyle = st.ink; ctx.lineWidth = st.lw * .45; ctx.beginPath(); ctx.moveTo(p.x, p.y - .3 * s); ctx.quadraticCurveTo(p.x + .2 * s, p.y + .05 * s, p.x, p.y + .12 * s); ctx.quadraticCurveTo(p.x - .2 * s, p.y + .05 * s, p.x, p.y - .3 * s); ctx.fill(); ctx.stroke(); }
    if (F.fx.hearts > .1) [[-2.2, 3.0, 1], [2.0, 3.4, .8]].forEach(([x, y, k]) => { const p = pr.P(local(x, y, .5)); const r = .38 * s * k; ctx.fillStyle = C.heart; ctx.strokeStyle = st.ink; ctx.lineWidth = st.lw * .6; ctx.beginPath(); ctx.moveTo(p.x, p.y + r); ctx.bezierCurveTo(p.x - 2 * r, p.y - .2 * r, p.x - r, p.y - 1.6 * r, p.x, p.y - .6 * r); ctx.bezierCurveTo(p.x + r, p.y - 1.6 * r, p.x + 2 * r, p.y - .2 * r, p.x, p.y + r); ctx.fill(); ctx.stroke(); });
    if (F.fx.shock > .1) { ctx.strokeStyle = st.ink; ctx.lineWidth = st.lw * .8; for (let i = 0; i < 9; i++) { const a = Math.PI + .2 + i / 8 * (Math.PI - .4) - Math.PI; const r0 = 3.0 * s, r1 = 3.7 * s; ctx.beginPath(); ctx.moveTo(hp.x + Math.cos(-a) * r0, hp.y + Math.sin(-a) * r0 - .3 * s); ctx.lineTo(hp.x + Math.cos(-a) * r1, hp.y + Math.sin(-a) * r1 - .3 * s); ctx.stroke(); } }
    if (F.fx.question > .1) { const p = pr.P(local(2.3, 2.7, .4)); ctx.font = `900 ${1.6 * s}px ${st.font}`; ctx.fillStyle = C.q; ctx.strokeStyle = st.ink; ctx.lineWidth = st.lw * .6; ctx.strokeText('?', p.x, p.y); ctx.fillText('?', p.x, p.y); }
    if (F.fx.vein > .1) { const p = pr.P(local(1.2, 1.5, H.rz * .7)); ctx.strokeStyle = C.vein; ctx.lineWidth = st.lw * .7; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * .2 * s, p.y + Math.sin(a) * .2 * s, .16 * s, a + Math.PI * .6, a + Math.PI * 1.4); ctx.stroke(); } }
    ctx.restore(); });
  add(pr.P(S.chest.p).z + 2.5, () => { const s = pr.P(S.head.p).s; ctx.save(); ctx.lineCap = 'round';
    if (F.fx.stink > .05) { ctx.strokeStyle = C.stink; ctx.globalAlpha = .8; ctx.lineWidth = st.lw * .8; for (let i = 0; i < 3; i++) { const b = pr.P(S.chest.p.clone().add(V((i - 1) * 2.6, 1.6, -1))); ctx.beginPath(); for (let k = 0; k <= 20; k++) { const u = k / 20; ctx.lineTo(b.x + Math.sin(u * 9 + i * 2 + t * 3) * .3 * s, b.y - u * 3.2 * s * F.fx.stink); } ctx.stroke(); } ctx.globalAlpha = 1; }
    ctx.restore(); });   // smell lines rise BEHIND the body
  parts.sort((a, b) => b.z - a.z).forEach(p => p.fn());
}
