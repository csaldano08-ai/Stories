// office.js — the imaginary government office (a satirical dramatisation): a paper-cut lightbox set.
// Back wall card (window on the sea, framed island map), chart board card (the same revenue line as the map chart),
// a cloth flag on a pole, a low-poly desk whose front panel hides the seated official's legs, desk props in 3D:
// the island model (the real island mesh, scaled), a folder whose cover hinges open, a pop-up "investment" model,
// a ledger that opens. Characters are cards (paperRig canvases); the official's near arm is a separate card in front.
import * as THREE from 'three';
import { card, mkCanvas, grain, nauruFlag, canvasTex } from '../engine/paperSet.js';
import { makeFlag, M, box } from '../engine/props.js';
import { makeOfficial, makeAssistant } from './characters.js';

export function makeOffice(world, { coast }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1b1612);
  const L = new THREE.DirectionalLight(0xfff0da, 2.2); L.position.set(-2.5, 4, 3); L.castShadow = true; L.shadow.mapSize.set(2048, 2048);
  Object.assign(L.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 15 }); L.shadow.bias = -.0005; L.shadow.normalBias = .01;
  scene.add(L, new THREE.HemisphereLight(0xf3ead8, 0x4a3b2c, 1.2));
  // ---- back wall (z = −2.2)
  const [wc, wg] = mkCanvas(2400, 2000);
  wg.fillStyle = '#e8dcc2'; wg.fillRect(0, 0, 2400, 2000);
  for (let x = 0; x < 2400; x += 60) { wg.fillStyle = x % 120 ? 'rgba(160,130,90,.05)' : 'rgba(160,130,90,.09)'; wg.fillRect(x, 0, 30, 1400); }
  wg.fillStyle = '#7a5236'; wg.fillRect(0, 1400, 2400, 600); wg.fillStyle = '#5e3e28'; for (let x = 0; x < 2400; x += 200) wg.fillRect(x, 1400, 8, 600); wg.fillRect(0, 1400, 2400, 18);
  // window: sea, horizon, sky, two palms (the island is outside)
  const WX = 1240, WY = 260, WW = 900, WH = 900;
  const sky = wg.createLinearGradient(0, WY, 0, WY + WH * .55); sky.addColorStop(0, '#7fb6e0'); sky.addColorStop(1, '#d8ecf4'); wg.fillStyle = sky; wg.fillRect(WX, WY, WW, WH * .58);
  const sea = wg.createLinearGradient(0, WY + WH * .58, 0, WY + WH); sea.addColorStop(0, '#2a7fa6'); sea.addColorStop(1, '#3fb9bd'); wg.fillStyle = sea; wg.fillRect(WX, WY + WH * .58, WW, WH * .42);
  wg.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 30; i++) wg.fillRect(WX + (i * 137) % WW, WY + WH * .62 + (i * 53) % (WH * .35), 40, 4);
  const palm = (x, y, s) => { wg.strokeStyle = '#5a4430'; wg.lineWidth = 22 * s; wg.beginPath(); wg.moveTo(x, y); wg.quadraticCurveTo(x + 40 * s, y - 250 * s, x + 10 * s, y - 470 * s); wg.stroke();
    wg.fillStyle = '#3f7a3a'; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .5; wg.beginPath(); wg.ellipse(x + 10 * s + Math.cos(a) * 110 * s, y - 470 * s + Math.sin(a) * 50 * s + 30 * s, 130 * s, 26 * s, a, 0, 7); wg.fill(); } };
  wg.save(); wg.beginPath(); wg.rect(WX, WY, WW, WH); wg.clip(); palm(WX + 160, WY + WH + 40, 1.1); palm(WX + 760, WY + WH + 60, .9); wg.restore();
  wg.strokeStyle = '#f4efe4'; wg.lineWidth = 34; wg.strokeRect(WX, WY, WW, WH); wg.lineWidth = 16; wg.beginPath(); wg.moveTo(WX + WW / 2, WY); wg.lineTo(WX + WW / 2, WY + WH); wg.moveTo(WX, WY + WH / 2); wg.lineTo(WX + WW, WY + WH / 2); wg.stroke();
  wg.fillStyle = '#d9cfbd'; wg.fillRect(WX - 40, WY + WH + 10, WW + 80, 40);
  // framed island map (the real coastline)
  const MX = 240, MY = 380, MS = 420; wg.fillStyle = '#5e3e28'; wg.fillRect(MX - 24, MY - 24, MS + 48, MS + 48); wg.fillStyle = '#cfe3e6'; wg.fillRect(MX, MY, MS, MS);
  wg.beginPath(); coast.forEach(([x, z], i) => { const px = MX + MS / 2 + x / 7 * MS, py = MY + MS / 2 + z / 7 * MS; i ? wg.lineTo(px, py) : wg.moveTo(px, py); }); wg.closePath(); wg.fillStyle = '#c9b78e'; wg.fill(); wg.strokeStyle = '#3a2b1f'; wg.lineWidth = 4; wg.stroke();
  grain(wg, 2400, 2000, .05);
  const wall = card(wc, { pos: [0, 1.6, -2.2], ppm: 600, lit: true }); wall.mesh.receiveShadow = true; scene.add(wall.group);
  // floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), M(0x8d6b4c, { flatShading: false })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0); floor.receiveShadow = true; scene.add(floor);
  // chart board on the wall (left of the window), redrawn when the story needs it
  const [bc, bg] = mkCanvas(900, 760); const board = card(bc, { pos: [-1.15, 1.75, -2.15], ppm: 600 }); scene.add(board.group);
  // flag
  const flag = makeFlag({ w: .9, h: .45, tex: canvasTex(nauruFlag(512)) }); flag.group.scale.setScalar(.36); flag.group.position.set(.62, 0, -1.8); scene.add(flag.group);
  // desk: top + front panel (paper-finished wood), drawer line
  const wood = M(0x7a4e2e, { flatShading: false, roughness: .7 }), woodD = M(0x5f3a20, { flatShading: false });
  const desk = new THREE.Group(); scene.add(desk);
  desk.add(box(1.9, .06, .85, wood, 0, .76, -.75), box(1.86, .7, .04, woodD, 0, .38, -.34), box(.04, .7, .8, woodD, -.92, .38, -.75), box(.04, .7, .8, woodD, .92, .38, -.75));
  const brass = M(0xc9a54a, { metalness: .6, roughness: .35 });
  desk.add(box(.5, .06, .02, brass, -.45, .56, -.31), box(.5, .06, .02, brass, .45, .56, -.31));
  // chair back behind the official
  const chair = box(.6, .78, .08, M(0x6b3a2a, { flatShading: false, roughness: .6 }), -.25, 1.0, -1.32); scene.add(chair);
  // island model on a wooden plinth (shares the real island's geometry and material)
  const model = new THREE.Group(); scene.add(model);
  const plinth = box(.42, .05, .42, M(0x4a3020), 0, .025, 0); model.add(plinth);
  const islandMesh = new THREE.Mesh(world.island.terrain.geometry, world.island.terrain.material); islandMesh.castShadow = true;
  const sc = .42 / 8.4; islandMesh.scale.set(sc, sc * 1.0, sc); islandMesh.position.y = .05 + .08 * sc; model.add(islandMesh);
  const water = new THREE.Mesh(new THREE.BoxGeometry(.4, .012, .4), new THREE.MeshStandardMaterial({ color: 0x2c86a8, roughness: .25, transparent: true, opacity: .75 })); water.position.y = .052; model.add(water);
  model.position.set(-.55, .79, -.62);
  // folder: back cover on the desk, front cover hinged on its left edge, papers between; can be carried (follows a hand)
  const folder = new THREE.Group(); scene.add(folder);
  const paperM = M(0xf2ead6), coverM = M(0xc8553d), coverIn = M(0xe7cfa6);
  const back = box(.34, .008, .26, coverM, .17, .004, 0); folder.add(back);
  folder.add(box(.32, .01, .24, paperM, .17, .012, 0));
  const hinge = new THREE.Group(); hinge.position.set(0, .018, 0); folder.add(hinge);
  const front = new THREE.Group(); hinge.add(front); front.add(box(.34, .006, .26, coverM, .17, .003, 0)); const fin = box(.33, .002, .25, coverIn, .17, -.001, 0); front.add(fin);
  // the pop-up "investment" (generic: a golden tower with a little plane) unfolds from the open folder's page
  const pop = new THREE.Group(); folder.add(pop); pop.position.set(.17, .02, 0);
  const gold = M(0xe2b544, { metalness: .65, roughness: .3 });
  const tower = new THREE.Group(); pop.add(tower);
  for (let i = 0; i < 5; i++) { const b = box(.08 - i * .012, .06, .08 - i * .012, gold, 0, .03 + i * .06, 0); tower.add(b); }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(.012, .08, 5), gold); spire.position.y = .34; tower.add(spire);
  const plane = new THREE.Group(); pop.add(plane); const pl = box(.07, .012, .014, M(0xffffff), 0, 0, 0); plane.add(pl, box(.016, .004, .08, M(0xffffff), .005, 0, 0));
  const ledger = new THREE.Group(); scene.add(ledger);
  const lb = box(.3, .03, .22, M(0x2c3e5c), .15, .015, 0); ledger.add(lb);
  const lh = new THREE.Group(); lh.position.set(0, .03, 0); ledger.add(lh); lh.add(box(.3, .008, .22, M(0x2c3e5c), .15, .004, 0));
  const [pc, pg] = mkCanvas(600, 440); const pageTex = canvasTex(pc);
  const page = new THREE.Mesh(new THREE.PlaneGeometry(.29, .21), new THREE.MeshStandardMaterial({ map: pageTex, roughness: .9 })); page.rotation.x = -Math.PI / 2; page.position.set(.15, .031, 0); ledger.add(page);
  // ledger page: columns of figures, the last ones in red and falling
  pg.fillStyle = '#f4ecd8'; pg.fillRect(0, 0, 600, 440); pg.strokeStyle = 'rgba(60,90,140,.35)'; pg.lineWidth = 2; for (let y = 40; y < 440; y += 32) { pg.beginPath(); pg.moveTo(20, y); pg.lineTo(580, y); pg.stroke(); }
  pg.font = '600 26px "Barlow Condensed"'; const vals = ['+ + + + +', '+ + + +', '+ + +', '+ +', '+', '−', '− −', '− − −', '− − − −', '− − − − −', '− − − − − −'];
  vals.forEach((v, i) => { pg.fillStyle = v.startsWith('−') ? '#c0392b' : '#24523a'; pg.fillText(v, 380, 64 + i * 32); pg.fillStyle = '#4a4038'; pg.fillText('· · · · · ·', 40, 64 + i * 32); });
  pageTex.needsUpdate = true;
  ledger.position.set(.12, .79, -.62); ledger.visible = false;
  // characters as cards (canvas px → metres: 600 px/m). Official seated behind the desk; assistant standing.
  const off = makeOfficial(), ast = makeAssistant();
  off.draw({ hideLegs: true, split: true }); ast.draw({});
  const offCard = card(off.canvas, { pos: [-.25, .52, -1.12], anchor: [off.spec.w / 2, off.spec.hipY], shadow: off.shadow, shadowOff: [.05, -.03, -.03] });
  const offFront = card(off.front, { pos: [-.25, .52, -1.12], anchor: [off.spec.w / 2, off.spec.hipY], order: 10 });
  // the near arm is the same plane as the body but drawn last without depth test: a cut-out part laid over the desk
  offFront.mesh.material.depthTest = false; offFront.mesh.material.depthWrite = false;
  scene.add(offCard.group, offFront.group);
  const astCard = card(ast.canvas, { pos: [.55, ast.spec.legL1 / 600 + ast.spec.legL2 / 600 + .02, -.62], anchor: [ast.spec.w / 2, ast.spec.hipY], shadow: ast.shadow, shadowOff: [.05, -.02, -.03] });
  scene.add(astCard.group);
  for (const c of [offCard, offFront, astCard]) c.mesh.castShadow = false;
  // ground contact shadow for the assistant (soft ellipse on the floor)
  const [sc2, sg2] = mkCanvas(256, 128); const gr = sg2.createRadialGradient(128, 64, 4, 128, 64, 120); gr.addColorStop(0, 'rgba(20,12,6,.55)'); gr.addColorStop(1, 'rgba(20,12,6,0)'); sg2.fillStyle = gr; sg2.fillRect(0, 0, 256, 128);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(.6, .3), new THREE.MeshBasicMaterial({ map: canvasTex(sc2), transparent: true, depthWrite: false })); contact.rotation.x = -Math.PI / 2; contact.position.set(.55, .002, -.6); scene.add(contact);
  const cam = new THREE.PerspectiveCamera(40, 1080 / 1920, .02, 50);
  return { scene, cam, L, wall, board, bc, bg, flag, desk, model, islandMesh, folder, hinge, front, pop, tower, plane, ledger, lh, off, ast, offCard, offFront, astCard, contact };
}
