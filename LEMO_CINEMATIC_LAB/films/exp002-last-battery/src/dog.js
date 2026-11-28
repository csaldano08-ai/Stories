// dog.js — the little robot dog, built from bricks: four two-bone legs (IK, planted paws), hinged ears, jaw, a 4-link tail,
// a battery hatch on its back and a status LED on its chest. Faces +z. Units: studs.
import * as THREE from 'three';
import { COL, PLATE, plastic, part, boxGeo, cylGeo, ballGeo, roundPlateGeo, brickGeo, ledMat, metalMat } from './bricks.js';
import { V, twoBone, place } from './ik.js';

export const D = { up: 1.32, lo: 1.3, pawH: .32, hipX: .9, frontZ: 1.45, backZ: -1.45, jointY: 2.72 - 3.15, bodyY: 3.15 };
export const DOG_COL = { body: COL.orange, dark: '#3c4146', muzzle: COL.white, paw: '#1f2327' };

function seg(len, r, color) { const g = new THREE.Group(), m = part(cylGeo(r, len - .1, 22), plastic(color)); m.position.y = -len + .05; g.add(m); return g; }
function knuckle(r, w, color = DOG_COL.dark) { const g = new THREE.Group(), m = part(cylGeo(r, w, 22), plastic(color)); m.rotation.z = Math.PI / 2; m.position.x = w / 2; g.add(m); return g; }

export function makeDog() {
  const root = new THREE.Group(); root.name = 'dog';
  const mats = { eye: ledMat('#8dffb5', { base: '#14201a', max: 2.6, trans: .1 }), red: ledMat('#ff3324', { base: '#5a0d08', max: 3.4, trans: .2 }), green: ledMat('#45ff7a', { base: '#0c3a18', max: 3, trans: .2 }) };
  const body = new THREE.Group(); root.add(body);
  const add = (parent, geo, col, x, y, z, mat) => { const m = part(geo, mat || plastic(col)); m.position.set(x, y, z); parent.add(m); return m; };
  // torso shell around a battery bay (open at the top, under the hatch)
  add(body, boxGeo(2.3, .5, 4.1, .12), DOG_COL.dark, 0, -.62, 0);                               // belly plate
  for (const s of [-1, 1]) add(body, boxGeo(.6, 1.3, 4.0, .14), DOG_COL.body, s * .85, .1, 0);   // flanks
  add(body, boxGeo(1.1, 1.3, 1.25, .12), DOG_COL.body, 0, .1, 1.38);                              // front block
  add(body, boxGeo(1.1, 1.3, 1.25, .12), DOG_COL.body, 0, .1, -1.38);                             // rear block
  add(body, boxGeo(1.08, .12, 1.5, .03), '#1e2328', 0, -.8, 0);                                    // bay floor (deep enough for the whole battery)
  const contacts = add(body, boxGeo(.5, .1, .3, .03), '#c9a248', 0, -.73, 0, metalMat('#c9a248', .3));
  for (const z of [-1.38, 1.38]) add(body, brickGeo(2, 1, PLATE), DOG_COL.body, 0, .75, z);   // studded plates fore and aft of the hatch
  const chest = add(body, boxGeo(1.4, 1.0, .2, .08), DOG_COL.dark, 0, .02, 2.04);
  const led = add(body, cylGeo(.2, .12, 20), '#000', 0, .05, 2.13, mats.red); led.rotation.x = Math.PI / 2;
  const ledG = add(body, cylGeo(.2, .12, 20), '#000', 0, .05, 2.13, mats.green); ledG.rotation.x = Math.PI / 2; ledG.visible = false;
  const hatch = new THREE.Group(); hatch.position.set(0, .78, .78); body.add(hatch);   // hinged at its front edge
  add(hatch, boxGeo(1.12, .14, 1.56, .05), DOG_COL.body, 0, 0, -.78); add(hatch, boxGeo(.5, .1, .16, .04), DOG_COL.dark, 0, .08, -1.4);
  // neck + head
  const neck = new THREE.Group(); neck.position.set(0, .35, 1.95); body.add(neck);
  add(neck, cylGeo(.42, .5, 18), DOG_COL.dark, 0, -.1, 0);
  const head = new THREE.Group(); head.position.set(0, .2, .25); neck.add(head);
  add(head, boxGeo(1.75, 1.3, 1.55, .26), DOG_COL.body, 0, .55, .25);
  add(head, boxGeo(1.0, .5, 1.05, .14), DOG_COL.muzzle, 0, .32, 1.35);                               // upper snout
  const nose = add(head, boxGeo(.46, .3, .2, .1), '#111417', 0, .5, 1.88);
  const jaw = new THREE.Group(); jaw.position.set(0, .1, .9); head.add(jaw);                          // hinged lower jaw (bites the connector)
  add(jaw, boxGeo(.9, .26, 1.0, .1), DOG_COL.muzzle, 0, -.06, .48); add(jaw, boxGeo(.7, .06, .5, .02), '#5a1c1c', 0, .1, .55);
  const eyes = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .42, .86, 1.03); head.add(g);
    const sock = add(g, cylGeo(.22, .06, 24), '#101417', 0, 0, -.02); sock.rotation.x = Math.PI / 2;
    const lens = add(g, cylGeo(.16, .08, 24), '#000', 0, 0, .01, mats.eye); lens.rotation.x = Math.PI / 2;
    const lid = new THREE.Group(); g.add(lid); add(lid, boxGeo(.48, .26, .05, .03), DOG_COL.body, 0, .13, .1); lid.position.y = .2;
    return { g, lid, s }; });
  const ears = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .62, 1.18, .05); head.add(g);
    add(g, boxGeo(.22, .25, .3, .06), DOG_COL.dark, 0, .02, 0);
    const flap = new THREE.Group(); flap.position.y = .12; g.add(flap); add(flap, boxGeo(.14, .72, .46, .06), DOG_COL.body, 0, .36, -.05); add(flap, boxGeo(.06, .5, .28, .03), DOG_COL.dark, -s * .07, .34, .02);
    return { g, flap, s }; });
  // tail: 4 links
  const tail = []; let tp = body; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : .45, i ? -.42 : -2.0); tp.add(g); const m = add(g, cylGeo(i < 3 ? .2 : .26, .42, 16), i < 3 ? DOG_COL.dark : DOG_COL.body, 0, 0, 0); m.rotation.x = -Math.PI / 2; m.position.z = 0; tail.push(g); tp = g; }
  // legs: shoulder/hip knuckles on the body, upper + lower segments, round black paws
  const legs = ['FL', 'FR', 'HL', 'HR'].map(id => {
    const s = id[1] === 'L' ? -1 : 1, front = id[0] === 'F';
    const hipK = knuckle(.42, .4); hipK.position.set(s * (D.hipX + .02) + (s > 0 ? 0 : -.4), D.jointY, front ? D.frontZ : D.backZ); body.add(hipK);
    const up = seg(D.up, .3, DOG_COL.dark), lo = seg(D.lo, .26, DOG_COL.body); root.add(up, lo);
    const knee = knuckle(.3, .5, DOG_COL.dark); up.add(knee); knee.position.set(-.25, -D.up, 0);
    const paw = new THREE.Group(); root.add(paw); add(paw, roundPlateGeo(.5, .32, false), DOG_COL.paw, 0, 0, .08);
    return { id, s, front, up, lo, paw };
  });
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  const q = new THREE.Quaternion(), e = new THREE.Euler();
  const state = { paw: {}, mouth: V(), hatchTop: V() };
  // pose: { body:{p:[x,y,z], yaw, pitch, roll}, head:{yaw,pitch,roll}, neck, jaw, ears:{L:[pitch,roll],R}, tail:{yaw:[…4], pitch:[…4]},
  //         feet:{FL:[x,y,z],…} (robot... dog-local, planted paws stay put), eyes:{on, lid}, led:'red'|'green'|'off', blink, hatch }
  function pose(P) {
    const bp = V(...(P.body?.p || [0, D.bodyY, 0]));
    e.set(P.body?.pitch || 0, P.body?.yaw || 0, P.body?.roll || 0, 'YXZ'); q.setFromEuler(e);
    body.position.copy(bp); body.quaternion.copy(q);
    const fwd = V(0, 0, 1).applyQuaternion(q), side = V(1, 0, 0).applyQuaternion(q);
    neck.rotation.set(-(P.neck || 0), 0, 0);
    head.rotation.set(P.head?.pitch || 0, P.head?.yaw || 0, P.head?.roll || 0, 'YXZ');
    jaw.rotation.x = P.jaw || 0;
    ears.forEach(E => { const a = P.ears?.[E.s < 0 ? 'L' : 'R'] || [0, 0]; E.flap.rotation.set(a[0], 0, E.s * (a[1] || 0)); });
    tail.forEach((g, i) => g.rotation.set((P.tail?.pitch?.[i] ?? (i ? .12 : .5)), P.tail?.yaw?.[i] || 0, 0, 'YXZ'));
    hatch.rotation.x = -(P.hatch || 0) * 1.9;
    legs.forEach(L => {
      const hip = V(L.s * D.hipX, D.jointY, L.front ? D.frontZ : D.backZ).applyQuaternion(q).add(bp);
      const f = P.feet?.[L.id] ? V(...P.feet[L.id]) : V(L.s * D.hipX, 0, L.front ? D.frontZ : D.backZ);
      const ankle = f.clone().add(V(0, D.pawH, 0));
      const pole = hip.clone().addScaledVector(fwd, L.front ? -4 : 4).add(V(0, -1, 0));
      const s = twoBone(hip, ankle, D.up, D.lo, pole);
      place(L.up, hip, s.b, side); place(L.lo, s.b, s.c, side);
      L.paw.position.set(s.c.x, s.c.y - D.pawH, s.c.z); L.paw.rotation.set(0, P.body?.yaw || 0, 0);
      state.paw[L.id] = { p: s.c.clone(), clamped: s.clamped };
    });
    const on = P.eyes?.on ?? 1;
    mats.eye.userData.set(on);
    eyes.forEach(E => { E.lid.position.y = .2 - (P.eyes?.lid ?? (1 - on) * .9) * .38; });
    const ledMode = P.led || 'red', blink = P.blink ?? 1;
    led.visible = ledMode === 'red'; ledG.visible = ledMode === 'green';
    mats.red.userData.set(ledMode === 'red' ? blink : 0); mats.green.userData.set(ledMode === 'green' ? blink : 0);
    root.updateMatrixWorld(true);
    state.mouth.copy(jaw.localToWorld(V(0, .08, .9))); state.hatchTop.copy(body.localToWorld(V(0, -.7, 0)));
    return state;
  }
  return { root, body, head, jaw, hatch, ears, tail, legs, led, mats, contacts, pose, state };
}
