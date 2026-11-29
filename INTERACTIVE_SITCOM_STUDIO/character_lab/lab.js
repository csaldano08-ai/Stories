// lab.js — render page for every concept: ?c=A…F&set=sheet|expr|sofia|turn&ss=2 ; render(t) draws view round(t).
// The sheets are made ONLY from these renders of the real models (tools/compose.py tiles them).
import * as THREE from 'three';
import { solve, pose, V, QA, mix } from './shared/animation/rig.js';
import { face, EXPR_ORDER, blink } from './shared/animation/face.js';
import { SHEET_VIEWS } from './shared/animation/views.js';
import { MATTEO } from './shared/animation/matteo.js';
import { makeStage, setWire, makeRigOverlay } from './shared/animation/stage3d.js';

const Q = new URLSearchParams(location.search), CID = Q.get('c') || 'F', SET = Q.get('set') || 'sheet';
const W = innerWidth, H = innerHeight, SS = +(Q.get('ss') || 2);
const DIRS = { A: 'concept_A_lowpoly', B: 'concept_B_memphis', C: 'concept_C_sitcom', D: 'concept_D_isometric', E: 'concept_E_comic_puppet', F: 'concept_F_hybrid_toon' };
const M = await import(`./${DIRS[CID]}/concept.js`);
const spec = JSON.parse(JSON.stringify(MATTEO));
if (SET === 'sofia' && M.SOFIA) Object.assign(spec, M.SOFIA);

export const VIEWS = SET === 'expr' ? EXPR_ORDER.map(e => ({ id: e, label: e.toUpperCase(), cam: 'face', yaw: 16, pose: 'stand', face: e }))
  : SET === 'turn' ? Array.from({ length: 24 }, (_, i) => ({ id: 'turn' + i, cam: 'full', yaw: i * 15, pose: 'stand', face: 'neutro' }))
  : SET === 'sofia' ? [{ id: 'sofia', cam: 'full', yaw: 25, pose: 'stand', face: 'felice' }, { id: 'sofiaface', cam: 'face', yaw: 20, pose: 'stand', face: 'felice' }]
  : SHEET_VIEWS;
window.VIEWS = VIEWS; window.DUR = VIEWS.length;

let draw;
if (M.INFO.kind === '2d') {
  const cv = document.createElement('canvas'); cv.width = W * SS; cv.height = H * SS; cv.style.width = W + 'px'; cv.style.height = H + 'px'; document.getElementById('stage').appendChild(cv);
  const R = await M.create(cv, { W, H, SS, spec, set: SET });
  draw = (v, t) => { const P = v.P || pose(v.pose, face(v.face)); QA.log = true; const S = solve(P); R.draw(v, S, t); };
} else {
  const st = makeStage({ W, H, ss: SS, ortho: !!M.INFO.ortho, bg: M.INFO.bg });
  document.getElementById('stage').appendChild(st.renderer.domElement);
  const { scene, camera, renderer } = st;
  M.lights(scene, st);
  if (M.backdrop) M.backdrop(scene); else {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: M.INFO.floor, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  }
  const body = M.build(spec); scene.add(body.root);
  const rig = makeRigOverlay(); scene.add(rig.group);
  const phone = M.phone ? M.phone() : (() => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.3, .16), new THREE.MeshToonMaterial({ color: '#25232b' })); g.add(b);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), new THREE.MeshBasicMaterial({ color: '#9fe6ff' })); s.position.z = .085; g.add(s); return g; })();
  scene.add(phone);
  draw = (v, t) => {
    const P = v.P || pose(v.pose, face(v.face)); QA.log = true; const S = solve(P);
    body.update(S, t);
    phone.visible = !!v.phone;
    if (v.phone) {   // the phone lives in the left hand: seated on the palm, fingers wrapped over its edge
      const h = body.parts.handL.group; h.updateMatrixWorld(true);
      phone.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion()));   // screen normal = palm normal (screen up, back on the palm)
      phone.position.copy(h.localToWorld(V(0, -.85, .3 + .09)));
    }
    setWire(body.root, !!v.wire); rig.group.visible = !!v.rig; if (v.rig) rig.draw(S);
    if (v.wire) body.root.traverse(o => { if (o.isMesh && o.userData.isOutline) o.visible = false; });
    else body.root.traverse(o => { if (o.isMesh && o.userData.isOutline) o.visible = true; });
    st.frame(v.cam, v.yaw);
    renderer.render(scene, camera);
  };
  window.DBG = { scene, camera, body, st };
}
window.render = t => draw(VIEWS[Math.max(0, Math.min(VIEWS.length - 1, Math.round(t)))], t);

// —— live mode (gallery): a small real-time performance on the same rig — breathing, weight, glances, blinks,
// a phone check (stand → phone → stand, blended pose to pose), the chosen expression or an expression cycle.
// Controls arrive by postMessage {expr, wire, rig, yaw, spin, cam, act}; dragging orbits the camera.
if (Q.get('mode') === 'live') {
  const L = { expr: 'auto', wire: false, rig: false, yaw: 22, spin: false, cam: 'full', act: true };
  addEventListener('message', e => { if (e.data && typeof e.data === 'object') Object.assign(L, e.data); });
  let drag = null; addEventListener('pointerdown', e => drag = [e.clientX, L.yaw]); addEventListener('pointerup', () => drag = null);
  addEventListener('pointermove', e => { if (drag) L.yaw = drag[1] + (e.clientX - drag[0]) * .4; });
  const ez = u => u * u * (3 - 2 * u), t0 = performance.now();
  (function loop() {
    const t = (performance.now() - t0) / 1000, c = t % 12;
    const u = !L.act ? 0 : c < 4 ? 0 : c < 5 ? ez(c - 4) : c < 8 ? 1 : c < 9 ? 1 - ez(c - 8) : 0;
    const ex = L.expr === 'auto' ? EXPR_ORDER[Math.floor(t / 1.6) % EXPR_ORDER.length] : L.expr;
    let P = mix(pose('stand'), pose('phone'), u); let F = face(ex);
    const br = Math.sin(t * 1.7); P.spine.pitch += br * .025; P.hips.p[1] += br * .03; P.head.yaw += Math.sin(t * .55) * .28 * (1 - u); P.head.pitch += Math.sin(t * .8) * .04;
    const bk = (t % 3.3) / .16; if (bk < 1) F = blink(F, Math.sin(bk * Math.PI));
    P.face = F;
    draw({ cam: L.cam, yaw: L.yaw + (L.spin ? t * 15 : 0), wire: L.wire, rig: L.rig, phone: u > .3, P }, t);
    requestAnimationFrame(loop);
  })();
}
window.QA_LAB = () => ({ clamps: QA.clamps.slice(0, 20), n: QA.clamps.length });
window.READY = true;
