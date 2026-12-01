// demo_common.js — the office/corridor world of the benchmark (same kit, same light rig), for the transition demos
import * as THREE from 'three';
import { gouraud } from '../engine/styles.js';
import { buildSet, PLAN } from '../engine/env.js';
import { envMaterials } from '../engine/envmats.js';
export function buildWorld(S, { ceiling = true } = {}) {
  const id = S.id, scene = new THREE.Scene(); scene.background = new THREE.Color({ A: '#11161a', B: '#3a3f42', C: '#d8d2c2', D: '#cfc6b0', E: '#1a2226' }[id]);
  const M = envMaterials(id, gouraud), { set, parts } = buildSet(M, { ceiling }); scene.add(set);
  set.traverse(o => { if (o.isMesh && S.renderer.shadowMap.enabled) o.castShadow = o.receiveShadow = true; });
  const LI = { A: [.55, 9, 2.2, 3.5], B: [.55, 7, 2.6, 3.0], C: [.6, 6, 2.2, 2.6], D: [.8, 6, 1.8, 2.4], E: [.5, 8, 2.6, 3.2] }[id];
  scene.add(new THREE.HemisphereLight('#b9c6ca', '#2b3034', LI[0]));
  for (const [x, z] of PLAN.lamps) { const p = new THREE.PointLight('#ffe2b8', LI[1], 6.5, 1.6); p.position.set(x, 2.25, z); scene.add(p); }
  const sun = new THREE.DirectionalLight('#dfe9ee', LI[2]); sun.position.set(6.5, 4.6, 8.0); sun.target.position.set(.3, 0, 9.8); scene.add(sun, sun.target);
  if (S.renderer.shadowMap.enabled) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3, bottom: -3, near: 1, far: 16 }); }
  const lampP = new THREE.PointLight('#ffcf8a', LI[1] * .5, 3, 1.8); const lb = parts.deskLamp.userData.bulb.clone(); parts.deskLamp.localToWorld(lb); lampP.position.copy(lb); scene.add(lampP);
  return { scene, set, parts, M, sun };
}
