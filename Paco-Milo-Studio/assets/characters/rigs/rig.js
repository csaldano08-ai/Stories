// Biped rig shared by every character of the series.
// Joints: root → pelvis → spine → chest → neck → head; chest → shoulder → elbow → wrist → hand (palm, 3 fingers × 2 phalanges, thumb);
// pelvis → hip → knee → ankle; pelvis → tail chain. Right-side limbs live under a mirror group (scale.x = −1), so one pose
// value drives both sides symmetrically ("abduct 20" opens either arm outward). The character faces +z; its left is +x.
import * as THREE from 'three';
import { joint, DEG } from '../../../engine/facet.js';

export function skeleton(d) {
  const J = { root: joint('root') };
  J.pelvis = joint('pelvis', J.root, 0, d.hipY, 0);
  J.spine = joint('spine', J.pelvis, 0, d.spine, 0);
  J.chest = joint('chest', J.spine, 0, d.chestH, 0);
  J.neck = joint('neck', J.chest, 0, d.neckY, d.neckZ || 0);
  J.head = joint('head', J.neck, 0, d.neckLen, 0);
  const mirA = new THREE.Group(); mirA.scale.x = -1; J.chest.add(mirA);
  const mirL = new THREE.Group(); mirL.scale.x = -1; J.pelvis.add(mirL);
  for (const [S, pa, pl] of [['L', J.chest, J.pelvis], ['R', mirA, mirL]]) {
    J['sh' + S] = joint('sh' + S, pa, d.shW, d.shY || 0, d.shZ || 0);
    J['el' + S] = joint('el' + S, J['sh' + S], 0, -d.upper, 0);
    J['wr' + S] = joint('wr' + S, J['el' + S], 0, -d.fore, 0);
    J['hip' + S] = joint('hip' + S, pl, d.hipW, 0, 0);
    J['kn' + S] = joint('kn' + S, J['hip' + S], 0, -d.thigh, 0);
    J['an' + S] = joint('an' + S, J['kn' + S], 0, -d.shin, 0);
  }
  J.tail = [];
  let p = joint('tail0', J.pelvis, 0, d.tailY, d.tailZ);
  J.tail.push(p);
  for (let i = 1; i < d.tailN; i++) { p = joint('tail' + i, p, 0, d.tailSeg, 0); J.tail.push(p); }
  return J;
}

// —— hand: palm + index / middle / ring (2 phalanges each) + thumb. Built for the left hand (palm faces −x at rest). ——
export function buildHand(wr, o, part) {
  const H = { fingers: [], thumb: [] };
  const palm = part.palm(); palm.position.set(0, -o.palmLen * .5, 0); wr.add(palm);
  const zs = [o.spread, 0, -o.spread];
  for (let i = 0; i < 3; i++) {
    const f0 = joint('f' + i + 'a', wr, -o.fingerX, -o.palmLen * .92, zs[i]);
    f0.add(part.phal(o.ph1, o.fr, i));
    const f1 = joint('f' + i + 'b', f0, 0, -o.ph1, 0);
    f1.add(part.phal(o.ph2, o.fr * .92, i + 3, true));
    H.fingers.push([f0, f1]);
  }
  const t0 = joint('t0', wr, -o.fingerX * .6, -o.palmLen * .35, o.spread * 1.55);
  t0.rotation.set(-55 * DEG, 0, -10 * DEG);
  t0.add(part.phal(o.ph1 * .9, o.fr * 1.02, 6));
  const t1 = joint('t1', t0, 0, -o.ph1 * .9, 0); t1.add(part.phal(o.ph2 * .9, o.fr * .95, 7, true));
  H.thumb = [t0, t1];
  return H;
}

// hand pose: curl 0..1 (fist), spread, point (index straight), thumb 0..1 (tucked)
export function poseHand(H, h = {}) {
  const curl = h.curl ?? .25, pt = h.point ?? 0, sp = h.spread ?? 0, th = h.thumb ?? .2;
  H.fingers.forEach(([a, b], i) => {
    const c = i === 0 ? curl * (1 - pt) : curl + (1 - curl) * pt * .9;
    a.rotation.set((i - 1) * sp * 10 * DEG, 0, -c * 80 * DEG);
    b.rotation.set(0, 0, -c * 85 * DEG);
  });
  H.thumb[0].rotation.set((-55 + th * 40) * DEG, 0, (-10 - th * 50) * DEG);
  H.thumb[1].rotation.set(0, 0, -th * 50 * DEG);
}

// —— pose ——
// angles in degrees. sh / hip: [flex (−x = forward), twist, abduct (+ = outward)], applied twist → abduct → flex in the parent frame
// el: [flex] (− bends the forearm forward/up); kn: [flex] (+ bends the shin back); head/neck/chest/spine/pelvis: [pitch, yaw, roll]
export const REST = {
  root: [0, 0, 0], rootY: 0, pelvis: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  shL: [0, 0, 7], shR: [0, 0, 7], elL: [-8], elR: [-8], wrL: [0, 0, 0], wrR: [0, 0, 0],
  hipL: [0, 0, 2], hipR: [0, 0, 2], knL: [0], knR: [0], anL: [0, 0, -2], anR: [0, 0, -2],
  handL: { curl: .25 }, handR: { curl: .25 },
  tail: { base: [-112, 0, 0], curl: 9, side: 0, wave: 0, phase: 0, s: 0 },
};
const set = (j, a, order = 'XYZ') => j.rotation.set((a[0] || 0) * DEG, (a[1] || 0) * DEG, (a[2] || 0) * DEG, order);

export function applyPose(C, P0) {
  const P = { ...REST, ...P0 }, J = C.J;
  J.root.rotation.set(0, (P.root[1] || 0) * DEG, 0); J.root.position.y = P.rootY || 0;
  set(J.pelvis, P.pelvis, 'YXZ'); set(J.spine, P.spine, 'YXZ'); set(J.chest, P.chest, 'YXZ');
  set(J.neck, P.neck, 'YXZ'); set(J.head, P.head, 'YXZ');
  for (const S of ['L', 'R']) {
    set(J['sh' + S], P['sh' + S], 'XZY');
    set(J['el' + S], P['el' + S]);
    set(J['wr' + S], P['wr' + S]);
    set(J['hip' + S], [P['hip' + S][0], P['hip' + S][1], P['hip' + S][2]], 'XZY');
    set(J['kn' + S], P['kn' + S]);
    set(J['an' + S], P['an' + S]);
    if (C.hands) poseHand(C.hands[S], { ...REST['hand' + S], ...P['hand' + S] });
  }
  const T = { ...REST.tail, ...P.tail }, n = J.tail.length;
  J.tail.forEach((j, i) => {
    if (i === 0) { set(j, T.base); return; }
    const u = i / (n - 1), w = Math.sin(T.phase - u * 4.2) * T.wave * u;
    j.rotation.set((T.curl + T.s * Math.sin(u * Math.PI * 1.6)) * DEG, 0, (T.side + w) * DEG);
  });
  // feet stay on the ground: find the lowest sole point and lift/lower the root (only when asked)
  if (P0.ground) groundFeet(C);
}

export function groundFeet(C) {
  let top = C.root; while (top.parent) top = top.parent; top.updateMatrixWorld(true);
  const par = C.root.parent;
  const ys = ['L', 'R'].map(S => { const p = new THREE.Vector3().setFromMatrixPosition(C.J['an' + S].matrixWorld); if (par) par.worldToLocal(p); return p.y; });
  C.root.position.y -= Math.min(...ys) - C.dims.ankleH;
  top.updateMatrixWorld(true);
}

// blend two poses (all numeric leaves), u in 0..1
export function mixPose(a, b, u) {
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k] ?? REST[k], y = b[k] ?? REST[k];
    if (Array.isArray(x)) out[k] = x.map((v, i) => v + ((y?.[i] ?? 0) - v) * u);
    else if (typeof x === 'number') out[k] = x + (y - x) * u;
    else if (x && typeof x === 'object') { out[k] = {}; for (const kk of new Set([...Object.keys(x), ...Object.keys(y || {})])) { const p = x[kk] ?? 0, q = y?.[kk] ?? 0; out[k][kk] = typeof p === 'number' ? p + (q - p) * u : q; } }
    else out[k] = u < .5 ? x : y;
  }
  return out;
}
