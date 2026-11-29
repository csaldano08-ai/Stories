// headkit.js — 3D face building blocks shared by the 3D concepts (each concept chooses its own shapes, detail and
// materials): a head mesh deformed from a sphere with REAL morph targets (jaw open, cheek puff), a fan mouth with
// morph targets (open / smile / frown / wide / narrow / round / asym), eyelid shells, brows rebuilt as tubes from
// three control points, glasses, pimples placed on the actual head surface (raycast), sweat drops, stink lines.
import * as THREE from 'three';
import { V } from './rig.js';
import { mulberry } from './util.js';

// ——— head: sphere deformed by a shape function f(p) → p', plus morph targets ———
export function headGeo({ r = 2.1, wS = 40, hS = 30, shape, jawY = -.55, jawDrop = .42, puff = .22, lowPoly = false }) {
  let g = new THREE.SphereGeometry(r, wS, hS);
  if (lowPoly) g = g.toNonIndexed();
  const pos = g.attributes.position, base = [], jaw = [], pf = [];
  for (let i = 0; i < pos.count; i++) {
    const p = V(pos.getX(i), pos.getY(i), pos.getZ(i)); const q = shape ? shape(p.clone(), r) : p;
    base.push(q);
    // jaw open: the chin and the lower face move down and slightly back (only the front-lower part)
    const fy = THREE.MathUtils.smoothstep(-(q.y - jawY), 0, r * .55), fz = THREE.MathUtils.smoothstep(q.z, -r * .2, r * .6);
    jaw.push(V(0, -jawDrop * fy * fz, -jawDrop * .25 * fy * fz));
    // cheek puff: sides of the lower face swell outwards
    const cy = Math.exp(-((q.y - (jawY + .35)) ** 2) / .5), cz = THREE.MathUtils.smoothstep(q.z, -r * .1, r * .5);
    pf.push(V(Math.sign(q.x) * puff * cy * cz * Math.min(1, Math.abs(q.x) / (r * .5)), 0, puff * .3 * cy * cz));
  }
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, base[i].x, base[i].y, base[i].z);
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(jaw.flatMap(v => [v.x, v.y, v.z]), 3), new THREE.Float32BufferAttribute(pf.flatMap(v => [v.x, v.y, v.z]), 3)];
  g.morphTargetsRelative = true;
  g.computeVertexNormals();
  return g;
}

// surface sampler: where does a ray from the front hit the head (head-local)? used to seat every face part ON the skin
export function surface(mesh) {
  const rc = new THREE.Raycaster(); mesh.updateMatrixWorld(true);
  const inv = mesh.matrixWorld.clone().invert();
  return (x, y, dir = V(0, 0, -1)) => {
    const o = V(x, y, 10).applyMatrix4(mesh.matrixWorld), d = dir.clone().transformDirection(mesh.matrixWorld);
    rc.set(o, d); const h = rc.intersectObject(mesh, false)[0]; if (!h) return null;
    const p = h.point.applyMatrix4(inv); const n = h.face.normal.clone(); return { p, n };
  };
}
export function surfaceDir(mesh) {   // ray from the head centre outwards along a direction
  const rc = new THREE.Raycaster(); mesh.updateMatrixWorld(true); const inv = mesh.matrixWorld.clone().invert();
  return dir => { const d = dir.clone().normalize(); const o = d.clone().multiplyScalar(12).applyMatrix4(mesh.matrixWorld);
    rc.set(o, d.clone().negate().transformDirection(mesh.matrixWorld)); const h = rc.intersectObject(mesh, false)[0]; if (!h) return null;
    return { p: h.point.applyMatrix4(inv), n: h.face.normal.clone() }; };
}

// ——— mouth: fan triangulation (centre + ring) with morph targets from one parametric lip curve ———
const N = 28;
export function mouthRing(c) {   // c = { open, smile, wide, round, asym } → 2N ring points (upper lip L→R, lower lip R→L)
  const w = .62 * (1 + .38 * (c.wide || 0)) * (1 - .42 * (c.round || 0));
  const pts = [];
  const mid = s => (c.smile || 0) * .3 * (s * s) - (c.smile || 0) * .07 + (c.asym || 0) * .11 * s;
  for (let i = 0; i < N; i++) { const s = -1 + 2 * i / (N - 1), e = Math.pow(1 - s * s, .6 - .25 * (c.round || 0));
    pts.push(new THREE.Vector2(s * w, mid(s) + (c.open || 0) * .16 * e * (1 + .8 * (c.round || 0)) + .012)); }
  for (let i = N - 1; i >= 0; i--) { const s = -1 + 2 * i / (N - 1), e = Math.pow(1 - s * s, .7 - .3 * (c.round || 0));
    pts.push(new THREE.Vector2(s * w, mid(s) - (c.open || 0) * .62 * e * (1 + .25 * (c.round || 0)) - .012)); }
  return pts;
}
export const MOUTH_TARGETS = { open: { open: 1 }, smile: { smile: 1 }, frown: { smile: -1 }, wide: { wide: 1 }, narrow: { wide: -1 }, round: { round: 1, open: 0 }, asym: { asym: 1 } };
export function mouthGeo(scale = 1, lip = 0) {   // lip > 0: an outward ring (the lip band) instead of the dark interior
  const mk = c => { const r = mouthRing(c); if (!lip) return [V(0, (r[N >> 1].y + r[N + (N >> 1)].y) / 2, 0), ...r.map(p => V(p.x, p.y, 0))];
    const out = []; const cy = (r[N >> 1].y + r[N + (N >> 1)].y) / 2;
    r.forEach(p => out.push(V(p.x, p.y, 0))); r.forEach(p => { const d = V(p.x, (p.y - cy), 0); const l = d.length() || 1; out.push(V(p.x + d.x / l * lip, p.y + d.y / l * lip * 1.3, 0)); }); return out; };
  const base = mk({}).map(v => v.multiplyScalar(scale));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(base.flatMap(v => [v.x, v.y, v.z]), 3));
  const idx = []; const M = 2 * N;
  if (!lip) for (let i = 0; i < M; i++) idx.push(0, 1 + i, 1 + (i + 1) % M);
  else for (let i = 0; i < M; i++) { const a = i, b = (i + 1) % M, c = M + i, d = M + (i + 1) % M; idx.push(a, c, b, b, c, d); }
  g.setIndex(idx);
  g.morphAttributes.position = Object.values(MOUTH_TARGETS).map(tc => { const t = mk(tc).map(v => v.multiplyScalar(scale)); return new THREE.Float32BufferAttribute(t.flatMap((v, i) => [v.x - base[i].x, v.y - base[i].y, 0]), 3); });
  g.morphTargetsRelative = true; g.computeVertexNormals();
  return g;
}
export function setMouthMorphs(mesh, m) {
  const I = mesh.morphTargetInfluences; const k = Object.keys(MOUTH_TARGETS);
  const v = { open: m.open, smile: Math.max(0, m.smile), frown: Math.max(0, -m.smile), wide: Math.max(0, m.wide), narrow: Math.max(0, -m.wide), round: m.round, asym: m.asym };
  k.forEach((n, i) => I[i] = v[n] || 0);
}
// bend a flat face part onto the head surface: each vertex z := surface z at (x,y) (approximated per vertex, base pose)
export function conform(geo, at, depth = .03) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = at(p.getX(i), p.getY(i)); if (h) p.setZ(i, h.p.z + depth); }
  p.needsUpdate = true; geo.computeVertexNormals();
}

// ——— brows: a tube through three control points, rebuilt when the controls change ———
export function browCurve(side, b, o) {   // side ±1 (character left = +1); o = { x, y, len, arch }
  const raise = (b.raise || 0) * .32, tilt = (b.tilt || 0) * .2, sq = (b.squash || 0) * .12;
  const inner = V(side * (o.x - o.len / 2 + sq), o.y + raise + tilt, 0), outer = V(side * (o.x + o.len / 2), o.y + raise - tilt * .6, 0);
  const midp = inner.clone().lerp(outer, .5); midp.y += o.arch * (1 - Math.abs(b.tilt || 0) * .6) + (b.raise || 0) * .05;
  return [inner, midp, outer];
}

// ——— pimples placed on the real head surface (seeded) ———
export function pimples(headMesh, n, seed, { r = [.05, .1], zones, colors = ['#d9574f', '#e8807a'], head = '#f6f0d8', seg = 8 } = {}) {
  const at = surfaceDir(headMesh), R = mulberry(seed), g = new THREE.Group();
  const Z = zones || [[-1.3, -.2, .9, .9], [1.3, -.2, .9, .9], [0, 1.25, 1.4, .45], [0, -1.2, .8, .35], [-.55, .2, .25, .35]];   // [cx, cy, w, h] in head xy
  for (let i = 0; i < n; i++) {
    const z = Z[i % Z.length]; const x = z[0] + (R() - .5) * z[2], y = z[1] + (R() - .5) * z[3];
    const h = at(V(x, y, 1.6)); if (!h) continue;
    const rr = r[0] + R() * (r[1] - r[0]);
    const m = new THREE.Mesh(new THREE.SphereGeometry(rr, seg, Math.max(4, seg - 2), 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: colors[i % colors.length] }));
    m.position.copy(h.p); m.quaternion.setFromUnitVectors(V(0, 1, 0), h.n); m.userData.outline = false; g.add(m);
    if (i % 3 === 0) { const w = new THREE.Mesh(new THREE.SphereGeometry(rr * .45, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: head })); w.position.y = rr * .55; w.userData.outline = false; m.add(w); }
  }
  return g;
}

// ——— sweat drops & stink lines (fx) ———
export function dropGeo(s = .14) {
  const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; pts.push(new THREE.Vector2(Math.sin(a) * s * (1 - Math.cos(a) * .0) * Math.pow(Math.sin(a / 2), .6), -Math.cos(a) * s * 1.5)); }
  return new THREE.LatheGeometry(pts, 10);
}
export function stinkLines(color = '#9fc35a', n = 3) {
  const g = new THREE.Group(), mats = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .75, depthWrite: false }); mats.push(m);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); mesh.userData.outline = false; mesh.userData.i = i; g.add(mesh);
  }
  g.userData.update = (amt, t, anchors) => {
    g.children.forEach((m, i) => {
      m.visible = amt > .02; if (!m.visible) return;
      const a = anchors[i % anchors.length], pts = [];
      for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push(V(a.x + Math.sin(u * 9 + t * 3 + i * 2) * .28 * u, a.y + u * 3.2 * amt, a.z + Math.cos(u * 7 + i) * .15)); }
      m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .07, 5); m.material.opacity = .7 * Math.min(1, amt * 1.4);
    });
  };
  return g;
}
export const toonRamp = (steps = [.45, .78, 1]) => { const d = new Uint8Array(steps.length * 4); steps.forEach((v, i) => d.set([v * 255, v * 255, v * 255, 255], i * 4)); const t = new THREE.DataTexture(d, steps.length, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
