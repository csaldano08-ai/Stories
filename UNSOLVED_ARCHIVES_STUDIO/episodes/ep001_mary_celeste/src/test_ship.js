// test_ship.js — the ship on the ocean, several viewpoints (window.render(t) picks one per second of t)
import * as THREE from 'three';
import { buildShip, SHIP_DIM, updateSails } from '../engine/ship.js';
import { makeOcean, makeSky, floatPose } from '../engine/ocean.js';
import { makeFinish } from '../engine/finish.js';
import { PAL } from '../engine/palette.js';
export function run(Q) {
  const W = innerWidth, H = innerHeight, renderer = new THREE.WebGLRenderer({ antialias: false, stencil: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(PAL.fog, 60, 900); scene.add(makeSky());
  const hemi = new THREE.HemisphereLight('#c9d3d6', '#20343a', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.2); sun.position.set(-40, 35, -60); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 200 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
  const ocean = makeOcean(); scene.add(ocean.mesh);
  const S = buildShip({ waterLevel: Q.get('water') ? 1.07 - 3.2 + .16 : null, boatAboard: !!Q.get('boat') }); scene.add(S.root);
  S.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const cam = new THREE.PerspectiveCamera(38, W / H, .1, 5000), FN = makeFinish(renderer, { W, H, ss: +(Q.get('ss') || 1.5) });
  const VIEWS = [[[30, 6, 34], [0, 5, 0]], [[-28, 4, 26], [0, 6, 0]], [[60, 30, 0], [0, 6, 0]], [[8, 12, -24], [0, 4, 0]], [[0, 60, 1], [0, 0, 0]], [[-16, 3.2, 3], [2, 2, 0]]];
  window.render = t => { const i = Math.min(VIEWS.length - 1, Math.floor(t)), [p, tg] = VIEWS[i], T = 10 + t;
    const f = floatPose(0, 0, 0, SHIP_DIM.L, SHIP_DIM.B, T); S.root.position.y = f.y; S.root.rotation.set(f.roll, 0, f.pitch);
    updateSails(S.P.sails, T, 1);
    cam.position.set(...p); cam.lookAt(...tg); cam.updateMatrixWorld(); ocean.update(T, cam, [{ root: S.root, L: SHIP_DIM.L, B: SHIP_DIM.B }]);
    sun.target.position.set(0, 0, 0); FN.renderScene(scene, cam, FN.A); FN.U.blend.value = 0; FN.present(); };
  window.DUR = VIEWS.length; window.READY = true; window.QA_SHIP = () => ({ barrels: S.P.barrels.count, slots: S.P.barrels.slots });
}
