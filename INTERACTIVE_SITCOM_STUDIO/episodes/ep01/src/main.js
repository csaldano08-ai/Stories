// main.js — "15 giorni per rimediare", Episodio 1, parts 1–3 (?part=1|2|3&ss=…). Concept F (Hybrid 3D Toon).
// Matteo never speaks: a narrator (Chatterbox Multilingual, Italian) tells what happens to him. Each part script
// (part1.js…) returns the channels; this page builds the room, the character, props, mirror, photo set and overlays.
// Contract: render(t), DUR, EV, TEXTS, READY.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { solve, V, QA } from '../shared/animation/rig.js';
import { MATTEO } from '../shared/animation/matteo.js';
import { makeStage } from '../shared/animation/stage3d.js';
import { makeBedroom } from '../shared/environments/bedroom.js';
import * as F from '../concept_F_hybrid_toon/concept.js';
import { overlayRenderer } from './overlay.js';
import { makeChatPhone } from './phone.js';

const Q = new URLSearchParams(location.search), PART = +(Q.get('part') || 1), SS = +(Q.get('ss') || 2);
const W = innerWidth, H = innerHeight;
for (const [f, w] of [['barlow-condensed-latin-800-normal', 800], ['barlow-condensed-latin-600-normal', 600], ['inter-latin-600-normal', 600]]) {
  const ff = new FontFace(f.startsWith('inter') ? 'Inter' : 'Barlow', `url(shared/fonts/${f}.woff2)`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }
const D = await (await fetch('voice/dur.json')).json();
const S = (await import(`./part${PART}.js`)).build(D);

const st = makeStage({ W, H, ss: SS, bg: '#14121a' });
document.getElementById('stage').appendChild(st.renderer.domElement);
const { scene, camera, renderer } = st; camera.near = .3; camera.far = 400;
const K = F.envKit(), room = makeBedroom(K, { time: S.time }); scene.add(room.group);
// lights by time of day (same rig as the playground, re-weighted)
const LG = { hemi: new THREE.HemisphereLight('#ffe9d2', '#4b3f5c', 1.15), sun: new THREE.DirectionalLight('#fff0d6', 1.9), fill: new THREE.DirectionalLight('#ffe2c4', 1.1),
  mon: new THREE.PointLight('#8fd8ff', 22, 16, 1.6), lamp: new THREE.PointLight('#ffc070', 18, 18, 1.6) };
LG.sun.position.set(-10, 26, -24); LG.sun.target.position.set(1, 6, 4); LG.sun.castShadow = true; LG.sun.shadow.mapSize.set(2048, 2048);
Object.assign(LG.sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -14, near: 2, far: 80 }); LG.sun.shadow.bias = -.0006; LG.sun.shadow.normalBias = .03;
LG.fill.position.set(-18, 20, 26); LG.mon.position.copy(room.monitorPos).add(V(-1, -.8, -2.2)); LG.lamp.position.copy(room.lampPos);
scene.add(LG.hemi, LG.sun, LG.sun.target, LG.fill, LG.mon, LG.lamp);
const TIME = {
  night: () => { LG.hemi.color.set('#a6a2c8'); LG.hemi.groundColor.set('#3a2a30'); LG.hemi.intensity = .75; LG.sun.color.set('#a9bcff'); LG.sun.intensity = .4; LG.fill.color.set('#ffd2b0'); LG.fill.intensity = .55; LG.mon.intensity = 26; LG.lamp.intensity = 16; scene.background = new THREE.Color('#0d0c14'); },
  day: () => { LG.hemi.intensity = 1.3; LG.sun.intensity = 2.3; LG.fill.intensity = 1.0; LG.mon.intensity = 8; LG.lamp.intensity = 0; scene.background = new THREE.Color('#1a1820'); },
  evening: () => { LG.hemi.color.set('#ffcfae'); LG.hemi.groundColor.set('#3a2a40'); LG.hemi.intensity = .85; LG.sun.color.set('#ff9a5c'); LG.sun.intensity = 1.6; LG.sun.position.set(-14, 16, -24); LG.fill.color.set('#ffc69a'); LG.fill.intensity = .7; LG.mon.intensity = 14; LG.lamp.intensity = 26; scene.background = new THREE.Color('#15111a'); },
}; TIME[S.time]();

const body = F.build(JSON.parse(JSON.stringify(MATTEO))); scene.add(body.root);
body.root.traverse(o => { if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
const phone = makeChatPhone(K); scene.add(phone.group); K.outline(phone.group);
// chips bag on the desk, a chip that lives in the right hand while he eats
const bag = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), K.M('#e4613f')); bag.scale.set(.8, 1.0, .45); bag.position.set(...(S.bag || [-11.5, 5.6, 2.0]));   /* on the bed, sunk into the duvet (it used to float beside the desk) */ bag.rotation.set(.2, .5, .15); scene.add(bag); K.outline(bag);
const chip = new THREE.Mesh(new THREE.CircleGeometry(.32, 7), K.M('#f2b84b', { side: THREE.DoubleSide })); scene.add(chip);
// mirror (part 2): a real planar reflection of the room and of Matteo (Reflector renders the scene from the mirrored camera)
let mirror = null;
if (S.mirror) { const m = S.mirror; mirror = new Reflector(new THREE.PlaneGeometry(m.w, m.h), { textureWidth: 768, textureHeight: 1536, color: '#d8e2ea' });
  mirror.position.set(...m.p); mirror.rotation.y = m.ry; scene.add(mirror);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(m.w + .7, m.h + .7, .35), K.M('#2b2a33')); fr.position.set(...m.p); fr.rotation.y = m.ry; fr.translateZ(-.2); scene.add(fr); K.outline(fr);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(2.4, .5, 2.4), K.M('#2b2a33')); foot.position.set(m.p[0], .25, m.p[2]); scene.add(foot); }
// photo set (part 1): Matteo in 2019 — the SAME rig and kit with an older look (slim, no spots, no glasses, neat hair)
let photo = null;
if (S.photo) { const g = new THREE.Group(); g.position.set(200, 0, 0); scene.add(g);
  const spec19 = JSON.parse(JSON.stringify(MATTEO)); Object.assign(spec19.build, { weight: -.15 }); Object.assign(spec19.skin, { pimples: 0 }); spec19.glasses.style = 'none'; spec19.hair.style = 'short';
  spec19.top.stains = 0; spec19.headset.on = 'off'; spec19.look = { hood: '#f2efe6', hoodD: '#d9d4c6', pants: '#5a7aa8' };
  const b19 = F.build(spec19); g.add(b19.root);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshBasicMaterial({ color: '#8fd3f4' })); sky.position.set(0, 20, -25); g.add(sky);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(90, 12), new THREE.MeshBasicMaterial({ color: '#2f8fc4' })); sea.position.set(0, 4, -24.5); g.add(sea);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), K.M('#f3dfab')); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; g.add(sand);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: '#fff3b0' })); sun.position.set(14, 34, -24.8); g.add(sun);
  photo = { g, b19 }; }
const ov = document.getElementById('ov'); ov.width = W * SS; ov.height = H * SS; ov.style.width = W + 'px'; ov.style.height = H + 'px';
const OV = overlayRenderer(ov.getContext('2d'), S, PART);

function draw(t) {
  const s = S.sample(t); QA.log = true;
  body.root.position.set(...s.P.root.p); body.root.rotation.y = s.P.root.yaw;
  const Sv = solve(s.P); body.update(Sv, t);
  const bb = body.parts.belly.userData.base || [1, 1, 1]; body.parts.belly.scale.set(bb[0] * (s.belly ?? 1), bb[1], bb[2] * (s.belly ?? 1));
  room.chair.position.z = s.chairZ ?? 0;
  body.root.updateMatrixWorld(true);
  // phone: in the left hand, or lying on the desk
  if (s.phone.where === 'L') { const h = body.parts.handL.group; phone.group.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion())); phone.group.position.copy(h.localToWorld(V(0, -.85, .39))); }
  else { phone.group.position.set(1.6, 7.5, 4.3); phone.group.rotation.set(-Math.PI / 2, 0, .3); }
  phone.draw(s.phone.state, t);
  chip.visible = !!s.chip; if (s.chip) { const h = body.parts.handR.group; chip.position.copy(h.localToWorld(V(0, -1.05, .25))); chip.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion())); }
  room.monitorScreen.material.color.set(s.monitorFlash ? '#ffb0b0' : '#ffffff');
  if (photo) { photo.g.visible = !!s.photoOn; room.group.visible = body.root.visible = !s.photoOn; if (s.photoOn) { photo.b19.update(solve(s.photoPose), t); TIME.day(); LG.hemi.color.set('#ffffff'); } else TIME[S.time](); }
  camera.fov = s.cam.fov || 30; camera.position.set(...s.cam.p); camera.lookAt(...s.cam.t); camera.updateProjectionMatrix();
  renderer.render(scene, camera); OV.draw(s, t);
}
draw(0); renderer.compile(scene, camera);
window.DUR = S.DUR; window.EV = S.EV; window.TEXTS = S.TEXTS; window.render = draw; window.QA_LAB = () => ({ clamps: QA.clamps.slice(0, 30), n: QA.clamps.length });
// rig QA without rendering: every frame at 30 fps → IK clamps (limb would have to stretch / bend past its limit)
window.QA_SWEEP = () => { QA.clamps.length = 0; QA.log = true; const spans = {}; for (let f = 0; f < S.DUR * 30; f++) { const t = f / 30, n0 = QA.clamps.length; solve(S.sample(t).P); for (const c of QA.clamps.slice(n0)) { const miss = Math.abs(c.d - c.dc); const k = c.tag + (miss > .12 ? ' VISIBLE' : ' minor<1.2cm'); (spans[k] = spans[k] || []).push([+t.toFixed(2), c.d, c.dc]); } }
  return { frames: Math.ceil(S.DUR * 30), clampFrames: Object.fromEntries(Object.entries(spans).map(([k, v]) => [k, { n: v.length, runs: v.filter((x, i) => i === 0 || x[0] - v[i - 1][0] > .05 || i === v.length - 1).map(x => x.join(' ')) }])) }; };
window.READY = true;
