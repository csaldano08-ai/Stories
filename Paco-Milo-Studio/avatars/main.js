// Social profile pictures — square portraits of the two series characters (models reused exactly, no redesign).
//   ?app=avatars&v=a   duo against the golden piazza        ?app=avatars&v=b   duo on the series navy with a gold halo
// Deterministic still: window.render(t) ignores t. Compose for a circular crop: both faces inside the inscribed circle.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { buildMilo } from '../assets/characters/models/milo.js';
import { buildPaco } from '../assets/characters/models/paco.js';
import { buildPiazza } from '../assets/environments/piazza.js';
import { lightRig } from '../assets/lighting/studio.js';
import { POSES } from '../assets/characters/rigs/poses.js';
import { normFace } from '../engine/act.js';
import { DEG } from '../engine/facet.js';

const QS = new URLSearchParams(location.search), VAR = QS.get('v') || 'a';
const W = innerWidth, H = innerHeight, SSAA = +(QS.get('ssaa') ?? 1);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
document.getElementById('ov').style.display = 'none';
const scene = new THREE.Scene(); scene.background = new THREE.Color(VAR === 'b' ? '#2b4258' : '#e9e2d2');
const camera = new THREE.PerspectiveCamera(30, W / H, .1, 400);
const V = (...a) => new THREE.Vector3(...a);

if (VAR === 'a') buildPiazza(scene);
const L = lightRig(scene, 'golden', { extent: 9, target: [0, 0, -1.2], shadowMap: 2048, shadowSoft: 3 });
L.key.position.set(-5.5, 6.5, 6.5); L.key.color.set('#ffe6c6'); L.key.intensity = 2.7; L.hemi.color.set('#d4e2ee'); L.hemi.groundColor.set('#d8c3a2'); L.hemi.intensity = 1.05; L.key.target.position.set(0, 1.5, 0);

if (VAR === 'b') {   // gold halo + soft ring behind the pair (unlit, so it stays a clean graphic shape)
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1.2, 96), new THREE.MeshBasicMaterial({ color: '#f6efe0', toneMapped: false }));
  halo.position.set(.02, 1.62, -1.2); scene.add(halo);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.27, 96), new THREE.MeshBasicMaterial({ color: '#F2C14E', toneMapped: false }));
  ring.position.set(.02, 1.62, -1.19); scene.add(ring);
}

const CH = { milo: buildMilo('A'), paco: buildPaco('A') };
const holders = {}; for (const w of ['milo', 'paco']) { holders[w] = new THREE.Group(); holders[w].add(CH[w].root); scene.add(holders[w]); }

// layout per variant: [x, z, body yaw°, head roll°, face]
const BRIGHT = { lid: { up: .02, lo: .12 }, brow: { up: .45, ang: -4 }, mouth: { open: .34, smile: 1, wide: .5, teeth: .85 }, ears: { perk: .55 } };
const BIG = { lid: { up: .1, lo: .2 }, brow: { up: .55, ang: -6 }, mouth: { open: .6, smile: 1, wide: .55, teeth: 1 }, ears: { perk: .5 } };
const CFG = VAR === 'b'
  ? { milo: { x: -.30, z: -.05, ry: 16, roll: 5, face: BIG }, paco: { x: .36, z: .42, ry: -16, roll: -5, face: BRIGHT }, cam: { c: V(.02, 1.62, 0), d: 3.6, fov: 30, aper: 6 } }
  : { milo: { x: -.31, z: -.05, ry: 14, roll: 4, face: BRIGHT }, paco: { x: .36, z: .42, ry: -14, roll: -4, face: BRIGHT }, cam: { c: V(.02, 1.62, 0), d: 3.6, fov: 30, aper: 14 } };
const OV = { cx: QS.get('cx'), cy: QS.get('cy'), d: QS.get('d') };
for (const w of ['milo', 'paco']) {
  const c = CFG[w], P = JSON.parse(JSON.stringify(POSES.stand));
  P.head = [-2, -c.ry * .85, c.roll]; P.neck = [0, -c.ry * .1, 0];
  P.shL = [-6, 0, 10]; P.shR = [-6, 0, 10];
  CH[w].pose(P);
  holders[w].position.set(c.x, 0, c.z); holders[w].rotation.y = c.ry * DEG;
  const F = JSON.parse(JSON.stringify(normFace(c.face))); F.look = [0, 0.02];
  CH[w].setFace({ ...F, blink: 0 });
}

const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: .22, aoScale: 1.5, aoThickness: .7 });
post.bloom.strength = .08; post.bloom.threshold = 1.15;
post.vig.uniforms.amt.value = VAR === 'b' ? .12 : .2; post.vig.uniforms.warm.value = .06; post.vig.uniforms.contrast.value = .07; post.vig.uniforms.sat.value = 1.06;

function draw() {
  const k = CFG.cam, c = k.c.clone(); if (OV.cx) c.x = +OV.cx; if (OV.cy) c.y = +OV.cy;
  camera.fov = k.fov; camera.position.set(c.x, c.y + .02, c.z + (OV.d ? +OV.d : k.d)); camera.lookAt(c); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  post.dof.focus = camera.position.distanceTo(V(0, 1.6, .2)); post.dof.aper = k.aper; post.dof.maxCoc = 9;
  post.composer.render();
}
window.DUR = 1; window.render = () => draw();
draw(); window.DBG = { CH, camera, scene }; window.READY = true;
