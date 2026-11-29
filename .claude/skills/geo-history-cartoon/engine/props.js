// props.js — low-poly flat-shaded props built from primitives (no textures), with articulated parts where they move.
// Sizes are in metres; callers scale them into the world (and state the exaggeration on screen).
import * as THREE from 'three';
const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .8, metalness: 0, flatShading: true }, o));
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.set(x, y, z); g.castShadow = g.receiveShadow = true; return g; };
const cyl = (r1, r2, h, n, m) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m); g.castShadow = true; return g; };
const pivot = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); return p; };

// hydraulic excavator: tracks → turret (yaw) → boom (pitch) → stick (pitch) → bucket (pitch); bucket can carry a load
export function makeExcavator({ body = 0xe0a52b, dark = 0x3a3a3a } = {}) {
  const g = new THREE.Group(), mb = M(body), md = M(dark), mg = M(0x9fb7c4, { roughness: .3 });
  for (const s of [-1, 1]) g.add(box(5.2, 1.1, 1.0, md, 0, .55, s * 1.5));
  const turret = pivot(0, 1.2, 0); g.add(turret);
  turret.add(box(3.6, 1.4, 2.8, mb, -.4, .7, 0), box(1.5, 1.6, 1.4, mb, .7, 2.0, .6), box(1.3, 1.1, 1.3, mg, .8, 2.1, .62), box(1.2, 1.2, 2.8, md, -1.9, .9, 0));
  const boom = pivot(1.2, 1.5, -.4); turret.add(boom);
  boom.add(box(5.2, .7, .6, mb, 2.6, 0, 0));
  const stick = pivot(5.2, 0, 0); boom.add(stick); stick.add(box(3.4, .5, .5, mb, 1.7, 0, 0));
  const bucket = pivot(3.4, 0, 0); stick.add(bucket);
  bucket.add(box(1.0, 1.1, 1.3, md, .3, -.5, 0));
  const load = new THREE.Mesh(new THREE.IcosahedronGeometry(.62, 0), M(0xb79f7a)); load.position.set(.35, -.3, 0); bucket.add(load);
  return { group: g, turret, boom, stick, bucket, load,
    pose({ yaw = 0, boomA = -.3, stickA = -1.2, bucketA = -.6, full = 0 }) { turret.rotation.y = yaw; boom.rotation.z = boomA; stick.rotation.z = stickA; bucket.rotation.z = bucketA; load.visible = full > .5; },
    bucketWorld(v = new THREE.Vector3()) { return bucket.localToWorld(v.set(.35, -.3, 0)); } };
}
// dump truck: cab + chassis + tipping bed (rear hinge) + wheels that roll by distance
export function makeTruck({ body = 0xd94f2b } = {}) {
  const g = new THREE.Group(), mb = M(body), md = M(0x2f2f2f), mg = M(0x9fb7c4, { roughness: .3 }), mo = M(0xb79f7a);
  g.add(box(6.6, .6, 2.4, md, 0, 1.0, 0), box(1.9, 1.8, 2.4, mb, 2.4, 2.1, 0), box(.2, .9, 2.0, mg, 3.36, 2.4, 0));
  const bed = pivot(-3.0, 1.3, 0); g.add(bed);
  bed.add(box(4.6, .3, 2.5, mb, 2.3, .15, 0), box(4.6, 1.3, .2, mb, 2.3, .8, 1.15), box(4.6, 1.3, .2, mb, 2.3, .8, -1.15), box(.2, 1.4, 2.5, mb, 4.5, .85, 0));
  const load = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), mo); load.scale.set(1.7, .55, .85); load.position.set(2.3, .9, 0); load.castShadow = true; bed.add(load);
  const wheels = [];
  for (const x of [2.3, -1.2, -2.4]) for (const s of [-1, 1]) { const w = cyl(.65, .65, .5, 10, md); w.rotation.x = Math.PI / 2; w.position.set(x, .65, s * 1.2); g.add(w); wheels.push(w); }
  return { group: g, bed, load, pose({ tip = 0, full = 1, dist = 0 }) { bed.rotation.z = tip * .9; load.visible = full > .5; for (const w of wheels) w.rotation.y = 0, w.rotation.z = -dist / .65; } };
}
// bulk carrier: hull, superstructure aft, hatches; a cargo level shows how loaded it is (draft)
export function makeShip({ hull = 0x2b3c4f, deck = 0x8a3a2c } = {}) {
  const g = new THREE.Group();
  const shape = new THREE.Shape(); shape.moveTo(-60, -7); shape.lineTo(52, -7); shape.quadraticCurveTo(66, -6, 70, 0); shape.quadraticCurveTo(66, 6, 52, 7); shape.lineTo(-60, 7); shape.lineTo(-60, -7);
  const hg = new THREE.ExtrudeGeometry(shape, { depth: 9, bevelEnabled: false }); hg.rotateX(Math.PI / 2); hg.translate(0, 9, 0);
  const h = new THREE.Mesh(hg, M(hull)); h.castShadow = h.receiveShadow = true; g.add(h);
  const band = box(130, 1.2, 14.2, M(0x9b2f25), -1, .6, 0); g.add(band);
  const top = box(118, .4, 13, M(deck), -3, 9.2, 0); g.add(top);
  for (let i = 0; i < 5; i++) g.add(box(12, 1.2, 9, M(0x5f6f78), 40 - i * 20, 9.9, 0));
  g.add(box(12, 10, 12, M(0xeeeae0), -52, 14.5, 0), box(10, 3, 13, M(0xeeeae0), -52, 21, 0), box(3, 7, 3, M(0x2b2b2b), -56, 26, 0));
  const cargo = []; for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(4.5, 3, 6), M(0xb79f7a)); c.position.set(40 - i * 20, 10.5, 0); c.scale.set(1.2, 1, .9); g.add(c); cargo.push(c); }
  return { group: g, pose({ load = 0 }) { cargo.forEach((c, i) => { const v = Math.min(1, Math.max(0, load * 5 - i)); c.visible = v > .02; c.scale.y = Math.max(.01, v); }); g.position.y = -2.5 * load; } };
}
// generic sports coupé (no brand, no badge), for the "wealth" opening
export function makeCar({ color = 0xc8262b } = {}) {
  const g = new THREE.Group(), mb = M(color, { roughness: .35, metalness: .3 }), md = M(0x1f1f1f), mg = M(0x2c3c48, { roughness: .2, metalness: .4 });
  g.add(box(4.4, .55, 1.9, mb, 0, .55, 0));
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(.75, 1.0, 1.9, 4, 1), mg); cab.rotation.set(Math.PI / 2, 0, Math.PI / 4); cab.scale.set(1.25, 1, .5); cab.position.set(-.3, 1.05, 0); g.add(cab);
  g.add(box(1.4, .25, 1.9, mb, 1.6, .9, 0));
  for (const x of [1.35, -1.35]) for (const s of [-1, 1]) { const w = cyl(.38, .38, .3, 10, md); w.rotation.x = Math.PI / 2; w.position.set(x, .38, s * .9); g.add(w); }
  g.add(box(.05, .18, 1.5, M(0xfff3c4, { emissive: 0x665a30 }), 2.2, .65, 0));
  return { group: g };
}
// a banded stack of generic banknotes (no real currency design) and a gold coin
export function makeCash({ notes = 8 } = {}) {
  const g = new THREE.Group(), mn = M(0x7fb07a), mb = M(0xe8dfb8);
  for (let i = 0; i < notes; i++) { const b = box(1.6, .05, .75, mn, (i % 2) * .03, .03 + i * .055, (i % 3) * .02); g.add(b); }
  g.add(box(.25, notes * .055 + .02, .78, mb, 0, notes * .0275 + .02, 0));
  return { group: g };
}
export function makeCoin() { const c = cyl(.5, .5, .1, 18, M(0xe0b23c, { metalness: .7, roughness: .3 })); return { group: c }; }
// a seabird (frigatebird-like silhouette) with flapping wings
export function makeBird({ color = 0x2b2b30 } = {}) {
  const g = new THREE.Group(), m = M(color, { side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(.12, 1.0, 5), m); body.rotation.z = -Math.PI / 2; g.add(body);
  const wing = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.1, .25); s.lineTo(1.0, -.05); s.lineTo(.3, -.25); s.lineTo(0, -.2); const w = new THREE.Mesh(new THREE.ShapeGeometry(s), m); w.rotation.x = -Math.PI / 2; const p = new THREE.Group(); p.add(w); return p; };
  const L = wing(), R = wing(); R.scale.z = -1; g.add(L, R);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.1, .6, 3), m); tail.rotation.z = Math.PI / 2; tail.position.x = -.7; g.add(tail);
  return { group: g, flap(ph) { const a = Math.sin(ph) * .55; L.rotation.x = a; R.rotation.x = -a; } };
}
// a cantilever loader: a steel truss arm reaching from the shore over the reef, with a conveyor band and a spout
export function makeCantilever({ length = 90 } = {}) {
  const g = new THREE.Group(), ms = M(0x8a8f94, { metalness: .4, roughness: .5 }), mc = M(0x3a3a3a);
  g.add(box(10, 30, 10, ms, 0, 15, 0));
  const arm = box(length, 3, 3, ms, length / 2, 29, 0); g.add(arm);
  for (let i = 0; i < length; i += 9) { const d = box(.6, 4.2, .6, ms, i + 2, 27.5, 1.4); d.rotation.z = .6; g.add(d); }
  g.add(box(length, .6, 2, mc, length / 2, 31, 0));
  const spout = box(2, 8, 2, ms, length - 1, 24, 0); g.add(spout);
  return { group: g, spoutLocal: new THREE.Vector3(length - 1, 20, 0) };
}
export function makeFlag({ w = 3, h = 1.5, tex } = {}) {   // a cloth flag on a pole, the cloth waves in the shader-free way (vertex update)
  const g = new THREE.Group(); const pole = cyl(.05, .05, 6, 6, M(0xdedede, { metalness: .5 })); pole.position.y = 3; g.add(pole);
  const geo = new THREE.PlaneGeometry(w, h, 12, 4); const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .9 })); cloth.position.set(w / 2, 6 - h / 2, 0); g.add(cloth);
  const base = geo.attributes.position.array.slice();
  return { group: g, wave(t) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3] + w / 2; p.setZ(i, Math.sin(x * 2.2 - t * 5) * .08 * x / w); } p.needsUpdate = true; geo.computeVertexNormals(); } };
}
export { M, box, cyl, pivot };
