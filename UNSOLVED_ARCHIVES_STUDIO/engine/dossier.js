// dossier.js — the investigation desk (2.5D in real 3D): a dark desk under a soft lamp, a manila case folder with a
// hinged cover, evidence cards (real paper thickness, shadows, tiny rotations), photo prints that can show a live
// render of the 3D reconstruction, pins and red threads, typed text, highlighter swipes and category tags.
// The case-file look is a graphic language only: tags say what the information IS (DOCUMENTATO / TESTIMONIANZA /
// IPOTESI / RICOSTRUZIONE), never fake classifications or secret-document stamps.
import * as THREE from 'three';
import { PAL, mat } from './palette.js';

export const TAG = { doc: ['DOCUMENTATO', PAL.petrol], test: ['TESTIMONIANZA', PAL.greyL], hyp: ['IPOTESI — NON CONFERMATA', PAL.red], ill: ['RICOSTRUZIONE ILLUSTRATIVA', PAL.greyM] };

export function makeDesk({ w = 3.2, h = 4.2 } = {}) {
  const g = new THREE.Group(), cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1344; const c = cv.getContext('2d');
  c.fillStyle = '#1a1e21'; c.fillRect(0, 0, 1024, 1344);
  for (let i = 0; i < 2600; i++) { const x = (i * 7919) % 1024, y = (i * 104729) % 1344; c.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},${i % 2 ? 255 : 0},.018)`; c.fillRect(x, y, 2 + (i % 5), 1); }   // faint felt texture
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .95 })); desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; g.add(desk);
  return g;
}
// a paper card: thin box, the front face is a canvas the caller draws on (in card pixels, 1000 px = 1 unit of width)
export function makeCard({ w = .3, h = .4, px = 1000, paper = PAL.paper, draw = null, thick = .0015 } = {}) {
  const W = Math.round(px), H = Math.round(px * h / w), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  c.fillStyle = paper; c.fillRect(0, 0, W, H); const gr = c.createRadialGradient(W / 2, H / 2, W * .2, W / 2, H / 2, W * .8); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(70,55,30,.12)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
  if (draw) draw(c, W, H);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const side = mat(paper), front = new THREE.MeshStandardMaterial({ map: tex, roughness: .9 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, thick, h), [side, side, front, side, side, side]); m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.userData = { w, h, cv, ctx: c, tex, redraw: f => { f(c, W, H); tex.needsUpdate = true; } }; return g;
}
// a photo print with a white border; `texture` may be a render target texture (live reconstruction) or a canvas
export function makePhoto({ w = .26, h = .2, texture, caption = '', tint = true } = {}) {
  const card = makeCard({ w: w + .024, h: h + .05, paper: '#f3efe6', draw: (c, W, H) => { c.fillStyle = '#3b3f43'; c.font = `600 ${Math.round(W * .036)}px "IBM Plex Mono"`; c.fillText(caption, W * .046, H - H * .035); } });
  const pm = new THREE.ShaderMaterial({ uniforms: { map: { value: texture }, dev: { value: 1 }, tint: { value: tint ? 1 : 0 } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D map; uniform float dev, tint; varying vec2 vUv; void main(){ vec3 c = texture2D(map, vUv).rgb; float l = dot(c, vec3(.3, .59, .11));
      vec3 duo = mix(vec3(.08, .16, .18), vec3(.93, .89, .80), smoothstep(.02, .95, l)); c = mix(c, duo, tint * .85); c = mix(vec3(.96, .95, .92), c, dev); gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
    }` });   // archival duotone (petrol → paper) so a 3D render reads as an illustration print; 'dev' = develops from white
  const ph = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); ph.rotation.x = -Math.PI / 2; ph.position.set(0, .0012, -.012); card.add(ph); card.userData.photo = pm; return card;
}
// manila folder: back board + hinged cover (rotate cover.pivot.rotation.z to open), label strip on the tab
export function makeFolder({ w = .62, h = .84, label = '', sub = '' } = {}) {
  const g = new THREE.Group(), manila = mat(PAL.beigeD, { roughness: .9 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, .004, h), manila); back.receiveShadow = true; back.castShadow = true; g.add(back);
  const pivot = new THREE.Group(); pivot.position.set(-w / 2, .006, 0); g.add(pivot);
  const cover = makeCard({ w, h, paper: PAL.beige, thick: .004, draw: (c, W, H) => {
    c.fillStyle = '#1f2326'; c.font = `800 ${W * .07}px "Barlow Condensed"`; c.fillText(label, W * .08, H * .16);
    c.font = `600 ${W * .035}px "IBM Plex Mono"`; c.fillStyle = '#3b3f43'; c.fillText(sub, W * .08, H * .21);
    c.strokeStyle = PAL.red; c.lineWidth = W * .006; c.strokeRect(W * .08, H * .245, W * .5, H * .045); c.fillStyle = PAL.red; c.font = `600 ${W * .03}px "IBM Plex Mono"`; c.fillText('FASCICOLO DEL CASO · RICOSTRUZIONE', W * .095, H * .276); } });
  cover.position.set(w / 2, 0, 0); pivot.add(cover); g.userData = { pivot, cover, w, h }; return g;
}
export function makeThread(a, b, { r = .0016, sag = .01, color = PAL.red } = {}) {   // a red thread between two desk points (sags slightly toward the desk)
  const mid = a.clone().add(b).multiplyScalar(.5); mid.y -= sag; const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, r, 5), new THREE.MeshStandardMaterial({ color, roughness: .7 })); m.castShadow = true; m.userData.curve = curve; return m;
}
export function makePin(color = PAL.red) { const g = new THREE.Group(), head = new THREE.Mesh(new THREE.SphereGeometry(.007, 12, 8), new THREE.MeshStandardMaterial({ color, roughness: .4 })); head.position.y = .008; g.add(head); return g; }

// —— typed-card helpers (canvas drawing in card pixels) ——
export function cardText(c, W, H, { num = '', title = '', tag = 'doc', lines = [], big = '', bigSub = '', src = '' }) {
  const [tagText, tagCol] = TAG[tag]; const m = W * .07;
  c.fillStyle = '#6a6f72'; c.font = `600 ${W * .045}px "IBM Plex Mono"`; c.fillText(num, m, H * .085);
  c.fillStyle = '#16191b'; c.font = `800 ${W * .105}px "Barlow Condensed"`; c.fillText(title, m, H * .17);
  // category chip (what kind of information this is)
  c.font = `600 ${W * .04}px "IBM Plex Mono"`; const tw = c.measureText(tagText).width; c.fillStyle = tagCol; c.fillRect(m, H * .2, tw + W * .05, H * .045); c.fillStyle = '#f1ede4'; c.fillText(tagText, m + W * .025, H * .233);
  if (big) { c.fillStyle = '#16191b'; c.font = `800 ${W * .2}px "Barlow Condensed"`; c.fillText(big, m, H * .45); c.font = `600 ${W * .05}px "Inter"`; c.fillStyle = '#3b3f43'; c.fillText(bigSub, m, H * .52); }
  c.fillStyle = '#26292b'; c.font = `400 ${W * .047}px "IBM Plex Mono"`; let y = big ? H * .62 : H * .34; for (const l of lines) { c.fillText(l, m, y); y += W * .075; }
  if (src) { c.fillStyle = '#6a6f72'; c.font = `400 ${W * .034}px "IBM Plex Mono"`; c.fillText(src, m, H * .95); }
}
export function highlight(c, x, y, w, h, u = 1, color = 'rgba(197,106,95,.35)') { c.fillStyle = color; c.fillRect(x, y, w * u, h); }
