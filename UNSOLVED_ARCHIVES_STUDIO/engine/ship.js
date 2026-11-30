// ship.js — a brigantine with the proportions recorded for the Mary Celeste after her 1872 refit (dimensions in
// SHIP_DIM, sources in research/). Everything is real geometry in metres, ship frame: x forward (bow +), y up
// (still waterline y = 0), z to port. Separate parts: hull (closed thick shell), deck (with open hatches), bulwark rail,
// cabin trunk, forward house, hatch coamings, masts, yards, bowsprit, gaff/boom, sails (cloth, wind-driven in the
// shader), standing rigging, wheel, binnacle, two pumps (one dismantled), windlass, boat chocks, hold barrels
// (instanced, placed only where they fit), water in the hold (closed body) and the ship's boat (separate, see makeBoat).
import * as THREE from 'three';
import { loftRings, orientConsistently, signedVolume } from './loft.js';
import { mat, PAL } from './palette.js';

export const SHIP_DIM = { L: 31.4, B: 7.8, draft: 3.2, deck: 1.5, bulwark: .95, shell: .16 };   // replaced by the register's values
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function hullForm(D = SHIP_DIM) {
  const hL = D.L / 2;
  const xn = x => x / hL;
  const deckY = x => D.deck + .5 * Math.max(0, xn(x)) ** 2 + .32 * Math.max(0, -xn(x)) ** 2;          // sheer
  const keelY = x => { const u = xn(x); return -D.draft + (u > .72 ? 2.6 * ((u - .72) / .28) ** 2 : 0) + (u < -.9 ? .35 * ((-u - .9) / .1) : 0); };
  const fx = (x, t) => { const u = xn(x);
    const bow = u > .1 ? Math.max(0, 1 - ((u - .1) / .9) ** 2.1) ** (.62 - .25 * t) : 1;
    const stern = u < -.3 ? Math.max(.56 * t ** .7, 1 - ((-u - .3) / .7) ** 2.6) : 1;            // transom keeps ~56 % at deck
    return Math.min(bow, stern); };
  const halfB = (x, y) => { const ky = keelY(x), ty = deckY(x) + D.bulwark, t = Math.min(1, Math.max(0, (y - ky) / (ty - ky)));
    const e = .3 + .7 * Math.abs(xn(x)) ** 3; return Math.max(.08, D.B / 2 * fx(x, t) * Math.min(1, t ** e * 1.04 - .04 * t * t)); };
  return { D, hL, deckY, keelY, halfB, topY: x => deckY(x) + D.bulwark };
}

// —— thick hull shell: per station, outer surface port-top → keel → starboard-top, then inner surface back ——
function hullShell(F, S = 64, K = 16) {
  const { D, hL } = F, rings = [];
  for (let s = 0; s <= S; s++) { const x = -hL + (s / S) * D.L * .999, ky = F.keelY(x), ty = F.topY(x), pts = [];
    const side = (sign, inner) => { const arr = []; for (let k = 0; k <= K; k++) { const t = 1 - k / K, y = ky + (ty - ky) * t, hb = F.halfB(x, y);
      const w = inner ? (hb - D.shell > .03 ? hb - D.shell : hb * .5) : hb, yy = inner && k === K ? ky + D.shell * .9 : y; arr.push([sign * w, yy]); } return arr; };
    const op = side(1, false), os = side(-1, false).reverse(), is = side(-1, true), ip = side(1, true).reverse();
    pts.push(...op, ...os.slice(1), ...is, ...ip.slice(0, -0));
    rings.push({ x, pts }); }
  const n = rings[0].pts.length; for (const r of rings) if (r.pts.length !== n) throw new Error('ring size');
  return loftRings(rings);
}
// —— water inside the hold up to level yw (a closed body bounded by the inner hull) ——
export function holdWaterGeometry(F, yw, x0, x1, S = 40, K = 10) {
  const rings = [];
  for (let s = 0; s <= S; s++) { const x = x0 + (x1 - x0) * s / S, ky = F.keelY(x) + F.D.shell, pts = [];
    for (let k = 0; k <= K; k++) { const y = yw - (yw - ky) * k / K; pts.push([Math.max(.02, F.halfB(x, y) - F.D.shell - .01), y]); }
    for (let k = K; k >= 0; k--) { const y = yw - (yw - ky) * k / K; pts.push([-Math.max(.02, F.halfB(x, y) - F.D.shell - .01), y]); }
    rings.push({ x, pts }); }
  return loftRings(rings);
}
// —— geometric section caps (exact, no stencil): the hull shell and the hold water cut by the plane z = c (ship frame).
// For each station x: the shell occupies y from the lowest point where the OUTER half-breadth reaches c up to the lowest
// point where the INNER (water) half-breadth reaches c; the water occupies from there up to the water level.
export function sectionCaps(F, c, waterLevel, x0w, x1w, S = 160, hatches = []) {
  const { D, hL } = F, inner = (x, y) => { const hb = F.halfB(x, y); return hb - D.shell > .03 ? hb - D.shell : hb * .5; }, wet = (x, y) => Math.max(.02, F.halfB(x, y) - D.shell - .01);
  const lowest = (x, f, lo, hi) => { if (f(x, hi) < c) return null; if (f(x, lo) >= c) return lo; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (f(x, m) >= c) hi = m; else lo = m; } return hi; };
  const hull = [], water = [], deck = [], deckIn = x => F.halfB(x, F.deckY(x)) - D.shell, inHatch = x => hatches.some(h => x > h.x0 && x < h.x1 && Math.abs(c) < h.w / 2);
  for (let i = 0; i <= S; i++) { const x = -hL + (D.L * .999) * i / S, ky = F.keelY(x), ty = F.topY(x), yo = lowest(x, F.halfB, ky, ty);
    deck.push(x > -hL + .05 && x < hL - .05 && deckIn(x) > Math.abs(c) && !inHatch(x) ? [x, F.deckY(x) - .14, F.deckY(x)] : null);   // the deck slab (0.14 m), open over the hatches
    if (yo === null) { hull.push(null); water.push(null); continue; }
    const yw = lowest(x, wet, ky + D.shell, ty), yi = yw === null ? ty : yw; hull.push([x, yo, Math.max(yo, Math.min(yi, ty))]);
    water.push(yw !== null && x >= x0w && x <= x1w && waterLevel !== null && yw < waterLevel ? [x, yw, waterLevel] : null); }
  const strip = rows => { const pos = [], idx = []; let n = 0;
    for (let i = 0; i < rows.length - 1; i++) { const a = rows[i], b = rows[i + 1]; if (!a || !b || (a[2] - a[1] < 1e-4 && b[2] - b[1] < 1e-4)) continue;
      pos.push(a[0], a[1], c, b[0], b[1], c, b[0], b[2], c, a[0], a[2], c); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  return { hull: strip(hull), water: strip(water), deck: strip(deck) };
}
// —— deck slab with hatch openings, following the sheer ——
function deckSlab(F, hatches) {
  const { D, hL } = F, sh = new THREE.Shape(), N = 60, inner = x => F.halfB(x, F.deckY(x)) - D.shell;
  for (let i = 0; i <= N; i++) { const x = -hL + .05 + (D.L - .1) * i / N; i ? sh.lineTo(x, inner(x)) : sh.moveTo(x, inner(x)); }
  for (let i = N; i >= 0; i--) { const x = -hL + .05 + (D.L - .1) * i / N; sh.lineTo(x, -inner(x)); }
  for (const h of hatches) { const p = new THREE.Path(); p.moveTo(h.x0, -h.w / 2); p.lineTo(h.x0, h.w / 2); p.lineTo(h.x1, h.w / 2); p.lineTo(h.x1, -h.w / 2); p.lineTo(h.x0, -h.w / 2); sh.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: false, curveSegments: 4 }); g.rotateX(-Math.PI / 2);   // shape y → −z… fix sign below
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) + F.deckY(x) - .14); p.setZ(i, -p.getZ(i)); }
  orientConsistently(g); if (signedVolume(g) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }   // mirrored z → one consistent, outward winding
  g.computeVertexNormals(); return g;
}
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (r0, r1, h, m, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, seg), m);
function rope(a, b, r, m, sag = 0) {   // a thin line between two attachment points (optional catenary sag)
  const mid = a.clone().add(b).multiplyScalar(.5); mid.y -= sag;
  const c = sag ? new THREE.QuadraticBezierCurve3(a, mid, b) : new THREE.LineCurve3(a, b);
  return new THREE.Mesh(new THREE.TubeGeometry(c, sag ? 8 : 1, r, 5), m);
}

// —— sails: cloth grids billowed on the CPU every frame (belly ∝ wind, gusts, flutter at the leech), normals recomputed
// so the light shows the curve. Edges stay on their spars (displacement is zero on the bolt ropes).
function sailMesh(c, belly, dir, m, nu = 14, nv = 12) {
  const pos = [], idx = [], base = [], uv = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv;
    const top = c[0].clone().lerp(c[1], u), bot = c[3].clone().lerp(c[2], u), p = top.lerp(bot, v); pos.push(p.x, p.y, p.z); base.push(p.x, p.y, p.z); uv.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c2 = a + nu + 1, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.sail = { base, uv, belly, dir: dir.clone() }; return mesh;
}
export function updateSails(sails, t, wind = 1) {
  for (const s of sails) { const { base, uv, belly, dir } = s.userData.sail, p = s.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = uv[i * 2], v = uv[i * 2 + 1], b = Math.sin(Math.PI * u) * Math.pow(Math.sin(Math.PI * Math.min(1, v * .92 + .04)), .8);
      const fl = .05 * Math.sin(t * 7.3 + v * 9 + u * 2) * Math.max(0, (u - .75) / .25) + .025 * Math.sin(t * 2.1 + u * 4), dr = s.userData.sail.droop || 0, k = belly * wind * (1 - .75 * dr) * (b * (1 + .07 * Math.sin(t * 1.3)) + fl * b * (1 + 4 * dr));
      p.setXYZ(i, base[i * 3] + dir.x * k, base[i * 3 + 1] + dir.y * k - dr * 1.6 * v * v * Math.sin(Math.PI * u) - dr * .25 * Math.sin(t * 1.7 + u * 3) * v, base[i * 3 + 2] + dir.z * k); }
    p.needsUpdate = true; s.geometry.computeVertexNormals(); }
}

export function buildShip({ dims = SHIP_DIM, barrels = 1701, waterLevel = null, pumpDismantled = true, boatAboard = false } = {}) {
  const F = hullForm(dims), D = F.D, root = new THREE.Group(), P = { F, shells: [] };
  const M = { hull: mat('hull'), band: mat('hullBand'), bottom: mat('bottom'), deck: mat('deck'), deckD: mat('deckD'), mast: mat('mast'), spar: mat('spar'), rope: mat('rope', { roughness: 1 }),
    iron: mat('iron', { metalness: .3, roughness: .55 }), brass: mat('brass', { metalness: .5, roughness: .4 }), barrel: mat('barrel'), hoop: mat('barrelHoop'), sail: mat('sail', { side: THREE.DoubleSide, roughness: .95 }), white: mat('offwhite'), water: mat('water', { roughness: .55 }) };
  P.M = M;
  // hull: dark topsides, antifouling below the waterline (vertex colours), one pale sheer band
  const hg = hullShell(F); { const p = hg.attributes.position, col = []; const cH = new THREE.Color(PAL.hull), cB = new THREE.Color(PAL.bottom), cW = new THREE.Color(PAL.hullBand);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i), top = F.topY(x); const c = y < .05 ? cB : (y > top - .32 && y < top - .18 ? cW : cH); col.push(c.r, c.g, c.b); }
    hg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  const hull = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 })); root.add(hull); P.hull = hull; P.shells.push([hull, PAL.hull]);
  // hatches (main hatch amidships between the masts, fore hatch, lazarette aft by the cabin) and the deck
  const hatches = [{ id: 'main', x0: 1.2, x1: 4.2, w: 2.6 }, { id: 'fore', x0: 9.6, x1: 10.9, w: 1.3 }, { id: 'lazarette', x0: -13.4, x1: -12.5, w: 1.0 }];
  P.hatches = hatches; const deck = new THREE.Mesh(deckSlab(F, hatches), M.deck); root.add(deck); P.deck = deck; P.shells.push([deck, PAL.deckD]);
  for (const h of hatches) { const cw = .14, ch = .38, y = F.deckY((h.x0 + h.x1) / 2) + ch / 2 - .02, g = new THREE.Group(); root.add(g);
    for (const [w, d, x, z] of [[h.x1 - h.x0 + cw * 2, cw, (h.x0 + h.x1) / 2, h.w / 2 + cw / 2], [h.x1 - h.x0 + cw * 2, cw, (h.x0 + h.x1) / 2, -h.w / 2 - cw / 2], [cw, h.w, h.x0 - cw / 2, 0], [cw, h.w, h.x1 + cw / 2, 0]]) { const b = box(w, ch, d, M.deckD); b.position.set(x, y, z); g.add(b); } }
  // rail cap on the bulwark
  { const pts = []; for (let i = 0; i <= 50; i++) { const x = -F.hL + .1 + (D.L - .2) * i / 50; pts.push(V3(x, F.topY(x) + .04, F.halfB(x, F.topY(x)) - D.shell / 2)); }
    for (const s of [1, -1]) { const c = new THREE.CatmullRomCurve3(pts.map(p => V3(p.x, p.y, s * p.z))); root.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, .1, 6), M.spar)); } }
  // cabin trunk aft (raised after the 1872 refit), forward house (galley / crew), skylight, companion
  const cab = box(6.2, 1.25, 4.4, M.white); cab.position.set(-9.0, F.deckY(-9) + .6, 0); root.add(cab); P.cabin = cab;
  const cabRoof = box(6.5, .1, 4.7, M.deckD); cabRoof.position.set(-9.0, F.deckY(-9) + 1.27, 0); root.add(cabRoof);
  const sky = box(1.4, .45, 1.0, M.spar); sky.position.set(-8.4, F.deckY(-9) + 1.5, 0); root.add(sky);
  const comp = box(.9, .9, 1.0, M.white); comp.position.set(-11.9, F.deckY(-11.9) + .45, 1.3); root.add(comp);
  const fh = box(3.0, 1.9, 3.2, M.white); fh.position.set(7.3, F.deckY(7.3) + .95, 0); root.add(fh); P.house = fh;
  const fhr = box(3.3, .1, 3.5, M.deckD); fhr.position.set(7.3, F.deckY(7.3) + 1.95, 0); root.add(fhr);
  // steering: wheel + box aft, binnacle
  const wheel = new THREE.Group(); wheel.position.set(-14.0, F.deckY(-14) + 1.05, 0); root.add(wheel);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.55, .045, 6, 20), M.spar); rim.rotation.y = Math.PI / 2; wheel.add(rim);
  for (let i = 0; i < 8; i++) { const sp = cyl(.03, .03, 1.45, M.spar, 5); sp.rotation.x = i * Math.PI / 8; wheel.add(sp); }
  const wb = box(.5, 1.0, .5, M.spar); wb.position.set(-14.35, F.deckY(-14) + .5, 0); root.add(wb); P.wheel = wheel;
  const bin = cyl(.18, .14, .9, M.spar, 8); bin.position.set(-13.2, F.deckY(-13.2) + .45, 0); root.add(bin); P.binnacle = bin;
  // pumps abaft the mainmast (two), one with its gear dismantled and laid on deck; windlass forward
  P.pumps = [];
  for (const s of [1, -1]) { const g = new THREE.Group(), x = -3.6; g.position.set(x, F.deckY(x), s * .9); root.add(g);
    const tube = cyl(.13, .13, 1.0, M.iron, 10); tube.position.y = .5; g.add(tube); const below = cyl(.11, .11, F.deckY(x) - F.keelY(x) - .35, M.iron, 8); below.position.y = -(F.deckY(x) - F.keelY(x) - .35) / 2; g.add(below);
    const brake = cyl(.03, .03, 1.6, M.iron, 6); brake.rotation.x = Math.PI / 2; brake.position.y = 1.05; g.add(brake);
    P.pumps.push({ g, tube, below, brake, side: s }); }
  if (pumpDismantled) { const p = P.pumps[0]; p.brake.visible = false; const lie = cyl(.03, .03, 1.6, M.iron, 6); lie.rotation.z = Math.PI / 2; lie.position.set(-4.4, F.deckY(-4.4) + .05, 1.6); root.add(lie);
    const rod = cyl(.025, .025, 1.3, M.iron, 6); rod.rotation.z = Math.PI / 2 - .1; rod.position.set(-4.2, F.deckY(-4.2) + .04, 1.95); root.add(rod); P.pumpParts = [lie, rod]; }
  const wl = cyl(.3, .3, 2.6, M.spar, 10); wl.rotation.x = Math.PI / 2; wl.position.set(13.0, F.deckY(13) + .5, 0); root.add(wl);
  // boat chocks over the main hatch (the boat itself is separate: missing when found)
  P.chocks = []; for (const x of [1.5, 3.9]) { const c = box(.25, .3, 2.2, M.spar); c.position.set(x, F.deckY(x) + .55, 0); root.add(c); P.chocks.push(c); }
  // masts (fore: square rig; main: fore-and-aft), yards, bowsprit, boom and gaff
  const dy = x => F.deckY(x);
  const mastDef = { fore: { x: 8.6, h: [14.5, 8.5, 6.5], r: .24 }, main: { x: -2.6, h: [15.5, 9.0], r: .25 } }; P.masts = {};
  for (const [k, m] of Object.entries(mastDef)) { let y = dy(m.x), r = m.r; const g = new THREE.Group(); root.add(g); P.masts[k] = { g, top: [] };
    m.h.forEach((h, i) => { const c = cyl(r, r * .78, h, M.mast, 10); c.position.set(m.x, y + h / 2, 0); g.add(c); const top = box(.9 - i * .25, .12, 1.4 - i * .4, M.spar); top.position.set(m.x, y + h - .4, 0); g.add(top);
      P.masts[k].top.push(V3(m.x, y + h - .5, 0)); y += h - 1.2; r *= .72; });
    P.masts[k].head = V3(m.x, y + 1.0, 0); }
  // fore yards: course, lower & upper topsail, topgallant, royal (height above deck, length)
  const fx = mastDef.fore.x, fy0 = dy(fx), yards = [[11.6, 15.0], [15.6, 13.4], [18.6, 11.6], [22.6, 9.0], [25.6, 6.8]]; P.yards = [];
  for (const [h, l] of yards) { const y = cyl(.12, .08, l, M.spar, 8); y.rotation.x = Math.PI / 2; y.position.set(fx + .35, fy0 + h, 0); root.add(y); P.yards.push({ mesh: y, h: fy0 + h, l }); }
  const bsp = cyl(.22, .12, 12.5, M.spar, 8); const bowX = F.hL, bowY = dy(F.hL) + .5; bsp.rotation.z = -Math.PI / 2 + .2; bsp.position.set(bowX + 5.4, bowY + 1.25, 0); root.add(bsp);
  const bspTip = V3(bowX + 11.4, bowY + 2.5, 0); P.bowspritTip = bspTip;
  const mx = mastDef.main.x, my = dy(mx), boom = cyl(.13, .1, 11.5, M.spar, 8); boom.rotation.z = Math.PI / 2 - .04; boom.position.set(mx - 5.6, my + 2.4, 0); root.add(boom);
  const gaff = cyl(.12, .09, 8.2, M.spar, 8); const gA = V3(mx - .2, my + 13.6, 0), gB = V3(mx - 7.6, my + 16.8, 0); gaff.position.copy(gA.clone().add(gB).multiplyScalar(.5)); gaff.quaternion.setFromUnitVectors(V3(0, 1, 0), gB.clone().sub(gA).normalize()); root.add(gaff);
  // sails — square sails hang forward of the foremast and belly forward (+x); the gaff sail bellies to lee (+z)
  P.sails = [];
  const sq = (yt, lt, yb, lb, belly, name) => { const xx = fx + .45, c = [V3(xx, yt, lt / 2 - .2), V3(xx, yt, -lt / 2 + .2), V3(xx + .1, yb, -lb / 2 + .3), V3(xx + .1, yb, lb / 2 - .3)]; const s = sailMesh(c, belly, V3(1, 0, 0), M.sail); s.name = name; root.add(s); P.sails.push(s); };
  sq(fy0 + 11.5, 15.0, fy0 + 3.6, 15.6, 1.1, 'foresail'); sq(fy0 + 15.5, 13.4, fy0 + 11.8, 14.6, .8, 'lowerTopsail'); sq(fy0 + 18.5, 11.6, fy0 + 15.8, 13.0, .7, 'upperTopsail'); sq(fy0 + 22.5, 9.0, fy0 + 18.8, 11.2, .55, 'topgallant'); sq(fy0 + 25.5, 6.8, fy0 + 22.8, 8.6, .4, 'royal');
  { const c = [V3(mx - .4, my + 13.5, 0), gB.clone().add(V3(.2, -.2, 0)), V3(mx - 11.0, my + 2.6, 0), V3(mx - .4, my + 2.6, 0)]; const s = sailMesh(c, .9, V3(0, 0, 1), M.sail, 14, 14); s.name = 'mainsail'; root.add(s); P.sails.push(s); }
  { const head = P.masts.fore.top[0].clone().add(V3(.4, 0, 0)), foot1 = V3(bowX + 1.5, bowY + .4, 0), tip = bspTip.clone(); const s = sailMesh([head, head.clone().add(V3(.01, 0, 0)), tip, foot1], .6, V3(0, 0, 1), M.sail, 10, 12); s.name = 'foreTopmastStaysail'; root.add(s); P.sails.push(s); }
  { const head = P.masts.fore.top[1].clone().add(V3(.3, 0, 0)), tip = bspTip.clone(); const s = sailMesh([head, head.clone().add(V3(.01, 0, 0)), tip, V3(bowX + 6, bowY + 1.5, 0)], .5, V3(0, 0, 1), M.sail, 10, 12); s.name = 'jib'; root.add(s); P.sails.push(s); }
  { const head = P.masts.main.top[0].clone().add(V3(.4, 0, 0)), foot = V3(fx - .6, fy0 + 2.4, 0); const s = sailMesh([head, head.clone().add(V3(.01, 0, 0)), foot, V3(mx + 1.0, my + 2.6, 0)], .45, V3(0, 0, 1), M.sail, 10, 10); s.name = 'mainStaysail'; root.add(s); P.sails.push(s); }
  // furled sails: canvas rolled on the yards / boom (shown when a sail is not set)
  P.furls = {}; const furl = (name, a, b, r) => { const f = rope(a, b, r, M.sail); f.visible = false; root.add(f); P.furls[name] = f; };
  [['foresail', 0], ['lowerTopsail', 1], ['upperTopsail', 2], ['topgallant', 3], ['royal', 4]].forEach(([n, i]) => { const y = P.yards[i]; furl(n, V3(fx + .35, y.h + .12, y.l / 2 - .6), V3(fx + .35, y.h + .12, -y.l / 2 + .6), .11); });
  furl('mainsail', V3(mx - .6, my + 2.62, 0), V3(mx - 10.6, my + 2.2, 0), .15);
  // standing rigging: shrouds from the channels to the lower mast tops, stays, bowsprit stays
  const rg = new THREE.Group(); root.add(rg); P.rigging = rg;
  for (const [k, m] of Object.entries(mastDef)) { const top = P.masts[k].top[0];
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const x = m.x - .4 - i * .7; const a = V3(x, F.topY(x) - .3, s * (F.halfB(x, F.topY(x)) + .12)); rg.add(rope(a, top.clone().add(V3(0, 0, s * .45)), .028, M.rope)); }
    const t2 = P.masts[k].top[1]; for (const s of [1, -1]) rg.add(rope(top.clone().add(V3(-.2, .2, s * .6)), t2.clone().add(V3(0, 0, s * .2)), .02, M.rope)); }
  rg.add(rope(P.masts.fore.top[0], V3(bowX + .3, bowY, 0), .035, M.rope)); rg.add(rope(P.masts.fore.top[1], bspTip.clone().add(V3(-4, -1.1, 0)), .025, M.rope));
  rg.add(rope(P.masts.fore.head, bspTip, .022, M.rope)); rg.add(rope(P.masts.main.top[0], V3(fx + .2, fy0 + 1.0, 0), .03, M.rope)); rg.add(rope(P.masts.main.top[1], P.masts.fore.top[1], .022, M.rope));
  rg.add(rope(bspTip, V3(bowX - .2, -.2, 0), .03, M.rope, .3));
  // hold: barrels on their sides in tiers, placed only where the inner hull leaves room; water body if asked
  const hold = new THREE.Group(); root.add(hold); P.hold = hold;
  const bR = .29, bLn = .86, prof = []; for (let i = 0; i <= 10; i++) { const v = i / 10; prof.push(new THREE.Vector2(bR * (.86 + .14 * Math.sin(Math.PI * v)), (v - .5) * bLn)); }
  const bg = new THREE.LatheGeometry(prof, 14); bg.rotateZ(Math.PI / 2);   // axis along x (fore-and-aft)
  const slots = []; let tier = 0; for (let y = F.keelY(0) + D.shell + bR + .12; y < D.deck - .5; y += 2 * bR * 1.01 * .866, tier++) for (let x = -11.8; x <= 11.2; x += bLn + .04) for (let z = -3.5 + (tier % 2) * bR * 1.02; z <= 3.5; z += 2 * bR * 1.02) {   // casks stowed 'bilge and cantline': each tier nests between the casks below
    const room = Math.min(F.halfB(x - bLn / 2, y - bR), F.halfB(x + bLn / 2, y - bR), F.halfB(x, y + bR)) - D.shell - .06;
    if (Math.abs(z) + bR <= room && y - bR > F.keelY(x) + D.shell + .08 && !(x > -4.0 && x < -3.2 && Math.abs(Math.abs(z) - .9) < .45)) slots.push([x, y, z]); }   // keep the pump wells clear
  slots.sort((a, b) => a[1] - b[1] || Math.abs(a[2]) - Math.abs(b[2]));
  const nB = Math.min(barrels, slots.length), bm = new THREE.InstancedMesh(bg, M.barrel, nB), mm = new THREE.Matrix4();
  for (let i = 0; i < nB; i++) { mm.makeTranslation(...slots[i]); bm.setMatrixAt(i, mm); } hold.add(bm); P.barrels = { mesh: bm, count: nB, slots: slots.length, R: bR, len: bLn, pos: slots.slice(0, nB) };
  if (waterLevel !== null) { const w = new THREE.Mesh(holdWaterGeometry(F, waterLevel, -F.hL + .6, F.hL - 2.4), M.water); root.add(w); P.water = w; P.waterSpec = { level: waterLevel, x0: -F.hL + .6, x1: F.hL - 2.4 }; }
  if (boatAboard) { const b = makeBoat(); b.position.set(2.7, F.deckY(2.7) + .75, 0); root.add(b); P.boat = b; }
  return { root, P, F, M };
}
// sail plans: 'full' (under way) or 'found' — the state the Dei Gratia's men described on 4 Dec 1872 (testimony):
// jib and fore-topmast staysail set; foresail and upper fore-topsail blown away; lower fore-topsail hanging loose;
// the other sails furled.
export function setSailPlan(P, plan = 'full') {
  for (const s of P.sails) { s.visible = true; s.userData.sail.droop = 0; if (P.furls[s.name]) P.furls[s.name].visible = false; }
  if (plan !== 'found') return;
  for (const s of P.sails) { const n = s.name;
    if (n === 'foresail' || n === 'upperTopsail') s.visible = false;                       // blown away
    else if (n === 'lowerTopsail') s.userData.sail.droop = 1;                              // hanging loose
    else if (n === 'jib' || n === 'foreTopmastStaysail') {}                                // set
    else { s.visible = false; if (P.furls[n]) P.furls[n].visible = true; } }               // furled
}

// the ship's boat (a yawl, ~4.6 m): closed lofted shell with thwarts
export function makeBoat({ L = 4.6, B = 1.55, D = .62 } = {}) {
  const rings = [], S = 24, K = 8;
  for (let s = 0; s <= S; s++) { const u = s / S * 2 - 1, x = u * L / 2, w = B / 2 * Math.max(.05, 1 - Math.abs(u) ** 2.2) ** .7, ky = -D + .18 * u * u, ty = .12 * u * u, pts = [];
    for (let k = 0; k <= K; k++) { const t = 1 - k / K, y = ky + (ty - ky) * t; pts.push([w * Math.max(.06, t ** .45), y]); }
    for (let k = K; k >= 0; k--) { const t = 1 - k / K, y = ky + (ty - ky) * t; pts.push([-w * Math.max(.06, t ** .45), y]); }
    for (let k = 0; k <= K; k++) { const t = k / K, y = ky + .06 + (ty - ky - .06) * t; pts.push([-Math.max(.02, w * Math.max(.06, t ** .45) - .06), y]); }
    for (let k = K; k >= 0; k--) { const t = k / K, y = ky + .06 + (ty - ky - .06) * t; pts.push([Math.max(.02, w * Math.max(.06, t ** .45) - .06), y]); }
    rings.push({ x, pts }); }
  const g = new THREE.Group(), hull = new THREE.Mesh(loftRings(rings), mat('#4b4f52')); g.add(hull);
  for (const x of [-.9, 0, .9]) { const t = box(.18, .05, B * .82 * (1 - (x / 2.3) ** 2), mat('spar')); t.position.set(x, -.2, 0); g.add(t); }
  return g;
}
