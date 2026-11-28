// ik.js — rigid-segment placement and analytic two-bone IK (bricks never bend: only joints rotate, segment lengths are constants)
import * as THREE from 'three';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();

// two-bone IK: root a, target c, lengths l1 l2, pole = a point the middle joint bends toward. Returns { b, c (reached), stretch: false }
export function twoBone(a, c, l1, l2, pole) {
  const ac = c.clone().sub(a); let d = ac.length();
  const reach = l1 + l2 - 1e-4, minR = Math.abs(l1 - l2) + 1e-4;
  const dir = ac.clone().normalize();
  const dc = Math.min(Math.max(d, minR), reach);
  const cc = a.clone().addScaledVector(dir, dc);               // the reached end (clamped: a segment never stretches)
  const x = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const toPole = pole.clone().sub(a); toPole.addScaledVector(dir, -toPole.dot(dir)); if (toPole.lengthSq() < 1e-8) toPole.set(0, 0, 1);
  toPole.normalize();
  const b = a.clone().addScaledVector(dir, x).addScaledVector(toPole, h);
  return { b, c: cc, clamped: d > reach || d < minR };
}
// orient a segment group whose geometry runs along local -Y from its pivot: pivot at `from`, pointing at `to`,
// with its local +X as close as possible to `side` (the hinge axis), so knuckles and claws keep a stable roll
export function place(obj, from, to, side = V(1, 0, 0)) {
  _y.copy(from).sub(to).normalize();                         // local +Y points back up the segment
  _x.copy(side).addScaledVector(_y, -side.dot(_y)); if (_x.lengthSq() < 1e-8) _x.set(0, 0, 1).addScaledVector(_y, -_y.z); _x.normalize();
  _z.crossVectors(_x, _y).normalize();
  _m.makeBasis(_x, _y, _z); obj.quaternion.setFromRotationMatrix(_m); obj.position.copy(from);
}
export const lerpV = (a, b, u) => a.clone().lerp(b, u);
