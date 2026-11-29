// play.js — ANIMATION PLAYGROUND render page: ?c=B|F&ss=2. Same scene (shared/animation/playground.js) for every
// concept; the room is built with the concept's own materials. Contract: render(t), DUR, EV, TEXTS, READY.
import * as THREE from 'three';
import { solve, V, QA } from './shared/animation/rig.js';
import { MATTEO } from './shared/animation/matteo.js';
import { makeStage } from './shared/animation/stage3d.js';
import { sample, DUR, EV, TEXTS, LINES } from './shared/animation/playground.js';
import { makeBedroom, makePhone } from './shared/environments/bedroom.js';

const Q = new URLSearchParams(location.search), CID = Q.get('c') || 'F', SS = +(Q.get('ss') || 2);
const W = innerWidth, H = innerHeight;
const DIRS = { B: 'concept_B_memphis', F: 'concept_F_hybrid_toon' };
const M = await import(`./${DIRS[CID]}/concept.js`);
for (const [f, w] of [['barlow-condensed-latin-800-normal', 800], ['barlow-condensed-latin-600-normal', 600], ['inter-latin-600-normal', 600]]) {
  const ff = new FontFace(f.startsWith('inter') ? 'Inter' : 'Barlow', `url(shared/fonts/${f}.woff2)`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }
const lips = await (await fetch('shared/audio/voice/lips.json')).json().catch(() => ({}));

const st = makeStage({ W, H, ss: SS, bg: CID === 'B' ? '#FFFCF6' : '#2a2631' });
document.getElementById('stage').appendChild(st.renderer.domElement);
const { scene, camera, renderer } = st; camera.near = .3; camera.far = 300;
const K = M.envKit(), room = makeBedroom(K); scene.add(room.group); M.envLights(scene, room);
const body = M.build(JSON.parse(JSON.stringify(MATTEO))); scene.add(body.root);
body.root.traverse(o => { if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
const phone = makePhone(K); scene.add(phone.group); K.outline && K.outline(phone.group);
const ov = document.getElementById('ov'); ov.width = W * SS; ov.height = H * SS; ov.style.width = W + 'px'; ov.style.height = H + 'px'; const g = ov.getContext('2d');

function overlay(s, t) {
  const k = ov.height / 1920; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ov.width, ov.height); g.scale(k, k);
  // phone notification — Swiss-style card (flush left, one signal colour, clip-reveal from below)
  if (s.notif > 0) { const a = s.notif, y = 190 + (1 - a) * 40; g.save(); g.beginPath(); g.rect(64, 150, 952, 280); g.clip(); g.globalAlpha = a;
    g.fillStyle = '#ffffff'; g.fillRect(64, y, 952, 196); g.fillStyle = '#E30613'; g.fillRect(64, y, 14, 196);
    g.fillStyle = '#111'; g.font = '600 26px Inter'; g.fillText('SOFIA · ADESSO', 108, y + 52); g.font = '800 58px Barlow'; g.fillText('Arrivo nella tua città', 106, y + 116); g.fillText('tra 15 giorni!', 106, y + 172); g.restore(); }
  // subtitles (Italian), inside the safe area above the bottom UI band
  const L = LINES.find(l => t >= l.t - .05 && t < l.t + 2.6); if (L) { g.font = '600 52px Inter'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(L.text, 540, 1540); g.fillStyle = '#fff'; g.fillText(L.text, 540, 1540); g.textAlign = 'left'; }
  // closing card
  if (s.title > 0) { g.globalAlpha = s.title; g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, 1080, 1920); g.fillStyle = '#E30613'; g.fillRect(80, 760, 64, 64);
    g.fillStyle = '#f4f1ea'; g.font = '800 132px Barlow'; g.fillText('15 GIORNI', 80, 960); g.fillText('PER RIMEDIARE', 80, 1090); g.font = '600 30px Inter'; g.fillStyle = '#8a877f'; g.fillText(`Character Design Lab · concept ${CID} — ${M.INFO.name}`, 84, 1170); g.globalAlpha = 1; }
}
function draw(t) {
  const s = sample(t, lips);
  body.root.rotation.y = s.P.root.yaw; QA.log = true;
  const S = solve(s.P); body.update(S, t);
  room.chair.position.z = s.chairZ;
  body.root.updateMatrixWorld(true);
  const h = body.parts.handL.group; phone.group.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion())); phone.group.position.copy(h.localToWorld(V(0, -.85, .3 + .09))); phone.draw(s.phoneMsg);
  camera.fov = s.cam.fov; camera.position.set(...s.cam.p); camera.lookAt(...s.cam.t); camera.updateProjectionMatrix();
  renderer.render(scene, camera); overlay(s, t);
}
draw(0); renderer.compile(scene, camera);
window.DUR = DUR; window.EV = EV; window.TEXTS = TEXTS; window.render = draw; window.QA_LAB = () => ({ clamps: QA.clamps.slice(0, 30), n: QA.clamps.length });
window.READY = true;
