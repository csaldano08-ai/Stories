// worlds.js — persistent sets reused by every shot (and by future long-form chapters): SEA, PORT, DESK. The MAP world
// is built by mapsys.js. Each builder returns { scene, update(t, cam, state), ... } and never depends on the format.
import * as THREE from 'three';
import { PAL, mat } from './palette.js';
import { buildShip, setSailPlan, updateSails, makeBoat, SHIP_DIM, sectionCaps } from './ship.js';
import { makeOcean, makeSky, floatPose } from './ocean.js';
import { makeFigure, poseRower, poseStand } from './figures.js';
import { makeCut, capMaterial } from './cutaway.js';

const shadowify = o => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

// —————————————————————————— SEA ——————————————————————————
function softDot() {   // a soft round sprite (vapour reads as wisps, not square points)
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function buildSea() {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(PAL.fog, 70, 900); const sky = makeSky(); scene.add(sky);
  const hemi = new THREE.HemisphereLight('#c9d3d6', '#1d3036', 1.15), sun = new THREE.DirectionalLight('#fff0dc', 2.1); sun.position.set(-40, 38, -60); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 220 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(hemi, sun, sun.target);
  const holdLight = new THREE.PointLight('#e9dcc4', 0, 18, 1.6); scene.add(holdLight);   // a working light for the hold shots (stated: illustrative interior)
  const ocean = makeOcean({ maxShips: 3 }); scene.add(ocean.mesh);
  const keel = -SHIP_DIM.draft, MC = buildShip({ waterLevel: keel + SHIP_DIM.shell + 1.07 }); setSailPlan(MC.P, 'found'); shadowify(MC.root); scene.add(MC.root);   // ~3.5 ft of water in the hold (testimony)
  MC.P.water.visible = false;
  const DG = buildShip({ barrels: 0, pumpDismantled: false }); setSailPlan(DG.P, 'full'); shadowify(DG.root); scene.add(DG.root); DG.P.hold.visible = false;
  // the Dei Gratia's boat: Deveau and Wright rowing, Johnson aboard (testimony); oars pivot in rowlocks
  const boat = new THREE.Group(); const bh = makeBoat(); boat.add(bh); scene.add(boat); shadowify(bh);
  const rowers = [makeFigure('mate'), makeFigure('sailor')], cox = makeFigure('sailor2'); [...rowers, cox].forEach(f => { scene.add(f.root); });
  const oarM = mat('spar'), oars = [0, 1].map(() => [1, -1].map(() => { const o = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 3.0, 6), oarM); const bl = new THREE.Mesh(new THREE.BoxGeometry(.03, .5, .14), oarM); bl.position.y = -1.3; o.add(bl); scene.add(o); return o; }));
  // the yawl at sea (final scene, hypothesis): small, low silhouettes only
  const yawl = new THREE.Group(); yawl.add(makeBoat({ L: 4.6, B: 1.55 })); const shapes = []; for (let i = 0; i < 6; i++) { const f = makeFigure(i === 2 ? 'woman' : i === 3 ? 'child' : 'sailor'); yawl.add(f.root); shapes.push(f); } scene.add(yawl); shadowify(yawl); yawl.visible = false;
  // section planes for cutaways (hull, deck, cabin, water body): stencil caps from cutaway.js
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 50);
  const P = MC.P, cutParts = [];   // every cap of the ship is geometric now (see geoCaps): no stencil counting
  const cut = makeCut(scene, plane, cutParts, { size: 120, order: 10 });
  // hull shell and hold water: exact geometric caps in the ship frame (the stencil count flickered on the thin shell)
  const clipMeshes = [P.hull, P.water, P.deck, P.cabin, P.house, ...P.pumps.flatMap(pm => [pm.tube, pm.below])];
  for (const m of clipMeshes) { const mm = Array.isArray(m.material) ? m.material : [m.material]; mm.forEach(x => { x.clippingPlanes = [plane]; x.clipShadows = true; }); }
  const capHullM = capMaterial(PAL.grey), capWaterM = capMaterial(PAL.waterCap); for (const m of [capHullM, capWaterM]) { m.stencilWrite = false; m.side = THREE.DoubleSide; }
  const capDeckM = capMaterial(PAL.deckD), capHouseM = capMaterial(PAL.beigeD), capIronM = capMaterial(PAL.iron); for (const m of [capDeckM, capHouseM, capIronM]) { m.stencilWrite = false; m.side = THREE.DoubleSide; }
  const mk = m => { const x = new THREE.Mesh(new THREE.BufferGeometry(), m); MC.root.add(x); return x; };
  const capHull = mk(capHullM), capWater = mk(capWaterM), capDeck = mk(capDeckM), capHouse = mk(capHouseM), capIron = mk(capIronM); let capZ = null;
  // rectangles of boxes / cylinders (axis vertical) cut by the plane z = c, in the ship frame
  const rects = (meshes, c) => { const pos = [], idx = []; let n = 0; const v = new THREE.Vector3();
    for (const m of meshes) { const g = m.geometry.parameters; MC.root.updateMatrixWorld(true); m.getWorldPosition(v); MC.root.worldToLocal(v);
      let hw, hh; if (g.depth !== undefined) { if (Math.abs(c - v.z) >= g.depth / 2) continue; hw = g.width / 2; hh = g.height / 2; }
      else { const r = Math.max(g.radiusTop, g.radiusBottom), d = c - v.z; if (Math.abs(d) >= r) continue; hw = Math.sqrt(r * r - d * d); hh = g.height / 2; }
      pos.push(v.x - hw, v.y - hh, c, v.x + hw, v.y - hh, c, v.x + hw, v.y + hh, c, v.x - hw, v.y + hh, c); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g; };
  function geoCaps(c) { const on = c < SHIP_DIM.B / 2 + .2; for (const x of [capHull, capWater, capDeck, capHouse, capIron]) x.visible = on; if (!on || c === capZ) return; capZ = c;
    const cc = c - .003, g = sectionCaps(MC.F, cc, P.waterSpec.level, P.waterSpec.x0, P.waterSpec.x1, 160, P.hatches);
    for (const [m, ng] of [[capHull, g.hull], [capWater, g.water], [capDeck, g.deck], [capHouse, rects([P.cabin, P.house], cc)], [capIron, rects(P.pumps.flatMap(pm => [pm.tube, pm.below]), cc)]]) { m.geometry.dispose(); m.geometry = ng; } }
  for (const m of [...P.sails]) m.material.clippingPlanes = [plane];
  P.barrels.mesh.material.clippingPlanes = [plane]; for (const pm of P.pumps) pm.g.traverse(o => { if (o.isMesh) o.material = o.material.clone(); });
  // vapour (hypothesis A): soft wisps rising off the barrels, inside the hold only
  const NV = 900, vg = new THREE.BufferGeometry(), vp = new Float32Array(NV * 3); vg.setAttribute('position', new THREE.BufferAttribute(vp, 3));
  const vapour = new THREE.Points(vg, new THREE.PointsMaterial({ color: '#e8dcc0', size: 1.4, map: softDot(), transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, clippingPlanes: [plane] })); MC.root.add(vapour); vapour.frustumCulled = false;
  const st = { mcX: 0, mcHeading: 0, dgPos: new THREE.Vector3(200, 0, -60), dgHeading: .35, boatPos: null, boatHeading: 0, row: 0, cutZ: 50, vapour: 0, holdLight: 0, fog: [70, 900], wind: 1, waves: 1, yawl: null };
  function place(S, x, z, heading, t) { const f = floatPose(x, z, heading, SHIP_DIM.L, SHIP_DIM.B, t); S.root.position.set(x, f.y, z); S.root.rotation.set(0, 0, 0); S.root.rotateY(heading); S.root.rotateX(f.roll); S.root.rotateZ(f.pitch); }
  const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _p = new THREE.Vector3();
  function update(t, cam) {
    place(MC, st.mcX, 0, st.mcHeading, t); place(DG, st.dgPos.x, st.dgPos.z, st.dgHeading, t);
    updateSails(MC.P.sails, t, st.wind); updateSails(DG.P.sails, t, st.wind);
    // boat + rowers: the boat floats; each rower sits on a thwart, hands on the oar handles; the oars pivot at the rowlocks
    if (st.boatPos) { boat.visible = true; const f = floatPose(st.boatPos.x, st.boatPos.z, st.boatHeading, 4.6, 1.55, t); boat.position.set(st.boatPos.x, f.y + .25, st.boatPos.z); boat.rotation.set(f.roll, st.boatHeading, f.pitch, 'YXZ'); boat.updateMatrixWorld(true);
      const ph = st.row, sw = Math.sin(ph), lift = Math.cos(ph);
      rowers.forEach((R, k) => { const lx = -.95 + k * 1.0, seat = new THREE.Vector3(lx, -.18, 0).applyMatrix4(boat.matrixWorld);
        const lock = [new THREE.Vector3(lx + .45, .1, .72), new THREE.Vector3(lx + .45, .1, -.72)];   // rowlocks on the gunwale (boat frame)
        const handles = lock.map((L, i) => { const a = sw * .55, h = new THREE.Vector3(L.x + Math.cos(a) * -.05 - .35 * Math.cos(a), L.y + .02 + lift * .06, L.z - Math.sign(L.z) * .62); return h; });
        const hw = handles.map(h => h.clone().applyMatrix4(boat.matrixWorld)), feet = [new THREE.Vector3(lx + .7, -.5, .14), new THREE.Vector3(lx + .7, -.5, -.14)].map(p => p.applyMatrix4(boat.matrixWorld));
        poseRower(R, { seat, feet, handle: hw, lean: -sw * .22, yaw: st.boatHeading + Math.PI / 2 });
        oars[k].forEach((o, i) => { const L = lock[i].clone().applyMatrix4(boat.matrixWorld), H = hw[i], dir = L.clone().sub(H).normalize(); o.position.copy(H).add(dir.clone().multiplyScalar(1.5)); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate()); }); });
      const cs = new THREE.Vector3(1.6, -.18, 0).applyMatrix4(boat.matrixWorld); poseRower(cox, { seat: cs, feet: [new THREE.Vector3(1.1, -.5, .12), new THREE.Vector3(1.1, -.5, -.12)].map(p => p.applyMatrix4(boat.matrixWorld)), handle: [new THREE.Vector3(1.3, -.1, .2), new THREE.Vector3(1.3, -.1, -.2)].map(p => p.applyMatrix4(boat.matrixWorld)), yaw: st.boatHeading - Math.PI / 2 });
    } else { boat.visible = false; [...rowers, cox].forEach(f => f.root.position.set(0, -1e4, 0)); oars.flat().forEach(o => o.position.set(0, -1e4, 0)); }
    if (st.yawl) { yawl.visible = true; const f = floatPose(st.yawl.x, st.yawl.z, st.yawl.h, 4.6, 1.55, t); yawl.position.set(st.yawl.x, f.y + .25, st.yawl.z); yawl.rotation.set(f.roll, st.yawl.h, f.pitch, 'YXZ');
      shapes.forEach((s, i) => { s.root.position.set(-1.6 + i * .62, -.62 + (i === 3 ? .3 : 0), (i % 2 ? .25 : -.25)); s.root.rotation.y = Math.PI / 2; s.pelvis.position.y = s.B.hipY * .55; s.legs.forEach(l => { l.a.rotation.x = -1.4; l.b.rotation.x = 1.4; }); }); } else yawl.visible = false;
    // the section plane is fixed to the SHIP (local z = cutZ), so it rolls and heaves with the hull and the caps never
    // slide against the geometry they close; matrices are refreshed first (cut.update reads matrixWorld)
    MC.root.updateMatrixWorld(true); _n.set(0, 0, -1).transformDirection(MC.root.matrixWorld); _p.set(0, 0, st.cutZ).applyMatrix4(MC.root.matrixWorld);
    plane.normal.copy(_n); plane.constant = -_n.dot(_p); cut.update(); geoCaps(st.cutZ); MC.P.water.visible = true;
    // vapour wisps: stateless, rising from the barrel tops, confined to the hold (clamped below the deck)
    const vm = vapour.material; vm.opacity = .38 * st.vapour; if (st.vapour > 0) for (let i = 0; i < NV; i++) { const h1 = Math.sin(i * 12.9898) * 43758.5453 % 1, h2 = Math.sin(i * 78.233) * 12543.2 % 1, ph = ((t * .12 + Math.abs(h1)) % 1);
      const x = -11 + Math.abs(h2) * 22, z = (Math.abs(h1 * 7.1 % 1) - .5) * 5.2 * (1 - Math.abs(x) / 16), y = -1.2 + ph * 2.4; vp[i * 3] = x + Math.sin(t * .6 + i) * .3; vp[i * 3 + 1] = Math.min(y, SHIP_DIM.deck - .4); vp[i * 3 + 2] = z; } vg.attributes.position.needsUpdate = true;
    holdLight.intensity = st.holdLight * 7; MC.root.localToWorld(holdLight.position.set(0, .6, 0));
    scene.fog.near = st.fog[0]; scene.fog.far = st.fog[1]; ocean.uniforms.fogNear.value = st.fog[0]; ocean.uniforms.fogFar.value = st.fog[1];
    sun.target.position.copy(cam.position).add(_v.set(0, 0, -20).applyQuaternion(cam.quaternion)); sun.target.position.y = 0; sun.position.copy(sun.target.position).add(_v.set(-40, 38, -60));
    // shadow camera snapped to texels (stable shadows while the camera moves)
    const texel = 48 / 2048; sun.target.position.x = Math.round(sun.target.position.x / texel) * texel; sun.target.position.z = Math.round(sun.target.position.z / texel) * texel; sun.position.x = sun.target.position.x - 40; sun.position.z = sun.target.position.z - 60;
    sky.position.copy(cam.position);
    ocean.update(t, cam, [{ root: MC.root, L: SHIP_DIM.L, B: SHIP_DIM.B }, { root: DG.root, L: SHIP_DIM.L, B: SHIP_DIM.B }, ...(st.boatPos ? [{ root: boat, L: 4.6, B: 1.55 }] : st.yawl ? [{ root: yawl, L: 4.6, B: 1.55 }] : [])].slice(0, 3));
  }
  return { scene, st, update, MC, DG, boat, rowers, yawl, ocean, plane, cut, vapour, sun };
}

// —————————————————————————— PORT (New York, Nov 1872 — illustrative) ——————————————————————————
export function buildPort() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#9aa6a7'); scene.fog = new THREE.Fog('#9aa6a7', 70, 300);
  scene.add(new THREE.HemisphereLight('#e2e6e4', '#3a4a50', 2.1)); const sun = new THREE.DirectionalLight('#fff3e2', 1.8); sun.position.set(-30, 40, 25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 200 }); sun.shadow.bias = -.0004; scene.add(sun);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 1, 1), new THREE.MeshStandardMaterial({ color: '#2c4b53', roughness: .35, metalness: .1 })); water.rotation.x = -Math.PI / 2; water.position.y = -.05; water.receiveShadow = true; scene.add(water);
  // pier along x (the ship lies along it, port side to the pier), pilings, warehouses, bollards, crates and casks
  const pierM = mat('#6f6556'), g = new THREE.Group(); scene.add(g);
  const pier = new THREE.Mesh(new THREE.BoxGeometry(90, .6, 14), pierM); pier.position.set(0, 1.3, 14); g.add(pier);
  for (let x = -44; x <= 44; x += 3) for (const z of [7.4, 20.6]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 4, 8), mat('#4a4138')); p.position.set(x, -.4, z); g.add(p); }
  for (let i = 0; i < 6; i++) { const w = 12 + (i % 3) * 3, h = 7 + (i * 37 % 5), wh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 10), mat(i % 2 ? '#5d4b43' : '#6a5b50')); wh.position.set(-38 + i * 15, 1.6 + h / 2, 27); g.add(wh);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + .6, .4, 10.6), mat('#2f3337')); roof.position.set(wh.position.x, 1.6 + h + .2, 27); g.add(roof);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, .05), mat('#2a2f33')); win.position.set(wh.position.x - w / 2 + 1.8 + c * (w - 3.6) / 3, 4 + r * 2.6, 21.97); g.add(win); } }
  for (let x = -20; x <= 20; x += 8) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, .7, 10), mat('iron')); b.position.set(x, 1.95, 7.9); g.add(b); }
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(i % 3 ? new THREE.CylinderGeometry(.3, .3, .85, 12) : new THREE.BoxGeometry(1, .8, 1), mat(i % 3 ? 'barrel' : '#7a6a52')); c.position.set(6 + (i % 5) * 1.1, 2.0 + (i > 9 ? .85 : 0), 11 + Math.floor(i / 5) * 1.1); if (i % 3) c.rotation.x = Math.PI / 2; g.add(c); }
  // the Mary Celeste alongside (sails furled), another ship astern (generic, unnamed)
  const MC = buildShip({ barrels: 0 }); setSailPlan(MC.P, 'found'); for (const s of MC.P.sails) s.visible = false; for (const f of Object.values(MC.P.furls)) f.visible = true; MC.root.position.set(0, 0, 3.6); scene.add(MC.root); MC.P.hold.visible = false;
  const other = buildShip({ barrels: 0 }); for (const s of other.P.sails) s.visible = false; for (const f of Object.values(other.P.furls)) f.visible = true; other.root.position.set(-48, 0, 2); scene.add(other.root); other.P.hold.visible = false;
  const gang = new THREE.Mesh(new THREE.BoxGeometry(.8, .08, 4.2), mat('#7d6e5c')); gang.position.set(-6, 2.2, 6.4); gang.rotation.x = .18; scene.add(gang);
  // the ten people aboard (reconstruction: faceless, positions illustrative)
  const F = MC.F, people = [['captain', -13.6, -.9], ['woman', -12.7, -1.4], ['child', -12.35, -1.05], ['mate', -4.0, -1.5], ['sailor2', 1.0, 2.6], ['steward', 6.4, -1.2], ['sailor', 9.6, 2.4], ['sailor2', 11.8, -1.8], ['sailor', 3.0, -2.8], ['mate', -6.4, 2.6]];
  const figs = people.map(([r, x, z], i) => { const f = makeFigure(r, { seed: i }); MC.root.add(f.root); f.home = { x, z, yaw: (i * 1.7) % 6.28 }; return f; });
  shadowify(scene);
  function update(t) { MC.root.position.x = 0; MC.root.updateMatrixWorld(true);
    figs.forEach((f, i) => { const { x, z, yaw } = f.home, gy = F.deckY(x); poseStand(f, { at: new THREE.Vector3(x, 0, z), yaw: yaw + Math.sin(t * .4 + i) * .05, ground: gy, lookYaw: Math.sin(t * .5 + i * 2) * .3, breath: Math.sin(t * 1.6 + i) }); }); }
  return { scene, update, MC, figs, people };
}

// —————————————————————————— DESK ——————————————————————————
export function buildDeskScene() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0d1114');
  scene.add(new THREE.HemisphereLight('#9fb3b8', '#0d1114', .55));
  const lamp = new THREE.SpotLight('#ffe9c8', 30, 8, .7, .55, 1.4); lamp.position.set(-.6, 2.2, -.4); lamp.target.position.set(0, 0, .1); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -.0002; scene.add(lamp, lamp.target);
  const fill = new THREE.DirectionalLight('#7f98a0', .35); fill.position.set(2, 3, 2); scene.add(fill);
  return { scene, lamp };
}
