// test_export.js (?test=export) — builds the models exactly as the film does and (1) measures them, (2) exports them
// as binary glTF. Results go to window.OUT (read by tools/qa_models.mjs). Nothing is drawn.
// Measured: closure/winding/volume of every part a section plane cuts (stencil caps need closed solids); barrels vs
// the inner hull and vs each other; the hold water vs the inner hull; feet of every standing figure vs the deck;
// two-bone IK errors (stretched or clamped limbs). Not measured here (checked on rendered frames only): sails vs
// masts and yards, rope end attachment.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildShip, setSailPlan, makeBoat, SHIP_DIM } from '../engine/ship.js';
import { makeFigure, poseStand, poseRower, ROLES } from '../engine/figures.js';

function closure(m) {
  const g = m.geometry, p = g.attributes.position, idx = g.index ? g.index.array : null, n = idx ? idx.length : p.count;
  const key = i => `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`, E = new Map(), DE = new Map(); let V = 0;
  for (let f = 0; f < n; f += 3) { const ii = [0, 1, 2].map(k => idx ? idx[f + k] : f + k), v = ii.map(key); if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], e = a < b ? a + '|' + b : b + '|' + a; E.set(e, (E.get(e) || 0) + 1); DE.set(a + '>' + b, (DE.get(a + '>' + b) || 0) + 1); }
    const q = ii.map(i => [p.getX(i), p.getY(i), p.getZ(i)]);
    V += (q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0])) / 6; }
  let open = 0, flip = 0; const where = []; for (const [e, c] of E) if (c !== 2) { open++; if (where.length < 12) where.push(e.split('|')[0].split(',').map(v => +(v / 1e5).toFixed(2))); } for (const c of DE.values()) if (c > 1) flip++;
  const s = m.scale; return { triangles: n / 3, open_edges: open, inconsistent_winding: flip, signed_volume_m3: +(V * s.x * s.y * s.z).toFixed(4), ...(open ? { open_edge_at: where } : {}) };
}
export async function run() {
  const OUT = { meshes: {}, barrels: {}, water: {}, figures: [], rowers: [], glb: {} };
  const keel = -SHIP_DIM.draft, MC = buildShip({ waterLevel: keel + SHIP_DIM.shell + 1.07 }); setSailPlan(MC.P, 'found'); MC.root.updateMatrixWorld(true);
  const P = MC.P, F = MC.F, D = F.D;
  // 1) closed solids for every cuttable part
  const parts = [['hull', P.hull], ['deck', P.deck], ['cabin', P.cabin], ['forward_house', P.house], ['hold_water', P.water], ...P.pumps.flatMap((pm, i) => [[`pump${i}_tube`, pm.tube], [`pump${i}_well`, pm.below]])];
  for (const [k, m] of parts) OUT.meshes[k] = closure(m);
  // 2) barrels: clearance to the inner hull (both ends, top and bottom of the barrel) and to their neighbours
  const B = P.barrels, inner = (x, y) => { const hb = F.halfB(x, y); return hb - D.shell > .03 ? hb - D.shell : hb * .5; };   // the modelled inner skin (as hullShell)
  let minHull = 1e9, minKeel = 1e9, overlaps = 0, minGap = 1e9;
  for (const [x, y, z] of B.pos) { for (const xx of [x - B.len / 2, x, x + B.len / 2]) for (const yy of [y - B.R, y, y + B.R]) minHull = Math.min(minHull, inner(xx, yy) - (Math.abs(z) + B.R));
    minKeel = Math.min(minKeel, (y - B.R) - (F.keelY(x) + D.shell)); }
  for (let i = 0; i < B.pos.length; i++) for (let j = i + 1; j < B.pos.length; j++) { const a = B.pos[i], b = B.pos[j]; const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]), dz = Math.abs(a[2] - b[2]);
    if (dx < B.len) { const radial = Math.hypot(dy, dz) - 2 * B.R; minGap = Math.min(minGap, radial); if (radial < -1e-4) overlaps++; } }
  OUT.barrels = { placed: B.count, slots_available: B.slots, documented_cargo: 1701, min_clearance_to_inner_hull_m: +minHull.toFixed(4), min_clearance_to_keel_m: +minKeel.toFixed(4), min_gap_between_barrels_m: +minGap.toFixed(4), overlapping_pairs: overlaps };
  // 3) hold water: every vertex inside the inner hull (it must not cross the structure)
  { const p = P.water.geometry.attributes.position; let worst = -1e9; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); worst = Math.max(worst, Math.abs(z) - inner(x, y)); }
    OUT.water = { vertices: p.count, max_outside_inner_hull_m: +worst.toFixed(4), level_above_keel_m: 1.07 }; }
  // 4) figures standing on the deck (port positions): sole height vs deck, IK error
  const people = [['captain', -13.6, -.9], ['woman', -12.7, -1.4], ['child', -12.35, -1.05], ['mate', -4.0, -1.5], ['sailor2', 1.0, 2.6], ['steward', 6.4, -1.2], ['sailor', 9.6, 2.4], ['sailor2', 11.8, -1.8], ['sailor', 3.0, -2.8], ['mate', -6.4, 2.6]];
  for (const [r, x, z] of people) { const f = makeFigure(r); MC.root.add(f.root); const gy = F.deckY(x); const res = poseStand(f, { at: new THREE.Vector3(x, 0, z), ground: gy }); f.root.updateMatrixWorld(true);
    const bb = new THREE.Box3(); f.legs.forEach(l => l.e.traverse(o => { if (o.isMesh) bb.expandByObject(o); }));
    const inside = Math.abs(z) + .2 < F.halfB(x, gy) - D.shell;
    OUT.figures.push({ role: r, x, z, sole_minus_deck_m: +(bb.min.y - gy).toFixed(4), ik_max_err_m: +Math.max(...res.map(q => q.err)).toFixed(4), ik_clamped: res.some(q => q.clamped), inside_bulwarks: inside }); MC.root.remove(f.root); }
  // 5) rowers: the same calls as the film's boat (seat, feet, both hands on the oar loom)
  const boat = makeBoat(); boat.updateMatrixWorld(true);
  for (const ph of [0, .8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6]) { const sw = Math.sin(ph), lift = Math.cos(ph);   // identical to worlds.js (boat frame, heading 0)
    for (const k of [0, 1]) { const f = makeFigure(k ? 'sailor' : 'mate'), lx = -.95 + k * 1.0, seat = new THREE.Vector3(lx, -.18, 0);
      const lock = [new THREE.Vector3(lx + .45, .1, .72), new THREE.Vector3(lx + .45, .1, -.72)];
      const hw = lock.map(L => { const a = sw * .55; return new THREE.Vector3(L.x + Math.cos(a) * -.05 - .35 * Math.cos(a), L.y + .02 + lift * .06, L.z - Math.sign(L.z) * .62); });
      const feet = [new THREE.Vector3(lx + .7, -.5, .14), new THREE.Vector3(lx + .7, -.5, -.14)];
      const res = poseRower(f, { seat, feet, handle: hw, lean: -sw * .22, yaw: Math.PI / 2 });
      OUT.rowers.push({ seat: k, phase: ph, ik_max_err_m: +Math.max(...res.map(q => q.err)).toFixed(4), ik_clamped: res.some(q => q.clamped) }); } }
  // 6) GLB export (named parts; instanced barrels exported as instances where supported)
  P.hull.name = 'hull'; P.deck.name = 'deck_with_hatches'; P.cabin.name = 'cabin_trunk'; P.house.name = 'forward_house'; P.water.name = 'hold_water_3.5ft_testimony'; B.mesh.name = 'barrels_alcohol';
  P.sails.forEach((s, i) => s.name ||= `sail_${i}`); MC.root.name = 'Mary_Celeste_1872_reconstruction';
  const ex = new GLTFExporter(), glb = o => new Promise((ok, ko) => ex.parse(o, r => ok(r), ko, { binary: true }));
  const b64 = ab => { let s = '', u = new Uint8Array(ab); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  OUT.glb.mary_celeste = b64(await glb(MC.root));
  const b2 = makeBoat(); b2.name = 'yawl_ship_boat'; OUT.glb.yawl = b2 ? b64(await glb(b2)) : null;
  const cast = new THREE.Group(); cast.name = 'figures_1872'; Object.keys(ROLES).forEach((r, i) => { const f = makeFigure(r); f.root.name = r; poseStand(f, { at: new THREE.Vector3(i * .9, 0, 0) }); cast.add(f.root); });
  OUT.glb.figures = b64(await glb(cast));
  window.OUT = OUT; window.READY = true; window.render = () => {}; window.DUR = 0;
}
