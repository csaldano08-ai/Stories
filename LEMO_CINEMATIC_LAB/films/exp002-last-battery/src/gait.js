// gait.js — path-driven, foot-locked gaits for the robot (biped) and the dog (quadruped).
// A path is a list of segments, each consuming "travel" s: straight moves (s = distance) and turns in place
// (s = |Δyaw| × turnRadius). Because turning also advances s, the legs keep stepping while the body turns, so a
// planted foot never slides. A foot in stance sits at the plant computed for the middle of its stance: constant.
import * as THREE from 'three';
const lerp = (a, b, u) => a + (b - a) * u, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const eio = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
// segs: [{ to:[x,z], yaw? } | { turn: yaw }] starting from { p:[x,z], yaw }
export function makePath(start, segs, turnR = 1.2) {
  const pts = [{ s: 0, p: start.p.slice(), yaw: start.yaw }]; let p = start.p.slice(), yaw = start.yaw, s = 0;
  for (const g of segs) {
    if (g.turn !== undefined) { s += Math.abs(g.turn - yaw) * turnR + 1e-6; yaw = g.turn; }
    else { s += Math.hypot(g.to[0] - p[0], g.to[1] - p[1]) + 1e-6; p = g.to.slice(); if (g.yaw !== undefined) yaw = g.yaw; }
    pts.push({ s, p: p.slice(), yaw });
  }
  const L = s;
  const at = q => { q = clamp(q, 0, L); let i = 1; while (i < pts.length - 1 && pts[i].s < q) i++; const a = pts[i - 1], b = pts[i], u = (q - a.s) / Math.max(1e-6, b.s - a.s); return { p: [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u)], yaw: lerp(a.yaw, b.yaw, u) }; };
  return { L, at, ss: pts.map(p => p.s) };
}
// time → travel: piecewise [[t, s], …] with eased moves between keys
export function travel(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [t0, s0] = keys[i - 1], [t1, s1, e] = keys[i]; const u = (t - t0) / (t1 - t0); return lerp(s0, s1, e === 'lin' ? u : e === 'in' ? u * u : e === 'out' ? 1 - (1 - u) * (1 - u) : eio(u)); }
  return keys[keys.length - 1][1];
}
// a foot for a leg with hip offset (lx, lz) in body space, phase ph (0..1), stride Ls, swing fraction sw, lift h
export function footAt(path, s, { lx, lz, ph, Ls, sw = .3, h = .5, y = 0 }) {
  const c = s / Ls - ph, n = Math.floor(c), f = c - n;
  const plant = k => { const q = path.at((k + ph + sw + (1 - sw) / 2) * Ls); const cy = Math.cos(q.yaw), sy = Math.sin(q.yaw); return [q.p[0] + lx * cy + lz * sy, y, q.p[1] - lx * sy + lz * cy, q.yaw]; };
  if (c < 0) { const q = path.at(0), cy = Math.cos(q.yaw), sy = Math.sin(q.yaw); return { p: [q.p[0] + lx * cy + lz * sy, y, q.p[1] - lx * sy + lz * cy], yaw: q.yaw, planted: true }; }
  const end = plant(n);
  if (f < sw) { const a = n === 0 ? (() => { const q = path.at(0), cy = Math.cos(q.yaw), sy = Math.sin(q.yaw); return [q.p[0] + lx * cy + lz * sy, y, q.p[1] - lx * sy + lz * cy, q.yaw]; })() : plant(n - 1), u = eio(f / sw);
    return { p: [lerp(a[0], end[0], u), y + h * Math.sin(Math.PI * f / sw), lerp(a[2], end[2], u)], yaw: lerp(a[3], end[3], u), planted: false, u: f / sw }; }
  return { p: [end[0], y, end[2]], yaw: end[3], planted: true };
}
