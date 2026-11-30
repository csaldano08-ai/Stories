// film.js — "Come funziona una locomotiva a vapore?" (EP001, PIXEL ENGINEERING HD). 1080×1920, 60 fps, 42 s.
// One story clock τ(t) (with a functional slow motion on the pistons) drives EVERYTHING: train distance X(τ) = v·τ,
// wheel angle θ = X / R (rolling without slip), every rod/link/valve from θ (kinematics), every particle from τ.
// Sections are real clipping planes with stencil caps; interior parts exist from frame 0.
import * as THREE from 'three';
import { makePixelPipeline } from '../engine/pixel.js';
import { buildLocomotive, DIM, GEAR } from '../engine/locomotive.js';
import { buildWorld, worldLights } from '../engine/world.js';
import { makeCut } from '../engine/cutaway.js';
import { makePoints, ramp, pathFlow, hash } from '../engine/particles.js';
import { cylinderState } from '../engine/kinematics.js';
import { PAL, toon } from '../engine/materials.js';
import { makeSmoke } from '../engine/puffs.js';
import { makeFlames } from '../engine/flames.js';
import { makeLabels } from './labels.js';

export const DUR = 42, V = 2 * Math.PI * DIM.R / .8;          // one wheel turn every 0.8 s (75 BPM = 1 turn per beat, 4 exhaust beats)
const SLOW = [23.4, 27.6], SR = .25, RAMP = .5;
const rate = t => { if (t < SLOW[0] - RAMP || t > SLOW[1] + RAMP) return 1; if (t < SLOW[0]) return 1 - (1 - SR) * ez((t - SLOW[0] + RAMP) / RAMP); if (t > SLOW[1]) return SR + (1 - SR) * ez((t - SLOW[1]) / RAMP); return SR; };
const TAU = (() => { const n = DUR * 240 + 10, a = new Float64Array(n); for (let i = 1; i < n; i++) a[i] = a[i - 1] + rate((i - .5) / 240) / 240; return a; })();
export const tau = t => { const f = t * 240, i = Math.min(TAU.length - 2, Math.floor(f)); return TAU[i] + (TAU[i + 1] - TAU[i]) * (f - i); };
const X0 = -30; export const trainX = t => X0 + V * tau(t);
function ez(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
const lerp = (a, b, u) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : a + (b - a) * u;
function trk(K, t) { if (t <= K[0][0]) return K[0][1]; const n = K.length; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (K[i + 1][0] < t) i++; return lerp(K[i][1], K[i + 1][1], ez((t - K[i][0]) / (K[i + 1][0] - K[i][0]))); }

// —— camera: keys relative to the locomotive (dx along the train), blended from/to world-fixed shots ——
const CAM = {
  rel: [[0, [1.0, 3.0, 22]], [2.2, [1.0, 3.0, 22]], [5.0, [1.0, 3.0, 21]], [8.4, [-.4, 3.0, 12.5]], [9.6, [-2.4, 2.6, 7.2]], [14.6, [-3.4, 3.0, 6.4]], [15.6, [-.6, 2.9, 6.6]], [21.2, [3.0, 3.0, 6.6]],
    [22.4, [1.5, 3.7, 6.8]], [23.8, [1.6, 3.7, 6.6]], [24.8, [4.4, 3.0, 7.0]], [25.8, [4.5, 1.5, 6.2]], [27.4, [4.4, 1.5, 6.0]], [29.6, [2.6, 1.7, 9.8]], [31.6, [.4, 3.4, 27]], [36.8, [.6, 3.4, 26]]],
  relT: [[0, [.5, 2.2, 0]], [5.0, [.5, 2.2, 0]], [8.4, [.2, 2.5, 0]], [9.6, [-1.9, 2.1, 0]], [14.6, [-1.6, 2.2, 0]], [15.6, [.2, 2.45, 0]], [21.2, [3.4, 2.55, 0]],
    [22.4, [1.5, 3.25, 0]], [23.8, [1.8, 3.15, 0]], [24.8, [4.7, 2.6, 0]], [25.8, [4.35, .95, 1.0]], [27.4, [4.3, .9, 1.0]], [29.6, [2.6, 1.0, .9]], [31.6, [0, 2.2, 0]], [36.8, [0, 2.2, 0]]],
};
function camera(t) {
  const X = trainX(t);
  // S1: start low beside the rails, the train approaching; the camera then "catches" the train and swings to the side
  // low three-quarter front view, close, drifting back slowly while the train comes on (the smoke arcs back over it)
  const w0 = { p: [X + 19 - t * 1.1, 1.35, 9.8], t: [X + 1.2, 2.9, -.3] };
  const rel = { p: trk(CAM.rel, t), t: trk(CAM.relT, t) };
  const R = { p: [X + rel.p[0], rel.p[1], rel.p[2]], t: [X + rel.t[0], rel.t[1], rel.t[2]] };
  let u = ez((t - 2.8) / 2.4); let p = lerp(w0.p, R.p, u), tg = lerp(w0.t, R.t, u);
  // S7: the camera lets the train go and rises over the valley
  if (t > 37) { const X37 = trainX(37), v = ez((t - 37) / 5); const end = [X37 + 6, 15, 58]; p = lerp(R.p.map((x, i) => i === 0 ? X37 + rel.p[0] : x), end, v); tg = [X + rel.t[0] + v * 3, rel.t[1] + v * 1.5, 0]; /* continuous with the relative target at 37 s (was a 1 m jump) */ }
  return { p, t: tg };
}
// section planes: main (longitudinal, z) and cylinder (through the near cylinder axis)
const CUT = [[0, 3], [5.6, 3], [7.8, -.04], [34.2, -.04], [36.4, 3]]   /* z = −4 cm: through a column of small tubes (z −0.065) AND the centre flues (z 0) */, CYL = [[0, 3], [24.6, 3], [25.6, DIM.cylZ], [34.2, DIM.cylZ], [36.2, 3]];
export const SCENES = [[0, 'S01 apertura'], [5, 'S02 la macchina si apre'], [9, 'S03 il fuoco'], [15, 'S04 acqua e vapore'], [22, 'S05 i pistoni'], [30, 'S06 tutto insieme'], [37, 'S07 finale']];

export async function run(Q) {
  const W = innerWidth, H = innerHeight, AW = +(Q.get('aw') || 270), AH = Math.round(AW * H / W);
  const renderer = new THREE.WebGLRenderer({ antialias: false, stencil: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.localClippingEnabled = true;
  document.getElementById('stage').appendChild(renderer.domElement);
  const SS = +(Q.get('ss') || 3);   // samples per art pixel per axis (3 → 9, the picked one keeps edges hard and stable)
  const scene = new THREE.Scene(); worldLights(scene);
  const world = buildWorld({ ss: SS }); scene.add(world.group);
  const L = buildLocomotive(); scene.add(L.root); const D = DIM;
  // saddle (cylinder block) hides the internal steam/exhaust passages between cylinders and smokebox
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(1.0, .9, 1.9), toon('smoke')); saddle.position.set(5.0, 1.45, 0); L.root.add(saddle);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 3), cplane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 3);
  const cut = makeCut(scene, plane, [...L.P.shells.map(([m, c]) => ({ mesh: m, cap: c })), { mesh: L.P.water, cap: PAL.water }, { mesh: L.P.waterLegs, cap: PAL.water }, { mesh: L.P.firebox, cap: PAL.firebox },
    ...L.P.tubes.concat(L.P.flues).map(t => ({ mesh: t.mesh, cap: PAL.tube })), { mesh: L.P.dryPipe, cap: PAL.copper }, { mesh: L.P.blast, cap: PAL.gear }]);
  const S = L.P.side[1];
  if (Q.get('capdbg')) { const [a, b] = Q.get('capdbg').split('-').map(Number); cut.groups.forEach((g, i) => { if (i < a || i > b) g.mesh.userData.nocap = true; }); }   // debug: keep only caps a…b
  const ccut = makeCut(scene, cplane, [{ mesh: S.cylinder, cap: PAL.cylinder }, { mesh: S.vchest, cap: PAL.cylinder }], { order: 400 });
  // —— particles ——
  const ss = SS, IN = makePoints(2600, { ss, plane: true }), CY = makePoints(700, { ss, plane: true });
  L.root.add(IN.pts, CY.pts); IN.setPlane(plane); CY.setPlane(cplane);
  const SMK = makeSmoke(); scene.add(SMK.mesh);
  const FL = makeFlames({ x0: D.fireBox[0] + .17, x1: D.fireBox[1] - .07, y0: 1.69, y1: D.boilerY + .23 }); L.root.add(FL.group);
  const fx0 = D.fireBox[0] + .2, fx1 = D.fireBox[1] - .1, fy0 = 1.72, crown = D.boilerY + .2;
  const fireCol = ramp([[0, '#fff6b0'], [.5, '#ffd24a'], [1, '#ffa634']]);   // only bright embers: the flame shapes are the shader sheets
  const gasCol = ramp([[0, '#ffd45a'], [.4, '#ff9a34'], [.8, '#f0703a'], [1, '#b89aa8']]);   // hot gas stays bright in the tubes; greys only leaving the chimney
  const steamCol = ramp([[0, '#ffffff'], [1, '#dfe9f6']]), exhCol = ramp([[0, '#d6dde8'], [1, '#9aa6b8']]);
  const tubesAll = L.P.tubes.concat(L.P.flues);
  const gasPaths = tubesAll.map(tb => [[fx0 + .6, 2.0, tb.z * .6], [fx1 - .1, tb.y - .02, tb.z], [fx1 + .2, tb.y, tb.z], [D.barrel[1] + .03, tb.y, tb.z], [D.barrel[1] + .3, tb.y + .05, tb.z * .5], [D.chimneyX - .05, D.boilerY - .1, 0], [D.chimneyX, D.boilerY + .6, 0], [D.chimneyX, D.boilerY + D.boilerR + .6, 0]]);
  const gas = pathFlow(IN, 0, 700, gasPaths, { v: 1.6, r: .025, col: gasCol, size: 1, linear: true });
  const steamPaths = [], dz = [-.35, -.1, .15, .35];
  for (const z of dz) steamPaths.push([[.4 + z, D.waterY + .03, z], [D.domeX - .4, D.waterY + .12, z * .6], [D.domeX, D.boilerY + D.boilerR + .02, 0], [D.domeX + .05, D.boilerY + .55, 0], [D.barrel[1] + .25, D.boilerY + .55, 0], [D.barrel[1] + .3, D.boilerY + .45, 0]]);
  for (const s of [-1, 1]) steamPaths.push([...L.P.steamPipes[s].getSpacedPoints(40).map(p => [p.x, p.y, p.z]), [D.cylX, GEAR.valveY, s * D.cylZ]]);   // exactly along the modelled pipe
  const steamFlow = pathFlow(IN, 700, 420, steamPaths, { v: 1.4, r: .025, col: steamCol, size: 1, linear: true });
  const exhPaths = [-1, 1].map(s => [[D.cylX + .1, GEAR.valveY, s * D.cylZ * .9], [D.chimneyX - .1, 1.6, s * .4], [D.chimneyX, D.boilerY - .5, 0], [D.chimneyX, D.boilerY + .6, 0], [D.chimneyX, D.boilerY + D.boilerR + .6, 0]]);
  const exh = pathFlow(IN, 1120, 260, exhPaths, { v: 2.4, r: .03, col: exhCol, size: 1, linear: true });
  const tmpC = new THREE.Color();
  // primary air: drawn in under the locomotive, up through the ash pan and the grate into the fire (cyan dotted stream)
  const airPaths = [-.32, -.14].map(z => [[-.4, .5, z * .6], [-1.1, .9, z], [-1.5, 1.35, z], [-1.7, 1.66, z], [-1.95, 2.15, z]]);
  const air = pathFlow(IN, 2500, 100, airPaths, { v: 1.1, r: .02, col: () => tmpC.set('#7fe6ff'), size: 1, linear: true });
  // a bubble rising at lateral position z from y0 bursts at the water line or under the first tube/flue above it
  const bubbleTop = (z, y0) => { let top = D.waterY - .02; for (const o of tubesAll) if (o.y > y0 && Math.abs(z - o.z) < o.r + .012) top = Math.min(top, o.y - o.r - .012); return Math.max(y0, top); };
  function interior(tt) {
    gas(tt); steamFlow(tt); exh(tt); air(tt); FL.update(tt);
    // fire: rising from the coal bed, flickering, inside the firebox (never through its walls)
    for (let k = 0; k < 520; k++) { if (hash(k * 4.4) > .4) { IN.hide(1380 + k); continue; } const i = 1380 + k, life = .55 + hash(k * 2.1) * .7, ph = (tt / life + hash(k * 3.3)) % 1, x = fx0 + hash(k * 5.7 + Math.floor(tt / life + hash(k * 3.3))) * (fx1 - fx0), z = (hash(k * 1.3 + Math.floor(tt / life)) - .5) * .9;
      const y = fy0 + .05 + ph * (crown - fy0 - .1) * (.35 + .65 * hash(k * 9.1)) + Math.sin(tt * 9 + k) * .03; IN.set(i, x + Math.sin(tt * 6 + k) * .04, y, z, fireCol(ph), ph < .3 ? 2 : 1); }
    // sparks: fast, bright, short
    for (let k = 0; k < 60; k++) { const i = 1900 + k, life = .35 + hash(k * 4.4) * .3, ph = (tt / life + hash(k * 7.7)) % 1, b = Math.floor(tt / life + hash(k * 7.7)); const x = fx0 + hash(k + b * 3.1) * (fx1 - fx0), z = (hash(k * 2.2 + b) - .5) * .8;
      IN.set(i, Math.min(x + ph * .3, fx1 + .02), fy0 + .15 + ph * .9, z, tmpC.set(ph < .5 ? '#fff6c0' : '#ffb040'), 1); }   // fx1 + .02 < inner tube plate (fireBox[1] − .02)
    // bubbles: born on tube tops / firebox crown, rise in the water gaps, burst at the water line
    for (let k = 0; k < 420; k++) { const i = 1960 + k, tb = tubesAll[k % tubesAll.length], life = .9 + hash(k * 6.1) * .9, ph = (tt / life + hash(k * 2.7)) % 1, b = Math.floor(tt / life + hash(k * 2.7));
      const x = fx1 + .3 + hash(k * 3.9 + b) * (D.barrel[1] - fx1 - .6), z = tb.z + (hash(k) < .5 ? -1 : 1) * .065, y0 = tb.y + tb.r + .012, y = y0 + ph * (bubbleTop(z, y0) - y0);
      if (Math.hypot(z, y - D.boilerY) > D.boilerR - .08) { IN.hide(i); continue; } IN.set(i, x, y, z, tmpC.set(ph > .85 ? '#ffffff' : '#bfe6ff'), 1); }
    for (let k = 0; k < 120; k++) { const i = 2380 + k, life = 1.1 + hash(k * 5.5) * .6, ph = (tt / life + hash(k * 1.9)) % 1, b = Math.floor(tt / life + hash(k * 1.9));   // around the firebox crown & sides
      const x = fx0 + .1 + hash(k * 8.8 + b) * (fx1 - fx0 - .2), side = hash(k * 4.4) < .5 ? -1 : 1, z = side * .58, y0c = D.boilerY + .30, y = y0c + ph * (D.waterY - .02 - y0c);
      IN.set(i, x, y, hash(k * 6.6) < .5 ? z : (hash(k * 2.4 + b) - .5) * .9, tmpC.set('#bfe6ff'), 1); }
    IN.commit();
  }
  // gas volumes inside the near cylinder (front / back of the piston): real closed meshes, cut by the cylinder plane
  const gasM = c => new THREE.MeshBasicMaterial({ color: c, clippingPlanes: [cplane], side: THREE.DoubleSide, transparent: true, opacity: .55, depthWrite: false });
  const slug = () => { const g = new THREE.CylinderGeometry(D.bore / 2 - .012, D.bore / 2 - .012, 1, 24); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, gasM('#ffffff')); L.root.add(m); return m; };
  const gasF = slug(), gasB = slug(); const GC = { steam: new THREE.Color('#ffffff'), expand: new THREE.Color('#d9e4f2'), exhaust: new THREE.Color('#8f9db3') };
  function cylinders(th, tt) {   // steam / exhaust inside the near cylinder and valve chest, from the piston position and admission phase
    const g = { ...GEAR, phase: 0 }, st = cylinderState(g, th), px = S.piston.position.x, c0 = S.cylX[0] + .06, c1 = S.cylX[1] - .06, r = D.bore / 2 - .03;
    for (let k = 0; k < 600; k++) { const front = k % 2 === 0, side = front ? st.front : st.back, x0 = front ? px + .07 : c0, x1 = front ? c1 : px - .07;
      if (x1 - x0 < .01) { CY.hide(k); continue; } const a = hash(k * 3.1) * 6.283, rr = r * Math.sqrt(hash(k * 7.3)), x = x0 + hash(k * 5.9 + Math.floor(tt * 8)) * (x1 - x0);
      const col = side === 'steam' ? '#ffffff' : side === 'expand' ? '#e6eef8' : '#9aa6b8'; if (side === 'expand' && hash(k) < .4) { CY.hide(k); continue; }
      CY.set(k, x, D.yc + Math.sin(a) * rr, D.cylZ + Math.cos(a) * rr, tmpC.set(col), 1); }
    for (let k = 600; k < 700; k++) { const v0 = S.cylX[0] + .08, v1 = S.cylX[1] - .08, x = v0 + hash(k * 2.2 + Math.floor(tt * 6)) * (v1 - v0), a = hash(k) * 6.28, rr = .1 * Math.sqrt(hash(k * 4.7)); CY.set(k, x, GEAR.valveY + Math.sin(a) * rr, D.cylZ + Math.cos(a) * rr, tmpC.set('#ffffff'), 1); }
    const cF = S.cylX[1] - .03, cB = S.cylX[0] + .03, pf = px + .06, pb = px - .06;
    gasF.position.set((pf + cF) / 2, D.yc, D.cylZ); gasF.scale.set(Math.max(.01, cF - pf), 1, 1); gasF.material.color.copy(GC[st.front]);
    gasB.position.set((pb + cB) / 2, D.yc, D.cylZ); gasB.scale.set(Math.max(.01, pb - cB), 1, 1); gasB.material.color.copy(GC[st.back]);
    gasF.visible = gasB.visible = cplane.constant < 2.5;
    CY.commit(); return st;
  }
  // world smoke: one cel-shaded puff per exhaust beat (5 per second of story time), left behind as the train moves on
  const smoke = (t, tt) => SMK.update(tt, b => X0 + V * b, [D.chimneyX, D.boilerY + D.boilerR + .62]);
  const PL = makePixelPipeline(renderer, { outW: W, outH: H, artW: AW, artH: AH, ss, ink: PAL.ink, inkK: 1, edgeRel: .035, edgeAbs: .03, pick: true, dither: 0 });
  const cam = new THREE.PerspectiveCamera(30, W / H, .2, 1500);
  const LB = makeLabels(document.getElementById('ov'), W, H, cam);
  function draw(t) {
    const tt = tau(t), X = trainX(t), th = (X - X0) / D.R;
    L.root.position.x = X; L.update(th);
    plane.constant = trk(CUT, t); cplane.constant = trk(CYL, t); L.root.updateMatrixWorld(true); cut.update(); ccut.update(); for (const g of cut.groups) if (g.mesh.userData.nocap) g.capMesh.visible = g.mb.visible = g.mf.visible = false;
    interior(tt); const st = cylinders(th, tt); smoke(t, tt);
    const c = camera(t); cam.position.set(...c.p); cam.lookAt(...c.t); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    PL.render(scene, cam);
    LB.draw(t, { X, L, st, D });
  }
  draw(0);
  // —— sound events derived from the mechanism (not from a loop): every exhaust beat (θ crossing a quarter turn: the two
  // double-acting cylinders, 90° apart), every axle crossing a rail joint (18 m rails), one rod knock per turn, the
  // section moves, scene changes. Times are real film times (the slow motion stretches them naturally).
  const EV = [], step = 1 / 600; let pq = null, pj = {};
  const axles = [D.leadX, ...D.coupled, -6.3, -8.05, -9.8];
  for (let t = 0; t <= DUR; t += step) { const X = trainX(t), th = (X - X0) / D.R, q = Math.floor(th / (Math.PI / 2));
    if (pq !== null && q !== pq) { EV.push({ t: +t.toFixed(4), s: 'chuff', side: q % 2 ? 'L' : 'R', rate: rate(t) }); if (q % 4 === 0) EV.push({ t: +t.toFixed(4), s: 'rod_knock', rate: rate(t) }); } pq = q;
    for (const ax of axles) { const j = Math.floor((X + ax) / 18); if (pj[ax] !== undefined && j !== pj[ax]) EV.push({ t: +t.toFixed(4), s: 'rail_joint', axle: ax, rate: rate(t) }); pj[ax] = j; } }
  EV.push({ t: 5.6, s: 'section_open' }, { t: 24.6, s: 'section_open_small' }, { t: 34.2, s: 'section_close' }, { t: 36.2, s: 'section_close_small' }, { t: SLOW[0] - RAMP, s: 'slowmo_in' }, { t: SLOW[1], s: 'slowmo_out' });
  for (const [t, n] of SCENES) EV.push({ t, s: 'scene', name: n });
  EV.sort((a, b) => a.t - b.t);
  window.QA_PARTS = () => ({ IN: Array.from(IN.pts.geometry.attributes.position.array), CY: Array.from(CY.pts.geometry.attributes.position.array), plane: plane.constant, cplane: cplane.constant });
  window.DUR = DUR; window.render = draw; window.READY = true; window.EV = EV;
  window.FILM = { tau, trainX, V, DIM, GEAR, SCENES };
}
