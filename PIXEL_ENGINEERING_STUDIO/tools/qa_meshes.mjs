// qa_meshes.mjs — every mesh that a section plane cuts must be a closed, consistently oriented solid, otherwise the
// stencil caps leak (coloured patches over closed parts). For each cuttable part: edges shared by ≠ 2 triangles
// (after welding positions at 0.01 mm), directed edges used twice (inconsistent winding) and the signed volume (> 0 = normals outward, consistent).
// Usage (from PIXEL_ENGINEERING_STUDIO): node tools/qa_meshes.mjs > qa/meshes.json
import { buildLocomotive } from '../engine/locomotive.js';
const L = buildLocomotive(), P = L.P, parts = [];
P.shells.forEach(([m], i) => parts.push([`shell_${i}`, m])); parts.push(['water', P.water], ['water_legs', P.waterLegs], ['firebox_inner', P.firebox]);
[...P.tubes, ...P.flues].forEach((t, i) => parts.push([`tube_${i}`, t.mesh])); parts.push(['dry_pipe', P.dryPipe], ['blastpipe', P.blast]);
for (const s of [-1, 1]) parts.push([`cylinder_${s > 0 ? 'R' : 'L'}`, P.side[s].cylinder], [`valve_chest_${s > 0 ? 'R' : 'L'}`, P.side[s].vchest]);
const out = {};
for (const [name, m] of parts) {
  const g = m.geometry, p = g.attributes.position, idx = g.index ? g.index.array : null, n = idx ? idx.length : p.count;
  const key = i => `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`, E = new Map(), DE = new Map(); let V = 0;
  for (let f = 0; f < n; f += 3) { const ii = [0, 1, 2].map(k => idx ? idx[f + k] : f + k), v = ii.map(key);
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;   // degenerate (lathe poles): no area, no edges
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], e = a < b ? a + '|' + b : b + '|' + a; E.set(e, (E.get(e) || 0) + 1); DE.set(a + '>' + b, (DE.get(a + '>' + b) || 0) + 1); }
    const q = ii.map(i => [p.getX(i), p.getY(i), p.getZ(i)]);
    V += (q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0])) / 6; }
  let open = 0, flipped = 0; for (const c of E.values()) if (c !== 2) open++; for (const c of DE.values()) if (c > 1) flipped++;   // a directed edge used twice = two neighbours with opposite winding
  out[name] = { triangles: n / 3, edges: E.size, edges_not_shared_by_2: open, edges_with_inconsistent_winding: flipped, signed_volume_m3: +V.toFixed(5) };
}
const bad = Object.entries(out).filter(([, r]) => r.edges_not_shared_by_2 > 0 || r.edges_with_inconsistent_winding > 0 || r.signed_volume_m3 <= 0).map(([k]) => k);
console.log(JSON.stringify({ parts: Object.keys(out).length, not_closed_or_inverted: bad, detail: out }, null, 1));
