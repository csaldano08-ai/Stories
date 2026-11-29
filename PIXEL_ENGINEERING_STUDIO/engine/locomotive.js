// locomotive.js — an ORIGINAL 2-8-0 steam locomotive inspired by FS Gruppo 740 (research/ENGINEERING_SOURCES.md).
// Every component is a separate mesh; shells are CLOSED solids with wall thickness (so sections get real caps);
// interior parts exist all the time. Axes: x forward, y up, z left; origin = main (3rd coupled) axle at rail level.
// update(θ) drives the WHOLE mechanism from the single wheel angle θ via kinematics.js (constant link lengths).
import * as THREE from 'three';
import { toon, PAL, glow } from './materials.js';
import { pin, crosshead, walschaerts } from './kinematics.js';

export const DIM = {                         // metres (VERIFIED / ESTIMATED in research/ENGINEERING_SOURCES.md)
  R: .685, pitch: 1.567, coupled: [3.134, 1.567, 0, -1.567], leadX: 4.95, leadR: .43, gauge: 1.435,
  rc: .35, L: 2.6, yc: .80, pistonRod: 1.95, bore: .54, stroke: .70, cylX: 4.6, cylZ: 1.06, rodZ: 1.0, cplZ: .9, wheelZ: .74,
  boilerY: 2.62, boilerR: .82, barrel: [-.4, 4.4], fireBox: [-3.05, -.4], smokebox: [4.4, 5.55], chimneyX: 5.0, domeX: 1.5, waterY: 3.08,
  cab: [-4.75, -3.05], tender: [-11.0, -5.1],
};
export const GEAR = { axle: [0, DIM.R], rc: DIM.rc, L: DIM.L, yc: DIM.yc, pistonRod: DIM.pistonRod, re: .16, eAng: Math.PI / 2, Le: 1.32, link: [1.25, 1.55], rt: .45, die: .26,
  Lr: 2.5, valveY: DIM.yc + .62, aUp: .26, aDn: .86, Lu: .9, lug: [.18, -.32], cutoff: .65 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// closed shell with wall thickness: lathe of a closed rectangle profile, axis along x
function shell(r0, r1, x0, x1, seg = 40, mat) { const p = [[r0, x0], [r1, x0], [r1, x1], [r0, x1], [r0, x0]].map(q => new THREE.Vector2(q[0], q[1]));
  const g = new THREE.LatheGeometry(p, seg); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, mat); }
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (r, h, m, s = 16) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, s), m);
// a rod running along local +x from its pivot (for links placed between two points)
function link(len, w, h, m) { const g = new THREE.BoxGeometry(len, h, w); g.translate(len / 2, 0, 0); const o = new THREE.Mesh(g, m); o.userData.len = len; return o; }
function place2(o, a, b, z) { o.position.set(a[0], a[1], z); o.rotation.set(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); }

export function buildLocomotive() {
  const D = DIM, root = new THREE.Group(), P = {};
  const DS = { side: THREE.DoubleSide };   // shells: inner walls visible through the section
  const M = { body: toon('body', DS), bodyD: toon('bodyD', DS), band: toon('band', DS), smoke: toon('smoke', DS), frame: toon('frame'), cab: toon('cab', DS), roof: toon('roof'), buffer: toon('buffer'),
    wheel: toon('wheel'), tyre: toon('tyre'), rod: toon('rod'), xh: toon('crosshead'), piston: toon('piston'), valve: toon('valve'), gear: toon('gear'), cyl: toon('cylinder', DS),
    coal: toon('coal'), firebox: toon('firebox', DS), tube: toon('tube'), water: toon('water'), copper: toon('copper', DS), brass: toon('brass', DS), grate: toon('frame') };
  // —— frame, buffer beams, running boards ——
  for (const s of [-1, 1]) { const f = box(10.2, .55, .06, M.frame); f.position.set(1.0, 1.05, s * .56); root.add(f); }
  const bb = box(.25, .45, 2.9, M.buffer); bb.position.set(6.05, 1.05, 0); root.add(bb);
  for (const s of [-1, 1]) { const lamp = box(.16, .2, .2, glow('#ffe27a')); lamp.position.set(6.1, 1.4, s * 1.05); root.add(lamp); }
  for (const s of [-1, 1]) { const b = cyl(.17, .45, M.gear); b.rotation.z = Math.PI / 2; b.position.set(6.38, 1.05, s * .87); root.add(b); const h = cyl(.22, .06, M.tyre); h.rotation.z = Math.PI / 2; h.position.set(6.62, 1.05, s * .87); root.add(h); }
  for (const s of [-1, 1]) { const rb = box(8.9, .06, .42, M.frame); rb.position.set(1.0, 1.72, s * 1.2); root.add(rb); }
  // —— boiler barrel (closed shell), bands, smokebox, firebox outer, dome, chimney, sand dome, safety valves ——
  const B = new THREE.Group(); root.add(B); P.shells = [];
  const barrel = shell(D.boilerR - .045, D.boilerR, D.barrel[0], D.barrel[1], 48, M.body); barrel.position.y = D.boilerY; B.add(barrel); P.shells.push([barrel, PAL.body]);
  for (const x of [.6, 1.9, 3.3]) { const b = shell(D.boilerR, D.boilerR + .02, x, x + .08, 48, M.band); b.position.y = D.boilerY; B.add(b); P.shells.push([b, PAL.band]); }
  const sbox = shell(D.boilerR - .03, D.boilerR + .05, D.smokebox[0], D.smokebox[1], 48, M.smoke); sbox.position.y = D.boilerY; B.add(sbox); P.shells.push([sbox, PAL.smoke]);
  const sdoor = new THREE.Mesh(new THREE.CylinderGeometry(D.boilerR + .02, D.boilerR + .02, .08, 48), M.smoke); sdoor.rotation.z = Math.PI / 2; sdoor.position.set(D.smokebox[1] + .04, D.boilerY, 0); B.add(sdoor); P.shells.push([sdoor, PAL.smoke]);
  // smokebox door furniture: two white hand rails, a plain red plate (no number); lamps on the buffer beam
  for (const dy of [.36, -.36]) { const hr = box(.05, .05, .95, toon('rod')); hr.position.set(D.smokebox[1] + .12, D.boilerY + dy, 0); B.add(hr); }
  const plate = box(.04, .17, .38, toon('buffer')); plate.position.set(D.smokebox[1] + .1, D.boilerY + .1, 0); B.add(plate);
  const tpF = new THREE.Mesh(new THREE.CylinderGeometry(D.boilerR - .045, D.boilerR - .045, .05, 48), M.tube); tpF.rotation.z = Math.PI / 2; tpF.position.set(D.barrel[1], D.boilerY, 0); B.add(tpF); P.tubePlateF = tpF;
  // firebox: outer wrapper (closed, wall thickness) as an extruded U-section along x
  const fbOuter = (() => { const s = new THREE.Shape(); const w = .66, y0 = 1.32, y1 = D.boilerY + .5; s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, y1 - .12); s.quadraticCurveTo(w, y1, w - .12, y1); s.lineTo(-w + .12, y1); s.quadraticCurveTo(-w, y1, -w, y1 - .12); s.lineTo(-w, y0);
    const h = new THREE.Path(); const wi = w - .05, yi0 = y0 + .05, yi1 = y1 - .05; h.moveTo(-wi, yi0); h.lineTo(-wi, yi1 - .1); h.quadraticCurveTo(-wi, yi1, -wi + .1, yi1); h.lineTo(wi - .1, yi1); h.quadraticCurveTo(wi, yi1, wi, yi1 - .1); h.lineTo(wi, yi0); h.lineTo(-wi, yi0); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: D.fireBox[1] - D.fireBox[0], bevelEnabled: false, curveSegments: 8 }); g.rotateY(-Math.PI / 2); g.translate(D.fireBox[1], 0, 0); return new THREE.Mesh(g, M.body); })();
  B.add(fbOuter); P.shells.push([fbOuter, PAL.body]);
  const fbBack = box(.06, D.boilerY + .5 - 1.32, 1.32, M.bodyD); fbBack.position.set(D.fireBox[0] - .03, (D.boilerY + .5 + 1.32) / 2, 0); B.add(fbBack); P.shells.push([fbBack, PAL.bodyD]);
  const dome = shell(0, .3, 0, .42, 24, M.brass); dome.rotation.z = Math.PI / 2; dome.position.set(D.domeX, D.boilerY + D.boilerR - .08, 0); B.add(dome); P.shells.push([dome, PAL.brass]);
  const domeCap = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.brass); domeCap.position.set(D.domeX, D.boilerY + D.boilerR + .34, 0); B.add(domeCap);
  const chim = shell(.15, .22, 0, .75, 24, M.smoke); chim.rotation.z = Math.PI / 2; chim.position.set(D.chimneyX, D.boilerY + D.boilerR - .1, 0); B.add(chim); P.shells.push([chim, PAL.smoke]);
  const chimLip = shell(.22, .27, .68, .76, 24, M.smoke); chimLip.rotation.z = Math.PI / 2; chimLip.position.copy(chim.position); B.add(chimLip);
  const sand = new THREE.Mesh(new THREE.CapsuleGeometry(.22, .25, 4, 14), M.body); sand.position.set(3.0, D.boilerY + D.boilerR + .12, 0); B.add(sand);
  for (const z of [-.12, .12]) { const sv = cyl(.06, .3, M.brass, 10); sv.position.set(-.8, D.boilerY + D.boilerR + .15, z); B.add(sv); }
  const whistle = cyl(.05, .35, M.brass, 10); whistle.position.set(-1.2, D.boilerY + D.boilerR + .17, 0); B.add(whistle);
  // —— interior: firebox inner box (copper), grate, coal bed, tube plates, tubes, superheater flues, water bodies, regulator, dry pipe, blastpipe ——
  const I = new THREE.Group(); root.add(I); P.interior = I;
  const fx0 = D.fireBox[0] + .12, fx1 = D.fireBox[1] - .02, fw = .52, fy0 = 1.55, fy1 = D.boilerY + .25;
  const fbIn = (() => { const s = new THREE.Shape(); const o = fw + .03;   // inverted-U section (side plates + crown, open over the grate) as ONE closed outline → watertight solid
    s.moveTo(-o, fy0); s.lineTo(-fw, fy0); s.lineTo(-fw, fy1); s.lineTo(fw, fy1); s.lineTo(fw, fy0); s.lineTo(o, fy0); s.lineTo(o, fy1 + .03); s.lineTo(-o, fy1 + .03); s.lineTo(-o, fy0);
    const g = new THREE.ExtrudeGeometry(s, { depth: fx1 - fx0, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(fx1, 0, 0); return new THREE.Mesh(g, M.firebox); })();
  I.add(fbIn); P.firebox = fbIn;
  for (let i = 0; i < 9; i++) { const bar = box(fx1 - fx0 - .1, .04, .05, M.grate); bar.position.set((fx0 + fx1) / 2, fy0 + .12, -fw + .08 + i * .12); I.add(bar); }
  const coal = new THREE.Group(); I.add(coal); P.coal = coal;
  for (let i = 0; i < 70; i++) { const r = .05 + ((i * 37) % 11) / 160; const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), M.coal); c.position.set(fx0 + .1 + ((i * 53) % 97) / 97 * (fx1 - fx0 - .2), fy0 + .17 + ((i * 29) % 7) / 50, -fw + .08 + ((i * 71) % 89) / 89 * (2 * fw - .16)); c.rotation.set(i, i * 2, i * 3); coal.add(c); }
  const fhd = box(.04, .35, .45, M.frame); fhd.position.set(fx0 - .1, fy0 + .55, 0); I.add(fhd);   // fire-hole door
  const tpR = box(.05, fy1 - fy0, 2 * fw, M.copper); tpR.position.set(fx1 + .02, (fy0 + fy1) / 2, 0); I.add(tpR);   // firebox tube plate
  // tubes: small tubes below, large superheater flues on top (count reduced for legibility — documented)
  const tubes = [], flues = [];
  const tubeAt = (y, z, r, arr, mat) => { const t = shell(r - .008, r, fx1 + .04, D.barrel[1], 10, mat); t.position.set(0, D.boilerY + y, z); I.add(t); arr.push({ mesh: t, y: D.boilerY + y, z, r }); };
  for (const y of [-.52, -.38, -.24, -.10]) for (let k = -4; k <= 3; k++) { const z = (k + .5) * .13; if (Math.hypot(y, z) < D.boilerR - .14) tubeAt(y, z, .045, tubes, M.tube); }   // symmetric bank
  for (const y of [.08, .22]) for (let k = -2; k <= 2; k++) tubeAt(y, k * .19, .065, flues, M.tube);
  P.tubes = tubes; P.flues = flues;
  // water in the barrel: circular segment below the water line, with holes for every tube/flue
  const water = (() => { const s = new THREE.Shape(); const R = D.boilerR - .05, wl = D.waterY - D.boilerY, a = Math.asin(wl / R); s.absarc(0, 0, R, a, Math.PI - a, true); s.lineTo(R * Math.cos(a), wl);
    for (const t of [...tubes, ...flues]) { const h = new THREE.Path(); h.absarc(-t.z, t.y - D.boilerY, t.r + .002, 0, Math.PI * 2, false); s.holes.push(h); }   // holes opposite to the (clockwise) outline, else their walls face inward and the section stencil leaks; −z: rotateY(π/2) mirrors shape-x onto −z
    const g = new THREE.ExtrudeGeometry(s, { depth: D.barrel[1] - fx1 - .07, bevelEnabled: false, curveSegments: 20 }); g.rotateY(Math.PI / 2); g.translate(fx1 + .05, D.boilerY, 0);
    return new THREE.Mesh(g, M.water); })();
  I.add(water); P.water = water;
  // water legs around the firebox (between outer wrapper and inner box) up to the water line
  const legs = (() => { const s = new THREE.Shape(); const wo = .61, wi = fw + .03, y0 = 1.37; s.moveTo(-wo, y0); s.lineTo(wo, y0); s.lineTo(wo, D.waterY); s.lineTo(-wo, D.waterY); s.lineTo(-wo, y0);
    const h = new THREE.Path(); h.moveTo(-wi, fy0 - .03); h.lineTo(-wi, fy1 + .03); h.lineTo(wi, fy1 + .03); h.lineTo(wi, fy0 - .03); h.lineTo(-wi, fy0 - .03); s.holes.push(h);
    const g = new THREE.ExtrudeGeometry(s, { depth: fx1 - fx0 + .16, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(fx1, 0, 0); return new THREE.Mesh(g, M.water); })();
  I.add(legs); P.waterLegs = legs;
  // regulator in the dome, dry pipe along the steam space, superheater header, steam pipes, blastpipe
  const reg = box(.22, .22, .22, M.brass); reg.position.set(D.domeX, D.boilerY + D.boilerR + .05, 0); I.add(reg); P.regulator = reg;
  const dry = shell(.04, .055, D.domeX, D.barrel[1] + .25, 12, M.copper); dry.position.set(0, D.boilerY + .55, 0); I.add(dry); P.dryPipe = dry;
  const header = box(.25, .2, .9, M.copper); header.position.set(D.barrel[1] + .3, D.boilerY + .45, 0); I.add(header);
  const blast = shell(.05, .08, 0, .75, 14, M.gear); blast.rotation.z = Math.PI / 2; blast.position.set(D.chimneyX, D.boilerY - .55, 0); I.add(blast); P.blast = blast;
  // outside steam pipes, header → valve chest (they end inside the chest wall: a real, continuous duct for the steam particles)
  P.steamPipes = {}; for (const s of [-1, 1]) { const cv = new THREE.CatmullRomCurve3([V(D.barrel[1] + .3, D.boilerY + .4, s * .4), V(D.barrel[1] + .5, D.boilerY + .1, s * .85), V(D.cylX, D.yc + .9, s * D.cylZ), V(D.cylX, GEAR.valveY + .1, s * D.cylZ)]);
    P.steamPipes[s] = cv; const sp = new THREE.Mesh(new THREE.TubeGeometry(cv, 24, .06, 8), M.copper); root.add(sp); }
  // —— running gear ——
  P.wheels = []; P.crank = [];
  const wheelMesh = (r, spokes) => { const g = new THREE.Group(); const disc = cyl(r - .07, .1, M.wheel, 28); disc.rotation.x = Math.PI / 2; g.add(disc); const ty = shell(r - .08, r, -.06, .06, 32, M.tyre); ty.rotation.set(0, Math.PI / 2, 0); g.add(ty);   // tyre = a ring, the red centre stays visible
    const fl = cyl(r + .04, .03, M.tyre, 32); fl.rotation.x = Math.PI / 2; fl.position.z = -.06; g.add(fl);
    for (let i = 0; i < spokes; i++) { const sp = box(r * 1.7, .045, .06, M.frame); sp.rotation.z = i * Math.PI / spokes; sp.position.z = .045; g.add(sp); }
    const hub = cyl(.13, .14, M.frame, 14); hub.rotation.x = Math.PI / 2; g.add(hub); return g; };
  for (const x of D.coupled) for (const s of [-1, 1]) { const w = wheelMesh(D.R, 8); w.position.set(x, D.R, s * D.wheelZ); if (s < 0) w.rotation.y = Math.PI; root.add(w);
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(D.R * .62, D.R * .62, .1, 16, 1, false, 0, Math.PI * .7), M.frame); cw.rotation.x = Math.PI / 2; cw.position.z = .06; w.add(cw); w.userData.cw = cw;
    const cp = cyl(.07, .25, M.rod, 10); cp.rotation.x = Math.PI / 2; root.add(cp); P.wheels.push({ w, x, s, cp }); }
  const leadW = []; for (const s of [-1, 1]) { const w = wheelMesh(D.leadR, 6); w.position.set(D.leadX, D.leadR, s * D.wheelZ); if (s < 0) w.rotation.y = Math.PI; root.add(w); leadW.push(w); }
  for (const x of [...D.coupled, D.leadX]) { const a = cyl(.07, 2 * D.wheelZ, M.frame, 8); a.rotation.x = Math.PI / 2; a.position.set(x, x === D.leadX ? D.leadR : D.R, 0); root.add(a); }
  // per side: coupling rods (one piece), main rod, crosshead, slide bars, piston rod, piston, cylinder (closed shell), valve chest + valve, Walschaerts links
  P.side = {};
  for (const s of [-1, 1]) {
    const S = {}; P.side[s] = S; const z = s;
    S.cpl = link(D.coupled[0] - D.coupled[3], .07, .12, M.rod); root.add(S.cpl);
    S.main = link(D.L, .08, .14, M.rod); root.add(S.main);
    S.xh = box(.34, .22, .14, M.xh); root.add(S.xh);
    for (const dy of [.16, -.16]) { const sb = box(1.25, .05, .1, M.gear); sb.position.set(D.L + .05, D.yc + dy, z * D.cylZ); root.add(sb); }
    S.prod = link(D.pistonRod, .07, .07, M.rod); root.add(S.prod);
    S.piston = cyl(D.bore / 2 - .012, .12, M.piston, 20); S.piston.rotation.z = Math.PI / 2; root.add(S.piston);
    const cl = D.stroke + .12 + .1, cx0 = D.L + D.pistonRod - D.rc - .06 - .05;
    S.cylinder = shell(D.bore / 2, D.bore / 2 + .06, cx0, cx0 + cl, 28, M.cyl); S.cylinder.position.set(0, D.yc, z * D.cylZ); root.add(S.cylinder); S.cylX = [cx0, cx0 + cl];
    for (const xx of [cx0 - .03, cx0 + cl + .03]) { const cv = cyl(D.bore / 2 + .06, .06, M.cyl, 28); cv.rotation.z = Math.PI / 2; cv.position.set(xx, D.yc, z * D.cylZ); root.add(cv); }
    S.vchest = shell(.13, .18, cx0 + .05, cx0 + cl - .05, 20, M.cyl); S.vchest.position.set(0, GEAR.valveY, z * D.cylZ); root.add(S.vchest);
    S.valve = new THREE.Group(); root.add(S.valve); for (const dx of [-.22, .22]) { const h = cyl(.12, .08, M.valve, 14); h.rotation.z = Math.PI / 2; h.position.x = dx; S.valve.add(h); }
    const vs = cyl(.025, .5, M.rod, 8); vs.rotation.z = Math.PI / 2; S.valve.add(vs);
    S.vspindle = link(.9, .04, .04, M.rod); root.add(S.vspindle);
    S.ret = link(GEAR.re + .05, .05, .07, M.gear); root.add(S.ret);
    S.ecc = link(GEAR.Le, .05, .06, M.gear); root.add(S.ecc);
    S.elink = new THREE.Group(); root.add(S.elink); const el = new THREE.Mesh(new THREE.TorusGeometry(1.2, .045, 4, 12, .62), M.gear); el.rotation.z = -Math.PI / 2 - .31 + Math.PI; el.position.x = 1.2; S.elink.add(el);
    S.radius = link(GEAR.Lr, .05, .06, M.gear); root.add(S.radius);
    S.lever = link(GEAR.aUp + GEAR.aDn, .05, .07, M.gear); root.add(S.lever);
    S.union = link(GEAR.Lu, .05, .05, M.gear); root.add(S.union);
    S.rodZ = z * D.rodZ;
  }
  // —— cab ——
  const C = new THREE.Group(); root.add(C); P.cab = C;
  const cabW = (() => { const s = new THREE.Shape(); s.moveTo(D.cab[0], 1.75); s.lineTo(D.cab[1], 1.75); s.lineTo(D.cab[1], 4.05); s.lineTo(D.cab[0], 4.05); s.lineTo(D.cab[0], 1.75);
    const w = new THREE.Path(); w.moveTo(D.cab[0] + .35, 2.85); w.lineTo(D.cab[0] + .35, 3.65); w.lineTo(D.cab[1] - .35, 3.65); w.lineTo(D.cab[1] - .35, 2.85); w.lineTo(D.cab[0] + .35, 2.85); s.holes.push(w);
    return s; })();
  for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(cabW, { depth: .06, bevelEnabled: false }); const m = new THREE.Mesh(g, M.cab); m.position.z = s * 1.32 - (s > 0 ? .06 : 0); C.add(m); P.shells.push([m, PAL.cab]); }
  const front = box(.06, 2.3, 2.64, M.cab); front.position.set(D.cab[1], 2.9, 0); C.add(front);
  const roof = box(D.cab[1] - D.cab[0] + .3, .08, 2.9, M.roof); roof.position.set((D.cab[0] + D.cab[1]) / 2, 4.12, 0); roof.rotation.x = 0; C.add(roof);
  const floor = box(D.cab[1] - D.cab[0], .08, 2.64, M.frame); floor.position.set((D.cab[0] + D.cab[1]) / 2, 1.75, 0); C.add(floor);
  // —— tender (3 axles) ——
  const Tn = new THREE.Group(); root.add(Tn); P.tender = Tn; const tl = D.tender[1] - D.tender[0], tx = (D.tender[0] + D.tender[1]) / 2;
  const tank = box(tl, 1.9, 2.7, M.body); tank.position.set(tx, 2.3, 0); Tn.add(tank);
  const coalT = new THREE.Mesh(new THREE.BoxGeometry(tl * .45, .45, 2.3, 6, 2, 6), M.coal); const cp = coalT.geometry.attributes.position; for (let i = 0; i < cp.count; i++) if (cp.getY(i) > 0) cp.setY(i, cp.getY(i) + Math.sin(cp.getX(i) * 9 + cp.getZ(i) * 7) * .08); coalT.geometry.computeVertexNormals();
  coalT.position.set(D.tender[1] - tl * .26, 3.4, 0); Tn.add(coalT);
  const tframe = box(tl + .4, .4, 1.4, M.frame); tframe.position.set(tx, 1.05, 0); Tn.add(tframe);
  P.tenderWheels = []; for (const ax of [-.36, 0, .36]) for (const s of [-1, 1]) { const w = wheelMesh(.52, 0); w.position.set(tx + ax * tl * .8, .52, s * D.wheelZ); if (s < 0) w.rotation.y = Math.PI; Tn.add(w); P.tenderWheels.push(w); }
  // —— two passenger coaches behind the tender (red, lit windows, two 2-axle bogies each) ——
  const coachM = toon('#b5383c'), coachRoof = toon('#3a2d3d'), winM = glow('#f2d14a'); P.coachWheels = [];
  for (let c = 0; c < 2; c++) { const x1 = D.tender[0] - .9 - c * 12.4, x0 = x1 - 11.5, cx = (x0 + x1) / 2, CG = new THREE.Group(); root.add(CG);
    const bodyC = box(11.5, 2.5, 2.8, coachM); bodyC.position.set(cx, 2.4, 0); CG.add(bodyC);
    const roofC = box(11.7, .32, 3.0, coachRoof); roofC.position.set(cx, 3.8, 0); CG.add(roofC);
    const ufr = box(11.0, .3, 1.6, M.frame); ufr.position.set(cx, 1.05, 0); CG.add(ufr);
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const wdw = box(.95, .75, .04, winM); wdw.position.set(x0 + .9 + k * 1.6, 2.85, s * 1.42); CG.add(wdw); }
    for (const bx of [x0 + 2.0, x1 - 2.0]) for (const ax of [-.75, .75]) for (const s of [-1, 1]) { const w = wheelMesh(.46, 0); w.position.set(bx + ax, .46, s * D.wheelZ); if (s < 0) w.rotation.y = Math.PI; CG.add(w); P.coachWheels.push(w); } }
  // —— state update from the single wheel angle θ ——
  P.leadW = leadW;
  const G = s => ({ ...GEAR, phase: s > 0 ? 0 : Math.PI / 2 });   // the two sides 90° apart (left leads — documented choice)
  // spool offset on the spindle: puts the middle of the valve travel at the middle of the steam chest (measured, not guessed)
  const VOFF = (() => { let a = 1e9, b = -1e9; for (let i = 0; i < 720; i++) { const x = walschaerts(G(1), i / 720 * 2 * Math.PI).Cv[0]; a = Math.min(a, x); b = Math.max(b, x); }
    const S = P.side[1]; return (S.cylX[0] + S.cylX[1]) / 2 - (a + b) / 2; })();
  P.VOFF = VOFF;
  function update(th) {
    for (const W of P.wheels) { const ph = W.s > 0 ? 0 : Math.PI / 2; W.w.rotation.z = W.s > 0 ? -th : th; const p = pin(W.x, D.R, D.rc, th, ph); W.cp.position.set(p[0], p[1], W.s * D.cplZ); W.w.userData.cw.rotation.y = 0; W.w.userData.cw.rotation.z = ph; }
    for (const w of P.leadW) w.rotation.z = (w.position.z > 0 ? -1 : 1) * th * D.R / D.leadR;
    for (const w of P.tenderWheels) w.rotation.z = (w.position.z > 0 ? -1 : 1) * th * D.R / .52;
    for (const w of P.coachWheels) w.rotation.z = (w.position.z > 0 ? -1 : 1) * th * D.R / .46;
    const out = {};
    for (const s of [-1, 1]) { const S = P.side[s], g = G(s), st = walschaerts(g, th); out[s] = st;
      const p0 = pin(D.coupled[3], D.R, D.rc, th, g.phase); place2(S.cpl, p0, [p0[0] + 1, p0[1]], s * D.cplZ);   // coupling rod: translates, never rotates
      place2(S.main, st.P, st.X, s * D.rodZ);
      S.xh.position.set(st.X[0] + .05, st.X[1], s * D.cylZ);
      place2(S.prod, st.X, [st.X[0] + 1, st.X[1]], s * D.cylZ);
      S.piston.position.set(st.X[0] + D.pistonRod, D.yc, s * D.cylZ);
      S.valve.position.set(st.Cv[0] + VOFF, GEAR.valveY, s * D.cylZ);   // piston valve spool rides the valve spindle, centred in its chest at mid-travel
      place2(S.vspindle, st.Cv, [st.Cv[0] + 1, st.Cv[1]], s * D.cylZ);
      place2(S.ret, st.P, st.E, s * (D.rodZ + .1));
      place2(S.ecc, st.E, st.T, s * (D.rodZ + .14));
      S.elink.position.set(g.link[0], g.link[1], s * (D.rodZ + .14)); S.elink.rotation.set(0, 0, st.linkAng + Math.PI / 2);
      place2(S.radius, st.D, st.Ct, s * (D.cylZ + .1));
      place2(S.lever, st.Cb, st.Ct, s * (D.cylZ + .14));
      place2(S.union, st.Xl, st.Cb, s * (D.cylZ + .12)); }
    return out;
  }
  return { root, P, update, M };
}
