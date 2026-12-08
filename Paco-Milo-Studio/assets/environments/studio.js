// Episode 04 set — the two friends' small private hip-hop studio. Open towards the camera (+z); back wall at z = -2.6,
// side walls at x = ±2.5. Warm key light plus purple / blue / orange accents (LED strips and coloured fill lights) that
// can brighten on the beat drop. Not a stage: a desk-console, a mic corner, a guitar, records, acoustic panels.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { blob, tube, plate, disc, mesh, paint, h3, DEG } from '../../engine/facet.js';
import { PAL } from '../../engine/palette.js';
import { fbox } from './piazza.js';
import { micStand, handMic, headphones, guitar, guitarStand, midiKeys, drumMachine, mixer, monitorSpeaker, computer, vinylShelf, panelHex, phone, WORD_COL } from '../props/music.js';

const M = (g, x = 0, y = 0, z = 0) => { const m = mesh(g); m.position.set(x, y, z); return m; };
const WALL = '#3c4357', WALL2 = '#454c62', WOOD = ['#a8784a', '#9c6e42', '#b3824f', '#a1734a'];

export function buildStudio(scene) {
  const G = new THREE.Group(); scene.add(G);
  // floor: wooden planks along x
  {
    const g0 = new THREE.PlaneGeometry(9, 8, 36, 32); g0.rotateX(-Math.PI / 2); g0.translate(0, 0, 1); g0.deleteAttribute('uv'); g0.deleteAttribute('normal');
    const g = mergeVertices(g0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, (h3(p.getX(i), 1, p.getZ(i), 3) - .5) * .004);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    paint(ng, C => WOOD[Math.floor(h3(Math.floor(C.z / .25), Math.floor((C.x + (Math.floor(C.z / .25) % 2) * .6) / 1.2), 0, 5) * 4)], .03, 7);
    const fl = mesh(ng); fl.castShadow = false; G.add(fl);
  }
  // rug under the mic corner
  { const r = M(plate({ pts: Array.from({ length: 10 }, (_, k) => [Math.cos(k * Math.PI / 5) * 1.05, Math.sin(k * Math.PI / 5) * .8]), depth: .012, color: '#5b3f78', cj: .06, seed: 21 }), .55, .006, -.55); r.rotation.x = -90 * DEG; r.castShadow = false; G.add(r);
    const r2 = M(plate({ pts: Array.from({ length: 10 }, (_, k) => [Math.cos(k * Math.PI / 5) * .75, Math.sin(k * Math.PI / 5) * .55]), depth: .014, color: '#d97a3c', cj: .05, seed: 22 }), .55, .008, -.55); r2.rotation.x = -90 * DEG; r2.castShadow = false; G.add(r2); }
  // walls (back + sides), a ceiling beam line, skirting
  G.add(M(fbox(5.2, 3.2, .12, WALL, { seg: [6, 4, 1], seed: 30, cj: .03 }), 0, 1.6, -2.66));
  for (const sx of [-1, 1]) G.add(M(fbox(.12, 3.2, 4.6, WALL2, { seg: [1, 4, 5], seed: 31 + sx, cj: .03 }), sx * 2.6, 1.6, -.4));
  G.add(M(fbox(5.2, .1, .05, '#2a2e3b', { seg: [1, 1, 1], seed: 33 }), 0, .05, -2.58));
  // acoustic panels: hexagon clusters on the back wall, foam columns on the left wall
  const HEX = [[-1.85, 2.0, '#7b5bbf'], [-1.62, 2.38, '#5a6fb8'], [-1.39, 2.0, '#d97a3c'], [-1.16, 2.38, '#7b5bbf'], [.85, 2.15, '#5a6fb8'], [1.08, 2.53, '#7b5bbf'], [1.31, 2.15, '#d97a3c'], [1.54, 2.53, '#5a6fb8'], [1.77, 2.15, '#7b5bbf']];
  HEX.forEach(([x, y, c], i) => { const h = panelHex(.15, c, 40 + i); h.position.set(x, y, -2.57); G.add(h); });
  for (let k = 0; k < 4; k++) { const f = M(fbox(.08, 1.0, .5, k % 2 ? '#5a6fb8' : '#7b5bbf', { seg: [1, 4, 2], jit: .15, seed: 60 + k, cj: .07 }), -2.5, 1.7, -1.9 + k * .62); G.add(f); }
  // LED strips (emissive) along the top of the back wall and behind the desk
  const ledMats = [];
  const strip = (x, y, z, w, col, rotY = 0) => { const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.2 }); ledMats.push(mat); const m = new THREE.Mesh(new THREE.BoxGeometry(w, .025, .025), mat); m.position.set(x, y, z); m.rotation.y = rotY; G.add(m); return m; };
  strip(0, 2.95, -2.57, 5.0, '#8a5cff'); strip(-.55, 1.02, -2.56, 2.3, '#3f8cff'); strip(-2.52, 2.95, -.4, 4.4, '#ff8a3d', Math.PI / 2);
  // the desk-console along the back wall
  const desk = new THREE.Group(); desk.position.set(-.55, 0, -2.0); G.add(desk);
  desk.add(M(fbox(2.3, .06, .78, '#2f323d', { seg: [3, 1, 1], seed: 70, cj: .03 }), 0, .78, 0));
  for (const sx of [-1, 1]) desk.add(M(fbox(.06, .78, .7, '#23252d', { seg: [1, 1, 1], seed: 71 }), sx * 1.1, .39, 0));
  desk.add(M(fbox(2.2, .5, .04, '#23252d', { seg: [1, 1, 1], seed: 72 }), 0, .5, -.33));
  const pc = computer(); pc.position.set(-.35, .81, -.22); desk.add(pc);
  const spkL = monitorSpeaker(); spkL.position.set(-1.0, .81, -.18); spkL.rotation.y = 14 * DEG; desk.add(spkL);
  const spkR = monitorSpeaker(951); spkR.position.set(.42, .81, -.18); spkR.rotation.y = -14 * DEG; desk.add(spkR);
  const mx = mixer(); mx.position.set(-.82, .81, .3); desk.add(mx);
  const keys = midiKeys(); keys.position.set(-.3, .81, .34); desk.add(keys);
  const dm = drumMachine(); dm.position.set(.36, .81, .33); dm.rotation.y = -8 * DEG; desk.add(dm);
  // a warm desk lamp
  const lampG = new THREE.Group(); lampG.position.set(.95, .81, -.15); desk.add(lampG);
  lampG.add(M(tube({ rings: [{ y: 0, rx: .07, rz: .07 }, { y: .02, rx: .07, rz: .07 }, { y: .03, rx: .012, rz: .012 }, { y: .42, rx: .01, rz: .01 }], seg: 7, color: '#2a2d36', seed: 80 })));
  const shade = M(tube({ rings: [{ y: 0, rx: .05, rz: .05 }, { y: .11, rx: .09, rz: .09 }], seg: 8, color: PAL.terracotta, seed: 81, caps: [false, true] }), 0, .5, 0); shade.rotation.x = 200 * DEG; lampG.add(shade);
  const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(.03, 0), new THREE.MeshStandardMaterial({ color: '#fff0cc', emissive: '#ffd896', emissiveIntensity: 2 })); bulb.position.set(0, .46, 0); lampG.add(bulb);
  // a chair at the desk, pushed aside
  const chair = new THREE.Group(); chair.position.set(-1.55, 0, -1.25); chair.rotation.y = 35 * DEG; G.add(chair);
  chair.add(M(fbox(.46, .07, .44, '#2f323d', { seg: [1, 1, 1], seed: 90 }), 0, .48, 0));
  chair.add(M(fbox(.44, .5, .06, '#2f323d', { seg: [1, 1, 1], seed: 91 }), 0, .78, -.2));
  chair.add(M(tube({ rings: [{ y: 0, rx: .025, rz: .025 }, { y: .44, rx: .025, rz: .025 }], seg: 5, color: METALC, seed: 92 }), 0, 0, 0));
  for (let k = 0; k < 5; k++) { const l = M(tube({ rings: [{ y: 0, rx: .015, rz: .015 }, { y: .26, rx: .015, rz: .015 }], seg: 4, color: METALC, seed: 93 }), 0, .04, 0); l.rotation.set(0, k * 1.2566, 0); l.rotateZ(88 * DEG); chair.add(l); }
  // mic corner (front right), guitar on its stand (back right), records on the right wall
  const mic = micStand(1.16); G.add(mic.group);   // placed by placeMic(): the capsule in front of the singer's mouth
  // a small round side table by the mic corner: the headphones wait on it
  const side = new THREE.Group(); side.position.set(1.12, 0, -.98); G.add(side);
  side.add(M(tube({ rings: [{ y: 0, rx: .16, rz: .16 }, { y: .02, rx: .16, rz: .16 }, { y: .03, rx: .025, rz: .025 }, { y: .58, rx: .025, rz: .025 }], seg: 7, color: '#2a2d36', seed: 110 })));
  side.add(M(tube({ rings: [{ y: .58, rx: .22, rz: .22 }, { y: .62, rx: .22, rz: .22 }], seg: 9, color: '#7E5C38', seed: 111, cj: .04 })));
  const gStand = guitarStand(); gStand.position.set(1.5, 0, -1.68); gStand.rotation.y = -20 * DEG; G.add(gStand);
  const shelf = vinylShelf(); shelf.position.set(2.28, 0, -.45); shelf.rotation.y = -90 * DEG; G.add(shelf);
  // a plant for warmth
  const pot = M(tube({ rings: [{ y: 0, rx: .14, rz: .14 }, { y: .34, rx: .18, rz: .18 }], seg: 8, color: PAL.terracotta, seed: 100 }), -2.1, 0, -2.2); G.add(pot);
  for (let k = 0; k < 6; k++) { const lf = M(blob({ detail: 1, r: [.07, .3, .03], color: k % 2 ? '#5d8a4c' : '#6f9c58', seed: 101 + k, jitter: .1 }), -2.1, .62, -2.2); lf.rotation.set((k % 3 - 1) * .4, k * 1.05, (k % 2 ? .35 : -.35)); G.add(lf); }

  // —— hero items (moved by the carry system) ——
  const heroes = {
    mic: handMic(), phone: phone(), headphones: headphones({ w: .285, h: .25, tilt: 26 }), guitar: guitar(),
  };
  for (const k in heroes) G.add(heroes[k]);
  const Mx = (p, e = [0, 0, 0]) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0] * DEG, e[1] * DEG, e[2] * DEG)), new THREE.Vector3(1, 1, 1));
  // rest poses: the hand mic lies on the desk (front left), headphones hang on the mic stand hook, the guitar on its stand
  const rest = {
    mic: Mx([.3, .835, -1.5], [0, -20, 90]),
    headphones: Mx([1.12, .64, -.98], [-90, 0, 30]),
    guitar: Mx([1.5, .62, -1.7], [-12, -20, 0]),
    phone: null,   // in the mouse's pocket: hidden until he takes it out
  };
  // light accents (purple / blue / orange), animated by the episode (drop, beat)
  const accent = { purple: new THREE.PointLight('#8a5cff', 0, 6, 1.6), blue: new THREE.PointLight('#3f8cff', 0, 6, 1.6), orange: new THREE.PointLight('#ff8a3d', 0, 5, 1.6) };
  accent.purple.position.set(-1.6, 2.4, -1.6); accent.blue.position.set(1.7, 2.2, -1.2); accent.orange.position.set(-.2, 1.2, -1.6);
  for (const l of Object.values(accent)) { l.castShadow = false; G.add(l); }
  G.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  scene.fog = new THREE.Fog('#2b2f3c', 14, 40);
  return {
    group: G, heroes, rest, accent, ledMats, desk, keys, dm, mic, gStand, shelf,
    anchors: {
      micHead: () => mic.head.getWorldPosition(new THREE.Vector3()),
      key: i => keys.localToWorld(keys.userData.keys[i].p.clone()),
      pad: i => dm.localToWorld(dm.userData.pads[i].p.clone()),
      deskMic: () => new THREE.Vector3().setFromMatrixPosition(rest.mic),
      guitar: () => new THREE.Vector3().setFromMatrixPosition(rest.guitar),
      screen: () => pc.localToWorld(new THREE.Vector3(0, .34, .02)),
    },
    // put the mic capsule at `head` (world), the boom pointing horizontally towards `toward` (world)
    placeMic(head, toward) {
      const ry = Math.atan2(toward.x - head.x, toward.z - head.z);
      mic.group.rotation.set(0, ry, 0); mic.group.position.set(0, 0, 0); mic.group.updateMatrixWorld(true);
      const off = mic.head.getWorldPosition(new THREE.Vector3());
      mic.group.position.set(head.x - off.x, head.y - off.y, head.z - off.z); mic.group.updateMatrixWorld(true);
    },
    // pressed keys/pads: [{ kind: 'key'|'pad', i, t0, t1 }] -> the key sinks, the pad lights
    press(list, t) {
      for (const k of keys.userData.keys) k.m.position.y = k.y0;
      for (const p of dm.userData.pads) { p.m.position.y = p.y0; p.m.material.emissiveIntensity = .12; }
      for (const e of list) {
        if (t < e.t0 || t > e.t1) continue;
        const d = Math.min(1, (t - e.t0) / .03) * (1 - Math.max(0, (t - (e.t1 - .05)) / .05));
        if (e.kind === 'key') { const k = keys.userData.keys[e.i]; k.m.position.y = k.y0 - .006 * d; }
        else { const p = dm.userData.pads[e.i]; p.m.position.y = p.y0 - .004 * d; p.m.material.emissiveIntensity = .12 + 1.4 * d; }
      }
    },
    update(t) {},
  };
}
const METALC = '#8b8f98';
