// anim.js — timing tools for the rubber-hose acting: keyframe tracks, pose blending, on-twos sampling, a foot-locked strut
import { clamp, lerp } from '/core/lib.js';
export const BPM = 150, BEAT = 60 / BPM, BAR = BEAT * 4;   // beat = 0.4 s = 12 frames at 30 fps
export const twos = t => Math.floor(t * 15 + 1e-6) / 15;  // characters on twos at 30 fps (15 drawings/s)
export const E = {
  lin: u => u,
  io: u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2,
  o: u => 1 - Math.pow(1 - u, 3), i: u => u * u * u,
  snap: u => 1 - Math.pow(1 - u, 5),                                   // fast out of a hold
  back: u => { const s = 2.2, v = u - 1; return 1 + v * v * ((s + 1) * v + s); },   // overshoot
  hold: u => u < 1 ? 0 : 1,
};
export const springOut = (t, k = 22, z = .22) => t <= 0 ? 0 : 1 - Math.exp(-z * k * t) * Math.cos(k * t);   // impact settle
// key track: [[t, value, ease_into_this_key], …]; values can be numbers or flat/nested objects of numbers
export function key(t, K) {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t < K[i][0]) {
    const [t0, v0] = K[i - 1], [t1, v1, e] = K[i], u = (E[e || 'io'])((t - t0) / (t1 - t0));
    return mix(v0, v1, u);
  }
  return K[K.length - 1][1];
}
export function mix(a, b, u) {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, u);
  if (a && b && typeof a === 'object' && typeof b === 'object') { const o = Array.isArray(a) ? [] : {}; const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) o[k] = k in a && k in b ? mix(a[k], b[k], u) : (u < .5 ? (a[k] ?? b[k]) : (b[k] ?? a[k])); return o; }
  return u < .5 ? a : b;
}
// foot-locked strut: one step per beat. Foot A is planted on even beats, foot B on odd beats; a planted foot never moves.
// returns body x, bob, feet {x, y, ang}, the swing phase (for arms) and a contact pulse (for squash)
export function strut(t, { x0 = 0, v = 150, beat = BEAT, lift = 56, bob = 12, t0 = 0, dir = 1 } = {}) {
  const tt = Math.max(0, t - t0), n = Math.floor(tt / beat), u = tt / beat - n;
  const plant = k => x0 + dir * v * (k + .5) * beat;            // where a foot lands on beat k
  const foot = (parity) => {
    if (n % 2 === parity) return { x: plant(n), y: 0, ang: 0, planted: true };
    // swinging from plant(n-1) to plant(n+1), knee high in the middle
    const a = plant(n - 1), b = plant(n + 1), e = E.io(u);
    return { x: lerp(a, b, e), y: -lift * Math.sin(Math.PI * u), ang: -dir * .35 * Math.sin(Math.PI * u), planted: false };
  };
  const contact = Math.exp(-u * 9);
  return { x: x0 + dir * v * tt, bob: -bob * Math.sin(Math.PI * u), A: foot(0), B: foot(1), swing: (n % 2 ? -1 : 1) * Math.cos(Math.PI * u), contact };
}
