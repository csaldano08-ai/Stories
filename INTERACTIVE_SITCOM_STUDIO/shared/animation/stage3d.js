// stage3d.js — renderer, camera presets, outline (inverted hull), wireframe and rig overlays shared by the 3D concepts.
import * as THREE from 'three';
import { V } from './rig.js';
import { CAMS } from './views.js';

export function makeStage({ W, H, ss = 2, ortho = false, bg = '#000', toneMap = true }) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(ss); renderer.setSize(W, H);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (toneMap) { renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(bg);
  const camera = ortho ? new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 500) : new THREE.PerspectiveCamera(30, W / H, .2, 600);
  function frame(key, yaw = 0, over = {}) {   // place the camera: orbit `yaw` degrees around the character
    const c = { ...CAMS[key], ...over }, tg = V(...c.t), y = yaw * Math.PI / 180;
    const pos = V(tg.x + Math.sin(y) * c.d * Math.cos(c.el), tg.y + Math.sin(c.el) * c.d, tg.z + Math.cos(y) * c.d * Math.cos(c.el));
    camera.position.copy(pos); camera.lookAt(tg);
    if (ortho) { const hh = c.d * Math.tan(15 * Math.PI / 180); camera.top = hh; camera.bottom = -hh; camera.left = -hh * W / H; camera.right = hh * W / H; camera.near = .1; camera.far = c.d * 4; }
    camera.updateProjectionMatrix(); return tg;
  }
  return { renderer, scene, camera, frame, W, H };
}

// inverted-hull outline with a constant screen width (px at 1080 tall): push vertices along the normal by w × view depth
export function outlineMat(color = '#1d1a22', px = 2.6, H = 1920) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { col: { value: new THREE.Color(color) }, w: { value: px / H * 2 * Math.tan(15 * Math.PI / 180) } },
    vertexShader: `uniform float w; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vec3 n = normalize(normalMatrix * normal);
      float z = -mv.z * (0.2679 * projectionMatrix[1][1]);              // perspective: any fov keeps the same pixel width
      if (projectionMatrix[3][3] > .5) z = 1. / (projectionMatrix[1][1] * 0.2679);   // ortho: constant
      mv.xyz += n * w * z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.);
#include <colorspace_fragment>
    }`,
  });
}
// add an outline shell to every mesh under `root` that is flagged (userData.outline !== false)
export function addOutlines(root, mat) {
  const list = []; root.traverse(o => { if (o.isMesh && o.userData.outline !== false && !o.userData.isOutline) list.push(o); });
  for (const m of list) { const o = new THREE.Mesh(m.geometry, mat); o.userData.isOutline = true; o.castShadow = false; o.renderOrder = -1; if (m.morphTargetInfluences) { o.morphTargetInfluences = m.morphTargetInfluences; o.morphTargetDictionary = m.morphTargetDictionary; } m.add(o); }
}

// wireframe view: the real triangles of every mesh, drawn over a flat grey version of the model
export function setWire(root, on) {
  root.traverse(o => {
    if (!o.isMesh || o.userData.isOutline || o.userData.isWire) return;
    if (on && !o.userData.wire) { const w = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ color: '#7df9ff', wireframe: true, transparent: true, opacity: .55, depthTest: true })); w.userData.isWire = true; if (o.morphTargetInfluences) { w.morphTargetInfluences = o.morphTargetInfluences; w.morphTargetDictionary = o.morphTargetDictionary; } o.add(w); o.userData.wire = w; }
    if (o.userData.wire) o.userData.wire.visible = on;
  });
}
// rig overlay: joints and bones of the solved skeleton (drawn on top)
export function makeRigOverlay() {
  const g = new THREE.Group(); g.renderOrder = 20;
  const jm = new THREE.MeshBasicMaterial({ color: '#ff3355', depthTest: false, transparent: true }), em = new THREE.MeshBasicMaterial({ color: '#ffc83d', depthTest: false, transparent: true });
  const lm = new THREE.LineBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, opacity: .9 });
  function draw(S) {
    g.clear();
    const j = (p, m = jm, r = .22) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), m); s.position.copy(p); s.renderOrder = 21; g.add(s); };
    const b = (a, c) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, c]), lm); l.renderOrder = 20; g.add(l); };
    const P = [S.pelvis.p, S.chest.p, S.neck.p, S.head.p]; for (let i = 0; i < 3; i++) b(P[i], P[i + 1]); P.forEach(p => j(p, jm, .26));
    for (const s of ['L', 'R']) { const A = S.arm[s], L = S.leg[s]; b(S.chest.p, A.sh); b(A.sh, A.el); b(A.el, A.wr); [A.sh, A.el].forEach(p => j(p)); j(A.wr, em);
      b(S.pelvis.p, L.hip); b(L.hip, L.kn); b(L.kn, L.an); [L.hip, L.kn].forEach(p => j(p)); j(L.an, em); }
  }
  return { group: g, draw };
}
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: 0, ...o });
export const shadowAll = (root, cast = true, recv = true) => root.traverse(o => { if (o.isMesh && !o.userData.isOutline && !o.userData.isWire) { o.castShadow = cast; o.receiveShadow = recv; } });
