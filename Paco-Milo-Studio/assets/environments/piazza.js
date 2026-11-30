// Piazza set — a stylised Italian square in Mediterranean Low Poly.
// Faceted buildings (jittered box shells) with shutters, balconies and geranium pots, a bell tower, an octagonal fountain,
// café tables with a striped parasol, potted olive trees, cobbles, bunting. Everything deterministic; update(t) sways the bunting.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { blob, tube, plate, mesh, paint, MAT, h3, clamp, lerp, DEG } from '../../engine/facet.js';
import { PAL } from '../../engine/palette.js';

const STONE = ['#d8cbb2', '#cdbea3', '#e2d6bf', '#c9b89a', '#d3c3a7'];
const WALLS = ['#efe3cc', '#e6cfa8', '#dcdfd6', '#efd6c4', '#e8c896', '#d9a27a', '#ebe2d1', '#cdd8d8'];
const SHUT = [PAL.olive, PAL.blue, '#6f8a5e', '#4f6b82'];

// faceted box: subdivided, inner vertices jittered so each face folds into a few planes
export function fbox(w, h, d, color, { seg = [2, 2, 1], jit = .04, seed = 1, cj = .03 } = {}) {
  let g = new THREE.BoxGeometry(w, h, d, seg[0], seg[1], seg[2]); g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const edge = (Math.abs(Math.abs(x) - w / 2) < 1e-4) + (Math.abs(Math.abs(y) - h / 2) < 1e-4) + (Math.abs(Math.abs(z) - d / 2) < 1e-4);
    if (edge >= 2) continue;   // keep corners and edges straight
    const j = jit * Math.min(w, h, d);
    p.setXYZ(i, x + (h3(x, y, z, seed) - .5) * j * (Math.abs(Math.abs(x) - w / 2) < 1e-4 ? .3 : 1), y + (h3(y, z, x, seed + 1) - .5) * j, z + (h3(z, x, y, seed + 2) - .5) * j * (Math.abs(Math.abs(z) - d / 2) < 1e-4 ? .3 : 1));
  }
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  return paint(ng, color, cj, seed);
}
const M = (g, x = 0, y = 0, z = 0, cast = true) => { const m = mesh(g); m.position.set(x, y, z); m.castShadow = cast; return m; };

// a facade window on the +z face: frame, glass, open shutters, optional balcony with geraniums
export function windowUnit(seed, { w = .72, h = 1.25, balcony = false, shutter = PAL.olive }) {
  const g = new THREE.Group();
  g.add(M(fbox(w + .18, h + .2, .06, '#f2e6cf', { seg: [1, 1, 1], seed }), 0, 0, .01));
  g.add(M(fbox(w, h, .05, '#4c5b69', { seg: [1, 2, 1], seed: seed + 1, cj: .06 }), 0, 0, .04));
  for (const s of [-1, 1]) {
    const sh = M(fbox(w * .5, h, .04, shutter, { seg: [1, 3, 1], seed: seed + 2 + s, cj: .05 }));
    const piv = new THREE.Group(); piv.position.set(s * (w / 2 + .02), 0, .06); piv.rotation.y = s * (62 + h3(seed, s, 1) * 25) * DEG; sh.position.x = s * w * .25; piv.add(sh); g.add(piv);
  }
  if (balcony) {
    g.add(M(fbox(w + .7, .09, .5, '#e7dcc6', { seg: [2, 1, 1], seed: seed + 5 }), 0, -h / 2 - .06, .27));
    const rail = '#3b4756';
    g.add(M(fbox(w + .7, .04, .04, rail, { seg: [1, 1, 1] }), 0, -h / 2 + .55, .5));
    for (let k = 0; k < 7; k++) g.add(M(fbox(.025, .55, .025, rail, { seg: [1, 1, 1] }), -(w + .7) / 2 + .04 + k * (w + .62) / 6, -h / 2 + .28, .5, false));
    for (let k = 0; k < 2; k++) {
      const px = (k ? 1 : -1) * (w / 2 + .12);
      g.add(M(tube({ rings: [{ y: .14, rx: .1, rz: .1 }, { y: 0, rx: .075, rz: .075 }], seg: 6, color: PAL.terracotta, seed: seed + 9 + k }), px, -h / 2 + .02, .32));
      g.add(M(blob({ detail: 1, r: [.16, .11, .14], color: M2 => (h3(M2.x * 9, M2.y * 9, M2.z * 9, seed) > .62 ? '#e0675a' : '#5f7a45'), seed: seed + 11 + k, jitter: .3 }), px, -h / 2 + .24, .32));
    }
  }
  return g;
}

function building({ x, z, w, d, floors, wall, shutter, ry = 0, seed, roof = 'hip', arcade = false, awning = null }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const H = floors * 3 + .4;
  g.add(M(fbox(w, H, d, wall, { seg: [Math.max(2, Math.round(w / 2)), floors * 2, 2], seed, jit: .05 }), 0, H / 2, 0));
  // plinth band and cornice
  g.add(M(fbox(w + .06, .5, d + .06, '#cbb79a', { seg: [3, 1, 1], seed: seed + 1 }), 0, .25, 0));
  g.add(M(fbox(w + .35, .28, d + .35, '#f1e5cf', { seg: [3, 1, 2], seed: seed + 2 }), 0, H + .14, 0));
  if (roof === 'hip') {
    const r = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1); r.rotateY(Math.PI / 4); r.deleteAttribute('uv');
    const rg = r.toNonIndexed(); rg.scale(w + .4, 1.6, d + .4); rg.computeVertexNormals(); paint(rg, '#c4683f', .05, seed + 3);
    g.add(M(rg, 0, H + .28 + .8, 0));
  } else {
    g.add(M(fbox(w + .1, .45, .14, wall, { seg: [3, 1, 1], seed: seed + 4 }), 0, H + .45, d / 2 - .02));
  }
  // windows on the front (+z) face
  const cols = Math.max(1, Math.floor((w - .6) / 1.7));
  for (let f = 1; f < floors; f++) for (let c = 0; c < cols; c++) {
    const wx = -w / 2 + (w / cols) * (c + .5), bal = f === 1 && (c + seed) % 2 === 0;
    const wu = windowUnit(seed * 31 + f * 7 + c, { balcony: bal, shutter: shutter ?? SHUT[(seed + c) % SHUT.length] });
    wu.position.set(wx, f * 3 + 1.55, d / 2); g.add(wu);
  }
  // ground floor: doors or arcade
  if (arcade) {
    const n = Math.max(2, Math.floor(w / 2.2));
    for (let k = 0; k <= n; k++) g.add(M(fbox(.36, 2.9, .4, '#efe2c8', { seg: [1, 2, 1], seed: seed + 20 + k }), -w / 2 + .18 + k * (w - .36) / n, 1.45, d / 2 + .25));
    g.add(M(fbox(w, .45, .5, '#efe2c8', { seg: [3, 1, 1], seed: seed + 40 }), 0, 3.05, d / 2 + .25));
    g.add(M(fbox(w - .4, 2.6, .05, '#7a5a44', { seg: [3, 2, 1], seed: seed + 41, cj: .08 }), 0, 1.4, d / 2 + .01));
  } else {
    for (let c = 0; c < cols; c++) {
      const wx = -w / 2 + (w / cols) * (c + .5);
      const door = plate({ pts: [[-.55, 0], [.55, 0], [.55, 1.9], [.39, 2.29], [0, 2.45], [-.39, 2.29], [-.55, 1.9]], depth: .06, color: c % 2 ? '#7a4f36' : PAL.blue, cj: .05, seed: seed + 50 + c });
      g.add(M(door, wx, .02, d / 2 + .02));
    }
  }
  if (awning) {
    const aw = new THREE.Group(); aw.position.set(0, 2.55, d / 2 + .02);
    const N = Math.max(4, Math.round(w / .45));
    for (let k = 0; k < N; k++) {
      const s = plate({ pts: [[0, 0], [w / N, 0], [w / N, -.75], [0, -.75]], depth: .02, color: k % 2 ? awning : '#f3ead8', cj: .02, seed: seed + 60 + k });
      const m = M(s, -w / 2 + k * w / N, 0, 0); m.rotation.x = -62 * DEG; aw.add(m);
    }
    g.add(aw);
  }
  return g;
}

function bellTower({ x, z, seed }) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(M(fbox(2.4, 15, 2.4, '#d9a273', { seg: [2, 8, 2], seed, jit: .04 }), 0, 7.5, 0));
  g.add(M(fbox(2.7, .35, 2.7, '#f1e5cf', { seg: [2, 1, 2], seed: seed + 1 }), 0, 12.2, 0));
  g.add(M(fbox(2.7, .35, 2.7, '#f1e5cf', { seg: [2, 1, 2], seed: seed + 2 }), 0, 15.1, 0));
  for (let k = 0; k < 4; k++) {
    const op = plate({ pts: [[-.45, 0], [.45, 0], [.45, 1.3], [.32, 1.62], [0, 1.75], [-.32, 1.62], [-.45, 1.3]], depth: .05, color: '#5d4a42', cj: .03, seed: seed + 3 + k });
    const m = M(op, 0, 12.7, 1.23); const pv = new THREE.Group(); pv.rotation.y = k * Math.PI / 2; pv.add(m); g.add(pv);
  }
  const r = new THREE.ConeGeometry(1.95, 3.2, 4, 1); r.rotateY(Math.PI / 4); r.deleteAttribute('uv'); const rg = r.toNonIndexed(); rg.computeVertexNormals(); paint(rg, '#c4683f', .05, seed + 9);
  g.add(M(rg, 0, 15.27 + 1.6, 0));
  return g;
}

function fountain(seed) {
  const g = new THREE.Group();
  g.add(M(tube({ rings: [{ y: .58, rx: 1.75, rz: 1.75 }, { y: .5, rx: 1.82, rz: 1.82 }, { y: 0, rx: 1.86, rz: 1.86 }], seg: 8, color: '#e6dac3', seed, rot: Math.PI / 8, alt: false, jitter: 0 })));
  const water = tube({ rings: [{ y: .46, rx: 1.58, rz: 1.58 }, { y: .44, rx: 1.58, rz: 1.58 }], seg: 16, color: M2 => (h3(M2.x * 5, 0, M2.z * 5, 3) > .5 ? '#7fb0c4' : '#6a9db3'), seed: seed + 1, jitter: .02, dome: 0 });
  g.add(M(water, 0, 0, 0, false));
  g.add(M(tube({ rings: [{ y: 1.6, rx: .2, rz: .2 }, { y: .9, rx: .16, rz: .16 }, { y: .45, rx: .28, rz: .28 }], seg: 8, color: '#e9dec8', seed: seed + 2 })));
  g.add(M(tube({ rings: [{ y: 1.85, rx: .72, rz: .72 }, { y: 1.62, rx: .45, rz: .45 }, { y: 1.55, rx: .2, rz: .2 }], seg: 8, color: '#e3d6bd', seed: seed + 3, rot: Math.PI / 8 })));
  g.add(M(blob({ detail: 0, r: [.16, .3, .16], color: PAL.terracotta, seed: seed + 4, jitter: 0 }), 0, 2.15, 0));
  return g;
}

function cafeTable(seed) {
  const g = new THREE.Group();
  g.add(M(tube({ rings: [{ y: .76, rx: .42, rz: .42 }, { y: .72, rx: .42, rz: .42 }], seg: 10, color: '#f2ece0', seed, jitter: 0, dome: 0 })));
  g.add(M(tube({ rings: [{ y: .72, rx: .03, rz: .03 }, { y: .05, rx: .03, rz: .03 }], seg: 5, color: '#3b4756', seed: seed + 1 })));
  g.add(M(tube({ rings: [{ y: .05, rx: .22, rz: .22 }, { y: 0, rx: .24, rz: .24 }], seg: 6, color: '#3b4756', seed: seed + 2, dome: 0 })));
  return g;
}
function chair(seed, color) {
  const g = new THREE.Group();
  g.add(M(fbox(.42, .05, .42, color, { seg: [1, 1, 1], seed }), 0, .46, 0));
  g.add(M(fbox(.42, .45, .04, color, { seg: [1, 2, 1], seed: seed + 1 }), 0, .7, -.2));
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(M(fbox(.035, .46, .035, '#3b4756', { seg: [1, 1, 1] }), a * .18, .23, b * .18));
  return g;
}
function parasol(seed) {
  const g = new THREE.Group();
  g.add(M(tube({ rings: [{ y: 2.35, rx: .025, rz: .025 }, { y: 0, rx: .025, rz: .025 }], seg: 5, color: '#f2ece0', seed })));
  const c = new THREE.ConeGeometry(1.25, .55, 8, 1, true); c.deleteAttribute('uv'); const cg = c.toNonIndexed(); cg.computeVertexNormals();
  paint(cg, (M2) => { const a = Math.atan2(M2.z, M2.x); return Math.floor((a + Math.PI) / (Math.PI / 4)) % 2 ? PAL.mustard : '#f6efe0'; }, .03, seed + 1);
  const cm = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .92, side: THREE.DoubleSide })); cm.castShadow = true; cm.receiveShadow = true; cm.position.y = 2.25; g.add(cm);
  return g;
}
function oliveTree(seed) {
  const g = new THREE.Group();
  g.add(M(tube({ rings: [{ y: .62, rx: .38, rz: .38 }, { y: .55, rx: .34, rz: .34 }, { y: 0, rx: .26, rz: .26 }], seg: 8, color: PAL.terracotta, seed })));
  const trunk = tube({ rings: [{ y: 1.9, rx: .06, rz: .06, x: .12 }, { y: 1.3, rx: .07, rz: .07, x: -.06 }, { y: .55, rx: .1, rz: .1, x: .03 }], seg: 6, color: '#7d6550', seed: seed + 1 });
  g.add(M(trunk));
  const leaf = ['#7d8f5b', '#6e8150', '#8a9a68', '#5f7146'];
  [[0, 2.2, 0, .62], [.42, 1.95, .2, .45], [-.4, 2.0, -.1, .48], [.1, 2.55, -.15, .42], [-.15, 1.85, .38, .38]].forEach(([x, y, z, r], k) =>
    g.add(M(blob({ detail: 1, r: [r, r * .78, r], color: leaf[k % 4], seed: seed + 5 + k, jitter: .25, cj: .07 }), x, y, z)));
  return g;
}

export function buildPiazza(scene, o = {}) {
  const G = new THREE.Group(); scene.add(G);
  // sky dome: zenith → horizon gradient (vertex colours), outside the AO pass by distance
  {
    const s = new THREE.SphereGeometry(260, 32, 16), p = s.attributes.position, col = [];
    const zen = new THREE.Color('#7fa9c8'), hor = new THREE.Color('#f4dcb6'), mid = new THREE.Color('#bcd2dd');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 260; const c = y < 0 ? hor.clone() : y < .25 ? hor.clone().lerp(mid, y / .25) : mid.clone().lerp(zen, Math.min(1, (y - .25) / .5)); col.push(c.r, c.g, c.b); }
    s.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const sky = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -1; G.add(sky);
  }
  // cobbles: a jittered grid, one stone tone per facet, a darker ring around the fountain
  {
    const S = 44, N = 88, g0 = new THREE.PlaneGeometry(S, S, N, N); g0.rotateX(-Math.PI / 2); g0.deleteAttribute('uv'); g0.deleteAttribute('normal');
    const g = mergeVertices(g0); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (Math.abs(x) < S / 2 - .01 && Math.abs(z) < S / 2 - .01) { p.setX(i, x + (h3(x, 0, z, 7) - .5) * .18); p.setZ(i, z + (h3(z, 0, x, 8) - .5) * .18); p.setY(i, (h3(x, 1, z, 9) - .5) * .025); } }
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    paint(ng, (M2) => { const r = Math.hypot(M2.x, M2.z + 6); if (Math.abs(r - 2.6) < .35) return '#bba98c'; const k = Math.floor(h3(Math.round(M2.x * 2), 0, Math.round(M2.z * 2), 4) * STONE.length); return STONE[k]; }, .05, 12);
    const ground = mesh(ng); ground.castShadow = false; G.add(ground);
  }
  // buildings around the square (the camera mostly looks toward −z)
  const B = [
    { x: -11.5, z: -12.5, w: 6.5, d: 6, floors: 3, wall: WALLS[0], seed: 3, awning: PAL.blue },
    { x: -5.2, z: -13.2, w: 5.8, d: 6, floors: 4, wall: WALLS[3], seed: 5, roof: 'flat' },
    { x: 1.2, z: -13.6, w: 6.6, d: 6, floors: 3, wall: WALLS[2], seed: 7, arcade: true },
    { x: 7.6, z: -12.8, w: 5.6, d: 6, floors: 4, wall: WALLS[1], seed: 9, awning: PAL.terracotta },
    { x: 13.4, z: -11.6, w: 5.6, d: 6, floors: 3, wall: WALLS[4], seed: 11, roof: 'flat' },
    { x: -12.6, z: -4.2, w: 6, d: 5, floors: 3, wall: WALLS[5], ry: Math.PI / 2, seed: 13 },
    { x: -13, z: 3.4, w: 6.5, d: 5, floors: 4, wall: WALLS[6], ry: Math.PI / 2, seed: 15, roof: 'flat', awning: PAL.mustard },
    { x: 12.4, z: -3.8, w: 6, d: 5, floors: 4, wall: WALLS[7], ry: -Math.PI / 2, seed: 17, awning: PAL.olive },
    { x: 12.8, z: 4, w: 6.5, d: 5, floors: 3, wall: WALLS[0], ry: -Math.PI / 2, seed: 19, roof: 'flat' },
    { x: -6, z: 13.2, w: 7, d: 6, floors: 3, wall: WALLS[1], ry: Math.PI, seed: 21 },
    { x: 3.5, z: 13.6, w: 7.5, d: 6, floors: 4, wall: WALLS[2], ry: Math.PI, seed: 23, roof: 'flat' },
  ];
  B.forEach(b => G.add(building(b)));
  const tower = bellTower({ x: -2.2, z: -19, seed: 41 }); G.add(tower);
  const ftn = fountain(51); ftn.position.set(0, 0, -6); G.add(ftn);
  // café corner (left of the action area) — the cheese waits on table 1
  const cafe = new THREE.Group(); cafe.position.set(-1.75, 0, -1.25); G.add(cafe);
  cafe.add(cafeTable(61));
  const ps = parasol(62); cafe.add(ps);
  [[-.62, 0, .1, 70], [.55, .2, -.35, -110], [0, -.62, -.1, 180]].forEach(([x, z, , ry], k) => { const c = chair(64 + k, k % 2 ? PAL.olive : '#6f8a5e'); c.position.set(x, 0, z); c.rotation.y = ry * DEG; cafe.add(c); });
  const t2 = new THREE.Group(); t2.position.set(-3.6, 0, .9); t2.add(cafeTable(71)); const c2 = chair(72, PAL.olive); c2.position.set(.6, 0, 0); c2.rotation.y = -90 * DEG; t2.add(c2); G.add(t2);
  const cup = M(tube({ rings: [{ y: .09, rx: .045, rz: .045 }, { y: 0, rx: .035, rz: .035 }], seg: 7, color: '#f6f1e6', seed: 75, caps: [false, true] }), .18, .76, .12); cafe.add(cup);
  // olive trees, planters
  [[2.9, -2.6, 81], [-4.3, -4.2, 83], [4.8, 2.6, 85]].forEach(([x, z, s]) => { const t = oliveTree(s); t.position.set(x, 0, z); t.rotation.y = h3(s, 1, 2) * 6; G.add(t); });
  // bunting: two catenaries of triangle flags across the square
  const flags = [];
  const lines = [[[-9.5, 6.2, -9.6], [9.5, 6.4, -9.2]], [[-10.2, 5.8, -2.5], [10.2, 6.0, -1.6]]];
  const fc = [PAL.terracotta, PAL.mustard, PAL.blue, '#f6efe0', PAL.olive];
  lines.forEach(([a, b], li) => {
    const n = 26;
    for (let k = 0; k < n; k++) {
      const u = (k + .5) / n, x = lerp(a[0], b[0], u), z = lerp(a[2], b[2], u), y = lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * 1.1;
      const f = mesh(plate({ pts: [[-.17, 0], [.17, 0], [0, -.38]], depth: .01, color: fc[(k + li * 2) % fc.length], cj: .03, seed: 90 + k + li * 40 }));
      f.material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9, side: THREE.DoubleSide });
      const piv = new THREE.Group(); piv.position.set(x, y, z); piv.rotation.y = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); piv.add(f); G.add(piv);
      flags.push({ f, ph: h3(k, li, 3) * 6.28 });
    }
  });
  scene.fog = new THREE.Fog('#e8e0cf', 32, 100);
  return {
    group: G, cafe, cup, fountain: ftn, tower,
    anchors: { cafeTable: new THREE.Vector3(-1.75, .78, -1.25), fountain: new THREE.Vector3(0, 0, -6), tower: new THREE.Vector3(-2.2, 14, -19) },
    update(t) { flags.forEach(({ f, ph }) => { f.rotation.x = Math.sin(t * 1.7 + ph) * .22 + .05; }); },
  };
}
