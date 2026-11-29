// body3d.js — places a concept's 3D parts on the solved skeleton (rig.js). Each concept supplies a KIT of part
// factories (its own geometry, materials and face technique); the placement, the hands and the contacts are shared.
// Every part is rigid and attached to one joint frame: nothing can stretch; joints are covered by overlapping shells.
import * as THREE from 'three';
import { V, place, BODY } from './rig.js';

const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const _m = new THREE.Matrix4(), _b = [V(), V(), V()];
function basis(obj, x, y, z, p) { _m.makeBasis(x, y, z); obj.quaternion.setFromRotationMatrix(_m); if (p) obj.position.copy(p); }

// hand frame: fingers along local −Y, palm normal along local +Z, thumb side = local +X for both hands (mirrored by scale)
export function handFrame(A, side, chestQ) {
  const f = A.wr.clone().sub(A.el).normalize();
  let fing = A.handDir ? A.handDir.clone() : f.clone();
  const sg = side === 'L' ? 1 : -1;
  const lat = X.clone().multiplyScalar(sg).applyQuaternion(chestQ);
  let n;   // palm normal
  if (A.palm === 'up') n = Y.clone(); else if (A.palm === 'down') n = Y.clone().negate(); else if (A.palm === 'out') n = lat.clone(); else if (A.palm === 'back') n = Z.clone().applyQuaternion(chestQ).negate(); else n = lat.clone().negate();
  n.addScaledVector(fing, -n.dot(fing)); if (n.lengthSq() < 1e-6) n = Z.clone().addScaledVector(fing, -fing.z); n.normalize();
  const y = fing.clone().negate(), z = n, x = new THREE.Vector3().crossVectors(y, z).normalize();
  return { x, y, z };
}

export function makeBody(kit, spec) {
  const root = new THREE.Group(); root.name = 'matteo';
  const P = {};   // parts
  P.pelvis = kit.pelvis(spec); P.belly = kit.belly(spec); P.chest = kit.chest(spec); P.neck = kit.neck(spec);
  P.head = kit.head(spec);                       // { group, setFace(face, t) }
  for (const s of ['L', 'R']) {
    P['upper' + s] = kit.upper(spec, s); P['fore' + s] = kit.fore(spec, s); P['hand' + s] = kit.hand(spec, s);   // hand: { group, setGrip(g, palmUp) , tip }
    P['thigh' + s] = kit.thigh(spec, s); P['shin' + s] = kit.shin(spec, s); P['foot' + s] = kit.foot(spec, s);
  }
  for (const k in P) root.add(P[k].group || P[k]);
  const extra = kit.extra ? kit.extra(spec, root) : null;

  function update(S, t = 0) {
    const g = k => P[k].group || P[k];
    basis(g('pelvis'), ..._b.map((v, i) => [X, Y, Z][i].clone().applyQuaternion(S.pelvis.q)), S.pelvis.p);
    g('belly').position.copy(S.pelvis.p); g('belly').quaternion.copy(S.chest.q1);
    g('chest').position.copy(S.chest.p); g('chest').quaternion.copy(S.chest.q);
    g('neck').position.copy(S.neck.p); g('neck').quaternion.copy(S.chest.q.clone().slerp(S.head.q, .5));
    g('head').position.copy(S.head.p); g('head').quaternion.copy(S.head.q);
    P.head.setFace && P.head.setFace(S.face, t, S);
    for (const s of ['L', 'R']) {
      const A = S.arm[s], L = S.leg[s], sg = s === 'L' ? 1 : -1;
      const fwd = Z.clone().applyQuaternion(S.chest.q);
      place(g('upper' + s), A.sh, A.el, fwd); place(g('fore' + s), A.el, A.wr, fwd);
      const hf = handFrame(A, s, S.chest.q); const H = g('hand' + s);
      basis(H, hf.x, hf.y, hf.z, A.wr); H.scale.x = sg;   // left/right mirror, same geometry: same finger count by construction
      P['hand' + s].setGrip && P['hand' + s].setGrip(A.grip);
      const kf = Z.clone().applyAxisAngle(Y, (S.legYaw || 0) + (L.yaw || 0));
      place(g('thigh' + s), L.hip, L.kn, X); place(g('shin' + s), L.kn, L.an, X);
      const F = g('foot' + s); F.position.copy(L.an); F.rotation.set(0, (L.yaw || 0), 0); F.rotateX(L.toe || 0);
    }
    extra && extra.update && extra.update(S, t);
  }
  return { root, parts: P, update, extra };
}

// a capsule-like rigid limb shell running along −Y from its pivot (radius r0 at the pivot, r1 at the end)
export function limbGeo(len, r0, r1, radial = 10, n = 6) {
  const prof = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * i / n; prof.push(new THREE.Vector2(Math.sin(a) * r0, Math.cos(a) * r0)); }        // top cap: pole → equator
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * i / n; prof.push(new THREE.Vector2(Math.cos(a) * r1, -len - Math.sin(a) * r1)); } // bottom cap: equator → pole
  prof.reverse();   // bottom → top: outward-facing triangles
  const g = new THREE.LatheGeometry(prof, radial); g.computeVertexNormals(); return g;
}
