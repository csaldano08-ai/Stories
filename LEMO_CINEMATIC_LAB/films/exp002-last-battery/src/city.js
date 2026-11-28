// city.js — the abandoned brick city after the rain, built on a wet wooden balcony table.
// The street runs along x (z = 0 is its centre line); the far side (z < 0) is the sidewalk where the dog lies, with towers behind.
// Everything is bricks except the real world: the wet wood, the rainwater (puddles, drops) and the window light.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { COL, BRICK, PLATE, plastic, part, boxGeo, cylGeo, brickGeo, roundPlateGeo, ledMat, metalMat, rubberMat } from './bricks.js';
import { mulberry } from '/core/lib.js';

export const STREET = { y: PLATE, sideZ: -6.5, kerbZ: -5 };      // street surface height; the far sidewalk
export const LAMP = { x: 2.2, z: -7.2 }, POST = { x: -8.5, z: -8.2 }, DOG_AT = { x: 1.0, z: -3.6 };

// distant city plastic: standard material (no clearcoat) keeps the software renderer affordable; heroes keep the full clearcoat plastic
const SM = new Map(); function cityMat(color, rough = .38) { const k = color + rough; if (!SM.has(k)) SM.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, envMapIntensity: .9 })); return SM.get(k); }
// instanced studded plates / tiles (cheap: one draw per kind)
function instanced(geo, material, list) {
  const m = new THREE.InstancedMesh(geo, material, list.length), o = new THREE.Object3D();
  list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(0, p[3] || 0, 0); o.scale.setScalar(p[4] || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = true; m.receiveShadow = true; return m;
}

export async function buildCity(scene, { quality = 1 } = {}) {
  const R = mulberry(23);
  // —— the room: HDRI for reflections, a cool overcast after-rain mood ——
  const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdr; scene.background = hdr; scene.backgroundBlurriness = .6; scene.backgroundIntensity = .16; scene.environmentIntensity = .42;
  scene.environmentRotation.y = scene.backgroundRotation.y = 2.4;
  scene.fog = new THREE.FogExp2('#8e9aa6', .0042);
  // —— the wet wooden table ——
  const tl = new THREE.TextureLoader(), tex = (f, srgb) => { const t = tl.load('/core/assets/polyhaven/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const wood = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshPhysicalMaterial({ map: tex('walnut_diff.jpg', true), normalMap: tex('walnut_nor.jpg'), roughnessMap: tex('walnut_rough.jpg'), roughness: .55, clearcoat: .9, clearcoatRoughness: .12, color: '#9a8f86' }));
  wood.rotation.x = -Math.PI / 2; wood.receiveShadow = true; scene.add(wood);
  // —— baseplates: dark street, light-grey sidewalks, a mossy edge ——
  const add = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  const base = new THREE.Mesh(boxGeo(150, .32, 110, .05), new THREE.MeshPhysicalMaterial({ color: '#4c5257', roughness: .62, clearcoat: .35, clearcoatRoughness: .3 }));
  base.position.set(0, .16, -25); base.receiveShadow = true; scene.add(base);
  const road = new THREE.Mesh(boxGeo(150, .1, 10, .03), new THREE.MeshPhysicalMaterial({ color: '#2f3438', roughness: .4, clearcoat: .7, clearcoatRoughness: .14 }));
  road.position.set(0, .34, 0); road.receiveShadow = true; scene.add(road);
  // lane studs (yellow tiles), sidewalk tiles (instanced)
  const laneT = []; for (let x = -70; x < 70; x += 4) laneT.push([x, .38, 0]); scene.add(instanced(brickGeo(2, 1, .12, { tile: true }), plastic('#c9a12a'), laneT));
  const sw = []; for (let x = -74; x < 74; x += 2) for (const z of [-6, -8, 6, 8]) sw.push([x, .32, z, 0]); scene.add(instanced(brickGeo(2, 2, .4, { tile: true }), plastic('#9ea3a6'), sw));
  const kerb = []; for (let x = -74; x < 74; x += 4) for (const z of [-5, 5]) kerb.push([x, .32, z]); scene.add(instanced(brickGeo(4, 1, PLATE, { tile: true }), plastic('#7b8085'), kerb));
  // —— puddles: real water lying on the street (true mirror reflections, with ripples drawn by drops later) ——
  const puddles = [];
  const pud = (x, z, rx, rz, res = 512) => { const g = new THREE.CircleGeometry(1, 48); g.scale(rx, rz, 1); const r = new Reflector(g, { textureWidth: res, textureHeight: Math.round(res * .56), color: '#b4bec7', clipBias: .003 }); r.rotation.x = -Math.PI / 2; r.position.set(x, .42, z); scene.add(r); puddles.push(r); return r; };
  pud(-3.5, -.4, 6.5, 2.4, 512);
  // —— towers ——
  const towers = new THREE.Group(); scene.add(towers);
  const winMat = new THREE.MeshStandardMaterial({ color: '#1c2a36', roughness: .1, metalness: .2, envMapIntensity: 1.5 });
  const winBroken = new THREE.MeshStandardMaterial({ color: '#0d1013', roughness: .6 });
  const winGeo = boxGeo(1.6, 1.0, .12, .04), ledgeGeo = boxGeo(1, .4, 1, .04);
  const winList = [], brokenList = [], ledgeList = [], mossList = [];
  const towerCols = ['#5f676e', '#7d858b', '#a2a7aa', '#4b5157', '#8a7f72', '#6e7a73'];
  const spots = [];
  // far side: a wall of towers behind the sidewalk; near side: a few low ruins (kept low so cameras can see over)
  for (let x = -70; x < 72; x += 9 + R() * 5) spots.push({ x, z: -15 - R() * 6, w: 8 + R() * 4, d: 8 + R() * 6, h: 28 + R() * 60 });
  for (let x = -66; x < 70; x += 14 + R() * 10) spots.push({ x, z: -34 - R() * 14, w: 9 + R() * 5, d: 9 + R() * 5, h: 50 + R() * 70 });
  for (let x = 30; x < 70; x += 16 + R() * 12) spots.push({ x, z: 18 + R() * 6, w: 8 + R() * 4, d: 7, h: 10 + R() * 12, near: true });   // near side: only low ruins, far from every camera path
  spots.forEach((s, i) => {
    const col = towerCols[Math.floor(R() * towerCols.length)];
    const core = part(boxGeo(s.w, s.h, s.d, .2), cityMat(col)); core.position.set(s.x, .32 + s.h / 2, s.z); towers.add(core);
    const top = part(brickGeo(Math.round(s.w), Math.round(s.d), PLATE, { tile: true }), cityMat(col)); top.position.set(s.x, .32 + s.h, s.z); towers.add(top);
    // windows on the street-facing facade (and the sides), ledges every 6 storeys, moss on the ledges
    const faceZ = s.z + (s.near ? -1 : 1) * s.d / 2, dir = s.near ? -1 : 1;
    for (let y = 2.4; y < s.h - 1.5; y += 2.4) for (let x = -s.w / 2 + 1.4; x < s.w / 2 - 1; x += 2.1) {
      (R() < .08 ? brokenList : winList).push([s.x + x, .32 + y, faceZ + dir * .06]);
    }
    for (let y = 7.2; y < s.h - 2; y += 7.2) { ledgeList.push([s.x, .32 + y, faceZ + dir * .45, 0, 1, s.w + .6]); for (let k = 0; k < 4; k++) if (R() < .6) mossList.push([s.x - s.w / 2 + R() * s.w, .32 + y + .3, faceZ + dir * .6]); }
    if (R() < .5) { const ant = part(cylGeo(.12, 6 + R() * 8, 8), metalMat('#8f979d', .4)); ant.position.set(s.x + s.w * .3, .32 + s.h + .4, s.z); towers.add(ant); }
  });
  const wm = instanced(winGeo, winMat, winList); towers.add(wm);
  if (brokenList.length) towers.add(instanced(winGeo, winBroken, brokenList));
  { const m = new THREE.InstancedMesh(ledgeGeo, cityMat('#9aa0a4'), ledgeList.length), o = new THREE.Object3D(); ledgeList.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.set(p[5], 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; towers.add(m); }
  towers.add(instanced(roundPlateGeo(.5, PLATE, false), cityMat('#3f7a3a', .5), mossList));
  // vines: chains of green round plates hanging from ledges
  const vine = []; for (let i = 0; i < 26; i++) { const s = spots[Math.floor(R() * Math.min(spots.length, 18))]; if (s.near) continue; const x = s.x - s.w / 2 + R() * s.w, z = s.z + s.d / 2 + .5, y0 = 6 + R() * Math.min(20, s.h - 8); const n = 4 + Math.floor(R() * 8); for (let k = 0; k < n; k++) vine.push([x + Math.sin(k * .7) * .3, y0 - k * .42, z, R() * 3]); }
  towers.add(instanced(roundPlateGeo(.5, .36, false), cityMat('#2f6b34', .5), vine));
  // dead signs: brick tiles with simple pictograms, their translucent tubes unlit
  const signs = new THREE.Group(); scene.add(signs);
  const sign = (x, y, z, w, h, colA, glyph) => { const g = new THREE.Group(); g.position.set(x, y, z); signs.add(g);
    g.add(Object.assign(part(boxGeo(w, h, .3, .1), plastic('#23272b')), {})); const frame = part(boxGeo(w + .3, .2, .4, .06), plastic('#5d6368')); frame.position.y = h / 2; g.add(frame);
    const tube = new THREE.MeshPhysicalMaterial({ color: colA, roughness: .15, transparent: true, opacity: .7, clearcoat: 1, emissive: colA, emissiveIntensity: 0 });
    glyph.forEach(([a, b, c, d]) => { const m = part(boxGeo(Math.abs(c - a) + .22, Math.abs(d - b) + .22, .16, .08), tube); m.position.set((a + c) / 2, (b + d) / 2, .22); g.add(m); });
    g.userData.tube = tube; return g; };
  sign(-15, 9, -14.6, 6, 3, '#ff5a8a', [[-2, -.8, -2, .8], [-2, .8, -.6, .8], [-.6, .8, -.6, -.8], [.4, -.8, 2, -.8], [1.2, -.8, 1.2, .8]]);
  sign(10, 13, -14.6, 4.5, 4.5, '#5ad7ff', [[-1.5, -1.5, 1.5, -1.5], [-1.5, -1.5, -1.5, 1.5], [-1.5, 1.5, 1.5, 1.5], [0, -1.5, 0, 1.5]]);
  sign(-34, 16, -16.8, 5, 2.4, '#ffd35a', [[-1.8, 0, 1.8, 0], [-1.8, -.6, -1.8, .6], [1.8, -.6, 1.8, .6]]);
  sign(26, 8, -15.5, 3.6, 3.6, '#9aff6a', [[-1.2, -1.2, 1.2, 1.2], [-1.2, 1.2, 1.2, -1.2]]);
  // —— lampposts along the far sidewalk (dead), one beside the dog ——
  const lamps = [];
  for (const x of [-30, -14, LAMP.x, 18, 34]) {
    const g = new THREE.Group(); g.position.set(x, .32, LAMP.z); scene.add(g);
    g.add(part(cylGeo(.55, .4, 20), plastic('#2c3135'))); const pole = part(cylGeo(.22, 9, 12), metalMat('#3a4045', .45)); pole.position.y = .4; g.add(pole);
    const arm = part(boxGeo(.3, .3, 2.2, .06), metalMat('#3a4045', .45)); arm.position.set(0, 9.3, 1.0); g.add(arm);
    const head = part(boxGeo(1.4, .6, 1.2, .15), plastic('#2c3135')); head.position.set(0, 9.2, 2.0); g.add(head);
    const bulb = part(boxGeo(1.0, .2, .8, .08), new THREE.MeshPhysicalMaterial({ color: '#d8cfa8', roughness: .2, clearcoat: 1 })); bulb.position.set(0, 8.85, 2.0); g.add(bulb);
    lamps.push(g);
  }
  // —— brick plants: bushes in planters, a small tree by the lamppost, moss along the kerb ——
  const leaves = [], trunks = [];
  const bush = (x, z, n = 9, h = 1) => { for (let i = 0; i < n; i++) leaves.push([x + (R() - .5) * 2.4, .7 + h * R() * 1.4, z + (R() - .5) * 1.6, R() * 3, .9 + R() * .5]); };
  for (const x of [-26, -19, 14, 24]) { const pl = part(brickGeo(4, 2, BRICK), plastic('#6b5e52')); pl.position.set(x, .32, -9.5); scene.add(pl); bush(x, -9.5, 12, 1.4); }
  { const tx = -12.5, tz = -9.6; for (let i = 0; i < 6; i++) trunks.push([tx, .72 + i * 1.2, tz]); for (let i = 0; i < 40; i++) { const a = R() * Math.PI * 2, r = R() * 3.2; leaves.push([tx + Math.cos(a) * r, 7.2 + R() * 3 - r * .3, tz + Math.sin(a) * r * .8, R() * 3, 1 + R() * .6]); } }
  scene.add(instanced(roundPlateGeo(.5, PLATE * 1.5, false), plastic('#3c8a3f'), leaves));
  scene.add(instanced(cylGeo(.45, 1.2, 14), plastic('#6b4a32'), trunks));
  const moss = []; for (let x = -70; x < 70; x += .9) if (R() < .35) moss.push([x, .72, -5.6 + (R() - .5) * .6, R() * 3, .7 + R() * .5]); scene.add(instanced(roundPlateGeo(.5, .3, false), plastic('#4a7d3c'), moss));
  // —— the charging post (still working): a small brick kiosk with a socket, a green LED and the cable's holster ——
  const post = new THREE.Group(); post.position.set(POST.x, .32, POST.z); scene.add(post);
  for (let i = 0; i < 4; i++) { const b = part(brickGeo(2, 2, BRICK), plastic(i % 2 ? '#3d6f8a' : '#2f5a72')); b.position.y = i * BRICK; post.add(b); }
  const cap = part(brickGeo(2, 2, PLATE), plastic('#f2cd37')); cap.position.y = 4 * BRICK; post.add(cap);
  const postLed = part(cylGeo(.2, .1, 16), ledMat('#45ff7a', { max: 3 })); postLed.rotation.x = Math.PI / 2; postLed.position.set(0, 4.1, 1.03); post.add(postLed); postLed.material.userData.set(.9);
  const socket = part(cylGeo(.3, .2, 16), plastic('#0b0d0f')); socket.rotation.x = Math.PI / 2; socket.position.set(0, 2.2, 1.0); post.add(socket);
  // —— the window light (real room): a big softbox behind the city; the late sunbeam is added by the film ——
  RectAreaLightUniformsLib.init();
  const win = new THREE.DirectionalLight('#cfdbe8', .9); win.castShadow = false; const winUnused = 0; win.position.set(-20, 60, -140); scene.add(win);
  const key = new THREE.DirectionalLight('#dfe7f0', 1.5); key.position.set(-50, 90, -60); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4; Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 400 }); scene.add(key, key.target);
  const fill = new THREE.HemisphereLight('#b9c6d4', '#3a3530', .35); scene.add(fill);
  const sun = new THREE.DirectionalLight('#ffc98a', 0); sun.position.set(80, 40, -90); sun.castShadow = false; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 400 }); scene.add(sun, sun.target);
  return { key, sun, win, fill, puddles, lamps, signs, post, socketWorld: new THREE.Vector3(POST.x, .32 + 2.2, POST.z + 1.1), towers };
}
