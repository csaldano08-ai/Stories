// set check for ep03: ?app=episodes/ep03/preview&cx=&cy=&cz=&lx=&ly=&lz=&fov=
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { buildStreet } from '../../../assets/environments/street.js';
import { buildMilo } from '../../../assets/characters/models/milo.js';
import { buildPaco } from '../../../assets/characters/models/paco.js';
import { lightRig } from '../../../assets/lighting/studio.js';
const QS = new URLSearchParams(location.search), q = (k, d) => +(QS.get(k) ?? d);
const W = innerWidth, H = innerHeight;
await document.fonts.load('800 60px "Barlow Condensed"'); await document.fonts.load('800 60px Montserrat');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(q('fov', 34), W / H, .1, 400);
const S = buildStreet(scene);
const L = lightRig(scene, 'golden', { extent: 10, target: [0, 0, -1], shadowMap: 2048, shadowSoft: 3 });
L.key.position.set(-6.5, 8.5, 7.5); L.key.intensity = 2.6; L.key.target.position.set(0, 0, -1);
const m = buildMilo('A'), p = buildPaco('A'); m.root.position.set(q('mx', -3.3), 0, q('mz', -.5)); p.root.position.set(q('px', -2.5), 0, q('pz', -.3)); scene.add(m.root, p.root);
const post = makePost(renderer, scene, camera, W, H, { ao: true, aoRadius: .22 });
camera.position.set(q('cx', 0), q('cy', 1.5), q('cz', 8)); camera.lookAt(q('lx', 0), q('ly', 1.3), q('lz', -1)); camera.updateMatrixWorld();
post.dof.aper = 2; post.dof.focus = 8;
window.DUR = 1; window.render = () => post.composer.render(); window.render(0); window.READY = true;
// probes: head-space bounds of a character's head meshes (excluding the face rig children of other joints)
window.headInfo = (who) => {
  const C = who === 'milo' ? m : p, hj = C.J.head; scene.updateMatrixWorld(true);
  const inv = hj.matrixWorld.clone().invert(), v = new THREE.Vector3(), out = { all: [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity] };
  const keys = Object.keys(C.J); out.joints = keys.slice(0, 60);
  hj.traverse(o => { if (!o.isMesh) return; const pos = o.geometry.attributes.position; for (let i = 0; i < pos.count; i += 1) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const b = out.all; b[0] = Math.min(b[0], v.x); b[1] = Math.max(b[1], v.x); b[2] = Math.min(b[2], v.y); b[3] = Math.max(b[3], v.y); b[4] = Math.min(b[4], v.z); b[5] = Math.max(b[5], v.z); } });
  // top profile: max y of head vertices in |x| bins (to fit a hat between the ears)
  const bins = {}; hj.traverse(o => { if (!o.isMesh) return; const pos = o.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (Math.abs(v.z) > .12) continue; const k = Math.round(Math.abs(v.x) * 50) / 50; bins[k] = Math.max(bins[k] ?? -9, v.y); } });
  out.topProfile = Object.fromEntries(Object.entries(bins).sort((a, b) => a[0] - b[0]).map(([k, y]) => [k, +y.toFixed(3)]));
  // front surface z at the eye line, by |x| bins
  const fz = {}; hj.traverse(o => { if (!o.isMesh) return; const pos = o.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); const k = Math.round(v.y * 50) / 50; const kx = Math.round(Math.abs(v.x) * 50) / 50; if (kx > .16) continue; const key = k + '|' + kx; fz[key] = Math.max(fz[key] ?? -9, v.z); } });
  out.front = fz; out.headWorldY = hj.getWorldPosition(new THREE.Vector3()).y;
  return out;
};
