// sheet.js — one model-sheet view per render (?mode=sheet&char=robot|dog|pair&yaw=deg&cam=full|face|hands|bay|side&expr=…&rig=1)
// The views are tiled into model sheets by tools/compose_sheets.py.
import * as THREE from 'three';
export const ROBOT_EXPR = {
  neutral: { eyes: { L: { up: .12, lo: .04 }, R: { up: .12, lo: .04 } } },
  curious: { eyes: { L: { up: .04, lo: .02 }, R: { up: .2, upT: -.15, lo: .02 }, look: [.4, .2] }, head: { roll: .18, pitch: -.05 } },
  worried: { eyes: { L: { up: .3, upT: .42, lo: .1 }, R: { up: .3, upT: .42, lo: .1 }, look: [0, -.3] }, head: { pitch: .15 } },
  hesitant: { eyes: { L: { up: .42, upT: .25, lo: .14 }, R: { up: .42, upT: .25, lo: .14 }, look: [0, -1] }, head: { pitch: .38 } },
  fading: { eyes: { glow: .35, L: { up: .58, upT: .15, lo: .2 }, R: { up: .58, upT: .15, lo: .2 }, look: [0, -.6] }, head: { pitch: .3, roll: -.12 } },
  off: { eyes: { glow: 0, L: { up: .62, lo: .42 }, R: { up: .62, lo: .42 } }, head: { pitch: .45, roll: -.18 }, charge: 0 },
  waking: { eyes: { glow: .6, L: { up: .45, lo: .22 }, R: { up: .4, lo: .2 } }, head: { pitch: .1 } },
  happy: { eyes: { L: { up: .02, lo: .5, loT: -.25 }, R: { up: .02, lo: .5, loT: -.25 } }, head: { roll: -.12, pitch: -.12 } },
};
export const DOG_EXPR = {
  off: { eyes: { on: 0, lid: .95 }, led: 'red', ears: { L: [1.2, .5], R: [1.2, .5] }, jaw: 0, neck: -.35, head: { pitch: .35 } },
  waking: { eyes: { on: .5, lid: .5 }, led: 'green', ears: { L: [.6, .3], R: [.2, .1] } },
  alert: { eyes: { on: 1, lid: .05 }, led: 'green', ears: { L: [-.25, -.15], R: [-.25, -.15] }, head: { roll: .2 } },
  happy: { eyes: { on: 1, lid: .3 }, led: 'green', ears: { L: [.5, .4], R: [.5, .4] }, jaw: .35 },
  bite: { eyes: { on: 1, lid: .15 }, led: 'green', ears: { L: [.2, 0], R: [.2, 0] }, jaw: .55, head: { pitch: .2 } },
};
export function setup({ scene, camera, robot, dog, battery, Q, V, R, D }) {
  const char = Q.get('char') || 'robot', yaw = +(Q.get('yaw') || 0) * Math.PI / 180, camK = Q.get('cam') || 'full', expr = Q.get('expr') || 'neutral';
  const pose = Q.get('pose') || 'stand';
  robot.root.visible = char !== 'dog'; dog.root.visible = char !== 'robot'; battery.visible = false;
  const markers = new THREE.Group(); scene.add(markers);
  const mk = (p, c = '#ff2a2a', r = .22) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: .95 })); m.renderOrder = 10; m.position.copy(p); markers.add(m); };
  function draw() {
    markers.clear();
    // —— robot ——
    if (char !== 'dog') {
      robot.root.position.set(char === 'pair' ? -4.5 : 0, 0, 0); robot.root.rotation.y = char === 'pair' ? .35 : 0;
      const E = ROBOT_EXPR[expr] || ROBOT_EXPR.neutral, P = { eyes: E.eyes, head: E.head, charge: E.charge, antenna: [0, .05], feet: { L: { p: [-R.hipX, 0, 0] }, R: { p: [R.hipX, 0, 0] } } };
      if (pose === 'bay') { P.hatch = 1; P.hands = { R: { p: [1.1, R.standPelvis + 1.9, 2.6], grip: .1 } }; battery.visible = true; }
      if (pose === 'reach') { P.hands = { R: { p: [2.6, 7.6, 2.4], grip: .1 }, L: { p: [-2.2, 4.0, 1.4], grip: .6 } }; }
      if (pose === 'kneel') { P.pelvis = [0, 2.3, -.6]; P.body = { pitch: .32 }; P.feet = { L: { p: [-R.hipX, 0, 1.3] }, R: { p: [R.hipX, 0, -2.4], pitch: -.0 } }; P.hands = { R: { p: [1.0, 2.0, 3.6], grip: 0 }, L: { p: [-1.6, 3.3, 1.6], grip: .5 } }; }
      if (pose === 'grip') { P.hands = { R: { p: [1.3, 6.8, 3.2], grip: .9, dir: [0, 0, 1] }, L: { p: [-1.3, 6.8, 3.2], grip: 0, dir: [0, 0, 1] } }; }
      const st = robot.pose(P);
      if (pose === 'bay') { battery.position.copy(robot.torso.localToWorld(V(0, .78, .55))); battery.quaternion.copy(robot.torso.getWorldQuaternion(new THREE.Quaternion())); }
      if (pose === 'grip') { battery.visible = true; battery.position.copy(st.hand[1].tip).add(V(0, -.75, .25)); battery.quaternion.identity(); battery.userData.set(1); }
      if (Q.get('rig') === '1') {
        robot.arms.forEach(A => { mk(A.up.position); mk(A.fo.position); mk(A.hand.position, '#ffb020'); });
        robot.legs.forEach(L => { mk(L.th.position); mk(L.sn.position); mk(robot.state.foot[L.s].ankle, '#ffb020'); });
        mk(robot.torso.localToWorld(V(0, R.torsoH + .4, 0)), '#3aa0ff', .26); mk(robot.torso.position, '#3aa0ff', .3);
      }
    }
    // —— dog ——
    if (char !== 'robot') {
      dog.root.position.set(char === 'pair' ? 4.2 : 0, 0, char === 'pair' ? 1.5 : 0); dog.root.rotation.y = char === 'pair' ? -.75 : 0;
      const E = DOG_EXPR[char === 'pair' ? 'alert' : expr] || DOG_EXPR.alert, P = { ...E };
      if (pose === 'lie' || expr === 'off') { P.body = { p: [0, 1.05, 0], pitch: .04, roll: .05 }; P.feet = { FL: [-1.25, 0, 2.6], FR: [1.15, 0, 2.4], HL: [-1.3, 0, -.4], HR: [1.25, 0, -.6] }; P.tail = { pitch: [-.4, -.2, -.1, 0], yaw: [.3, .2, .1, 0] }; }
      if (pose === 'hatch') { P.hatch = 1; battery.visible = true; }
      if (pose === 'wag') P.tail = { yaw: [.5, .4, .3, .2], pitch: [.7, .2, .1, 0] };
      const st = dog.pose(P);
      if (pose === 'hatch') { battery.position.copy(dog.body.localToWorld(V(0, -.7, 0))); battery.quaternion.copy(dog.body.getWorldQuaternion(new THREE.Quaternion())); }
      if (Q.get('rig') === '1') {
        dog.legs.forEach(L => { mk(L.up.position); mk(L.lo.position); mk(st.paw[L.id].p, '#ffb020'); });
        dog.tail.forEach(g => mk(g.getWorldPosition(V()), '#3aa0ff', .18)); mk(dog.jaw.getWorldPosition(V()), '#3aa0ff', .18);
        dog.ears.forEach(E => mk(E.flap.getWorldPosition(V()), '#3aa0ff', .16));
      }
    }
    // —— camera ——
    const presets = {
      full: char === 'dog' ? { t: [0, 2.7, 0], d: 24, el: .12 } : char === 'pair' ? { t: [0, 4.8, 0], d: 40, el: .14 } : { t: [0, 5.7, 0], d: 36, el: .1 },
      face: { t: [0, 9.3, 0], d: 12, el: .02 }, dogface: expr === 'off' ? { t: [0, 1.6, 1.8], d: 11, el: .2 } : { t: [0, 3.9, 1.8], d: 11, el: .08 },
      hands: { t: [0, 6.6, 2.6], d: 12, el: .12 }, bay: { t: [.3, 6.2, 1.0], d: 12, el: .1 }, dogback: { t: [0, 3.6, 0], d: 14, el: .7 },
    };
    const c = presets[camK] || presets.full, tg = V(...c.t);
    camera.fov = 30; camera.position.set(tg.x + Math.sin(yaw) * c.d * Math.cos(c.el), tg.y + Math.sin(c.el) * c.d, tg.z + Math.cos(yaw) * c.d * Math.cos(c.el));
    camera.updateProjectionMatrix(); camera.lookAt(tg);
    window.DBG.post.dof.focus = camera.position.distanceTo(tg); window.DBG.post.dof.aper = 0; window.DBG.post.dof.maxCoc = 0;
  }
  return { draw, dur: 1 };
}
