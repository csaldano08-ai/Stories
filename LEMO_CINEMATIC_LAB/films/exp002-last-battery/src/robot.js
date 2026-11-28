// robot.js — the little robot, built from bricks. Rigid parts on joints; legs and arms solved by two-bone IK every frame.
// Units: 1 = one stud (8 mm). Character-local space: y up, the robot faces +z. Height ≈ 11.3 studs.
import * as THREE from 'three';
import { COL, BRICK, PLATE, plastic, part, boxGeo, cylGeo, ballGeo, roundPlateGeo, brickGeo, ledMat, metalMat, rubberMat } from './bricks.js';
import { V, twoBone, place } from './ik.js';

export const R = {
  ankleH: .55, shin: 2.0, thigh: 2.0, hipX: .82, upper: 1.6, fore: 1.5, palm: .55, shX: 1.78, shY: 2.55,
  torsoH: 3.0, neck: .35, headH: 2.2, standPelvis: 0, footLen: 1.6,
};
R.standPelvis = R.ankleH + R.shin + R.thigh - .02;   // 4.53: legs almost straight when standing
export const ROBOT_COL = { body: COL.white, trim: COL.yellow, joint: '#3c4146', visor: '#11161b', foot: '#5b6066' };

function seg(len, r, color) {   // a limb segment: round bricks along -Y from the pivot
  const g = new THREE.Group(), m = part(cylGeo(r, len - .12, 28), plastic(color)); m.position.y = -len + .06; g.add(m);
  const band = part(cylGeo(r + .03, .12, 28), plastic(ROBOT_COL.trim)); band.position.y = -len * .5 - .06; g.add(band);   // a yellow 1×1 round plate halfway
  return g;
}
function knuckle(r = .44, w = .56, color = ROBOT_COL.joint) {   // hinge: disc whose axis is local X
  const g = new THREE.Group(), m = part(cylGeo(r, w, 28), plastic(color)); m.rotation.z = Math.PI / 2; m.position.x = w / 2; g.add(m);
  const cap = part(cylGeo(r * .45, w + .08, 18), metalMat('#a6adb3', .35)); cap.rotation.z = Math.PI / 2; cap.position.x = w / 2 + .04; g.add(cap);
  return g;
}

export function makeRobot() {
  const root = new THREE.Group(); root.name = 'robot';
  const mats = { eye: ledMat('#5fd2ff', { base: '#9adcff', max: 3.2, trans: .2 }), core: ledMat('#bff0ff', { max: 4, trans: 0 }), amber: ledMat('#ffad33', { max: 3, trans: .2 }), charge: ledMat('#59d8ff', { max: 2.6, trans: .2 }) };
  // —— torso (pivot = pelvis) ——
  const torso = new THREE.Group(); root.add(torso);
  const pelvisPlate = part(brickGeo(3, 2, PLATE), plastic(ROBOT_COL.joint)); pelvisPlate.position.y = -.25; torso.add(pelvisPlate);
  const H = R.torsoH, add = (geo, col, x, y, z, o = {}) => { const m = part(geo, o.mat || plastic(col)); m.position.set(x, y, z); torso.add(m); return m; };
  add(boxGeo(3.0, H - .3, 1.05, .1), ROBOT_COL.body, 0, .15 + (H - .3) / 2, -.48);             // back slab
  for (const s of [-1, 1]) add(boxGeo(.6, H - .3, 1.0, .08), ROBOT_COL.body, s * 1.2, .15 + (H - .3) / 2, .52);   // side pillars
  add(boxGeo(1.8, .62, 1.0, .08), ROBOT_COL.body, 0, H - .46, .52);                                // top bar
  add(boxGeo(1.8, .5, 1.0, .08), ROBOT_COL.body, 0, .4, .52);                                      // bottom bar
  const bay = add(boxGeo(1.78, 1.73, .1, .03), '#1e2328', 0, 1.53, .1);                             // bay back wall (dark)
  add(boxGeo(1.78, .08, .9, .02), '#2a3036', 0, .66, .52); add(boxGeo(1.78, .08, .9, .02), '#2a3036', 0, 2.4, .52);   // bay floor/ceiling
  const contacts = add(boxGeo(.5, .14, .3, .03), '#b08d2e', 0, .73, .4, { mat: metalMat('#c9a248', .3) });   // gold contacts at the bay floor
  const shoulderPlate = add(brickGeo(3, 2, PLATE), ROBOT_COL.body, 0, H - .15, 0);
  for (const s of [-1, 1]) add(roundPlateGeo(.5, PLATE), ROBOT_COL.trim, s * 1.2, H + .25, 0);     // yellow shoulder caps
  // charge LEDs under the bay + emergency LED (amber) + the side power port
  const chargeLeds = [-.45, 0, .45].map(x => add(cylGeo(.13, .1, 16), '#000', x, .38, 1.03, { mat: mats.charge.clone() }));
  chargeLeds.forEach(m => { m.rotation.x = Math.PI / 2; m.material.userData = { ...mats.charge.userData, set: v => { m.material.emissiveIntensity = 2.6 * v; } }; });
  const emergency = add(cylGeo(.14, .1, 16), '#000', -1.2, H - .55, 1.03, { mat: mats.amber }); emergency.rotation.x = Math.PI / 2;
  const port = new THREE.Group(); port.position.set(1.5, 1.05, .5); torso.add(port);
  { const ring = part(new THREE.TorusGeometry(.3, .07, 12, 28), metalMat('#b7bdc2', .28)); ring.rotation.y = Math.PI / 2; ring.position.x = .02; port.add(ring);
    const hole = part(cylGeo(.24, .16, 24), plastic('#090b0d')); hole.rotation.z = -Math.PI / 2; hole.position.x = .02; port.add(hole);
    const pin = part(cylGeo(.06, .12, 12), metalMat('#d9b25a', .25)); pin.rotation.z = -Math.PI / 2; pin.position.x = -.08; port.add(pin); }
  // the chest hatch: hinged on its left edge; a small window shows the battery's glow when closed
  const hatch = new THREE.Group(); hatch.position.set(-.9, 1.53, 1.04); torso.add(hatch);
  { const door = part(boxGeo(1.8, 1.74, .14, .05), plastic(ROBOT_COL.trim)); door.position.x = .9; hatch.add(door);
    const win = part(boxGeo(.9, .6, .06, .03), new THREE.MeshPhysicalMaterial({ color: '#7fd7ff', transparent: true, opacity: .55, roughness: .08, clearcoat: 1 })); win.position.set(.9, .25, .07); hatch.add(win);
    const handle = part(boxGeo(.16, .5, .14, .05), plastic(ROBOT_COL.joint)); handle.position.set(1.6, -.35, .12); hatch.add(handle);
    for (const y of [-.6, .6]) { const k = part(cylGeo(.09, .3, 12), metalMat()); k.position.set(0, y - .15, 0); hatch.add(k); } }
  // —— neck + head ——
  const neck = new THREE.Group(); neck.position.y = H + .25; torso.add(neck);
  neck.add(Object.assign(part(roundPlateGeo(.5, .4, false), plastic(ROBOT_COL.joint)), {}));
  const head = new THREE.Group(); head.position.y = .38; neck.add(head);
  const hb = part(boxGeo(3.1, 2.2, 2.4, .32), plastic(ROBOT_COL.body)); hb.position.y = 1.1; head.add(hb);
  const visor = part(boxGeo(2.72, 1.78, .16, .24), new THREE.MeshPhysicalMaterial({ color: ROBOT_COL.visor, roughness: .08, clearcoat: 1, clearcoatRoughness: .04, metalness: .2 })); visor.position.set(0, 1.16, 1.2); head.add(visor);
  const topPlate = part(brickGeo(2, 2, PLATE), plastic(ROBOT_COL.trim)); topPlate.position.set(0, 2.2, -.1); head.add(topPlate);
  for (const s of [-1, 1]) { const bolt = part(roundPlateGeo(.5, .3, false), plastic(ROBOT_COL.trim)); bolt.rotation.z = s * Math.PI / 2; bolt.position.set(s * 1.55, 1.1, 0); head.add(bolt); }
  const grille = part(boxGeo(.7, .1, .1, .04), plastic('#3a4047')); grille.position.set(0, .42, 1.3); head.add(grille);
  // antenna: bar + glowing tip, wobbles with follow-through (rotation set per frame)
  const antenna = new THREE.Group(); antenna.position.set(.55, 2.6, -.1); head.add(antenna);
  { const bar = part(cylGeo(.07, 1.1, 10), metalMat('#9ea6ad', .3)); antenna.add(bar); const tip = part(ballGeo(.2), mats.eye); tip.position.y = 1.15; antenna.add(tip); }
  // eyes: glowing lenses in the visor, with sliding/tilting dark lids (the robot's whole face)
  const eyes = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * .66, 1.2, 1.29); head.add(g);
    const lens = part(cylGeo(.43, .1, 36), mats.eye); lens.rotation.x = Math.PI / 2; g.add(lens);
    const ring = part(new THREE.TorusGeometry(.43, .05, 10, 36), metalMat('#7f8a93', .3)); ring.position.z = .1; g.add(ring);
    const core = part(cylGeo(.17, .12, 24), mats.core); core.rotation.x = Math.PI / 2; core.position.z = .03; g.add(core);
    const lidMat = new THREE.MeshPhysicalMaterial({ color: '#0e1216', roughness: .35, clearcoat: .5, clearcoatRoughness: .2 });
    const up = new THREE.Group(), lo = new THREE.Group(); g.add(up, lo);
    const upM = part(boxGeo(1.02, .42, .06, .04), lidMat); upM.position.y = .21; up.add(upM);
    const loM = part(boxGeo(1.02, .42, .06, .04), lidMat); loM.position.y = -.21; lo.add(loM);
    up.position.z = lo.position.z = .16;
    return { g, lens, core, up, lo, s };
  });
  // —— arms ——
  const arms = [-1, 1].map(s => {
    const sh = knuckle(.5, .5); torso.add(sh);   // placeholder: shoulder joint moves with torso
    sh.position.set(s * (R.shX - .2), R.shY, 0); sh.rotation.y = s < 0 ? Math.PI : 0;
    const up = seg(R.upper, .4, ROBOT_COL.body), fo = seg(R.fore, .38, ROBOT_COL.body); root.add(up, fo);
    const elbow = knuckle(.42, .62); up.add(elbow); elbow.position.set(-.31, -R.upper, 0);
    const hand = new THREE.Group(); root.add(hand);
    const palm = part(boxGeo(.66, R.palm, .72, .12), plastic(ROBOT_COL.joint)); palm.position.y = -R.palm / 2; hand.add(palm);
    const wrist = part(cylGeo(.3, .2, 18), plastic(ROBOT_COL.trim)); wrist.position.y = -.12; hand.add(wrist);
    // claw: two fingers + one opposed thumb, two segments each (3 digits, by design)
    const digit = (x, z, side) => { const d1 = new THREE.Group(); d1.position.set(x, -R.palm, z); hand.add(d1);
      const a = part(boxGeo(.18, .42, .18, .06), plastic(ROBOT_COL.joint)); a.position.y = -.21; d1.add(a);
      const d2 = new THREE.Group(); d2.position.y = -.42; d1.add(d2); const b = part(boxGeo(.16, .36, .16, .06), metalMat('#aab1b7', .32)); b.position.y = -.18; d2.add(b);
      return { d1, d2, side }; };
    const digits = [digit(-.2, .24, 1), digit(.2, .24, 1), digit(0, -.26, -1)];
    return { s, sh, up, fo, hand, digits };
  });
  // —— legs ——
  const legs = [-1, 1].map(s => {
    const th = seg(R.thigh, .44, ROBOT_COL.body), sn = seg(R.shin, .44, ROBOT_COL.body); root.add(th, sn);
    const knee = knuckle(.48, .7); th.add(knee); knee.position.set(-.35, -R.thigh, 0);
    const hipJ = knuckle(.46, .62); th.add(hipJ); hipJ.position.set(-.31, 0, 0);
    const foot = new THREE.Group(); root.add(foot);
    const sole = part(boxGeo(1.25, .42, 2.3, .14), plastic(ROBOT_COL.foot)); sole.position.set(0, .21, .35); foot.add(sole);
    const toe = part(boxGeo(1.15, .3, .55, .12), plastic(ROBOT_COL.trim)); toe.position.set(0, .5, 1.12); foot.add(toe);
    const ank = part(ballGeo(.36), plastic(ROBOT_COL.joint)); ank.position.y = R.ankleH; foot.add(ank);
    return { s, th, sn, foot };
  });
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  const q = new THREE.Quaternion(), e = new THREE.Euler();
  const toRoot = (local) => local.clone().applyQuaternion(q).add(torso.position);   // torso-local → robot-local
  const state = { hand: [], foot: [], port: V(), bayWorld: V() };

  // pose: { pelvis:[x,y,z], body:{yaw,pitch,roll}, head:{yaw,pitch,roll}, feet:{L:{p:[x,y,z],yaw,pitch}, R}, hands:{L:{p, grip, roll, dir}, R},
  //         eyes:{glow, look:[x,y], L:{up,upT,lo,loT}, R}, hatch, antenna:[rx,rz], emergency, charge }
  function pose(P) {
    const pv = V(...(P.pelvis || [0, R.standPelvis, 0]));
    e.set(P.body?.pitch || 0, P.body?.yaw || 0, P.body?.roll || 0, 'YXZ'); q.setFromEuler(e);
    torso.position.copy(pv); torso.quaternion.copy(q);
    const fwd = V(0, 0, 1).applyQuaternion(q); fwd.y = 0; fwd.normalize();
    const side = V(1, 0, 0).applyQuaternion(q);
    // head
    neck.rotation.set(0, (P.head?.yaw || 0), 0); head.rotation.set(P.head?.pitch || 0, 0, P.head?.roll || 0);
    antenna.rotation.set(P.antenna?.[0] || 0, 0, P.antenna?.[1] || 0);
    hatch.rotation.y = -(P.hatch || 0) * 1.95;
    // legs: feet are targets in robot-local space (planted feet stay put → foot lock)
    legs.forEach(L => {
      const F = P.feet?.[L.s < 0 ? 'L' : 'R'] || { p: [L.s * R.hipX, 0, 0] };
      const fp = V(...F.p); L.foot.position.copy(fp); L.foot.rotation.set(F.pitch || 0, F.yaw ?? (P.body?.yaw || 0), 0, 'YXZ');
      const ankle = fp.clone().add(V(0, R.ankleH, 0));
      const hip = toRoot(V(L.s * R.hipX, -.12, 0));
      const pole = hip.clone().addScaledVector(fwd, 6).add(V(0, -1.5, 0));
      const s = twoBone(hip, ankle, R.thigh, R.shin, pole);
      place(L.th, hip, s.b, side); place(L.sn, s.b, s.c, side);
      state.foot[L.s] = { ankle: s.c.clone(), clamped: s.clamped };
    });
    // arms
    arms.forEach(A => {
      const H2 = P.hands?.[A.s < 0 ? 'L' : 'R'] || {};
      const shoulder = toRoot(V(A.s * R.shX, R.shY, 0));
      const tgt = H2.p ? V(...H2.p) : shoulder.clone().add(V(A.s * .3, -(R.upper + R.fore) * .96, .2));
      const pole = shoulder.clone().addScaledVector(fwd, -3).addScaledVector(side, A.s * 2.5).add(V(0, -2, 0)).add(V(...(H2.pole || [0, 0, 0])));
      const s = twoBone(shoulder, tgt, R.upper, R.fore, pole);
      const hingeAx = s.b.clone().sub(shoulder).cross(s.c.clone().sub(s.b)).normalize();
      const ax = hingeAx.lengthSq() > .01 ? hingeAx.multiplyScalar(-A.s) : side.clone();
      place(A.up, shoulder, s.b, ax); place(A.fo, s.b, s.c, ax);
      // hand continues the forearm unless a direction is given; roll turns the claw about the forearm
      const dir = H2.dir ? V(...H2.dir).normalize() : s.c.clone().sub(s.b).normalize();
      const rollAx = ax.clone().applyAxisAngle(dir, H2.roll || 0);
      place(A.hand, s.c, s.c.clone().add(dir), rollAx);
      const grip = H2.grip ?? .2;
      A.digits.forEach(d => { d.d1.rotation.x = d.side * (-.15 - grip * .75); d.d2.rotation.x = d.side * (-.1 - grip * .9); });
      state.hand[A.s] = { wrist: s.c.clone(), tip: s.c.clone().addScaledVector(dir, R.palm + .55), dir, clamped: s.clamped };
    });
    // face
    const glow = P.eyes?.glow ?? 1;
    mats.eye.userData.set(glow * .9); mats.core.userData.set(glow);
    eyes.forEach(E => {
      const k = P.eyes?.[E.s < 0 ? 'L' : 'R'] || {}, u = Math.min(1, (k.up ?? .12)), l = Math.min(1, (k.lo ?? .05));
      E.up.position.y = .45 - u * .45; E.up.rotation.z = -E.s * (k.upT || 0);   // upT > 0: inner end up (worried), < 0: inner end down (cross)
      E.lo.position.y = -.45 + l * .45; E.lo.rotation.z = E.s * (k.loT || 0);
      E.core.position.x = (P.eyes?.look?.[0] || 0) * .12; E.core.position.y = (P.eyes?.look?.[1] || 0) * .12;
    });
    mats.amber.userData.set(P.emergency || 0);
    chargeLeds.forEach((m, i) => m.material.userData.set(Math.min(1, Math.max(0, (P.charge ?? glow) * 3 - i))));
    root.updateMatrixWorld(true);
    state.port.copy(port.getWorldPosition(V())); state.bayWorld.copy(bay.getWorldPosition(V())).add(V(0, 0, 0));
    return state;
  }
  return { root, torso, head, hatch, eyes, arms, legs, port, bay, contacts, mats, pose, state };
}

// the battery: a translucent glowing cell with white caps and three charge bars (a separate object: it is handed over, never swapped)
export function makeBattery() {
  const g = new THREE.Group(); g.name = 'battery';
  const glow = ledMat('#59d8ff', { base: '#8fe3ff', max: 2.4, trans: .55 });
  const body = part(boxGeo(.86, 1.12, .56, .12), glow); body.position.y = .7; g.add(body);
  for (const y of [.07, 1.33]) { const cap = part(boxGeo(.92, .14, .62, .05), plastic(COL.white)); cap.position.y = y; g.add(cap); }
  const term = part(cylGeo(.12, .14, 14), metalMat('#c9a248', .3)); term.position.y = 1.4; g.add(term);
  const bars = [0, 1, 2].map(i => { const m = part(boxGeo(.5, .16, .05, .03), new THREE.MeshStandardMaterial({ color: '#0b0f12', emissive: '#bff3ff', emissiveIntensity: 0 })); m.position.set(0, .4 + i * .3, .3); g.add(m); return m; });
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.userData.set = (level, glowK = 1) => { glow.userData.set(glowK * .8); bars.forEach((m, i) => m.material.emissiveIntensity = (level * 3 - i > .5 ? 2.2 : 0) * glowK); };
  g.userData.set(1);
  return g;
}
