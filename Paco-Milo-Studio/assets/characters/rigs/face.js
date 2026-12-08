// Face rig: eyes (gaze, upper/lower lids with slant), brows (raise, angle), jaw (skinned into the head mesh, so the head
// stays one closed faceted surface), a dynamic mouth polygon (open / wide / round / smile / teeth / tongue — the viseme
// controls) and ears. Left-side parts are built once and mirrored (scale.x = −1) for the right side.
import * as THREE from 'three';
import { mesh, plate, blob, sstep, clamp, DEG, lerp } from '../../../engine/facet.js';

// —— a flat convex polygon that can change every frame (fan triangulation, ≤ 32 points) ——
class Poly {
  constructor(color, { basic = false, max = 32 } = {}) {
    this.g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 9); this.nor = new Float32Array(max * 9);
    for (let i = 0; i < max * 3; i++) this.nor[i * 3 + 2] = 1;
    this.g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    const m = basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: .85, flatShading: true });
    m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    this.m = new THREE.Mesh(this.g, m); this.m.receiveShadow = true; this.m.frustumCulled = false;
  }
  set(pts, z = 0, zf = null) {   // pts: [[x, y], ...] counter-clockwise; zf(x, y) optional surface offset
    const n = pts.length; if (n < 3) { this.m.visible = false; return; }
    this.m.visible = true;
    let cx = 0, cy = 0; pts.forEach(p => { cx += p[0] / n; cy += p[1] / n; });
    const Z = (x, y) => z + (zf ? zf(x, y) : 0);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], o = i * 9;
      this.pos.set([cx, cy, Z(cx, cy), a[0], a[1], Z(a[0], a[1]), b[0], b[1], Z(b[0], b[1])], o);
    }
    this.g.setDrawRange(0, n * 3); this.g.attributes.position.needsUpdate = true; this.g.computeBoundingSphere();
  }
}

// Sutherland–Hodgman: clip polygon P by the convex polygon C (both counter-clockwise)
function clip(P, C) {
  let out = P;
  for (let i = 0; i < C.length && out.length; i++) {
    const a = C[i], b = C[(i + 1) % C.length], inp = out; out = [];
    const side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    for (let k = 0; k < inp.length; k++) {
      const p = inp[k], q = inp[(k + 1) % inp.length], sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
  }
  return out;
}
const ngon = (cx, cy, rx, ry, n, rot = 0) => Array.from({ length: n }, (_, k) => { const a = rot + k * 2 * Math.PI / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

export function almond(w, h, kind) {
  if (kind === 'round') return [[w, 0], [w * .72, h * .72], [0, h], [-w * .72, h * .7], [-w, -h * .02], [-w * .7, -h * .7], [0, -h * .96], [w * .7, -h * .7]];
  return [[w, h * .16], [w * .5, h * .93], [-w * .12, h], [-w * .65, h * .74], [-w, h * .02], [-w * .5, -h * .8], [w * .1, -h * .92], [w * .66, -h * .6]];
}

// ray from outside onto the head surface → { p, n } in head-joint space
export function surf(geo, x, y, z = 5, dir = [0, 0, -1]) {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(new THREE.Vector3(x, y, z), new THREE.Vector3(...dir).normalize());
  const h = rc.intersectObject(m)[0];
  if (!h) throw new Error(`face anchor missed the head at ${x}, ${y}`);
  return { p: h.point.clone(), n: h.face.normal.clone() };
}
const orient = (o, n, flat = .5) => { const d = n.clone().lerp(new THREE.Vector3(0, 0, 1), flat).normalize(); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); };

export function buildFace(J, H, cfg) {
  const head = mesh(H.geo); J.head.add(head);
  const base = H.geo.attributes.position.array.slice();
  const F = { head, side: {}, cfg };
  const mouthY = cfg.mouth.y, jp = new THREE.Vector3(0, mouthY + (cfg.jaw.dy ?? .02), cfg.jaw.pivotZ);
  // jaw weights per vertex: lower front of the head below the mouth line
  const P = H.geo.attributes.position, W = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const y = base[i * 3 + 1], z = base[i * 3 + 2], x = base[i * 3];
    W[i] = sstep(mouthY - .004, mouthY - cfg.jaw.fall, y) * sstep(cfg.jaw.zBack, cfg.jaw.zFront, z) * (1 - sstep(cfg.jaw.xw * .7, cfg.jaw.xw, Math.abs(x)) * .8);
  }
  F.jaw = { base, W, jp, last: -1 };

  // mouth (centre line)
  const mh = surf(H.geo, 0, mouthY);
  const mouthG = new THREE.Group(); mouthG.position.copy(mh.p).addScaledVector(mh.n, .002); orient(mouthG, mh.n, .2); J.head.add(mouthG);
  F.mouthZ = mh.p.z;
  F.mouth = { fill: new Poly(cfg.col.mouth), tongue: new Poly(cfg.col.tongue), teeth: new Poly(cfg.col.teeth), buck: [new Poly(cfg.col.teeth), new Poly(cfg.col.teeth)], lipL: new Poly(cfg.col.lip ?? cfg.col.mouth) };
  [F.mouth.fill, F.mouth.tongue, F.mouth.teeth, ...F.mouth.buck].forEach(p => mouthG.add(p.m));
  F.mouthG = mouthG;

  // nose and other static centre parts
  (cfg.center || []).forEach(c => { const h = surf(H.geo, c.x, c.y); const o = c.build(); o.position.copy(h.p).addScaledVector(h.n, c.lift ?? 0); orient(o, h.n, c.flat ?? .4); J.head.add(o); });

  // —— per side ——
  for (const S of ['L', 'R']) {
    const G = new THREE.Group(); if (S === 'R') G.scale.x = -1; J.head.add(G);
    const sd = {};
    // eye
    const e = cfg.eye, eh = surf(H.geo, e.x, e.y);
    const eg = new THREE.Group(); eg.position.copy(eh.p).addScaledVector(eh.n, e.lift ?? .004); orient(eg, eh.n, e.flat ?? .45); G.add(eg);
    const tilt = new THREE.Group(); tilt.rotation.z = (e.tilt || 0) * DEG; eg.add(tilt);
    const AL = almond(e.w, e.h, e.shape);
    if (cfg.col.socket) { const s = mesh(plate({ pts: AL.map(p => [p[0] * 1.17, p[1] * 1.22]), depth: .004, color: cfg.col.socket, cj: 0 })); s.position.z = -.002; tilt.add(s); }
    tilt.add(mesh(plate({ pts: AL, depth: .006, color: cfg.col.sclera, cj: 0 })));
    sd.iris = new Poly(cfg.col.iris); sd.iris2 = new Poly(cfg.col.iris2); sd.pupil = new Poly(cfg.col.pupil); sd.hi = new Poly('#ffffff', { basic: true }); sd.hi2 = new Poly('#ffffff', { basic: true });
    [sd.iris, sd.iris2, sd.pupil, sd.hi, sd.hi2].forEach(p => tilt.add(p.m));
    sd.AL = AL.map(p => [p[0] * .985, p[1] * .985]);
    // lids: full almond × 1.15, pivot on the top (upper) or bottom (lower) edge; scale.y = closure
    const LA = AL.map(p => [p[0] * 1.07, p[1] * 1.12]), top = Math.max(...LA.map(p => p[1])), bot = Math.min(...LA.map(p => p[1]));
    const lidG = new THREE.Group(); lidG.position.z = .0072; tilt.add(lidG);
    const up = mesh(plate({ pts: LA.map(p => [p[0], p[1] - top]), depth: .006, color: cfg.col.lid, cj: 0 })); const upP = new THREE.Group(); upP.position.y = top; upP.add(up); lidG.add(upP);
    const lo = mesh(plate({ pts: LA.map(p => [p[0], p[1] - bot]), depth: .006, color: cfg.col.lidLo ?? cfg.col.lid, cj: 0 })); const loP = new THREE.Group(); loP.position.y = bot; loP.add(lo); lidG.add(loP);
    Object.assign(sd, { eg, tilt, lidG, upP, loP, top, bot, e });
    // brow
    const b = cfg.brow, bh = surf(H.geo, b.x, b.y);
    const bg = new THREE.Group(); bg.position.copy(bh.p).addScaledVector(bh.n, b.lift ?? .012); orient(bg, bh.n, b.flat ?? .4); G.add(bg);
    const bm = mesh(b.build()); bg.add(bm); sd.brow = { g: bg, m: bm, y0: 0, a0: (b.ang || 0) * DEG };
    // ear
    if (cfg.ear) {
      const E = cfg.ear, hh = surf(H.geo, E.x, 5, E.z, [0, -1, 0]);
      const ej = new THREE.Group(); ej.position.copy(hh.p).add(new THREE.Vector3(0, E.sink ?? -.02, 0)); G.add(ej);
      const er = new THREE.Group(); er.rotation.set((E.rot[0] || 0) * DEG, (E.rot[1] || 0) * DEG, (E.rot[2] || 0) * DEG, 'YXZ'); ej.add(er);
      er.add(mesh(E.build())); sd.ear = { j: ej, r: er, rot: E.rot };
    }
    // whiskers & extras
    (cfg.side || []).forEach(c => { const h = surf(H.geo, c.x, c.y); const o = c.build(h); G.add(o); });
    F.side[S] = sd;
  }
  F.apply = f => applyFace(F, f);
  F.apply({});
  return F;
}

export const FACE0 = { look: [0, 0], lid: { up: .12, lo: .05, slant: 0 }, brow: { up: 0, ang: 0 }, mouth: { open: 0, wide: 0, round: 0, smile: .15, teeth: 0, tongue: 0 }, ears: { perk: 0, droop: 0 } };

function applyFace(F, f0) {
  const f = {
    look: f0.look ?? FACE0.look, lid: { ...FACE0.lid, ...f0.lid }, brow: { ...FACE0.brow, ...f0.brow },
    mouth: { ...FACE0.mouth, ...f0.mouth }, ears: { ...FACE0.ears, ...f0.ears }, blink: f0.blink ?? 0,
  };
  const cfg = F.cfg, m = f.mouth;
  // —— jaw: rotate the lower-front head vertices about the jaw pivot ——
  const open = clamp(m.open, 0, 1.2), th = open * cfg.jaw.max * DEG;
  if (Math.abs(th - F.jaw.last) > 1e-5) {
    const { base, W, jp } = F.jaw, P = F.head.geometry.attributes.position, A = P.array;
    for (let i = 0; i < P.count; i++) {
      const w = W[i], x = base[i * 3], y = base[i * 3 + 1] - jp.y, z = base[i * 3 + 2] - jp.z;
      if (w <= 0) { A[i * 3] = x; A[i * 3 + 1] = base[i * 3 + 1]; A[i * 3 + 2] = base[i * 3 + 2]; continue; }
      const a = th * w, c = Math.cos(a), s = Math.sin(a);
      A[i * 3] = x * (1 + m.wide * .04 * w - m.round * .05 * w); A[i * 3 + 1] = jp.y + y * c - z * s; A[i * 3 + 2] = jp.z + y * s + z * c;
    }
    P.needsUpdate = true; F.head.geometry.computeVertexNormals(); F.jaw.last = th;
  }
  // —— mouth polygon ——
  const M = cfg.mouth, hw = M.w * (1 + .38 * m.wide - .42 * m.round) * (1 + open * .12);
  const drop = (F.mouthZ - F.jaw.jp.z) * Math.sin(th) * .92;   // how far the lower lip travels with the jaw
  const cy = m.smile * M.w * .32 - drop * .32 + (m.round * drop * .1);
  const yb = -(.0035 + drop * (1 + m.round * .25));
  const N = 7, up = [], lo = [];
  for (let i = 0; i <= N; i++) {
    const u = 1 - 2 * i / N, x = u * hw, k = 1 - u * u;
    up.push([x, (cy + (m.smirk || 0) * u * M.w * .24) * (1 - k) + (M.top ?? .003) * k - (M.notch ?? 0) * Math.exp(-u * u / .06) * (1 - clamp(open * 2))]);
  }
  const pw = 2 - m.round * .9;
  for (let i = 1; i < N; i++) { const u = -1 + 2 * i / N, x = u * hw, k = 1 - Math.pow(Math.abs(u), pw); lo.push([x, (cy + (m.smirk || 0) * u * M.w * .24) * (1 - k) + yb * k]); }   // smirk: one corner up (asymmetric smile), 0 = symmetric
  const pts = [...up, ...lo];
  const zf = (x) => -M.curve * x * x;
  F.mouth.fill.set(pts, 0, zf);
  // tongue and upper teeth live inside the opening
  if (open > .12) {
    const tw = hw * .62, ty = yb * .9;
    F.mouth.tongue.set(clip(ngon(0, ty + .012 * open, tw, Math.max(.004, -yb * .38), 9), pts), .0006, zf);
  } else F.mouth.tongue.m.visible = false;
  const tt = m.teeth * clamp(open * 3);
  if (tt > .02) {
    const ty0 = M.top ?? .003, tH = Math.min(-yb * .45, .016) * tt;
    F.mouth.teeth.set(clip([[-hw * .6, ty0 - tH], [hw * .6, ty0 - tH], [hw * .7, ty0 + .004], [-hw * .7, ty0 + .004]], pts), .0012, zf);
  } else F.mouth.teeth.m.visible = false;
  if (M.buck) {   // the mouse's two front teeth: always there, under the upper lip
    const bw = M.buck.w, bh = M.buck.h + open * .004, t0 = (M.top ?? .003) + .002;
    F.mouth.buck.forEach((p, i) => { const x0 = i ? .0012 : -bw - .0012; p.set([[x0, t0 - bh], [x0 + bw, t0 - bh], [x0 + bw, t0], [x0, t0]], .0018, zf); });
  } else F.mouth.buck.forEach(p => p.m.visible = false);

  // —— per side ——
  for (const S of ['L', 'R']) {
    const sd = F.side[S], e = sd.e, sg = S === 'L' ? 1 : -1;
    const lid = { up: f.lid['up' + S] ?? f.lid.up, lo: f.lid['lo' + S] ?? f.lid.lo, slant: f.lid['slant' + S] ?? f.lid.slant };
    const cl = clamp(Math.max(lid.up, f.blink)), cLo = clamp(lid.lo, 0, .7);
    // gaze: iris centre in eye space (mirror: look x is in head space, so flip on the right)
    const gx = clamp(f.look[0] * sg, -1, 1) * e.w * .34, gy = clamp(f.look[1], -1, 1) * e.h * .28 - cl * e.h * .12;
    const ri = e.h * (e.iris ?? .92);
    sd.iris.set(clip(ngon(gx, gy, ri, ri, 9, .2), sd.AL), .0062);
    sd.iris2.set(clip(ngon(gx, gy, ri * .62, ri * .62, 7, .5), sd.AL), .0066);
    const pr = e.pupil ?? [.32, .78];
    sd.pupil.set(clip(ngon(gx, gy, ri * pr[0], ri * pr[1], 8, Math.PI / 8), sd.AL), .007);
    sd.hi.set(clip(ngon(gx - ri * .34 * sg * (e.hiSide ?? 1), gy + ri * .4, ri * .2, ri * .2, 5, .3), sd.AL), .0075);
    sd.hi2.set(clip(ngon(gx + ri * .3 * sg, gy - ri * .32, ri * .08, ri * .08, 4, .3), sd.AL), .0075);
    sd.lidG.rotation.z = lid.slant * DEG;
    sd.upP.scale.y = Math.max(.001, cl); sd.upP.visible = cl > .01;
    sd.loP.scale.y = Math.max(.001, cLo); sd.loP.visible = cLo > .01;
    // brow
    const bu = f.brow['up' + S] ?? f.brow.up, ba = f.brow['ang' + S] ?? f.brow.ang;
    sd.brow.m.position.y = bu * cfg.brow.range;
    sd.brow.m.rotation.z = sd.brow.a0 + ba * DEG;
    // ears
    if (sd.ear) {
      const perk = f.ears['perk' + S] ?? f.ears.perk, dr = f.ears['droop' + S] ?? f.ears.droop, r = sd.ear.rot;
      sd.ear.r.rotation.set((r[0] + perk * 14) * DEG, (r[1] || 0) * DEG, (r[2] - dr * 38) * DEG, 'YXZ');
    }
  }
}
