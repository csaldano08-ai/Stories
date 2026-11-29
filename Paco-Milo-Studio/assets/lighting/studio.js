// Lighting rigs. Warm Mediterranean sun as key, sky-blue hemisphere fill, a warm rim from behind to cut the silhouette.
// No black anywhere: shadows are lifted by the fill and the bounce from the sand ground.
import * as THREE from 'three';

export const RIGS = {
  // concept studio: late-morning sun from front-left, soft
  studio: { key: ['#fff0dc', 2.5, [-4.5, 7, 6]], fill: ['#e4edf5', '#d9c3a3', 1.1], rim: ['#ffe3c0', 1.7, [4, 4.5, -5]], bounce: ['#f2d6b8', .35, [0, -2, 4]] },
  // golden hour piazza: low warm sun, longer shadows, stronger rim
  golden: { key: ['#ffc98f', 2.8, [-6, 4, 4]], fill: ['#c9d6e6', '#c99a6a', .9], rim: ['#ffb877', 2.0, [5, 3, -5]], bounce: ['#f0b07a', .4, [0, -2, 4]] },
  // noon: high sun, short shadows, cooler fill
  noon: { key: ['#fff1dc', 3.0, [-2, 9, 3]], fill: ['#d7e6f4', '#d9bf98', 1.15], rim: ['#ffe2b8', 1.2, [4, 5, -4]], bounce: ['#f3d2ae', .3, [0, -2, 4]] },
};

export function lightRig(scene, name = 'studio', o = {}) {
  const R = RIGS[name], L = {};
  L.hemi = new THREE.HemisphereLight(R.fill[0], R.fill[1], R.fill[2]); scene.add(L.hemi);
  L.key = new THREE.DirectionalLight(R.key[0], R.key[1]); L.key.position.set(...R.key[2]); L.key.castShadow = true;
  L.key.shadow.mapSize.set(o.shadowMap ?? 2048, o.shadowMap ?? 2048); L.key.shadow.bias = -.0004; L.key.shadow.normalBias = .015; L.key.shadow.radius = o.shadowSoft ?? 4;
  const e = o.extent ?? 3.5; Object.assign(L.key.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: .5, far: 30 }); L.key.shadow.camera.updateProjectionMatrix();
  L.key.target.position.set(...(o.target ?? [0, 1, 0])); scene.add(L.key, L.key.target);
  L.rim = new THREE.DirectionalLight(R.rim[0], R.rim[1]); L.rim.position.set(...R.rim[2]); scene.add(L.rim);
  L.bounce = new THREE.DirectionalLight(R.bounce[0], R.bounce[1]); L.bounce.position.set(...R.bounce[2]); scene.add(L.bounce);
  return L;
}
