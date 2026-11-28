// main.js — THE LAST BATTERY. ?mode=sheet (model-sheet renders), ?mode=test&id=… (rig tests), default = the film
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makeRobot, makeBattery, R } from './robot.js';
import { makeDog, D } from './dog.js';
import { V } from './ik.js';

const Q = new URLSearchParams(location.search), MODE = Q.get('mode') || 'film';
const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(+(Q.get('ss') || 2)); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, .3, 3000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: +(Q.get('ss') || 2), ao: true, aoRadius: 1.6, aoThickness: 1.5, aoAmt: .85 });
post.bloom.strength = .18; post.bloom.threshold = 1.1;
post.vig.uniforms.amt.value = .22; post.vig.uniforms.warm.value = -.25; post.vig.uniforms.contrast.value = .16; post.vig.uniforms.sat.value = 1.08;
window.DBG = { scene, camera, post };

async function studio() {   // neutral model-sheet studio: curved grey sweep, daylight studio HDRI, softboxes
  const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
  hdr.mapping = THREE.EquirectangularReflectionMapping; scene.environment = hdr; scene.environmentIntensity = .5;
  scene.background = new THREE.Color('#b9bec2');
  const sweep = new THREE.Mesh(new THREE.CylinderGeometry(60, 60, 80, 64, 1, true, Math.PI * .5, Math.PI), new THREE.MeshStandardMaterial({ color: '#c3c7ca', roughness: .9, side: THREE.BackSide }));
  sweep.position.set(0, 40, 20); sweep.receiveShadow = true; scene.add(sweep);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#c3c7ca', roughness: .85 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const key = new THREE.DirectionalLight('#fff4e8', 2.6); key.position.set(-30, 50, 40); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 16, bottom: -6, near: 10, far: 140 }); scene.add(key);
  RectAreaLightUniformsLib.init();
  const box = (col, I, w, h, p, at) => { const l = new THREE.RectAreaLight(col, I, w, h); l.position.set(...p); l.lookAt(...at); scene.add(l); };
  box('#fff6ee', 5, 20, 14, [-18, 18, 22], [0, 5, 0]); box('#e4eeff', 7, 18, 9, [16, 14, -20], [0, 6, 0]);
  return key;
}

const robot = makeRobot(), dog = makeDog(), battery = makeBattery();
scene.add(robot.root, dog.root, battery);
let draw = () => {};

if (MODE === 'sheet' || MODE === 'test') {
  await studio();
  const M = await import(MODE === 'sheet' ? './sheet.js' : './tests.js');
  const S = M.setup({ scene, camera, post, robot, dog, battery, Q, V, R, D });
  draw = S.draw; window.DUR = S.dur || 1;
}
if (MODE === 'film') {
  const M = await import('./film.js');
  const S = await M.setupFilm({ scene, camera, post, robot, dog, battery });
  draw = S.draw; window.DUR = S.dur; window.EV = M.EV;
  draw(0); renderer.compile(scene, camera); post.composer.render();   // warm-up: shaders compile before READY, not inside the first captured frame
  post.bloom.strength = .16; post.bloom.threshold = 1.0; post.vig.uniforms.amt.value = .3; post.vig.uniforms.contrast.value = .2; post.vig.uniforms.sat.value = 1.06;
}
window.render = t => { draw(t); post.composer.render(); };
window.READY = true;
