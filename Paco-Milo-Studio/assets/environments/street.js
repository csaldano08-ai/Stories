// Episode 03 set — a stylised shopping street (Mediterranean Low Poly). The street runs along x; the main row of shops
// faces +z behind the action (front faces at z = -2.4), a second row faces -z across the street (z = +5.2) for reverse
// shots. Stations on the sidewalk, left to right: MODA (rack with T-shirts and trousers), SCARPE (shoe table),
// CAPPELLI (hat stand + standing mirror), OCCHIALI (sunglasses tower). Rich but tidy; deterministic; no stage.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { blob, tube, plate, disc, mesh, paint, h3, lerp, DEG } from '../../engine/facet.js';
import { PAL } from '../../engine/palette.js';
import { fbox, windowUnit } from './piazza.js';
import { tshirt, trousers, sneakers, hat, sunglasses, WORD_COL } from '../props/clothes.js';

const M = (g, x = 0, y = 0, z = 0) => { const m = mesh(g); m.position.set(x, y, z); return m; };
const CREAM = '#F6EFE0';
const PAVE = ['#d9cdb6', '#cfc2a8', '#e2d7c2', '#d4c6ad'];
const ROAD = ['#8d8478', '#958c80', '#857c71'];

// a painted shop sign: the only text in the set (the Italian shop names are part of the lesson)
function sign(text, bg, fg = CREAM, w = 1.9, h = .42) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const x = cv.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, cv.width, cv.height);
  x.fillStyle = fg; x.font = `800 ${Math.round(cv.height * .56)}px "Barlow Condensed"`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.letterSpacing = '6px'; x.fillText(text, cv.width / 2, cv.height * .54);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .05), [0, 0, 0, 0, 1, 0].map(k => k ? new THREE.MeshStandardMaterial({ map: tex, roughness: .7 }) : new THREE.MeshStandardMaterial({ color: bg, roughness: .7, flatShading: true })));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function awning(w, d, color, seed) {
  const g = new THREE.Group(), N = Math.max(4, Math.round(w / .34));
  for (let k = 0; k < N; k++) {
    const s = mesh(plate({ pts: [[0, 0], [w / N, 0], [w / N, -d], [0, -d]], depth: .016, color: k % 2 ? color : CREAM, cj: .02, seed: seed + k }));
    s.position.set(-w / 2 + k * (w / N), 0, 0); s.rotation.x = -70 * DEG; g.add(s);
    const tip = mesh(plate({ pts: [[0, 0], [w / N, 0], [w / N / 2, -.13]], depth: .014, color: k % 2 ? color : CREAM, cj: .02, seed: seed + 40 + k }));
    tip.position.set(-w / 2 + k * (w / N), -d * Math.sin(70 * DEG), d * Math.cos(70 * DEG)); g.add(tip);
  }
  return g;
}

// one shop: two floors, a wide display window with a lit interior, a sign band and an awning. Front face at z = 0.
function shop({ w = 2.6, wall = '#efe3cc', accent = PAL.terracotta, name = 'MODA', seed = 1, goods = null, floors = 2 }) {
  const g = new THREE.Group(), H1 = 2.7, H2 = 1.75, D = 3;
  const winW = w - .7, winH = 1.75, winY = .45;
  // ground floor: piers, plinth, lintel around the window opening
  g.add(M(fbox(.35, H1, D, wall, { seed }), -w / 2 + .175, H1 / 2, -D / 2));
  g.add(M(fbox(.35, H1, D, wall, { seed: seed + 1 }), w / 2 - .175, H1 / 2, -D / 2));
  g.add(M(fbox(winW, winY, D, '#cbbd9f', { seed: seed + 2 }), 0, winY / 2, -D / 2));
  g.add(M(fbox(winW, H1 - winY - winH, D, wall, { seed: seed + 3 }), 0, (winY + winH + H1) / 2, -D / 2));
  // interior: warm-lit box behind the glass
  const inside = new THREE.Group(); inside.position.set(0, winY, -.55); g.add(inside);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), new THREE.MeshStandardMaterial({ color: '#f3dcb8', emissive: '#f0c88e', emissiveIntensity: .32, roughness: 1 }));
  back.position.set(0, winH / 2, -.4); inside.add(back);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(winW, .9), new THREE.MeshStandardMaterial({ color: '#b98f62', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, .01, 0); inside.add(floor);
  for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(.9, winH), new THREE.MeshStandardMaterial({ color: '#e8cda5', emissive: '#e8b77a', emissiveIntensity: .18 })); side.position.set(sx * winW / 2, winH / 2, 0); side.rotation.y = -sx * Math.PI / 2; inside.add(side); }
  if (goods) goods(inside, winW, winH, seed);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), new THREE.MeshStandardMaterial({ color: '#cfe3ea', transparent: true, opacity: .16, roughness: .05, metalness: .4 }));
  glass.position.set(0, winY + winH / 2, -.08); g.add(glass);
  const frame = '#3B4756';
  g.add(M(fbox(winW + .08, .06, .1, frame, { seg: [1, 1, 1] }), 0, winY + winH, -.06));
  g.add(M(fbox(winW + .08, .06, .1, frame, { seg: [1, 1, 1] }), 0, winY, -.06));
  g.add(M(fbox(.05, winH, .08, frame, { seg: [1, 1, 1] }), 0, winY + winH / 2, -.06));
  // sign band + awning
  const sg = sign(name, accent, CREAM, Math.min(w - .5, 2.2), .42); sg.position.set(0, winY + winH + .36, .04); g.add(sg);
  const aw = awning(winW + .2, .7, accent, seed + 20); aw.position.set(0, winY + winH + .1, .02); g.add(aw);
  // upper floors
  for (let f = 0; f < floors - 1; f++) {
    const y0 = H1 + f * H2;
    g.add(M(fbox(w, H2, D, wall, { seed: seed + 30 + f }), 0, y0 + H2 / 2, -D / 2));
    const nW = w > 2.4 ? 2 : 1;
    for (let k = 0; k < nW; k++) { const wu = windowUnit(seed + 40 + k + f * 3, { w: .62, h: 1.05, balcony: f === 0 && k === 0 && h3(seed, 2, 3) > .5, shutter: [PAL.olive, PAL.blue, '#6f8a5e'][(seed + k) % 3] }); wu.position.set(nW === 1 ? 0 : (k - .5) * w * .48, y0 + H2 * .52, 0); g.add(wu); }
  }
  const top = H1 + (floors - 1) * H2;
  g.add(M(fbox(w + .1, .14, D + .1, '#e9dcc3', { seed: seed + 60 }), 0, top + .07, -D / 2));
  return g;
}

// —— window displays ——
const shirtsIn = (g, w, h, seed) => { const cols = ['#FF8A3D', '#F6EFE0', '#5EC8F2', '#E86A6A', '#FFD23F']; const rod = M(tube({ rings: [{ y: 0, rx: .015, rz: .015 }, { y: w * .8, rx: .015, rz: .015 }], seg: 5, color: '#8a8378', seed }), -w * .4, h * .8, -.1); rod.rotation.z = -90 * DEG; rod.position.x = -w * .4; g.add(rod); for (let k = 0; k < 5; k++) { const s = tshirt(cols[k], seed + k * 3); s.scale.setScalar(.85); s.position.set(-w * .36 + k * w * .18, h * .8 + .06, -.1 + (k % 2) * .05); g.add(s); } };
const shoesIn = (g, w, h, seed) => { const cols = ['#FFD23F', '#E86A6A', '#F6EFE0', '#5EC8F2', '#3B4756', '#FF8A3D']; for (let r = 0; r < 2; r++) { g.add(M(fbox(w * .86, .04, .32, '#efe3cc', { seg: [1, 1, 1], seed: seed + r }), 0, .45 + r * .55, -.12)); for (let k = 0; k < 3; k++) { const s = sneakers(cols[(k + r * 3) % 6], seed + 10 + k + r * 5); s.scale.setScalar(.85); s.position.set((k - 1) * w * .3, .47 + r * .55, -.12); s.rotation.y = (k - 1) * 18 * DEG; g.add(s); } } };
const hatsIn = (g, w, h, seed) => { const cols = ['#A77BF3', '#3B4756', '#C9772F', '#F6EFE0', '#5DBB63']; for (let k = 0; k < 5; k++) { const y = .55 + (k % 2) * .4; g.add(M(tube({ rings: [{ y: 0, rx: .02, rz: .02 }, { y, rx: .02, rz: .02 }], seg: 4, color: '#8a8378', seed: seed + k }), (k - 2) * w * .2, 0, -.1)); g.add(M(blob({ detail: 1, r: [.09, .1, .09], color: '#e9dcc3', seed: seed + 9 + k }), (k - 2) * w * .2, y + .08, -.1)); const ht = hat(cols[k], seed + 20 + k); ht.position.set((k - 2) * w * .2, y + .15, -.1); ht.rotation.y = k * .7; g.add(ht); } };
const glassesIn = (g, w, h, seed) => { const cols = ['#FF7A85', '#3B4756', '#FFD23F', '#5EC8F2', '#A77BF3', '#F6EFE0']; for (let r = 0; r < 2; r++) { g.add(M(fbox(w * .8, .03, .22, '#efe3cc', { seg: [1, 1, 1], seed: seed + r }), 0, .55 + r * .5, -.15)); for (let k = 0; k < 3; k++) { const s = sunglasses({ sep: .13, lw: .09, lh: .06, arm: .13, color: cols[(k + r * 3) % 6], seed: seed + k + r * 3 }); s.position.set((k - 1) * w * .27, .62 + r * .5, -.1); s.rotation.x = -8 * DEG; g.add(s); } } };
const jacketIn = (g, w, h, seed) => {   // two mannequins: a green jacket and a cream one
  [[-.25, '#5DBB63'], [.3, '#F6EFE0']].forEach(([x, c], i) => {
    g.add(M(tube({ rings: [{ y: 0, rx: .02, rz: .02 }, { y: .55, rx: .02, rz: .02 }], seg: 4, color: '#8a8378', seed: seed + i }), x * w, 0, -.05));
    const torso = M(tube({ rings: [{ y: 0, rx: .17, rz: .11 }, { y: .4, rx: .21, rz: .13 }, { y: .5, rx: .14, rz: .1 }, { y: .55, rx: .05, rz: .05 }], seg: 8, color: c, cj: .04, seed: seed + 5 + i, caps: [true, true] }), x * w, .55, -.05); g.add(torso);
    g.add(M(blob({ detail: 1, r: [.07, .085, .075], color: '#e9dcc3', seed: seed + 9 + i }), x * w, 1.2, -.05));
  });
};

// the outdoor clothes rack: a chrome rail on two feet, hangers along it
function rack(seed) {
  const g = new THREE.Group(), L = 1.5, Y = 1.32;
  for (const sx of [-1, 1]) {
    g.add(M(tube({ rings: [{ y: 0, rx: .018, rz: .018 }, { y: Y, rx: .016, rz: .016 }], seg: 5, color: '#b9b4ac', seed }), sx * L / 2, 0, 0));
    const ft = M(tube({ rings: [{ y: 0, rx: .015, rz: .015 }, { y: .5, rx: .015, rz: .015 }], seg: 4, color: '#b9b4ac', seed }), sx * L / 2, .03, -.25); ft.rotation.x = 90 * DEG; g.add(ft);
  }
  const bar = M(tube({ rings: [{ y: 0, rx: .016, rz: .016 }, { y: L + .04, rx: .016, rz: .016 }], seg: 5, color: '#c9c4bb', seed }), -L / 2 - .02, Y, 0); bar.rotation.z = -90 * DEG; g.add(bar);
  // hung items, facing +z (toward the street). The hero T-shirt and trousers are separate objects (see anchors).
  const items = [['t', '#F6EFE0'], ['t', '#5EC8F2'], ['p', '#C9772F'], ['p', '#3B4756'], ['t', '#E86A6A']];
  const XS = [-.1, 0, .1, .66, .72];   // side-on items clustered between the two face-out hero pieces (maglietta x -.52, pantaloni x +.4)
  items.forEach(([k, c], i) => { const o = k === 't' ? tshirt(c, seed + 10 + i) : trousers(c, seed + 10 + i); o.position.set(XS[i], Y + .065, 0); o.rotation.y = -62 * DEG; g.add(o); });
  return g;
}

function shoeTable(seed) {
  const g = new THREE.Group();
  g.add(M(fbox(1.1, .06, .55, '#e9dcc3', { seg: [1, 1, 1], seed }), 0, .74, 0));
  for (const [x, z] of [[-.48, -.22], [.48, -.22], [-.48, .22], [.48, .22]]) g.add(M(tube({ rings: [{ y: 0, rx: .025, rz: .025 }, { y: .72, rx: .02, rz: .02 }], seg: 4, color: '#8a6a45', seed }), x, 0, z));
  const others = [['#E86A6A', -.33], ['#F6EFE0', .34]];
  others.forEach(([c, x], i) => { const s = sneakers(c, seed + 5 + i); s.position.set(x, .77, -.05); s.rotation.y = (i ? -20 : 25) * DEG; g.add(s); });
  return g;
}

function hatStand(seed) {
  const g = new THREE.Group();
  g.add(M(disc({ r: .2, seg: 8, depth: .04, color: '#7E5C38', seed }), 0, .02, 0).rotateX(-Math.PI / 2));
  g.add(M(tube({ rings: [{ y: 0, rx: .03, rz: .03 }, { y: 1.33, rx: .025, rz: .025 }], seg: 6, color: '#9A7247', seed }), 0, 0, 0));
  // the top of the pole is left free: the hero hat (violet) rests there (rest.cappello)
  const pegs = [[0, 1.33, 0, null], [-.16, 1.18, .02, '#C9772F'], [.16, 1.1, .04, '#3B4756']];
  pegs.forEach(([x, y, z, c], i) => {
    if (!c) return;
    if (i) { const p = M(tube({ rings: [{ y: 0, rx: .013, rz: .013 }, { y: .17, rx: .012, rz: .012 }], seg: 4, color: '#9A7247', seed: seed + i }), 0, y - .1, 0); p.rotation.z = (x < 0 ? 1 : -1) * 62 * DEG; g.add(p); }
    const h = hat(c, seed + 10 + i); h.position.set(x * 1.05, y + .01, z); h.rotation.z = x * 1.2; g.add(h);
  });
  return g;
}

function glassesTower(seed) {
  const g = new THREE.Group();
  g.add(M(disc({ r: .22, seg: 8, depth: .04, color: '#3B4756', seed }), 0, .02, 0).rotateX(-Math.PI / 2));
  g.add(M(tube({ rings: [{ y: 0, rx: .13, rz: .13 }, { y: 1.5, rx: .1, rz: .1 }], seg: 6, color: '#efe3cc', seed: seed + 1, cj: .05 }), 0, 0, 0));
  g.add(M(tube({ rings: [{ y: 0, rx: .12, rz: .12 }, { y: .1, rx: .12, rz: .12 }], seg: 6, color: WORD_COL.occhiali, seed: seed + 2 }), 0, 1.5, 0));
  const cols = ['#3B4756', '#FFD23F', '#5EC8F2', '#A77BF3', '#F6EFE0', '#E86A6A'];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
    if (r === 1 && (k === 1 || k === 3)) continue;   // the two empty slots: the hero pairs are separate objects (rest.glassesA/B)
    const a = k * Math.PI / 2 + r * .4, s = sunglasses({ sep: .1, lw: .07, lh: .05, arm: .1, color: cols[(k + r * 2) % 6], seed: seed + 10 + k + r * 4 });
    s.position.set(Math.sin(a) * .14, .75 + r * .25, Math.cos(a) * .14); s.rotation.y = a; g.add(s);
  }
  return g;
}

function lamp(seed) {
  const g = new THREE.Group();
  g.add(M(tube({ rings: [{ y: 0, rx: .06, rz: .06 }, { y: .3, rx: .045, rz: .045 }, { y: 3.4, rx: .035, rz: .035 }], seg: 6, color: '#3B4756', seed }), 0, 0, 0));
  const head = M(tube({ rings: [{ y: 0, rx: .09, rz: .09 }, { y: .26, rx: .14, rz: .14 }, { y: .32, rx: .05, rz: .05 }], seg: 6, color: '#3B4756', seed: seed + 1 }), 0, 3.35, 0); g.add(head);
  const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(.085, 0), new THREE.MeshStandardMaterial({ color: '#fff1cf', emissive: '#ffd896', emissiveIntensity: 1.2 })); bulb.position.y = 3.42; g.add(bulb);
  return g;
}

function planter(seed, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(M(fbox(.5, .42, .5, PAL.terracotta, { seed }), 0, .21, 0));
  g.add(M(blob({ detail: 1, r: [.3, .32, .3], color: '#6f8a5e', seed: seed + 1, jitter: .15, cj: .08 }), 0, .7, 0));
  return g;
}

export function buildStreet(scene) {
  const G = new THREE.Group(); scene.add(G);
  // sky: warm late-afternoon gradient
  {
    const s = new THREE.SphereGeometry(260, 32, 16), p = s.attributes.position, col = [];
    const zen = new THREE.Color('#86b2d1'), hor = new THREE.Color('#f7dcb0'), mid = new THREE.Color('#c4d7df');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 260; const c = y < 0 ? hor.clone() : y < .25 ? hor.clone().lerp(mid, y / .25) : mid.clone().lerp(zen, Math.min(1, (y - .25) / .5)); col.push(c.r, c.g, c.b); }
    s.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const sky = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -1; G.add(sky);
  }
  // ground: sidewalks in pale stone slabs, the street in warm grey setts, a curb in between
  {
    const S = 40, N = 80, g0 = new THREE.PlaneGeometry(S, 14, N, 28); g0.rotateX(-Math.PI / 2); g0.translate(0, 0, 1.4); g0.deleteAttribute('uv'); g0.deleteAttribute('normal');
    const g = mergeVertices(g0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const road = z > 1.0 && z < 3.8; p.setY(i, (road ? -.09 : 0) + (h3(x, 1, z, 9) - .5) * .012); }
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    paint(ng, (C) => { const road = C.z > 1.02 && C.z < 3.78; if (Math.abs(C.z - 1.0) < .25 || Math.abs(C.z - 3.8) < .25) return '#c7b99d'; const k = Math.floor(h3(Math.round(C.x * (road ? 3 : 1.4)), 0, Math.round(C.z * (road ? 3 : 1.4)), 4) * 4); return road ? ROAD[k % 3] : PAVE[k]; }, .04, 12);
    const ground = mesh(ng); ground.castShadow = false; G.add(ground);
    const curb = M(fbox(S, .1, .14, '#d6c9b0', { seg: [20, 1, 1], seed: 5 }), 0, -.04, 1.0); G.add(curb);
    const curb2 = M(fbox(S, .1, .14, '#d6c9b0', { seg: [20, 1, 1], seed: 6 }), 0, -.04, 3.8); G.add(curb2);
  }
  // back row (behind the action), front faces at z = -2.4
  const back = [
    { x: -6.4, w: 2.6, wall: '#e6cfa8', accent: PAL.olive, name: 'SARTORIA', seed: 11, goods: jacketIn, floors: 3 },
    { x: -3.7, w: 2.8, wall: '#efe3cc', accent: PAL.terracotta, name: 'MODA', seed: 21, goods: shirtsIn, floors: 2 },
    { x: -0.85, w: 2.9, wall: '#dcdfd6', accent: '#E0A21F', name: 'SCARPE', seed: 31, goods: shoesIn, floors: 3 },
    { x: 2.1, w: 3.0, wall: '#efd6c4', accent: '#7b5bbf', name: 'CAPPELLI', seed: 41, goods: hatsIn, floors: 2 },
    { x: 5.15, w: 3.1, wall: '#ebe2d1', accent: '#d9566a', name: 'OCCHIALI', seed: 51, goods: glassesIn, floors: 3 },
    { x: 8.2, w: 3.0, wall: '#cdd8d8', accent: PAL.blue, name: 'BOUTIQUE', seed: 61, goods: jacketIn, floors: 2 },
  ];
  back.forEach(b => { const s = shop(b); s.position.set(b.x, 0, -2.4); G.add(s); });
  // front row (reverse shots), facing -z
  const front = [
    { x: -5.5, w: 3.0, wall: '#d9a27a', accent: PAL.blue, name: 'GIACCHE', seed: 71, goods: jacketIn, floors: 3 },
    { x: -2.4, w: 3.1, wall: '#efe3cc', accent: PAL.olive, name: 'BAR', seed: 81, goods: null, floors: 2 },
    { x: 0.8, w: 3.2, wall: '#e8c896', accent: PAL.terracotta, name: 'MODA ITALIANA', seed: 91, goods: shirtsIn, floors: 3 },
    { x: 4.1, w: 3.2, wall: '#dcdfd6', accent: '#7b5bbf', name: 'ACCESSORI', seed: 101, goods: hatsIn, floors: 2 },
    { x: 7.4, w: 3.2, wall: '#efd6c4', accent: '#E0A21F', name: 'SCARPE', seed: 111, goods: shoesIn, floors: 3 },
  ];
  front.forEach(b => { const s = shop(b); s.position.set(b.x, 0, 5.2); s.rotation.y = Math.PI; G.add(s); });
  // street furniture
  [[-6.6, .75], [7.4, .75]].forEach(([x, z], i) => { const l = lamp(200 + i); l.position.set(x, 0, z); G.add(l); });
  [[-2.25, 4.25], [2.45, 4.25]].forEach(([x, z], i) => { const l = lamp(210 + i); l.position.set(x, 0, z); G.add(l); });
  G.add(planter(220, -5.4, -1.85)); G.add(planter(222, 7.0, -1.85)); G.add(planter(224, -0.35, 4.6)); G.add(planter(226, 5.8, 4.6));

  // —— stations ——
  const R = rack(300); R.position.set(-3.9, 0, -1.5); G.add(R);
  const ST = { shoes: [-1.5, -1.55], hats: [-0.45, -1.55], mirror: [0.35, -1.45], glasses: [1.55, -1.55] };
  const T = shoeTable(320); T.position.set(ST.shoes[0], 0, ST.shoes[1]); G.add(T);
  const HS = hatStand(340); HS.position.set(ST.hats[0], 0, ST.hats[1]); G.add(HS);
  const GT = glassesTower(360); GT.position.set(ST.glasses[0], 0, ST.glasses[1]); G.add(GT);
  // the standing mirror, angled to the sidewalk; a real planar reflection (Reflector), switched on only when seen
  const mirror = new THREE.Group(); mirror.position.set(ST.mirror[0], 0, ST.mirror[1]); mirror.rotation.y = 12 * DEG; G.add(mirror);
  const MW = .62, MH = 1.55;
  mirror.add(M(fbox(MW + .12, MH + .12, .06, '#C9A24E', { seg: [1, 1, 1], seed: 380 }), 0, .2 + MH / 2, -.03));
  for (const sx of [-1, 1]) { const leg = M(tube({ rings: [{ y: 0, rx: .025, rz: .025 }, { y: .5, rx: .02, rz: .02 }], seg: 4, color: '#C9A24E', seed: 381 }), sx * MW * .4, 0, -.12); leg.rotation.x = -14 * DEG; mirror.add(leg); }
  const refl = new Reflector(new THREE.PlaneGeometry(MW, MH), { textureWidth: 512, textureHeight: 1280, color: '#d9dde0', clipBias: .003 });
  refl.position.set(0, .2 + MH / 2, .005); mirror.add(refl);
  // static glass behind the reflector: what the mirror shows when the (costly) live reflection is switched off
  const glassBack = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshStandardMaterial({ color: '#c9d6dc', roughness: .15, metalness: .6, emissive: '#7d8f99', emissiveIntensity: .25 }));
  glassBack.position.set(0, .2 + MH / 2, .001); mirror.add(glassBack);

  // hero items (moved by the carry system; positions here are their rest poses)
  const heroes = {
    maglietta: tshirt(WORD_COL.maglietta, 400),
    pantaloni: trousers(WORD_COL.pantaloni, 410),
    scarpe: sneakers(WORD_COL.scarpe, 420),
    cappello: hat(WORD_COL.cappello, 430),
  };
  for (const k in heroes) G.add(heroes[k]);
  const Mx = (p, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry * DEG), new THREE.Vector3(1, 1, 1));
  const slot = (k) => { const a = k * Math.PI / 2 + .4; return Mx([ST.glasses[0] + Math.sin(a) * .14, 1.0, ST.glasses[1] + Math.cos(a) * .14], a / DEG); };
  // rest poses: hanger items by the top of the hook (on the rail, y = 1.32 + .065), shoes on the table, the hat on the pole
  const rest = {
    maglietta: Mx([-4.42, 1.385, -1.5], -6), pantaloni: Mx([-3.5, 1.385, -1.5], 6),
    scarpe: Mx([ST.shoes[0], .77, ST.shoes[1] + .03]), cappello: Mx([ST.hats[0], 1.345, ST.hats[1]], 20),
    glassesA: slot(1), glassesB: slot(3),   // the cat takes the right-hand slot, the mouse the left-hand one
  };
  const mirrorN = new THREE.Vector3(Math.sin(12 * DEG), 0, Math.cos(12 * DEG));
  scene.fog = new THREE.Fog('#efe2c9', 26, 90);
  G.traverse(o => { if (o.isMesh && o !== refl) { o.receiveShadow = true; } });
  return {
    group: G, mirror, refl, mirrorN, heroes, rest, ST,
    anchors: { rack: new THREE.Vector3(-3.9, 1.2, -1.5), shoes: new THREE.Vector3(ST.shoes[0], .85, ST.shoes[1]), hats: new THREE.Vector3(ST.hats[0], 1.4, ST.hats[1]), mirror: new THREE.Vector3(ST.mirror[0], 1.2, ST.mirror[1]), glasses: new THREE.Vector3(ST.glasses[0], 1.0, ST.glasses[1]) },
    update(t) {},
  };
}
