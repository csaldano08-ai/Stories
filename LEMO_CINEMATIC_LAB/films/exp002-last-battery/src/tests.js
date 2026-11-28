// tests.js — 3D rig tests (?mode=test&id=robot|dog|cable): the hardest interactions, played continuously with no cuts.
// Characters step on twos (15 drawings/s at 30 fps); camera moves on ones.
import * as THREE from 'three';
import { V } from './ik.js';
import { R } from './robot.js';
import { D } from './dog.js';
import { COL, plastic, part, boxGeo, cylGeo, brickGeo, ledMat, rubberMat, metalMat } from './bricks.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const seg = (t, a, b) => clamp((t - a) / (b - a)), eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, eo = u => 1 - Math.pow(1 - u, 3);
const twos = t => Math.floor(t * 15 + 1e-6) / 15;
const lv = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
export const DURS = { robot: 7.4, dog: 6.2, cable: 5.6 };

// biped foot-locked walk along +z: one step per `B` s; returns pelvis z, feet and a swing phase
function bipedWalk(t, { z0, v, B, lift = .7, x = R.hipX }) {
  const n = Math.floor(t / B), u = t / B - n, plant = k => z0 + v * (k + .5) * B;
  const foot = (par, s) => n % 2 === par ? { p: [s * x, 0, plant(n)], planted: true } : { p: [s * x, lift * Math.sin(Math.PI * u), lerp(plant(n - 1), plant(n + 1), eio(u))], planted: false, pitch: -.25 * Math.sin(Math.PI * u) };
  return { z: z0 + v * t, L: foot(0, -1), R: foot(1, 1), u, n, bob: .14 * Math.sin(Math.PI * u) };
}

export function setup({ scene, camera, post, robot, dog, battery, Q }) {
  const id = Q.get('id') || 'robot';
  const ov = document.getElementById('ov'), g = ov.getContext('2d');
  const label = (t, title) => { g.clearRect(0, 0, 1920, 1080); g.fillStyle = 'rgba(15,18,22,.66)'; g.beginPath(); g.roundRect(30, 26, 1180, 92, 18); g.fill(); g.fillStyle = '#fff'; g.font = '600 34px Fredoka'; g.textBaseline = 'top'; g.fillText(title, 52, 38); g.font = '500 22px Fredoka'; g.fillStyle = '#f2cd37'; g.fillText(`t = ${t.toFixed(2)} s · characters on twos (15 drawings/s) · camera on ones · rigid bricks: joints rotate, nothing bends`, 52, 80); };
  const cam = (pos, look, fov = 30) => { camera.position.set(...pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(...look); post.dof.focus = camera.position.distanceTo(V(...look)); post.dof.aper = 0; post.dof.maxCoc = 0; };
  const footMarks = new THREE.Group(); scene.add(footMarks);

  // ———————————— robot: walk (foot lock) → hesitate → open the hatch → take the battery out ————————————
  if (id === 'robot') {
    dog.root.visible = false;
    const WALK = { z0: -6, v: 2.2, B: .5 }, tStop = 2.5;
    const stopW = bipedWalk(tStop - 1e-3, WALK), zStop = stopW.z;
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.5, .02, .12), new THREE.MeshBasicMaterial({ color: '#d33' })); m.position.set((k % 2 ? 1 : -1) * R.hipX * 2.2, .01, WALK.z0 + WALK.v * (k + .5) * WALK.B); footMarks.add(m); }
    const draw = t0 => {
      const t = twos(t0);
      let P = { eyes: { L: { up: .12, lo: .04 }, R: { up: .12, lo: .04 } }, antenna: [0, 0] };
      const pel = R.standPelvis;
      if (t < tStop) {
        const w = bipedWalk(t, WALK);
        Object.assign(P, { pelvis: [0, pel - .12 + w.bob, w.z], body: { roll: .05 * Math.sin(Math.PI * (w.n % 2 ? w.u : -w.u)), pitch: .06 }, feet: { L: w.L, R: w.R },
          hands: { L: { p: [-2.05, pel - .4, w.z + .25 + .9 * (w.n % 2 ? 1 : -1) * Math.sin(Math.PI * w.u)], grip: .2 }, R: { p: [2.05, pel - .4, w.z + .25 - .9 * (w.n % 2 ? 1 : -1) * Math.sin(Math.PI * w.u)], grip: .2 } }, antenna: [-.25 * Math.sin(Math.PI * w.u), 0] });
      } else {
        // the last swinging foot lands on its next plant; then both feet stay put
        const lastL = stopW.L.planted ? stopW.L.p : [-R.hipX, 0, WALK.z0 + WALK.v * (stopW.n + 1.5) * WALK.B];
        const lastR = stopW.R.planted ? stopW.R.p : [R.hipX, 0, WALK.z0 + WALK.v * (stopW.n + 1.5) * WALK.B];
        const zc = (lastL[2] + lastR[2]) / 2, u = t - tStop;
        const settle = eo(seg(u, 0, .4));
        const look = eio(seg(u, .3, .8)), hes = seg(u, .8, 1.2);
        // hatch: the left hand takes the handle (1.6–2.0), swings it open (2.0–2.6), lets go (2.6–3.0)
        const hatchOpen = eio(seg(u, 1.55, 2.05));
        P.hatch = hatchOpen;
        const pelv = [0, pel - .12 - .1 * settle, zc - .1];
        P.pelvis = pelv; P.body = { pitch: .06 + .12 * look, yaw: 0 };
        P.feet = { L: { p: lastL }, R: { p: lastR } };
        P.antenna = [-.2 * Math.exp(-u * 4) * Math.cos(u * 18), 0];
        robot.pose({ ...P });   // pose once to read the torso frame for the hatch handle / bay
        const handle = robot.hatch.localToWorld(V(1.6, -.35, .3));
        const restL = [-2.05, pel - .45, zc + .25], restR = [2.05, pel - .45, zc + .25];
        const lReach = eio(seg(u, 1.2, 1.55)), lLeave = eio(seg(u, 2.1, 2.5));
        const lp = u < 2.1 ? lv(restL, handle.toArray(), lReach) : lv(handle.toArray(), [-2.1, pel + .2, zc + .9], lLeave);
        // the battery: in the bay until the claw closes on it (4.1 s after stop), then it travels with the hand
        const bayC = robot.torso.localToWorld(V(0, .78 + .7, .55));          // battery centre in the bay
        const gripPt = robot.torso.localToWorld(V(0, .78 + .7, .55 + .45));  // front face of the battery
        const rReach = eio(seg(u, 2.2, 2.8)), grip = eo(seg(u, 2.8, 3.0)), pull = eio(seg(u, 3.1, 3.8)), lift = eio(seg(u, 3.8, 4.3));
        const dirIn = V(-.15, -.1, -1).normalize();
        const wristAtBay = gripPt.clone().addScaledVector(dirIn, -(R.palm + .55) + .05);
        const outPos = V(.9, pel + 2.2, zc + 2.6), upPos = V(.6, pel + 3.3, zc + 2.4);
        let wr = lv(restR, wristAtBay.toArray(), rReach); if (pull > 0) wr = lv(wristAtBay.toArray(), outPos.toArray(), pull); if (lift > 0) wr = lv(outPos.toArray(), upPos.toArray(), lift);
        const dir = pull > 0 ? dirIn.clone().lerp(V(0, .4, -1).normalize(), lift).normalize().toArray() : dirIn.toArray();
        P.hands = { L: { p: lp, grip: u > 1.5 && u < 2.12 ? .85 : .2 }, R: { p: wr, grip: .1 + .8 * grip, dir: rReach > 0 ? dir : undefined, pole: [1.5, 0, -1] } };
        P.head = { pitch: .45 * look - .25 * lift, yaw: .25 * lift };
        const eyesW = { L: { up: lerp(.12, .38, look), upT: .3 * look, lo: .1 * look }, R: { up: lerp(.12, .38, look), upT: .3 * look, lo: .1 * look }, look: [0, -look] };
        P.eyes = { ...eyesW, glow: 1 - .35 * pull };
        P.emergency = pull > .05 ? .6 + .4 * Math.sin(t0 * 9) * 0 : 0; P.charge = pull > .05 ? 0 : 1;
        const st = robot.pose(P);
        battery.visible = true;
        if (grip < 1 || pull <= 0) { battery.position.copy(robot.torso.localToWorld(V(0, .78, .55))); battery.quaternion.copy(robot.torso.getWorldQuaternion(new THREE.Quaternion())); }
        else { const tip = st.hand[1].tip; battery.position.copy(tip).add(V(0, -.7, -.45 + .45 * lift)); battery.quaternion.copy(robot.torso.getWorldQuaternion(new THREE.Quaternion())); }
        battery.userData.set(1, 1);
      }
      if (t < tStop) { robot.pose(P); battery.visible = true; battery.position.copy(robot.torso.localToWorld(V(0, .78, .55))); battery.quaternion.copy(robot.torso.getWorldQuaternion(new THREE.Quaternion())); }
      // camera (on ones): side tracking during the walk, then a frontal close-up for the hatch and the battery
      const cz = Math.min(t0, tStop) * 2.2 - 6;
      const k = eio(seg(t0, 2.6, 3.4));
      const p1 = [27, 7.5, cz + 5], l1 = [0, 5.6, cz], p2 = [5, 8.4, zcam(t0) + 13], l2 = [.3, 6.3, zcam(t0)];
      cam(lv(p1, p2, k), lv(l1, l2, k), lerp(30, 34, k));
      label(t0, 'RIG TEST — robot: walk with foot lock · hesitation · open the hatch · take the battery out');
    };
    const zcam = t0 => -.2;
    return { draw, dur: DURS.robot };
  }

  // ———————————— dog: powered off → LED green → ears → stand up paw by paw → quadruped walk → wag ————————————
  if (id === 'dog') {
    robot.root.visible = false; battery.visible = false;
    const lie = { FL: [-1.25, 0, 2.6], FR: [1.15, 0, 2.4], HL: [-1.3, 0, -.4], HR: [1.25, 0, -.6] };
    const stand = { FL: [-D.hipX, 0, D.frontZ], FR: [D.hipX, 0, D.frontZ], HL: [-D.hipX, 0, D.backZ], HR: [D.hipX, 0, D.backZ] };
    const order = ['FL', 'FR', 'HL', 'HR'], tUp = 1.8;
    const draw = t0 => {
      const t = twos(t0);
      const P = { led: t < 1.0 ? 'red' : 'green', blink: t < 1.0 ? (Math.floor(t0 * 2) % 2 ? .15 : 1) : 1 };
      const on = eo(seg(t, 1.0, 1.6));
      P.eyes = { on, lid: lerp(.95, .05, on) };
      const earL = seg(t, 1.2, 1.4), earR = seg(t, 1.45, 1.65);
      P.ears = { L: [lerp(1.2, -.2, earL) + .15 * Math.sin(t * 20) * (earL > 0 && earL < 1), lerp(.5, -.1, earL)], R: [lerp(1.2, -.2, earR), lerp(.5, -.1, earR)] };
      // stand-up: each paw lifts and is placed under its hip, one at a time (no paw ever slides while loaded)
      const feet = {}; let bodyUp = 0;
      order.forEach((id, i) => { const a = tUp + i * .3, u = eio(seg(t, a, a + .3)); const p = lv(lie[id], stand[id], u); p[1] = .6 * Math.sin(Math.PI * u); feet[id] = p; });
      const frontUp = eio(seg(t, tUp, tUp + .6)), hindUp = eio(seg(t, tUp + .6, tUp + 1.2));
      const bodyY = lerp(1.05, D.bodyY, (frontUp + hindUp) / 2), pitch = .04 + (-.18 * frontUp + .18 * hindUp) * (1 - hindUp * 0);
      let bz = lerp(0, .25, frontUp);
      // walk: lateral-sequence gait (HL, FL, HR, FR), each paw swings for a quarter of the cycle, planted paws stay locked
      const tw = 3.4, Tc = 1.0, v = 1.5;
      if (t >= tw) {
        const tt = t - tw; bz = .25 + v * tt;
        const ph = { HL: 0, FL: .25, HR: .5, FR: .75 };
        for (const id of order) {
          const c = tt / Tc - ph[id], n = Math.floor(c), f = c - n, base = stand[id];
          const plant = k => base[2] + .25 + v * Tc * (k + ph[id] + .25) - v * Tc * .25 + (k < 0 ? 0 : 0);
          if (c < 0) { feet[id] = [base[0], 0, base[2] + .25]; continue; }
          if (f < .25) { const u = f / .25; feet[id] = [base[0], .55 * Math.sin(Math.PI * u), lerp(n === 0 ? base[2] + .25 : plant(n - 1) + v * Tc * .25, plant(n) + v * Tc * .25, eio(u))]; }
          else feet[id] = [base[0], 0, plant(n) + v * Tc * .25];
        }
      }
      P.body = { p: [0, bodyY + (t >= tw ? .06 * Math.sin((t - tw) * Math.PI * 4) : 0), bz], pitch: t < tUp + 1.2 ? pitch : 0, roll: (1 - frontUp) * .05 };
      P.feet = feet;
      P.neck = lerp(-.35, .15, frontUp); P.head = { pitch: lerp(.35, -.05, frontUp), yaw: t > 2.8 && t < 3.4 ? .35 * Math.sin((t - 2.8) * 5) : 0 };
      const wag = t > 3.0 ? Math.sin(t * 2 * Math.PI * 2.6) : 0, tailLift = eo(seg(t, 2.4, 3.0));
      P.tail = { yaw: [.35, .45, .5, .5].map((a, i) => a * Math.sin(t * 2 * Math.PI * 2.6 - i * .6) * (t > 3.0 ? 1 : 0)), pitch: [lerp(-.4, .7, tailLift), .2, .1, 0] };
      P.jaw = t > 2.4 && t < 2.9 ? .25 : 0;
      dog.pose(P);
      const cz = Math.max(0, t0 - 3.4) * 1.5;
      cam([14, 4.5, cz + 8], [0, 2.4, cz + .5], 32);
      label(t0, 'RIG TEST — dog: powered on · ears · stands up paw by paw · walk (paws locked) · tail');
    };
    return { draw, dur: DURS.dog };
  }

  // ———————————— cable: one persistent cable of fixed length, dragged by the dog's mouth to a port ————————————
  if (id === 'cable') {
    robot.root.visible = false; battery.visible = false;
    // charging post (brick-built) at the origin side
    const post = new THREE.Group(); post.position.set(-6, 0, -3); scene.add(post);
    for (let i = 0; i < 4; i++) { const b = part(brickGeo(2, 2, 1.2), plastic(i % 2 ? COL.dgray : '#5b6066')); b.position.y = i * 1.2; post.add(b); }
    const led = part(cylGeo(.2, .1, 16), ledMat('#45ff7a', { max: 3 })); led.rotation.x = Math.PI / 2; led.position.set(0, 3.9, 1.02); led.material.userData.set(1); post.add(led);
    const sock = V(-6, 2.2, -1.95);
    const N = 30, L = 16, sl = L / N;   // 30 links, 16 studs long: the length never changes
    // mouth path: the dog walks from the post to a port at the right, holding the connector
    const port = V(7, 1.4, 1.2);
    const mouthAt = t => { const u = eio(seg(t, .4, 4.4)); const a = V(-3.3, 2.9, -.4), b = port.clone().add(V(-1.0, .3, 0)); const m = a.clone().lerp(b, u); m.y += .25 * Math.sin(u * Math.PI * 7) * (u > 0 && u < 1); if (t > 4.4) m.lerp(port.clone().add(V(-.45, 0, 0)), eio(seg(t, 4.6, 5.0))); return m; };
    // precompute the cable (Verlet, 240 Hz, gravity, ground, length constraints) for every frame at 30 fps
    const pts = [...Array(N + 1)].map((_, i) => sock.clone().lerp(mouthAt(0), i / N)), prev = pts.map(p => p.clone()), frames = [];
    const dt = 1 / 240, gV = V(0, -60, 0);
    for (let step = 0; step <= DURS.cable * 240; step++) {
      const t = step * dt;
      for (let i = 1; i < N; i++) { const p = pts[i], v = p.clone().sub(prev[i]).multiplyScalar(.985); prev[i].copy(p); p.add(v).addScaledVector(gV, dt * dt); if (p.y < .22) { p.y = .22; const vx = p.x - prev[i].x, vz = p.z - prev[i].z; prev[i].x = p.x - vx * .55; prev[i].z = p.z - vz * .55; } }
      pts[0].copy(sock); pts[N].copy(mouthAt(t));
      for (let it = 0; it < 30; it++) for (let i = 0; i < N; i++) { const a = pts[i], b = pts[i + 1], d = b.clone().sub(a), l = d.length() || 1e-6, k = (l - sl) / l * .5; if (i > 0) a.addScaledVector(d, k * (i + 1 < N ? 1 : 2)); if (i + 1 < N) b.addScaledVector(d, -k * (i > 0 ? 1 : 2)); }
      if (step % 8 === 0) frames.push(pts.map(p => p.clone()));
    }
    const mat = rubberMat('#22262b'); let tube = null;
    const conn = new THREE.Group(); scene.add(conn); { const body = part(boxGeo(.7, .5, 1.0, .12), plastic(COL.yellow)); body.position.z = -.1; conn.add(body); const tip = part(cylGeo(.18, .45, 14), metalMat('#c9a248', .3)); tip.rotation.x = Math.PI / 2; tip.position.z = .55; conn.add(tip); }
    const portBox = part(boxGeo(1.4, 2.0, 1.4, .2), plastic(COL.white)); portBox.position.set(7.7, 1.4, 1.2); scene.add(portBox);
    const draw = t0 => {
      const t = twos(t0), f = frames[Math.min(frames.length - 1, Math.round(t * 30))];
      if (tube) { scene.remove(tube); tube.geometry.dispose(); }
      tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(f), 120, .14, 10, false), mat); tube.castShadow = tube.receiveShadow = true; scene.add(tube);
      const end = f[N], before = f[N - 2]; conn.position.copy(end); conn.lookAt(end.clone().add(end.clone().sub(before)));
      // the dog carries it: its jaw closes on the connector, its body follows the mouth path
      const m = mouthAt(t), heading = m.clone().sub(mouthAt(Math.max(0, t - .3))); heading.y = 0;
      const yaw = heading.lengthSq() > 1e-4 ? Math.atan2(heading.x, heading.z) : Math.PI / 2;
      const gait = t * 2.2, legs = {};
      ['FL', 'FR', 'HL', 'HR'].forEach((id, i) => { const s = id[1] === 'L' ? -1 : 1, fz = id[0] === 'F' ? D.frontZ : D.backZ, ph = [.25, .75, 0, .5][i], sw = Math.sin((gait - ph) * Math.PI * 2);
        const moving = t > .4 && t < 4.4 ? 1 : 0; legs[id] = [s * D.hipX, Math.max(0, sw) * .45 * moving, fz + sw * .55 * moving]; });
      dog.root.position.set(0, 0, 0); dog.root.rotation.y = yaw;
      const DP = { body: { p: [0, D.bodyY, 0], pitch: .12 }, feet: legs, neck: .1, head: { pitch: .45 }, jaw: .18, led: 'green', eyes: { on: 1, lid: .1 }, ears: { L: [-.1, 0], R: [-.1, 0] }, tail: { yaw: [0, .2, .3, .3].map((a, i) => a * Math.sin(t * 9 - i)), pitch: [.5, .2, .1, 0] } };
      const mouth0 = dog.pose(DP).mouth.clone();   // where the mouth is with the dog at the origin…
      dog.root.position.set(m.x - mouth0.x, 0, m.z - mouth0.z); dog.pose(DP);   // …then the dog is placed so its mouth holds the connector
      // length check (printed): the cable keeps its 16 studs within the solver tolerance
      let len = 0; for (let i = 0; i < N; i++) len += f[i].distanceTo(f[i + 1]);
      cam([2, 13, 19], [0, 1.2, -.5], 38);
      label(t0, `RIG TEST — cable: one persistent cable, constant length (${len.toFixed(2)} / ${L} studs), dragged by the mouth into the port`);
    };
    return { draw, dur: DURS.cable };
  }
}
