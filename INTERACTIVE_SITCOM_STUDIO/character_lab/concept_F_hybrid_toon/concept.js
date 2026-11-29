// CONCEPT F — HYBRID 3D TOON. Real 3D, cel shading (3-step toon ramp), controlled constant-width ink outlines
// (inverted hull), matte materials, geometric hair clumps, morph-target mouth + jaw/cheek morphs on the head,
// lid shells, tube brows, 3 fingers + thumb. Shapes simplified the mid-century way (bean head, potato nose that
// belongs to the silhouette), palette from Memphis/mid-century, acting range from the sitcom toon.
import * as THREE from 'three';
import { V } from '../shared/animation/rig.js';
import { makeBody, limbGeo } from '../shared/animation/body3d.js';
import { headGeo, surface, surfaceDir, mouthGeo, setMouthMorphs, browCurve, pimples, dropGeo, stinkLines, toonRamp } from '../shared/animation/headkit.js';
import { addOutlines, outlineMat } from '../shared/animation/stage3d.js';
import { mulberry } from '../shared/animation/util.js';

export const INFO = {
  id: 'F', name: 'Hybrid 3D Toon', styles: 'Low-poly Island (geometry) · Memphis Diorama (forms, palette) · Sci-Fi Sitcom Toon (acting) · Comic History (gags) · Mid-century Cartoon (silhouette)',
  tech: 'three.js r170 · MeshToonMaterial 3-step ramp · inverted-hull outline 2.6 px @1920 · morph targets (mouth ×7, head ×2) · procedural lids/brows · shared IK skeleton',
  bg: '#efe4cf', floor: '#e2d3b6', ink: '#2a1e2c',
};
const RAMP = toonRamp([.52, .8, 1]);
const T = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: RAMP, ...o });

export function kit(spec) {
  // modular look (future votes): weight scales the girth of pelvis / belly / chest only (bone lengths never change)
  const fw = (.55 + .45 * spec.build.weight) / (.55 + .45 * .85), L = spec.look || {};
  const C = {
    skin: '#f2bf98', skinD: '#e0a07e', nose: '#f0a283', hair: '#4a3020', hood: '#3d9c95', hoodD: '#2f7c76', cuff: '#2f7c76',
    pants: '#3b4766', shoe: '#efe9dc', sole: '#d8cfbd', accent: '#e4613f', frame: '#2b2420', lens: '#d6f3ff', iris: '#5b4a2e', mouth: '#4a1a2a', tongue: '#e8637a', teeth: '#fffdf4', bag: '#c58f8a', stain: '#e8932f',
  };
  if (L.hood) { C.hood = L.hood; C.hoodD = L.hoodD || L.hood; C.cuff = C.hoodD; }
  if (L.pants) C.pants = L.pants;
  const R = mulberry(spec.skin.pimpleSeed || 7);
  const K = {};
  // —— torso ——
  K.pelvis = () => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), T(C.pants)); m.scale.set(2.45, 1.35, 1.95); m.position.y = -.1; g.add(m); g.scale.set(.75 + .25 * fw, 1, .75 + .25 * fw); return g; };
  K.belly = () => {   // the belly bends with the lower spine; the hoodie is a size too small: a strip of belly shows over the waistband
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24), T(C.hood)); b.scale.set(2.75, 2.35, 2.5); b.position.set(0, 1.75, .3); g.add(b);
    const skin = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 16, 0, Math.PI * 2, Math.PI * .5, Math.PI * .22), T(C.skin)); skin.scale.set(2.62, 2.3, 2.42); skin.position.set(0, 1.62, .3); g.add(skin);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(2.55, .2, 8, 40), T(C.hoodD)); hem.rotation.x = Math.PI / 2; hem.scale.set(1, .97, 1); hem.position.set(0, .95, .28); g.add(hem);
    // emblem on the hoodie: a pixel controller and "GG" (original), drawn into a canvas, on a patch that follows the belly
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d');
    x.fillStyle = '#f2e6c9'; x.fillRect(0, 0, 256, 160); x.fillStyle = C.accent; x.font = '900 92px Arial Black, sans-serif'; x.textAlign = 'center'; x.fillText('GG', 128, 108); x.fillStyle = '#2a1e2c'; x.fillRect(30, 124, 196, 10);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const patch = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, Math.PI * .4, Math.PI * .2, Math.PI * .3, Math.PI * .2), new THREE.MeshToonMaterial({ map: tex, gradientMap: RAMP }));
    patch.scale.set(2.78, 2.38, 2.53); patch.position.set(0, 1.75, .3); patch.rotation.y = 0; patch.userData.outline = false; g.add(patch);
    // stains (cheese dust and ketchup): small decals sitting just above the fabric
    (spec.top.stains ? [[.9, .9, '#e8932f', .32], [-1.1, .35, '#c0392b', .22], [.25, .15, '#e8932f', .2]] : []).forEach(([u, v, c, s]) => {
      const d = new THREE.Mesh(new THREE.CircleGeometry(s, 9), T(c)); const dir = V(u / 2.75, (v + .2) / 2.35, .85).normalize();
      d.position.set(dir.x * 2.78, 1.75 + dir.y * 2.38, .3 + dir.z * 2.53); d.lookAt(d.position.clone().add(V(dir.x / 2.75, dir.y / 2.35, dir.z / 2.5))); d.userData.outline = false; g.add(d);
    });
    g.scale.set(fw, 1, fw); g.userData.base = [fw, 1, fw];   // belly girth (and the 'suck in' gag scales it further)
    return g;
  };
  K.chest = () => {
    const g = new THREE.Group();
    const c = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), T(C.hood)); c.scale.set(2.85 * (.82 + .18 * fw), 1.45, 2.05 * (.8 + .2 * fw)); c.position.set(0, .2, 0); g.add(c);
    // hood bunched behind the neck + drawstrings
    const hood = new THREE.Mesh(new THREE.TorusGeometry(1.15, .5, 10, 24, Math.PI * 1.3), T(C.hoodD)); hood.rotation.set(Math.PI / 2 - .25, 0, -Math.PI * .15 - Math.PI * .5); hood.position.set(0, 1.25, -.7); g.add(hood);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.5, 5), T('#efe9dc')); st.position.set(s * .45, .55, 1.95); st.rotation.x = .3; g.add(st);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .25, 6), T(C.frame)); tip.position.set(s * .45, -.2, 2.2); g.add(tip); }
    // armpit sweat patches (seen when the arms go up)
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CircleGeometry(.55, 10), T('#2a6d67')); p.position.set(s * 2.6, .15, .1); p.rotation.y = s * Math.PI / 2; p.scale.set(.8, 1.2, 1); p.userData.outline = false; g.add(p); }
    // gaming headset resting on the neck
    if (spec.headset.on === 'neck') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.45, .16, 8, 30, Math.PI * 1.1), T('#1f2026')); band.rotation.set(-Math.PI / 2 + .2, 0, -Math.PI * .05); band.position.set(0, 1.45, -.25); g.add(band);
      for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .4, 18), T('#1f2026')); cup.rotation.z = Math.PI / 2; cup.rotation.y = s * .5; cup.position.set(s * 1.3, 1.35, .75); g.add(cup);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 6, 18), T('#7cf5d0')); ring.position.set(s * .21, 0, 0); ring.rotation.y = Math.PI / 2; ring.userData.outline = false; cup.add(ring); }
    }
    return g;
  };
  K.neck = () => { const g = new THREE.Group(); const n = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.05, 1.9, 18), T(C.skin)); n.position.y = .6; g.add(n); return g; };

  // —— head ——
  K.head = () => {
    const g = new THREE.Group();
    const shape = (p, r) => {   // bean / potato head: narrow forehead, wide jowls, double chin, flat back
      const y = p.y / r; p.x *= 1 + .14 * (.2 - y); p.z *= .94 - (p.z < 0 ? .08 : 0); p.y *= 1.06;
      if (y < -.35 && p.z > 0) { const k = Math.min(1, (-.35 - y) / .5); p.z += .28 * k * (p.z / r); p.x *= 1 + .06 * k; }
      if (y > .5) p.z -= .18 * (y - .5) * (p.z > 0 ? 1 : 0);
      return p;
    };
    const geo = headGeo({ r: 2.1, wS: 48, hS: 34, shape, jawY: -.5, jawDrop: .38, puff: .25 });
    const head = new THREE.Mesh(geo, T(C.skin)); g.add(head);
    const at = surface(head), atD = surfaceDir(head);
    // ears
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), T(C.skin)); e.scale.set(.25, .58, .4); e.position.set(s * 2.3, .05, -.15); e.rotation.y = s * .4; g.add(e); }
    // nose: potato nose, slightly red at the tip
    const nh = at(0, -.25); const nose = new THREE.Mesh(new THREE.SphereGeometry(.46, 20, 14), T(C.nose)); nose.scale.set(1, .85, .9); nose.position.set(0, -.3, nh.p.z + .2); g.add(nose);
    // eyes (magnified by the lenses) with gaze, lids and bags
    const eyes = [];
    for (const s of [1, -1]) {
      const ex = s * .78, ey = .3, sp = at(ex, ey); const r = .56;
      const E = new THREE.Group(); E.position.set(ex, ey, sp.p.z - r * .55); g.add(E);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), T('#fbfaf6')); ball.scale.z = .9; E.add(ball);
      const piv = new THREE.Group(); E.add(piv);
      const iris = new THREE.Mesh(new THREE.CircleGeometry(.26, 24), new THREE.MeshBasicMaterial({ color: C.iris })); iris.position.z = r * .9 + .005; piv.add(iris);
      const pup = new THREE.Mesh(new THREE.CircleGeometry(.15, 20), new THREE.MeshBasicMaterial({ color: '#141018' })); pup.position.z = .004; iris.add(pup);
      const hl = new THREE.Mesh(new THREE.CircleGeometry(.065, 10), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hl.position.set(.08, .09, .008); iris.add(hl);
      [iris, pup, hl].forEach(o => o.userData.outline = false);
      const lidU = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), T(C.skin, { side: THREE.DoubleSide })); E.add(lidU);
      const lidL = new THREE.Mesh(new THREE.SphereGeometry(r * 1.05, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), T(C.skin, { side: THREE.DoubleSide })); E.add(lidL);
      const bag = new THREE.Mesh(new THREE.TorusGeometry(r * .82, .045, 6, 20, Math.PI * .7), T(C.bag)); bag.rotation.z = Math.PI + Math.PI * .15; bag.position.set(0, -.12, r * .78); bag.userData.outline = false; E.add(bag);
      eyes.push({ s, E, piv, iris, lidU, lidL, r });
    }
    // brows (thick, a bit unkempt) — rebuilt from control points
    const brows = [1, -1].map(s => { const m = new THREE.Mesh(new THREE.BufferGeometry(), T(C.hair)); g.add(m); return { s, m }; });
    // mouth: dark interior (morph fan) + lip band (morph ring) + teeth + tongue, seated on the face
    const mh = at(0, -.9);
    const M = new THREE.Group(); M.position.set(0, -.9, mh.p.z + .02); M.scale.setScalar(1.35); g.add(M); M.rotation.x = -.2;
    const inner = new THREE.Mesh(mouthGeo(1), new THREE.MeshBasicMaterial({ color: C.mouth, side: THREE.DoubleSide })); inner.userData.outline = false; M.add(inner);
    const lip = new THREE.Mesh(mouthGeo(1, .07), new THREE.MeshBasicMaterial({ color: '#2a1e2c', side: THREE.DoubleSide })); lip.position.z = .012; lip.userData.outline = false; M.add(lip);
    const teeth = new THREE.Mesh(new THREE.PlaneGeometry(.7, .16), new THREE.MeshBasicMaterial({ color: C.teeth })); teeth.position.set(0, .06, .006); teeth.userData.outline = false; M.add(teeth);
    const teethLo = teeth.clone(); teethLo.material = teeth.material; M.add(teethLo);
    const tongue = new THREE.Mesh(new THREE.CircleGeometry(.22, 14), new THREE.MeshBasicMaterial({ color: C.tongue })); tongue.scale.set(1.3, .7, 1); tongue.userData.outline = false; M.add(tongue);
    // glasses: thick frames, coke-bottle lenses (concentric rings), tape on the bridge, temples to the ears
    const G = new THREE.Group(); g.add(G); G.visible = spec.glasses.style !== 'none';
    const lensZ = Math.max(at(.78, .3).p.z, at(-.78, .3).p.z) + .32;
    for (const s of [1, -1]) {
      const sh = new THREE.Shape(); const w = .82, h = .72, rr = .32; sh.moveTo(-w + rr, -h); sh.lineTo(w - rr, -h); sh.quadraticCurveTo(w, -h, w, -h + rr); sh.lineTo(w, h - rr); sh.quadraticCurveTo(w, h, w - rr, h); sh.lineTo(-w + rr, h); sh.quadraticCurveTo(-w, h, -w, h - rr); sh.lineTo(-w, -h + rr); sh.quadraticCurveTo(-w, -h, -w + rr, -h);
      const hole = new THREE.Path(); const w2 = w - .17, h2 = h - .17, r2 = .2; hole.moveTo(-w2 + r2, -h2); hole.lineTo(w2 - r2, -h2); hole.quadraticCurveTo(w2, -h2, w2, -h2 + r2); hole.lineTo(w2, h2 - r2); hole.quadraticCurveTo(w2, h2, w2 - r2, h2); hole.lineTo(-w2 + r2, h2); hole.quadraticCurveTo(-w2, h2, -w2, h2 - r2); hole.lineTo(-w2, -h2 + r2); hole.quadraticCurveTo(-w2, -h2, -w2 + r2, -h2); sh.holes.push(hole);
      const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 6 }), T(C.frame)); fr.position.set(s * .86, .3, lensZ - .08); fr.rotation.y = s * -.08; G.add(fr);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.16), new THREE.MeshBasicMaterial({ color: C.lens, transparent: true, opacity: .18, depthWrite: false })); lens.position.set(s * .86, .3, lensZ); lens.rotation.y = s * -.08; lens.userData.outline = false; G.add(lens);
      for (const k of [.36, .5]) { const ring = new THREE.Mesh(new THREE.RingGeometry(k, k + .025, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .45, depthWrite: false })); ring.position.set(s * .86, .3, lensZ + .01); ring.rotation.y = s * -.08; ring.userData.outline = false; G.add(ring); }
      const tmp = new THREE.Mesh(new THREE.BoxGeometry(.12, .14, 2.3), T(C.frame)); tmp.position.set(s * 1.72, .45, lensZ - 1.2); tmp.rotation.y = s * .12; G.add(tmp);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(.34, .14, .14), T(C.frame)); bridge.position.set(0, .48, lensZ - .02); G.add(bridge);
    if (spec.glasses.tape) { const tape = new THREE.Mesh(new THREE.BoxGeometry(.3, .34, .2), T('#f3f0e6')); tape.position.set(0, .48, lensZ - .01); tape.rotation.z = .2; G.add(tape); }
    // hair: greasy messy clumps on a scalp shell + a stringy fringe that stops above the frames
    const H = new THREE.Group(); g.add(H);
    const scalp = new THREE.Mesh(new THREE.SphereGeometry(2.16, 40, 20, 0, Math.PI * 2, 0, Math.PI * .5), T(C.hair)); scalp.scale.set(1.08, 1.12, 1.04); scalp.position.set(0, .2, -.12); scalp.rotation.x = -.62; H.add(scalp);   // tilted back: hairline high on the forehead, low on the nape
    const back = new THREE.Mesh(new THREE.SphereGeometry(2.16, 30, 14, Math.PI * 1.1, Math.PI * .8, Math.PI * .45, Math.PI * .27), T(C.hair)); back.scale.set(1.08, 1.12, 1.0); back.position.set(0, .12, -.12); H.add(back);
    const clump = (dir, len, w, tilt) => { const h = atD(dir); if (!h) return; const c = new THREE.Mesh(new THREE.ConeGeometry(w, len, 5, 1), T(C.hair));
      const n = h.n.clone().lerp(V(0, 1, 0), .25).normalize(); c.position.copy(h.p.clone().addScaledVector(n, len * .32 + .05)); c.quaternion.setFromUnitVectors(V(0, 1, 0), n); c.rotateX(tilt[0]); c.rotateZ(tilt[1]); H.add(c); };
    for (let i = 0; i < 46; i++) { const a = R() * Math.PI * 2, el = .3 + R() * 1.1; const d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el) - .15);
      // greasy: most clumps lie down along the scalp (tilted towards the tangent), a few stick out
      const wild = spec.hair.style === 'mess' && R() < .2 && d.z < .3; clump(d, wild ? .9 + R() * .5 : .55 + R() * .45, .42 + R() * .22, wild ? [(R() - .5) * 1.4, (R() - .5) * 1.4] : [(d.z > .15 ? -1 : 1) * (1.0 + R() * .35), (R() - .5) * .8]); }   // front clumps comb backwards, never over the glasses
    clump(V(.15, 1, -.25), 1.3, .22, [-.35, .5]); clump(V(-.1, 1, -.3), 1.0, .2, [.3, -.6]);   // cowlick antennas
    for (let i = 1; i < (spec.hair.style === 'fringe' ? 6 : 1); i++) {   // fringe: greasy strands lying on the forehead, ends above the frame tops
      const x = -1.3 + i * .43 + (R() - .5) * .12, top = at(x * .8, 2.0), end = at(x, 1.8 + R() * .1); if (!top || !end) continue;
      const a = top.p.clone().add(V(0, 0, .08)), b = end.p.clone().add(V((R() - .5) * .2, 0, .1));
      const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).add(V(0, 0, .25)), b), 8, .16 - i % 2 * .04, 5), T(C.hair)); H.add(s);
    }
    // pimples on the actual skin, blush, sweat
    g.add(pimples(head, spec.skin.pimples, spec.skin.pimpleSeed, { r: [.06, .12] }));
    const blush = [1, -1].map(s => { const b = new THREE.Mesh(new THREE.CircleGeometry(.42, 18), new THREE.MeshBasicMaterial({ color: '#e85a6a', transparent: true, opacity: 0, depthWrite: false })); const h = at(s * 1.25, -.55); b.position.copy(h.p).add(V(0, 0, .03)); b.lookAt(b.position.clone().add(h.n)); b.scale.set(1.2, .7, 1); b.userData.outline = false; g.add(b); return b; });
    const drops = [[-1.35, 1.2], [1.5, .95], [-1.7, .3], [1.1, 1.45]].map(([x, y], i) => { const d = new THREE.Mesh(dropGeo(.15), T('#9fdcf2')); const h = at(x, y); d.position.copy(h.p).add(h.n.clone().multiplyScalar(.12)); d.userData.outline = i < 2; g.add(d); return d; });
    // fx: hearts, shock burst, question mark, anger vein
    const fx = new THREE.Group(); g.add(fx);
    const heartShape = new THREE.Shape(); heartShape.moveTo(0, -.5); heartShape.bezierCurveTo(-.9, .1, -.4, .75, 0, .32); heartShape.bezierCurveTo(.4, .75, .9, .1, 0, -.5);
    const hearts = [[-1.9, 3.0, .7], [1.7, 3.3, .5], [.2, 3.8, .4]].map(([x, y, s]) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(heartShape, { depth: .12, bevelEnabled: false }), T('#ff5a7a')); m.position.set(x, y, .6); m.scale.setScalar(s); fx.add(m); return m; });
    const shock = new THREE.Group(); fx.add(shock); for (let i = 0; i < 9; i++) { const a = -.3 + i / 8 * (Math.PI + .6); const l = new THREE.Mesh(new THREE.BoxGeometry(.1, .7, .1), T('#2a1e2c')); l.position.set(Math.cos(a) * 3.0, Math.sin(a) * 3.0 + .6, .3); l.rotation.z = a - Math.PI / 2; l.userData.outline = false; shock.add(l); }
    const qCurve = new THREE.CatmullRomCurve3([V(-.35, .45, 0), V(-.25, .8, 0), V(.2, .85, 0), V(.38, .5, 0), V(.05, .2, 0), V(0, -.15, 0)]);
    const q = new THREE.Group(); q.add(new THREE.Mesh(new THREE.TubeGeometry(qCurve, 20, .11, 6), T('#3f6bd8'))); const qd = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), T('#3f6bd8')); qd.position.y = -.5; q.add(qd); q.position.set(2.1, 2.9, .5); fx.add(q);
    const vein = new THREE.Group(); for (let i = 0; i < 4; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(.18, .06, 5, 10, Math.PI * .6), T('#d33a3a')); a.rotation.z = i * Math.PI / 2 + Math.PI * .7; a.position.set(Math.cos(i * Math.PI / 2 + Math.PI / 4) * .22, Math.sin(i * Math.PI / 2 + Math.PI / 4) * .22, 0); a.userData.outline = false; vein.add(a); }
    const vh = at(1.05, 1.3); vein.position.copy(vh.p).add(V(0, 0, .05)); g.add(vein);
    const stink = stinkLines('#9cc45b', 3); g.add(stink);
    const BROW = { x: .86, y: 1.3, len: 1.1, arch: .15 };
    function setFace(F, t = 0) {
      if (!F) return;
      // eyes
      for (const e of eyes) {
        const side = e.s, L = side === 1 ? F.lidL : F.lidR, B = side === 1 ? F.browL : F.browR;
        const jit = F.tremble ? Math.sin(t * 60 + side) * .03 * F.tremble : 0;
        e.piv.rotation.set(-F.gaze[1] * .38 + jit, F.gaze[0] * .45, 0);
        e.iris.scale.setScalar(1); e.iris.children[0].scale.setScalar(F.pupil);
        e.lidU.rotation.set(THREE.MathUtils.lerp(-1.32, .12, L.up), 0, side * (B.tilt || 0) * -.32);
        e.lidL.rotation.set(THREE.MathUtils.lerp(1.3, .05, Math.min(1, L.lo * 1.1)), 0, side * (B.tilt || 0) * .12);
      }
      for (const b of brows) {
        const B = b.s === 1 ? F.browL : F.browR; const pts = browCurve(b.s, B, BROW).map(p => { const h = at(p.x, p.y); return V(p.x, p.y, (h ? h.p.z : 1.6) + .16); });
        b.m.geometry.dispose(); b.m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, .13, 6); b.m.scale.set(1, 1, 1);
      }
      // mouth (morph targets) + jaw / cheek morphs on the head
      const m = F.mouth; setMouthMorphs(inner, m); setMouthMorphs(lip, m);
      head.morphTargetInfluences[0] = m.open * .9; head.morphTargetInfluences[1] = F.cheek.puff;
      M.position.y = -.9 - m.open * .14;
      teeth.visible = m.teeth >= 1 && m.open > .03; teeth.position.y = .02 + m.open * .14 + m.smile * .05; teeth.scale.set(.75 + m.wide * .25, 1, 1);
      teethLo.visible = m.teeth >= 2 && m.open > .05; teethLo.position.y = -m.open * .55 + .06 + m.smile * .05; teethLo.scale.copy(teeth.scale);
      tongue.visible = m.open > .3; tongue.position.y = -m.open * .45;
      blush.forEach(b => b.material.opacity = .65 * F.cheek.blush);
      drops.forEach((d, i) => { d.visible = F.fx.sweat > i * .25 + .05; d.position.y += 0; });
      hearts.forEach((h, i) => { h.visible = F.fx.hearts > .1; h.rotation.z = Math.sin(t * 2 + i) * .2; });
      shock.visible = F.fx.shock > .1; q.visible = F.fx.question > .1; vein.visible = F.fx.vein > .1;
      stink.userData.update(F.fx.stink, t, [V(-2.2, -1.2, -.8), V(2.3, -1.4, -.6), V(.4, 1.2, -1.6)]);
    }
    return { group: g, setFace, head };
  };

  // —— limbs ——
  K.upper = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(3.0, .78, .66, 16), T(C.hood))); return g; };
  K.fore = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(2.7, .66, .52, 16), T(C.hood)));
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.56, .56, .4, 16), T(C.cuff)); cuff.position.y = -2.5; g.add(cuff); return g; };
  K.hand = () => {   // chubby hand: palm + thumb + 3 fingers (two phalanges each), orange cheese dust on the tips
    const g = new THREE.Group(); const sk = T(C.skin);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), sk); palm.scale.set(.52, .55, .3); palm.position.y = -.5; g.add(palm);
    const fingers = [];
    [-.3, 0, .3].forEach((x, i) => { const f1 = new THREE.Group(); f1.position.set(x, -.92, .04); g.add(f1);
      const s1 = new THREE.Mesh(limbGeo(.32, .15, .14, 10), sk); f1.add(s1); const f2 = new THREE.Group(); f2.position.y = -.38; f1.add(f2);
      const s2 = new THREE.Mesh(limbGeo(.24, .14, .13, 10), sk); f2.add(s2);
      const dust = new THREE.Mesh(new THREE.SphereGeometry(.135, 8, 6, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5), T('#f0a23a')); dust.position.y = -.24; dust.userData.outline = false; f2.add(dust);
      fingers.push([f1, f2, x]); });
    const t1 = new THREE.Group(); t1.position.set(.44, -.35, .12); g.add(t1); t1.add(new THREE.Mesh(limbGeo(.3, .16, .14, 10), sk)); const t2 = new THREE.Group(); t2.position.y = -.36; t1.add(t2); t2.add(new THREE.Mesh(limbGeo(.2, .14, .12, 10), sk));
    return { group: g, setGrip(gr) {
      fingers.forEach(([a, b, x]) => { a.rotation.set(-gr * 1.25, 0, -x * .25 * (1 - gr)); b.rotation.set(-gr * 1.45, 0, 0); });
      t1.rotation.set(-.3 - gr * .6, 0, -.6 + gr * .5); t2.rotation.set(-gr * .8, 0, 0);
    }, tip: () => fingers[1][1] };
  };
  K.thigh = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(4.05, .98, .82, 16), T(C.pants))); return g; };
  K.shin = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(limbGeo(3.75, .82, .62, 16), T(C.pants)));
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.6, .66, .45, 16), T('#2f3852')); cuff.position.y = -3.45; g.add(cuff); return g; };
  K.foot = () => {   // chunky sneaker, untied lace
    const g = new THREE.Group();
    const up = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), T(C.shoe)); up.scale.set(.78, .55, 1.45); up.position.set(0, -.12, .55); g.add(up);
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .24, 22), T(C.sole)); sole.scale.set(.82, 1, 1.55); sole.position.set(0, -.43, .55); g.add(sole);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(.62, .07, 6, 16, Math.PI * .8), T(C.accent)); stripe.position.set(0, -.15, .55); stripe.rotation.y = Math.PI / 2; stripe.scale.set(1, .5, 1.6); stripe.userData.outline = false; g.add(stripe);
    const lace = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.1, .32, .6), V(.45, .1, 1.0), V(.55, -.45, 1.35)]), 8, .04, 4), T('#f6f2e8')); lace.userData.outline = false; g.add(lace);
    return g;
  };
  return K;
}

export function build(spec) {
  const body = makeBody(kit(spec), spec);
  addOutlines(body.root, outlineMat(INFO.ink, 4.2));
  body.root.traverse(o => { if (o.isMesh && !o.userData.isOutline) { o.castShadow = true; } });
  return body;
}
export function lights(scene) {
  scene.add(new THREE.HemisphereLight('#fff4e4', '#c9a9a0', 1.6));
  const k = new THREE.DirectionalLight('#fff1dc', 2.4); k.position.set(14, 30, 22); k.castShadow = true; k.shadow.mapSize.set(2048, 2048);
  Object.assign(k.shadow.camera, { left: -12, right: 12, top: 22, bottom: -4, near: 1, far: 90 }); k.shadow.bias = -.0005; k.shadow.radius = 2; scene.add(k);
  const rim = new THREE.DirectionalLight('#bfe8ff', .9); rim.position.set(-18, 14, -20); scene.add(rim);
}

// —— environment kit for the playground (same toon ramp + outline as the character; a warmer, dirtier, more detailed room) ——
export function envKit() {
  return {
    M: (c, o = {}) => T(c, o.side ? { side: o.side } : {}),
    glow: (tex, col) => new THREE.MeshBasicMaterial(tex ? { map: tex } : { color: col || '#ffffff' }),
    outline: g => addOutlines(g, outlineMat(INFO.ink, 3.0)),
    P: { floor: '#b98a5e', wall: '#8f9fb0', wall2: '#7f8fa2', trim: '#e8dcc6', rug: '#5d4a73', sky0: '#9fd3f2', sky1: '#f6e3b4', roofs: '#c7a98b', curtain: '#3f4d6b',
      desk: '#d9c4a0', deskLeg: '#3a3440', dark: '#2b2a33', rgb: '#7cf5d0', pad: '#3d3550', can: '#5be37d', can2: '#ff5a5f', pizzaBox: '#e9d6b0', pizza: '#f0b14a', lamp: '#ffcf6e',
      chair: '#2e2b36', chairAccent: '#e4613f', bedFrame: '#6e5844', sheet: '#e6e2d6', duvet: '#4f7fb8', sock: '#f2efe6', sock2: '#e4613f', laundry: '#9a8d7a',
      wood: '#9a7552', wood2: '#a8835e', fig1: '#ef476f', fig2: '#ffd166', fig3: '#06d6a0', posterBg: '#1f1f24', posterFg: '#ffd166', poster2: '#3d9c95', phone: '#25232b' },
  };
}
export function envLights(scene, R) {
  scene.add(new THREE.HemisphereLight('#ffe9d2', '#4b3f5c', 1.15));
  const sun = new THREE.DirectionalLight('#fff0d6', 1.9); sun.position.set(-10, 26, -24); sun.target.position.set(1, 6, 4); scene.add(sun, sun.target);   // through the window, from behind
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -14, near: 2, far: 80 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  const key = new THREE.DirectionalLight('#ffe2c4', 1.1); key.position.set(-18, 20, 26); scene.add(key);   // soft front fill from the camera side
  const mon = new THREE.PointLight('#8fd8ff', 22, 16, 1.6); mon.position.copy(R.monitorPos).add(new THREE.Vector3(-1, -.8, -2.2)); scene.add(mon);
  const lamp = new THREE.PointLight('#ffc070', 18, 18, 1.6); lamp.position.copy(R.lampPos); scene.add(lamp);
  return { mon };
}
