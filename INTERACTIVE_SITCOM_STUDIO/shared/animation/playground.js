// playground.js — the ANIMATION PLAYGROUND scene (15 s), identical for every concept so they can be compared.
//  0–3   seated at the desk, both hands on the phone, smiling while he reads
//  3–6   a notification (ding + buzz): happy → surprised, he pulls the phone to his face
//  6–9   anticipation (feet back, lean, hand pushes on the desk), he stands up (chair rolls back), hand through the hair, worried
//  9–12  turns to camera with two real steps (planted foot locked in world space): «Aspetta... tra quindici giorni?!»
//  12–15 despair (hands to head): «No, no, no... sono fregato.» — knees buckle, comic pose; title card.
// Everything is key-framed channel by channel (eased, holds where keys repeat); poses go through the shared rig.
import { restPose, BODY } from './rig.js';
import { face, neutralFace, EXPRESSIONS, withViseme } from './face.js';

export const DUR = 15;
export const LINES = [{ id: 'M01', t: 9.75, text: 'Aspetta... tra quindici giorni?!' }, { id: 'M02', t: 12.5, text: 'No, no, no... sono fregato.' }];
export const EV = [
  { t: 3.05, s: 'notify' }, { t: 3.05, s: 'buzz' }, { t: 6.25, s: 'shuffle' }, { t: 6.55, s: 'hand_desk' }, { t: 7.05, s: 'chair_roll' }, { t: 7.7, s: 'stand_settle' },
  { t: 8.15, s: 'hair_rub' }, { t: 9.05, s: 'step' }, { t: 9.55, s: 'step' }, { t: 9.1, s: 'turn_whoosh' }, { t: 10.9, s: 'sting' }, { t: 12.35, s: 'despair_hit' },
  { t: 13.55, s: 'buckle_thud' }, { t: 14.3, s: 'title' },
  ...LINES.map(l => ({ t: l.t, s: 'voice', id: l.id })),
];
export const TEXTS = t => { const L = LINES.find(l => t >= l.t - .05 && t < l.t + 2.6); return L ? [L.text] : []; };

const ez = u => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
const lerp = (a, b, u) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : a + (b - a) * u;
function trk(keys, t) {   // keys: [[t, value], ...] sorted; eased between neighbours, clamped outside
  if (t <= keys[0][0]) return keys[0][1]; const n = keys.length; if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (keys[i + 1][0] < t) i++; const [t0, a] = keys[i], [t1, b] = keys[i + 1]; return lerp(a, b, ez((t - t0) / (t1 - t0)));
}
const rotY = (p, r) => [p[0] * Math.cos(r) + p[2] * Math.sin(r), p[1], -p[0] * Math.sin(r) + p[2] * Math.cos(r)];

// ——— channels ———
const SEAT = [0, 5.15, -.5], UP = [0, 8.45, 1.3];
const K = {
  hips: [[0, SEAT], [3.0, SEAT], [3.35, [0, 5.15, -.75]], [4.4, [0, 5.15, -.6]], [6.1, [0, 5.15, -.6]], [6.6, [0, 5.25, -.15]], [7.05, [0, 5.75, .35]], [7.65, [0, 8.5, 1.25]], [7.95, [0, 8.32, 1.3]], [8.3, UP],
    [12.0, UP], [12.35, [0, 8.2, 1.35]], [13.15, [0, 8.4, 1.25]], [13.6, [0, 6.75, 1.6]], [13.8, [0, 6.95, 1.55]], [15, [0, 6.95, 1.55]]],
  spineP: [[0, .14], [3.0, .14], [3.3, .0], [4.4, .1], [6.1, .14], [6.75, .7], [7.4, .48], [7.9, .02], [8.3, .14], [9.0, .14], [9.8, .04], [10.9, -.1], [12.0, .06], [12.4, -.2], [13.15, -.12], [13.6, .38], [15, .36]],
  spineY: [[0, -.05], [3.0, -.05], [3.4, .05], [6.0, 0], [8.2, .08], [8.9, -.05], [9.0, 0], [13.6, 0], [14.2, .08], [15, .08]],
  spineR: [[0, 0], [8.1, 0], [8.5, -.08], [8.9, .05], [9.0, 0], [13.6, 0], [13.9, .1], [15, .1]],
  headP: [[0, .3], [2.0, .26], [3.0, .3], [3.25, .02], [4.4, .16], [6.0, .16], [6.9, .2], [7.8, -.05], [8.2, .2], [9.0, .22], [9.55, -.05], [10.9, -.16], [12.0, -.05], [12.35, -.42], [13.15, -.3], [13.6, -.12], [15, -.1]],
  headY: [[0, .12], [3.0, .12], [3.3, -.08], [4.4, .22], [6.0, .22], [8.6, 0], [8.95, -.42], [9.5, -.15], [10.1, 0], [13.6, 0], [14.0, -.12], [15, -.12]],
  headR: [[0, .04], [1.5, -.05], [3.0, .04], [3.3, 0], [8.2, 0], [8.6, .1], [9.0, 0], [11.0, .06], [12.0, 0], [12.4, .14], [13.15, .06], [13.6, -.18], [15, -.2]],
  rootYaw: [[0, 0], [9.0, 0], [10.15, -.55], [15, -.55]],
  // hands (root space): L holds the phone the whole time; R helps, pushes on the desk, rubs the hair, gestures
  handL: [[0, [.9, 9.0, 4.2]], [3.0, [.9, 9.0, 4.2]], [3.25, [.95, 8.8, 4.0]], [4.4, [1.7, 10.2, 4.5]], [6.1, [1.7, 10.2, 4.5]], [6.6, [2.6, 8.6, 5.2]], [7.6, [2.3, 9.7, 2.6]], [8.3, [2.05, 10.4, 2.75]],
    [9.0, [2.1, 10.2, 2.7]], [9.7, [1.3, 12.3, 3.2]], [10.9, [1.25, 13.6, 3.1]], [12.0, [1.3, 13.2, 3.1]], [12.35, [1.9, 16.9, 2.4]], [13.15, [1.9, 16.8, 2.4]], [13.6, [4.6, 11.2, 2.2]], [15, [4.7, 11.4, 2.2]]],
  handR: [[0, [-.45, 8.8, 4.0]], [3.0, [-.45, 8.8, 4.0]], [3.25, [-.55, 8.6, 3.8]], [4.4, [.45, 10.0, 4.3]], [6.1, [.45, 10.0, 4.3]], [6.55, [-2.25, 7.75, 3.65]], [7.2, [-2.3, 7.75, 3.65]], [7.75, [-2.7, 9.4, 2.3]], [7.93, [-4.4, 12.4, 2.6]],
    [8.1, [-1.05, 17.0, .75]], [8.35, [-.6, 17.25, .35]], [8.6, [-1.15, 16.9, .95]], [8.85, [-.65, 17.2, .45]], [8.93, [-3.2, 16.4, 2.4]], [9.0, [-4.4, 12.0, 2.6]], [9.15, [-2.9, 8.4, 1.7]], [9.75, [-2.5, 11.8, 3.0]], [10.9, [-2.6, 12.4, 3.1]], [12.0, [-2.6, 12.0, 3.0]],
    [12.0, [-2.6, 12.0, 3.0]], [12.2, [-4.2, 14.2, 3.0]], [12.35, [-1.9, 16.9, 2.4]], [13.15, [-1.9, 16.8, 2.4]], [13.6, [-4.6, 11.2, 2.2]], [15, [-4.7, 11.4, 2.2]]],
  gripL: [[0, .72], [15, .72]],
  gripR: [[0, .45], [6.1, .45], [6.5, .15], [7.75, .3], [8.0, .5], [8.9, .5], [9.3, .2], [9.7, .02], [12.0, .02], [12.35, .3], [13.4, .3], [13.6, .05], [15, .05]],
  // feet (WORLD space): planted feet never slide; a stepping foot lifts on a little arc
  footL: [[0, [1.45, BODY.ankleY, 3.25]], [6.15, [1.45, BODY.ankleY, 3.25]], [6.45, [1.4, BODY.ankleY, 1.6]], [9.05, [1.4, BODY.ankleY, 1.6]], [9.45, rotY([1.4, BODY.ankleY, 1.6], -.55)], [15, rotY([1.4, BODY.ankleY, 1.6], -.55)]],
  footR: [[0, [-1.45, BODY.ankleY, 3.25]], [6.2, [-1.45, BODY.ankleY, 3.25]], [6.5, [-1.4, BODY.ankleY, 1.6]], [9.5, [-1.4, BODY.ankleY, 1.6]], [9.95, rotY([-1.4, BODY.ankleY, 1.6], -.55)], [15, rotY([-1.4, BODY.ankleY, 1.6], -.55)]],
  chairZ: [[0, 0], [7.0, 0], [7.75, -3.2], [8.1, -3.0], [15, -3.0]],
  // camera (world)
  camP: [[0, [-11.0, 11.4, 28.5]], [2.9, [-10.3, 11.4, 26.6]], [3.3, [-10.3, 11.4, 26.6]], [4.4, [-4.8, 12.4, 19.4]], [6.0, [-4.6, 12.3, 18.8]], [7.1, [-13.8, 13.6, 31.8]], [8.7, [-13.2, 14.0, 30.5]],
    [9.7, [-12.0, 15.7, 16.4]], [11.9, [-11.5, 15.6, 15.6]], [12.35, [-13.5, 14.6, 21.5]], [13.45, [-15.9, 13.0, 31.5]], [15, [-16.2, 13.0, 32.2]]],
  camT: [[0, [.8, 9.2, 1.5]], [2.9, [.7, 9.4, 1.6]], [3.3, [.7, 9.4, 1.6]], [4.4, [.7, 11.0, 2.4]], [6.0, [.7, 11.0, 2.4]], [7.1, [.5, 9.5, 1.2]], [8.7, [.4, 10.2, 1.2]],
    [9.7, [-.6, 13.8, 1.2]], [11.9, [-.6, 13.8, 1.2]], [12.35, [-.6, 12.6, 1.2]], [13.45, [-.6, 9.6, 1.2]], [15, [-.6, 9.6, 1.2]]],
};
// expressions over time (blended), gaze, effects
const FK = [[0, 'felice', .75], [3.0, 'felice', .75], [3.3, 'sorpreso', 1], [6.0, 'sorpreso', 1], [6.9, 'preoccupato', 1], [9.0, 'preoccupato', 1], [9.7, 'sorpreso', 1], [10.85, 'terrorizzato', .85],
  [12.0, 'terrorizzato', .9], [12.4, 'terrorizzato', 1], [13.4, 'preoccupato', 1], [13.65, 'terrorizzato', 1], [15, 'terrorizzato', 1]];
const GAZE = [[0, [0, -.65]], [3.0, [0, -.65]], [3.3, [0, -.3]], [4.4, [0, -.45]], [6.0, [0, -.45]], [6.9, [-.3, -.5]], [8.9, [-.3, -.4]], [9.4, [-.55, 0]], [9.9, [0, .02]], [12.3, [0, .1]], [12.5, [0, .5]], [13.4, [0, .4]], [13.7, [0, .05]], [15, [0, .05]]];
const BLINKS = [1.4, 5.1, 7.2, 8.45, 11.9, 14.0];

function blendFace(t) {
  let i = 0; while (i < FK.length - 1 && FK[i + 1][0] < t) i++;
  const [t0, e0, w0] = FK[i], [t1, e1, w1] = FK[Math.min(i + 1, FK.length - 1)];
  const u = t1 > t0 ? ez((t - t0) / Math.min(.35, t1 - t0)) : 1;   // expression changes take ≤ 0.35 s, then hold
  const fa = mixFace(face('neutro'), face(e0), w0), fb = mixFace(face('neutro'), face(e1), w1);
  return mixFace(fa, fb, t >= t1 ? 1 : u);
}
function mixFace(a, b, u) { const o = JSON.parse(JSON.stringify(a)); (function m(x, y, z) { for (const k in y) { if (typeof y[k] === 'number') z[k] = x[k] + (y[k] - x[k]) * u; else if (Array.isArray(y[k])) z[k] = y[k].map((v, j) => x[k][j] + (v - x[k][j]) * u); else if (y[k] && typeof y[k] === 'object') m(x[k], y[k], z[k]); } })(a, b, o); return o; }

// lips: { M01: { fps, frames: [[open, wide, round], ...] }, ... }
export function sample(t, lips) {
  const P = restPose();
  P.root = { p: [0, 0, 0], yaw: trk(K.rootYaw, t) };
  const br = Math.sin(t * 1.9) * (t < 13.6 ? 1 : .5);   // breathing, always on
  const h = trk(K.hips, t); P.hips = { p: [h[0], h[1] + br * .025, h[2]], pitch: 0, roll: 0, yaw: 0 };
  P.spine = { pitch: trk(K.spineP, t) + br * .02, yaw: trk(K.spineY, t), roll: trk(K.spineR, t) };
  const tr = (t > 12.35 && t < 13.5) ? Math.sin(t * 55) * .02 : 0;   // comic trembling in the despair
  P.head = { pitch: trk(K.headP, t) + tr, yaw: trk(K.headY, t), roll: trk(K.headR, t) };
  const buzz = (t > 3.05 && t < 3.45) ? [Math.sin(t * 160) * .05, Math.sin(t * 190) * .04, 0] : [0, 0, 0];
  const hl = trk(K.handL, t).map((v, i) => v + buzz[i]);
  const seated = t < 7.0;
  P.arms.L = { hand: hl, pole: t < 12.2 ? [4.8, 8.5, -1.5] : [6, 15, -1], grip: trk(K.gripL, t), palm: t < 13.4 ? 'back' : 'up', dir: t < 6.3 ? [-.12, .72, .68] : t < 12.2 ? [-.15, .92, .35] : t < 13.4 ? [-.2, .6, -.5] : null };
  const rp = t < 6.3 ? 'back' : t < 7.7 ? 'down' : t < 9.1 ? 'down' : t < 12.2 ? 'out' : t < 13.4 ? 'down' : 'up';
  P.arms.R = { hand: trk(K.handR, t), pole: t < 6.3 ? [-4.8, 8.5, -1.5] : t < 9.2 && t > 7.8 ? [-6, 15, 1] : t > 12.2 && t < 13.4 ? [-6, 15, -1] : [-5, 8, -1.5], grip: trk(K.gripR, t), palm: rp,
    dir: t < 6.3 ? [.2, .72, .66] : t > 7.8 && t < 9.1 ? [.4, .1, -.9] : t > 9.6 && t < 12.2 ? [-.1, .95, .3] : null };
  // feet: world → root space; the stepping foot lifts on an arc (0.9 units at mid-step)
  const yaw = P.root.yaw;
  const fw = (keys, s) => { const p = trk(keys, t); let lift = 0; for (let i = 0; i < keys.length - 1; i++) { const [a, pa] = keys[i], [b, pb] = keys[i + 1]; if (t > a && t < b && Math.hypot(pa[0] - pb[0], pa[2] - pb[2]) > .1) lift = Math.sin(Math.PI * (t - a) / (b - a)) * (b - a < .35 ? .5 : .8); }
    const local = [p[0] * Math.cos(-yaw) + p[2] * Math.sin(-yaw), p[1] + lift, -p[0] * Math.sin(-yaw) + p[2] * Math.cos(-yaw)];
    return { ankle: local, pole: [local[0] * 1.1, 6, local[2] + 6], toe: lift > .05 ? -.25 : 0 }; };
  P.legs = { L: fw(K.footL, 'L'), R: fw(K.footR, 'R') };
  // face
  let F = blendFace(t); F.gaze = trk(GAZE, t);
  for (const b of BLINKS) { const u = (t - b) / .16; if (u > 0 && u < 1) { const k = Math.sin(Math.PI * u); F.lidL.up += (1 - F.lidL.up) * k; F.lidR.up += (1 - F.lidR.up) * k; } }
  if (t > 13.6) F.fx.stink = Math.min(1, .4 + (t - 13.6) * 1.2);
  for (const L of LINES) { const d = lips && lips[L.id]; if (!d) continue; const i = Math.floor((t - L.t) * d.fps); if (i >= 0 && i < d.frames.length) { const [o, w, r] = d.frames[i];
    F.mouth.open = Math.max(F.mouth.open * .25, o); F.mouth.wide = F.mouth.wide * .4 + w * .6; F.mouth.round = r; F.mouth.teeth = o < .35 ? Math.max(1, F.mouth.teeth) : F.mouth.teeth; } }
  P.face = F;
  return { P, chairZ: trk(K.chairZ, t), cam: { p: trk(K.camP, t), t: trk(K.camT, t), fov: 30 }, phoneMsg: t >= 3.05 ? 1 : 0, notif: t >= 3.05 && t < 6.2 ? Math.min(1, (t - 3.05) / .12, (6.2 - t) / .2) : 0,
    title: t >= 14.3 ? Math.min(1, (t - 14.3) / .15) : 0, seated };
}
// the playground's tested choreography, reusable by episodes (times are playground seconds; notification at 3.05)
export { K as PG_KEYS, FK as PG_FACE, GAZE as PG_GAZE, BLINKS as PG_BLINKS };
