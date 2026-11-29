// worldShots.js — everything that happens in the geographic world: camera tracks, island history state, props
// (wealth symbols, mine machines, ship, birds, fishing boats), the cross-section, and the anchors the overlay labels.
import * as THREE from 'three';
import { geoCamera, R } from '../engine/geo.js';
import { track, ss, lerp, clamp, inOut, outBack } from '../engine/anim.js';
import { makeExcavator, makeTruck, makeShip, makeCar, makeCash, makeCoin, makeBird, makeCantilever, M } from '../engine/props.js';
import { mkCanvas, canvasTex } from '../engine/paperSet.js';
import { K } from './story.js';

const D2R = Math.PI / 180;
export function makeWorldShots(world) {
  const { F, island: I, scene } = world;
  const lon0 = F.lon0, lat0 = F.lat0, cosl = Math.cos(lat0 * D2R);
  const ll = (x, z) => ({ lon: lon0 + x / (R * cosl) / D2R, lat: lat0 - z / R / D2R });   // island km → lon/lat
  const gy = (x, z) => Math.max(0, I.heightKm(x, z));
  const [msx, msz] = I.mineStart;
  // west coast at the mine's latitude (cantilever site): first land cell scanning from the west
  let cx = -4; while (cx < 0 && I.sdAt(cx, msz) < 0) cx += .005; const coastX = cx;
  // ---------------------------------------------------------------- props
  const S = (o, s) => { o.group.scale.setScalar(s / 1000); scene.add(o.group); return o; };   // metres × s → km
  const exc = S(makeExcavator(), 6), truck = S(makeTruck(), 6), cant = S(makeCantilever({ length: 90 }), 3), ship = S(makeShip(), 3);
  const boats = [0, 1, 2].map(() => S(makeShip({ hull: 0x6e2f2a, deck: 0x2f3a44 }), .9));
  const birds = Array.from({ length: 14 }, () => S(makeBird(), 30));
  const cars = [0xc8262b, 0xf0b62e, 0x2a6fd1].map(c => S(makeCar({ color: c }), 70));
  const cash = [0, 1, 2, 3].map(() => S(makeCash({ notes: 9 }), 110));
  const coins = Array.from({ length: 10 }, () => S(makeCoin(), 120));
  // cross-section wall along z = zc, across the plateau
  const zc = .15, wx0 = -2.75, wx1 = 2.75, NW = 220;
  const [wc, wg] = mkCanvas(2048, 512); const wTex = canvasTex(wc);
  const wallGeo = new THREE.PlaneGeometry(wx1 - wx0, 1, NW, 1); const wp = wallGeo.attributes.position;
  const wallBottom = -.12;
  for (let i = 0; i <= NW; i++) { const x = wx0 + (wx1 - wx0) * i / NW, top = Math.max(-.002, I.heightKm(x, zc));
    wp.setXYZ(i, x, top, zc); wp.setXYZ(i + NW + 1, x, wallBottom, zc); }
  wallGeo.computeVertexNormals();
  const wall = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({ map: wTex, roughness: .95, side: THREE.DoubleSide })); wall.visible = false; scene.add(wall);
  // strata drawing (simplified, not to scale): limestone with pinnacles, phosphate filling between them up to a level
  function drawWall(layer) {
    wg.fillStyle = '#d8d0bd'; wg.fillRect(0, 0, 2048, 512);
    for (let i = 0; i < 900; i++) { wg.fillStyle = `rgba(120,110,95,${.15 + .2 * ((i * 37) % 10) / 10})`; wg.beginPath(); wg.arc((i * 733) % 2048, 120 + (i * 389) % 392, 2 + (i % 5), 0, 7); wg.fill(); }
    // phosphate (tan-brown) fills from the top down to depth `layer` (0…1), between limestone pinnacles
    const depth = 40 + 190 * layer;
    wg.fillStyle = '#9c7a52'; wg.beginPath(); wg.moveTo(0, 0);
    for (let x = 0; x <= 2048; x += 16) { const pin = Math.pow(Math.abs(Math.sin(x * .021) * Math.sin(x * .0067 + 1)), 1.5); wg.lineTo(x, Math.max(10, depth - pin * 150)); }
    wg.lineTo(2048, 0); wg.closePath(); wg.fill();
    wg.fillStyle = 'rgba(70,50,30,.35)'; for (let i = 0; i < 400; i++) { const x = (i * 557) % 2048, y = (i * 211) % Math.max(12, depth - 20); wg.fillRect(x, y, 6, 3); }
    wg.fillStyle = '#5b4a33'; wg.fillRect(0, 0, 2048, 10);
    wTex.needsUpdate = true;
  }
  drawWall(0);
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);   // keeps z < constant (removes the camera side)
  const clipped = [I.terrain.material, ...I.group.children.filter(c => c.isInstancedMesh).map(c => c.material)];
  // ---------------------------------------------------------------- cameras (keys in island km or lon/lat)
  const NAU = ll(0, 0);
  const isl = (t, x, z, d, tilt, heading, extra = {}) => ({ t, ...ll(x, z), d, tilt, heading, ...extra });
  const KEYS = [
    // S01 wealth orbit (fast) then pull back off the planet
    isl(0, 0, 0, 7.5, 58, -20), isl(2.6, 0, 0, 6.2, 56, 70), isl(5.2, 0, 0, 7.0, 52, 160),
    { t: 7.2, lon: 166.5, lat: -1.5, d: 700, tilt: 25, heading: 270 }, { t: 9.6, lon: 156, lat: -14, d: 15500, tilt: 0, heading: 360, stop: true },
    // S02 dive to Nauru, the island rises, the camera comes down to the coast
    { t: 10.4, lon: 160, lat: -10, d: 13000, tilt: 0, heading: 360 }, { t: 12.4, ...NAU, d: 260, tilt: 8, heading: 360 },
    isl(13.8, 0, 0, 13, 22, 360), isl(15.4, .8, .2, 5.0, 46, 380),
    // S03 low tropical shot on the east coast, time-lapse lift, the section
    isl(15.8, 2.2, .55, 1.6, 70, 410, { stop: true }), isl(18.0, 2.0, .45, 1.15, 73, 440), isl(19.3, .4, .3, 3.2, 55, 370, { alt: 0 }), isl(20.6, -.3, zc, 1.6, 78, 360, { alt: .03 }), isl(22.0, -.3, zc, .75, 86, 360, { alt: .03 }), isl(22.75, -.3, zc, .5, 88, 360, { alt: .03, stop: true }),
  ];
  const KEYS2 = [   // S04 mine → ship → route
    isl(29.0, msx + .05, msz - .02, .42, 64, 300), isl(31.0, msx - .05, msz, .55, 62, 290),
    isl(33.2, coastX + .05, msz, .8, 66, 335), isl(35.0, coastX - .45, msz + .15, 1.4, 60, 250),
    { t: 36.6, lon: 162, lat: -9, d: 2600, tilt: 20, heading: 225 }, { t: 38.6, lon: 158, lat: -16, d: 7600, tilt: 0, heading: 360, stop: true },
  ];
  const KEYS3 = [   // S06 the depletion time-lapse, matched to the desk model at the cut
    isl(52.7, 0, 0, 8.2, 52, 360, { stop: true }), isl(57.5, 0, 0, 6.4, 54, 395), isl(64.3, -.2, 0, 4.6, 58, 430),
  ];
  const KEYS4 = [   // S07 slow golden orbit, then back to the Earth
    isl(70.0, .2, 0, 5.2, 60, 60), isl(75.6, 0, 0, 4.6, 62, 120), isl(77.6, 0, 0, 60, 40, 170),
    { t: 79.6, lon: 164, lat: -4, d: 3500, tilt: 12, heading: 340 }, { t: 82.2, lon: 158, lat: -12, d: 17000, tilt: 0, heading: 360, stop: true }, { t: 84, lon: 157, lat: -12, d: 17600, tilt: 0, heading: 360 },
  ];
  const keysAt = t => t < 25 ? KEYS : t < 45 ? KEYS2 : t < 68 ? KEYS3 : KEYS4;
  // history mapping (fraction of the mining history ↔ years) — used for the year counter
  const yearOf = m => Math.round(1906 + m * 100);
  function state(t) {
    let mined = 0, built = 1, emerge = 1, regrow = null;
    if (t < 15) { mined = ss(K.scar[0], K.scar[1], t) * .92; if (t > 9) mined = .92; }
    if (t >= K.rewind[0] && t < 29) mined = .92 * (1 - ss(K.rewind[0], K.rewind[1], t));
    if (t >= 15 && t < 29) built = .12;
    emerge = t < 12.6 || t > 15 ? 1 : lerp(.03, 1, inOut((t - 12.6) / 1.8));
    if (t >= 29 && t < 45) { mined = lerp(.02, .34, ss(29, 38, t)); built = lerp(.25, .85, ss(29, 38, t)); }
    if (t >= 45) { mined = lerp(.36, 1, ss(54.0, 62.0, t)); built = 1; }
    if (t >= 70) { mined = 1; regrow = { x: .9, z: -.6, r: .55, p: ss(71, 75, t) }; }
    return { mined, built, emerge, regrow };
  }
  const tmp = new THREE.Vector3();
  function place(o, x, z, yaw = 0, lift = 0) { o.group.position.set(x, gy(x, z) + lift, z); o.group.rotation.set(0, yaw, 0); }
  function update(t, cam) {
    const st = state(t);
    I.setState(st);
    I.group.scale.y = st.emerge; I.group.position.y = (st.emerge - 1) * .04;
    // camera
    const k = track(keysAt(t), t);
    geoCamera(F, cam, k); cam.near = Math.max(.002, k.d * .02); cam.far = Math.max(50, k.d * 8 + 30000); cam.updateProjectionMatrix();
    const sh = Math.min(4.5, Math.max(.6, k.d * .55)); const ct = k.d < 30 ? { x: (k.lon - lon0) * D2R * R * cosl, z: -(k.lat - lat0) * D2R * R } : { x: 0, z: 0 };
    world.shadowOn(clamp(ct.x, -3, 3), clamp(ct.z, -3, 3), sh);
    // wealth symbols (S01): drop in, sit, sink into the ground as the scars open
    const wIn = ss(K.wealthIn[0], K.wealthIn[1], t), wOut = ss(K.wealthOut[0], K.wealthOut[1], t), wv = t < 8;
    const spots = [[-1.2, -.4], [.6, -1.1], [1.1, .7], [-.4, .9], [-1.6, .5], [.2, .1], [1.6, -.2]];
    cars.forEach((c, i) => { const [x, z] = spots[i]; c.group.visible = wv; place(c, x, z, i * 1.9, (1 - outBack(wIn)) * .5 - wOut * .3); c.group.scale.setScalar(.16 * Math.max(.001, 1 - wOut)); });
    cash.forEach((c, i) => { const [x, z] = spots[3 + i]; c.group.visible = wv; place(c, x, z, i, (1 - outBack(ss(.4 + i * .15, 1.6 + i * .15, t))) * .6 - wOut * .3); c.group.scale.setScalar(.22 * Math.max(.001, 1 - wOut)); });
    coins.forEach((c, i) => { const a = i / coins.length * Math.PI * 2, x = Math.cos(a) * 1.9, z = Math.sin(a) * 1.7; c.group.visible = wv; c.group.position.set(x, gy(x, z) + .03 + .25 * Math.max(0, 1 - ss(.3 + i * .08, 1.2 + i * .08, t)) - wOut * .2, z); c.group.rotation.set(Math.PI / 2 * .2, t * 2 + i, 0); c.group.scale.setScalar(.2 * Math.max(.001, 1 - wOut)); });
    // birds (S03): circling the plateau, flapping; many during the time-lapse
    const bv = t > 15.2 && t < 21; const nb = t < 18 ? 3 : 14;
    birds.forEach((b, i) => { b.group.visible = bv && i < nb; const a = t * (.35 + .05 * (i % 3)) + i * 1.7, r = .6 + .2 * (i % 4) + (i < 3 ? .8 : 0);
      const x = (i < 3 ? 1.6 : 0) + Math.cos(a) * r, z = (i < 3 ? .5 : 0) + Math.sin(a) * r * .8; b.group.position.set(x, .2 + .03 * Math.sin(t * 2 + i) + (i < 3 ? -.06 : 0), z); b.group.rotation.set(0, -a + Math.PI, Math.sin(a) * .2); b.flap(t * 9 + i); });
    // cross-section (S03): sweep the camera side away, show the strata wall, grow the phosphate layer
    const secOn = t >= K.section[0] && t < 23.5;
    if (secOn) { const u = inOut((t - K.section[0]) / (K.section[1] - K.section[0])); clip.constant = lerp(4.5, zc, u);   // keep z < constant
      clipped.forEach(m => { m.clippingPlanes = [clip]; }); wall.visible = u > .97; drawWall(ss(K.layer[0], K.layer[1], t)); }
    else { clipped.forEach(m => { m.clippingPlanes = []; }); wall.visible = false; }
    // mine machines (S04): excavator digs and loads the truck; the truck drives to the cantilever and tips
    const mv = t >= 29 && t < 45;
    for (const o of [exc, truck, cant, ship]) o.group.visible = mv || (o === cant && t >= 45);
    const ex = msx + .05, ez = msz + .04; place(exc, ex, ez, .6);
    const dig = (t - 29) % 2.4, ph = dig / 2.4;
    exc.pose({ yaw: ph < .5 ? 0 : lerp(0, 1.4, inOut((ph - .5) / .2)) * (ph < .85 ? 1 : 1 - inOut((ph - .85) / .15)), boomA: ph < .3 ? lerp(-.1, -.55, ph / .3) : lerp(-.55, .15, inOut((ph - .3) / .3)), stickA: ph < .3 ? lerp(-1.3, -.6, ph / .3) : -1.0, bucketA: ph < .3 ? -.2 : ph < .7 ? -1.4 : -.2, full: ph > .3 && ph < .8 ? 1 : 0 });
    // truck path: from the excavator to the cantilever base along the ground
    const p0 = [ex + .08, ez + .02], p1 = [coastX + .07, msz];
    const tu = ss(31.0, 33.6, t), tx = lerp(p0[0], p1[0], tu), tz = lerp(p0[1], p1[1], tu);
    place(truck, tx, tz, Math.atan2(-(p1[1] - p0[1]), p1[0] - p0[0]) + Math.PI);
    truck.pose({ tip: ss(33.7, 34.3, t) * (1 - ss(34.8, 35.3, t)), full: t < 34.1 ? 1 : 0, dist: tu * 600 });
    place(cant, coastX + .045, msz, Math.PI);
    const shipLoad = ss(33.9, 35.0, t), dep = ss(35.0, 38.6, t);
    const sx = coastX - .3 - dep * 9, sz = msz + .04 + dep * 3.5;
    ship.group.position.set(sx, -.0075 * 0, sz); ship.group.rotation.set(0, Math.PI + Math.atan2(3.5, 9) * dep, 0); ship.pose({ load: Math.max(.1, shipLoad) }); ship.group.position.y = -shipLoad * .006;
    // fishing boats (S07): offshore, slow
    boats.forEach((b, i) => { b.group.visible = t > 70 && t < 79; const a = .4 + i * .9 + (t - 70) * .02; const r = 3.6 + i * .5; b.group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); b.group.rotation.set(0, -a, 0); b.pose({ load: 0 }); });
    world.update(cam, t);
    if (secOn) world.sea.uni.fade.value = Math.min(world.sea.uni.fade.value, lerp(1, .1, ss(K.section[0], K.section[1], t)));
    return { k, st, year: yearOf(st.mined) };
  }
  // anchors for overlay labels (world points)
  const A = { nauru: F.toLocal(lon0, lat0, 0), australia: F.toLocal(134, -25, 0), png: F.toLocal(144, -6.5, 0), nz: F.toLocal(172.5, -41.5, 0), pacific: F.toLocal(-170 + 360, 5, 0),
    brisbane: F.toLocal(153.03, -27.47, 0), auckland: F.toLocal(174.76, -36.85, 0), kiribati: F.toLocal(169.54, -.88, 0),
    plateau: new THREE.Vector3(.6, gy(.6, -.6) + .02, -.6), coast: new THREE.Vector3(2.2, .01, .55), phos: new THREE.Vector3(-.3, .02, zc), lime: new THREE.Vector3(-.3, -.06, zc),
    cant: new THREE.Vector3(coastX - .1, .1, msz), regrow: new THREE.Vector3(.9, gy(.9, -.6) + .01, -.6), boats: new THREE.Vector3(Math.cos(1.3) * 4.1, 0, Math.sin(1.3) * 4.1) };
  // great-circle route points (schematic) for the export lines
  function route(a, b, n = 64) { const out = []; const va = new THREE.Vector3(), vb = new THREE.Vector3();
    const s = v => v.clone().sub(F.center).normalize();
    const A1 = s(a), B1 = s(b), om = Math.acos(clamp(A1.dot(B1), -1, 1));
    for (let i = 0; i < n; i++) { const u = i / (n - 1); const v = A1.clone().multiplyScalar(Math.sin((1 - u) * om) / Math.sin(om)).add(B1.clone().multiplyScalar(Math.sin(u * om) / Math.sin(om)));
      out.push(v.multiplyScalar(R + 30 + 260 * Math.sin(Math.PI * u)).add(F.center)); }
    return out; }
  const routes = [route(A.nauru, A.brisbane), route(A.nauru, A.auckland)];
  return { update, A, routes, ll, coastX, state, yearOf };
}
