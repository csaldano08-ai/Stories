// rig.js — ONE skeleton for every concept (3D meshes, 2.5D puppets and 2D drawings all read the same solved joints).
// Units: 1 = 10 cm. The character stands on y = 0, faces +Z, his left side is +X.
// Segment lengths are constants: a limb is solved by analytic two-bone IK and can never stretch (clamps are logged).
// Body-shape changes (weight, height of the hair, clothes) never touch these lengths, so every animation survives them.
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// —— proportions (cartoon young adult, ~1.72 m, head ≈ 1/4.4 of the height, not a child: long legs, adult neck) ——
export const BODY = {
  hipY: 8.55, hipX: 1.3,                 // hip joints
  thigh: 4.05, shin: 3.75, ankleY: .55, // leg chain (sum 7.8 ≥ hipY − ankleY = 7.75: knees just unlocked when standing)
  spine: 3.3, neck: 1.0,                // pelvis → chest joint → neck base
  shoulderX: 2.25, shoulderY: 1.05,     // shoulder joints relative to the chest joint
  upper: 3.0, fore: 2.75, hand: 1.35,   // arm chain, hand = wrist → finger tips
  headUp: 2.85,                          // neck base → head centre
};

// —— joint limits (radians) ——
export const LIMITS = {
  elbow: [0.05, 2.55], knee: [0.02, 2.6],
  spinePitch: [-.5, .9], spineYaw: [-.7, .7], spineRoll: [-.4, .4],
  headPitch: [-.6, .7], headYaw: [-1.2, 1.2], headRoll: [-.45, .45],
};
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const QA = { clamps: [], log: false };

// two-bone IK. a = root, c = target, pole = where the middle joint should point. Never stretches; respects [minBend, maxBend].
export function twoBone(a, c, l1, l2, pole, lim, tag) {
  const ac = c.clone().sub(a), d = ac.length(), dir = ac.clone().normalize();
  // the bend angle at the middle joint follows from the distance; clamp the distance so the angle stays inside the limits
  const dMax = Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(Math.PI - lim[0]));
  const dMin = Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(Math.PI - lim[1]));
  const dc = clamp(d, dMin, dMax);
  if (QA.log && (d > dMax + 1e-3 || d < dMin - 1e-3)) QA.clamps.push({ tag, d: +d.toFixed(3), dc: +dc.toFixed(3) });
  const x = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const tp = pole.clone().sub(a); tp.addScaledVector(dir, -tp.dot(dir)); if (tp.lengthSq() < 1e-8) tp.set(0, 0, 1); tp.normalize();
  const b = a.clone().addScaledVector(dir, x).addScaledVector(tp, h);
  return { b, c: a.clone().addScaledVector(dir, dc), reached: Math.abs(d - dc) < 1e-3 };
}

// —— default pose: standing, relaxed (slight slouch: the character is lazy) ——
export function restPose() {
  return {
    root: { p: [0, 0, 0], yaw: 0 },
    hips: { p: [0, BODY.hipY, 0], pitch: 0, roll: 0, yaw: 0 },
    spine: { pitch: .12, yaw: 0, roll: 0 },                  // + pitch = leans forward
    head: { pitch: .06, yaw: 0, roll: 0 },
    // world-space (character root space) targets; poles = where elbows / knees point
    arms: { L: { hand: [2.75, 7.2, .45], pole: [3.4, 9.6, -2.5], palm: 'in', grip: .25 },
            R: { hand: [-2.75, 7.2, .45], pole: [-3.4, 9.6, -2.5], palm: 'in', grip: .25 } },
    legs: { L: { ankle: [1.35, BODY.ankleY, .1], pole: [1.5, 6, 6], toe: 0 },
            R: { ankle: [-1.35, BODY.ankleY, .1], pole: [-1.5, 6, 6], toe: 0 } },
    face: null,                                              // see face.js
  };
}

// solve(pose) → world joints (character root space), frames for every segment, and contact points.
export function solve(P) {
  const S = {};
  const root = new THREE.Matrix4().compose(V(...P.root.p), _q.setFromEuler(_e.set(0, P.root.yaw || 0, 0)), V(1, 1, 1));
  S.root = root;
  const W = v => v.clone().applyMatrix4(root);
  // pelvis frame
  const hq = new THREE.Quaternion().setFromEuler(_e.set(P.hips.pitch || 0, P.hips.yaw || 0, P.hips.roll || 0, 'YXZ'));
  const hipC = V(...P.hips.p);
  S.pelvis = { p: hipC.clone(), q: hq.clone() };
  // spine: pitch/yaw/roll distributed 60 % lower (pelvis → chest), 40 % upper (chest → neck)
  const sp = { pitch: clamp(P.spine.pitch, ...LIMITS.spinePitch), yaw: clamp(P.spine.yaw, ...LIMITS.spineYaw), roll: clamp(P.spine.roll, ...LIMITS.spineRoll) };
  const q1 = hq.clone().multiply(new THREE.Quaternion().setFromEuler(_e.set(sp.pitch * .6, sp.yaw * .6, sp.roll * .6, 'YXZ')));
  const chest = hipC.clone().add(V(0, BODY.spine, 0).applyQuaternion(q1));
  const q2 = q1.clone().multiply(new THREE.Quaternion().setFromEuler(_e.set(sp.pitch * .4, sp.yaw * .4, sp.roll * .4, 'YXZ')));
  const neck = chest.clone().add(V(0, BODY.neck, 0).applyQuaternion(q2));
  S.chest = { p: chest, q: q2.clone(), q1 }; S.neck = { p: neck };
  const hd = { pitch: clamp(P.head.pitch, ...LIMITS.headPitch), yaw: clamp(P.head.yaw, ...LIMITS.headYaw), roll: clamp(P.head.roll, ...LIMITS.headRoll) };
  const q3 = q2.clone().multiply(new THREE.Quaternion().setFromEuler(_e.set(hd.pitch, hd.yaw, hd.roll, 'YXZ')));
  const head = neck.clone().add(V(0, BODY.headUp, 0).applyQuaternion(q3.clone().slerp(q2, .35)));
  S.head = { p: head, q: q3 };
  // arms
  S.arm = {};
  for (const s of ['L', 'R']) {
    const sg = s === 'L' ? 1 : -1, A = P.arms[s];
    const sh = chest.clone().add(V(sg * BODY.shoulderX, BODY.shoulderY, -.15).applyQuaternion(q2));
    const wristT = V(...A.hand);
    const r = twoBone(sh, wristT, BODY.upper, BODY.fore, V(...A.pole), LIMITS.elbow, 'arm' + s);
    S.arm[s] = { sh, el: r.b, wr: r.c, reached: r.reached, grip: A.grip ?? .25, palm: A.palm || 'in', handDir: A.dir ? V(...A.dir).normalize() : null, twist: A.twist || 0 };
  }
  // legs
  S.leg = {};
  for (const s of ['L', 'R']) {
    const sg = s === 'L' ? 1 : -1, Lg = P.legs[s];
    const hip = hipC.clone().add(V(sg * BODY.hipX, -.25, 0).applyQuaternion(hq));
    const r = twoBone(hip, V(...Lg.ankle), BODY.thigh, BODY.shin, V(...Lg.pole), LIMITS.knee, 'leg' + s);
    S.leg[s] = { hip, kn: r.b, an: r.c, reached: r.reached, toe: Lg.toe || 0, yaw: Lg.yaw || 0 };
  }
  S.face = P.face; S.W = W;
  return S;
}

// orient an object whose geometry runs along local −Y from its pivot: pivot at `from`, pointing at `to`, local +X ≈ side
const _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();
export function place(obj, from, to, side = V(1, 0, 0)) {
  _y.copy(from).sub(to).normalize();
  _x.copy(side).addScaledVector(_y, -side.dot(_y)); if (_x.lengthSq() < 1e-8) _x.set(0, 0, 1).addScaledVector(_y, -_y.z); _x.normalize();
  _z.crossVectors(_x, _y).normalize();
  _m.makeBasis(_x, _y, _z); obj.quaternion.setFromRotationMatrix(_m); obj.position.copy(from);
}

// pose blending (for tweens between keys): numbers and [x,y,z] arrays are lerped, strings snap at u ≥ .5
export function mix(a, b, u) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * u;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => mix(x, b[i], u));
  if (a && b && typeof a === 'object') { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = k in a && k in b ? mix(a[k], b[k], u) : (k in b ? b[k] : a[k]); return o; }
  return u < .5 ? a : b;
}
export const deep = o => JSON.parse(JSON.stringify(o));
export function patch(base, p) { const o = deep(base); (function m(t, s) { for (const k in s) { if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && t[k] && typeof t[k] === 'object') m(t[k], s[k]); else t[k] = s[k]; } })(o, p); return o; }

// —— named body poses used by the sheets (and later by the animation playground) ——
export const POSES = {
  stand: {},
  sit: { hips: { p: [0, 5.15, -.6], pitch: -.08 }, spine: { pitch: .18 },
         legs: { L: { ankle: [1.45, BODY.ankleY, 3.35], pole: [1.6, 6, 9] }, R: { ankle: [-1.45, BODY.ankleY, 3.35], pole: [-1.6, 6, 9] } },
         arms: { L: { hand: [1.6, 8.0, 3.4], pole: [4, 8, -2], grip: .3 }, R: { hand: [-1.6, 8.0, 3.4], pole: [-4, 8, -2], grip: .3 } } },
  phone: { spine: { pitch: .16 }, head: { pitch: .34 },   // two-handed hold in front of the chest, screen towards the face
           arms: { L: { hand: [.55, 11.6, 3.25], pole: [4.5, 9, -1], grip: .7, palm: 'back', dir: [-.15, .92, .35] },
                   R: { hand: [-.85, 11.2, 3.15], pole: [-4.5, 9, -1], grip: .45, palm: 'back', dir: [.25, .9, .35] } } },
  despair: { spine: { pitch: -.12 }, head: { pitch: -.35, roll: .1 },
             arms: { L: { hand: [1.5, 16.6, 1.0], pole: [5, 14, -2], grip: .1 }, R: { hand: [-1.5, 16.6, 1.0], pole: [-5, 14, -2], grip: .1 } } },
  hairRub: { head: { pitch: .1, roll: -.08 },
             arms: { R: { hand: [-1.0, 17.0, -.2], pole: [-5.5, 14.5, 0], grip: .45 } } },
  wave: { arms: { L: { hand: [4.6, 14.6, .8], pole: [6, 10, -2], grip: 0, palm: 'out' } } },
  heroic: { spine: { pitch: -.1 }, head: { pitch: -.12, yaw: .2 },
            arms: { L: { hand: [2.6, 12.2, 1.6], pole: [5, 10, -1], grip: 1 }, R: { hand: [-2.1, 8.6, 1.0], pole: [-4, 8, -2], grip: 1 } },
            legs: { L: { ankle: [2.3, BODY.ankleY, .9], pole: [3, 6, 6] }, R: { ankle: [-2.3, BODY.ankleY, -.4], pole: [-3, 6, 6] } } },
};
export const pose = (name, face) => { const p = patch(restPose(), POSES[name] || {}); if (face) p.face = face; return p; };
