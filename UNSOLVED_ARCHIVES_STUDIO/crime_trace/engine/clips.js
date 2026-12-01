// clips.js — the CRIME TRACE animation library: 14 reusable clips, each a parameter set for the ONE Performer engine
// (anim.js) plus the minimal props it needs. Every clip is placed at an origin O (world offset) so many clips can live
// in one scene. A clip returns { dur, script, props (Group), cam: t => [pos, look], key (time for stills), checks }.
import * as THREE from 'three';
import { makeTrajectory, planSteps, fwdOf, leftOf } from './anim.js';
import { makeDoor } from './env.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ss = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = THREE.MathUtils.lerp;
const box = (w, h, d, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: .9 })); m.castShadow = m.receiveShadow = true; return m; };
const P2 = (O, x, z) => [O.x + x, O.z + z];
const side = (O, x, y, z, lx, ly, lz) => () => [V(O.x + x, y, O.z + z), V(O.x + lx, ly, O.z + lz)];

export const CLIPS = {
  walk: O => { const tr = makeTrajectory(P2(O, 0, -.5), 0, [{ t0: .2, t1: 3.8, pts: [P2(O, 0, 4)] }]); return { dur: 4, key: 1.6, script: { traj: tr }, cam: t => { const z = tr(t).p.z; return [V(O.x + 3.4, 1.25, z + .2), V(O.x, .95, z)]; } }; },
  run: O => { const tr = makeTrajectory(P2(O, 0, -1), 0, [{ t0: .1, t1: 3.1, pts: [P2(O, 0, 7.5)] }]); return { dur: 3.2, key: 1.5, script: { run: true, traj: tr, layers: { lean: () => .18 } }, cam: t => { const z = tr(t).p.z; return [V(O.x + 3.8, 1.2, z + .3), V(O.x, .95, z)]; } }; },
  sit: O => { const seat = V(O.x, .47, O.z + .32), feet = { L: { p: V(O.x + .11, 0, O.z - .2), yaw: Math.PI }, R: { p: V(O.x - .11, 0, O.z - .2), yaw: Math.PI } }, chair = chairProp(O);
    const k = t => ss(.6, 1.9, t); return { dur: 2.8, key: 2.4, props: chair, script: { traj: makeTrajectory(P2(O, 0, -.18), Math.PI, []), feetOverride: () => ({ L: { ...feet.L, swing: -1 }, R: { ...feet.R, swing: -1 } }),
      pelvisOverride: t => ({ p: V(O.x, lerp(.935, seat.y + .09, k(t)) - .05 * Math.sin(Math.PI * k(t)), lerp(O.z - .17, seat.z, k(t))) }), layers: { lean: t => .45 * Math.sin(Math.PI * k(t)) + .05 * k(t), pelvisPitch: t => -.05 * k(t) },
      hands: { L: thighHands(1, k), R: thighHands(-1, k) } }, cam: side(O, 2.2, 1.1, -.6, 0, .75, .1) }; },
  standup: O => { const c = CLIPS.sit(O), f = c.script, rev = t => 2.8 - t; return { ...c, key: 1.2, script: { ...f, pelvisOverride: t => f.pelvisOverride(rev(t)), layers: { lean: t => f.layers.lean(rev(t)), pelvisPitch: t => f.layers.pelvisPitch(rev(t)) }, hands: { L: (t, c2) => f.hands.L(rev(t), c2), R: (t, c2) => f.hands.R(rev(t), c2) } } }; },
  stairs: O => { const g = (x, z) => { const s = Math.floor((z - O.z - 1) / .28) + 1; return THREE.MathUtils.clamp(s, 0, 7) * .17 * (Math.abs(x - O.x) < .7 ? 1 : 0); }, props = new THREE.Group();
    for (let i = 1; i <= 7; i++) { const st = box(1.3, .17 * i, .28, '#5d4b3d'); st.position.set(O.x, .17 * i / 2, O.z + 1 + (i - .5) * .28); props.add(st); } const top = box(1.3, 1.19, 1.6, '#5d4b3d'); top.position.set(O.x, .595, O.z + 1 + 7 * .28 + .8); props.add(top);
    // footsteps planned explicitly: two level steps, then ONE tread per step (nobody climbs two at a time at walking
    // speed, which the level planner did), each foot fully on its tread (heel inside, toe short of the next riser),
    // stair cadence ≈ 0.64 s; then the landing, feet together. The pelvis path follows the feet (smoothed).
    const W0 = .08, z1 = O.z + 1, tz = i => z1 + (i - .5) * .28 - .07, plan = [['L', O.z + .45, 0], ['R', O.z + .8, 0]];
    for (let i = 1; i <= 7; i++) plan.push([i % 2 ? 'L' : 'R', tz(i), .17 * i]); plan.push(['R', z1 + 7 * .28 + .16, 1.19], ['L', z1 + 7 * .28 + .16, 1.19]);
    const plant = { L: { p: V(O.x + W0, 0, O.z), yaw: 0 }, R: { p: V(O.x - W0, 0, O.z), yaw: 0 } }, steps = []; let tt = .3;
    for (const [f, z, y] of plan) { const lvl = y === plant[f].p.y && y === 0, sw = lvl ? .4 : .44, to = { p: V(O.x + (f === 'L' ? W0 : -W0), y, z), yaw: 0 };
      steps.push({ foot: f, t0: tt, t1: tt + sw, from: { p: plant[f].p.clone(), yaw: 0 }, to }); plant[f] = to; tt += sw + (lvl ? .14 : .2); }
    const feetMid = t => { const pos = f => { let p = null; for (const st of steps) { if (st.foot !== f) continue; if (t < st.t0) return p || st.from.p.clone(); if (t <= st.t1) return st.from.p.clone().lerp(st.to.p, ss(st.t0, st.t1, t)); p = st.to.p.clone(); } return p; };
      return pos('L').add(pos('R')).multiplyScalar(.5); };
    const trajS = t => { let m = V(), n = 0; for (let k = -12; k <= 12; k++) { const w = Math.exp(-.5 * (k / 6) ** 2); m.addScaledVector(feetMid(t + k * .025), w); n += w; } m.multiplyScalar(1 / n); m.y = 0; return m; };
    const traj = t => { const p = trajS(t), p2 = trajS(t + .02), sp = p2.distanceTo(p) / .02; return { p, yaw: 0, moving: sp > .02, speed: sp }; };
    const dur = Math.ceil((tt + .6) * 10) / 10;
    return { dur, key: 3.0, reel: Math.min(dur, 6), props, script: { ground: g, steps, traj }, cam: t => { const z = trajS(t).z; return [V(O.x + 3.2, 1.3 + .17 * Math.max(0, (z - z1) / .28), z + .3), V(O.x, .9 + .17 * Math.max(0, (z - z1) / .28), z + .1)]; } }; },
  door: O => { const props = new THREE.Group(), M = () => new THREE.MeshStandardMaterial({ color: '#4c4038', roughness: .9 }), d = makeDoor(k => k === 'brass' ? new THREE.MeshStandardMaterial({ color: '#8c7b52', roughness: .5 }) : M()); d.position.x += O.x; d.position.z += O.z - 7 + 1.2; props.add(d);
    const fr = box(.12, 2.2, .12, '#2e393d'); fr.position.set(O.x + .51, 1.1, O.z + 1.2); props.add(fr); const fl = fr.clone(); fl.position.x = O.x - .51; props.add(fl);
    const lever = d.userData.handle.userData.corridor, ang = t => .3 * ss(1.6, 2.0, t) + 1.3 * ss(1.95, 2.9, t), grip = () => { const p = V(-.06, 0, 0); lever.localToWorld(p); return p; };
    return { dur: 3.6, key: 1.7, props, update: t => { d.rotation.y = -ang(t); lever.rotation.z = -.5 * ss(1.25, 1.5, t) * (1 - ss(1.7, 1.9, t)); d.updateMatrixWorld(true); },
      script: { traj: makeTrajectory(P2(O, .05, -.4), 0, [{ t0: .1, t1: 1.1, pts: [P2(O, .05, .78)] }, { t0: 1.75, t1: 3.5, pts: [P2(O, .05, 1.2), P2(O, .1, 2.4)] }]), look: () => grip(), lookW: t => 1 - ss(2.0, 2.4, t),
        hands: { L: (t, c) => ({ p: grip().add(V(0, .015, -.01)), w: ss(.6, 1.2, t) * (1 - ss(1.75, 2.0, t)), pole: c.sh.clone().addScaledVector(c.lf, .5).add(V(0, -.3, -.3)), fingers: V(0, -.35, 1).normalize(), thumb: V(-.4, .6, 0).normalize(), grip: .85 }) } },
      cam: side(O, 1.8, 1.5, -.6, .2, 1.05, 1.1) }; },
  // the object (a box file) lies on a low cabinet: a floor pick-up asked a 0.78 m reach of a 0.64 m arm (QA: 35 cm IK error)
  pickup: O => { const obj = box(.30, .12, .22, '#a58d6a'), props = new THREE.Group(); props.add(obj); const cab = box(.42, .62, .32, '#4a4f52'); cab.position.set(O.x - .04, .31, O.z + .52); props.add(cab);   // cabinet front 0.36 m ahead of the ankles: the squatting knee (≈0.26 m + trouser) stays clear
    const base = V(O.x - .04, .68, O.z + .45); obj.position.copy(base);   // overhangs the cabinet front by 2 cm, within reach
    const objPos = t => { const u = ss(1.9, 2.9, t); return base.clone().lerp(V(O.x - .02, 1.05, O.z + .34), u); };
    return { dur: 3.4, key: 1.8, props, update: t => obj.position.copy(objPos(t)),
      script: { traj: makeTrajectory(P2(O, 0, 0), 0, []), layers: { crouch: t => .23 * ss(.4, 1.6, t) * (1 - ss(2.0, 2.9, t)), lean: t => .76 * ss(.4, 1.6, t) * (1 - ss(2.0, 2.9, t)) }, look: t => objPos(t), lookW: () => .8,
        hands: { R: (t, c) => ({ p: objPos(t).add(V(-.15, 0, 0)), w: ss(.9, 1.6, t), pole: c.sh.clone().addScaledVector(c.lf, -.4).add(V(0, -.3, -.3)), fingers: V(1, -.2, .2).normalize(), thumb: V(0, 1, 0), grip: lerp(.3, .8, ss(1.6, 1.85, t)) }),
          L: (t, c) => ({ p: objPos(t).add(V(.15, 0, 0)), w: ss(1.0, 1.7, t), pole: c.sh.clone().addScaledVector(c.lf, .4).add(V(0, -.3, -.3)), fingers: V(-1, -.2, .2).normalize(), thumb: V(0, 1, 0), grip: lerp(.3, .8, ss(1.6, 1.85, t)) }) } },
      cam: side(O, 1.9, 1.15, 1.6, 0, .6, .3) }; },
  drive: O => { const props = new THREE.Group(), seat = box(.5, .12, .5, '#2a2d30'); seat.position.set(O.x, .34, O.z); props.add(seat); const back = box(.5, .6, .1, '#2a2d30'); back.position.set(O.x, .7, O.z - .27); back.rotation.x = -.18; props.add(back);
    const floor = box(.9, .05, 1.4, '#3a3d40'); floor.position.set(O.x, .025, O.z + .4); props.add(floor); const wheel = new THREE.Mesh(new THREE.TorusGeometry(.19, .016, 8, 32), new THREE.MeshStandardMaterial({ color: '#1d1c1b' })); wheel.position.set(O.x, .96, O.z + .36); wheel.rotation.x = -1.1; props.add(wheel);
    const col = box(.04, .04, .4, '#1d1c1b'); col.position.set(O.x, .86, O.z + .52); col.rotation.x = -.45; props.add(col); const steer = t => .35 * Math.sin(t * 1.4);
    const rim = (a) => V(Math.sin(a) * .19, Math.cos(a) * .19, 0).applyEuler(new THREE.Euler(-1.1, 0, 0)).add(wheel.position);
    const feet = { L: { p: V(O.x + .13, .05, O.z + .62), yaw: 0, swing: -1 }, R: { p: V(O.x - .13, .05, O.z + .66), yaw: 0, swing: -1 } };
    return { dur: 4, key: 1.2, props, update: t => wheel.rotation.z = steer(t), script: { traj: makeTrajectory(P2(O, 0, 0), 0, []), feetOverride: () => feet, pelvisOverride: () => ({ p: V(O.x, .5, O.z - .02) }), layers: { lean: () => -.08 },
      hands: { L: (t, c) => ({ p: rim(-1.25 + steer(t)), w: 1, pole: c.sh.clone().addScaledVector(c.lf, .5).add(V(0, -.4, 0)), grip: .9, thumb: V(0, 1, 0) }), R: (t, c) => ({ p: rim(1.25 + steer(t)), w: 1, pole: c.sh.clone().addScaledVector(c.lf, -.5).add(V(0, -.4, 0)), grip: .9, thumb: V(0, 1, 0) }) } },
      cam: side(O, -1.7, 1.4, 1.3, 0, .9, .2) }; },
  read: O => { const doc = box(.22, .006, .3, '#e8e1d1'), props = new THREE.Group(); props.add(doc); const dp = t => V(O.x, 1.12 + .01 * Math.sin(t * 1.7), O.z + .33), dq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, 0, 0));
    const edge = (t, s) => V(s * .1, 0, 0).applyQuaternion(dq).add(dp(t)); return { dur: 3, key: 1.5, props, update: t => { doc.position.copy(dp(t)); doc.quaternion.copy(dq); },
      script: { traj: makeTrajectory(P2(O, 0, 0), 0, []), look: t => dp(t), lookW: () => 1, layers: { lean: () => .06 },
        hands: { L: (t, c) => ({ p: edge(t, 1), w: 1, pole: c.sh.clone().addScaledVector(c.lf, .4).add(V(0, -.4, -.2)), fingers: V(-1, 0, 0).applyQuaternion(dq), thumb: V(0, 1, 0).applyQuaternion(dq), grip: .7 }), R: (t, c) => ({ p: edge(t, -1), w: 1, pole: c.sh.clone().addScaledVector(c.lf, -.4).add(V(0, -.4, -.2)), fingers: V(1, 0, 0).applyQuaternion(dq), thumb: V(0, 1, 0).applyQuaternion(dq), grip: .7 }) } },
      cam: side(O, -1.3, 1.6, 1.4, 0, 1.2, 0) }; },
  converse: O => { const partner = V(O.x + 1.1, 1.6, O.z + .9); return { dur: 4, key: 1.9, script: { traj: makeTrajectory(P2(O, 0, 0), .55, []), look: () => partner, lookW: () => 1, layers: { twist: t => .06 * Math.sin(t * 1.3) },
      hands: { R: (t, c) => ({ p: c.sh.clone().addScaledVector(c.fw, .34).add(V(0, -.28 + .07 * Math.sin(t * 3.1), 0)).addScaledVector(c.lf, -.1 + .08 * Math.sin(t * 1.7)), w: ss(.3, .9, t) * (1 - ss(3.2, 3.8, t)), pole: c.sh.clone().addScaledVector(c.lf, -.5).add(V(0, -.4, -.2)), fingers: c.fw.clone().add(V(0, .3, 0)).normalize(), thumb: V(0, 1, 0), grip: .15 }),
        L: (t, c) => ({ p: c.sh.clone().addScaledVector(c.fw, .3).add(V(0, -.33, 0)).addScaledVector(c.lf, .06), w: ss(1.4, 1.9, t) * (1 - ss(2.6, 3.1, t)), pole: c.sh.clone().addScaledVector(c.lf, .5).add(V(0, -.4, -.2)), fingers: c.fw.clone().add(V(0, .4, 0)).normalize(), thumb: V(0, 1, 0), grip: .1 }) } },
    cam: side(O, -1.0, 1.55, 2.4, .3, 1.35, .2) }; },
  point: O => { const tgt = V(O.x + 1.8, 2.0, O.z + 3.0); return { dur: 3, key: 1.6, script: { traj: makeTrajectory(P2(O, 0, 0), .2, []), look: () => tgt, lookW: () => 1, layers: { twist: t => .18 * ss(.4, 1.2, t) },
      hands: { L: (t, c) => { const d = tgt.clone().sub(c.sh).normalize(); return { p: c.sh.clone().addScaledVector(d, .57), w: ss(.4, 1.2, t) * (1 - ss(2.4, 2.9, t)), pole: c.sh.clone().addScaledVector(c.lf, .3).add(V(0, -.6, 0)), fingers: d, thumb: V(0, 1, 0), grip: .55 }; } } },
    cam: side(O, -.9, 1.5, 3.3, .3, 1.3, .4) }; },
  lookaround: O => ({ dur: 4.4, key: 2.6, script: { traj: makeTrajectory(P2(O, 0, 0), 0, [{ t0: .6, t1: 1.8, pts: [P2(O, .02, .02)], yawEnd: 1.1 }, { t0: 2.4, t1: 3.8, pts: [P2(O, .01, .03)], yawEnd: -.7 }]), layers: { headYaw: t => .5 * Math.sin(t * 1.6), headPitch: t => -.08 } },
    cam: side(O, 0, 1.6, 3.0, 0, 1.2, 0) }),
  row: O => { const props = new THREE.Group(), hull = box(1.3, .35, 3.4, '#3f342c'); hull.position.set(O.x, .17, O.z); props.add(hull); const thw = box(1.2, .05, .25, '#5d4b3d'); thw.position.set(O.x, .45, O.z); props.add(thw);
    const strt = box(1.0, .08, .1, '#5d4b3d'); strt.position.set(O.x, .38, O.z + .62); props.add(strt); const ph = t => t * 2.3, oars = [1, -1].map(s => { const o = box(.035, .035, 2.6, '#8a6d52'); props.add(o); return o; });
    const handle = (t, s) => { const a = ph(t); return V(O.x + s * .2, .82 + .08 * Math.cos(a), O.z + .28 + .26 * Math.sin(a)); }, lock = s => V(O.x + s * .62, .62, O.z + .1);
    const feet = { L: { p: V(O.x + .14, .35, O.z + .58), yaw: 0, swing: -1 }, R: { p: V(O.x - .14, .35, O.z + .58), yaw: 0, swing: -1 } };
    return { dur: 4, key: 1.0, props, update: t => oars.forEach((o, i) => { const s = i ? -1 : 1, h = handle(t, s), L = lock(s), d = L.clone().sub(h).normalize(); o.position.copy(h).addScaledVector(d, 1.3); o.lookAt(L); }),
      script: { traj: makeTrajectory(P2(O, 0, 0), 0, []), feetOverride: () => feet, pelvisOverride: t => ({ p: V(O.x, .57, O.z - .03 + .05 * Math.sin(ph(t))) }), layers: { lean: t => .25 + .3 * Math.sin(ph(t)) },
        hands: { L: (t, c) => ({ p: handle(t, 1), w: 1, pole: c.sh.clone().addScaledVector(c.lf, .5).add(V(0, -.2, -.3)), grip: .9, thumb: V(0, 1, 0) }), R: (t, c) => ({ p: handle(t, -1), w: 1, pole: c.sh.clone().addScaledVector(c.lf, -.5).add(V(0, -.2, -.3)), grip: .9, thumb: V(0, 1, 0) }) } },
      cam: side(O, 2.4, 1.4, 1.2, 0, .7, .1) }; },
  balance: O => { const props = new THREE.Group(), deck = box(2.4, .1, 3, '#5d4b3d'); props.add(deck); const roll = t => .12 * Math.sin(t * 1.5), pitch = t => .04 * Math.sin(t * 1.1 + 1), heave = t => .5 + .06 * Math.sin(t * 1.3);
    const M = t => new THREE.Matrix4().compose(V(O.x, heave(t), O.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch(t), 0, roll(t))), V(1, 1, 1)), onDeck = (t, x, z) => V(x, .05, z).applyMatrix4(M(t));
    return { dur: 4, key: 1.0, props, update: t => { deck.position.set(0, 0, 0); deck.matrixAutoUpdate = false; deck.matrix.copy(M(t)); deck.matrixWorldNeedsUpdate = true; },
      script: { traj: makeTrajectory(P2(O, 0, 0), 0, []), feetOverride: t => ({ L: { p: onDeck(t, .17, .02), yaw: 0, swing: -1 }, R: { p: onDeck(t, -.17, -.02), yaw: 0, swing: -1 } }),
        pelvisOverride: t => { const m = onDeck(t, 0, 0); return { p: V(m.x - roll(t) * .25, m.y + .9, m.z) }; }, layers: { twist: t => -.05 * Math.sin(t * 1.5) },
        hands: { L: (t, c) => ({ p: c.sh.clone().addScaledVector(c.lf, .35).add(V(0, -.35 + roll(t) * .8, 0)).addScaledVector(c.fw, .08), w: 1, pole: c.sh.clone().add(V(0, -.3, -.4)), grip: .2 }), R: (t, c) => ({ p: c.sh.clone().addScaledVector(c.lf, -.35).add(V(0, -.35 - roll(t) * .8, 0)).addScaledVector(c.fw, .08), w: 1, pole: c.sh.clone().add(V(0, -.3, -.4)), grip: .2 }) } },
      cam: side(O, 0, 1.6, 3.4, 0, 1.2, 0) }; },
};
function chairProp(O) { const g = new THREE.Group(), s = box(.46, .05, .44, '#40352d'); s.position.set(O.x, .445, O.z + .34); g.add(s); const b = box(.46, .5, .04, '#40352d'); b.position.set(O.x, .72, O.z + .56); g.add(b);
  for (const [x, z] of [[-.2, .16], [.2, .16], [-.2, .52], [.2, .52]]) { const l = box(.035, .42, .035, '#2a2d30'); l.position.set(O.x + x, .21, O.z + z); g.add(l); } return g; }
function thighHands(s, k) { return (t, c) => { const knee = c.rig.bones[s > 0 ? 'LeftLeg' : 'RightLeg'].getWorldPosition(V()), hip = c.rig.bones[s > 0 ? 'LeftUpLeg' : 'RightUpLeg'].getWorldPosition(V());
  return { p: hip.clone().lerp(knee, .62).add(V(0, .07, 0)), w: ss(.2, .9, k(t)), pole: c.sh.clone().addScaledVector(c.lf, s * .4).add(V(0, -.3, -.3)), grip: .25 }; }; }
export const CLIP_LABELS = { walk: 'CAMMINATA', run: 'CORSA', sit: 'SEDERSI', standup: 'ALZARSI', stairs: 'SCALE', door: 'APRIRE PORTA', pickup: 'PRENDERE OGGETTO', drive: 'GUIDARE', read: 'LEGGERE', converse: 'CONVERSARE', point: 'INDICARE', lookaround: 'OSSERVARE', row: 'REMARE', balance: 'EQUILIBRIO SU BARCA' };
