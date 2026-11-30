// figures.js — stylised 3D people for reconstructions: coherent anatomy (fixed bone lengths from the height, joint
// limits), period clothing (1870s merchant navy and civilian), faceless heads (no invented likeness), distinct
// silhouettes per role. Arms and legs are two-bone chains solved analytically (hands and feet land exactly on the
// targets given: oar handles, deck, rail), so grips have contact and limbs never stretch.
import * as THREE from 'three';
import { mat, PAL } from './palette.js';

const cap = (r, len, m, seg = 10) => { const g = new THREE.CapsuleGeometry(r, Math.max(.001, len - 2 * r), 4, seg); g.translate(0, -len / 2, 0); return new THREE.Mesh(g, m); };   // hangs down from its joint
const lathe = (prof, m, seg = 16) => new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);

export const ROLES = {
  captain: { h: 1.78, coat: 'coat', trousers: 'coat', hat: 'cap', top: 'longcoat', skin: 'skin' },
  mate: { h: 1.76, coat: 'coatB', trousers: 'grey', hat: 'cap', top: 'jacket', skin: 'skin' },
  sailor: { h: 1.72, coat: 'wool', trousers: 'greyL', hat: 'knit', top: 'sweater', skin: 'skin' },
  sailor2: { h: 1.75, coat: 'petrolD', trousers: 'grey', hat: 'knit', top: 'sweater', skin: 'skin' },
  steward: { h: 1.70, coat: 'shirt', trousers: 'grey', hat: 'none', top: 'shirt', skin: 'skin' },
  woman: { h: 1.63, coat: 'dress', trousers: 'dress', hat: 'bonnet', top: 'dress', skin: 'skin' },
  child: { h: .88, coat: 'beige', trousers: 'beige', hat: 'bonnet', top: 'dress', skin: 'skin' },
};

export function makeFigure(role = 'sailor', { seed = 1 } = {}) {
  const R = ROLES[role], H = R.h, s = H / 1.75, M = { skin: mat(R.skin), coat: mat(R.coat), trou: mat(R.trousers), boot: mat('ink'), hat: mat('hat'), shirt: mat('shirt') };
  const B = { hipY: .93 * s, thigh: .45 * s, shin: .44 * s, spine: .5 * s, neck: .1 * s, head: .115 * s, shoulderX: .19 * s, upper: .3 * s, fore: .27 * s, hipX: .095 * s };
  if (role === 'child') Object.assign(B, { hipY: .42, thigh: .2, shin: .19, spine: .26, neck: .05, head: .1, shoulderX: .1, upper: .14, fore: .13, hipX: .055 });
  const root = new THREE.Group(), pelvis = new THREE.Group(); pelvis.position.y = B.hipY; root.add(pelvis);
  const chest = new THREE.Group(); chest.position.y = B.spine; pelvis.add(chest);
  const neck = new THREE.Group(); neck.position.y = B.neck * .6; chest.add(neck);
  const head = new THREE.Group(); head.position.y = B.neck + B.head * .9; neck.add(head);
  // torso (by role), head (faceless: skull + subtle ear bumps), hat
  const dressy = R.top === 'dress';
  const torso = lathe([[.001, -B.spine - .02], [.15 * s, -B.spine], [.155 * s, -B.spine * .55], [.165 * s, -.06 * s], [.13 * s, .02 * s], [.06 * s, .06 * s], [.001, .07 * s]], R.top === 'shirt' ? M.shirt : M.coat);
  torso.scale.set(1, 1, .72); chest.add(torso);
  if (R.top === 'longcoat') { const skirt = lathe([[.16 * s, 0], [.19 * s, -.45 * s], [.001, -.45 * s]], M.coat); skirt.scale.set(1, 1, .75); skirt.position.y = -B.spine + .02; chest.add(skirt); }
  if (dressy) { const skirt = lathe([[.15 * s, 0], [.3 * s, -B.hipY + .05], [.001, -B.hipY + .05]], M.coat, 20); skirt.scale.set(1, 1, .85); skirt.position.y = -B.spine + .02; chest.add(skirt); }
  if (R.top === 'sweater') { const band = lathe([[.155 * s, .02], [.16 * s, -.06], [.001, -.06]], mat('greyM')); band.scale.set(1, 1, .72); band.position.y = -B.spine + .05; chest.add(band); }
  const skull = new THREE.Mesh(new THREE.SphereGeometry(B.head, 20, 14), M.skin); skull.scale.set(.9, 1.08, 1); head.add(skull);
  for (const sx of [1, -1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(B.head * .18, 8, 6), M.skin); ear.position.set(sx * B.head * .9, 0, 0); head.add(ear); }
  const hair = new THREE.Mesh(new THREE.SphereGeometry(B.head * 1.02, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), mat(role === 'woman' || role === 'child' ? '#3b2a22' : '#2a2420', { side: THREE.DoubleSide })); hair.position.y = B.head * .1; hair.rotation.x = -.25; head.add(hair);
  if (R.hat === 'cap') { const c = new THREE.Mesh(new THREE.CylinderGeometry(B.head * 1.05, B.head * 1.0, B.head * .55, 18), M.hat); c.position.y = B.head * .85; head.add(c); const brim = new THREE.Mesh(new THREE.CylinderGeometry(B.head * .75, B.head * .75, .012, 18, 1, false, -Math.PI / 2, Math.PI), M.hat); brim.position.set(0, B.head * .62, B.head * .55); brim.scale.set(1, 1, .7); head.add(brim); }
  if (R.hat === 'knit') { const c = new THREE.Mesh(new THREE.SphereGeometry(B.head * 1.06, 16, 10, 0, Math.PI * 2, 0, Math.PI * .55), mat('petrolL')); c.position.y = B.head * .18; head.add(c); }
  if (R.hat === 'bonnet') { const c = new THREE.Mesh(new THREE.SphereGeometry(B.head * 1.12, 16, 10, 0, Math.PI * 2, 0, Math.PI * .6), mat(role === 'child' ? 'paper' : 'greyL')); c.position.set(0, B.head * .05, -B.head * .1); c.rotation.x = -.35; head.add(c); }
  // limbs: shoulder → elbow → wrist, hip → knee → ankle (bone lengths fixed)
  const limb = (parent, at, l1, l2, r, m1, m2, endMesh) => { const a = new THREE.Group(); a.position.copy(at); parent.add(a); a.add(cap(r, l1, m1)); const b = new THREE.Group(); b.position.y = -l1; a.add(b); b.add(cap(r * .86, l2, m2)); const e = new THREE.Group(); e.position.y = -l2; b.add(e); if (endMesh) e.add(endMesh); return { a, b, e, l1, l2 }; };
  const hand = () => { const h = new THREE.Mesh(new THREE.SphereGeometry(.045 * s, 10, 8), M.skin); h.scale.set(.8, 1.25, .55); h.position.y = -.05 * s; return h; };
  const foot = () => { const f = new THREE.Mesh(new THREE.BoxGeometry(.1 * s, .07 * s, .26 * s), M.boot); f.position.set(0, -.03 * s, .07 * s); return f; };
  const sleeve = R.top === 'shirt' ? M.shirt : M.coat;
  const arms = [1, -1].map(sx => limb(chest, new THREE.Vector3(sx * B.shoulderX, -.04 * s, 0), B.upper, B.fore, .048 * s, sleeve, sleeve, hand()));
  const legs = [1, -1].map(sx => limb(pelvis, new THREE.Vector3(sx * B.hipX, 0, 0), B.thigh, B.shin, .062 * s, dressy ? M.coat : M.trou, dressy ? M.coat : M.trou, foot()));
  if (dressy) legs.forEach(l => { l.a.children[0].visible = false; l.b.children[0].visible = false; });   // legs hidden under the dress; the feet remain
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const F = { root, pelvis, chest, neck, head, arms, legs, B, role, H };
  F.reset = () => { pelvis.position.set(0, B.hipY, 0); for (const g of [pelvis, chest, neck, head]) g.rotation.set(0, 0, 0); for (const l of [...arms, ...legs]) { l.a.rotation.set(0, 0, 0); l.b.rotation.set(0, 0, 0); } };
  return F;
}

// two-bone IK: rotate limb so its end reaches `target` (world). Bend plane given by `pole` (world direction).
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
export function reach(limb, target, pole, { bendSign = 1 } = {}) {
  const { a, b, l1, l2 } = limb; a.rotation.set(0, 0, 0); b.rotation.set(0, 0, 0); a.updateMatrixWorld(true);
  const base = a.getWorldPosition(new THREE.Vector3()), toT = target.clone().sub(base); let d = toT.length();
  const dmax = (l1 + l2) * .999, dmin = Math.abs(l1 - l2) * 1.001, clamped = d > dmax || d < dmin; d = Math.min(dmax, Math.max(dmin, d));
  const ang1 = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)), knee = Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2));
  const dir = toT.normalize(), side = new THREE.Vector3().crossVectors(dir, pole).normalize(), bendAxis = side.multiplyScalar(bendSign);
  const upperDir = dir.clone().applyAxisAngle(bendAxis, ang1);   // upper bone direction (world)
  // the bone hangs along local −y: rotate (0,−1,0) → upperDir, expressed in a's parent frame
  const parentQ = a.parent.getWorldQuaternion(new THREE.Quaternion()), inv = parentQ.clone().invert();
  a.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), upperDir.clone().applyQuaternion(inv)); a.updateMatrixWorld(true);
  const lowerDir = upperDir.clone().applyAxisAngle(bendAxis, -(Math.PI - knee)), aQ = a.getWorldQuaternion(new THREE.Quaternion()).invert();
  b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), lowerDir.applyQuaternion(aQ)); b.updateMatrixWorld(true);
  return { clamped, err: limb.e.getWorldPosition(new THREE.Vector3()).distanceTo(target) };
}
// a seated rower: pelvis on the thwart, feet on the stretcher, hands on the oar handle (world), lean with the stroke
export function poseRower(F, { seat, feet, handle, lean = 0, yaw = 0 }) {
  F.reset(); F.root.position.copy(seat).add(new THREE.Vector3(0, -F.B.hipY, 0)); F.root.rotation.y = yaw; F.root.updateMatrixWorld(true);
  F.chest.rotation.x = lean; F.head.rotation.x = -lean * .6; F.root.updateMatrixWorld(true);
  const res = []; F.arms.forEach((a, i) => res.push(reach(a, handle[i], new THREE.Vector3(0, -1, 0), { bendSign: 1 })));
  F.legs.forEach((l, i) => res.push(reach(l, feet[i], new THREE.Vector3(0, 0, 1), { bendSign: -1 })));
  return res;
}
// standing figure with feet planted at `ground` (world y) and optional hand targets
export function poseStand(F, { at, yaw = 0, ground = 0, lookYaw = 0, breath = 0, hands = null }) {
  F.reset(); F.root.position.set(at.x, ground, at.z); F.root.rotation.y = yaw; F.chest.rotation.x = .02 + breath * .01; F.head.rotation.y = lookYaw; F.root.updateMatrixWorld(true);
  const res = []; F.legs.forEach((l, i) => { const f = l.e.getWorldPosition(new THREE.Vector3()); f.y = ground + .0785 * F.H / 1.75;   /* ankle height so the sole rests on the deck (QA: sole − deck within ±2 mm) */ res.push(reach(l, f, new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), { bendSign: -1 })); });
  if (hands) F.arms.forEach((a, i) => hands[i] && res.push(reach(a, hands[i], new THREE.Vector3(0, -1, 0))));
  else F.arms.forEach((a, i) => { a.a.rotation.z = (i ? -1 : 1) * .08; a.b.rotation.x = -.15; });
  return res;
}
