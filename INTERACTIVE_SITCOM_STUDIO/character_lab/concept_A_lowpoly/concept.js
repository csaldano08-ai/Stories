// CONCEPT A — STYLIZED LOW POLY (ref. Low-poly Isometric Island). Real faceted geometry (flat normals, few
// segments, no textures), matte MeshStandard with ±4 % lightness jitter, NO outlines and NO black (darks come from
// light and shadow only), orthographic camera, hemisphere + sun, pastel palette. Hair = faceted wedge clumps;
// eyes = faceted lenses behind chunky low-poly frames; mouth = faceted morph-target mouth in deep plum.
import * as THREE from 'three';
import { V } from '../shared/animation/rig.js';
import { makeBody } from '../shared/animation/body3d.js';
import { headGeo, surface, surfaceDir, mouthGeo, setMouthMorphs, browCurve, pimples, dropGeo, stinkLines } from '../shared/animation/headkit.js';
import { mulberry, shade } from '../shared/animation/util.js';

export const INFO = { id: 'A', name: 'Stylized Low Poly', ortho: true, bg: '#dcefee', floor: '#f3dfab',
  tech: 'three.js r170 · MeshStandard flatShading · 6–10 segment geometry · ortho camera · no outline · morph mouth + head jaw · shared IK skeleton' };
const R0 = mulberry(11);
const L = (c, o = {}) => new THREE.MeshStandardMaterial({ color: shade(c, (R0() - .5) * .08), roughness: .9, metalness: 0, flatShading: true, ...o });
const facet = (geo) => { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); return g; };
function hexLimb(len, r0, r1, seg = 6) {   // a faceted limb: hexagonal frustum with low-poly caps, running along −Y
  const pts = [V(0, r0 * .9, 0), V(r0 * .8, r0 * .55, 0), V(r0, 0, 0), V(r1, -len, 0), V(r1 * .8, -len - r1 * .55, 0), V(0, -len - r1 * .9, 0)].map(p => new THREE.Vector2(p.x, p.y)).reverse();
  return facet(new THREE.LatheGeometry(pts, seg));
}

export function kit(spec) {
  const C = { skin: '#f1c4a0', hair: '#6b4630', hood: '#e0874f', hoodD: '#c96f3c', pants: '#4f7fb8', shoe: '#fbf3e6', sole: '#d9cdb4', frame: '#4a3a5e', lens: '#d8f1ff', iris: '#6a5a8e', mouth: '#6b2d45', nose: '#eea98a', accent: '#3f8f86' };
  const R = mulberry(spec.skin.pimpleSeed || 7), K = {};
  K.pelvis = () => { const g = new THREE.Group(); const m = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(1, 1)), L(C.pants)); m.scale.set(2.4, 1.35, 1.95); m.position.y = -.1; g.add(m); return g; };
  K.belly = () => { const g = new THREE.Group();
    const b = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(1, 1)), L(C.hood)); b.scale.set(2.7, 2.3, 2.5); b.position.set(0, 1.75, .3); g.add(b);
    const skin = new THREE.Mesh(facet(new THREE.CylinderGeometry(2.45, 2.35, .45, 8)), L(C.skin)); skin.position.set(0, .7, .25); g.add(skin);
    const hem = new THREE.Mesh(facet(new THREE.CylinderGeometry(2.6, 2.6, .35, 8)), L(C.hoodD)); hem.position.set(0, 1.0, .28); g.add(hem);
    // pocket + pixel-heart emblem made of small boxes (no textures in this style)
    const pocket = new THREE.Mesh(facet(new THREE.BoxGeometry(2.2, .9, .3)), L(C.hoodD)); pocket.position.set(0, 1.45, 2.55); pocket.rotation.x = -.35; g.add(pocket);
    [[0, 0], [-1, 1], [1, 1], [-2, 2], [2, 2], [-1, 2.6], [1, 2.6]].forEach(([x, y]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(.24, .24, .12), L('#fbf3e6')); p.position.set(x * .2, 2.3 + y * .18, 2.66); g.add(p); });
    [[.8, 2.6, '#a35a2c'], [-1.0, 2.0, '#b5dccb']].forEach(([x, y, c]) => { const s = new THREE.Mesh(facet(new THREE.CircleGeometry(.28, 5)), L(c)); s.position.set(x, y, 2.6); s.rotation.x = -.15; g.add(s); });
    return g; };
  K.chest = () => { const g = new THREE.Group();
    const c = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(1, 1)), L(C.hood)); c.scale.set(2.8, 1.45, 2.0); c.position.set(0, .25, 0); g.add(c);
    const hood = new THREE.Mesh(facet(new THREE.TorusGeometry(1.15, .5, 5, 8, Math.PI * 1.3)), L(C.hoodD)); hood.rotation.set(Math.PI / 2 - .25, 0, -Math.PI * .65); hood.position.set(0, 1.25, -.7); g.add(hood);
    if (spec.headset.on === 'neck') { const band = new THREE.Mesh(facet(new THREE.TorusGeometry(1.45, .17, 4, 10, Math.PI * 1.1)), L('#5a5f72')); band.rotation.set(-Math.PI / 2 + .2, 0, -Math.PI * .05); band.position.set(0, 1.45, -.25); g.add(band);
      for (const s of [-1, 1]) { const cup = new THREE.Mesh(facet(new THREE.CylinderGeometry(.62, .62, .42, 6)), L('#5a5f72')); cup.rotation.z = Math.PI / 2; cup.rotation.y = s * .5; cup.position.set(s * 1.3, 1.35, .75); g.add(cup);
        const pad = new THREE.Mesh(facet(new THREE.CylinderGeometry(.42, .42, .1, 6)), L('#7cf5d0', { emissive: '#3aa88a', emissiveIntensity: .4 })); pad.position.y = s * .24; cup.add(pad); } }
    return g; };
  K.neck = () => { const g = new THREE.Group(); const n = new THREE.Mesh(facet(new THREE.CylinderGeometry(.9, 1.05, 1.9, 7)), L(C.skin)); n.position.y = .6; g.add(n); return g; };
  K.head = () => {
    const g = new THREE.Group();
    const shape = (p, r) => { const y = p.y / r; p.x *= 1 + .16 * (.1 - y); p.z *= .95; p.y *= 1.04; if (y < -.4 && p.z > 0) p.z += .25 * (p.z / r); return p; };   // wide jowly jaw
    const geo = headGeo({ r: 2.15, wS: 10, hS: 8, shape, jawY: -.5, jawDrop: .4, puff: .25, lowPoly: true });
    const head = new THREE.Mesh(geo, L(C.skin)); g.add(head);
    const at = surface(head), atD = surfaceDir(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(1, 0)), L(C.skin)); e.scale.set(.28, .6, .42); e.position.set(s * 2.3, .05, -.15); g.add(e); }
    const nose = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(.5, 0)), L(C.nose)); nose.scale.set(1.05, .85, .95); nose.position.set(0, -.3, at(0, -.3).p.z + .22); g.add(nose);
    // eyes: faceted whites, hexagon iris + pupil discs, faceted lids
    const eyes = [];
    for (const s of [1, -1]) { const ex = s * .8, ey = .3, sp = at(ex, ey), r = .55;
      const E = new THREE.Group(); E.position.set(ex, ey, sp.p.z - r * .5); g.add(E);
      const ball = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(r, 1)), L('#fbfaf2')); ball.scale.z = .85; E.add(ball);
      const piv = new THREE.Group(); E.add(piv);
      const iris = new THREE.Mesh(new THREE.CircleGeometry(.27, 6), new THREE.MeshBasicMaterial({ color: C.iris })); iris.position.z = r * .86; piv.add(iris);
      const pup = new THREE.Mesh(new THREE.CircleGeometry(.14, 6), new THREE.MeshBasicMaterial({ color: '#2c2a48' })); pup.position.z = .005; iris.add(pup);
      const hl = new THREE.Mesh(new THREE.CircleGeometry(.07, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(.09, .09, .01); iris.add(hl);
      const lidU = new THREE.Mesh(facet(new THREE.SphereGeometry(r * 1.07, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)), L(C.skin, { side: THREE.DoubleSide })); E.add(lidU);
      const lidL = new THREE.Mesh(facet(new THREE.SphereGeometry(r * 1.06, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), L(shade(C.skin, -.06), { side: THREE.DoubleSide })); E.add(lidL);
      eyes.push({ s, piv, iris, lidU, lidL }); }
    const brows = [1, -1].map(s => { const m = new THREE.Mesh(facet(new THREE.BoxGeometry(1.15, .26, .28)), L(shade(C.hair, -.1))); g.add(m); return { s, m }; });
    const mh = at(0, -.95); const M = new THREE.Group(); M.position.set(0, -.95, mh.p.z + .03); M.scale.setScalar(1.3); M.rotation.x = -.2; g.add(M);
    const inner = new THREE.Mesh(mouthGeo(1), new THREE.MeshBasicMaterial({ color: C.mouth, side: THREE.DoubleSide })); M.add(inner);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(.65, .15, .02), new THREE.MeshBasicMaterial({ color: '#fbf3e6' })); teeth.position.z = .01; M.add(teeth);
    // glasses: chunky octagonal frames, thick faceted lenses
    const G = new THREE.Group(); g.add(G); const lensZ = Math.max(at(.8, .3).p.z, at(-.8, .3).p.z) + .32;
    for (const s of [1, -1]) { const fr = new THREE.Mesh(facet(new THREE.TorusGeometry(.72, .16, 4, 8)), L(C.frame)); fr.rotation.z = Math.PI / 8; fr.scale.set(1.08, .95, 1); fr.position.set(s * .86, .3, lensZ); G.add(fr);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(.7, 8), new THREE.MeshStandardMaterial({ color: C.lens, transparent: true, opacity: .25, roughness: .2, flatShading: true, depthWrite: false })); lens.rotation.z = Math.PI / 8; lens.scale.copy(fr.scale); lens.position.set(s * .86, .3, lensZ + .02); G.add(lens);
      const tmp = new THREE.Mesh(new THREE.BoxGeometry(.14, .16, 2.3), L(C.frame)); tmp.position.set(s * 1.72, .45, lensZ - 1.2); G.add(tmp); }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(.4, .16, .16), L(C.frame)); bridge.position.set(0, .42, lensZ); G.add(bridge);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(.32, .36, .22), L('#fbf3e6')); tape.position.set(0, .42, lensZ); tape.rotation.z = .25; G.add(tape);
    // hair: faceted wedge clumps (tetra / low cones), lying flat and greasy, a few strays
    const H = new THREE.Group(); g.add(H);
    const cap = new THREE.Mesh(facet(new THREE.SphereGeometry(2.2, 10, 5, 0, Math.PI * 2, 0, Math.PI * .5)), L(C.hair)); cap.scale.set(1.08, 1.1, 1.05); cap.position.set(0, .22, -.12); cap.rotation.x = -.62; H.add(cap);
    const clump = (dir, len, w, tilt) => { const h = atD(dir); if (!h) return; const c = new THREE.Mesh(facet(new THREE.ConeGeometry(w, len, 4, 1)), L(shade(C.hair, (R() - .5) * .14)));
      const n = h.n.clone().lerp(V(0, 1, 0), .2).normalize(); c.position.copy(h.p.clone().addScaledVector(n, len * .3 + .05)); c.quaternion.setFromUnitVectors(V(0, 1, 0), n); c.rotateX(tilt[0]); c.rotateZ(tilt[1]); H.add(c); };
    for (let i = 0; i < 30; i++) { const a = R() * Math.PI * 2, el = .35 + R() * 1.05; const d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el) - .2); const wild = R() < .22;
      clump(d, wild ? 1.0 + R() * .5 : .6 + R() * .4, .5 + R() * .25, wild ? [(R() - .5) * 1.4, (R() - .5) * 1.4] : [1.05 + R() * .3, (R() - .5) * .7]); }
    for (let i = 0; i < 5; i++) { const x = -1.1 + i * .55; const t = at(x * .8, 2.0), e = at(x, 1.6); if (!t || !e) continue;   // fringe wedges
      const w = new THREE.Mesh(facet(new THREE.ConeGeometry(.28, t.p.distanceTo(e.p) + .3, 4)), L(shade(C.hair, -.05))); w.position.copy(t.p.clone().lerp(e.p, .5).add(V(0, 0, .2))); w.quaternion.setFromUnitVectors(V(0, -1, 0), e.p.clone().sub(t.p).normalize()); H.add(w); }
    g.add(pimples(head, spec.skin.pimples, spec.skin.pimpleSeed, { r: [.07, .13], seg: 4, colors: ['#e06a5a', '#ea8a78'] }));
    const blush = [1, -1].map(s => { const h = at(s * 1.3, -.55); const b = new THREE.Mesh(new THREE.CircleGeometry(.42, 6), new THREE.MeshBasicMaterial({ color: '#f07a80', transparent: true, opacity: 0, depthWrite: false })); b.position.copy(h.p).add(V(0, 0, .04)); b.lookAt(b.position.clone().add(h.n)); g.add(b); return b; });
    const drops = [[-1.35, 1.3], [1.5, 1.0], [-1.7, .4]].map(([x, y]) => { const d = new THREE.Mesh(facet(dropGeo(.17)), L('#9fdcf2')); const h = at(x, y); d.position.copy(h.p).add(h.n.clone().multiplyScalar(.14)); g.add(d); return d; });
    const fx = new THREE.Group(); g.add(fx);
    const hearts = [[-1.9, 3.0], [1.8, 3.3]].map(([x, y]) => { const m = new THREE.Mesh(facet(new THREE.OctahedronGeometry(.4)), L('#f06a8a')); m.position.set(x, y, .5); fx.add(m); return m; });
    const shock = new THREE.Group(); fx.add(shock); for (let i = 0; i < 7; i++) { const a = -.2 + i / 6 * (Math.PI + .4); const l = new THREE.Mesh(new THREE.BoxGeometry(.14, .7, .14), L('#f7df8f')); l.position.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1 + .6, .3); l.rotation.z = a - Math.PI / 2; shock.add(l); }
    const q = new THREE.Mesh(facet(new THREE.OctahedronGeometry(.35)), L('#4f7fb8')); q.position.set(2.2, 2.9, .5); fx.add(q);
    const vein = new THREE.Mesh(facet(new THREE.OctahedronGeometry(.22)), L('#d9644a')); const vh = at(1.05, 1.35); vein.position.copy(vh.p); g.add(vein);
    const stink = stinkLines('#b6d98a', 3); stink.children.forEach(m => m.material = new THREE.MeshStandardMaterial({ color: '#b6d98a', flatShading: true, transparent: true, opacity: .8 })); g.add(stink);
    const BROW = { x: .86, y: 1.32, len: 1.1, arch: .1 };
    function setFace(F, t = 0) {
      if (!F) return;
      for (const e of eyes) { const Ld = e.s === 1 ? F.lidL : F.lidR, B = e.s === 1 ? F.browL : F.browR;
        e.piv.rotation.set(-F.gaze[1] * .38 + (F.tremble ? Math.sin(t * 60 + e.s) * .03 : 0), F.gaze[0] * .45, 0); e.iris.children[0].scale.setScalar(F.pupil);
        e.lidU.rotation.set(THREE.MathUtils.lerp(-1.32, .12, Ld.up), 0, e.s * (B.tilt || 0) * -.32); e.lidL.rotation.set(THREE.MathUtils.lerp(1.3, .05, Math.min(1, Ld.lo * 1.1)), 0, 0); }
      for (const b of brows) { const B = b.s === 1 ? F.browL : F.browR; const [i, , o] = browCurve(b.s, B, BROW); const mid = i.clone().lerp(o, .5); const h = at(mid.x, mid.y);
        b.m.position.set(mid.x, mid.y, (h ? h.p.z : 1.7) + .05); b.m.rotation.y = mid.x * .35; b.m.rotation.z = Math.atan2(o.y - i.y, o.x - i.x); }
      const m = F.mouth; setMouthMorphs(inner, m); head.morphTargetInfluences[0] = m.open * .9; head.morphTargetInfluences[1] = F.cheek.puff; M.position.y = -.95 - m.open * .14;
      teeth.visible = m.teeth >= 1 && m.open > .03; teeth.position.y = .04 + m.open * .12 + m.smile * .05;
      blush.forEach(b => b.material.opacity = .55 * F.cheek.blush); drops.forEach((d, i) => d.visible = F.fx.sweat > i * .3 + .05);
      hearts.forEach(h => { h.visible = F.fx.hearts > .1; h.rotation.y = t; }); shock.visible = F.fx.shock > .1; q.visible = F.fx.question > .1; vein.visible = F.fx.vein > .1;
      stink.userData.update(F.fx.stink, t, [V(-2.2, -1.2, -.8), V(2.3, -1.4, -.6), V(.4, 1.2, -1.6)]);
    }
    return { group: g, setFace, head };
  };
  K.upper = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(hexLimb(3.0, .8, .66), L(C.hood))); return g; };
  K.fore = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(hexLimb(2.6, .66, .55), L(C.hood))); const cuff = new THREE.Mesh(facet(new THREE.CylinderGeometry(.58, .58, .42, 6)), L(C.hoodD)); cuff.position.y = -2.45; g.add(cuff); return g; };
  K.hand = () => { const g = new THREE.Group(), sk = L(C.skin);
    const palm = new THREE.Mesh(facet(new THREE.BoxGeometry(.95, .95, .5)), sk); palm.position.y = -.5; g.add(palm);
    const fingers = []; [-.3, 0, .3].forEach(x => { const f1 = new THREE.Group(); f1.position.set(x, -.95, 0); g.add(f1); f1.add(new THREE.Mesh(hexLimb(.3, .15, .14, 5), sk)); const f2 = new THREE.Group(); f2.position.y = -.38; f1.add(f2); f2.add(new THREE.Mesh(hexLimb(.22, .14, .13, 5), sk)); fingers.push([f1, f2, x]); });
    const t1 = new THREE.Group(); t1.position.set(.46, -.35, .1); g.add(t1); t1.add(new THREE.Mesh(hexLimb(.3, .16, .14, 5), sk)); const t2 = new THREE.Group(); t2.position.y = -.36; t1.add(t2); t2.add(new THREE.Mesh(hexLimb(.2, .14, .12, 5), sk));
    return { group: g, setGrip(gr) { fingers.forEach(([a, b, x]) => { a.rotation.set(-gr * 1.25, 0, -x * .25 * (1 - gr)); b.rotation.set(-gr * 1.45, 0, 0); }); t1.rotation.set(-.3 - gr * .6, 0, -.6 + gr * .5); t2.rotation.set(-gr * .8, 0, 0); } }; };
  K.thigh = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(hexLimb(4.05, 1.0, .82), L(C.pants))); return g; };
  K.shin = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(hexLimb(3.75, .82, .62), L(C.pants))); return g; };
  K.foot = () => { const g = new THREE.Group();
    const up = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(1, 0)), L(C.shoe)); up.scale.set(.8, .55, 1.4); up.position.set(0, -.12, .55); g.add(up);
    const sole = new THREE.Mesh(facet(new THREE.CylinderGeometry(1, 1, .26, 7)), L(C.sole)); sole.scale.set(.85, 1, 1.55); sole.position.set(0, -.43, .55); g.add(sole);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(.1, .3, .7), L(C.accent)); tag.position.set(.78, -.15, .55); g.add(tag); return g; };
  return K;
}
export function build(spec) { const b = makeBody(kit(spec), spec); b.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.outline = false; } }); return b; }
export function lights(scene) {
  scene.add(new THREE.HemisphereLight('#eef6fb', '#c6b89c', 1.1));
  const k = new THREE.DirectionalLight('#fff6e8', 2.6); k.position.set(16, 30, 18); k.castShadow = true; k.shadow.mapSize.set(2048, 2048);
  Object.assign(k.shadow.camera, { left: -14, right: 14, top: 22, bottom: -6, near: 1, far: 90 }); k.shadow.bias = -.0006; k.shadow.normalBias = .02; k.shadow.radius = 3; scene.add(k);
}
export function backdrop(scene) {   // the character stands on a small low-poly island tile (sand ring, grass top, two rocks, a tiny palm)
  const R = mulberry(3), g = new THREE.Group(); scene.add(g);
  const top = new THREE.Mesh(facet(new THREE.CylinderGeometry(8, 8.6, 1.2, 9)), L('#93c96c')); top.position.y = -.6; top.receiveShadow = true; g.add(top);
  const sand = new THREE.Mesh(facet(new THREE.CylinderGeometry(9.4, 9.8, 1.0, 9)), L('#f3dfab')); sand.position.y = -1.3; sand.receiveShadow = true; g.add(sand);
  const rock = new THREE.Mesh(facet(new THREE.CylinderGeometry(9.0, 6.5, 4, 9)), L('#b4b8bd')); rock.position.y = -3.8; g.add(rock);
  [[-5.5, 0, -3, 1.1], [5.8, 0, -2.2, .8]].forEach(([x, y, z, s]) => { const r = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(s, 0)), L('#8f949c')); r.position.set(x, y + s * .3, z); r.castShadow = true; g.add(r); });
  scene.background = new THREE.Color('#cfe9ee');
}
