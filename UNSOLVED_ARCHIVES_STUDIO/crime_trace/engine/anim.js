// anim.js — CRIME TRACE animation library. A Performer is evaluated STATELESSLY at any time t (frames can be rendered
// in parallel chunks, in any order): root motion comes from a scripted trajectory, footsteps are PLANNED ONCE
// (foot-locked plants: a planted foot never moves), the pelvis is placed so both legs are reachable, legs and arms are
// solved by two-bone IK with joint limits, then actions (reach, grip, hold, door, read, point, talk, look) are layered
// with weights. pose(t) returns QA numbers (IK error, clamps, planted-foot drift) for every frame.
// Library clips (clips.js) are parameter sets for this one engine: walk, run, sit, stand up, stairs, open door, pick
// up, drive, read, converse, point, look around, row, balance on a boat.
// GAIT v2 (measured in lab/src/gait.js against the frozen anim_v1.js): foot roll (heel-off on the metatarsals → toe-off
// → swing with the heel rising behind and a low forward path → heel strike toes-up → roll onto the sole), pelvis height
// from the legs' real reach smoothed by a parabolic envelope (vertical acceleration bounded), a continuous gait phase
// for lateral sway / pelvic list, pelvis rotation and arm swing driven by the fore-aft foot separation (right phase:
// maximal at heel strike), thorax counter-rotation, head stabilised, toe-out, no on/off switches at start/stop.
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
// (v2: lands .26·speed ahead of the pelvis path; v1 used .32 — the leading foot 44 cm ahead → 10 cm pelvis dips)
export function planSteps(traj, { t0 = 0, t1 = 15, width = .08, swing = .38, ds = .12, run = false, ground = () => 0 } = {}) {
  const dt = 1 / 240, steps = [], plant = {}, r0 = traj(t0);
  for (const [f, sgn] of [['L', 1], ['R', -1]]) plant[f] = { p: r0.p.clone().addScaledVector(leftOf(r0.yaw), sgn * width), yaw: r0.yaw };
  for (const f of ['L', 'R']) plant[f].p.y = ground(plant[f].p.x, plant[f].p.z);
  let next = 'L', busyUntil = t0, firstMove = true;
  const desired = (f, tl) => { const r = traj(tl), sgn = f === 'L' ? 1 : -1, ahead = r.moving ? r.speed * (run ? .12 : .26) : 0; const p = r.p.clone().addScaledVector(fwdOf(r.yaw), ahead).addScaledVector(leftOf(r.yaw), sgn * width); p.y = ground(p.x, p.z); return { p, yaw: r.yaw }; };
  for (let t = t0; t < t1; t += dt) {
    if (t < busyUntil) continue;
    const tl = t + swing, need = f => { const d = desired(f, tl); return plant[f].p.distanceTo(d.p) > .045 || Math.abs(angLerp(0, d.yaw - plant[f].yaw, 1)) > .18; };
    let f = next; if (!need(f)) { const o = f === 'L' ? 'R' : 'L'; if (need(o)) f = o; else continue; }
    if (firstMove) { // the first step starts with the foot on the side away from the turn (or the left)
      firstMove = false; }
    const to = desired(f, tl); steps.push({ foot: f, t0: t, t1: tl, from: { p: plant[f].p.clone(), yaw: plant[f].yaw }, to }); plant[f] = to;
    busyUntil = tl + (run ? -.1 : ds); next = f === 'L' ? 'R' : 'L';   // run: 0.1 s flight between steps
  }
  return steps;
}

// ———— gait constants (radians / metres / seconds) ————
// TOE_OFF is the foot-to-ground angle at toe-off (~50°, the foot rolls over the metatarsals); the heel rise starts
// ~0.3 s before and accelerates (≈ 20° at the opposite heel strike); HEEL_STRIKE is the sole-to-ground angle at contact.
const TOE_OFF = .85, HEEL_STRIKE = .32, TOE_OUT = .09, HEEL_OFF_T = .3, LOAD_T = .11;
const stepScale = s => THREE.MathUtils.clamp((Math.hypot(s.to.p.x - s.from.p.x, s.to.p.z - s.from.p.z) - .06) / .34, 0, 1);   // in-place turns: no roll
// heel point in the Foot bone's local frame (rest rotations are identity): for QA of the heel contact
export const heelLocal = rig => new THREE.Vector3(0, -rig.J.LeftFoot.y, -.036 * rig.H);

// ———— the Performer ————
export function makePerformer(ch, script = {}) {
  const rig = ch.rig, B = rig.bones, J = rig.J, H = rig.H;
  const traj = script.traj || makeTrajectory([0, 0], 0, []), ground = script.ground || (() => 0), run = !!script.run, dur = script.dur || 15;
  const steps = script.steps || planSteps(traj, { t0: 0, t1: dur, run, ground, swing: run ? .46 : .38, width: run ? .05 : .08 });   // jog ≈ 165 steps/min (v1: 240)
  const W0 = .08, r0 = traj(0), init = { L: { p: r0.p.clone().addScaledVector(leftOf(r0.yaw), W0), yaw: r0.yaw }, R: { p: r0.p.clone().addScaledVector(leftOf(r0.yaw), -W0), yaw: r0.yaw } };
  for (const f of ['L', 'R']) init[f].p.y = ground(init[f].p.x, init[f].p.z);
  const legLen = rig.len('LeftUpLeg', 'LeftLeg') + rig.len('LeftLeg', 'LeftFoot'), armLen = rig.len('LeftArm', 'LeftForeArm') + rig.len('LeftForeArm', 'LeftHand');
  const ankleH = J.LeftFoot.y, hipDrop = J.Hips.y - J.LeftUpLeg.y, hipLat = Math.abs(J.LeftUpLeg.x), heelBack = .036 * H;
  const ballOff = J.LeftToeBase.clone().sub(J.LeftFoot); ballOff.x = 0;   // ankle → metatarsal joint (the heel-off hinge)
  const W = (k, t, def = 0) => { const a = script.layers && script.layers[k]; return a ? a(t) : def; };   // scripted layers: functions of t
  const qa = { maxErr: 0, clamps: 0, frames: 0 };
  const fsteps = { L: steps.filter(s => s.foot === 'L'), R: steps.filter(s => s.foot === 'R') };
  const hs = steps.map(s => ({ t: s.t1, foot: s.foot, sl: Math.hypot(s.to.p.x - s.from.p.x, s.to.p.z - s.from.p.z) / 2 })).sort((a, b) => a.t - b.t);   // heel strikes + step length
  const UP = V(0, 1, 0);
  const rotP = (yaw, pitch) => new THREE.Quaternion().setFromAxisAngle(fwdOf(yaw).cross(UP).normalize(), pitch);   // + = toes up
  // ankle position of a foot planted at p (ankle ground projection), pitched about the metatarsal joint or the heel
  const ankleOf = (p, yaw, pitch, pivot) => { const A = V(p.x, p.y + ankleH, p.z); if (!pitch) return A; const qy = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
    const P = pivot === 'heel' ? A.clone().add(V(0, -ankleH, -heelBack).applyQuaternion(qy)) : A.clone().add(ballOff.clone().applyQuaternion(qy));
    return P.clone().add(A.sub(P).applyQuaternion(rotP(yaw, pitch))); };

  // ———— foot kinematics at any time (pure): plant / heel-off / swing / heel strike + loading ————
  function footKin(f, t) {
    const list = fsteps[f], side = f === 'L' ? 1 : -1, toeOut = side * TOE_OUT; let prev = null, cur = null, next = null;
    for (const s of list) { if (t < s.t0) { next = s; break; } if (t <= s.t1) { cur = s; break; } prev = s; }
    if (!cur) { const pl = prev ? prev.to : init[f], yaw = pl.yaw + toeOut; let pitch = 0, contact = 'flat', pivot = 'ball';
      const stance0 = prev ? prev.t1 : -9, stance1 = next ? next.t0 : 1e9, sd = stance1 - stance0;
      if (next) { const ho = Math.min(HEEL_OFF_T, .48 * sd), k = THREE.MathUtils.clamp((t - next.t0 + ho) / ho, 0, 1) ** 1.6 * stepScale(next); if (k > 0) { pitch = -TOE_OFF * (run ? .7 : 1) * k; contact = 'ball'; } }
      if (prev && !pitch) { const dy = Math.abs(prev.to.p.y - prev.from.p.y), k = (1 - ss(prev.t1, prev.t1 + Math.min(LOAD_T, .25 * sd), t)) * stepScale(prev) * (1 - THREE.MathUtils.clamp(dy / .08, 0, 1));
        if (k > 0) { pitch = HEEL_STRIKE * (run ? .45 : 1) * k; contact = 'heel'; pivot = 'heel'; } }
      return { p: pl.p.clone(), yaw, swing: -1, pitch, contact, ankle: ankleOf(pl.p, yaw, pitch, pivot) }; }
    // swing: from the toe-off pose (heel up, hinged on the metatarsals) to the heel-strike pose (toes up, on the heel)
    const u = (t - cur.t0) / (cur.t1 - cur.t0), sc = stepScale(cur), dy = cur.to.p.y - cur.from.p.y, up = dy > .03;
    const th0 = -TOE_OFF * (run ? .7 : 1) * sc, th1 = HEEL_STRIKE * (run ? .45 : 1) * sc * (1 - THREE.MathUtils.clamp(Math.abs(dy) / .08, 0, 1));
    const y0 = cur.from.yaw + toeOut, y1 = cur.to.yaw + toeOut, A0 = ankleOf(cur.from.p, y0, th0, 'ball'), A1 = ankleOf(cur.to.p, y1, th1, 'heel');
    const eh = up ? ss(.12, 1, u) : ss(0, 1, u), ev = up ? ss(0, .55, u) : ss(0, 1, u);
    const flat1 = cur.to.p.y + ankleH, ankle = A0.clone().lerp(A1, eh); ankle.y = lerp(A0.y, flat1, up ? ev : ss(0, .45, u)) + (A1.y - flat1) * ss(.6, 1, u);
    // clearance: the heel rises behind early in the swing (knee flexion), then the foot travels low (~3 cm)
    ankle.y += (.13 * sc + .01) * (up ? .3 : run ? 1.9 : 1) * (u < .55 ? Math.sin(Math.PI * u / .55) ** 2 : 0) + (up ? .05 : .02) * Math.sin(Math.PI * u);   // on a step up the rise itself flexes the knee   // heel ≈ 20 cm up at 27 % of the swing; toes ≈ 2 cm clear at mid-swing
    ankle.addScaledVector(leftOf(cur.to.yaw), side * .014 * sc * Math.sin(Math.PI * u));   // slight outward arc past the stance foot
    const pitch = th0 * (1 - ss(0, .42, u)) + th1 * ss(.55, .97, u);
    const pg = cur.from.p.clone().lerp(cur.to.p, eh);
    return { p: pg, yaw: angLerp(y0, y1, eh), swing: u, pitch, contact: null, ankle, dist: cur.from.p.distanceTo(cur.to.p) };
  }
  const feetAt = t => { const F = { L: footKin('L', t), R: footKin('R', t) };
    if (script.feetOverride) { Object.assign(F, script.feetOverride(t, F)); for (const f of ['L', 'R']) { const ft = F[f]; if (!ft.ankle) { ft.ankle = V(ft.p.x, ft.p.y + ankleH, ft.p.z); ft.pitch = ft.pitch || 0; ft.contact = ft.swing < 0 ? 'flat' : null; } } }
    return F; };
  // continuous gait phase φ (0 = left heel strike, π = right heel strike) and how much the body is walking
  const walkW = t => ss(.08, .7, traj(t).speed || 0);
  function phase(t) { let i = -1; for (let k = 0; k < hs.length; k++) { if (hs[k].t <= t) i = k; else break; }
    const base = e => e.foot === 'L' ? 0 : Math.PI, last = hs[i], next = hs[i + 1];
    if (last && next && next.t - last.t < 1.2) { const u = (t - last.t) / (next.t - last.t); return { phi: base(last) + Math.PI * u, amp: 1, sl: lerp(last.sl, next.sl, u) }; }
    if (!last && next) return { phi: base(next) - Math.PI * (next.t - t) / .5, amp: ss(next.t - .6, next.t - .15, t), sl: next.sl };
    if (last) return { phi: base(last) + Math.PI * (t - last.t) / .5, amp: 1 - ss(0, .45, t - last.t), sl: last.sl };
    return { phi: 0, amp: 0, sl: 0 }; }
  const gaitAng = t => { const ph = phase(t), gw = ph.amp * walkW(t) * (script.pelvisOverride ? 0 : 1), sl = ph.sl || 0;
    return { ph, gw, sl, pelYaw: -.09 * sl * Math.cos(ph.phi) * gw, list: .04 * Math.sin(ph.phi) * gw }; };   // φ=0: left heel strike → left hip forward
  function pelvisXZ(t, F) { const r = traj(t), lf = leftOf(r.yaw), ph = phase(t), wk = walkW(t), pl = F.L.p.clone().add(F.R.p).multiplyScalar(.5);   // standing: between the feet
    return V(lerp(lerp(r.p.x, pl.x, .35), r.p.x, wk), 0, lerp(lerp(r.p.z, pl.z, .35), r.p.z, wk)).addScaledVector(lf, .017 * Math.sin(ph.phi) * ph.amp * wk); }
  // highest pelvis that both legs reach, and the rest height the gait wants
  function pelvisRaw(t) { const F = feetAt(t), r = traj(t), lf = leftOf(r.yaw), fw = fwdOf(r.yaw), pel = pelvisXZ(t, F), ga = gaitAng(t);
    const gy = (F.L.p.y + F.R.p.y) / 2;   // mean of the feet (a swinging foot counts where it is going): on stairs the body rises gradually
    let h = gy + J.Hips.y - .001 - .002 * walkW(t) - W('crouch', t);
    if (run) { const ph = phase(t), wk = walkW(t) * ph.amp; h += wk * (-.035 - .025 * Math.cos(2 * (ph.phi - .36 * Math.PI))); }   // jog: lowest at mid-stance (−6 cm), highest in flight (−1 cm)
    for (const f of ['L', 'R']) { const sd = f === 'L' ? 1 : -1, hip = pel.clone().addScaledVector(lf, sd * hipLat).addScaledVector(fw, -sd * hipLat * Math.sin(ga.pelYaw)), an = F[f].ankle, dh = Math.hypot(hip.x - an.x, hip.z - an.z), Lr = legLen * .998;
      h = Math.min(h, an.y + Math.sqrt(Math.max(0, Lr * Lr - dh * dh)) + hipDrop - sd * hipLat * Math.sin(ga.list)); }   // list raises one hip joint
    return h; }
  // parabolic lower envelope: never above the reach at any sampled time, vertical acceleration ≤ 2·C
  // evaluated on a FIXED time grid (1/120 s, memoised: still a pure function of t, any frame order) and interpolated —
  // samples taken relative to each frame alias the V-shaped reach limit into frame-to-frame wobble
  const C = 2.2, GD = 1 / 120, ER = 36, rawM = new Map(), envM = new Map();
  const rawAt = i => { let v = rawM.get(i); if (v === undefined) { if (rawM.size > 60000) rawM.clear(); v = pelvisRaw(i * GD); rawM.set(i, v); } return v; };
  const envAt = i => { let v = envM.get(i); if (v === undefined) { if (envM.size > 60000) envM.clear(); v = 1e9; for (let k = -ER; k <= ER; k++) { const d = k * GD; v = Math.min(v, rawAt(i + k) + C * d * d); } envM.set(i, v); } return v; };
  // then a Gaussian (σ 35 ms) rounds the corners where a valley parabola meets the rest height; where the blur would
  // lift a valley above the envelope a soft minimum with the envelope keeps it under the reach
  const SIG = .035, KS = 12, KW = Array.from({ length: 2 * KS + 1 }, (_, j) => Math.exp(-.5 * (((j - KS) * GD) / SIG) ** 2)), KN = KW.reduce((a, b) => a + b, 0), smM = new Map();
  const smAt = i => { let v = smM.get(i); if (v === undefined) { if (smM.size > 60000) smM.clear(); v = 0; for (let j = 0; j < KW.length; j++) v += KW[j] * envAt(i + j - KS); const e = envAt(i); v /= KN; v = (v + e - Math.sqrt((v - e) ** 2 + 2.25e-6)) / 2; smM.set(i, v); } return v; };
  const pelvisY = t => { const x = t / GD, i = Math.floor(x), u = x - i; return lerp(smAt(i), smAt(i + 1), u); };   // linear: no overshoot above the reach (Catmull-Rom overshot on stairs)

  function pose(t) {
    rig.reset(); const r = traj(t), yaw = r.yaw, fw = fwdOf(yaw), lf = leftOf(yaw), wk = walkW(t), ph = phase(t);
    const F = feetAt(t);
    // pelvis: position (lateral sway toward the stance leg), height (reach envelope), rotation, list
    const pel = pelvisXZ(t, F); let py = script.pelvisOverride ? 0 : pelvisY(t);
    if (script.pelvisOverride) { const o = script.pelvisOverride(t); if (o) { pel.copy(o.p); py = o.p.y; } }
    for (const f of ['L', 'R']) { const hip = V(pel.x, py - hipDrop, pel.z).addScaledVector(lf, (f === 'L' ? 1 : -1) * hipLat), an = F[f].ankle;   // safety: never beyond reach
      const mx = legLen * .999, dh2 = (hip.x - an.x) ** 2 + (hip.z - an.z) ** 2; if (hip.distanceTo(an) > mx) py = Math.min(py, an.y + Math.sqrt(Math.max(0, mx * mx - dh2)) + hipDrop); }
    B.Hips.position.set(pel.x, py, pel.z);
    const gate = script.pelvisOverride ? 0 : 1, ga = gaitAng(t), gw = ga.gw, sl = ga.sl, cph = Math.cos(ph.phi), pelYaw = ga.pelYaw, list = ga.list;
    B.Hips.quaternion.setFromEuler(new THREE.Euler(W('pelvisPitch', t), yaw + pelYaw, list, 'YXZ'));
    // spine: forward lean with speed, thorax counter-rotation, list compensated so the shoulders stay level
    const lean = W('lean', t) + Math.min(.08, (r.speed || 0) * .03), twist = .135 * sl * cph * gw + W('twist', t), roll = -list * .9;
    B.Spine.quaternion.setFromEuler(new THREE.Euler(lean * .3, twist * .3, roll * .4, 'YXZ')); B.Spine1.quaternion.setFromEuler(new THREE.Euler(lean * .35, twist * .35, roll * .35, 'YXZ')); B.Spine2.quaternion.setFromEuler(new THREE.Euler(lean * .35, twist * .35, roll * .25, 'YXZ'));
    rig.root.updateMatrixWorld(true);
    let hy = W('headYaw', t) - (pelYaw + twist - W('twist', t)) * .9, hp = W('headPitch', t);   // head keeps looking where the body goes
    if (script.look) { const tgt = script.look(t); if (tgt) { const hpw = wpos(B.Head), q = new THREE.Quaternion(); B.Spine2.getWorldQuaternion(q); const d = tgt.clone().sub(hpw).applyQuaternion(q.invert());
      const w = script.lookW ? script.lookW(t) : 1; hy = lerp(hy, THREE.MathUtils.clamp(Math.atan2(d.x, d.z), -LIMITS.headYaw * Math.PI / 180, LIMITS.headYaw * Math.PI / 180), w);
      hp = lerp(hp, THREE.MathUtils.clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), LIMITS.headPitch[0] * Math.PI / 180, LIMITS.headPitch[1] * Math.PI / 180), w); } }
    B.Neck.quaternion.setFromEuler(new THREE.Euler(hp * .4, hy * .4, -roll * .3, 'YXZ')); B.Head.quaternion.setFromEuler(new THREE.Euler(hp * .6, hy * .6, 0, 'YXZ'));
    rig.root.updateMatrixWorld(true);
    // legs: IK to the ankle; foot oriented by its yaw (with toe-out) and pitch; toes stay flat while the heel is up
    let err = 0, clamps = 0, errBy = '';
    for (const [f, s] of [['L', 'Left'], ['R', 'Right']]) { const ft = F[f], ffw = fwdOf(ft.yaw), pitch = ft.pitch || 0;
      const hipW = wpos(B[`${s}UpLeg`]), pole = hipW.clone().addScaledVector(ffw, 1).addScaledVector(lf, (f === 'L' ? 1 : -1) * .1).add(V(0, -.3, 0));
      const res = twoBone(rig, `${s}UpLeg`, `${s}Leg`, `${s}Foot`, ft.ankle, pole, V(0, 0, 1), LIMITS.knee); if (res.err > err) { err = res.err; errBy = `${s}Leg`; } clamps += res.clamped ? 1 : 0;
      const qy = new THREE.Quaternion().setFromAxisAngle(UP, ft.yaw), rp = rotP(ft.yaw, pitch), d0 = rig.restDir[`${s}Foot`];
      aim(B[`${s}Foot`], d0, UP, d0.clone().applyQuaternion(qy).applyQuaternion(rp), UP.clone().applyQuaternion(rp));
      if (pitch < 0) { B[`${s}ToeBase`].quaternion.setFromAxisAngle(V(1, 0, 0), pitch * (ft.swing >= 0 ? 1 - ss(.1, .45, ft.swing) : 1)); B[`${s}ToeBase`].updateMatrixWorld(true); } }
    // arms: pendulum in phase with the OPPOSITE foot (from the fore-aft foot separation, 60 ms behind), elbow bends
    // more on the forward swing; or IK to action targets (blended by weight)
    const armA = (run ? .7 : Math.min(.42, .46 * sl)) * gw, armC = Math.cos(ph.phi - .28);   // walk ≈ ±17° at a 0.7 m step, peak just after heel strike
    for (const [f, s, sgn] of [['L', 'Left', 1], ['R', 'Right', -1]]) {
      const sh = wpos(B[`${s}Arm`]), swingA = -sgn * armA * armC, fwdness = Math.max(0, swingA) / .35;
      const qc = new THREE.Quaternion(); B.Spine2.getWorldQuaternion(qc); const lfC = V(1, 0, 0).applyQuaternion(qc), fwC = V(0, 0, 1).applyQuaternion(qc);
      let tgt = sh.clone().addScaledVector(V(0, -1, 0).applyAxisAngle(lfC, -swingA), armLen * (run ? lerp(.95, .68, wk) : .95 - .07 * fwdness)).addScaledVector(lfC, sgn * (.035 - .02 * fwdness)).addScaledVector(fwC, .03 + (run ? 0 : .02) * wk);   // run: elbows ≈ 90°
      let pole = sh.clone().addScaledVector(fwC, -.5).addScaledVector(lfC, sgn * .25).add(V(0, -.2, 0)), fingerDir = null, thumbDir = fwC.clone();
      const act = script.hands && script.hands[f] ? script.hands[f](t, { sh, fw: fwC, lf: lfC, rig }) : null;
      if (act && act.w > 0) { tgt.lerp(act.p, act.w); if (act.pole) pole.lerp(act.pole, act.w); if (act.fingers) fingerDir = act.fingers; if (act.thumb) thumbDir = thumbDir.lerp(act.thumb, act.w).normalize(); }
      const res = twoBone(rig, `${s}Arm`, `${s}ForeArm`, `${s}Hand`, tgt, pole, V(0, 0, -1), LIMITS.elbow); if (act && act.w > .5 && res.err > err) { err = res.err; errBy = `${s}Arm`; } clamps += act && act.w > .5 && res.clamped ? 1 : 0;
      const el = wpos(B[`${s}ForeArm`]), wr = wpos(B[`${s}Hand`]), dd = fingerDir ? wr.clone().sub(el).normalize().lerp(fingerDir, act.w).normalize() : wr.clone().sub(el).normalize();
      aim(B[`${s}Hand`], rig.restDir[`${s}Hand`], V(0, 0, 1), dd, thumbDir);
      const curl = act && act.grip !== undefined ? lerp(.25, act.grip, act.w) : .3, hd = rig.restDir[`${s}Hand`], pn = V(-sgn, -.3, 0).normalize(), axis = hd.clone().cross(pn).normalize();
      B[`${s}HandIndex1`].quaternion.setFromAxisAngle(axis, curl * 1.3); B[`${s}HandThumb1`].quaternion.setFromAxisAngle(axis, curl * .5);
    }
    if (script.after) script.after(t, rig);
    rig.root.updateMatrixWorld(true);
    qa.maxErr = Math.max(qa.maxErr, err); qa.clamps += clamps; qa.frames++;
    return { err, errBy, clamps, feet: F, root: r };
  }
  return { pose, steps, traj, qa, rig, handWorld: s => wpos(B[`${s}Hand`]), bone: n => B[n] };
}
