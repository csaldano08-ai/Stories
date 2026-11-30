// loft.js — closed solids from cross-section rings (hulls, boats, water bodies). Every ring is a closed polygon in the
// station's (z, y) plane at position x; consecutive rings are stitched with quads, both ends are capped with a proper
// triangulation, and the winding is fixed from the signed volume, so the result is watertight and outward-facing
// (needed by the stencil section caps).
import * as THREE from 'three';

export function loftRings(rings) {   // rings: [{ x, pts: [[z, y] | [z, y, dx]], ... }], all rings with the same point count
  const K = rings[0].pts.length, pos = [], idx = [];
  for (const r of rings) for (const p of r.pts) pos.push(r.x + (p[2] || 0), p[1], p[0]);
  for (let s = 0; s < rings.length - 1; s++) for (let k = 0; k < K; k++) { const a = s * K + k, b = s * K + (k + 1) % K, c = (s + 1) * K + (k + 1) % K, d = (s + 1) * K + k; idx.push(a, b, c, a, c, d); }
  const cap = (s, flip) => { const ring = rings[s].pts.map(p => new THREE.Vector2(p[0], p[1])); const tri = THREE.ShapeUtils.triangulateShape(ring, []);
    for (const t of tri) { const [a, b, c] = t.map(i => s * K + i); flip ? idx.push(a, c, b) : idx.push(a, b, c); } };
  cap(0, true); cap(rings.length - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  orientConsistently(g); if (signedVolume(g) < 0) flipAll(g);
  g.computeVertexNormals(); return g;
}
const flipAll = g => { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } };
// make every triangle agree with its neighbours (cap triangulations can come out with either winding): flood fill over
// shared edges (positions welded at 0.01 mm) — a neighbour must traverse the shared edge in the opposite direction
export function orientConsistently(g) {
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  const p = g.attributes.position, ix = g.index.array, T = ix.length / 3, key = i => `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
  const vk = Array.from({ length: p.count }, (_, i) => key(i)), edges = new Map(), seen = new Uint8Array(T);
  const ek = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const e = ek(vk[ix[3 * t + k]], vk[ix[3 * t + (k + 1) % 3]]); (edges.get(e) || edges.set(e, []).get(e)).push(t); }
  const dirOf = (t, a, b) => { for (let k = 0; k < 3; k++) { const u = vk[ix[3 * t + k]], v = vk[ix[3 * t + (k + 1) % 3]]; if (u === a && v === b) return 1; if (u === b && v === a) return -1; } return 0; };
  for (let s = 0; s < T; s++) { if (seen[s]) continue; seen[s] = 1; const st = [s];
    while (st.length) { const t = st.pop();
      for (let k = 0; k < 3; k++) { const a = vk[ix[3 * t + k]], b = vk[ix[3 * t + (k + 1) % 3]]; if (a === b) continue;
        for (const u of edges.get(ek(a, b))) { if (u === t || seen[u]) continue; if (dirOf(u, a, b) === 1) { const q = ix[3 * u + 1]; ix[3 * u + 1] = ix[3 * u + 2]; ix[3 * u + 2] = q; } seen[u] = 1; st.push(u); } } } }
}
export function signedVolume(g) { const p = g.attributes.position, ix = g.index.array; let V = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); V += a.dot(b.clone().cross(c)) / 6; } return V; }
// flat-shaded copy for hard-surface pieces (keeps watertightness for the QA by welding positions in the check)
export const faceted = g => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
