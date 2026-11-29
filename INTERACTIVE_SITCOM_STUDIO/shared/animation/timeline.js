// timeline.js — key-framed channels for whole scenes (episodes). Channel = [[t, value], …] eased between keys
// (holds where values repeat). Values: numbers, arrays, or strings (snap). Plus helpers for walking with locked feet.
import { restPose, BODY } from './rig.js';
import { face as exprFace } from './face.js';

export const ez = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
const lerp = (a, b, u) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : (typeof a === 'number' ? a + (b - a) * u : (u < .5 ? a : b));
export function trk(keys, t) {
  if (!keys || !keys.length) return undefined;
  if (t <= keys[0][0]) return keys[0][1]; const n = keys.length; if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (keys[i + 1][0] < t) i++; const [t0, a] = keys[i], [t1, b] = keys[i + 1];
  if (typeof a === 'string') return a;   // string channels hold until the next key
  return lerp(a, b, ez((t - t0) / (t1 - t0)));
}
export const rotY = (p, r) => [p[0] * Math.cos(r) + p[2] * Math.sin(r), p[1], -p[0] * Math.sin(r) + p[2] * Math.cos(r)];
export function mixFace(a, b, u) { const o = JSON.parse(JSON.stringify(a)); (function m(x, y, z) { for (const k in y) { if (typeof y[k] === 'number') z[k] = x[k] + (y[k] - x[k]) * u; else if (Array.isArray(y[k])) z[k] = y[k].map((v, j) => x[k][j] + (v - x[k][j]) * u); else if (y[k] && typeof y[k] === 'object') m(x[k], y[k], z[k]); } })(a, b, o); return o; }
export function exprAt(FK, t, blend = .3) {   // FK = [[t, name, weight], …]: changes take ≤ blend s, then hold
  let i = 0; while (i < FK.length - 1 && FK[i + 1][0] <= t) i++;
  const cur = FK[i], prev = FK[Math.max(0, i - 1)];
  const f = ([, e, w]) => mixFace(exprFace('neutro'), exprFace(e), w ?? 1);
  const u = i === 0 ? 1 : ez((t - cur[0]) / blend);
  return mixFace(f(prev), f(cur), u);
}

// walking: a list of foot plants (world space) from a straight path; returns world-space foot key channels and a hips
// channel. Each step lifts the moving foot on an arc; planted feet never move. stride ≈ 2.2 units (≈ 0.55 s per step).
export function walk({ from, to, t0, stepT = .55, stride = 2.1, width = 1.4, hipY = BODY.hipY - .1, startFoot = 'L', yaw }) {
  const dx = to[0] - from[0], dz = to[2] - from[2], L = Math.hypot(dx, dz), n = Math.max(2, Math.ceil(L / stride));
  const dir = [dx / L, 0, dz / L], side = [dir[2], 0, -dir[0]];   // side = character's left when walking along dir
  const ya = yaw ?? Math.atan2(dir[0], dir[2]);
  const plant = (u, s) => [from[0] + dx * u + side[0] * width * s, BODY.ankleY, from[2] + dz * u + side[2] * width * s];
  const F = { L: [[t0, plant(0, 1)]], R: [[t0, plant(0, -1)]] }, H = [[t0, [0, hipY, 0]]];
  let foot = startFoot;
  for (let i = 1; i <= n; i++) { const u = Math.min(1, i / n), t = t0 + i * stepT;
    F[foot].push([t - stepT, F[foot][F[foot].length - 1][1]]); F[foot].push([t, plant(u, foot === 'L' ? 1 : -1)]); foot = foot === 'L' ? 'R' : 'L'; }
  // the last foot catches up
  F[foot].push([t0 + n * stepT, F[foot][F[foot].length - 1][1]]); F[foot].push([t0 + (n + 1) * stepT * .8, plant(1, foot === 'L' ? 1 : -1)]);
  const tEnd = t0 + (n + 1) * stepT * .8;
  const root = [[t0, [from[0], 0, from[2]]], [tEnd, [to[0], 0, to[2]]]];
  const bob = []; for (let t = t0; t <= tEnd + 1e-6; t += stepT / 2) bob.push([t, Math.round((t - t0) / (stepT / 2)) % 2 ? -.18 : 0]);
  return { feet: F, root, yaw: ya, bob, tEnd };
}

// build the rig pose for time t from a scene's channels. Feet are given in world space and converted to root space.
export function poseAt(C, t, extra = {}) {
  const P = restPose(); const v = k => trk(C[k], t);
  const rp = v('rootPos') || [0, 0, 0], yaw = v('rootYaw') || 0; P.root = { p: rp, yaw };
  const br = Math.sin(t * 1.9);
  const h = v('hips'); const bob = v('bob') || 0; P.hips = { p: [h[0], h[1] + br * .025 + bob, h[2]], pitch: v('hipsP') || 0, roll: v('hipsR') || 0, yaw: 0 };
  P.spine = { pitch: (v('spineP') || 0) + br * .02, yaw: v('spineY') || 0, roll: v('spineR') || 0 };
  P.head = { pitch: v('headP') || 0, yaw: v('headY') || 0, roll: v('headR') || 0 };
  for (const s of ['L', 'R']) { const A = { hand: v('hand' + s), pole: v('pole' + s) || [s === 'L' ? 5 : -5, 8, -1.5], grip: v('grip' + s) ?? .3, palm: v('palm' + s) || 'in' }; const d = v('dir' + s); if (d && d.some(x => x !== 0)) A.dir = d; P.arms[s] = A; }
  const toLocal = p => { const q = [p[0] - rp[0], p[1], p[2] - rp[2]]; return rotY(q, -yaw); };
  for (const s of ['L', 'R']) { const keys = C['foot' + s]; const p = trk(keys, t); let lift = 0;
    for (let i = 0; i < keys.length - 1; i++) { const [a, pa] = keys[i], [b, pb] = keys[i + 1]; if (t > a && t < b && Math.hypot(pa[0] - pb[0], pa[2] - pb[2]) > .1) lift = Math.sin(Math.PI * (t - a) / (b - a)) * Math.min(.9, .35 + Math.hypot(pa[0] - pb[0], pa[2] - pb[2]) * .2); }
    const l = toLocal(p); l[1] += lift; P.legs[s] = { ankle: l, pole: [l[0] * 1.1 + Math.sin(0) , 6, l[2] + 6], toe: lift > .05 ? -.25 : 0 }; }
  return P;
}
