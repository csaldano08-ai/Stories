import * as THREE from 'three';
import { makeFigure, poseStand, poseRower } from '../engine/figures.js';
import { makeBoat } from '../engine/ship.js';
import { makeFinish } from '../engine/finish.js';
export function run(Q) {
  const W = innerWidth, H = innerHeight, renderer = new THREE.WebGLRenderer({ antialias: false, stencil: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.shadowMap.enabled = true; document.getElementById('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2b3136'); scene.add(new THREE.HemisphereLight('#d8dcdc', '#30363a', 1.3)); const sun = new THREE.DirectionalLight('#fff1dc', 2); sun.position.set(-3, 6, 5); sun.castShadow = true; scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#4a535a' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const roles = ['captain', 'woman', 'child', 'mate', 'sailor', 'sailor2', 'steward']; const log = [];
  roles.forEach((r, i) => { const f = makeFigure(r); scene.add(f.root); log.push(...poseStand(f, { at: new THREE.Vector3(-3 + i * 1.0, 0, 0), yaw: .25 * (i % 2 ? 1 : -1) })); });
  const boat = makeBoat(); boat.position.set(0, .62, 3.2); scene.add(boat); boat.updateMatrixWorld(true);
  const rowers = [0, 1].map(k => makeFigure(k ? 'sailor' : 'mate')); rowers.forEach(f => scene.add(f.root));
  window.render = t => { const ph = t * 2.2, sw = Math.sin(ph);
    rowers.forEach((f, k) => { const x = -.9 + k * 1.0, seat = new THREE.Vector3(x, .62 - .2 + .03, 3.2), hx = x + .35 + sw * .28, hy = .62 - .05 + Math.cos(ph) * .08;
      const handle = [new THREE.Vector3(hx, hy, 3.2 + .18), new THREE.Vector3(hx, hy, 3.2 - .18)], feet = [new THREE.Vector3(x + .62, .62 - .5, 3.2 + .12), new THREE.Vector3(x + .62, .62 - .5, 3.2 - .12)];
      log.push(...poseRower(f, { seat, feet, handle, lean: -sw * .25, yaw: Math.PI / 2 })); });
    const cam = new THREE.PerspectiveCamera(35, W / H, .05, 100); cam.position.set(2.5, 2.2, 8.5); cam.lookAt(0, .9, 1.5); renderer.setRenderTarget(null); renderer.render(scene, cam); };
  window.DUR = 3; window.READY = true; window.QA_FIG = () => ({ n: log.length, clamped: log.filter(r => r.clamped).length, maxErr: Math.max(...log.map(r => r.err)) });
}
