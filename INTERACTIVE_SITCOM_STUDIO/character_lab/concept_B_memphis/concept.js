// CONCEPT B — MEMPHIS CARTOON 3D (ref. Memphis Diorama). Soft simplified vinyl-toy volumes, the Memphis palette,
// a non-realistic material with three flat tones (top lit, sun side, purple shade ≈ base×(.70,.58,.90)) and
// world-space halftone dots inside the shade, printed patterns on clothes (zigzag, dots, stripes), ink outline
// #25214A. Geometric face: triangle nose, round frames, dot pupils, wedge brows, morph-target mouth.
// Declared deviation: the style keeps people tiny and faceless; the brief asks for a lead character with close-ups.
import * as THREE from 'three';
import { V } from '../shared/animation/rig.js';
import { makeBody, limbGeo } from '../shared/animation/body3d.js';
import { headGeo, surface, surfaceDir, mouthGeo, setMouthMorphs, browCurve, dropGeo, stinkLines } from '../shared/animation/headkit.js';
import { addOutlines, outlineMat } from '../shared/animation/stage3d.js';
import { mulberry } from '../shared/animation/util.js';

export const INFO = { id: 'B', name: 'Memphis Cartoon 3D', bg: '#FFFCF6', floor: '#FFD234', ink: '#25214A',
  tech: 'three.js r170 · custom 3-tone ShaderMaterial + world halftone + procedural patterns · inverted-hull ink outline · morph mouth/jaw · shared IK skeleton' };
const SUN = new THREE.Vector3(.45, .8, .55).normalize();
// pat: 0 none, 1 dots, 2 diagonal stripes, 3 zigzag, 4 vertical stripes
export function memphis(base, pat = 0, pcol = '#25214A', o = {}) {
  return new THREE.ShaderMaterial({ side: o.side || THREE.FrontSide,
    uniforms: { base: { value: new THREE.Color(base) }, pc: { value: new THREE.Color(pcol) }, pat: { value: pat }, sun: { value: SUN }, sc: { value: o.scale || 1 } },
    vertexShader: `#include <common>
#include <morphtarget_pars_vertex>
varying vec3 vN; varying vec3 vW; varying vec3 vO; void main(){
#include <beginnormal_vertex>
#include <morphnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
vN = normalize(mat3(modelMatrix) * objectNormal); vec4 w = modelMatrix * vec4(transformed,1.); vW = w.xyz; vO = transformed; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 base, pc, sun; uniform float pat, sc; varying vec3 vN; varying vec3 vW; varying vec3 vO;
    void main(){ vec3 n = normalize(vN); float d = dot(n, sun);
      vec3 c = base; vec3 sh = base * vec3(.70,.58,.90);
      if (pat > .5) { vec2 p = vO.xy * sc * 2.2; float m = 0.;
        if (pat < 1.5) m = step(length(fract(p) - .5), .2);
        else if (pat < 2.5) m = step(.6, fract((p.x + p.y) * .9));
        else if (pat < 3.5) m = step(abs(fract(p.y * .9 + abs(fract(p.x * .9) - .5)) - .5), .12);
        else m = step(.62, fract(p.x * 1.1));
        c = mix(c, pc, m); sh = mix(sh, pc * .8, m); }
      vec3 col = d > .55 ? mix(c, vec3(1.), .12) : (d > .0 ? c : sh);
      if (d <= .0) { vec2 q = gl_FragCoord.xy / 7.; float h = step(length(fract(q) - .5), .22 * clamp(-d * 2. + .3, 0., 1.)); col = mix(col, sh * .82, h); }
      gl_FragColor = vec4(col, 1.);
#include <colorspace_fragment>
    }` });
}

export function kit(spec) {
  const C = { skin: '#FFD9B8', hair: '#6b3d2a', hood: '#FFD234', hoodD: '#F2B800', pants: '#2F5BFF', shoe: '#FFFCF6', frame: '#FF5A5F', lens: '#5CC8FF', ink: '#25214A', pink: '#FF7EB3', mint: '#5EDFB0', lilac: '#B9A0FF' };
  const R = mulberry(spec.skin.pimpleSeed || 7), K = {}, M = memphis;
  K.pelvis = () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CapsuleGeometry(1.2, 1.5, 8, 18), M(C.pants, 4, '#5CC8FF', { scale: 1.1 })); m.rotation.z = Math.PI / 2; m.scale.set(1, 1, 1.55); m.position.y = -.1; g.add(m); return g; };
  K.belly = () => { const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 20), M(C.hood, 3, C.pink, { scale: 1.1 })); b.scale.set(2.75, 2.35, 2.5); b.position.set(0, 1.75, .3); g.add(b);
    const skin = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.42, .45, 30), M(C.skin)); skin.position.set(0, .72, .26); g.add(skin);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(2.55, .22, 10, 34), M(C.hoodD)); hem.rotation.x = Math.PI / 2; hem.position.set(0, .98, .28); g.add(hem);
    // a lilac triangle patch and a mint squiggle on the belly (Memphis marks instead of a logo)
    const tri = new THREE.Mesh(new THREE.ConeGeometry(.55, .25, 3), M(C.lilac)); tri.rotation.x = Math.PI / 2; tri.position.set(-.9, 2.1, 2.62); g.add(tri);
    const sq = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.3, 2.6, 2.4), V(.7, 2.9, 2.35), V(1.1, 2.6, 2.3), V(1.5, 2.9, 2.2)]), 16, .1, 6), M(C.mint)); g.add(sq);
    return g; };
  K.chest = () => { const g = new THREE.Group();
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 20), M(C.hood, 3, C.pink, { scale: 1.1 })); c.scale.set(2.85, 1.45, 2.05); c.position.set(0, .2, 0); g.add(c);
    const hood = new THREE.Mesh(new THREE.TorusGeometry(1.15, .52, 10, 24, Math.PI * 1.3), M(C.hoodD)); hood.rotation.set(Math.PI / 2 - .25, 0, -Math.PI * .65); hood.position.set(0, 1.25, -.7); g.add(hood);
    if (spec.headset.on === 'neck') { const band = new THREE.Mesh(new THREE.TorusGeometry(1.45, .17, 8, 26, Math.PI * 1.1), M(C.lilac)); band.rotation.set(-Math.PI / 2 + .2, 0, -Math.PI * .05); band.position.set(0, 1.45, -.25); g.add(band);
      for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .45, 20), M(C.mint)); cup.rotation.z = Math.PI / 2; cup.rotation.y = s * .5; cup.position.set(s * 1.3, 1.35, .75); g.add(cup); } }
    return g; };
  K.neck = () => { const g = new THREE.Group(); const n = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.05, 1.9, 18), M(C.skin)); n.position.y = .6; g.add(n); return g; };
  K.head = () => {
    const g = new THREE.Group();
    const shape = (p, r) => { const y = p.y / r; p.x *= 1 + .1 * (-y); p.z *= .92; p.y *= 1.02; if (y < -.3 && p.z > 0) p.z += .2 * (p.z / r) * Math.min(1, (-.3 - y) / .5); return p; };   // a soft rounded square-ish dome
    const head = new THREE.Mesh(headGeo({ r: 2.15, wS: 40, hS: 30, shape, jawY: -.5, jawDrop: .4, puff: .25 }), M(C.skin)); g.add(head);
    const at = surface(head), atD = surfaceDir(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(.32, .16, 8, 16), M(C.skin)); e.position.set(s * 2.12, .1, -.15); e.rotation.y = Math.PI / 2; e.scale.set(1, 1.4, 1); g.add(e); }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.42, .95, 3), M(C.pink)); nose.rotation.x = Math.PI / 2 - .35; nose.position.set(0, -.35, at(0, -.35).p.z + .38); g.add(nose);   // geometric triangle nose
    const eyes = []; const lensZ = Math.max(at(.8, .3).p.z, at(-.8, .3).p.z) + .3;
    for (const s of [1, -1]) {
      const fr = new THREE.Mesh(new THREE.TorusGeometry(.74, .15, 10, 32), M(C.frame)); fr.position.set(s * .86, .3, lensZ); g.add(fr);
      const white = new THREE.Mesh(new THREE.CircleGeometry(.6, 30), new THREE.MeshBasicMaterial({ color: '#FFFCF6' })); white.position.set(s * .86, .3, lensZ - .12); g.add(white);
      const piv = new THREE.Group(); piv.position.set(s * .86, .3, lensZ - .1); g.add(piv);
      const pup = new THREE.Mesh(new THREE.CircleGeometry(.2, 20), new THREE.MeshBasicMaterial({ color: C.ink })); piv.add(pup);
      const hl = new THREE.Mesh(new THREE.CircleGeometry(.06, 10), new THREE.MeshBasicMaterial({ color: '#FFFCF6' })); hl.position.set(.07, .07, .005); pup.add(hl);
      // lids: two flat skin semicircles sliding inside the frame (graphic lids, like printed shapes)
      // lids: skin discs hinged at the top / bottom of the eye, scaled down over it (curved lid edge), clipped by the frame ring
      const lid = new THREE.Mesh(new THREE.CircleGeometry(.62, 30).translate(0, -.62, 0), M(C.skin)); lid.position.set(s * .86, .92, lensZ - .09); lid.userData.outline = false; g.add(lid);
      const lidLo = new THREE.Mesh(new THREE.CircleGeometry(.62, 30).translate(0, .62, 0), M(C.skin)); lidLo.position.set(s * .86, -.32, lensZ - .09); lidLo.userData.outline = false; g.add(lidLo);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(.64, 30), new THREE.MeshBasicMaterial({ color: C.lens, transparent: true, opacity: .16, depthWrite: false })); glass.position.set(s * .86, .3, lensZ + .02); glass.userData.outline = false; g.add(glass);
      const tmp = new THREE.Mesh(new THREE.BoxGeometry(.13, .15, 2.3), M(C.frame)); tmp.position.set(s * 1.72, .45, lensZ - 1.2); g.add(tmp);
      [white, pup, hl].forEach(o => o.userData.outline = false);
      eyes.push({ s, piv, pup, lid, lidLo, cx: s * .86 });
    }
    const br = new THREE.Mesh(new THREE.BoxGeometry(.3, .14, .14), M(C.frame)); br.position.set(0, .42, lensZ); g.add(br);
    const brows = [1, -1].map(s => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.06, .2, 1.15, 3), M(C.hair)); m.scale.z = .45; g.add(m); return { s, m }; });   // flat wedge brows (thick inner end)
    const mh = at(0, -1.0); const Mo = new THREE.Group(); Mo.position.set(0, -1.0, mh.p.z + .03); Mo.scale.setScalar(1.3); Mo.rotation.x = -.2; g.add(Mo);
    const inner = new THREE.Mesh(mouthGeo(1), new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.DoubleSide })); inner.userData.outline = false; Mo.add(inner);
    const tongue = new THREE.Mesh(new THREE.CircleGeometry(.22, 16), new THREE.MeshBasicMaterial({ color: C.pink })); tongue.scale.set(1.3, .6, 1); tongue.position.z = .005; tongue.userData.outline = false; Mo.add(tongue);
    const teeth = new THREE.Mesh(new THREE.PlaneGeometry(.66, .15), new THREE.MeshBasicMaterial({ color: '#FFFCF6' })); teeth.position.z = .008; teeth.userData.outline = false; Mo.add(teeth);
    // hair: soft rounded blobs, oily, with a zigzag cowlick
    const H = new THREE.Group(); g.add(H);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 16, 0, Math.PI * 2, 0, Math.PI * .5), M(C.hair, 2, '#4a2a1c', { scale: 1.6 })); cap.scale.set(1.07, 1.12, 1.05); cap.position.set(0, .22, -.12); cap.rotation.x = -.6; H.add(cap);
    for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, el = .35 + R() * 1.0; const h = atD(V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el) - .25)); if (!h) continue;
      const b = new THREE.Mesh(new THREE.SphereGeometry(.5 + R() * .3, 14, 10), M(C.hair)); b.scale.set(1, .6, 1); b.position.copy(h.p.clone().addScaledVector(h.n, .2)); b.quaternion.setFromUnitVectors(V(0, 1, 0), h.n); H.add(b); }
    const zz = []; for (let i = 0; i < 6; i++) zz.push(V((i % 2 ? .25 : -.25), 2.15 + i * .22, -.2 - i * .05));
    const cow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(zz, false, 'catmullrom', .05), 30, .12, 6), M(C.hair)); H.add(cow);
    for (let i = 0; i < 5; i++) { const x = -1.0 + i * .5; const t = at(x * .8, 1.95), e = at(x + .1, 1.55); if (!t || !e) continue; const f = new THREE.Mesh(new THREE.CapsuleGeometry(.16, t.p.distanceTo(e.p), 4, 8), M(C.hair)); f.position.copy(t.p.clone().lerp(e.p, .5).add(V(0, 0, .15))); f.quaternion.setFromUnitVectors(V(0, 1, 0), t.p.clone().sub(e.p).normalize()); H.add(f); }
    // pimples as Memphis confetti: tiny coral triangles and dots
    for (let i = 0; i < spec.skin.pimples; i++) { const h = at((R() - .5) * 3, -.3 + (R() - .5) * 1.8); if (!h || (Math.abs(h.p.y - .3) < .8 && Math.abs(Math.abs(h.p.x) - .86) < .8)) continue;
      const p = new THREE.Mesh(i % 2 ? new THREE.CircleGeometry(.09, 10) : new THREE.CircleGeometry(.12, 3), new THREE.MeshBasicMaterial({ color: '#FF5A5F' })); p.position.copy(h.p).add(h.n.clone().multiplyScalar(.015)); p.lookAt(p.position.clone().add(h.n)); p.rotateZ(R() * 3); p.userData.outline = false; g.add(p); }
    const blush = [1, -1].map(s => { const h = at(s * 1.3, -.6); const b = new THREE.Mesh(new THREE.CircleGeometry(.36, 20), new THREE.MeshBasicMaterial({ color: C.pink, transparent: true, opacity: 0, depthWrite: false })); b.position.copy(h.p).add(V(0, 0, .03)); b.lookAt(b.position.clone().add(h.n)); b.userData.outline = false; g.add(b); return b; });
    const drops = [[-1.4, 1.25], [1.5, 1.0], [-1.75, .4]].map(([x, y]) => { const d = new THREE.Mesh(dropGeo(.16), M('#5CC8FF')); const h = at(x, y); d.position.copy(h.p).add(h.n.clone().multiplyScalar(.14)); g.add(d); return d; });
    const fx = new THREE.Group(); g.add(fx);
    const hs = new THREE.Shape(); hs.moveTo(0, -.5); hs.bezierCurveTo(-.9, .1, -.4, .75, 0, .32); hs.bezierCurveTo(.4, .75, .9, .1, 0, -.5);
    const hearts = [[-1.9, 3.0, .7], [1.8, 3.3, .55]].map(([x, y, s]) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: .15, bevelEnabled: false }), M('#FF5A5F', 1, '#FFFCF6')); m.position.set(x, y, .5); m.scale.setScalar(s); fx.add(m); return m; });
    const shock = new THREE.Group(); fx.add(shock); for (let i = 0; i < 8; i++) { const a = -.2 + i / 7 * (Math.PI + .4); const l = new THREE.Mesh(new THREE.ConeGeometry(.18, .8, 3), M(i % 2 ? '#FFD234' : '#5CC8FF')); l.position.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1 + .6, .3); l.rotation.z = a - Math.PI / 2; shock.add(l); }
    const qz = new THREE.Mesh(new THREE.TorusGeometry(.32, .11, 8, 18, Math.PI * 1.4), M('#2F5BFF')); qz.position.set(2.2, 3.0, .5); qz.rotation.z = -.6; fx.add(qz); const qd = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), M('#2F5BFF')); qd.position.set(2.15, 2.35, .5); fx.add(qd);
    const vein = new THREE.Mesh(new THREE.TorusGeometry(.2, .07, 6, 4), M('#FF5A5F')); const vh = at(1.1, 1.35); vein.position.copy(vh.p).add(V(0, 0, .05)); g.add(vein);
    const stink = stinkLines('#5EDFB0', 3); g.add(stink);
    const BROW = { x: .86, y: 1.3, len: 1.1, arch: .08 };
    function setFace(F, t = 0) {
      if (!F) return;
      for (const e of eyes) { const L = e.s === 1 ? F.lidL : F.lidR, B = e.s === 1 ? F.browL : F.browR;
        e.piv.position.x = e.cx + F.gaze[0] * .24; e.piv.position.y = .3 + F.gaze[1] * .2; e.pup.scale.setScalar(F.pupil * (F.tremble ? 1 + Math.sin(t * 50) * .08 : 1));
        e.lid.scale.y = Math.max(.001, L.up); e.lid.visible = L.up > .01; e.lid.rotation.z = e.s * (B.tilt || 0) * -.3;
        e.lidLo.scale.y = Math.max(.001, L.lo * .7); e.lidLo.visible = L.lo > .01; }
      for (const b of brows) { const B = b.s === 1 ? F.browL : F.browR; const [i, , o] = browCurve(b.s, B, BROW); const mid = i.clone().lerp(o, .5); const h = at(mid.x, mid.y);
        b.m.position.set(mid.x, mid.y, (h ? h.p.z : 1.6) + .06); b.m.rotation.set(0, 0, Math.atan2(o.y - i.y, o.x - i.x) + Math.PI / 2 * b.s); }
      const m = F.mouth; setMouthMorphs(inner, m); head.morphTargetInfluences[0] = m.open * .9; head.morphTargetInfluences[1] = F.cheek.puff; Mo.position.y = -1.0 - m.open * .14;
      teeth.visible = m.teeth >= 1 && m.open > .03; teeth.position.y = .04 + m.open * .12 + m.smile * .05; tongue.visible = m.open > .3; tongue.position.y = -m.open * .45;
      blush.forEach(b => b.material.opacity = .9 * F.cheek.blush); drops.forEach((d, i) => d.visible = F.fx.sweat > i * .3 + .05);
      hearts.forEach(h => h.visible = F.fx.hearts > .1); shock.visible = F.fx.shock > .1; qz.visible = qd.visible = F.fx.question > .1; vein.visible = F.fx.vein > .1;
      stink.userData.update(F.fx.stink, t, [V(-2.2, -1.2, -.8), V(2.3, -1.4, -.6), V(.4, 1.2, -1.6)]);
    }
    return { group: g, setFace, head };
  };
  K.upper = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(3.0, .8, .68, 18), M(C.hood, 3, C.pink, { scale: 1.1 }))); return g; };
  K.fore = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(2.65, .68, .56, 18), M(C.hood, 3, C.pink, { scale: 1.1 }))); const cuff = new THREE.Mesh(new THREE.TorusGeometry(.52, .14, 8, 20), M(C.hoodD)); cuff.rotation.x = Math.PI / 2; cuff.position.y = -2.5; g.add(cuff); return g; };
  K.hand = () => { const g = new THREE.Group(), sk = M(C.skin);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), sk); palm.scale.set(.52, .55, .32); palm.position.y = -.5; g.add(palm);
    const fingers = []; [-.3, 0, .3].forEach(x => { const f1 = new THREE.Group(); f1.position.set(x, -.92, .03); g.add(f1); f1.add(new THREE.Mesh(limbGeo(.32, .16, .15, 10), sk)); const f2 = new THREE.Group(); f2.position.y = -.38; f1.add(f2); f2.add(new THREE.Mesh(limbGeo(.22, .15, .14, 10), sk)); fingers.push([f1, f2, x]); });
    const t1 = new THREE.Group(); t1.position.set(.45, -.35, .12); g.add(t1); t1.add(new THREE.Mesh(limbGeo(.3, .16, .14, 10), sk));
    return { group: g, setGrip(gr) { fingers.forEach(([a, b, x]) => { a.rotation.set(-gr * 1.25, 0, -x * .25 * (1 - gr)); b.rotation.set(-gr * 1.45, 0, 0); }); t1.rotation.set(-.3 - gr * .6, 0, -.6 + gr * .5); } }; };
  K.thigh = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(4.05, 1.0, .84, 18), M(C.pants, 4, '#5CC8FF', { scale: 1.1 }))); return g; };
  K.shin = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(3.75, .84, .64, 18), M(C.pants, 4, '#5CC8FF', { scale: 1.1 }))); return g; };
  K.foot = () => { const g = new THREE.Group();
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(.6, 1.1, 6, 14), M(C.shoe, 1, C.pink, { scale: 2 })); up.rotation.x = Math.PI / 2; up.position.set(0, -.15, .5); up.scale.set(1.25, 1, 1); g.add(up);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(1.5, .28, 2.6), M('#FF5A5F')); sole.position.set(0, -.62, .5); g.add(sole); return g; };
  return K;
}
export function build(spec) { const b = makeBody(kit(spec), spec); addOutlines(b.root, outlineMat(INFO.ink, 4.5)); return b; }
export function lights() {}
export function backdrop(scene) {   // a round yellow plinth with Memphis confetti around it
  const g = new THREE.Group(); scene.add(g); const R = mulberry(5);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 1.2, 48), memphis('#FFD234', 1, '#FFFCF6', { scale: .5 })); p.position.y = -.6; g.add(p);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(8.7, 8.7, .5, 48), memphis('#FF7EB3', 2, '#FFFCF6', { scale: .8 })); rim.position.y = -1.35; g.add(rim);
  const cols = ['#FF7EB3', '#5CC8FF', '#5EDFB0', '#B9A0FF', '#2F5BFF', '#FF5A5F'];
  for (let i = 0; i < 14; i++) { const a = R() * Math.PI * 2, r = 4.8 + R() * 3; const k = i % 3;
    const m = new THREE.Mesh(k === 0 ? new THREE.ConeGeometry(.45, .3, 3) : k === 1 ? new THREE.SphereGeometry(.3, 12, 8) : new THREE.TorusGeometry(.35, .1, 6, 16, Math.PI), memphis(cols[i % cols.length]));
    m.position.set(Math.cos(a) * r, .25, Math.sin(a) * r); m.rotation.set(R() * 3, R() * 3, R() * 3); g.add(m); }
  addOutlines(g, outlineMat(INFO.ink, 3.5));
}

// —— environment kit for the playground: the room as a Memphis diorama (flat 3-tone material, patterns, ink outline) ——
export function envKit() {
  return {
    M: (c, o = {}) => memphis(c, o.pat || 0, o.pc || '#FFFCF6', { side: o.side, scale: o.scale || .6 }),
    glow: (tex, col) => new THREE.MeshBasicMaterial(tex ? { map: tex } : { color: col || '#ffffff' }),
    outline: g => addOutlines(g, outlineMat(INFO.ink, 3.2)),
    P: { floor: '#FF9C6B', floorPat: 1, wall: '#B9A0FF', wall2: '#5CC8FF', wallPat: 0, trim: '#FFFCF6', rug: '#FFD234', sky0: '#5CC8FF', sky1: '#FFD36E', roofs: '#FF7EB3', curtain: '#2F5BFF', curtainPat: 4,
      desk: '#5EDFB0', deskLeg: '#25214A', dark: '#25214A', rgb: '#FF7EB3', pad: '#2F5BFF', can: '#2FCB7A', can2: '#FF5A5F', pizzaBox: '#FFFCF6', pizza: '#FFD234', lamp: '#FF7EB3',
      chair: '#2F5BFF', chairAccent: '#FFD234', bedFrame: '#FF5A5F', sheet: '#FFFCF6', duvet: '#5CC8FF', duvetPat: 3, sock: '#FFFCF6', sock2: '#FF5A5F', laundry: '#B9A0FF',
      wood: '#FFD234', wood2: '#FF9C6B', fig1: '#FF5A5F', fig2: '#2F5BFF', fig3: '#2FCB7A', posterBg: '#25214A', posterFg: '#FFD234', poster2: '#FF5A5F', phone: '#25214A' },
  };
}
export function envLights() { return {}; }
