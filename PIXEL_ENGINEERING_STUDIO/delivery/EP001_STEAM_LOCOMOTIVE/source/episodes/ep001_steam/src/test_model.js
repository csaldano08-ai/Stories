// quick model check: ?test=model&aw=270|360|540&yaw=..&th=..&cut=1
import * as THREE from 'three';
import { makePixelPipeline } from '../engine/pixel.js';
import { buildLocomotive } from '../engine/locomotive.js';
import { makeCut } from '../engine/cutaway.js';
export async function run(Q) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, stencil: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight); renderer.localClippingEnabled = true;
  document.getElementById('stage').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9a070');
  scene.add(new THREE.HemisphereLight('#ffe2c0', '#4a3a5a', 1.3)); const sun = new THREE.DirectionalLight('#fff0d0', 2.0); sun.position.set(-6, 10, 8); scene.add(sun);
  const L = buildLocomotive(); scene.add(L.root);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.MeshToonMaterial({ color: '#7a6a62' })); g.rotation.x = -Math.PI / 2; scene.add(g);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 5);
  const cut = makeCut(scene, plane, [...L.P.shells.map(([m, c]) => ({ mesh: m, cap: c })), { mesh: L.P.water, cap: '#3f8fd8' }, { mesh: L.P.waterLegs, cap: '#3f8fd8' }, { mesh: L.P.firebox, cap: '#7a3a30' }]);
  const AW = +(Q.get('aw') || 360), PL = makePixelPipeline(renderer, { outW: innerWidth, outH: innerHeight, artW: AW, artH: Math.round(AW * innerHeight / innerWidth), ss: 2 });
  const cam = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, .3, 300);
  window.render = t => { const th = +(Q.get('th') || 0) + t * 2; L.update(th); plane.constant = Q.get('cut') ? 0 : 5; cut.update();
    const yaw = +(Q.get('yaw') || 30) * Math.PI / 180, d = +(Q.get('d') || 30), tg = new THREE.Vector3(+(Q.get('tx') || 0), +(Q.get('ty') || 2), 0);
    cam.position.set(tg.x + Math.sin(yaw) * d, tg.y + +(Q.get('el') || 3), tg.z + Math.cos(yaw) * d); cam.lookAt(tg); cam.updateMatrixWorld(); PL.render(scene, cam); };
  window.DUR = 10; window.READY = true;
}
