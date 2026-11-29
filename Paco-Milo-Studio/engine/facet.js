// Mediterranean Low Poly — faceted geometry kit.
// Every surface is a non-indexed, flat-shaded triangle mesh with one colour per facet (vertex colours), so each
// triangle reads as a folded plane of matte card. Shapes are built from deformed icosahedra (blobs), ring tubes
// (limbs, clothing) and extruded plates (lapels, scarves). All jitter is hashed from position: fully deterministic.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const gauss = (x, s) => Math.exp(-(x * x) / (s * s));
export const DEG = Math.PI / 180;
const fr = x => x - Math.floor(x);
export const h3 = (x, y, z, s = 0) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453);

// one matte material for every faceted part (colour comes from the vertices)
export const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .92, metalness: 0 });
export const MAT2 = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .92, metalness: 0, side: THREE.DoubleSide });
const _c = new THREE.Color(), _hsl = {};

// colour every facet: col is a hex string or (centroid, normal) => hex; cj = lightness jitter per facet
export function paint(g, col, cj = .035, seed = 0) {
  const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Vector3(), N = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2);
    M.copy(A).add(B).add(C).multiplyScalar(1 / 3);
    N.subVectors(B, A).cross(C.clone().sub(A)).normalize();
    const hex = typeof col === 'function' ? col(M, N) : col;
    _c.set(hex); _c.getHSL(_hsl);
    const j = (h3(M.x * 9.1, M.y * 9.3, M.z * 9.7, seed) - .5) * 2 * cj;
    _c.setHSL(_hsl.h, _hsl.s, clamp(_hsl.l * (1 + j)));
    for (let k = 0; k < 3; k++) { c[(i + k) * 3] = _c.r; c[(i + k) * 3 + 1] = _c.g; c[(i + k) * 3 + 2] = _c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

export function mesh(g, mat = MAT) { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m; }

// Blob: icosahedron (detail 1 = 80 facets, 2 = 320) → jittered → scaled to radii → shaped → painted.
// shape(q, n) gets the scaled point q (Vector3, edit in place) and the unit direction n.
export function blob({ detail = 2, r = [1, 1, 1], shape = null, jitter = .07, seed = 1, color = '#ffffff', cj = .035 }) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.x += (h3(v.x, v.y, v.z, seed) - .5) * jitter;
    v.y += (h3(v.y, v.z, v.x, seed + 1) - .5) * jitter;
    v.z += (h3(v.z, v.x, v.y, seed + 2) - .5) * jitter;
    v.normalize();
    q.set(v.x * r[0], v.y * r[1], v.z * r[2]);
    if (shape) shape(q, v);
    p.setXYZ(i, q.x, q.y, q.z);
  }
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  return paint(ng, color, cj, seed);
}

// Tube along a path of rings. rings: [{ y, rx, rz, x = 0, z = 0 }] ordered top → bottom (any order works).
// Alternate rings are rotated half a step, so the sides fold into zig-zag triangles (antiprism facets).
export function tube({ rings, seg = 6, color = '#ffffff', cj = .035, seed = 3, jitter = .04, caps = [true, true], rot = 0, dome = .35, alt = true }) {
  const P = [], idx = [];
  rings.forEach((R, i) => {
    const off = rot + (alt ? (i % 2) * Math.PI / seg : 0);
    for (let k = 0; k < seg; k++) {
      const a = off + k * 2 * Math.PI / seg;
      const jr = 1 + (h3(i, k, seed) - .5) * jitter * 2;
      P.push([(R.x || 0) + Math.cos(a) * R.rx * jr, R.y, (R.z || 0) + Math.sin(a) * R.rz * jr]);
    }
  });
  const nR = rings.length, ctr = i => [rings[i].x || 0, rings[i].y, rings[i].z || 0];
  // every triangle is pushed with an "inside" reference point and wound so its normal points away from it
  const tri = (a, b, c, ins) => {
    const A = P[a], B = P[b], C = P[c];
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = [(A[0] + B[0] + C[0]) / 3 - ins[0], (A[1] + B[1] + C[1]) / 3 - ins[1], (A[2] + B[2] + C[2]) / 3 - ins[2]];
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  for (let i = 0; i < nR - 1; i++) {
    const c0 = ctr(i), c1 = ctr(i + 1), mid = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2, (c0[2] + c1[2]) / 2];
    for (let k = 0; k < seg; k++) {
      const a = i * seg + k, b = i * seg + (k + 1) % seg, c = (i + 1) * seg + k, d = (i + 1) * seg + (k + 1) % seg;
      if (!alt || i % 2 === 0) { tri(a, c, b, mid); tri(b, c, d, mid); } else { tri(a, c, d, mid); tri(a, d, b, mid); }
    }
  }
  const capAt = (ri) => {
    const R = rings[ri], ni = ri + (ri === 0 ? 1 : -1), nb = rings[ni], dy = Math.sign(R.y - nb.y) || 1;
    P.push([R.x || 0, R.y + dy * Math.min(R.rx, R.rz) * dome, R.z || 0]); const ci = P.length - 1;
    const c0 = ctr(ri), c1 = ctr(ni), ins = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2, (c0[2] + c1[2]) / 2];
    for (let k = 0; k < seg; k++) tri(ci, ri * seg + k, ri * seg + (k + 1) % seg, ins);
  };
  if (caps[0]) capAt(0);
  if (caps[1]) capAt(nR - 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  return paint(ng, color, cj, seed);
}

// Plate: a flat polygon (2D points in the xy plane) extruded by depth, no bevel. For lapels, scarves, pockets, eyelids.
export function plate({ pts, depth = .012, color = '#ffffff', cj = .02, seed = 5 }) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  let g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, steps: 1 });
  g.deleteAttribute('uv'); g = g.index ? g.toNonIndexed() : g; g.translate(0, 0, -depth / 2); g.computeVertexNormals();
  return paint(g, color, cj, seed);
}

// Simple low-poly disc facing +z (eyes, buttons, pupils)
export function disc({ r = .05, sx = 1, sy = 1, seg = 8, depth = .01, color = '#ffffff', cj = 0, rot = 0, seed = 7 }) {
  const pts = []; for (let k = 0; k < seg; k++) { const a = rot + k * 2 * Math.PI / seg; pts.push([Math.cos(a) * r * sx, Math.sin(a) * r * sy]); }
  return plate({ pts, depth, color, cj, seed });
}

// a joint: a named Group at a local offset
export function joint(name, parent, x = 0, y = 0, z = 0) { const j = new THREE.Group(); j.name = name; j.position.set(x, y, z); if (parent) parent.add(j); return j; }
