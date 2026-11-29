// Character assembler: skeleton + faceted body, clothing, hands, feet, tail and face rig, from one design spec.
// Clothing is modelled as its own faceted shells (no textures): a jacket is an olive shell with lapel and shirt plates,
// a sweater is a knit shell with rib bands. Parts hang on joints, so every pose keeps the geometry and proportions fixed.
import * as THREE from 'three';
import { blob, tube, mesh, paint, MAT2, joint, lerp, sstep, DEG } from '../../../engine/facet.js';
import { skeleton, buildHand, applyPose } from '../rigs/rig.js';
import { buildFace } from '../rigs/face.js';
import { catHead, mouseHead } from './heads.js';

// a plate that follows an elliptical torso front: x/y outline, z from the torso's ring radii at that height
function frontPlate(pts, rAt, off, color, cj = .02, seed = 9) {
  let contour = pts.map(p => new THREE.Vector2(p[0], p[1]));
  if (THREE.ShapeUtils.isClockWise(contour)) contour = contour.reverse();
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const z = (x, y) => { const [rx, rz] = rAt(y); return rz * Math.sqrt(Math.max(0, 1 - (x / (rx * 1.02)) ** 2)) + off; };
  const P = [];
  tris.forEach(t => t.forEach(i => { const v = contour[i]; P.push(v.x, v.y, z(v.x, v.y)); }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  paint(g, color, cj, seed);
  const m = new THREE.Mesh(g, MAT2); m.castShadow = true; m.receiveShadow = true; return m;
}

export function buildCharacter(S) {
  const d = { ...S.dims }; d.ankleH = d.hipY - d.thigh - d.shin;
  d.tailY = d.tailY ?? -.03; d.tailZ = d.tailZ ?? -S.body.hip[1] * .8;
  const J = skeleton(d), C = { S, J, root: J.root, dims: d };
  const c = S.col, B = S.body, O = S.outfit;
  const top = O.top === 'jacket' ? c.jacket : c.sweater, top2 = O.top === 'jacket' ? c.jacket2 : c.rib;

  // —— torso shell (on the spine joint; waist at y = 0) ——
  const H = d.chestH, rs = [
    { y: -.03, rx: B.waist[0], rz: B.waist[1] },
    { y: H * .35, rx: lerp(B.waist[0], B.chest[0], .6), rz: lerp(B.waist[1], B.chest[1], .6) },
    { y: H * .72, rx: B.chest[0], rz: B.chest[1] },
    { y: H * .97, rx: B.chest[0] * .97, rz: B.chest[1] * .93 },
    { y: H + .04, rx: B.shoulder * .82, rz: B.chest[1] * .76 },
    { y: H + .07, rx: B.neck * 1.5, rz: B.neck * 1.35 },
  ];
  const rAt = y => { for (let i = 0; i < rs.length - 1; i++) if (y <= rs[i + 1].y) { const u = (y - rs[i].y) / (rs[i + 1].y - rs[i].y); return [lerp(rs[i].rx, rs[i + 1].rx, u), lerp(rs[i].rz, rs[i + 1].rz, u)]; } return [rs.at(-1).rx, rs.at(-1).rz]; };
  const band = O.band ? (M => (M.y > H * O.band[0] && M.y < H * O.band[1]) || (M.y > H * O.band[2] && M.y < H * O.band[3]) ? c.bandCol : top) : top;
  J.spine.add(mesh(tube({ rings: rs, seg: 10, color: band, seed: 51, rot: 72 * DEG, alt: O.top !== 'jacket', jitter: .03, cj: .03 })));

  // hips / garment hem (on the pelvis)
  const sp = d.spine;
  J.pelvis.add(mesh(tube({ rings: [{ y: sp - .02, rx: B.waist[0] * .88, rz: B.waist[1] * .88 }, { y: 0, rx: B.hip[0], rz: B.hip[1] }, { y: -.095, rx: B.hip[0] * .92, rz: B.hip[1] * .9 }], seg: 10, color: c.trousers, seed: 52 })));
  const hemY = O.hem ?? -.06;
  if (O.top === 'jacket') {
    J.pelvis.add(mesh(tube({ rings: [{ y: sp + .02, rx: B.waist[0] * 1.03, rz: B.waist[1] * 1.04 }, { y: sp * .4, rx: B.hip[0] * 1.07, rz: B.hip[1] * 1.08 }, { y: hemY, rx: B.hip[0] * 1.13, rz: B.hip[1] * 1.12 }], seg: 10, color: c.jacket, seed: 53, rot: 72 * DEG, alt: false, caps: [false, false], cj: .03 })));
  } else {
    J.pelvis.add(mesh(tube({ rings: [{ y: sp + .02, rx: B.waist[0] * 1.04, rz: B.waist[1] * 1.05 }, { y: sp * .3, rx: B.hip[0] * 1.08, rz: B.hip[1] * 1.08 }, { y: hemY + .035, rx: B.hip[0] * 1.09, rz: B.hip[1] * 1.09 }], seg: 10, color: band, seed: 53, caps: [false, false] })));
    J.pelvis.add(mesh(tube({ rings: [{ y: hemY + .04, rx: B.hip[0] * 1.12, rz: B.hip[1] * 1.12 }, { y: hemY, rx: B.hip[0] * 1.11, rz: B.hip[1] * 1.11 }], seg: 12, color: c.rib, seed: 54, cj: .05, caps: [false, false] })));
  }

  // —— neck, collar and front details ——
  J.neck.add(mesh(tube({ rings: [{ y: -.06, rx: B.neck, rz: B.neck * .95 }, { y: d.neckLen + .05, rx: B.neck * .92, rz: B.neck * .9 }], seg: 7, color: S.neckCol ?? c.fur, seed: 55 })));
  if (O.top === 'jacket') {
    const yT = H + .06, yV = H * (O.vDepth ?? .42);
    J.spine.add(frontPlate([[-.07, yT], [.07, yT], [0, yV]], rAt, .004, O.shirtFn ?? c.shirt, .02, 61));
    if (O.scarf) {
      J.spine.add(frontPlate([[-.052, yT - .005], [.052, yT - .005], [0, yT - .12]], rAt, .009, c.scarf, .03, 62));
      const k = mesh(blob({ detail: 1, r: [.03, .022, .02], color: c.scarf, seed: 63 })); const [, rz] = rAt(yT - .02); k.position.set(0, yT - .02, rz + .012); J.spine.add(k);
    }
    if (O.tie) J.spine.add(frontPlate([[-.016, yT - .01], [.016, yT - .01], [.022, yV + .005], [0, yV - .02], [-.022, yV + .005]], rAt, .009, c.tie, .02, 64));
    for (const sg of [1, -1]) {
      const lap = [[sg * .012, yV - .005], [sg * .072, yT + .005], [sg * .108, yT - .01], [sg * .13, yT - .075], [sg * .085, yT - .085]];
      J.spine.add(frontPlate(lap, rAt, .012, c.jacket2, .03, 65 + sg));
    }
    // shirt collar points
    for (const sg of [1, -1]) J.spine.add(frontPlate([[sg * .03, yT + .012], [sg * .075, yT + .02], [sg * .05, yT - .045]], rAt, .016, typeof c.shirt === 'string' ? c.shirt : '#f2ead8', .02, 67 + sg));
    const bys = O.buttons ?? [yV - .035, yV - .115];
    bys.forEach((by, i) => { const [, rz] = rAt(by); const b = mesh(blob({ detail: 0, r: [.012, .012, .006], color: c.button, seed: 70 + i, jitter: 0 })); b.position.set(0, by, rz + .006); J.spine.add(b); });
    if (O.pocket) { J.spine.add(frontPlate([[.075, H * .78], [.135, H * .78], [.13, H * .78 - .028], [.08, H * .78 - .028]], rAt, .007, c.jacket2, .02, 72));
      J.spine.add(frontPlate([[.085, H * .78 + .028], [.1, H * .78], [.122, H * .78], [.112, H * .78 + .022]], rAt, .009, c.pocketSq, .02, 73)); }
  } else {
    // knit collars on the chest joint
    const ch = J.chest, nk = B.neck;
    if (O.collar === 'roll') {
      ch.add(mesh(tube({ rings: [{ y: .015, rx: nk * 1.62, rz: nk * 1.5 }, { y: .07, rx: nk * 1.58, rz: nk * 1.48 }, { y: .1, rx: nk * 1.42, rz: nk * 1.36 }, { y: .14, rx: nk * 1.3, rz: nk * 1.26 }], seg: 12, color: c.rib, seed: 74, cj: .06, caps: [false, false] })));
    } else if (O.collar === 'vee') {
      const yT = H + .065, yV = H * .62;
      J.spine.add(frontPlate([[-.06, yT], [.06, yT], [0, yV]], rAt, .004, c.shirt, .02, 75));
      for (const sg of [1, -1]) J.spine.add(frontPlate([[sg * .006, yV - .004], [sg * .064, yT + .004], [sg * .088, yT - .004], [sg * .02, yV - .026]], rAt, .009, c.rib, .05, 76 + sg));
      for (const sg of [1, -1]) J.spine.add(frontPlate([[sg * .025, yT + .01], [sg * .07, yT + .012], [sg * .04, yT - .04]], rAt, .013, c.shirt, .02, 78 + sg));
    } else {
      ch.add(mesh(tube({ rings: [{ y: .02, rx: nk * 1.66, rz: nk * 1.52 }, { y: .055, rx: nk * 1.52, rz: nk * 1.42 }], seg: 12, color: c.rib, seed: 74, cj: .06, caps: [false, false] })));
    }
  }

  // —— arms ——
  const A = B.arm;   // [shoulder r, elbow r, wrist r]
  for (const Sd of ['L', 'R']) {
    const sh = J['sh' + Sd], el = J['el' + Sd], wr = J['wr' + Sd];
    { const cap = mesh(blob({ detail: 1, r: [A[0] * 1.0, A[0] * .95, A[0] * 1.0], color: top, seed: 80, jitter: .06 })); cap.position.set(-A[0] * .15, -.005, 0); sh.add(cap); }
    sh.add(mesh(tube({ rings: [{ y: .02, rx: A[0], rz: A[0] }, { y: -d.upper * .5, rx: lerp(A[0], A[1], .5) * 1.02, rz: lerp(A[0], A[1], .5) }, { y: -d.upper - .01, rx: A[1], rz: A[1] }], seg: 7, color: top, seed: 81 })));
    el.add(mesh(blob({ detail: 1, r: [A[1] * 1.03, A[1] * 1.03, A[1] * 1.03], color: top, seed: 82, jitter: .05 })));
    if (O.sleeve === 'rolled') {
      el.add(mesh(tube({ rings: [{ y: .02, rx: A[1], rz: A[1] }, { y: -d.fore * .38, rx: A[1] * .98, rz: A[1] * .96 }], seg: 7, color: top, seed: 83 })));
      el.add(mesh(tube({ rings: [{ y: -d.fore * .3, rx: A[1] * 1.14, rz: A[1] * 1.12 }, { y: -d.fore * .44, rx: A[1] * 1.1, rz: A[1] * 1.08 }], seg: 8, color: top2, seed: 84, caps: [false, false] })));
      el.add(mesh(tube({ rings: [{ y: -d.fore * .36, rx: A[1] * .86, rz: A[1] * .84 }, { y: -d.fore - .01, rx: A[2] * .9, rz: A[2] * .85 }], seg: 7, color: c.hand, seed: 85 })));
    } else {
      el.add(mesh(tube({ rings: [{ y: .02, rx: A[1], rz: A[1] }, { y: -d.fore + .04, rx: A[2] * 1.05, rz: A[2] }], seg: 7, color: top, seed: 83 })));
      el.add(mesh(tube({ rings: [{ y: -d.fore + .06, rx: A[2] * 1.18, rz: A[2] * 1.14 }, { y: -d.fore + .005, rx: A[2] * 1.14, rz: A[2] * 1.1 }], seg: 8, color: top2, seed: 84, caps: [false, false], cj: .05 })));
      el.add(mesh(tube({ rings: [{ y: -d.fore + .03, rx: A[2] * .8, rz: A[2] * .78 }, { y: -d.fore - .012, rx: A[2] * .74, rz: A[2] * .72 }], seg: 6, color: c.hand, seed: 85 })));
    }
  }
  // hands
  const hd = S.hand;
  const part = {
    palm: () => { const g = new THREE.Group(); g.add(mesh(blob({ detail: 1, r: [hd.th, hd.palmLen * .55, hd.w], color: c.hand, seed: 90, jitter: .06,
      shape: (q, n) => { if (n.x < 0) q.x *= .75; q.y -= hd.palmLen * .05; } })));
      if (c.pad) { const p = mesh(blob({ detail: 0, r: [.004, hd.w * .42, hd.w * .48], color: c.pad, seed: 91, jitter: 0 })); p.position.set(-hd.th * .78, -hd.palmLen * .08, 0); g.add(p); }
      return g; },
    phal: (len, r, i, tip) => mesh(tube({ rings: [{ y: .006, rx: r, rz: r }, { y: -len * .55, rx: r * 1.02, rz: r * .98 }, { y: -len - (tip ? .004 : .006), rx: r * .86, rz: r * .82 }], seg: 5, color: c.hand, seed: 92 + i, dome: tip ? .7 : .2 })),
  };
  C.hands = { L: buildHand(J.wrL, hd, part), R: buildHand(J.wrR, hd, part) };

  // —— legs ——
  const Lr = B.leg;   // [hip r, knee r, ankle r]
  for (const Sd of ['L', 'R']) {
    const hp = J['hip' + Sd], kn = J['kn' + Sd], an = J['an' + Sd];
    hp.add(mesh(tube({ rings: [{ y: .05, rx: Lr[0], rz: Lr[0] * .96 }, { y: -d.thigh * .45, rx: lerp(Lr[0], Lr[1], .5), rz: lerp(Lr[0], Lr[1], .5) * .96 }, { y: -d.thigh - .01, rx: Lr[1], rz: Lr[1] }], seg: 8, color: c.trousers, seed: 100 })));
    kn.add(mesh(blob({ detail: 1, r: [Lr[1] * 1.02, Lr[1] * 1.02, Lr[1] * 1.04], color: c.trousers, seed: 101, jitter: .05 })));
    const hemR = Lr[2] * 1.12, cuff = O.cuff;
    kn.add(mesh(tube({ rings: [{ y: .02, rx: Lr[1] * .98, rz: Lr[1] }, { y: -d.shin * .5, rx: lerp(Lr[1], Lr[2], .55), rz: lerp(Lr[1], Lr[2], .55) }, { y: -d.shin + (cuff ? .07 : .03), rx: hemR, rz: hemR * .97 }, { y: -d.shin + (cuff ? .06 : .005), rx: hemR * 1.03, rz: hemR }], seg: 8, color: c.trousers, seed: 102 })));
    if (cuff) {
      kn.add(mesh(tube({ rings: [{ y: -d.shin + .085, rx: hemR * 1.16, rz: hemR * 1.13 }, { y: -d.shin + .045, rx: hemR * 1.14, rz: hemR * 1.1 }], seg: 9, color: c.cuff, seed: 103, caps: [false, false] })));
      an.add(mesh(tube({ rings: [{ y: .07, rx: Lr[2] * .7, rz: Lr[2] * .68 }, { y: -.01, rx: Lr[2] * .66, rz: Lr[2] * .64 }], seg: 6, color: S.ankleCol ?? c.fur, seed: 104 })));
    }
    // foot
    const ah = d.ankleH, F = S.foot;
    const foot = blob({ detail: 1, r: [F.w, ah * .62, F.len], color: F.shoe ? c.shoe : c.foot, seed: 105, jitter: .07,
      shape: (q, n) => { q.y = Math.max(q.y, -ah * .5); if (n.z > 0) q.y *= 1 - .35 * n.z; q.x *= 1 + .12 * n.z; } });
    const fm = mesh(foot); fm.position.set(0, -ah * .5, F.len * .42); an.add(fm);
    if (F.shoe) {
      const sole = mesh(tube({ rings: [{ y: 0, rx: F.w * 1.06, rz: F.len * 1.05 }, { y: -ah * .16, rx: F.w * 1.06, rz: F.len * 1.05 }], seg: 8, color: c.sole, seed: 106, jitter: .02, dome: 0 }));
      sole.position.set(0, -ah * .84, F.len * .42); an.add(sole);
      if (c.shoeBand) { const bd = mesh(tube({ rings: [{ y: 0, rx: F.w * 1.02, rz: F.len * .99 }, { y: -ah * .12, rx: F.w * 1.03, rz: F.len * 1.0 }], seg: 8, color: c.shoeBand, seed: 107, caps: [false, false] })); bd.position.set(0, -ah * .62, F.len * .42); an.add(bd); }
    }
  }

  // —— tail ——
  const T = S.tail, n = J.tail.length;
  J.tail.forEach((j, i) => {
    const u0 = i / n, u1 = (i + 1) / n, r0 = lerp(T.r0, T.r1, u0), r1 = lerp(T.r0, T.r1, u1);
    const col = T.color(i, n);
    j.add(mesh(tube({ rings: [{ y: -.01, rx: r0, rz: r0 }, { y: d.tailSeg * .55, rx: lerp(r0, r1, .5) * 1.04, rz: lerp(r0, r1, .5) }, { y: d.tailSeg + .012, rx: r1, rz: r1 }], seg: T.seg ?? 6, color: col, seed: 120 + i, dome: i === n - 1 ? 1.2 : .2 })));
  });

  // —— head + face ——
  const Hd = S.head.kind === 'cat' ? catHead({ ...S.head, col: c }) : mouseHead({ ...S.head, col: c });
  C.face = buildFace(J, Hd, Hd.cfg);
  C.J = J;   // joint map, e.g. C.J.wrR to parent a hand-held prop
  C.pose = P => applyPose(C, P);
  C.setFace = f => C.face.apply(f);
  C.pose({});
  return C;
}
