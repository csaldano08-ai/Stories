// film.js — EP001 "La nave che perse tutto il suo equipaggio" (Mary Celeste, 1872). One timeline built on the REAL
// narration durations (voice/dur.json): every shot, transition, card and sound event is keyed to a line or a scene
// mark, so a new take re-times the whole film. Four persistent worlds (sea, map, port, desk), composited by finish.js
// (dissolves, iris/object masks, fog wipe, rack focus). The same shot list frames both formats: ?fmt=v (1080×1920,
// default) or ?fmt=h (1920×1080) — each shot carries its own composition per format (not a centre crop).
import * as THREE from 'three';
import { buildSea, buildPort, buildDeskScene } from '../engine/worlds.js';
import { makeMap } from '../engine/mapsys.js';
import { geoCamera } from '../engine/geo.js';
import { makeFinish } from '../engine/finish.js';
import { makeOverlay } from '../engine/overlay.js';
import { makeDesk, makeCard, makePhoto, makeFolder, makeThread, makePin, cardText, highlight } from '../engine/dossier.js';
import { buildShip, setSailPlan, SHIP_DIM } from '../engine/ship.js';
import { PAL } from '../engine/palette.js';
import { PLACES as PL } from './places.js';

const ez = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const ez3 = u => { u = Math.max(0, Math.min(1, u)); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const lerp = (a, b, u) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : a + (b - a) * u;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function keys(K, t) { if (t <= K[0][0]) return K[0][1]; for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) return lerp(K[i][1], K[i + 1][1], ez3((t - K[i][0]) / (K[i + 1][0] - K[i][0]))); return K[K.length - 1][1]; }
const win = (t, a, b, fi = .35, fo = .35) => Math.max(0, Math.min(1, (t - a) / fi, (b - t) / fo));

export async function run(Q) {
  const FMT = Q.get('fmt') === 'h' ? 'h' : 'v', W = innerWidth, H = innerHeight, vert = FMT === 'v';
  const renderer = new THREE.WebGLRenderer({ antialias: false, stencil: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.localClippingEnabled = true; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; document.getElementById('stage').appendChild(renderer.domElement);
  const FN = makeFinish(renderer, { W, H, ss: +(Q.get('ss') || 1.4) }), OV = makeOverlay(document.getElementById('ov'), W, H);
  // —— timing from the real takes ——
  const LINES = await (await fetch('voice/lines.json')).json(), DUR = await (await fetch('voice/dur.json')).json().catch(() => ({}));
  const gapAfter = { L01c: 1.6, L02b: .9, L03b: 1.1, L04a: 1.2, L04b: .7, L04c: 2.6, L05a: 1.0, L05c: 1.4, L06a: .7, L06b: .8 };
  const ln = {}; let tc = 2.2; for (const L of LINES) { const d = DUR[L.id] || L.sub.length / 15; ln[L.id] = { t: tc, d, e: tc + d, sub: L.sub }; tc += d + (gapAfter[L.id] ?? .45); }
  const END = tc + 3.6;   // end card hold
  // —— worlds ——
  const SEA = buildSea(), PORT = buildPort(), D = buildDeskScene(); if (Q.get('noocean')) SEA.ocean.mesh.visible = false;   // debug switch (QA)
  const mapData = await (await fetch('engine/data/atlantic.json')).json();
  const MAP = makeMap({ lon0: -35, lat0: 39, data: mapData, layers: [{ bbox: [-82, 14, 22, 62] }, { bbox: [-31, 33, -4, 42.5], w: 4096, h: 1474 }, { bbox: [-75.5, 39.4, -72.5, 41.6], w: 2048, h: 1500 }] });
  const mapScene = new THREE.Scene(); mapScene.background = new THREE.Color(PAL.ink); mapScene.add(MAP.group);
  const mk = (id, p, r) => MAP.addMarker(id, p.lon, p.lat, { r });
  ['newyork', 'genova', 'slate', 'encounter', 'gibraltar'].forEach(k => mk(k, PL[k], 12));
  const LL = k => [PL[k].lon, PL[k].lat];
  MAP.addRoute('mc', [LL('newyork'), [-55, 39.2], [-40, 38.2], LL('slate')], { style: 'ind', width: 5 });
  MAP.addRoute('drift', [LL('slate'), LL('encounter')], { style: 'unknown', width: 5 });
  MAP.addRoute('dg', [LL('newyork'), [-50, 39.8], LL('encounter')], { style: 'ind', width: 4, color: '#8fa9ae' });
  MAP.addRoute('dest', [LL('encounter'), LL('gibraltar'), [5, 38.5], LL('genova')], { style: 'ind', width: 4, color: '#6f8a90' });
  const token = buildShip({ barrels: 0 }); setSailPlan(token.P, 'full'); token.P.hold.visible = false; token.root.scale.setScalar(.001); mapScene.add(token.root);   // a 9.4 km "model" ship = the token
  mapScene.add(new THREE.HemisphereLight('#e6e2d6', '#2b3a40', 1.6)); const msun = new THREE.DirectionalLight('#fff3e0', 1.2); msun.position.set(-1e4, 2e4, 1e4); mapScene.add(msun);
  MAP.update(new THREE.Vector2(W, H));
  // —— desk set: case folder, evidence cards, photos rendered from the 3D reconstruction ——
  const desk = makeDesk(); D.scene.add(desk);
  const photoRT = k => new THREE.WebGLRenderTarget(768, 576, { samples: 4, stencilBuffer: true });   // stencil needed by the section caps
  const RT = { ship: photoRT(), barrel: photoRT(), chocks: photoRT(), hold: photoRT(), pump: photoRT() };
  const cards = {}; const addCard = (id, o, pos, rot = 0) => { const c = o; c.position.copy(pos); c.rotation.y = rot; D.scene.add(c); c.userData.home = { pos: pos.clone(), rot }; cards[id] = c; return c; };
  addCard('ship', makePhoto({ w: .34, h: .255, texture: RT.ship.texture, caption: 'MARY CELESTE · RICOSTRUZIONE ILLUSTRATIVA' }), V(0, .003, -.02), .02);
  addCard('barrel', makePhoto({ w: .26, h: .195, texture: RT.barrel.texture, caption: 'CARICO · RICOSTRUZIONE' }), V(-.27, .004, -.36), -.04);
  const ev = [
    ['cargo', { num: 'PROVA 01', title: 'CARICO', tag: 'doc', big: '1.701', bigSub: 'barili di alcol per uso industriale', lines: ['all\'arrivo a Genova (1873)', '9 barili risultarono vuoti'], src: 'fonte: registri del carico (Fay 1942)' }, V(.27, .005, -.38), .05],
    ['food', { num: 'PROVA 02', title: 'PROVVISTE', tag: 'test', big: '~6 MESI', bigSub: 'di cibo, più acqua potabile', lines: ['effetti personali a bordo', 'cuccette e casse in ordine'], src: 'testimonianze, Gibilterra 1872–73' }, V(-.3, .006, .05), -.06],
    ['boat', { num: 'PROVA 03', title: 'LANCIA', tag: 'test', big: 'MANCANTE', bigSub: 'l\'unica lancia della nave', lines: ['probabilmente calata in mare', '(interpretazione)'], src: 'testimonianza di O. Deveau' }, V(.3, .007, .06), .04],
    ['instr', { num: 'PROVA 04', title: 'STRUMENTI', tag: 'test', lines: ['MANCANTI:', '— cronometro', '— sestante', '— documenti di bordo', '', 'RIMASTO A BORDO:', '— il giornale di bordo'], src: 'testimonianze, Gibilterra 1872' }, V(-.26, .008, .44), .03],
    ['water', { num: 'PROVA 05', title: 'ACQUA', tag: 'test', big: '~1 m', bigSub: 'nella stiva (3,5 piedi)', lines: ['la nave era comunque', 'in grado di navigare'], src: 'testimonianza di A. Anderson' }, V(.02, .009, .46), -.02],
    ['pump', { num: 'PROVA 06', title: 'POMPE', tag: 'test', big: '1 su 2', bigSub: 'fuori uso / smontata', lines: ['un\'asta di scandaglio', 'trovata sul ponte'], src: 'testimonianza di O. Deveau' }, V(.3, .01, .44), .05],
  ];
  for (const [id, spec, pos, rot] of ev) addCard(id, makeCard({ w: .24, h: .32, draw: (c, w, h) => cardText(c, w, h, spec) }), pos, rot);
  const folder = makeFolder({ label: 'IPOTESI', sub: 'CASO 001 · MARY CELESTE · 1872' }); folder.position.set(0, .02, .02); D.scene.add(folder);
  const hypA = makePhoto({ w: .25, h: .19, texture: RT.hold.texture, caption: 'IPOTESI A · VAPORI D\'ALCOL' }), hypB = makePhoto({ w: .25, h: .19, texture: RT.pump.texture, caption: 'IPOTESI B · POMPE E MARE' });
  hypA.position.set(-.14, .015, -.1); hypB.position.set(.15, .016, .15); hypA.rotation.y = .04; hypB.rotation.y = -.05; D.scene.add(hypA, hypB);
  const pins = {}, threads = {}; for (const id of ['cargo', 'food', 'boat', 'instr', 'water', 'pump']) { const p = makePin(); D.scene.add(p); pins[id] = p; }
  D.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // —— camera + rendering helpers ——
  const cam = new THREE.PerspectiveCamera(36, W / H, .1, 6000), camB = cam.clone();
  const fovFor = (v, h) => vert ? v : h;
  // —— the shot list: [start, end, world, setup(t, u, cam)] ——
  const T = {}; for (const k in ln) T[k] = ln[k];
  const S1e = T.L01c.e + 1.4, S2 = { map0: S1e - 1.0, port0: T.L02a.e - .3, route0: T.L02b.e + .5 }, S3 = { sea0: T.L03a.t + T.L03a.d * .72 }, S4 = { hold0: T.L03b.e + 1.0, desk0: T.L04a.e + .55 }, S5 = { a0: T.L05a.t - .9, b0: T.L05b.t - .5 }, S6 = { s0: T.L05c.e + 1.0 };
  // long lines are shown in two parts (max 2–3 lines on screen), split at the comma nearest the middle, timed by length
  function subPart(L, t) { const s = L.sub; if (s.length <= 95) return s; let best = -1;
    for (let i = s.indexOf(','); i >= 0; i = s.indexOf(',', i + 1)) if (best < 0 || Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2)) best = i;
    if (best < 0) return s; const a = s.slice(0, best + 1), b = s.slice(best + 2); return t < L.t + L.d * (a.length / s.length) ? a : b; }
  const SHOTS = [];
  const shot = (a, b, world, fn) => SHOTS.push({ a, b, world, fn });
  // S01 — the empty ship: from the waves to the rail, along the deck, then the crane up to the top view and the title
  shot(0, S1e, 'sea', (t) => { const st = SEA.st; st.mcX = t * 1.2; st.mcHeading = 0; st.dgPos.set(-900, 0, -900); st.boatPos = null; st.yawl = null; st.cutZ = 50; st.vapour = 0; st.holdLight = 0; st.fog = [60, 700]; st.wind = .8;
    const X = st.mcX, k = [[0, [70, 1.0, 46, 6, 4, 0]], [4.2, [34, 1.8, 24, 2, 4.4, -1]], [T.L01b.t + .8, [9, 4.2, 9.5, -1, 2.6, -1]], [T.L01c.t + 1.2, [-6, 5.0, 7, -7, 2.2, 0]], [T.L01c.e, [-2, 30, 8, 0, 0, 0]], [S1e, [0, 85, 1.5, 0, 0, 0]]];
    const c = keys(k, t); cam.position.set(X + c[0], c[1], c[2]); { const ku = ez((t - (T.L01c.e - 1.6)) / 1.4); cam.up.set(-ku, 1 - ku, 0).normalize(); }   /* the 'up' turns smoothly as the crane reaches the top view (no sudden roll) */ cam.lookAt(X + c[3], c[4], c[5]); cam.fov = fovFor(38, 30);
    FN.U.focus.value = 30; FN.U.aperture.value = 0; });
  // S02a — ocean → map: top view over the encounter point, zoom out to the Atlantic, glide to New York
  shot(S2.map0, S2.port0 + .6, 'map', (t) => { const u = (t - S2.map0) / (S2.port0 - S2.map0);
    const c = keys([[0, { lon: PL.encounter.lon, lat: PL.encounter.lat, d: 35, tilt: 0 }], [.45, { lon: -38, lat: 39, d: 6200, tilt: 12 }], [1, { lon: -73.6, lat: 40.4, d: 900, tilt: 30 }]].map(([a, o]) => [a, [o.lon, o.lat, Math.log(o.d), o.tilt]]), u);
    geoCamera(MAP.F, cam, { lon: c[0], lat: c[1], d: Math.exp(c[2]), tilt: c[3], heading: 0 }); cam.near = Math.exp(c[2]) * .01; cam.far = Math.exp(c[2]) * 8 + 9000; cam.fov = fovFor(32, 26);
    for (const r of Object.values(MAP.routes)) r.mesh.material.uniforms.prog.value = 0; token.root.visible = false; setMarkers({ newyork: win(t, T.L02a.t + .6, 1e9), genova: win(t, T.L02a.t + 1.6, 1e9) }); });
  // S02b — New York, November 1872 (illustrative): the people aboard; slow dolly along the ship
  shot(S2.port0, S2.route0 + .6, 'port', (t) => { const u = (t - S2.port0) / (S2.route0 - S2.port0); const c = keys([[0, [-34, 22, -40, -2, 2.5, 6]], [.15, [-15.6, 5.3, 2.2, -12.4, 2.0, 2.5]], [.45, [-15.4, 5.6, 3.5, -12.2, 2.0, 2.6]], [.56, [-14.2, 4.6, 1.6, -6, 2.8, 3.2]], [.75, [-3.5, 5.0, 1.2, 6, 2.2, 3.6]], [1, [2, 5.0, 1.2, 9, 2.2, 3.6]]], u);
    cam.position.set(c[0], c[1], c[2]); cam.up.set(0, 1, 0); cam.lookAt(c[3], c[4], c[5]); cam.fov = fovFor(40, 30); PORT.MC.root.position.x = Math.max(0, (t - T.L02b.e + .5)) * -1.2; FN.U.aperture.value = .00012; FN.U.focus.value = 30; });
  // S02c / S03 map — the voyage: indicative route, the last log entry (25 Nov), the undocumented drift, the Dei Gratia, the encounter
  shot(S2.route0, S3.sea0 + .6, 'map', (t) => { const u = (t - S2.route0) / (S3.sea0 - S2.route0);
    const c = keys([[0, [-73.6, 40.4, Math.log(900), 30]], [.35, [-48, 39, Math.log(5200), 18]], [.62, [-25, 37.8, Math.log(2400), 22]], [.86, [-19, 38.2, Math.log(900), 30]], [1, [PL.encounter.lon, PL.encounter.lat, Math.log(120), 52]]], u);
    geoCamera(MAP.F, cam, { lon: c[0], lat: c[1], d: Math.exp(c[2]), tilt: c[3], heading: 0 }); cam.near = Math.exp(c[2]) * .01; cam.far = Math.exp(c[2]) * 8 + 9000; cam.fov = fovFor(32, 26);
    const R = MAP.routes; R.mc.mesh.material.uniforms.prog.value = ez(u / .4); R.drift.mesh.material.uniforms.prog.value = ez((u - .5) / .18); R.dg.mesh.material.uniforms.prog.value = ez((u - .62) / .22); R.dest.mesh.material.uniforms.prog.value = 0;
    for (const r of Object.values(R)) r.mesh.material.uniforms.scale.value = Math.exp(c[2]) / 1500;
    // the token: rides the route, then waits at the encounter point and grows into the camera's field
    const tp = u < .4 ? MAP.along('mc', ez(u / .4)) : u < .68 ? MAP.along('drift', ez((u - .5) / .18)) : MAP.along('drift', 1); token.root.visible = !Q.get("notoken"); token.root.position.copy(tp.p); const up = tp.p.clone().sub(MAP.F.center).normalize();
    token.root.up.copy(up); token.root.lookAt(tp.p.clone().add(tp.dir)); token.root.rotateY(-Math.PI / 2); token.root.scale.setScalar(.03 * Math.exp(c[2]) / SHIP_DIM.L * (1 + 2.5 * ez((u - .86) / .14)));   /* model in metres, map in km: token ≈ 1.2 % of the camera distance, growing in the final dive */
    setMarkers({ newyork: 1, genova: 1 - ez((u - .1) / .2), slate: win(u, .38, 2, .06), encounter: win(u, .66, 2, .06), gibraltar: 0 }); });
  // S03 sea — the Dei Gratia closes in; her boat (Deveau, Wright, Johnson) rows across; the camera crosses the empty deck to the fore hatch
  shot(S3.sea0, S4.hold0 + .3, 'sea', (t) => { const st = SEA.st, u = (t - S3.sea0) / (S4.hold0 - S3.sea0); st.mcX = 300 + t * .6; st.mcHeading = 0; st.yawl = null; st.cutZ = 50; st.vapour = 0; st.fog = [80, 900]; st.wind = .8;
    const X = st.mcX; st.dgPos.set(X - 120 + u * 70, 0, -70 + u * 30); st.dgHeading = .25;
    const bu = ez((t - T.L03b.t + .6) / (T.L03b.d + .8)); st.boatPos = t > T.L03b.t - 1.2 ? V(lerp(st.dgPos.x + 14, X - 2, bu), 0, lerp(st.dgPos.z + 10, -9.5, bu)) : null; st.boatHeading = Math.atan2(-((-9.5) - (st.dgPos.z + 10)), (X - 2) - (st.dgPos.x + 14)); st.row = t * 2.6;
    // A (u < .46): wide — the Dei Gratia closes in, her boat is lowered. CUT (parallel action) → B: the camera follows the
    // boat across to the Mary Celeste, then rises over her port rail and travels along the empty deck to the fore hatch.
    let c; if (u < .46) c = keys([[0, [45, 7, 58, -50, 7, -40]], [.46, [26, 3.6, 36, -30, 3, -25]]], u);
    else { const bp = st.boatPos ? [st.boatPos.x - X, st.boatPos.z] : [-2, -9.5], follow = [bp[0] - 7.5, 2.1, bp[1] - 5.5, bp[0] * .35, 2.0, bp[1] * .35];
      c = u < .74 ? follow : keys([[.74, follow], [.86, [-1, 4.8, -7.5, 4, 2.4, 0]], [.93, [3.5, 6.4, -2.2, 10, 1.8, 0]], [1, [10.4, 5.6, .3, 10.3, 0, .2]]], u); }
    cam.position.set(X + c[0], c[1], c[2]); cam.up.set(0, 1, 0); cam.lookAt(X + c[3], c[4], c[5]); cam.fov = fovFor(40, 32); FN.U.aperture.value = 0; });
  // S04 hold — down through the open fore hatch; then the section opens and the camera pulls out to show the cargo and the water
  shot(S4.hold0, S4.desk0 + .4, 'sea', (t) => { const st = SEA.st, u = (t - S4.hold0) / (S4.desk0 - S4.hold0); st.mcX = 300 + t * .6; st.boatPos = null; st.holdLight = 1 - ez((u - .45) / .2); st.wind = .8; st.fog = [80, 900];
    st.cutZ = lerp(50, 0, ez((u - .22) / .18)); const X = st.mcX;
    const c = keys([[0, [10.4, 5.6, .3, 10.3, 0, .2]], [.2, [10.3, 1.05, .1, 5.5, -.5, -1.2]], [.4, [10.3, 1.05, .1, 5.5, -.5, -1.2]], [.62, [3, 1.2, 20, 0, -.8, 0]], [.86, [-1, 2.5, 5.5, -2, -1.2, -.6]], [.93, [-1.2, 2.1, 3.1, -1.4, -1.2, -.6]], [1, [-1.2, 1.8, 2.9, -1.2, -1.3, -.6]]   /* stays above the waves until it is inside the hull footprint (no dive through the sea surface) */], u);
    cam.position.set(X + c[0], c[1], c[2]); cam.up.set(0, 1, 0); cam.lookAt(X + c[3], c[4], c[5]); cam.fov = fovFor(44, 36); FN.U.aperture.value = u > .86 ? .002 : 0; FN.U.focus.value = 2.2; });
  // S04 desk — match cut: the barrel becomes a photograph; the evidence board builds card by card
  shot(S4.desk0, S5.a0 + .6, 'desk', (t) => { const u = (t - S4.desk0) / (S5.a0 - S4.desk0);
    const c = keys([[0, [-.27, .34, -.33, -.27, 0, -.36]], [.12, [-.2, .9, -.05, -.1, 0, -.12]], [.8, [0, 1.35, .38, 0, 0, .05]], [.9, [-.26, 1.75, .42, -.18, 0, .0]], [1, [-.28, 1.6, .3, -.2, 0, -.02]]], u);
    cam.position.set(c[0], c[1], c[2]); cam.up.set(0, 1, 0); cam.lookAt(c[3], c[4], c[5]); cam.fov = fovFor(40, 30); deskState(t); FN.U.aperture.value = 0; });
  // S05 — the folder opens on two hypotheses; each photograph becomes its reconstruction
  shot(S5.a0, S5.b0 + .2, 'sea', (t) => { const st = SEA.st, u = (t - S5.a0) / (S5.b0 - S5.a0); st.mcX = 300 + t * .6; st.cutZ = 0; st.vapour = ez(u * 3); st.holdLight = 0; st.wind = .8; st.fog = [80, 900]; st.boatPos = null; const X = st.mcX;
    const c = keys([[0, [3, 2.8, 10.5, -.5, -.3, 0]], [1, [-3.5, 3.2, 12, -1.5, -.1, 0]]], u); cam.position.set(X + c[0], c[1], c[2]); cam.up.set(0, 1, 0); cam.lookAt(X + c[3], c[4], c[5]); cam.fov = fovFor(44, 34); });
  shot(S5.b0, S6.s0 + .2, 'sea', (t) => { const st = SEA.st, u = (t - S5.b0) / (S6.s0 - S5.b0); st.mcX = 300 + t * .6; st.cutZ = +(Q.get('cutb') || .9); st.vapour = 0; st.holdLight = 0; st.wind = 1.2; st.fog = [70, 700]; const X = st.mcX;
    const c = keys([[0, [1.0, 6.2, 6.4, -3.6, .8, .2]], [1, [-6.5, 5.6, 7.2, -3.6, .6, .2]]], u); cam.position.set(X + c[0], c[1], c[2]); cam.up.set(0, 1, 0); cam.lookAt(X + c[3], c[4], c[5]); cam.fov = fovFor(40, 32); });
  // S06 — the yawl alone (hypothesis), the camera pulls away; fog; the ship fades into it; CASO IRRISOLTO
  const S6f = T.L06b.e + .8, s6 = (t) => { const st = SEA.st; st.mcX = 300 + t * .6; st.cutZ = 50; st.vapour = 0; st.holdLight = 0; st.boatPos = null; st.wind = .7;
    const fogK = ez((t - T.L06c.t + 1) / 5); st.fog = [lerp(50, 8, fogK), lerp(520, 140, fogK)]; return st; };
  shot(S6.s0, S6f + .9, 'sea', (t) => { const st = s6(t), yx = st.mcX + 900; st.yawl = { x: yx, z: 400, h: 2.2 };   // the yawl alone (hypothesis), camera cranes away
    const c = keys([[S6.s0, [yx + 8, 2.2, 412, yx, .4, 400]], [S6f, [yx + 60, 70, 470, yx, 0, 400]], [S6f + .9, [yx + 66, 78, 476, yx, 0, 400]]], t); cam.position.set(c[0], c[1], c[2]); cam.up.set(0, 1, 0); cam.lookAt(c[3], c[4], c[5]); cam.fov = fovFor(38, 30); });
  shot(S6f, END, 'sea', (t) => { const st = s6(t); st.yawl = null;   // fog wipe → the empty ship, fading into the fog; CASO IRRISOLTO
    const c = keys([[S6f - .9, [st.mcX - 36, 5.8, 55, st.mcX, 5, 0]], [S6f, [st.mcX - 40, 6, 60, st.mcX, 5, 0]], [END, [st.mcX - 70, 8, 95, st.mcX, 6, 0]]], t); cam.position.set(c[0], c[1], c[2]); cam.up.set(0, 1, 0); cam.lookAt(c[3], c[4], c[5]); cam.fov = fovFor(38, 30); });
  // transitions between consecutive shots: [time, duration, type, maskCentre]
  const TR = [[S2.map0, 1.0, 'dissolve'], [S2.port0, .8, 'dissolve'], [S2.route0, .8, 'dissolve'], [S3.sea0, .9, 'dissolve'], [S4.hold0, .3, 'cut'], [S4.desk0, .45, 'iris'], [S5.a0, .9, 'iris'], [S5.b0, .6, 'dissolve'], [S6.s0, 1.1, 'dissolve'], [T.L06b.e + .8, 1.6, 'fog']];
  function setMarkers(on) { const d = cam.position.distanceTo(MAP.F.toLocal(PL.encounter.lon, PL.encounter.lat, 0)); for (const [id, m] of Object.entries(MAP.markers)) { const u = on[id] ?? 0; m.g.visible = u > 0; m.ring.material.opacity = u; m.dot.scale.setScalar(.35 + .65 * u); m.g.scale.setScalar(Math.min(m.r, .006 * Math.max(d, 50))); } }   // screen-constant size
  // —— desk choreography: each evidence card arrives with its own transition ——
  const deskT = { cargo: T.L04a.e - .3, food: T.L04b.t + .2, boat: T.L04c.t + .1, instr: T.L04c.t + 1.3, water: T.L04c.t + 2.5, pump: T.L04c.t + 3.5 };   // all on the desk before the folder arrives
  function deskState(t) {
    const set = (c, p, r, y = 0) => { c.position.copy(p); c.position.y += y; c.rotation.set(0, r, 0); };
    for (const [id, t0] of Object.entries(deskT)) { const c = cards[id], h = c.userData.home, u = ez3((t - t0) / .5);
      if (t < t0) { c.visible = false; pins[id].visible = false; continue; } c.visible = true;
      if (id === 'cargo') set(c, h.pos.clone().add(V((1 - u) * .7, 0, 0)), h.rot);                                   // slides in from the edge
      else if (id === 'food') set(c, h.pos.clone().add(V((1 - u) * -1.0, 0, 0)), h.rot + (1 - u) * .6, (1 - u) * .35);   // drops in from the left edge                                         // drops and settles
      else if (id === 'boat') { set(c, h.pos, h.rot); c.rotation.z = (1 - u) * Math.PI; c.position.y += Math.sin(u * Math.PI) * .06; }   // flips over
      else if (id === 'instr') set(c, h.pos.clone().add(V(0, 0, (1 - u) * .5)), h.rot);                                   // pushed up from below
      else if (id === 'water') { set(c, h.pos.clone().add(V(0, 0, (1 - u) * 1.1)), h.rot - (1 - u) * .2); }   // slides up from the bottom edge
      else set(c, h.pos.clone().add(V((1 - u) * 1.4, 0, (1 - u) * .3)), h.rot + (1 - u) * .3);   // slides in from beyond the frame edge
      pins[id].visible = t > t0 + .45; pins[id].position.copy(h.pos).add(V(0, .012, -.13)); }
    // red threads from the ship photo to each pinned card (drawn as they arrive)
    for (const [id, t0] of Object.entries(deskT)) { if (!threads[id] && t > t0 + .55) { const th = makeThread(V(0, .012, -.02), cards[id].userData.home.pos.clone().add(V(0, .012, -.13))); D.scene.add(th); threads[id] = th; } if (threads[id]) threads[id].visible = t > t0 + .55; }
    // highlighter on the water figure, typed lines on the instruments card are part of the card art
    const fu = ez((t - (S5.a0 - 1.25)) / 1.25);   /* the cover opens over 1.25 s (a slower sweep: no flash) */ const fin = ez3((t - (S5.a0 - 2.15)) / .9); folder.visible = fin > 0; folder.position.x = .02 + (1 - fin) * .9; folder.rotation.y = (1 - fin) * -.25; folder.userData.pivot.rotation.z = Math.PI * .97 * fu;   /* slides in from the edge of the desk, then opens */ hypA.visible = hypB.visible = fu > .6;
  }
  // photo prints: render the reconstruction once into each print (they are illustrations of the 3D world)
  function bakePhotos() {
    const pc = new THREE.PerspectiveCamera(34, 4 / 3, .1, 3000), st = SEA.st, X = 300;
    // cameras are given in the SHIP's frame (the hull heaves and pitches: world coordinates taken from another moment can
    // end up under the water cap), so each print shows exactly the composition of the shot it is cut from
    const shotP = (rt, pos, look, setup, local = true) => { setup(); SEA.update(20, pc); const R = SEA.MC.root; R.updateMatrixWorld(true);
      pc.position.copy(local ? R.localToWorld(pos.clone()) : pos); pc.lookAt(local ? R.localToWorld(look.clone()) : look); pc.updateMatrixWorld(); SEA.update(20, pc); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(SEA.scene, pc); };
    shotP(RT.ship, V(X + 40, 8, 34), V(X, 6, 0), () => { st.mcX = X; st.cutZ = 50; st.vapour = 0; st.boatPos = null; st.yawl = null; st.holdLight = 0; }, false);
    shotP(RT.barrel, V(-1.2, 1.8, 2.9), V(-1.2, -1.3, -.6), () => { st.mcX = X; st.cutZ = 0; st.holdLight = 1; });   // (hold lamp on: a print needs exposure) = last frame of the hold shot (match cut)
    shotP(RT.chocks, V(6, 5, 5), V(2.7, 1.8, 0), () => { st.cutZ = 50; });
    shotP(RT.hold, V(2, .6, 13), V(0, -.8, 0), () => { st.cutZ = 0; st.vapour = 1; });
    shotP(RT.pump, V(1.0, 6.2, 6.4), V(-3.6, .8, .2), () => { st.cutZ = +(Q.get('cutb') || .9); st.vapour = 0; });   // = the hypothesis B shot
    renderer.setRenderTarget(null);
  }
  bakePhotos();
  // —— render ——
  const shotAt = t => { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.a) s = x; return s; };
  const worldScene = w => w === 'sea' ? SEA.scene : w === 'map' ? mapScene : w === 'port' ? PORT.scene : D.scene;
  function renderShot(s, t, target) { cam.near = s.world === 'desk' ? .01 : .1; cam.far = 6000; FN.U.aperture.value = 0; s.fn(t); cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); FN.U.near.value = cam.near; FN.U.far.value = cam.far;
    if (s.world === 'sea') SEA.update(t, cam); if (s.world === 'port') PORT.update(t); if (s.world === 'desk') deskState(t);
    FN.renderScene(worldScene(s.world), cam, target); }
  function draw(t) {
    // transition in progress?
    const tr = TR.find(([a, d]) => t >= a - d / 2 && t < a + d / 2);
    const cur = shotAt(t); FN.U.mode.value = 0; FN.U.blend.value = 0; FN.U.lift.value.set(0, 0, 0);
    if (tr && tr[2] !== 'cut') { const [a, d, type] = tr, u = ez((t - (a - d / 2)) / d), prev = [...SHOTS].reverse().find(x => x.a < a - 1e-3 && x !== shotAt(a + 1e-3)) || cur, next = shotAt(a + 1e-3);
      renderShot(next, t, FN.B); const nb = { ap: FN.U.aperture.value, f: FN.U.focus.value }; renderShot(prev, t, FN.A);
      FN.U.blend.value = u; FN.U.mode.value = type === 'iris' ? 1 : type === 'fog' ? 2 : 0; if (type === 'iris') { FN.U.maskC.value.set(.5, .52); FN.U.maskR.value = u * 1.2; }
      if (u > .5) { FN.U.aperture.value = nb.ap; FN.U.focus.value = nb.f; } }
    else renderShot(cur, t, FN.A);
    FN.present();
    drawOverlay(t);
  }
  // —— overlay: subtitles, status badges, labels, title, end card ——
  function drawOverlay(t) {
    OV.clear(); const s = shotAt(t);
    const L = Object.values(ln).find(l => t >= l.t - .1 && t < l.e + .25); if (L && t < END - 3.2) OV.subtitle(subPart(L, t).replace(/(1\.701|7 novembre 1872|4 dicembre|dieci persone|Dei Gratia|IPOTESI)/g, '*$1*'), win(t, L.t - .1, L.e + .25, .15, .2));
    // in-scene title over the open water of the top view
    OV.title('MARY CELESTE', '1872', win(t, T.L01c.e - .2, S1e - .2, .8, .5), (vert ? 90 : 160) * OV.k, (vert ? 1250 : 840) * OV.k, vert ? 120 : 130);
    if (s.world === 'map') { const pj = (k, alt = 1) => MAP.F.toLocal(PL[k].lon, PL[k].lat, alt);
      OV.mapLabel(cam, pj('newyork'), 'NEW YORK', win(t, T.L02a.t + .6, S3.sea0)); OV.mapLabel(cam, pj('genova'), 'GENOVA · DESTINAZIONE', win(t, T.L02a.t + 1.6, S2.route0 + 3));
      OV.mapLabel(cam, pj('slate'), '25 NOV · ULTIMA ANNOTAZIONE', win(t, S2.route0 + (S3.sea0 - S2.route0) * .4, S3.sea0 - .6), { mono: true, size: 22, dy: 28 });
      OV.mapLabel(cam, pj('encounter'), '4 DIC 1872 · 38°20′N 17°15′W', win(t, S2.route0 + (S3.sea0 - S2.route0) * .68, S3.sea0 + .2), { mono: true, size: 22, color: PAL.beige });
      OV.badge('TRATTEGGIO = INDICATIVO · PUNTINI ROSSI = IGNOTO', 'ill', win(t, S2.route0 + 1, S3.sea0 - .3)); }
    OV.stamp('7 NOVEMBRE 1872', 'NEW YORK → GENOVA', win(t, T.L02a.t + .2, T.L02a.e + .6));
    if (s.world === 'port') { OV.badge('RICOSTRUZIONE ILLUSTRATIVA · NEW YORK, NOV 1872', 'ill', win(t, S2.port0 + .3, S2.route0)); const f = PORT.figs, wp = i => f[i].head.getWorldPosition(new THREE.Vector3());
      OV.pinLabel(cam, wp(0), 'BENJAMIN BRIGGS', 'capitano', win(t, T.L02b.t + .6, S2.route0), -1); OV.pinLabel(cam, wp(1), 'SARAH BRIGGS', 'moglie', win(t, T.L02b.t + 1.6, S2.route0), 1);
      OV.pinLabel(cam, wp(2), 'SOPHIA · 2 ANNI', 'figlia', win(t, T.L02b.t + 2.4, S2.route0), 1); OV.pinLabel(cam, wp(6), '7 MEMBRI D\'EQUIPAGGIO', '', win(t, T.L02b.t + 3.4, S2.route0), 1); }
    OV.stamp('4 DICEMBRE 1872', 'TRA LE AZZORRE E IL PORTOGALLO', win(t, T.L03a.t + .3, T.L03a.e));
    if (s.world === 'sea' && t > S3.sea0 && t < S4.desk0) { OV.badge('RICOSTRUZIONE ILLUSTRATIVA · VELE COME DESCRITTE AL RITROVAMENTO', 'ill', win(t, S3.sea0 + .4, S4.hold0)); OV.badge('INTERNI: RICOSTRUZIONE ILLUSTRATIVA', 'ill', win(t, S4.hold0 + .3, S4.desk0)); }
    if (s.world === 'sea' && t > S4.hold0) OV.pinLabel(cam, SEA.MC.root.localToWorld(V(-6, -1.6, 0)), '1.701 BARILI', 'carico documentato', win(t, T.L04a.t + .3, S4.desk0), 1, PAL.beige);
    if (s.world === 'sea' && t > S4.hold0 + (S4.desk0 - S4.hold0) * .5) OV.pinLabel(cam, SEA.MC.root.localToWorld(V(3, -2.1, 1.5)), '~1 m D\'ACQUA', 'testimonianza', win(t, T.L04a.t + 1.4, S4.desk0), -1);
    if (t > S5.a0 && t < S6.s0) { OV.badge('IPOTESI — NON CONFERMATA', 'hyp', win(t, S5.a0 + .5, S6.s0)); OV.stamp(t < S5.b0 ? 'IPOTESI A · VAPORI D\'ALCOL' : 'IPOTESI B · POMPE, MARE, CRONOMETRO', t < S5.b0 ? 'visualizzazione illustrativa, non un evento accertato' : 'la pompa fuori uso è una testimonianza; il resto è ipotesi', win(t, t < S5.b0 ? S5.a0 + .6 : S5.b0 + .4, t < S5.b0 ? S5.b0 : S6.s0)); }
    if (s.world === 'sea' && t > S5.b0 && t < S6.s0) { OV.pinLabel(cam, SEA.MC.root.localToWorld(V(-3.6, 2.6, .9)), 'POMPA FUORI USO', 'testimonianza', win(t, T.L05b.t + 1.6, S6.s0), 1, PAL.beige); OV.pinLabel(cam, SEA.MC.root.localToWorld(V(-4.6, -1.7, .9)), 'ACQUA NELLA STIVA', 'testimonianza · ~1 m', win(t, T.L05c.t, S6.s0), -1); }
    if (t > S6.s0) { OV.badge('IPOTESI — NON CONFERMATA · LA LANCIA NON FU MAI RITROVATA', 'hyp', win(t, S6.s0 + .4, T.L06b.e + .8)); }
    OV.endCard(win(t, END - 3.0, END + 5, .9, .1));
    OV.source(vert ? 'Fonti: Fay 1942; atti di Gibilterra 1872–73; Smithsonian 2007; RMG · mappe: Natural Earth' : 'Fonti: Fay 1942; atti di Gibilterra 1872–73; Smithsonian 2007; Royal Museums Greenwich · cartografia: Natural Earth (pubblico dominio)', win(t, END - 3.0, END + 5, .9, .1));
  }
  draw(0);
  // —— sound events (for the score and the effects), straight from the timeline ——
  const EV = [{ t: 0, s: 'scene', name: 'S01' }, { t: S2.map0, s: 'scene', name: 'S02' }, { t: S3.sea0, s: 'scene', name: 'S03' }, { t: S4.hold0, s: 'scene', name: 'S04' }, { t: S5.a0, s: 'scene', name: 'S05' }, { t: S6.s0, s: 'scene', name: 'S06' }, { t: END - 3.0, s: 'endcard' },
    { t: S2.map0, s: 'map_in' }, { t: S2.port0, s: 'port_in' }, { t: S2.route0, s: 'map_in' }, { t: S3.sea0, s: 'sea_in' }, { t: S4.hold0, s: 'hatch' }, { t: S4.hold0 + (S4.desk0 - S4.hold0) * .3, s: 'section' }, { t: S4.desk0, s: 'photo' },
    ...Object.entries(deskT).map(([id, t]) => ({ t, s: 'card', id })), { t: S5.a0 - 1.25, s: 'folder' }, { t: S5.b0, s: 'pump' }, { t: T.L06b.e + .8, s: 'fog' }];
  for (const L of LINES) EV.push({ t: ln[L.id].t, s: 'line', id: L.id, d: ln[L.id].d });
  if (SEA.st) for (let t = T.L03b.t - 1.2; t < T.L03b.e + 1; t += Math.PI * 2 / 2.6) EV.push({ t: +t.toFixed(3), s: 'oar' });
  EV.sort((a, b) => a.t - b.t);
  window.DBG = { token, cam, MAP }; window.DUR = END; window.render = draw; window.EV = EV; window.READY = true; window.TIMING = { ln, END, S1e, S2, S3, S4, S5, S6 };
  window.QA_FIG = () => ({ });
}
