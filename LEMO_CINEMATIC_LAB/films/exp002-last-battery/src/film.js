// film.js — THE LAST BATTERY: performance, props continuity (battery, hatches, cable), cameras, light, subtitles, events.
// World space everywhere: the characters' roots stay at the origin (y = GY) and every target is given in world coordinates.
import * as THREE from 'three';
import { V, place } from './ik.js';
import { R } from './robot.js';
import { D } from './dog.js';
import { buildCity, POST } from './city.js';
import { makePath, travel, footAt } from './gait.js';
import { COL, plastic, part, boxGeo, cylGeo, metalMat, rubberMat } from './bricks.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u, seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = u => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }, eo = u => 1 - Math.pow(1 - clamp(u), 3), ei = u => Math.pow(clamp(u), 3);
const lv = (a, b, u) => a.map((x, i) => lerp(x, b[i], u)), twos = t => Math.floor(t * 15 + 1e-6) / 15;
export const DUR = 30, GY = .39;
export const LINES = [{ id: 'rob_L1', t: 8.3, text: 'Hey... can you hear me?' }, { id: 'rob_L2', t: 14.1, text: "It's okay... you can have mine." }];
export const SUBS = [[8.2, 10.6, 'Hey... can you hear me?'], [14.0, 17.2, "It's okay... you can have mine."]];
export const SHOTS = [[0, 5, 'S1'], [5, 10, 'S2'], [10, 17, 'S3'], [17, 22, 'S4'], [22, 27, 'S5'], [27, 30, 'S6']];
const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[5];

export async function setupFilm({ scene, camera, post, robot, dog, battery }) {
  const city = await buildCity(scene, { quality: 2 });
  robot.root.position.set(0, GY, 0); dog.root.position.set(0, GY, 0);
  const W = (x, y, z) => V(x, y - GY, z);   // world → character-root space (roots sit at y = GY)

  // ———————— paths ————————
  const RP = makePath({ p: [-12.5, -2.2], yaw: Math.PI / 2 }, [{ to: [-1.4, -2.2] }, { turn: Math.PI * .82 }, { to: [1.6, -2.3] }, { turn: Math.PI }], 1.0);
  const rTravel = t => travel(t, [[.4, 0], [5.6, 11.1, 'lin'], [6.2, 11.1], [7.3, RP.L]]);
  const KNEEL = { p: [1.6, -2.3], yaw: Math.PI };
  const DOG0 = { p: [1.6, -4.95], yaw: Math.PI / 2 };
  const CONN0 = [-6.0, GY + .26, -6.2];
  const T2 = 2 * Math.PI;   // the dog turns away from the robot (through -z), so yaws keep increasing
  const DP = makePath(DOG0, [{ turn: 1.5 * Math.PI }, { to: [-3.4, -6.2] }, { turn: .25 + T2 }, { to: [-2.55, -2.45] }, { turn: Math.PI / 2 + T2 }, { to: [-2.25, -2.45] }, { to: [-3.0, -2.45] }, { turn: 2.74 + T2 }, { to: [-1.2, -6.7] }, { turn: 1.37 + T2 }, { to: [1.55, -6.15] }, { turn: T2 }], 1.1);
  // travel keys: turn 20.6–21.1, run to the connector 21.1–22.5, (bite), turn 23.0–23.45, carry 23.45–24.9, square up 24.9–25.1,
  // push the plug home 25.1–25.6, back off 26.0–26.6, walk round to the robot's front 27.1–28.4
  const dS = DP.ss.slice(1);
  const dTravel = t => travel(t, [[20.6, 0], [21.1, dS[0]], [22.5, dS[1], 'lin'], [23.0, dS[1]], [23.45, dS[2]], [24.9, dS[3], 'lin'], [25.1, dS[4]], [25.6, dS[5], 'out'], [26.0, dS[5]], [26.6, dS[6]], [27.1, dS[6]], [27.4, dS[7]], [27.95, dS[8], 'lin'], [28.15, dS[9]], [28.6, dS[10], 'lin'], [28.85, dS[11]]]);

  // ———————— the robot ————————
  const pel = R.standPelvis;
  function robotPose(t) {
    const P = { eyes: { L: { up: .12, lo: .04 }, R: { up: .12, lo: .04 }, glow: 1 }, antenna: [0, 0], charge: 1, emergency: 0 };
    const s = rTravel(t), q = RP.at(s);
    if (t < 7.3) {   // walking: foot-locked biped gait along the path
      const Ls = 2.2, moving = t > .4 && (t < 5.6 || t > 6.2);
      const fL = footAt(RP, s, { lx: -R.hipX, lz: 0, ph: 0, Ls, sw: .45, h: .55, y: 0 }), fR = footAt(RP, s, { lx: R.hipX, lz: 0, ph: .5, Ls, sw: .45, h: .55, y: 0 });
      const cyc = (s / Ls) % 1, bob = moving ? .12 * Math.abs(Math.sin(cyc * Math.PI * 2)) : 0;
      P.pelvis = [q.p[0], pel - .14 + bob, q.p[1]]; P.body = { yaw: q.yaw, pitch: .07, roll: moving ? .04 * Math.sin(cyc * Math.PI * 2) : 0 };
      P.feet = { L: { p: [fL.p[0], fL.p[1], fL.p[2]], yaw: fL.yaw, pitch: fL.planted ? 0 : -.2 }, R: { p: [fR.p[0], fR.p[1], fR.p[2]], yaw: fR.yaw, pitch: fR.planted ? 0 : -.2 } };
      const sw = moving ? Math.sin(cyc * Math.PI * 2) : 0, fw = [Math.sin(q.yaw), 0, Math.cos(q.yaw)], sd = [Math.cos(q.yaw), 0, -Math.sin(q.yaw)];
      const hand = (s0, k) => [q.p[0] + sd[0] * s0 * 2.05 + fw[0] * k, pel - .45, q.p[1] + sd[2] * s0 * 2.05 + fw[2] * k];
      P.hands = { L: { p: hand(-1, .3 + .8 * sw), grip: .25 }, R: { p: hand(1, .3 - .8 * sw), grip: .25 } };
      P.antenna = [-.25 * sw, 0];
      // noticing the dog (5.6–6.2): stop, head turns, eyes widen
      const notice = eio(seg(t, 5.6, 6.0));
      P.head = { yaw: -.6 * notice * (1 - seg(t, 6.2, 6.8)), pitch: .1 * notice };
      if (notice > 0) P.eyes = { L: { up: .04, lo: .02 }, R: { up: .04, lo: .02 }, look: [-.5 * notice, -.2 * notice], glow: 1 };
      return P;
    }
    // kneel (7.3–8.0): the left foot steps forward, the right foot steps back, the pelvis lowers
    const k = eio(seg(t, 7.3, 8.0)), stepF = eio(seg(t, 7.3, 7.6)), stepB = eio(seg(t, 7.5, 7.85));
    const [kx, kz] = KNEEL.p;
    const Lst = [kx + R.hipX, 0, kz], Rst = [kx - R.hipX, 0, kz], Lk = [kx + R.hipX, 0, kz - 1.25], Rk = [kx - R.hipX, 0, kz + 2.15];
    const lf = lv(Lst, Lk, stepF); lf[1] = .45 * Math.sin(Math.PI * stepF); const rf = lv(Rst, Rk, stepB); rf[1] = .35 * Math.sin(Math.PI * stepB);
    let slump = eio(seg(t, 15.8, 17.0)) * (1 - eio(seg(t, 26.6, 27.6)));
    const lean = .32 + .12 * eio(seg(t, 12.9, 13.4)) * (1 - eio(seg(t, 15.0, 15.8))) + .18 * slump;
    P.pelvis = [kx, lerp(pel - .14, 2.25, k) - .35 * slump, kz + .35 * k];
    P.body = { yaw: Math.PI, pitch: lerp(.07, lean, k), roll: -.08 * slump };
    P.feet = { L: { p: lf, yaw: Math.PI }, R: { p: rf, yaw: Math.PI, pitch: -.35 * stepB } };
    robot.pose({ ...P, hands: {} });   // pose once to read the torso frame for handles and the bay
    const toW = (lx, ly, lz) => robot.torso.localToWorld(V(lx, ly, lz));
    const bayFront = toW(0, .78 + .7, .55 + .45);
    const ownHandle = robot.hatch.localToWorld(V(1.6, -.35, .3));
    const restL = toW(-2.05, -.9, .9).toArray(), restR = toW(2.05, -.9, .9).toArray();
    const dogHandle = dogHatchHandle(t);
    const dogBay = dogBayTop();
    // left hand: touches the dog's shoulder (8.2–9.6) · opens its own hatch (11.0–11.8) · opens the dog's hatch (13.0–13.8) · closes it (14.5–14.9)
    let L = restL, gL = .25;
    const touch = [DOG_W.p[0] + 1.1, GY + 1.95, DOG_W.p[1] + .35];
    if (t < 10.0) L = lv(restL, touch, eio(seg(t, 8.0, 8.6)) * (1 - eio(seg(t, 9.6, 10.0)))), L[1] += .12 * Math.sin(t * 9) * (t > 8.6 && t < 9.6);
    else if (t < 12.2) { L = lv(restL, ownHandle.toArray(), eio(seg(t, 10.9, 11.25)) * (1 - eio(seg(t, 11.8, 12.2)))); gL = t > 11.2 && t < 11.85 ? .85 : .25; }
    else if (t < 15.2) { L = lv(restL, dogHandle.toArray(), eio(seg(t, 13.0, 13.4)) * (1 - eio(seg(t, 14.9, 15.2)))); gL = t > 13.35 && t < 14.95 ? .85 : .25; }
    // right hand: into the bay (11.8–12.2), grips, pulls the battery out (12.3–12.9), lifts it to look (12.9–13.4), carries it over the dog's open bay (13.6–14.1), lowers it in (14.1–14.5), lets go
    const dirIn = new THREE.Vector3(.15, -.1, -1).applyAxisAngle(V(0, 1, 0), Math.PI).normalize();   // pointing into its own chest
    const wristAtBay = bayFront.clone().addScaledVector(dirIn, -(R.palm + .55) + .05);
    const outP = toW(.9, 2.2, 2.6), lookP = toW(.4, 3.0, 2.2), overDog = V(dogBay.x, dogBay.y + 2.2, dogBay.z), inDog = V(dogBay.x, dogBay.y + 1.35, dogBay.z);
    let Rw = restR, gR = .25, rdir;
    const rIn = eio(seg(t, 11.8, 12.2)), grip = eo(seg(t, 12.15, 12.3)), pull = eio(seg(t, 12.3, 12.9)), up = eio(seg(t, 12.9, 13.4)), carry = eio(seg(t, 13.6, 14.1)), lower = eio(seg(t, 14.1, 14.5)), rel = eio(seg(t, 14.55, 15.1));
    if (t < 12.3) { Rw = lv(restR, wristAtBay.toArray(), rIn); rdir = rIn > 0 ? dirIn.toArray() : undefined; gR = .25 + .65 * grip; }
    else if (t < 14.55) { Rw = lv(wristAtBay.toArray(), outP.toArray(), pull); if (up > 0) Rw = lv(outP.toArray(), lookP.toArray(), up); if (carry > 0) Rw = lv(lookP.toArray(), overDog.clone().add(V(0, 0, 1.1)).toArray(), carry); if (lower > 0) Rw = lv(overDog.clone().add(V(0, 0, 1.1)).toArray(), inDog.clone().add(V(0, 0, 1.1)).toArray(), lower);
      rdir = [0, -.35, -1]; gR = .9; }
    else { Rw = lv(inDog.clone().add(V(0, .2, 1.1)).toArray(), restR, rel); gR = .9 - .65 * rel; }
    // the slump: arms hang, hands drop toward the knees
    if (slump > 0) { const hL = toW(-1.7, -1.4, 1.6).toArray(), hR = toW(1.7, -1.4, 1.6).toArray(); L = lv(L, hL, slump); Rw = lv(Rw, hR, slump); gL = lerp(gL, .05, slump); gR = lerp(gR, .05, slump); rdir = undefined; }
    // the hug (28.25–28.9): arms go round the dog's neck, hands behind it (clear of its head)
    const hug = eio(seg(t, 28.25, 28.9));
    if (hug > 0) { const nk = dogNeckW(t); L = lv(L, [nk.x + 1.05, nk.y + .35, nk.z - .5], hug); Rw = lv(Rw, [nk.x - 1.05, nk.y + .35, nk.z - .5], hug); gL = gR = .55; rdir = undefined; }
    P.hands = { L: { p: L.map((v, i) => i === 1 ? v - GY : v), grip: gL, pole: [3, 0, 0] }, R: { p: Rw.map((v, i) => i === 1 ? v - GY : v), grip: gR, dir: rdir, pole: [-2, 0, 1] } };
    // head + face: looks down at the dog, at its own chest (hesitation), at the battery, at the dog; fades; wakes; happy
    const lookChest = eio(seg(t, 10.2, 10.6)) * (1 - eio(seg(t, 12.9, 13.2)));
    P.head = { pitch: .2 + .32 * lookChest - .15 * up * (1 - carry) + .35 * slump - .25 * eio(seg(t, 27.0, 27.5)) * (1 - hug * .4), yaw: .25 * up * (1 - carry) + .15 * Math.sin(t * 1.3) * (t > 8 && t < 10), roll: (t > 8.2 && t < 9.8 ? .16 : 0) - .1 * slump };
    const fade = eio(seg(t, 15.6, 17.0)), wake = eio(seg(t, 26.2, 27.2)), open = eio(seg(t, 27.0, 27.4));
    const glow = Math.max(.04, (1 - fade) * (t < 26 ? 1 : 0) + wake * .98);
    const worried = { up: .32, upT: .4, lo: .1 }, hes = { up: .44, upT: .3, lo: .16 }, sleepy = { up: .62, lo: .44 }, happy = { up: .02, lo: .48, loT: -.25 };
    let E = { up: .1, lo: .04 };
    if (t >= 8.0) E = worried; if (lookChest > .5) E = hes; if (t > 13.4 && t < 15.6) E = { up: .3, upT: .32, lo: .12 };
    if (fade > 0) E = { up: lerp(.3, .62, fade), upT: .3 * (1 - fade), lo: lerp(.12, .44, fade) };
    if (t > 26.2) E = { up: lerp(.62, .14, open), lo: lerp(.44, .05, open) }; if (t > 27.8) E = happy;
    P.eyes = { L: E, R: E, glow, look: [0, t > 10.2 && t < 13 ? -1 : -.3] };
    P.emergency = t > 12.4 && t < 17.0 ? (1 - fade) * (.75 + .25 * Math.sin(t * 6)) : 0;
    P.charge = t < 12.35 ? 1 : t < 25.6 ? 0 : clamp((t - 25.6) / 1.4);
    P.antenna = [.5 * slump + (t > 27 ? -.2 * Math.exp(-(t - 27) * 3) * Math.cos((t - 27) * 14) : 0), 0];
    P.hatch = eio(seg(t, 11.3, 11.8)) * (1 - eio(seg(t, 15.0, 15.6)));
    return P;
  }
  // ———————— the dog ————————
  const DOG_W = DOG0;
  const lieOff = { FL: [-1.25, 2.6], FR: [1.15, 2.4], HL: [-1.3, -.4], HR: [1.25, -.6] };
  const standOff = { FL: [-D.hipX, D.frontZ], FR: [D.hipX, D.frontZ], HL: [-D.hipX, D.backZ], HR: [D.hipX, D.backZ] };
  const toWorld = (base, yaw, lx, lz) => [base[0] + lx * Math.cos(yaw) + lz * Math.sin(yaw), base[1] - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
  function dogBodyLying() { return { p: [DOG0.p[0], 1.05, DOG0.p[1]], yaw: DOG0.yaw }; }
  function dogHatchHandle(t) {   // the hatch handle in world space for the hatch angle at t (lying dog)
    const P = dogPoseRaw(t); dog.pose(P); return dog.hatch.children[1].getWorldPosition(V());
  }
  function dogBayTop() { const b = dogBodyLying(); return V(b.p[0], GY + b.p[1] - .7, b.p[2]); }
  function dogNeckW(t) { dog.pose(dogPoseRaw(t)); return dog.head.getWorldPosition(V()); }
  function dogPoseRaw(t) {
    const P = {}, on = eo(seg(t, 17.4, 17.9));
    const blink = Math.floor(t * 2) % 2 ? .12 : 1;
    P.led = t < 17.4 ? 'red' : 'green'; P.blink = t < 17.4 ? blink : 1;
    P.hatch = eio(seg(t, 13.4, 13.8)) * (1 - eio(seg(t, 14.5, 14.9)));
    P.eyes = { on, lid: lerp(.95, .05, on) };
    const eL = seg(t, 17.6, 17.8), eR = seg(t, 17.85, 18.05);
    P.ears = { L: [lerp(1.2, -.2, eL) + .15 * Math.sin(t * 20) * (eL > 0 && eL < 1), lerp(.5, -.1, eL)], R: [lerp(1.2, -.2, eR), lerp(.5, -.1, eR)] };
    if (t < 18.2) {   // lying
      P.body = { p: [DOG0.p[0], 1.05, DOG0.p[1]], yaw: DOG0.yaw, pitch: .04, roll: .05 };
      P.feet = Object.fromEntries(Object.entries(lieOff).map(([id, [lx, lz]]) => { const w = toWorld(DOG0.p, DOG0.yaw, lx, lz); return [id, [w[0], 0, w[1]]]; }));
      P.neck = -.35; P.head = { pitch: .35 * (1 - on * .3) }; P.tail = { pitch: [-.4, -.2, -.1, 0], yaw: [.3, .2, .1, 0] };
      return P;
    }
    // stand-up, paw by paw (18.2–19.4), then the path gait
    const order = ['FL', 'FR', 'HL', 'HR'], up = eio(seg(t, 18.2, 19.4));
    const s = dTravel(t), q = DP.at(s);
    const feet = {};
    for (const [i, id] of order.entries()) {
      const a = 18.2 + i * .28, u = eio(seg(t, a, a + .28)), [lx, lz] = lieOff[id], [sx, sz] = standOff[id];
      const w0 = toWorld(DOG0.p, DOG0.yaw, lx, lz), w1 = toWorld(DOG0.p, DOG0.yaw, sx, sz);
      feet[id] = [lerp(w0[0], w1[0], u), .55 * Math.sin(Math.PI * u), lerp(w0[1], w1[1], u)];
    }
    if (t >= 20.5) for (const id of order) {
      const [sx, sz] = standOff[id], ph = { HL: 0, FL: .25, HR: .5, FR: .75 }[id];
      const f = footAt(DP, s, { lx: sx, lz: sz, ph, Ls: 1.7, sw: .25, h: .5, y: 0 }); feet[id] = f.p;
    }
    const front = eio(seg(t, 18.2, 18.8)), hind = eio(seg(t, 18.8, 19.4));
    const moving = t > 20.6 && t < 28.9, trot = moving ? .07 * Math.sin(s / 1.7 * Math.PI * 4) : 0;
    P.body = { p: [q.p[0], lerp(1.05, D.bodyY, (front + hind) / 2) + trot, q.p[1]], yaw: q.yaw, pitch: t < 19.4 ? .04 - .18 * front + .18 * hind : 0, roll: (1 - front) * .05 };
    P.feet = feet;
    // head: notices the robot (19.4), nudges it (19.6–20.3), notices the post (20.3), bites the connector (22.5–23.0), carries it, pushes it home
    const nudge = Math.sin(seg(t, 19.6, 20.3) * Math.PI * 2) * (t > 19.6 && t < 20.3);
    const bite = eio(seg(t, 22.5, 22.8)) * (1 - eio(seg(t, 25.75, 26.0))), headDown = eio(seg(t, 22.4, 22.75)) * (1 - eio(seg(t, 23.0, 23.3)));
    P.neck = lerp(-.35, .15, front) - .5 * headDown + (t > 23.3 && t < 25.8 ? -.05 : 0);
    P.head = { pitch: lerp(.35, -.05, front) + .5 * headDown + .1 * nudge + (t > 23.3 && t < 25.8 ? .12 : 0), yaw: (t > 19.4 && t < 20.4 ? .7 * eio(seg(t, 19.4, 19.6)) : 0) + (t > 20.3 && t < 20.8 ? -.5 * Math.sin(seg(t, 20.3, 20.8) * Math.PI) : 0) + (t > 27.8 ? .2 * Math.sin(t * 3) : 0), roll: t > 19.4 && t < 20.4 ? .2 : 0 };
    P.jaw = t < 22.45 ? 0 : t < 22.7 ? .5 * seg(t, 22.45, 22.6) : t < 25.75 ? lerp(.5, .16, seg(t, 22.7, 22.82)) : lerp(.16, .5, seg(t, 25.75, 25.9)) * (1 - seg(t, 26.2, 26.4));
    const happy = t > 27.1, wag = happy ? 1 : t > 19.2 && t < 20.4 ? .5 : 0;
    P.tail = { yaw: [.35, .45, .5, .5].map((a, i) => a * wag * Math.sin(t * 2 * Math.PI * (happy ? 3.2 : 2) - i * .6)), pitch: [lerp(-.4, .7, eo(seg(t, 18.6, 19.2))), .2, .1, 0] };
    if (happy) P.ears = { L: [.45, .35], R: [.45, .35] };
    return P;
  }
  // ———————— the cable: one persistent rubber cable, 16 studs, simulated once (Verlet, 120 Hz), pinned to the post's socket ————————
  const N = 32, Lc = 16, sl = Lc / N, socket = city.socketWorld.clone();
  const conn = new THREE.Group(); scene.add(conn); { const b = part(boxGeo(.62, .5, 1.0, .12), plastic(COL.yellow)); b.position.z = -.1; conn.add(b); const tip = part(cylGeo(.18, .45, 14), metalMat('#c9a248', .3)); tip.rotation.x = Math.PI / 2; tip.position.z = .55; conn.add(tip); }
  const ground = (x, z) => (z < -5 ? .72 : GY) + .14;
  let portW = null;
  const endAt = t => {
    if (t < 22.75) return V(...CONN0);
    if (t < 25.6) { dog.pose(dogPoseRaw(t)); return dog.state.mouth.clone(); }
    return portW.clone().add(V(-.35, 0, 0));
  };
  const frames = []; const t0sim = 18.0;
  {
    robot.pose(robotPose(25.7)); portW = robot.port.getWorldPosition(V());
    const pts = [...Array(N + 1)].map((_, i) => { const u = i / N; const a = socket, b = V(...CONN0); return V(lerp(a.x, b.x, u) + Math.sin(u * 9) * 1.2, ground(0, lerp(a.z, b.z, u)) + 0, lerp(a.z, b.z, u) + Math.cos(u * 7) * 1.0); });
    const prev = pts.map(p => p.clone()), dt = 1 / 120, g = -50;
    for (let step = -240; step <= (DUR - t0sim) * 120; step++) {
      const t = t0sim + Math.max(0, step) * dt;
      for (let i = 1; i < N; i++) { const p = pts[i], vx = (p.x - prev[i].x) * .98, vy = (p.y - prev[i].y) * .98, vz = (p.z - prev[i].z) * .98; prev[i].copy(p); p.x += vx; p.y += vy + g * dt * dt; p.z += vz; const gy = ground(p.x, p.z); if (p.y < gy) { p.y = gy; prev[i].x = p.x - (p.x - prev[i].x) * .4; prev[i].z = p.z - (p.z - prev[i].z) * .4; } }
      pts[0].copy(socket); pts[N].copy(endAt(t));
      for (let it = 0; it < 24; it++) for (let i = 0; i < N; i++) { const a = pts[i], b = pts[i + 1], d = b.clone().sub(a), l = d.length() || 1e-6, k = (l - sl) / l * .5; if (i > 0) a.addScaledVector(d, k * (i + 1 < N ? 1 : 2)); if (i + 1 < N) b.addScaledVector(d, -k * (i > 0 ? 1 : 2)); }
      if (step >= 0 && step % 4 === 0) frames.push(pts.map(p => p.clone()));
    }
  }
  const cableAt = t => frames[clamp(Math.round((Math.max(t, t0sim) - t0sim) * 30), 0, frames.length - 1)];
  const cableMat = rubberMat('#1f2328'); let tube = null;

  // ———————— light: the late sunbeam (warm key + soft volumetric shafts + dust motes in the beam) ————————
  const shafts = new THREE.Group(); scene.add(shafts);
  const shaftTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,214,150,0)'); gr.addColorStop(.5, 'rgba(255,214,150,1)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256); const g2 = x.createLinearGradient(0, 0, 0, 256); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(.25, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = g2; x.fillRect(0, 0, 64, 256); return new THREE.CanvasTexture(c); })();
  const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sunDir = V(-80, -40, 90).normalize();
  for (const [x, z, w] of [[-3, -12, 7], [6, -14, 4.5], [-10, -10, 3.5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 70), shaftMat); m.position.set(x + 20, 26, z - 22); m.lookAt(m.position.clone().add(sunDir)); m.rotateX(Math.PI / 2); shafts.add(m); }
  const motes = (() => { const n = 220, g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); let s = 5; const Rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { a[i * 3] = -10 + Rn() * 22; a[i * 3 + 1] = 1 + Rn() * 16; a[i * 3 + 2] = -12 + Rn() * 12; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffe2b0', size: .12, transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return m; })();

  // ———————— drips from the ledges (real rainwater), with rings on the puddle ————————
  const drops = [...Array(10)].map((_, i) => ({ x: -16 + i * 3.7 + Math.sin(i * 3) * 1.5, z: -9.5 + Math.cos(i * 2) * 2, y0: 9 + (i % 4) * 4, period: 1.6 + (i % 3) * .5, ph: i * .37 }));
  const dropMat = new THREE.MeshPhysicalMaterial({ color: '#d7ecff', transparent: true, opacity: .55, roughness: .02, clearcoat: 1 });
  const dropMeshes = drops.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), dropMat); m.scale.y = 1.5; scene.add(m); return m; });
  const ringMat = new THREE.MeshBasicMaterial({ color: '#dfeaf4', transparent: true, opacity: .0, depthWrite: false });
  const rings = drops.map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 32), ringMat.clone()); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });

  // ———————— cameras (on ones) and focus ————————
  function cam(t) {
    const st = shotAt(t)[2], rp = RP.at(rTravel(Math.min(t, 7.3)));
    let pos, look, focus, aper, fov = 32;
    if (st === 'S1') { const u = eio(seg(t, 0, 5)); pos = lv([-30, 70, 44], [rp.p[0] - 5, 5.2, 24], u); look = lv([-10, 8, -10], [rp.p[0] + 2, 4.4, -2.6], u); fov = lerp(42, 30, u); focus = look; aper = lerp(150, 600, u); }
    else if (st === 'S2') { const u = eio(seg(t, 5, 7.6)); pos = lv([rp.p[0] - 2, 5.0, 23], [5.0, 4.0, 15], u); look = lv([rp.p[0] + 2.5, 4.0, -2.2], [1.8, 3.0, -3.4], u); const rack = eio(seg(t, 5.9, 6.4)) * (1 - eio(seg(t, 7.2, 7.8))); focus = rack > .5 ? V(DOG0.p[0], 1.6, DOG0.p[1]).toArray() : [rp.p[0], 5, rp.p[1]]; aper = 900; }
    else if (st === 'S3') { const u = (t - 10) / 7; pos = [lerp(3.0, 2.6, u), lerp(7.4, 7.0, u), lerp(-11.2, -10.2, u)]; look = [1.5, lerp(4.4, 3.9, u), -2.0]; focus = [1.6, 4.0, -2.6]; aper = 1100; fov = 30; }
    else if (st === 'S4') { const rack = eio(seg(t, 20.3, 20.9)); pos = [7.0, 2.5, -.4]; look = lv([1.8, 2.0, -4.8], [-4, 2.4, -6.8], rack * .6); focus = rack > .5 ? [POST.x, 3, POST.z] : [1.8, 2.2, -4.8]; aper = 1000; fov = 30; }
    else if (st === 'S5') { const dp = DP.at(dTravel(t)).p, u = eio(seg(t, 24.6, 25.2)); pos = lv([dp[0] + 1, 3.2, 4.2], [-1.6, 3.9, 2.6], u); look = lv([dp[0], 2.6, dp[1] - 1], [.1, 3.5, -2.4], u); focus = u > .5 ? [.1, 3.6, -2.3] : [dp[0], 3, dp[1]]; aper = 1100; fov = lerp(34, 28, u); }
    else { const u = eio(seg(t, 27.6, 30)); pos = lv([7.5, 5.0, 4.5], [24, 34, 40], u); look = lv([1.6, 3.8, -3.6], [-2, 6, -10], u); focus = [1.6, 3.8, -3.6]; aper = lerp(900, 250, u); fov = lerp(32, 40, u); }
    camera.position.set(...pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(...look);
    post.dof.focus = camera.position.distanceTo(V(...focus)); post.dof.aper = aper; post.dof.maxCoc = 14;
    // shadow frustum fitted to the shot
    const fc = V(...focus); for (const L of [city.key, city.sun]) { L.target.position.copy(fc); L.position.copy(fc).add(L === city.key ? V(-50, 90, -60) : V(80, 40, -90)); L.target.updateMatrixWorld(); const span = st === 'S1' || (st === 'S6' && t > 28.5) ? 40 : 18; Object.assign(L.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); L.shadow.camera.updateProjectionMatrix(); }
  }

  // ———————— subtitles (a dark pill with a brick icon) ————————
  const ov = document.getElementById('ov'), g = ov.getContext('2d');
  function brickIcon(x, y, s, col) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.roundRect(0, 8, 58, 26, 5); g.fill(); g.beginPath(); g.roundRect(7, 0, 18, 10, 3); g.roundRect(33, 0, 18, 10, 3); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 28, 58, 6); g.restore(); }
  function hud(t) {
    g.clearRect(0, 0, 1920, 1080);
    const s = SUBS.find(([a, b]) => t >= a && t < b); if (!s) return;
    g.font = '600 44px Fredoka'; const tw = g.measureText(s[2]).width, pw = tw + 150, ph = 80, x = (1920 - pw) / 2, y = 1080 - 150;
    g.fillStyle = 'rgba(18,20,26,.62)'; g.beginPath(); g.roundRect(x, y, pw, ph, 40); g.fill();
    brickIcon(x + 30, y + 20, 1, '#f4f4f1'); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(s[2], x + 110, y + ph / 2 + 2);
  }
  // ———————— the frame ————————
  let qa = { feet: [] };
  function frame(t0) {
    const t = Math.min(t0, DUR - 1e-4), tc = twos(t);
    const RPz = robotPose(tc); robot.pose(RPz);
    const DPz = dogPoseRaw(tc); dog.pose(DPz);
    // the battery: robot bay → robot hand → dog bay (one object, always somewhere)
    battery.visible = true; battery.userData.set(1, 1);
    const st = robot.state;
    if (tc < 12.3) { battery.position.copy(robot.torso.localToWorld(V(0, .78, .55))); battery.quaternion.copy(robot.torso.getWorldQuaternion(new THREE.Quaternion())); }
    else if (tc < 14.55) { const tip = st.hand[1].tip.clone().add(V(0, GY, 0)); battery.position.copy(tip).add(V(0, -.72, 0)); battery.quaternion.identity(); }
    else { battery.position.copy(dog.body.localToWorld(V(0, -.7, 0))); battery.quaternion.copy(dog.body.getWorldQuaternion(new THREE.Quaternion())); }
    // cable
    const f = cableAt(tc);
    if (tube) { scene.remove(tube); tube.geometry.dispose(); }
    tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(f), 140, .14, 10, false), cableMat); tube.castShadow = tube.receiveShadow = true; scene.add(tube);
    const e = f[N], b = f[N - 2]; conn.position.copy(e); conn.lookAt(e.clone().add(e.clone().sub(b)));
    if (tc >= 25.6) { conn.position.copy(portW).add(V(-.55, 0, 0)); conn.lookAt(portW.clone().add(V(1, 0, 0))); }
    // light
    const sunU = eio(seg(t, 27.4, 29.6));
    city.sun.intensity = 3.2 * sunU; city.sun.castShadow = sunU > .02; shaftMat.opacity = .22 * sunU; motes.material.opacity = .7 * sunU; city.key.intensity = 1.5 - .5 * sunU;
    scene.backgroundIntensity = .16 + .12 * sunU; scene.environmentIntensity = .42 + .1 * sunU;
    post.vig.uniforms.warm.value = lerp(-.42, .12, sunU);
    motes.rotation.y = t * .01; motes.position.y = Math.sin(t * .3) * .2;
    // drips
    drops.forEach((d, i) => { const c = ((t + d.ph) % d.period) / d.period, fall = c * d.period, y = d.y0 - .5 * 30 * fall * fall; const hit = y < .45; dropMeshes[i].visible = !hit; dropMeshes[i].position.set(d.x, Math.max(.45, y), d.z);
      const tf = Math.sqrt(2 * (d.y0 - .45) / 30) / d.period, rr = c - tf; rings[i].visible = rr > 0 && rr < .35; rings[i].position.set(d.x, .44, d.z); rings[i].scale.setScalar(.2 + rr * 3); rings[i].material.opacity = .5 * (1 - rr / .35); });
    cam(t);
    hud(t);
  }
  window.QA_POSE = t => { const P = robotPose(twos(t)); robot.pose(P); dog.pose(dogPoseRaw(twos(t))); return { feet: [-1, 1].map(s => robot.state.foot[s].ankle.toArray()), paws: Object.fromEntries(Object.entries(dog.state.paw).map(([k, v]) => [k, v.p.toArray()])), clamped: [...[-1, 1].map(s => robot.state.foot[s].clamped), ...[-1, 1].map(s => robot.state.hand[s].clamped)] }; };
  return { draw: frame, dur: DUR };
}
// sound events for the mixer
export const EV = (() => {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  for (let t = .4 + .5; t < 5.6; t += .5) add(t, 'step');
  add(5.6, 'servo', { dur: .3 }); for (const t of [6.5, 6.9, 7.3, 7.6, 7.85]) add(t, 'step'); add(7.9, 'kneel');
  for (let t = 0; t < 17.4; t += .5) add(t, 'blip');   // the dog's red LED
  add(8.6, 'tap'); add(9.0, 'tap'); add(11.25, 'grab_small'); add(11.4, 'hinge'); add(12.25, 'latch'); add(12.35, 'slide'); add(12.4, 'alarm_soft');
  add(13.4, 'hinge'); add(14.45, 'click'); add(14.85, 'hinge_close'); add(15.6, 'powerdown', { dur: 1.4 });
  add(17.4, 'powerup', { dur: .5 }); add(17.65, 'servo_small'); add(17.9, 'servo_small'); for (let i = 0; i < 4; i++) add(18.2 + i * .28 + .26, 'paw');
  add(19.9, 'tap'); add(20.1, 'tap');
  for (let t = 20.7; t < 22.5; t += .21) add(t, 'paw'); add(22.75, 'bite'); add(23.0, 'drag', { dur: 2.1 }); for (let t = 23.5; t < 25.0; t += .25) add(t, 'paw');
  add(25.6, 'plug'); add(25.65, 'charge', { dur: 1.6 }); add(27.0, 'boot'); add(27.2, 'wag', { dur: 1.6 }); for (let t = 27.4; t < 28.6; t += .22) add(t, 'paw'); add(28.9, 'hug');
  return ev.sort((a, b) => a.t - b.t);
})();
