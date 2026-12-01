// anim_v1.js — FROZEN copy of the walk engine before the gait rework (kept only as the 'before' reference of the
// gait lab: lab/src/gait.js?engine=v1). Do not use for production; see anim.js.
// anim.js — CRIME TRACE animation library. A Performer is evaluated STATELESSLY at any time t (frames can be rendered
// in parallel chunks, in any order): root motion comes from a scripted trajectory, footsteps are PLANNED ONCE
// (foot-locked plants: a planted foot never moves), the pelvis is placed so both legs are reachable, legs and arms are
// solved by two-bone IK with joint limits, then actions (reach, grip, hold, door, read, point, talk, look) are layered
// with weights. pose(t) returns QA numbers (IK error, clamps, planted-foot drift) for every frame.
// Library clips (clips.js) are parameter sets for this one engine: walk, run, sit, stand up, stairs, open door, pick
// up, drive, read, converse, point, look around, row, balance on a boat.
import * as THREE from 'three';
import { twoBone, aim, wpos, LIMITS } from './rig.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ss = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = THREE.MathUtils.lerp;
export const fwdOf = yaw => V(Math.sin(yaw), 0, Math.cos(yaw)), leftOf = yaw => V(Math.cos(yaw), 0, -Math.sin(yaw));
const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * t; };

// ———— root trajectory: moves along polylines with eased speed; yaw follows the path or explicit headings ————
export function makeTrajectory(start, yaw0, moves) {   // moves: [{ t0, t1, pts: [[x,z]...], yawEnd? }] (stand between moves)
  const segs = []; let pos = V(start[0], 0, start[1]), yaw = yaw0;
  for (const m of moves) { const pts = [pos.clone(), ...m.pts.map(([x, z]) => V(x, 0, z))], cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    segs.push({ ...m, pts, cum, L: cum[cum.length - 1], yawStart: yaw }); pos = pts[pts.length - 1].clone(); const d = pts[pts.length - 1].clone().sub(pts[pts.length - 2]); yaw = m.yawEnd ?? Math.atan2(d.x, d.z); segs[segs.length - 1].yawEnd = yaw; }
  const at = (seg, s) => { let i = 1; while (i < seg.cum.length - 1 && seg.cum[i] < s) i++; const u = (s - seg.cum[i - 1]) / Math.max(1e-6, seg.cum[i] - seg.cum[i - 1]); const p = seg.pts[i - 1].clone().lerp(seg.pts[i], THREE.MathUtils.clamp(u, 0, 1)), d = seg.pts[i].clone().sub(seg.pts[i - 1]); return { p, yaw: Math.atan2(d.x, d.z) }; };
  // eased distance: trapezoid speed profile with 0.5 s ramps
  const sOf = (seg, t) => { const T = seg.t1 - seg.t0, r = Math.min(.55, T / 3), vmax = seg.L / (T - r); const x = THREE.MathUtils.clamp(t - seg.t0, 0, T);
    if (x < r) return vmax * x * x / (2 * r); if (x > T - r) { const y = T - x; return seg.L - vmax * y * y / (2 * r); } return vmax * (x - r / 2); };
  return function (t) {
    let cur = { p: V(start[0], 0, start[1]), yaw: yaw0, moving: false, speed: 0 };
    for (const sg of segs) { if (t < sg.t0) break;
      if (t <= sg.t1) { const s = sOf(sg, t), a = at(sg, s), s2 = sOf(sg, t + .02), sp = (s2 - s) / .02; const turnIn = ss(sg.t0 - .05, sg.t0 + .45, t), turnOut = ss(sg.t1 - .5, sg.t1, t);
        let yw = angLerp(sg.yawStart, a.yaw, turnIn); if (sg.yawEnd !== undefined) yw = angLerp(yw, sg.yawEnd, turnOut * (Math.abs(sg.yawEnd - a.yaw) > 1e-3 ? 1 : 0));
        return { p: a.p, yaw: yw, moving: sp > .02, speed: sp }; }
      cur = { p: sg.pts[sg.pts.length - 1].clone(), yaw: sg.yawEnd, moving: false, speed: 0 }; }
    return cur;
  };
}

// ———— footstep planner (run once): alternating steps, landing where the pelvis will be at mid-stance ————
export function planSteps(traj, { t0 = 0, t1 = 15, width = .095, swing = .38, ds = .12, run = false, ground = () => 0 } = {}) {
  const dt = 1 / 240, steps = [], plant = {}, r0 = traj(t0);
  for (const [f, sgn] of [['L', 1], ['R', -1]]) plant[f] = { p: r0.p.clone().addScaledVector(leftOf(r0.yaw), sgn * width), yaw: r0.yaw };
  for (const f of ['L', 'R']) plant[f].p.y = ground(plant[f].p.x, plant[f].p.z);
  let next = 'L', busyUntil = t0, firstMove = true;
  const desired = (f, tl) => { const r = traj(tl), sgn = f === 'L' ? 1 : -1, ahead = r.moving ? r.speed * (run ? .12 : .32) : 0; const p = r.p.clone().addScaledVector(fwdOf(r.yaw), ahead).addScaledVector(leftOf(r.yaw), sgn * width); p.y = ground(p.x, p.z); return { p, yaw: r.yaw }; };
  for (let t = t0; t < t1; t += dt) {
    if (t < busyUntil) continue;
    const tl = t + swing, need = f => { const d = desired(f, tl); return plant[f].p.distanceTo(d.p) > .045 || Math.abs(angLerp(0, d.yaw - plant[f].yaw, 1)) > .18; };
    let f = next; if (!need(f)) { const o = f === 'L' ? 'R' : 'L'; if (need(o)) f = o; else continue; }
    if (firstMove) { // the first step starts with the foot on the side away from the turn (or the left)
      firstMove = false; }
    const to = desired(f, tl); steps.push({ foot: f, t0: t, t1: tl, from: { p: plant[f].p.clone(), yaw: plant[f].yaw }, to }); plant[f] = to;
    busyUntil = tl + (run ? -.05 : ds); next = f === 'L' ? 'R' : 'L';
  }
  return steps;
}
function footAt(steps, f, t, initial) {   // { p, yaw, lift (0..1 swing progress or -1 planted), heel (rad) }
  let last = initial;
  for (const s of steps) { if (s.foot !== f) continue; if (t < s.t0) return { ...last, swing: -1 }; if (t <= s.t1) { const u = (t - s.t0) / (s.t1 - s.t0), e = ss(0, 1, u);
      const p = s.from.p.clone().lerp(s.to.p, e); const d = s.from.p.distanceTo(s.to.p); p.y += Math.sin(Math.PI * u) * Math.min(.1, .03 + d * .12) + (s.to.p.y - s.from.p.y) * 0;
      return { p, yaw: angLerp(s.from.yaw, s.to.yaw, e), swing: u, dist: d }; } last = s.to; }
  return { ...last, swing: -1 };
}

// ———— the Performer ————
export function makePerformer(ch, script = {}) {
  const rig = ch.rig, B = rig.bones, J = rig.J, H = rig.H;
  const traj = script.traj || makeTrajectory([0, 0], 0, []), ground = script.ground || (() => 0);
  const steps = script.steps || planSteps(traj, { t0: 0, t1: script.dur || 15, run: script.run, ground, swing: script.run ? .3 : .38 });
  const r0 = traj(0), init = { L: { p: r0.p.clone().addScaledVector(leftOf(r0.yaw), .095), yaw: r0.yaw }, R: { p: r0.p.clone().addScaledVector(leftOf(r0.yaw), -.095), yaw: r0.yaw } };
  const legLen = rig.len('LeftUpLeg', 'LeftLeg') + rig.len('LeftLeg', 'LeftFoot'), armLen = rig.len('LeftArm', 'LeftForeArm') + rig.len('LeftForeArm', 'LeftHand');
  const ankleH = J.LeftFoot.y, hipDrop = J.Hips.y - J.LeftUpLeg.y, ballOff = J.LeftToeBase.clone().sub(J.LeftFoot);
  const W = (k, t, def = 0) => { const a = script.layers && script.layers[k]; return a ? a(t) : def; };   // scripted layers: functions of t
  const qa = { maxErr: 0, clamps: 0, frames: 0 };

  function pose(t) {
    rig.reset(); const r = traj(t), yaw = r.yaw, fw = fwdOf(yaw), lf = leftOf(yaw);
    // feet
    const F = { L: footAt(steps, 'L', t, init.L), R: footAt(steps, 'R', t, init.R) };
    if (script.feetOverride) Object.assign(F, script.feetOverride(t, F));
    // pelvis: between the feet, bob with the gait, lowered when needed so both legs reach (knees never locked)
    const mid = F.L.p.clone().add(F.R.p).multiplyScalar(.5), sway = (F.L.swing >= 0 ? -1 : F.R.swing >= 0 ? 1 : 0) * .018;
    const pel = V(lerp(r.p.x, mid.x, .35), 0, lerp(r.p.z, mid.z, .35)).addScaledVector(lf, sway);
    const gy = Math.min(F.L.swing >= 0 ? 9 : F.L.p.y, F.R.swing >= 0 ? 9 : F.R.p.y, ground(pel.x, pel.z) + .02);
    let py = (gy < 9 ? gy : 0) + J.Hips.y - .012 - W('crouch', t) - (r.moving ? .012 : 0);
    const swingAny = Math.max(F.L.swing, F.R.swing); if (swingAny >= 0) py += Math.sin(Math.PI * swingAny) * .014;
    if (script.pelvisOverride) { const o = script.pelvisOverride(t); if (o) { pel.copy(o.p); py = o.p.y; } }
    for (const f of ['L', 'R']) { const hip = V(pel.x, py - hipDrop, pel.z).addScaledVector(lf, (f === 'L' ? 1 : -1) * J.LeftUpLeg.x), an = F[f].p.clone(); an.y += ankleH;
      const d = hip.distanceTo(an), mx = legLen * .985; if (d > mx) { const dh = Math.sqrt(Math.max(0, mx * mx - (hip.x - an.x) ** 2 - (hip.z - an.z) ** 2)); py = Math.min(py, an.y + dh + hipDrop); } }
    B.Hips.position.set(pel.x, py, pel.z);
    const gaitTwist = (F.L.swing >= 0 ? Math.sin(Math.PI * F.L.swing) : 0) - (F.R.swing >= 0 ? Math.sin(Math.PI * F.R.swing) : 0);
    B.Hips.quaternion.setFromEuler(new THREE.Euler(W('pelvisPitch', t), yaw + gaitTwist * .06 * (r.moving ? 1 : 0), 0, 'YXZ'));
    // spine / neck / head (FK in the pelvis frame); look-at target overrides head yaw/pitch within the joint limits
    const lean = W('lean', t) + (r.moving ? Math.min(.08, r.speed * .03) : 0), twist = -gaitTwist * .09 + W('twist', t);
    B.Spine.quaternion.setFromEuler(new THREE.Euler(lean * .3, twist * .3, 0, 'YXZ')); B.Spine1.quaternion.setFromEuler(new THREE.Euler(lean * .35, twist * .35, 0, 'YXZ')); B.Spine2.quaternion.setFromEuler(new THREE.Euler(lean * .35, twist * .35, 0, 'YXZ'));
    rig.root.updateMatrixWorld(true);
    let hy = W('headYaw', t), hp = W('headPitch', t);
    if (script.look) { const tgt = script.look(t); if (tgt) { const hpw = wpos(B.Head), q = new THREE.Quaternion(); B.Spine2.getWorldQuaternion(q); const d = tgt.clone().sub(hpw).applyQuaternion(q.invert());
      const w = script.lookW ? script.lookW(t) : 1; hy = lerp(hy, THREE.MathUtils.clamp(Math.atan2(d.x, d.z), -LIMITS.headYaw * Math.PI / 180, LIMITS.headYaw * Math.PI / 180), w);
      hp = lerp(hp, THREE.MathUtils.clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), LIMITS.headPitch[0] * Math.PI / 180, LIMITS.headPitch[1] * Math.PI / 180), w); } }
    B.Neck.quaternion.setFromEuler(new THREE.Euler(hp * .4, hy * .4, 0, 'YXZ')); B.Head.quaternion.setFromEuler(new THREE.Euler(hp * .6, hy * .6, 0, 'YXZ'));
    rig.root.updateMatrixWorld(true);
    // legs: IK to the ankle; foot aimed along its yaw with heel lift at toe-off and toes up at heel strike
    let err = 0, clamps = 0;
    for (const [f, s] of [['L', 'Left'], ['R', 'Right']]) { const ft = F[f], ffw = fwdOf(ft.yaw), sw = ft.swing;
      const pitch = sw >= 0 ? (sw < .3 ? -.45 * Math.sin(Math.PI * sw / .3) * .6 : .25 * ss(.55, .95, sw) * (1 - ss(.95, 1, sw))) : 0;   // − = heel up
      const ax = ffw.clone().cross(V(0, 1, 0)).normalize(), rot = new THREE.Quaternion().setFromAxisAngle(ax, pitch);
      const ball = ft.p.clone().addScaledVector(ffw, ballOff.z).add(V(0, 0, 0)), anc = ft.p.clone(); anc.y += ankleH;
      const an = pitch < 0 ? ball.clone().add(anc.clone().sub(ball).applyQuaternion(rot)) : anc;
      const hipW = wpos(B[`${s}UpLeg`]), pole = hipW.clone().addScaledVector(ffw, 1).addScaledVector(lf, (f === 'L' ? 1 : -1) * .12).add(V(0, -.3, 0));
      const res = twoBone(rig, `${s}UpLeg`, `${s}Leg`, `${s}Foot`, an, pole, V(0, 0, 1), LIMITS.knee); err = Math.max(err, res.err); clamps += res.clamped ? 1 : 0;
      const fd = ffw.clone().applyQuaternion(rot), d0 = rig.restDir[`${s}Foot`], up = V(0, 1, 0).applyQuaternion(rot);
      aim(B[`${s}Foot`], d0, V(0, 1, 0), V(fd.x, fd.y + d0.y, fd.z), up);
      if (pitch < 0) { B[`${s}ToeBase`].quaternion.setFromAxisAngle(V(1, 0, 0), pitch); B[`${s}ToeBase`].updateMatrixWorld(true); } }
    // arms: natural swing, or IK to action targets (blended by weight)
    for (const [f, s, sgn] of [['L', 'Left', 1], ['R', 'Right', -1]]) {
      const sh = wpos(B[`${s}Arm`]), legSw = F[f === 'L' ? 'R' : 'L'].swing, ph = legSw >= 0 ? Math.sin(Math.PI * legSw) : 0, opp = F[f].swing >= 0 ? Math.sin(Math.PI * F[f].swing) : 0;
      const swingA = r.moving ? (ph - opp) * (.32 + Math.min(.25, r.speed * .08)) : 0, down = V(0, -1, 0).applyAxisAngle(lf, -swingA * -1);
      const qc = new THREE.Quaternion(); B.Spine2.getWorldQuaternion(qc); const lfC = V(1, 0, 0).applyQuaternion(qc), fwC = V(0, 0, 1).applyQuaternion(qc);
      let tgt = sh.clone().addScaledVector(V(0, -1, 0).applyAxisAngle(lfC, -swingA), armLen * .93).addScaledVector(lfC, sgn * .035).addScaledVector(fwC, .03 + (r.moving ? .02 : 0));
      let pole = sh.clone().addScaledVector(fwC, -.5).addScaledVector(lfC, sgn * .25).add(V(0, -.2, 0)), fingerDir = null, thumbDir = fwC.clone();
      const act = script.hands && script.hands[f] ? script.hands[f](t, { sh, fw: fwC, lf: lfC, rig }) : null;
      if (act && act.w > 0) { tgt.lerp(act.p, act.w); if (act.pole) pole.lerp(act.pole, act.w); if (act.fingers) fingerDir = act.fingers; if (act.thumb) thumbDir = thumbDir.lerp(act.thumb, act.w).normalize(); }
      const res = twoBone(rig, `${s}Arm`, `${s}ForeArm`, `${s}Hand`, tgt, pole, V(0, 0, -1), LIMITS.elbow); err = Math.max(err, act && act.w > .5 ? res.err : 0); clamps += act && act.w > .5 && res.clamped ? 1 : 0;
      const el = wpos(B[`${s}ForeArm`]), wr = wpos(B[`${s}Hand`]), dd = fingerDir ? wr.clone().sub(el).normalize().lerp(fingerDir, act.w).normalize() : wr.clone().sub(el).normalize();
      aim(B[`${s}Hand`], rig.restDir[`${s}Hand`], V(0, 0, 1), dd, thumbDir);
      const curl = act && act.grip !== undefined ? lerp(.25, act.grip, act.w) : .3, hd = rig.restDir[`${s}Hand`], pn = V(-sgn, -.3, 0).normalize(), axis = hd.clone().cross(pn).normalize();
      B[`${s}HandIndex1`].quaternion.setFromAxisAngle(axis, curl * 1.3); B[`${s}HandThumb1`].quaternion.setFromAxisAngle(axis, curl * .5);
    }
    if (script.after) script.after(t, rig);
    rig.root.updateMatrixWorld(true);
    qa.maxErr = Math.max(qa.maxErr, err); qa.clamps += clamps; qa.frames++;
    return { err, clamps, feet: F, root: r };
  }
  return { pose, steps, traj, qa, rig, handWorld: s => wpos(B[`${s}Hand`]), bone: n => B[n] };
}
