// Carry system (episode 3+, reusable): an object moves between ANCHORS over time — a rest pose in the set, a character's
// hand, a character's head — blending its world transform for a short time at each hand-over, so a grab, a hand-off or
// putting a hat on never pops. Everything is a pure function of t.
//
//   const carry = makeCarry(resolve);
//   carry.add(obj, [{ t: 0, at: 'rest:hat' }, { t: 28.4, at: 'hang:paco:R', blend: .2 }, { t: 29.2, at: 'head:paco:hat', blend: .35 }]);
//   carry.update(t)   // after the actors have posed (joint matrices current)
//
// resolve(spec, t) -> THREE.Matrix4 world transform, or null for "hidden". The episode decides what anchor names mean;
// the helpers below cover the usual ones (hand grips that keep an object upright, head-worn fits).
import * as THREE from 'three';
import { clamp } from './facet.js';

const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _s0 = new THREE.Vector3(), _s1 = new THREE.Vector3();

export function makeCarry(resolve) {
  const items = [];
  return {
    items,
    add(obj, track) { obj.matrixAutoUpdate = false; items.push({ obj, track: [...track].sort((a, b) => a.t - b.t) }); },
    update(t) {
      for (const { obj, track } of items) {
        let i = 0; while (i < track.length - 1 && track[i + 1].t <= t) i++;
        const k = track[i], M1 = resolve(k.at, t);
        let M = M1;
        if (i > 0 && k.blend && t < k.t + k.blend) {
          const M0 = resolve(track[i - 1].at, t);
          if (M0 && M1) {
            const u = ease((t - k.t) / k.blend);
            M0.decompose(_p0, _q0, _s0); M1.decompose(_p1, _q1, _s1);
            _p0.lerp(_p1, u); _p0.y += Math.sin(Math.PI * u) * (k.arc ?? 0);   // optional lift along the way
            M = new THREE.Matrix4().compose(_p0, _q0.slerp(_q1, u), _s0.lerp(_s1, u));
          } else M = M1 ?? M0;
        }
        obj.visible = !!M;
        if (!M) continue;
        // world -> parent space
        const par = obj.parent; par.updateMatrixWorld(true);
        obj.matrix.copy(par.matrixWorld).invert().multiply(M);
        obj.matrixWorldNeedsUpdate = true; obj.updateMatrixWorld(true);   // later items may hang from this one
      }
    },
  };
}

// —— anchor helpers ——
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
// a point in a joint's space, with the object kept UPRIGHT and yawed to `yaw` (radians, world): hangers, held shoes
export function uprightAt(joint, local, yaw, scale = 1) {
  joint.updateWorldMatrix(true, false);
  const p = local.clone().applyMatrix4(joint.matrixWorld);
  return new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(scale, scale, scale));
}
// rigidly in a joint's space (offset matrix): hats and glasses on a head
export function rigidAt(joint, offset) {
  joint.updateWorldMatrix(true, false);
  return joint.matrixWorld.clone().multiply(offset);
}
export const offsetM = (pos, euler = [0, 0, 0], scale = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...euler)), new THREE.Vector3(scale, scale, scale));
// world yaw of a character's body (radians), read from its holder
export function bodyYaw(holder) { holder.updateWorldMatrix(true, false); holder.matrixWorld.decompose(_v, _q, _s); return new THREE.Euler().setFromQuaternion(_q, 'YXZ').y; }
