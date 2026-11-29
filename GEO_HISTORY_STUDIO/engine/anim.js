// anim.js — timing helpers: eases, key tracks (Hermite through keys, log space for distances), holds with drift,
// lip sync from a loudness envelope, blink schedules, simple spring overshoot.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const inOut = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const outCubic = t => 1 - Math.pow(1 - clamp(t), 3);
export const inCubic = t => Math.pow(clamp(t), 3);
export const outBack = (t, c = 1.7) => { t = clamp(t); return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const spring = (t, f = 3, d = 5) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * Math.PI * 2 * t);
// keys: [{t, ...numbers}] → value object at time t. Hermite with Catmull-Rom tangents scaled by key spacing;
// fields listed in `log` are interpolated in log space (camera distance). A key may carry `ease:'hold'`.
export function track(keys, t, log = ['d']) {
  if (t <= keys[0].t) return { ...keys[0] };
  const n = keys.length; if (t >= keys[n - 1].t) return { ...keys[n - 1] };
  let i = 0; while (i < n - 2 && keys[i + 1].t <= t) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const h = k2.t - k1.t, u = (t - k1.t) / h;
  const out = {};
  for (const f in k1) {
    if (f === 't' || typeof k1[f] !== 'number') { out[f] = k1[f]; continue; }
    const tr = v => (log.includes(f) ? Math.log(v) : v), un = v => (log.includes(f) ? Math.exp(v) : v);
    const p1 = tr(k1[f]), p2 = tr(k2[f] ?? k1[f]);
    if (k1.ease === 'lin') { out[f] = un(lerp(p1, p2, u)); continue; }
    if (k1.ease === 'hold') { out[f] = un(p1); continue; }
    const p0 = tr(k0[f] ?? k1[f]), p3 = tr(k3[f] ?? k2[f] ?? k1[f]);
    // tangents (per unit u) — zero at the first/last key and at keys flagged stop:true (the camera eases in/out there)
    let m1 = (k1 === k0 || k1.stop) ? 0 : (p2 - p0) / (k2.t - k0.t) * h;
    let m2 = (k2 === k3 || k2.stop) ? 0 : (p3 - p1) / (k3.t - k1.t) * h;
    // monotone guard: no overshoot when a segment is flat or reverses
    const dlt = p2 - p1; if (Math.abs(dlt) < 1e-9) { m1 = m2 = 0; } else { if (m1 / dlt < 0) m1 = 0; if (m2 / dlt < 0) m2 = 0; const a = m1 / dlt, b = m2 / dlt; if (a * a + b * b > 9) { const s3 = 3 / Math.hypot(a, b); m1 *= s3; m2 *= s3; } }
    const u2 = u * u, u3 = u2 * u;
    out[f] = un((2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * m2);
  }
  return out;
}
// pose keys for characters: same as track but on nested objects with eased segments (+ optional overshoot)
export function poseAt(keys, t) {
  if (t <= keys[0].t) return keys[0].p;
  let i = 0; while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  if (i >= keys.length - 1) return keys[keys.length - 1].p;
  const a = keys[i], b = keys[i + 1]; let u = (t - a.t) / (b.t - a.t);
  u = b.ease === 'back' ? outBack(u, 1.4) : b.ease === 'lin' ? u : b.ease === 'snap' ? outCubic(u) : inOut(u);
  return mixPose(a.p, b.p, u);
}
export function mixPose(a, b, u) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * u;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mixPose(v, b[i], u));
  if (a && b && typeof a === 'object' && typeof b === 'object') { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = k in a && k in b ? mixPose(a[k], b[k], u) : (u < .5 ? (a[k] ?? b[k]) : (b[k] ?? a[k])); return o; }
  return u < .5 ? (a ?? b) : (b ?? a);
}
// lip sync: envelope (values per second = rate) of a take starting at t0 → mouth opening 0…1 (on twos: 15 fps)
export function lip(env, t0, t, rate = 15) {
  if (!env) return 0; const f = Math.floor((t - t0) * rate); if (f < 0 || f >= env.length) return 0;
  const v = env[f]; return clamp((v - .08) / .7);
}
// blinks: deterministic schedule, ~every 3–5 s, 4 frames long
export function blink(t, seed = 1) { let s = seed * 9301; let tb = .8 + (s % 7) * .3; while (tb < t + 1) { if (t >= tb && t < tb + .14) return Math.sin((t - tb) / .14 * Math.PI); s = (s * 9301 + 49297) % 233280; tb += 2.8 + (s / 233280) * 2.4; } return 0; }
export const onTwos = (t, fps = 30) => Math.floor(t * fps / 2) * 2 / fps;
