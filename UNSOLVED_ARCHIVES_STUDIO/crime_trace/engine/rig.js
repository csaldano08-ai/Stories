// rig.js — CRIME TRACE shared skeleton. One bone hierarchy for every adult character (Mixamo-style names, so motion
// capture or other clips can be retargeted by name), built from body proportions. Rest pose = A-pose (arms 48° down),
// every bone's rest rotation is identity, so a bone's rest direction is simply (child joint − joint) in world space.
// Limbs are posed by two-bone IK (`twoBone`) with a pole vector and joint limits; spine/neck/head by FK.
// Units: metres, character faces +Z, its LEFT side is +X, Y up.
import * as THREE from 'three';

export const HIERARCHY = [   // [bone, parent]
  ['Hips', null], ['Spine', 'Hips'], ['Spine1', 'Spine'], ['Spine2', 'Spine1'], ['Neck', 'Spine2'], ['Head', 'Neck'], ['HeadTop_End', 'Head'],
  ...['Left', 'Right'].flatMap(s => [[`${s}Shoulder`, 'Spine2'], [`${s}Arm`, `${s}Shoulder`], [`${s}ForeArm`, `${s}Arm`], [`${s}Hand`, `${s}ForeArm`],
    [`${s}HandIndex1`, `${s}Hand`], [`${s}HandIndex_End`, `${s}HandIndex1`], [`${s}HandThumb1`, `${s}Hand`], [`${s}HandThumb_End`, `${s}HandThumb1`],
    [`${s}UpLeg`, 'Hips'], [`${s}Leg`, `${s}UpLeg`], [`${s}Foot`, `${s}Leg`], [`${s}ToeBase`, `${s}Foot`], [`${s}Toe_End`, `${s}ToeBase`]]),
];
// joint limits used by the IK and checked by the QA (degrees)
export const LIMITS = { knee: [0, 150], elbow: [0, 150], headYaw: 80, headPitch: [-40, 45], spineTwist: 35, spineBend: [-25, 70] };

export const BODY = {   // proportions as fractions of the height H (adult, stylised but anatomically coherent)
  male: { H: 1.78, sh: .099, hip: .052, chest: .098, armDown: 48 },
  female: { H: 1.66, sh: .094, hip: .058, chest: .09, armDown: 50 },
};

export function restJoints(kind = 'male', over = {}) {
  const B = { ...BODY[kind], ...over }, H = B.H, J = {}, v = (x, y, z) => new THREE.Vector3(x * H, y * H, z * H);
  J.Hips = v(0, .535, 0); J.Spine = v(0, .59, -.006); J.Spine1 = v(0, .655, -.008); J.Spine2 = v(0, .72, -.006);
  J.Neck = v(0, .835, -.012); J.Head = v(0, .878, -.002); J.HeadTop_End = v(0, 1.0, .004);
  const a = B.armDown * Math.PI / 180;
  for (const [s, sx] of [['Left', 1], ['Right', -1]]) {
    const dir = new THREE.Vector3(sx * Math.cos(a), -Math.sin(a), .06).normalize();
    J[`${s}Shoulder`] = v(sx * .022, .8, -.006); J[`${s}Arm`] = v(sx * B.sh, .8, -.01);
    J[`${s}ForeArm`] = J[`${s}Arm`].clone().addScaledVector(dir, .172 * H); J[`${s}Hand`] = J[`${s}ForeArm`].clone().addScaledVector(dir, .155 * H);
    J[`${s}HandIndex1`] = J[`${s}Hand`].clone().addScaledVector(dir, .056 * H); J[`${s}HandIndex_End`] = J[`${s}HandIndex1`].clone().addScaledVector(dir, .052 * H);
    J[`${s}HandThumb1`] = J[`${s}Hand`].clone().addScaledVector(dir, .012 * H).add(v(0, -.004, .016)); J[`${s}HandThumb_End`] = J[`${s}HandThumb1`].clone().addScaledVector(dir, .02 * H).add(v(0, -.01, .022));
    J[`${s}UpLeg`] = v(sx * B.hip, .515, 0); J[`${s}Leg`] = v(sx * (B.hip - .004), .285, .006); J[`${s}Foot`] = v(sx * (B.hip - .006), .046, -.008);
    J[`${s}ToeBase`] = v(sx * (B.hip - .004), .014, .072); J[`${s}Toe_End`] = v(sx * (B.hip - .003), .012, .112);
  }
  return { J, B, H };
}

export function makeSkeleton(kind = 'male', over = {}) {
  const R = restJoints(kind, over), bones = {}, list = [];
  for (const [n, p] of HIERARCHY) { const b = new THREE.Bone(); b.name = n; bones[n] = b; list.push(b);
    const pj = p ? R.J[p] : new THREE.Vector3(); b.position.copy(R.J[n]).sub(pj); if (p) bones[p].add(b); }
  const root = new THREE.Group(); root.name = 'character'; root.add(bones.Hips); root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(list);
  // rest data for the IK: rest directions of every bone towards its (first) child, in world = rest frame
  const restDir = {}; for (const [n, p] of HIERARCHY) if (p) { const d = R.J[n].clone().sub(R.J[p]); if (!restDir[p]) restDir[p] = d.normalize(); }
  const rig = { root, bones, list, skeleton, J: R.J, B: R.B, H: R.H, kind, restDir, hipsRest: bones.Hips.position.clone() };
  rig.len = (a, b) => R.J[a].distanceTo(R.J[b]);
  rig.reset = () => { for (const b of list) b.quaternion.identity(); bones.Hips.position.copy(rig.hipsRest); root.updateMatrixWorld(true); };
  return rig;
}

// ———— posing helpers ————
const _m0 = new THREE.Matrix4(), _m1 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
function basis(d, b, out) { const x = d.clone().normalize(), y = b.clone().sub(x.clone().multiplyScalar(b.dot(x))).normalize(), z = x.clone().cross(y); return out.makeBasis(x, y, z); }
// rotate `bone` so that its rest direction d0 (world) points along `d` and its rest bend direction b0 points towards `b`
export function aim(bone, d0, b0, d, b) {
  basis(d0, b0, _m0); basis(d, b, _m1); _q.setFromRotationMatrix(_m1.multiply(_m0.transpose()));   // world rotation
  bone.parent.getWorldQuaternion(_qp); bone.quaternion.copy(_qp.invert().multiply(_q)); bone.updateMatrixWorld(true);
}
export const wpos = (bone, out = new THREE.Vector3()) => bone.getWorldPosition(out);
// two-bone IK: places `end` joint on `target`; `pole` = world point the middle joint bends towards. Joint limit on the
// middle angle (degrees). Returns { err (m), clamped (target out of reach or limit hit), bend (deg) }.
export function twoBone(rig, upper, lower, endName, target, pole, b0, limit = [0, 150], tip = null) {
  const U = rig.bones[upper], L = rig.bones[lower], E = rig.bones[endName];
  const a = rig.len(upper, lower), c = rig.len(lower, endName), root = wpos(U, new THREE.Vector3());
  const toT = target.clone().sub(root); let dist = toT.length(), clamped = false;
  const maxD = (a + c) * .9995, minR = Math.sqrt(a * a + c * c - 2 * a * c * Math.cos(Math.PI - limit[1] * Math.PI / 180));
  if (dist > maxD) { dist = maxD; clamped = true; } if (dist < minR) { dist = minR; clamped = true; }
  const dir = toT.normalize(), pl = pole.clone().sub(root); const bendDir = pl.sub(dir.clone().multiplyScalar(pl.dot(dir))).normalize();
  const cosA = (a * a + dist * dist - c * c) / (2 * a * dist), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const mid = root.clone().addScaledVector(dir, a * cosA).addScaledVector(bendDir, a * sinA), end = root.clone().addScaledVector(dir, dist);
  aim(U, rig.restDir[upper], b0, mid.clone().sub(root), bendDir);
  aim(L, rig.restDir[lower], b0, end.clone().sub(mid), bendDir);
  const got = wpos(E, new THREE.Vector3()), bend = 180 - THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp((a * a + c * c - dist * dist) / (2 * a * c), -1, 1)));
  return { err: got.distanceTo(target), clamped, bend };
}
// FK with euler (radians) in the bone's rest (= world-aligned) frame
export function fk(bone, x = 0, y = 0, z = 0, order = 'YXZ') { bone.quaternion.setFromEuler(new THREE.Euler(x, y, z, order)); }
export const clampDeg = (v, lo, hi) => THREE.MathUtils.clamp(v, lo * Math.PI / 180, hi * Math.PI / 180);
