// Acting engine: everything here is a pure function of t (any frame renders alone, in any order).
// Layers per character: keyed poses (hold + eased blend) → walk cycle on a path → groove on the beat grid (pattern varies
// per bar, never a constant bounce) → breath → gaze (head + eyes find the target) → gesture fx (wave, nod, laugh).
// Face: keyed expressions → blinks → eye contact → lip-sync from the words and the isolated vocal's envelope.
import * as THREE from 'three';
import { REST, mixPose, groundFeet } from '../assets/characters/rigs/rig.js';
import { VISEME, visemesOf } from '../assets/characters/lipsync/visemes.js';
import { clamp, lerp, sstep, h3, DEG } from './facet.js';

export const ease = u => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };

// —— generic hold-and-blend track: keys [{ t, v, d }] — v is reached at t, blending in over d seconds ——
export function trackAt(keys, t, mix) {
  let i = 0; while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  if (i === keys.length - 1) return keys[i].v;
  const n = keys[i + 1], d = n.d ?? .5, s = n.t - d;
  if (t <= s) return keys[i].v;
  return mix(keys[i].v, n.v, ease((t - s) / d));
}
// faces are normalised to explicit per-side values before mixing
const F0 = { look: [0, 0], lid: { up: .12, lo: .05, slant: 0 }, brow: { up: 0, ang: 0 }, mouth: { open: 0, wide: 0, round: 0, smile: .15, teeth: 0, tongue: 0, smirk: 0 }, ears: { perk: 0, droop: 0 } };
export function normFace(f = {}) {
  const lid = { ...F0.lid, ...f.lid }, brow = { ...F0.brow, ...f.brow }, ears = { ...F0.ears, ...f.ears };
  return {
    look: f.look ?? [0, 0],
    lid: { upL: lid.upL ?? lid.up, upR: lid.upR ?? lid.up, loL: lid.loL ?? lid.lo, loR: lid.loR ?? lid.lo, slantL: lid.slantL ?? lid.slant, slantR: lid.slantR ?? lid.slant },
    brow: { upL: brow.upL ?? brow.up, upR: brow.upR ?? brow.up, angL: brow.angL ?? brow.ang, angR: brow.angR ?? brow.ang },
    mouth: { ...F0.mouth, ...f.mouth },
    ears: { perkL: ears.perkL ?? ears.perk, perkR: ears.perkR ?? ears.perk, droopL: ears.droopL ?? ears.droop, droopR: ears.droopR ?? ears.droop },
  };
}
export function mixFace(a, b, u) {
  const o = {};
  for (const k of Object.keys(a)) {
    if (Array.isArray(a[k])) o[k] = a[k].map((v, i) => lerp(v, b[k][i], u));
    else { o[k] = {}; for (const kk of Object.keys(a[k])) o[k][kk] = lerp(a[k][kk], b[k][kk], u); }
  }
  return o;
}

// —— walk: root path keys [{ t, p: [x, z] }]; facing keys [{ t, ry, d }] (degrees) ——
export function pathAt(P, t) {
  if (t <= P[0].t) return { x: P[0].p[0], z: P[0].p[1], v: 0, dir: null, s: 0 };
  let s = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], L = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]);
    if (t < b.t) {
      const T = b.t - a.t, u = (t - a.t) / T, e = ease(u), de = (ease(u + .01) - ease(u - .01)) / .02;
      return { x: lerp(a.p[0], b.p[0], e), z: lerp(a.p[1], b.p[1], e), v: L * de / T, dir: Math.atan2(b.p[0] - a.p[0], b.p[1] - a.p[1]), s: s + L * e };
    }
    s += L;
  }
  const z = P.at(-1); return { x: z.p[0], z: z.p[1], v: 0, dir: null, s };
}
const add = (P, k, d) => { const a = P[k] ? [...P[k]] : [...(REST[k] || [0, 0, 0])]; d.forEach((v, i) => a[i] = (a[i] || 0) + v); P[k] = a; };

// two-bone arm IK by coordinate descent on the rig's own angles (shoulder XZY + elbow), starting from the keyed pose, so
// the solution stays close to the acting; deterministic (fixed iterations). w blends keyed -> solved.
const _gv = new THREE.Vector3();
export function solveArm(C, side, grip, target, w = 1) {
  const sh = C.J['sh' + side], el = C.J['el' + side];
  const p0 = [sh.rotation.x, sh.rotation.y, sh.rotation.z, el.rotation.x];
  const apply = p => { sh.rotation.set(p[0], p[1], p[2], 'XZY'); el.rotation.x = p[3]; sh.updateWorldMatrix(false, true); };
  const cost = p => { apply(p); const d = grip.getWorldPosition(_gv).distanceToSquared(target); return d + .0004 * ((p[0] - p0[0]) ** 2 + (p[1] - p0[1]) ** 2 + (p[2] - p0[2]) ** 2) + (p[3] > -.05 ? (p[3] + .05) ** 2 * 4 : 0) + (p[3] < -2.6 ? (p[3] + 2.6) ** 2 * 4 : 0); };
  const p = [...p0]; let best = cost(p);
  for (const st of [.4, .2, .1, .05, .025, .012, .006, .003]) {
    for (let it = 0; it < 6; it++) {
      let moved = false;
      for (let i = 0; i < 4; i++) for (const d of [st, -st]) { p[i] += d; const c = cost(p); if (c < best) { best = c; moved = true; } else p[i] -= d; }
      if (!moved) break;
    }
  }
  apply(p0.map((v, i) => v + (p[i] - v) * w));
  return Math.sqrt(best);
}

// —— FLUID LAYER (episode 4+, A.fluid = true) ————————————————————————————————————————————————————————————————
// Overlapping action: the keyed pose is read with a per-joint delay (hips lead, then chest, head, shoulders, elbows,
// wrists, fingers), so a change of pose rolls through the body instead of every joint moving at once.
// Anticipation + follow-through: arm transitions use a back-in-out curve (a small counter-move before, a small
// overshoot after, then settle). Wrist and finger drag from the forearm's speed. Idle life: weight shifts with planted
// feet, slow per-joint drift, breathing into the shoulders, coordinated pelvis/chest rotation, ear twitches, saccades.
const LAG = { pelvis: 0, spine: .02, chest: .04, neck: .07, head: .09, shL: .05, shR: .05, elL: .09, elR: .09, wrL: .14, wrR: .14, handL: .17, handR: .17 };
const ARMK = new Set(['shL', 'shR', 'elL', 'elR', 'wrL', 'wrR', 'handL', 'handR']);
const easeBack = u => { const c = .9 * 1.525; u = clamp(u); return u < .5 ? (Math.pow(2 * u, 2) * ((c + 1) * 2 * u - c)) / 2 : (Math.pow(2 * u - 2, 2) * ((c + 1) * (u * 2 - 2) + c) + 2) / 2; };
function trackAtE(keys, t, mix, ez) {
  let i = 0; while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  if (i === keys.length - 1) return keys[i].v;
  const n = keys[i + 1], d = n.d ?? .5, s = n.t - d;
  if (t <= s) return keys[i].v;
  return mix(keys[i].v, n.v, ez((t - s) / d));
}
const sn = (t, f, ph) => Math.sin(t * f + ph) * .6 + Math.sin(t * f * 2.17 + ph * 1.7) * .3 + Math.sin(t * f * 3.9 + ph * .3) * .1;   // smooth noise
function fluidPose(A, t) {
  const cache = new Map(), at = (lag, arm) => { const key = lag + (arm ? 'a' : 'b'); if (!cache.has(key)) cache.set(key, trackAtE(A.poses, t - lag, mixPose, arm ? easeBack : ease)); return cache.get(key); };
  const base = at(0, false), P = JSON.parse(JSON.stringify(base));
  for (const k of Object.keys(LAG)) { const v = at(LAG[k], ARMK.has(k))[k]; if (v !== undefined) P[k] = JSON.parse(JSON.stringify(v)); }
  // drag: the wrist trails the forearm, the fingers loosen with speed
  for (const S of ['L', 'R']) {
    // the forearm's speed ~0.1 s ago drives the wrist now: the hand trails the arm instead of moving with it
    const E = tt => (trackAtE(A.poses, tt, mixPose, easeBack)['el' + S] ?? REST['el' + S])[0], Sh = tt => (trackAtE(A.poses, tt, mixPose, easeBack)['sh' + S] ?? REST['sh' + S]);
    const e1 = E(t - .17), e0 = E(t - .24), s1 = Sh(t - .13), s0 = Sh(t - .2);
    const vEl = (e1 - e0) / .07, vSh = ((s1[0] || 0) - (s0[0] || 0)) / .07;
    const wk = 'wr' + S, w = P[wk] ? [...P[wk]] : [...(REST[wk] || [0, 0, 0])];
    w[0] = (w[0] || 0) + clamp(-.07 * vEl - .04 * vSh, -18, 18); w[2] = (w[2] || 0) + clamp(.03 * vSh, -8, 8); P[wk] = w;
    const hk = 'hand' + S, sp = Math.min(1, (Math.abs(vEl) + Math.abs(vSh)) / 260);
    if (sp > .02) P[hk] = { ...(P[hk] || {}), spread: ((P[hk] || {}).spread ?? .2) + .15 * sp };
  }
  return P;
}
function fluidLife(P, t, seed, idle, A) {
  const g = (k, d) => add(P, k, d);
  // weight shift: the load moves to one leg every few seconds (seeded schedule), the free knee softens; feet stay planted
  const per = 2.6 + h3(seed, 4, 1) * 1.6, n = Math.floor(t / per), u = (t - n * per) / per;
  const sideA = h3(seed, n, 2) > .5 ? 1 : -1, sideB = h3(seed, n + 1, 2) > .5 ? 1 : -1;
  const w = lerp(sideA, sideB, ease(clamp((u - .7) / .3))) * idle;
  g('pelvis', [0, 0, 3.2 * w]); g('chest', [0, 0, -2.2 * w]); g('neck', [0, 0, -.8 * w]); g('head', [0, 0, -1 * w]);
  g(w > 0 ? 'knR' : 'knL', [7 * Math.abs(w)]); g(w > 0 ? 'hipR' : 'hipL', [-2.5 * Math.abs(w), 0, 0]);
  // slow drift on every joint during holds (amplitudes in degrees), different phase per joint and axis
  const DR = { spine: 1, chest: 1.2, neck: 1.2, head: 1.8, shL: 2.2, shR: 2.2, elL: 3, elR: 3, wrL: 3.5, wrR: 3.5 };
  for (const [k, amp] of Object.entries(DR)) {
    const ph = h3(seed, k.length, k.charCodeAt(0)) * 6.28, f = .55 + h3(seed, k.charCodeAt(1), 3) * .35;
    if (k.startsWith('el')) g(k, [amp * sn(t, f, ph)]);
    else g(k, [amp * sn(t, f, ph), amp * .7 * sn(t, f * .8, ph + 1.3), amp * .5 * sn(t, f * 1.1, ph + 2.6)]);
  }
  // breathing reaches the shoulders; torso twist pulls the pelvis a little (coordinated rotation)
  const br = Math.sin(t * 1.75 + seed);
  g('shL', [0, 0, -.7 * br]); g('shR', [0, 0, -.7 * br]);
  const cy = (P.chest?.[1] || 0); g('pelvis', [0, .28 * cy, 0]); g('spine', [0, .15 * cy, 0]);
  // a raised arm lifts that side of the chest (shoulder mobility without a clavicle joint)
  const rl = clamp(-((P.shL?.[0] || 0) + 40) / 80, 0, 1), rr = clamp(-((P.shR?.[0] || 0) + 40) / 80, 0, 1);
  g('chest', [0, 0, 3 * (rr - rl)]); g('neck', [0, 0, -1.5 * (rr - rl)]);
}
function fluidFace(F, t, seed) {
  // saccades: the eyes hop to a new point every 0.7-2 s and hold (no constant swimming)
  const n = Math.floor(t / 1.1 + h3(seed, 9, 9)), u = t / 1.1 + h3(seed, 9, 9) - n, k = ease(clamp(u * 8));
  const sx = lerp(h3(seed, n, 5) - .5, h3(seed, n + 1, 5) - .5, k) * .16, sy = lerp(h3(seed, n, 6) - .5, h3(seed, n + 1, 6) - .5, k) * .1;
  F.look = [clamp(F.look[0] + sx, -1, 1), clamp(F.look[1] + sy, -1, 1)];
  // brows breathe independently; ears twitch now and then (one at a time)
  F.brow.upL += .05 * sn(t, .7, seed); F.brow.upR += .05 * sn(t, .63, seed + 2);
  const tw = Math.floor(t / 2.3 + seed), tu = t / 2.3 + seed - tw, twitch = h3(seed, tw, 11) > .55 ? Math.sin(Math.PI * clamp(tu * 6)) : 0;
  if (h3(seed, tw, 12) > .5) F.ears.perkL += .35 * twitch; else F.ears.perkR += .35 * twitch;
  return F;
}

// two-bone leg IK (hip XZY + knee), same method as the arm: brings the ankle to a target, close to the keyed pose
const _lv = new THREE.Vector3();
export function solveLeg(C, side, target) {
  const hp = C.J['hip' + side], kn = C.J['kn' + side], an = C.J['an' + side];
  const p0 = [hp.rotation.x, hp.rotation.y, hp.rotation.z, kn.rotation.x];
  const apply = p => { hp.rotation.set(p[0], p[1], p[2], 'XZY'); kn.rotation.x = p[3]; hp.updateWorldMatrix(false, true); };
  const cost = p => { apply(p); return an.getWorldPosition(_lv).distanceToSquared(target) + .0002 * ((p[0] - p0[0]) ** 2 + (p[1] - p0[1]) ** 2 + (p[2] - p0[2]) ** 2) + (p[3] < 0 ? p[3] ** 2 * 4 : 0) + (p[3] > 2.3 ? (p[3] - 2.3) ** 2 * 4 : 0); };
  const p = [...p0]; let best = cost(p);
  for (const st of [.08, .04, .02, .01, .005, .0025]) {
    for (let it = 0; it < 5; it++) {
      let moved = false;
      for (const i of [0, 2, 3, 1]) for (const d of [st, -st]) { p[i] += d; const c = cost(p); if (c < best) { best = c; moved = true; } else p[i] -= d; }
      if (!moved) break;
    }
  }
  apply(p);
  return Math.sqrt(best);
}

export function makeActor(C, A, ctx) {
  // A: { path, facing, poses, faces, gaze, fx, seed, stride, singer }
  const seed = A.seed ?? 1;
  const blinkTimes = []; { let t = .7 + h3(seed, 1, 2) * 2; while (t < 200) { blinkTimes.push(t); t += 2.2 + h3(seed, t, 3) * 3.6; } }
  return {
    C, A,
    update(t) {
      // 1. keyed pose
      const P = A.fluid ? fluidPose(A, t) : JSON.parse(JSON.stringify(trackAt(A.poses, t, mixPose)));
      // 2. walk
      const w = pathAt(A.path, t), stride = A.stride ?? .9, speed = clamp(w.v / 1.0);
      const fac = trackAt(A.facing, t, (a, b, u) => ({ ry: lerp(a.ry, b.ry, u) })).ry;
      let ry = fac;
      if (speed > .02 && w.dir !== null) ry = A.wrapFacing ? fac + ((((w.dir / DEG - fac) % 360) + 540) % 360 - 180) * clamp(speed * 3) : lerp(fac, w.dir / DEG, clamp(speed * 3));
      if (speed > .01) {
        // beatWalk: one step per measured beat (walks land on the music); otherwise phase follows distance
        const ph = A.beatWalk && ctx.btAt ? ctx.btAt(t) * Math.PI + (A.beatWalkPhase ?? 0) : w.s / stride * Math.PI * 2, k = clamp(speed * 1.6);
        for (const [S, o] of [['L', 0], ['R', Math.PI]]) {
          const s = Math.sin(ph + o), c = Math.cos(ph + o);
          add(P, 'hip' + S, [-24 * s * k, 0, 0]); add(P, 'kn' + S, [(8 + 38 * Math.max(0, c) ** 1.4) * k]);
          add(P, 'an' + S, [(-8 * s - 6 * Math.max(0, c)) * k, 0, 0]);
          add(P, 'sh' + S, [18 * s * k, 0, 0]); add(P, 'el' + S, [-14 * k]);
        }
        add(P, 'pelvis', [0, 6 * Math.sin(ph) * k, 0]); add(P, 'chest', [0, -8 * Math.sin(ph) * k, 0]); add(P, 'spine', [4 * k, 0, 0]);
        P.rootY = (P.rootY || 0) - .018 * Math.abs(Math.cos(ph)) * k;
        P.tail = { ...(P.tail || REST.tail), wave: 10 * k, phase: ph };
      }
      const Pbase = A.fluid && speed < .05 ? JSON.parse(JSON.stringify(P)) : null;   // the planted stance (keyed pose only), for foot locking
      // 2b. fluid: turning in place is done with small steps (feet lift and replant) instead of sliding round the root
      if (A.fluid && speed < .05) {
        const fy = tt => trackAt(A.facing, tt, (a, b, u) => ({ ry: lerp(a.ry, b.ry, u) })).ry;
        const rate = Math.abs(fy(t + .04) - fy(t - .04)) / .08, k = clamp((rate - 25) / 120);
        if (k > 0) {
          const ph = t * Math.PI * 2 * 3.2;
          for (const [S, o] of [['L', 0], ['R', Math.PI]]) { const up = Math.max(0, Math.sin(ph + o)); add(P, 'hip' + S, [-10 * up * k, 0, 0]); add(P, 'kn' + S, [22 * up * k]); add(P, 'an' + S, [8 * up * k, 0, 0]); }
          add(P, 'pelvis', [0, 0, 2.5 * Math.sin(ph) * k]);
        }
      }
      // 3. groove on the beat grid (only inside music sections with groove > 0)
      let g = ctx.groove(t, A.who) * (A.style?.amp ?? 1), stepX = 0;
      if (g > 0) {
        const bt = ctx.btAt ? ctx.btAt(t) : (t - ctx.beat0) / ctx.beat, bar = Math.floor((bt - ctx.phase) / 4);
        // A.style (episode 3+): per-character pattern pool and amplitude; without it the original four patterns, unchanged
        const pool = A.style?.patterns, pat = pool ? pool[Math.floor(h3(bar, seed, 7) * pool.length)] : Math.floor(h3(bar, seed, 7) * 4);
        const sw = Math.sin(Math.PI * bt), hb = Math.sin(Math.PI * 2 * bt);
        if (pat === 0) { add(P, 'pelvis', [0, 0, 4 * sw * g]); add(P, 'chest', [0, 0, -3 * sw * g]); add(P, 'head', [0, 0, 3 * sw * g]); }
        if (pat === 1) { add(P, 'chest', [0, 7 * sw * g, 0]); add(P, 'shL', [5 * sw * g, 0, 0]); add(P, 'shR', [-5 * sw * g, 0, 0]); add(P, 'head', [-3 * Math.max(0, hb) * g, 0, 0]); }
        if (pat === 2) { add(P, 'knL', [7 * Math.max(0, sw) * g]); add(P, 'knR', [7 * Math.max(0, -sw) * g]); add(P, 'pelvis', [0, 0, 3 * sw * g]); add(P, 'head', [0, 4 * sw * g, 0]); }
        if (pat === 3) { add(P, 'spine', [-3 * Math.max(0, hb) * g, 0, 0]); add(P, 'chest', [0, 0, 4 * sw * g]); add(P, 'neck', [0, 0, -3 * sw * g]); }
        if (pat === 4 && speed < .05) {   // step-touch: the weight moves onto one foot each beat, the free foot taps beside it
          const b = Math.floor(bt), side = b % 2 ? 1 : -1, u = bt - b, lift = Math.sin(Math.PI * clamp(u * 1.8)), shift = sstep(0, .35, u);
          const fr = side > 0 ? 'L' : 'R', st = A.style?.step ?? .05;
          stepX = A.fluid ? 0 : side * st * g * (2 * shift - 1) * .5 + side * st * .5 * g;   // fluid: weight transfer only, feet stay locked
          add(P, 'hip' + fr, [-9 * lift * g, 0, 0]); add(P, 'kn' + fr, [16 * lift * g]); add(P, 'an' + fr, [6 * lift * g, 0, 0]);
          add(P, 'pelvis', [0, 0, -side * 4 * g]); add(P, 'chest', [0, 0, side * 3 * g]); add(P, 'head', [5 * Math.max(0, Math.cos(Math.PI * 2 * u)) * g, 0, -side * 2 * g]);
          add(P, 'sh' + fr, [6 * lift * g, 0, 0]);
        }
        if (pat === 5) {   // shoulder bounce + head bob on the beat, a small torso twist every two beats
          const u = bt - Math.floor(bt), pop = Math.exp(-6 * u) * Math.cos(Math.PI * u * .5);
          add(P, 'shL', [0, 0, -5 * pop * g]); add(P, 'shR', [0, 0, -5 * pop * g]); add(P, 'chest', [-2 * pop * g, 6 * Math.sin(Math.PI * bt / 2) * g, 0]);
          add(P, 'head', [6 * pop * g, -3 * Math.sin(Math.PI * bt / 2) * g, 0]); add(P, 'knL', [6 * pop * g]); add(P, 'knR', [6 * pop * g]);
        }
        P.tail = { ...(P.tail || REST.tail), wave: (P.tail?.wave || 0) + 9 * g, phase: (P.tail?.phase || 0) + Math.PI * bt };
      }
      // 4. breath and idle life
      if (A.fluid && speed < .05) fluidLife(P, t, seed, 1 - .6 * clamp(g), A);
      add(P, 'chest', [1.3 * Math.sin(t * 1.75 + seed), 0, 0]);
      add(P, 'head', [.8 * Math.sin(t * .9 + seed * 2), 1.2 * Math.sin(t * .53 + seed), 0]);
      if (!(g > 0) && speed < .01) P.tail = { ...(P.tail || REST.tail), wave: (P.tail?.wave || 0) + 4, phase: (P.tail?.phase || 0) + t * 1.3 };
      // 5. gesture fx
      (A.fx || []).forEach(f => {
        if (t < f.t0 || t > f.t1) return;
        const e = sstep(f.t0, f.t0 + .25, t) * (1 - sstep(f.t1 - .25, f.t1, t));
        if (f.type === 'wave') { add(P, 'wr' + f.side, [0, 0, 28 * Math.sin(t * 11) * e]); add(P, 'el' + f.side, [8 * Math.sin(t * 11 + 1) * e]); }
        if (f.type === 'nod') add(P, 'head', [7 * Math.max(0, Math.sin(t * 6)) * e, 0, 0]);
        if (f.type === 'laugh') { add(P, 'chest', [-3 * Math.abs(Math.sin(t * 13)) * e, 0, 0]); add(P, 'shL', [0, 0, 3 * Math.abs(Math.sin(t * 13)) * e]); add(P, 'shR', [0, 0, 3 * Math.abs(Math.sin(t * 13)) * e]); }
        if (f.type === 'beckon') { const hk = 'hand' + f.side; P[hk] = { ...(P[hk] || {}), curl: .2 + .55 * Math.max(0, Math.sin(t * 7)) * e }; }
      });
      // holder transform
      ctx.holders[A.who].position.set(w.x + Math.cos(ry * DEG) * stepX, 0, w.z - Math.sin(ry * DEG) * stepX); ctx.holders[A.who].rotation.y = ry * DEG;
      // 6. gaze: head turns part of the way, eyes do the rest
      const tg = ctx.gazeTarget(A.gaze, t, A.who);
      let look = [0, 0];
      if (tg) {
        const hp = ctx.headPos(A.who, t);
        const dx = tg.x - hp.x, dy = tg.y - hp.y, dz = tg.z - hp.z;
        let yaw = Math.atan2(dx, dz) / DEG - ry; yaw = ((yaw + 540) % 360) - 180;
        const pitch = Math.atan2(dy, Math.hypot(dx, dz)) / DEG;
        const hy = clamp(yaw * .55, -40, 40), hpch = clamp(-pitch * .45, -18, 22);
        add(P, 'head', [hpch, hy, 0]); add(P, 'neck', [hpch * .3, hy * .25, 0]);
        look = [clamp((yaw - hy * 1.25) / 28, -1, 1), clamp((pitch + hpch) / 24, -1, 1)];
      }
      let refs = null;
      if (Pbase) {   // where the feet are planted in the keyed stance (before groove, weight shifts, drift)
        C.pose(Pbase); groundFeet(C);
        refs = ['L', 'R'].map(S => C.J['an' + S].getWorldPosition(new THREE.Vector3()));
      }
      C.pose(P); groundFeet(C);
      if (refs) {   // foot locking: a foot on the ground goes back to its planted point; the leg bends to absorb the body's sway
        const an = ['L', 'R'].map(S => C.J['an' + S].getWorldPosition(new THREE.Vector3())), low = Math.min(an[0].y, an[1].y);
        ['L', 'R'].forEach((S, i) => { if (an[i].y < low + .012) solveLeg(C, S, new THREE.Vector3(refs[i].x, an[i].y, refs[i].z)); });
        groundFeet(C);
      }
      // 7. arm IK (episode 3+): the hand's grip point lands exactly on a target (a hanger on the rack, shoes on a table,
      //    a hat on its stand, a lapel); blended in and out so the arm moves there through the keyed pose
      for (const k of A.ik || []) {
        const wgt = sstep(k.t0, k.t0 + (k.in ?? .3), t) * (1 - sstep(k.t1 - (k.out ?? .3), k.t1, t));
        if (wgt <= 0) continue;
        const tg = ctx.ikTarget(k.target, t, A.who); if (tg) solveArm(C, k.side, ctx.grip(A.who, k.side, k.tip), tg, wgt);   // k.tip: aim the fingertip (keys, pads) instead of the grip
      }
      // face
      let F = trackAt(A.faces.map(k => ({ ...k, v: normFace(k.v) })), t, mixFace);
      F = JSON.parse(JSON.stringify(F));
      F.look = [clamp(F.look[0] + look[0], -1, 1), clamp(F.look[1] + look[1], -1, 1)];
      const bl = blinkTimes.find(b => t >= b && t < b + .16);
      const blink = bl === undefined ? 0 : Math.sin(((t - bl) / .16) * Math.PI);
      const M = ctx.mouth(A.who, t);
      if (M) Object.assign(F.mouth, M);
      if (A.fluid) fluidFace(F, t, seed);
      C.setFace({ ...F, blink });
    },
  };
}

// —— lip-sync: words → visemes spread over the word (vowels held longer), shaped by the vocal envelope ——
export function makeLipsync(lyrics, env) {
  const fps = env.fps, E = env.env;
  const envAt = t => { const f = t * fps, i = Math.floor(f), u = f - i; return lerp(E[i] ?? 0, E[i + 1] ?? 0, u); };
  const segs = lyrics.sing.map(s => {
    let vis;
    if (s.kind === 'vocalise') vis = null;
    else vis = visemesOf(s.text.replace(/[¿?¡!,.]/g, ''), s.kind === 'tag' ? 'es' : s.lang);
    let units = [];
    if (vis) { const w = vis.map(v => (['A', 'E', 'I', 'O', 'U'].includes(v) ? 2.4 : 1)); const W = w.reduce((a, b) => a + b, 0); let acc = 0; units = vis.map((v, i) => { const u0 = acc / W; acc += w[i]; return { v, u0, u1: acc / W }; }); }
    return { ...s, units };
  });
  // attack/release margins, clipped at the midpoint of the gap to the nearest segment of ANOTHER singer: the
  // switch of voices lands exactly between the two words, never on top of the other's (episode-2 brief §6).
  // Genuine duet overlaps (two singers on the same word, as in ep01's refrains) keep the full margins.
  segs.sort((a, b) => a.t0 - b.t0);
  for (const s of segs) { s.att = s.t0 - .07; s.rel = s.t1 + .08; }
  for (let i = 0; i < segs.length - 1; i++) {
    const a = segs[i], b = segs[i + 1];
    if (a.who !== b.who && b.t0 >= a.t1 && a.rel > b.att) { const mid = (a.t1 + b.t0) / 2; a.rel = Math.max(a.t1, mid); b.att = Math.min(b.t0, mid); }
  }
  const VOW = ['A', 'O', 'E', 'A', 'O', 'U', 'A', 'E'];
  return (who, t) => {
    const S = segs.filter(s => s.who === who && t >= s.att && t <= s.rel);
    if (!S.length) return null;
    const s = S[S.length - 1], u = clamp((t - s.t0) / Math.max(.05, s.t1 - s.t0));
    let tgt;
    if (!s.units.length) {   // vocalise: vowel changes with the syllable rhythm, opening follows the voice
      const dt = Math.max(0, t - s.t0), n = VOW.length, k = Math.floor(dt / .42 + h3(Math.floor(s.t0), 1, 1) * 3), v1 = VISEME[VOW[k % n]], v2 = VISEME[VOW[(k + 1) % n]], f = sstep(.7, 1, (dt / .42) % 1);
      tgt = { open: lerp(v1.open, v2.open, f), wide: lerp(v1.wide, v2.wide, f), round: lerp(v1.round, v2.round, f), teeth: .3 };
    } else {
      let i = s.units.findIndex(x => u >= x.u0 && u < x.u1); if (i < 0) i = s.units.length - 1;
      const a = VISEME[s.units[i].v], b = VISEME[s.units[Math.min(i + 1, s.units.length - 1)].v];
      const span = s.units[i].u1 - s.units[i].u0, f = sstep(.65, 1, (u - s.units[i].u0) / Math.max(1e-3, span));   // coarticulation into the next shape
      tgt = {}; for (const k of ['open', 'wide', 'round', 'teeth']) tgt[k] = lerp(a[k] ?? 0, b[k] ?? 0, f);
      tgt.tongue = lerp(a.tongue ?? 0, b.tongue ?? 0, f);
    }
    const e = envAt(t), on = sstep(s.att, Math.min(s.att + .09, s.t0 + .02), t) * (1 - sstep(Math.max(s.t1, s.rel - .08), s.rel, t));
    const amp = (.35 + .75 * Math.pow(e, .8)) * on;
    return { open: clamp(tgt.open * amp * 1.15, 0, 1), wide: tgt.wide * on, round: tgt.round * on, teeth: (tgt.teeth ?? 0) * on, tongue: (tgt.tongue ?? 0) * on };
  };
}
