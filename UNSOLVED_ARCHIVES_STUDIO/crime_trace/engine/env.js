// env.js — CRIME TRACE environment kit. Everything is generated from ONE plan (PLAN: walls with openings, doors,
// furniture footprints, all in metres on a 0.05 m grid), so the same data draws the archive floor plan and builds the
// 3D set (ARCHIVE RECONSTRUCTION keeps every element where the plan puts it). Modular pieces: wall runs with skirting
// and wainscot, door leaf with frame and lever handle (hinged), ceiling lamps, desk, chair, filing cabinets, shelf,
// window with blinds, desk lamp, papers, the evidence folder. Materials come from the style (`M(kind)`), so the kit
// is shared by all five variants. Each element carries userData.plan = { kind, x, z, w, d, h } for the plan view.
import * as THREE from 'three';

export const PLAN = {
  walls: [   // [x0, z0, x1, z1, height, openings[{ at (m from start), w, h, door? }]]
    [-.9, 0, -.9, 7, 2.8, [{ at: 2.0, w: .9, h: 2.1, door: 'side' }, { at: 4.6, w: .9, h: 2.1, door: 'side' }]],
    [.9, 0, .9, 7, 2.8, [{ at: 3.3, w: .9, h: 2.1, door: 'side' }]],
    [-.9, 0, .9, 0, 2.8, []],
    [-2.6, 7, 2.6, 7, 2.8, [{ at: 2.6, w: .9, h: 2.1, door: 'main' }]],
    [-2.6, 7, -2.6, 11.6, 2.8, []], [2.6, 7, 2.6, 11.6, 2.8, [{ at: 1.2, w: 1.6, h: 1.45, sill: .85, window: true }]],
    [-2.6, 11.6, 2.6, 11.6, 2.8, [{ at: 1.6, w: 2.0, h: 1.5, sill: .9, window: true }]],
  ],
  door: { hinge: [-.45, 7], w: .9, h: 2.08, t: .045 },
  furniture: [
    { kind: 'desk', x: .9, z: 9.95, w: 1.6, d: .8, h: .76, yaw: 0 }, { kind: 'chair', x: .9, z: 10.75, w: .5, d: .5, h: .9, yaw: Math.PI },
    { kind: 'cabinet', x: -2.3, z: 8.0, w: .5, d: .62, h: 1.32, yaw: Math.PI / 2 }, { kind: 'cabinet', x: -2.3, z: 8.55, w: .5, d: .62, h: 1.32, yaw: Math.PI / 2 },
    { kind: 'shelf', x: -2.42, z: 10.3, w: 1.6, d: .32, h: 2.0, yaw: Math.PI / 2 }, { kind: 'coatrack', x: 2.25, z: 7.5, w: .4, d: .4, h: 1.8, yaw: 0 },
    { kind: 'lamp', x: 1.45, z: 10.1, w: .2, d: .2, h: .45, yaw: 0, on: 'desk' }, { kind: 'folder', x: .66, z: 9.66, w: .24, d: .32, h: .02, yaw: .12, on: 'desk', evidence: true },
    { kind: 'papers', x: 1.15, z: 9.9, w: .3, d: .25, h: .01, yaw: -.3, on: 'desk' }, { kind: 'phone', x: .3, z: 10.05, w: .2, d: .2, h: .1, yaw: .4, on: 'desk' },
  ],
  lamps: [[0, 1.4], [0, 3.6], [0, 5.8], [0, 9.3]],
};

const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
function wallRun(x0, z0, x1, z1, H, openings, M, t = .12) {   // a straight wall with rectangular openings, skirting and wainscot rail
  const g = new THREE.Group(), L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0); g.position.set(x0, 0, z0); g.rotation.y = -ang;
  const ops = [...openings].sort((a, b) => a.at - b.at); let cur = 0;
  const piece = (a, b, y0, y1, mat = M('wall')) => { if (b - a < 1e-3 || y1 - y0 < 1e-3) return; const m = box(b - a, y1 - y0, t, mat); m.position.set((a + b) / 2, (y0 + y1) / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m); };
  const trim = (a, b) => { if (b - a < 1e-3) return; for (const sz of [1, -1]) { const sk = box(b - a, .12, .02, M('trim')); sk.position.set((a + b) / 2, .06, sz * (t / 2 + .01)); g.add(sk);
      const rl = box(b - a, .04, .025, M('trim')); rl.position.set((a + b) / 2, .95, sz * (t / 2 + .012)); g.add(rl); const wn = box(b - a, .89, .006, M('wainscot')); wn.position.set((a + b) / 2, .505, sz * (t / 2 + .003)); g.add(wn); } };
  for (const o of ops) { const a = o.at - o.w / 2, b = o.at + o.w / 2, sill = o.sill || 0; piece(cur, a, 0, H); trim(cur, a); piece(a, b, sill + o.h, H); if (sill) { piece(a, b, 0, sill); trim(a, b); }
    // frame / casing around the opening
    for (const [px, w] of [[a - .03, .06], [b + .03, .06]]) for (const sz of [1, -1]) { const c = box(w, sill + o.h + .06 - sill, .025, M('trim')); c.position.set(px, sill + (o.h + .06) / 2, sz * (t / 2 + .012)); g.add(c); }
    for (const sz of [1, -1]) { const c = box(o.w + .12, .06, .025, M('trim')); c.position.set(o.at, sill + o.h + .03, sz * (t / 2 + .012)); g.add(c); }
    if (o.window) { const glass = box(o.w, o.h, .01, M('glass')); glass.position.set(o.at, sill + o.h / 2, 0); g.add(glass);
      for (let k = 0; k < 18; k++) { const sl = box(o.w - .04, .012, .05, M('blind')); sl.position.set(o.at, sill + o.h - .04 - k * (o.h - .1) / 17, -t / 2 - .06); sl.rotation.x = .5; g.add(sl); } }
    if (o.door === 'side') { const leaf = box(o.w - .02, o.h - .01, .04, M('door')); leaf.position.set(o.at, o.h / 2, 0); g.add(leaf); const hd = box(.12, .02, .03, M('brass')); for (const sz of [1, -1]) { const h2 = hd.clone(); h2.position.set(b - .12, 1.0, sz * .04); g.add(h2); } }
    cur = b; }
  piece(cur, L, 0, H); trim(cur, L); g.userData.plan = { kind: 'wall', x0, z0, x1, z1, openings }; return g;
}
export function makeDoor(M) {   // hinged leaf (pivot at the hinge), panels, lever handle on both faces
  const D = PLAN.door, pivot = new THREE.Group(); pivot.position.set(D.hinge[0], 0, D.hinge[1]);
  const leaf = box(D.w - .01, D.h, D.t, M('door')); leaf.position.set(D.w / 2, D.h / 2, 0); leaf.castShadow = leaf.receiveShadow = true; pivot.add(leaf);
  for (const [y, h] of [[.55, .7], [1.5, .8]]) for (const sz of [1, -1]) { const p = box(D.w - .2, h, .012, M('doorPanel')); p.position.set(D.w / 2, y, sz * (D.t / 2 + .004)); pivot.add(p); }
  const handle = new THREE.Group(); handle.position.set(D.w - .09, 1.0, 0); pivot.add(handle);
  for (const sz of [1, -1]) { const rose = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .012, 16), M('brass')); rose.rotation.x = Math.PI / 2; rose.position.z = sz * (D.t / 2 + .006); handle.add(rose);
    const lever = new THREE.Group(); lever.position.z = sz * (D.t / 2 + .045); handle.add(lever); const stem = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .05, 10), M('brass')); stem.rotation.x = Math.PI / 2; stem.position.z = -sz * .02; lever.add(stem);
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(.011, .1, 4, 10), M('brass')); grip.rotation.z = Math.PI / 2; grip.position.x = -.06; lever.add(grip); handle.userData[sz > 0 ? 'office' : 'corridor'] = lever; }
  pivot.userData = { leaf, handle, plan: { kind: 'door', hinge: D.hinge, w: D.w } }; return pivot;
}
function makeFurniture(f, M) {
  const g = new THREE.Group(); g.position.set(f.x, f.on === 'desk' ? .76 : 0, f.z); g.rotation.y = f.yaw || 0; g.userData.plan = { ...f };
  const add = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  if (f.kind === 'desk') { add(box(f.w, .04, f.d, M('wood')), 0, f.h - .02, 0); add(box(.42, f.h - .04, f.d - .04, M('woodD')), f.w / 2 - .23, (f.h - .04) / 2, 0); add(box(.04, f.h - .04, f.d - .06, M('woodD')), -f.w / 2 + .03, (f.h - .04) / 2, 0);
    add(box(f.w - .06, .5, .02, M('woodD')), 0, f.h - .3, f.d / 2 - .06); for (let k = 0; k < 3; k++) { add(box(.36, .17, .012, M('wood')), f.w / 2 - .23, f.h - .14 - k * .2, -f.d / 2 + .018); add(box(.1, .015, .02, M('brass')), f.w / 2 - .23, f.h - .14 - k * .2, -f.d / 2 + .03); } }
  if (f.kind === 'chair') { add(box(.46, .05, .44, M('woodD')), 0, .46, 0); add(box(.46, .45, .04, M('woodD')), 0, .72, -.2); for (const [x, z] of [[-.2, -.18], [.2, -.18], [-.2, .18], [.2, .18]]) add(box(.035, .44, .035, M('iron')), x, .22, z); }
  if (f.kind === 'cabinet') { add(box(f.w, f.h, f.d, M('metal')), 0, f.h / 2, 0); for (let k = 0; k < 4; k++) { add(box(f.w - .04, f.h / 4 - .025, .01, M('metalD')), 0, f.h - (k + .5) * f.h / 4, f.d / 2 + .005); add(box(.1, .02, .02, M('brass')), 0, f.h - (k + .35) * f.h / 4, f.d / 2 + .015); add(box(.08, .035, .004, M('label')), 0, f.h - (k + .6) * f.h / 4, f.d / 2 + .012); } }
  if (f.kind === 'shelf') { add(box(f.w, .03, f.d, M('woodD')), 0, f.h, 0); for (const x of [-f.w / 2, f.w / 2]) add(box(.03, f.h, f.d, M('woodD')), x, f.h / 2, 0); for (let k = 0; k < 5; k++) { add(box(f.w, .025, f.d, M('woodD')), 0, .1 + k * .45, 0);
      let x = -f.w / 2 + .05; let i = 0; while (x < f.w / 2 - .12) { const w = .05 + ((k * 7 + i * 13) % 5) * .012, hh = .26 + ((k * 3 + i * 5) % 4) * .03; add(box(w, hh, f.d * .8, M(i % 3 ? 'binder' : 'binderB')), x + w / 2, .12 + k * .45 + hh / 2, .01); x += w + .004; i++; } } }
  if (f.kind === 'coatrack') { add(new THREE.Mesh(new THREE.CylinderGeometry(.018, .022, f.h, 10), M('woodD')), 0, f.h / 2, 0); add(new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .03, 16), M('woodD')), 0, .015, 0); const coat = add(new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, .9, 12), M('coat')), 0, 1.2, .03); }
  if (f.kind === 'lamp') { add(new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .02, 16), M('brass')), 0, .01, 0); add(new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .34, 8), M('brass')), 0, .18, 0);
    const shade = add(new THREE.Mesh(new THREE.ConeGeometry(.11, .14, 20, 1, true), M('lampShade')), -.05, .38, 0); shade.rotation.z = .5; g.userData.bulb = new THREE.Vector3(-.06, .34, 0); }
  if (f.kind === 'folder') { const fo = add(box(f.w, .012, f.d, M('folder')), 0, .006, 0); const pg = add(box(f.w - .02, .008, f.d - .02, M('paper')), .005, .014, .004); const lab = add(box(.12, .002, .04, M('label')), 0, .0125, -f.d / 2 + .05); g.userData.evidence = true; }
  if (f.kind === 'papers') for (let k = 0; k < 4; k++) { const p = add(box(.21, .002, .297, M('paper')), k * .01, .001 + k * .002, k * .008); p.rotation.y = k * .07; }
  if (f.kind === 'phone') { add(box(.18, .06, .2, M('bakelite')), 0, .03, 0); add(box(.2, .035, .05, M('bakelite')), 0, .085, 0); }
  return g;
}
export function buildSet(M, { ceiling = true } = {}) {
  const set = new THREE.Group(), parts = { walls: [], furniture: [], lamps: [] };
  const floorC = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 7), M('floorCorr')); floorC.rotation.x = -Math.PI / 2; floorC.position.set(0, 0, 3.5); floorC.receiveShadow = true; set.add(floorC);
  const floorO = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.6), M('floorOffice')); floorO.rotation.x = -Math.PI / 2; floorO.position.set(0, 0, 9.3); floorO.receiveShadow = true; set.add(floorO);
  if (ceiling) { const cc = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 7), M('ceiling')); cc.rotation.x = Math.PI / 2; cc.position.set(0, 2.8, 3.5); set.add(cc); const co = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.6), M('ceiling')); co.rotation.x = Math.PI / 2; co.position.set(0, 2.8, 9.3); set.add(co); parts.ceiling = [cc, co]; }
  for (const [x0, z0, x1, z1, h, ops] of PLAN.walls) { const w = wallRun(x0, z0, x1, z1, h, ops, M); set.add(w); parts.walls.push(w); }
  const door = makeDoor(M); set.add(door); parts.door = door;
  for (const f of PLAN.furniture) { const g = makeFurniture(f, M); set.add(g); parts.furniture.push(g); if (g.userData.evidence) parts.evidence = g; if (f.kind === 'lamp') parts.deskLamp = g; }
  for (const [x, z] of PLAN.lamps) { const l = new THREE.Group(); l.position.set(x, 2.8, z); const sh = new THREE.Mesh(new THREE.CylinderGeometry(.2, .26, .14, 20, 1, true), M('lampShade')); sh.position.y = -.42; l.add(sh);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .35, 6), M('iron')); cord.position.y = -.18; l.add(cord); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), M('bulb')); bulb.position.y = -.46; l.add(bulb); set.add(l); parts.lamps.push(l); }
  return { set, parts };
}
