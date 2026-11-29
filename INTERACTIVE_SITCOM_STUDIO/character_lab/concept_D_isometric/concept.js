// CONCEPT D — ISOMETRIC CHARACTER PLUS (ref. Isometric People Scene). The style's people are flat three-tone
// figures in true isometric, faceless and seen from behind. "Plus" (declared deviation, asked by the brief): a real
// rotatable 3D figure that keeps the look — UNLIT three-tone colour (top lifted toward #FFF8EA, lit side = base,
// shade side dropped toward #5B4434, chosen from the surface normal), no outline, no highlight, no texture,
// orthographic camera — and adds a small readable face, articulated hands and clothes for close-ups.
import * as THREE from 'three';
import { V } from '../shared/animation/rig.js';
import { makeBody, limbGeo } from '../shared/animation/body3d.js';
import { headGeo, surface, surfaceDir, mouthGeo, setMouthMorphs, browCurve, dropGeo, stinkLines } from '../shared/animation/headkit.js';
import { mulberry, mixHex } from '../shared/animation/util.js';

export const INFO = { id: 'D', name: 'Isometric Character Plus', ortho: true, bg: '#F1E8D8', floor: '#F2E5CE',
  tech: 'three.js r170 · unlit 3-tone ShaderMaterial (normal-banded) · ortho camera (true iso 35.26° available) · no outline · morph mouth · shared IK skeleton' };
// three tones from one base colour, banded by the world normal (top / lit side / shade side) — unlit, like a printed iso plate
export function tri(base, o = {}) {
  const top = new THREE.Color(mixHex(base, '#FFF8EA', .32)), mid = new THREE.Color(base), dark = new THREE.Color(mixHex(base, '#5B4434', .3));
  return new THREE.ShaderMaterial({ side: o.side || THREE.FrontSide, transparent: !!o.transparent, depthWrite: o.depthWrite ?? true,
    uniforms: { top: { value: top }, mid: { value: mid }, dark: { value: dark }, op: { value: o.opacity ?? 1 } },
    vertexShader: `#include <common>
#include <morphtarget_pars_vertex>
varying vec3 vN; void main(){
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed,1.); }`,
    fragmentShader: `uniform vec3 top, mid, dark; uniform float op; varying vec3 vN; void main(){ vec3 n = normalize(vN);
      vec3 c = n.y > .62 ? top : (dot(n, normalize(vec3(.55, 0., .8))) > -.05 ? mid : dark); gl_FragColor = vec4(c, op);
#include <colorspace_fragment>
    }` });
}
const flat = c => new THREE.MeshBasicMaterial({ color: c });

export function kit(spec) {
  const C = { skin: '#D9A882', hair: '#2A2624', top: '#7F98AE', topD: '#6a8399', legs: '#3E4450', shoe: '#EAE2D3', ink: '#2A2E29', accent: '#D0573A', lens: '#e9f2f4', frame: '#2A2624' };
  const R = mulberry(spec.skin.pimpleSeed || 7), K = {};
  K.pelvis = () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 1.6, 6, 14), tri(C.legs)); m.rotation.z = Math.PI / 2; m.scale.set(1, 1, 1.5); m.position.y = -.1; g.add(m); return g; };
  K.belly = () => { const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), tri(C.top)); b.scale.set(2.6, 2.3, 2.45); b.position.set(0, 1.75, .3); g.add(b);
    const skin = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.3, .4, 24), tri(C.skin)); skin.position.set(0, .72, .25); g.add(skin);
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(2.48, 2.48, .3, 24), tri(C.topD)); hem.position.set(0, 1.0, .28); g.add(hem);
    // a sweater with one accent stripe (the style's single accent colour)
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.62, 2.62, .35, 24, 1, true), tri(C.accent)); band.position.set(0, 2.1, .3); band.scale.set(1, 1, .955); g.add(band);
    return g; };
  K.chest = () => { const g = new THREE.Group();
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), tri(C.top)); c.scale.set(2.75, 1.45, 1.95); c.position.set(0, .2, 0); g.add(c);
    const col = new THREE.Mesh(new THREE.TorusGeometry(1.05, .28, 8, 20), tri(C.topD)); col.rotation.x = Math.PI / 2 - .15; col.position.set(0, 1.3, .1); g.add(col);
    if (spec.headset.on === 'neck') { const band = new THREE.Mesh(new THREE.TorusGeometry(1.4, .14, 6, 20, Math.PI * 1.1), tri('#3A3D42')); band.rotation.set(-Math.PI / 2 + .2, 0, -Math.PI * .05); band.position.set(0, 1.5, -.25); g.add(band);
      for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .38, 16), tri('#3A3D42')); cup.rotation.z = Math.PI / 2; cup.rotation.y = s * .5; cup.position.set(s * 1.25, 1.4, .75); g.add(cup); } }
    return g; };
  K.neck = () => { const g = new THREE.Group(); const n = new THREE.Mesh(new THREE.CylinderGeometry(.8, .95, 2.0, 14), tri(C.skin)); n.position.y = .7; g.add(n); return g; };
  K.head = () => {
    const g = new THREE.Group();
    const shape = (p, r) => { const y = p.y / r; p.x *= 1 + .1 * (.1 - y); p.z *= .96; p.y *= 1.08; return p; };
    const head = new THREE.Mesh(headGeo({ r: 1.8, wS: 32, hS: 24, shape, jawY: -.45, jawDrop: .3, puff: .2 }), tri(C.skin)); g.add(head);
    const at = surface(head), atD = surfaceDir(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), tri(C.skin)); e.scale.set(.22, .42, .3); e.position.set(s * 1.86, 0, -.1); g.add(e); }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 10), tri('#d29a76')); nose.position.set(0, -.28, at(0, -.28).p.z + .14); g.add(nose);
    // eyes: dark ovals (the style's people have no eye whites) + lids; small round glasses with a little magnification
    const eyes = []; const lensZ = Math.max(at(.62, .25).p.z, at(-.62, .25).p.z) + .2;
    for (const s of [1, -1]) { const E = new THREE.Group(); E.position.set(s * .62, .25, lensZ - .14); g.add(E);
      const piv = new THREE.Group(); E.add(piv); const pup = new THREE.Mesh(new THREE.CircleGeometry(.16, 18), flat(C.ink)); pup.scale.y = 1.35; piv.add(pup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 8, 28), tri(C.frame)); ring.position.set(s * .62, .25, lensZ); g.add(ring);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(.5, 28), new THREE.MeshBasicMaterial({ color: C.lens, transparent: true, opacity: .18, depthWrite: false })); lens.position.set(s * .62, .25, lensZ - .02); g.add(lens);
      const tmp = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, 1.9), tri(C.frame)); tmp.position.set(s * 1.4, .35, lensZ - 1.0); g.add(tmp);
      eyes.push({ s, piv, pup }); }
    const br = new THREE.Mesh(new THREE.BoxGeometry(.3, .07, .07), tri(C.frame)); br.position.set(0, .3, lensZ); g.add(br);
    const brows = [1, -1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(.72, .13, .1), flat(C.hair)); g.add(m); return { s, m }; });
    const mh = at(0, -.8); const M = new THREE.Group(); M.position.set(0, -.8, mh.p.z + .02); M.scale.setScalar(.85); M.rotation.x = -.15; g.add(M);
    const inner = new THREE.Mesh(mouthGeo(1), new THREE.MeshBasicMaterial({ color: '#5b2f2a', side: THREE.DoubleSide })); M.add(inner);
    const teeth = new THREE.Mesh(new THREE.PlaneGeometry(.6, .13), flat('#F1E8D8')); teeth.position.z = .01; M.add(teeth);
    // hair: one solid helmet shape (the style's people are a hair-coloured circle) with a few greasy flicks
    const H = new THREE.Mesh(new THREE.SphereGeometry(1.88, 30, 16, 0, Math.PI * 2, 0, Math.PI * .55), tri(C.hair)); H.scale.set(1.06, 1.1, 1.06); H.position.set(0, .15, -.1); H.rotation.x = -.55; g.add(H);
    for (let i = 0; i < 22; i++) { const h = atD(i < 8 ? V(-1 + i * .28, .62, 1) : V((R() - .5) * 2.2, .8 + R() * .4, (R() - .5) * 2 - .3)); if (!h) continue; const f = new THREE.Mesh(new THREE.ConeGeometry(.2, .9, 6), tri(C.hair)); f.position.copy(h.p.clone().addScaledVector(h.n, .35)); f.quaternion.setFromUnitVectors(V(0, 1, 0), h.n); f.rotateX((R() - .5) * 1.6); g.add(f); }
    // pimples: flat dots of the accent red (no relief in this style)
    for (let i = 0; i < 9; i++) { const h = at((R() - .5) * 2.4, -.2 + (R() - .5) * 1.4); if (!h || Math.abs(h.p.y - .25) < .5 && Math.abs(Math.abs(h.p.x) - .62) < .55) continue; const d = new THREE.Mesh(new THREE.CircleGeometry(.07 + R() * .04, 10), flat('#c86a4f')); d.position.copy(h.p).add(h.n.clone().multiplyScalar(.01)); d.lookAt(d.position.clone().add(h.n)); g.add(d); }
    const blush = [1, -1].map(s => { const h = at(s * 1.05, -.45); const b = new THREE.Mesh(new THREE.CircleGeometry(.3, 16), new THREE.MeshBasicMaterial({ color: '#D0573A', transparent: true, opacity: 0, depthWrite: false })); b.position.copy(h.p).add(V(0, 0, .02)); b.lookAt(b.position.clone().add(h.n)); g.add(b); return b; });
    const drops = [[-1.1, 1.0], [1.2, .8]].map(([x, y]) => { const d = new THREE.Mesh(dropGeo(.13), tri('#A7C2B2')); const h = at(x, y); d.position.copy(h.p).add(h.n.clone().multiplyScalar(.12)); g.add(d); return d; });
    const fx = new THREE.Group(); g.add(fx);
    const mark = (txt, col) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = col; x.font = '700 110px Georgia, serif'; x.textAlign = 'center'; x.fillText(txt, 64, 104); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); };
    const heart = mark('♥', '#D0573A'); heart.position.set(1.6, 2.6, .4); fx.add(heart);
    const qm = mark('?', '#3D6B59'); qm.position.set(1.7, 2.6, .4); fx.add(qm);
    const ex = mark('!', '#D0573A'); ex.position.set(-1.7, 2.6, .4); fx.add(ex);
    const vein = mark('#', '#D0573A'); vein.scale.setScalar(.5); vein.position.set(.9, 1.2, at(.9, 1.2).p.z + .05); g.add(vein);
    const stink = stinkLines('#A7C2B2', 3); g.add(stink);
    const BROW = { x: .64, y: .74, len: .72, arch: .06 };
    function setFace(F, t = 0) {
      if (!F) return;
      for (const e of eyes) { const L = e.s === 1 ? F.lidL : F.lidR, B = e.s === 1 ? F.browL : F.browR;
        // lids in this graphic style = the dark eye oval itself closing (squash from the top, lift from below), tilted with the brow
        const open = Math.max(.08, 1 - L.up * .92 - L.lo * .45);
        e.piv.position.set(F.gaze[0] * .12, F.gaze[1] * .1 - (1 - open) * .08 + L.lo * .05, 0); e.pup.scale.set(F.pupil * (1 + (1 - open) * .25), F.pupil * 1.35 * open, 1); e.piv.rotation.z = e.s * (B.tilt || 0) * -.25; }
      for (const b of brows) { const B = b.s === 1 ? F.browL : F.browR; const [i, , o] = browCurve(b.s, B, BROW); const mid = i.clone().lerp(o, .5); const h = at(mid.x, mid.y + .2);
        b.m.position.set(mid.x, mid.y + .2, (h ? h.p.z : 1.5) + .06); b.m.rotation.z = Math.atan2(o.y - i.y, o.x - i.x); }
      const m = F.mouth; setMouthMorphs(inner, m); head.morphTargetInfluences[0] = m.open * .8; head.morphTargetInfluences[1] = F.cheek.puff; M.position.y = -.8 - m.open * .1;
      teeth.visible = m.teeth >= 1 && m.open > .03; teeth.position.y = .04 + m.open * .12 + m.smile * .05;
      blush.forEach(b => b.material.opacity = .5 * F.cheek.blush); drops.forEach((d, i) => d.visible = F.fx.sweat > i * .4 + .05);
      heart.visible = F.fx.hearts > .1; qm.visible = F.fx.question > .1; ex.visible = F.fx.shock > .1; vein.visible = F.fx.vein > .1;
      stink.userData.update(F.fx.stink, t, [V(-2, -1.1, -.8), V(2.1, -1.3, -.6), V(.4, 1.1, -1.5)]);
    }
    return { group: g, setFace, head };
  };
  K.upper = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(3.0, .72, .6, 14), tri(C.top))); return g; };
  K.fore = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(2.65, .6, .5, 14), tri(C.top))); return g; };
  K.hand = () => { const g = new THREE.Group(), sk = tri(C.skin);
    const palm = new THREE.Mesh(new THREE.CapsuleGeometry(.36, .35, 4, 10), sk); palm.scale.z = .6; palm.position.y = -.5; g.add(palm);
    const fingers = []; [-.24, 0, .24].forEach(x => { const f1 = new THREE.Group(); f1.position.set(x, -.9, 0); g.add(f1); f1.add(new THREE.Mesh(limbGeo(.3, .12, .11, 8), sk)); const f2 = new THREE.Group(); f2.position.y = -.36; f1.add(f2); f2.add(new THREE.Mesh(limbGeo(.2, .11, .1, 8), sk)); fingers.push([f1, f2, x]); });
    const t1 = new THREE.Group(); t1.position.set(.38, -.35, .08); g.add(t1); t1.add(new THREE.Mesh(limbGeo(.3, .13, .11, 8), sk));
    return { group: g, setGrip(gr) { fingers.forEach(([a, b, x]) => { a.rotation.set(-gr * 1.25, 0, -x * .25 * (1 - gr)); b.rotation.set(-gr * 1.45, 0, 0); }); t1.rotation.set(-.3 - gr * .6, 0, -.6 + gr * .5); } }; };
  K.thigh = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(4.05, .92, .76, 14), tri(C.legs))); return g; };
  K.shin = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(3.75, .76, .58, 14), tri(C.legs))); return g; };
  K.foot = () => { const g = new THREE.Group(); const u = new THREE.Mesh(new THREE.CapsuleGeometry(.55, 1.2, 4, 12), tri(C.shoe)); u.rotation.x = Math.PI / 2; u.position.set(0, -.2, .5); u.scale.set(1.2, 1, 1); g.add(u); return g; };
  return K;
}
export function build(spec) { const b = makeBody(kit(spec), spec); return b; }
export function lights() {}
export function backdrop(scene) {   // a carpet tile with the room's grid, like a floor in the iso plates
  const g = new THREE.Group(); scene.add(g);
  const t = new THREE.Mesh(new THREE.BoxGeometry(16, .6, 16), tri('#F2E5CE')); t.position.y = -.3; g.add(t);
  const lines = new THREE.GridHelper(16, 8, '#E6D8BC', '#E6D8BC'); lines.position.y = .01; g.add(lines);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), new THREE.MeshBasicMaterial({ color: '#5B4434', transparent: true, opacity: .14, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .02; sh.scale.set(1, 1.4, 1); g.add(sh);
}
