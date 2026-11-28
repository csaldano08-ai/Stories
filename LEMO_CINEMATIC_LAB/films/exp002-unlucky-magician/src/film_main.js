// film_main.js — THE UNLUCKY MAGICIAN: every shot, the acting, the props' continuity, subtitles, events
import * as T from './toon.js';
import { P, glove } from './kit.js';
import { drawToon, MAGICIAN, RABBIT, MAGIBUNNY, mixSpec, wand, topHat } from './rig.js';
import { paintBack, paintFront, curtain, table, spotlight, footGlow, audience, drawBG, FLOOR, APRON, TABLE } from './theatre.js';
import { makeFilm, post } from './film.js';
import { DUR as D, BEAT, SHOTS, shotAt, LINES, K, SUBS, STOPS } from './story.js';
import { key, twos, strut, E } from './anim.js';
import { clamp, lerp, TAU, hash, mulberry } from '/core/lib.js';

export const DUR = D;
let F, BK, FR, LIP = {};
const seg = (t, a, b) => clamp((t - a) / (b - a));
const HAT_ON_TABLE = [TABLE.x, TABLE.top - 118];    // hat origin (the brim/opening) while it stands crown-down on the table
const RK = .62;                                     // the rabbit's scale (it must fit in the hat)

export async function init(cv) {
  F = makeFilm(cv); T.init(F.scene);
  BK = paintBack(); FR = paintFront(); T.init(F.scene);
  try { const r = await fetch('voices/lipsync.json'); if (r.ok) LIP = await r.json(); } catch (e) { }
}
// mouth from the voice envelope (15 values/s); falls back to a talk cycle if no take is loaded yet
function talk(id, t, closed = { type: 'smile' }) {
  const L = LINES.find(l => l.id === id), env = LIP[id];
  const u = t - L.t;
  if (env) { const i = Math.floor(u * 15); if (i < 0 || i >= env.length) return closed; const a = env[i]; return a > .55 ? { type: 'open', open: .55 + a * .5 } : a > .22 ? { type: 'o', open: .5 + a } : closed; }
  if (u < 0 || u > L.text.length * .065) return closed;
  return ['open', 'o', 'open', 'flat'][Math.floor(u * 7.5) % 4] === 'flat' ? closed : { type: ['open', 'o', 'open'][Math.floor(u * 7.5) % 3], open: .7 };
}
// —————————————————— camera per shot (moves on ones) ——————————————————
function camAt(t) {
  const sh = shotAt(t)[2];
  if (sh === 'S1') return { x: 1200, y: 590, z: lerp(.6, .64, E.io(seg(t, 2.6, 3.8))) };
  if (sh === 'S2') return { x: 1250, y: 560, z: 1.22 };
  if (sh === 'S3') return { x: 1330, y: 590, z: lerp(1.42, 1.36, seg(t, 11.4, 12.2)) };
  if (sh === 'S4a') return { x: 1360, y: 610, z: 1.75 };
  if (sh === 'S4b') return { x: 1200, y: 452, z: lerp(2.55, 2.75, seg(t, 16, 18)) };
  if (sh === 'S4c') return { x: 1290, y: 600, z: 1.1 };
  if (sh === 'S5') return { x: lerp(1280, 1250, E.io(seg(t, 22, 25))), y: lerp(640, 700, E.io(seg(t, 22, 25))), z: lerp(1.3, 1.62, E.io(seg(t, 22, 25))) };
  const u = E.io(seg(t, 25.2, 27.2));   // pull back to a packed medium-full (faces must still read), the audience heads in the foreground
  return { x: lerp(1300, 1320, u), y: lerp(660, 690, u), z: lerp(1.45, .88, u) };
}
const camM = c => [c.z, 0, 0, c.z, 960 - c.x * c.z, 540 - c.y * c.z];

// —————————————————— the magician ——————————————————
const WALK = { x0: 380, v: 340, lift: 70, bob: 16, t0: K.walkIn[0] };
function magician(t) {
  const face = (o) => ({ eyes: {}, brows: 'up', mouth: { type: 'grin' }, ...o });
  // S1: strut in, stop, anticipation, bow (hat on), bow-tie spring
  if (t < 4.0) {
    if (t < K.walkIn[1]) {
      const s = strut(t, WALK), sw = s.swing, X = s.x;
      return { X, p: { yaw: 35, hop: -s.bob, sy: 1 - .07 * s.contact, sx: 1 + .05 * s.contact, bend: .1, tails: .5 + .3 * Math.abs(sw), head: { tilt: sw * .04 },
        legL: { x: s.A.x - X, y: s.A.y, ang: s.A.ang, dir: 1 }, legR: { x: s.B.x - X, y: s.B.y, ang: s.B.ang, dir: 1 },
        armL: { x: -80 + sw * 70, y: -230, hand: 'grab', side: 1 }, armR: { x: 100 - sw * 80, y: -250 - Math.abs(sw) * 30, hand: 'open', side: -1 },
        face: face({ eyes: { lx: .5 } }) }, wand: 'L', hat: 'head' };
    }
    const s = strut(K.walkIn[1] - 1e-3, WALK), X = s.x, u = t - K.walkIn[1];
    const fA = s.A.planted ? s.A.x : s.A.x + 0, fB = s.B.planted ? s.B.x : X + 40;
    const body = key(u, [[0, { sy: 1, sx: 1, bend: .1 }], [.2, { sy: .82, sx: 1.12, bend: -.15 }, 'o'], [.4, { sy: .82, sx: 1.12, bend: -.15 }, 'hold'], [.55, { sy: 1.06, sx: .96, bend: 1.0 }, 'snap'], [.8, { sy: 1, sx: 1, bend: .95 }], [1.0, { sy: 1.03, sx: .98, bend: -.06 }, 'back'], [1.2, { sy: 1, sx: 1, bend: 0 }]]);
    const tug = key(u, [[.9, 0], [1.15, 1, 'io'], [1.25, 1], [1.28, 0, 'i']]), boing = Math.max(0, u - 1.28);
    const hR = key(u, [[0, [110, -260]], [.2, [170, -180]], [.55, [-60, -150]], [.8, [-50, -150]], [1.0, [60, -340]], [1.15, [100, -335]], [1.28, [75, -330]], [1.6, [140, -240]]]);
    const hL = key(u, [[0, [-80, -230]], [.2, [-160, -200]], [.55, [180, -360]], [.8, [190, -370]], [1.0, [-130, -230]]]);
    return { X, p: { yaw: 25, ...body, tails: key(u, [[.4, .2], [.6, 1.3, 'o'], [.85, .8], [1.05, -.3, 'o'], [1.3, 0]]),
      legL: { x: Math.min(fA, fB) - X, y: 0, dir: 1 }, legR: { x: Math.max(fA, fB) - X, y: 0, dir: 1 },
      armL: { x: hL[0], y: hL[1], hand: 'grab', side: 1 }, armR: { x: hR[0], y: hR[1], hand: u > .9 && u < 1.28 ? 'grab' : 'open', side: -1 },
      bowS: 1 + tug * .45 + (boing > 0 ? .25 * Math.exp(-boing * 5) * Math.cos(boing * 34) : 0), bowRot: boing > 0 ? .3 * Math.exp(-boing * 5) * Math.sin(boing * 30) : tug * .1,
      head: { tilt: key(u, [[.55, 0], [.8, .15], [1.0, -.05]]) },
      face: u < .4 ? face({ eyes: { lid: .35 }, mouth: { type: 'smile' } }) : u < 1.0 ? face({ eyes: { type: 'shut' }, mouth: { type: 'smile' } }) : boing > 0 && boing < .35 ? face({ eyes: { type: 'wide' }, mouth: { type: 'o' } }) : face({ eyes: { lid: .4, lx: .4 }, browL: 'flat', mouth: { type: 'smile' } }) }, wand: 'L', hat: 'head' };
  }
  // S2 + S3 (up to the dive): at the table. One step closer at 5.1–5.5 (two feet, one after the other)
  if (t < K.dive[0]) {
    const X0 = 1170, X1 = 1250, stepR = E.io(seg(t, 5.1, 5.3)), stepL = E.io(seg(t, 5.3, 5.5));
    const X = lerp(X0, X1, (stepR + stepL) / 2);
    const fR = lerp(X0 + 40, X1 + 40, stepR), fL = lerp(X0 - 30, X1 - 30, stepL);
    const lift = (u) => -50 * Math.sin(Math.PI * u);
    const p = { yaw: 25, legL: { x: fL - X, y: lift(stepL), dir: 1 }, legR: { x: fR - X, y: lift(stepR), dir: 1 }, tails: .15 * Math.sin(t * 3) };
    const toLocal = ([wx, wy]) => [wx - X, wy - FLOOR];
    let hat = 'head', hatPose = null, wandIn = 'L';
    // hat: off the head (4.0–4.4 reach, 4.4 grab), lifted, flipped (4.8–5.0), shown, two taps (5.0 / 5.2), set on the table (5.6)
    const top = [16, -560];
    let hR = key(t, [[4.0, [140, -260]], [4.4, [top[0] + 40, top[1] + 4], 'io'], [4.8, [170, -430], 'o'], [5.4, [170, -420]], [5.6, toLocal([HAT_ON_TABLE[0] - 40, HAT_ON_TABLE[1]]), 'io'], [5.85, [120, -250], 'io']]);
    if (t >= 4.4 && t < 5.6) {
      const flip = E.io(seg(t, 4.8, 5.0)), ang = flip * Math.PI;
      hat = 'hand'; hatPose = { ang, upside: flip >= .5 };
    } else if (t >= 5.6) hat = 'table';
    let hL = key(t, [[4.0, [-90, -230]], [4.9, [-100, -240]], [5.0, [140, -330], 'snap'], [5.08, [120, -350]], [5.2, [140, -330], 'snap'], [5.28, [110, -350]], [5.5, [-90, -240]]]);
    // the wand: left hand → (5.85–6.0 hand-over) → right hand, twirled 6.2–8.2 while the line runs, pointed at the hat at 8.8
    let mouthF = { type: 'grin' };
    if (t >= 5.7) {
      hL = key(t, [[5.7, [-90, -240]], [5.85, [60, -300], 'io'], [6.0, [60, -300]], [6.3, [-170, -470], 'back'], [8.5, [-190, -480]], [8.8, [-120, -300], 'io'], [9.2, [-100, -260]]]);
      hR = key(t, [[5.7, hR], [5.85, [80, -300], 'io'], [6.0, [80, -300]], [6.3, [150, -300], 'o'], [8.2, [150, -300]], [8.8, [200, -330], 'back'], [9.2, [195, -320]]]);
      wandIn = t < 5.85 ? 'L' : t < 6.0 ? 'xfer' : 'R';
      mouthF = talk('mag_L1', t, { type: 'grin' });
    }
    // S3: tuck the wand back in the left hand (9.3–9.5), reach into the hat (9.6), ears rise, grab at 11.2 — nothing there
    let face = { eyes: { lx: .5, ly: .2 }, brows: 'up', mouth: mouthF }, bend = 0;
    if (t >= 9.2) {
      wandIn = t < 9.3 ? 'R' : t < 9.5 ? 'xfer2' : 'L';
      hL = key(t, [[9.2, [-100, -260]], [9.4, [60, -300], 'io'], [9.5, [60, -300]], [9.8, [-140, -220], 'io']]);
      const inHat = toLocal([HAT_ON_TABLE[0] - 10, HAT_ON_TABLE[1] + 20]);
      hR = key(t, [[9.2, [195, -320]], [9.5, [140, -360], 'o'], [9.9, inHat, 'io'], [10.8, [inHat[0] - 6, inHat[1] - 10]], [11.0, [inHat[0] + 14, inHat[1] - 150], 'snap'], [11.2, [inHat[0] + 20, inHat[1] - 40], 'snap'], [11.4, [inHat[0] + 26, inHat[1] + 10], 'i']]);
      bend = key(t, [[9.5, 0], [9.9, .38, 'io'], [10.8, .32], [11.0, .05, 'snap'], [11.2, .55, 'snap'], [11.4, .8, 'i']]);
      face = t < 9.9 ? { eyes: { lx: .7, ly: .4 }, brows: 'up', mouth: { type: 'grin' } } : t < 10.9 ? { eyes: { lx: .7, ly: .2, lid: .15 }, brows: 'up', mouth: { type: 'smile' } }
        : t < 11.2 ? { eyes: { type: 'wide', lx: .6, ly: -.3 }, brows: 'up', browY: .1, mouth: { type: 'o' } } : { eyes: { type: 'wide', lx: .7 }, brows: 'sad', mouth: { type: 'scream' } };
    }
    Object.assign(p, { bend, armL: { x: hL[0], y: hL[1], hand: 'grab', side: 1, behind: t > 9.8 }, armR: { x: hR[0], y: hR[1], hand: (t > 4.38 && t < 5.6) || (t > 5.85 && t < 9.3) ? 'grab' : t > 11.15 && t < 11.25 ? 'grab' : 'open', side: -1 },
      head: { tilt: t > 6.1 && t < 8.6 ? .06 * Math.sin(t * 5) : 0 }, face });
    return { X, p, hat, hatPose, wand: wandIn, twirl: t >= 6.2 && t < 8.2 };
  }
  // the dive: the head goes into the hat, the whole body tips over it (feet leave the floor), legs windmill, then a flip out
  const hatPt = [HAT_ON_TABLE[0], HAT_ON_TABLE[1] + 70];
  if (t < K.popOut + .3) {
    const standHead = [1250 + 60, FLOOR - 456];
    const u = E.io(seg(t, K.dive[0], K.dive[1])), out = E.io(seg(t, K.popOut - .2, K.popOut + .3));
    const land = [1185, FLOOR];
    let head = [lerp(standHead[0], hatPt[0], u), lerp(standHead[1], hatPt[1], u) - 60 * Math.sin(Math.PI * u)], rot = 2.7 * u;
    if (out > 0) { const lh = [land[0], land[1] - 456]; head = [lerp(hatPt[0], lh[0], out), lerp(hatPt[1], lh[1], out) - 220 * Math.sin(Math.PI * out)]; rot = lerp(2.7, TAU, out); }
    const kick = t > K.windmill[0] && t < K.windmill[1] ? 1 : 0, w = t * 22;
    const p = { yaw: 70, rot, pivot: [0, -456], x: head[0], y: head[1] + 456, hop: 0, tails: .9 + .3 * Math.sin(t * 9),
      legL: { x: -30 + kick * 60 * Math.sin(w), y: -40 * kick + 25 * kick * Math.cos(w), dir: 1 }, legR: { x: 40 - kick * 60 * Math.sin(w), y: -40 * kick - 25 * kick * Math.cos(w), dir: 1 },
      armL: { x: -150, y: -300 + 30 * Math.sin(t * 14), hand: 'grab', side: 1 }, armR: { x: 170, y: -280 + 30 * Math.cos(t * 14), hand: 'open', side: -1 },
      face: { eyes: { type: 'wide' }, brows: 'sad', mouth: { type: 'scream' } } };
    if (out >= 1) Object.assign(p, { rot: 0, x: land[0], y: land[1], sy: 1 - .2 * Math.exp(-(t - K.popOut - .3) * 12) });
    return { X: p.x, p, hat: 'table', wand: 'L', inHat: u > .55 && out < .35, raw: true };
  }
  // dazed (13.9–14.4), the wand slips from the hand (14.9), the terror take (16.0–18.0), the zap (18.4), the smoke (18.5–)
  const X = 1185;
  const dazed = t < 14.6, tug = E.io(seg(t, K.snatch, K.snatch + .2));
  const p = { yaw: 30, legL: { x: -40, y: 0, dir: 1 }, legR: { x: 40, y: 0, dir: 1 }, tails: .1 * Math.sin(t * 2) };
  let wandIn = t < K.snatch + .2 ? 'L' : 'rabbit';
  if (t < 16.0) {
    Object.assign(p, { head: { tilt: dazed ? .15 * Math.sin(t * 9) : 0 }, sy: 1 + .02 * Math.sin(t * 6),
      armL: { x: 110 + 12 * tug, y: -300 + 4 * tug, hand: t < K.snatch + .1 ? 'grab' : 'open', side: -1 }, armR: { x: -120, y: -210, hand: 'open', side: 1 },
      face: dazed ? { eyes: { type: 'shut' }, brows: 'sad', mouth: { type: 'wavy', open: .4 } } : t < 15.4 ? { eyes: { lid: .4, ly: .4 }, brows: 'flat', mouth: { type: 'flat' } } : { eyes: { type: 'wide', lx: .8 }, brows: 'up', mouth: { type: 'o' } } });
    return { X, p, hat: 'table', wand: wandIn, stars: dazed };
  }
  // 16.0–20.0: the take and the zap
  const jolt = t > K.zap ? Math.exp(-(t - K.zap) * 6) : 0;
  Object.assign(p, { yaw: 25, sy: 1.06 + .1 * jolt * Math.sin((t - K.zap) * 40), sx: .97, head: { sy: 1.05 + .06 * Math.sin(t * 30) * (t < 18 ? 1 : 0), tilt: -.08 },
    armL: { x: -150, y: -560 + 14 * Math.sin(t * 24), hand: 'open', side: 1, rot: -2.0 }, armR: { x: 160, y: -580 + 14 * Math.cos(t * 24), hand: 'open', side: -1, rot: -1.2 }, legR: { x: 30, y: t > 16.2 && t < 16.6 ? -30 : 0, ang: -.3, dir: 1 },
    face: { eyes: { type: 'wide', lx: .7 }, brows: 'sad', browY: .14, mouth: t < 18.0 ? talk('mag_L2', t, { type: 'scream', open: .8 }) : { type: 'scream', open: 1 } } });
  if (t >= 18.0 && t < K.zap) p.face.mouth = { type: 'scream', open: 1 };
  return { X, p, hat: 'table', wand: 'rabbit', shaking: true };
}

// —————————————————— the rabbit ——————————————————
function rabbit(t, magHand) {
  const [hx, hy] = HAT_ON_TABLE, inside = hy + 250 * RK / .62 * .62;
  // y = the rabbit's feet (inside the hat until it hops out at 25.6)
  let y = hy + 240, x = hx, p = { yaw: 0, ears: { L: -.08, R: .1 }, face: { eyes: { ly: -.6 }, brows: 'up', mouth: { type: 'smile', teeth: 0 } } }, wandHeld = false;
  const ears = key(t, [[9.8, 0], [10.9, 1, 'io'], [11.2, 1], [11.3, -.3, 'snap'], [14.4, -.3], [14.7, 1.05, 'back']]);
  y = hy + 240 - ears * 150 + (t >= 14.4 ? 0 : 0);
  if (t < 9.8) return null;
  if (t >= 14.4 && t < 25.6) {
    y = hy + 240 - 150 * key(t, [[14.4, -.3], [14.7, 1.15, 'back']]) - 0;
    wandHeld = t >= K.snatch + .1;
    const reach = key(t, [[14.6, 0], [K.snatch, 1, 'snap'], [K.snatch + .25, 0, 'o']]);
    const handL = [lerp(-40, (magHand[0] - x) / RK, reach), lerp(-70, (magHand[1] - y) / RK, reach)];
    let armR = { x: 60, y: -120, hand: 'open', side: -1 };
    if (wandHeld) {   // the baton: big waves on the beat, then pointed at the magician, then held smugly
      const b = t >= K.baton[0] && t < K.baton[1] ? Math.sin((t - K.baton[0]) / BEAT * Math.PI) : 0;
      armR = t < 18.0 ? { x: 70 + 40 * b, y: -230 - 40 * Math.abs(b), hand: 'grab', side: -1 } : t < 18.8 ? { x: -90, y: -170, hand: 'grab', side: 1 } : { x: 60, y: -200, hand: 'grab', side: -1 };
    }
    p = { yaw: t < 18 ? 10 : t < 18.8 ? -25 : -10, sy: 1 + .05 * Math.sin(t * 8), armL: t < K.snatch + .3 ? { x: handL[0], y: handL[1], hand: reach > .5 ? 'grab' : 'open', side: 1, stretch: reach > .3 } : { x: -50, y: -60, hand: 'open', side: 1 }, armR,
      ears: { L: -.15 + .2 * Math.sin(t * 7), R: .2, bendR: .4 * Math.sin(t * 6) }, face: t < K.snatch ? { eyes: { lid: .4, lx: -.8 }, browL: 'up', browR: 'flat', mouth: { type: 'grin' } } : t < 18.6 ? { eyes: { lid: .45, lx: -.6 }, browL: 'angry', browR: 'up', mouth: { type: 'grin' } } : t < 22.4 ? { eyes: { lid: .5, lx: -.7 }, brows: 'flat', mouth: { type: 'smile' } } : { eyes: { type: 'happy' }, brows: 'up', mouth: { type: 'beam' } } };
    return { x, y, p, wand: wandHeld ? 'R' : null, inHat: true, wandPoint: t >= 18.0 && t < 18.8 };
  }
  if (t >= 25.6) {   // hops out onto the table top, puts the top hat on, bows with the wand
    const hop = E.io(seg(t, 25.6, 25.9)), X = lerp(hx, hx + 70, hop), Y = lerp(hy + 70, TABLE.top + 2, hop) - 90 * Math.sin(Math.PI * hop);
    const bow = key(t, [[26.4, 0], [26.6, 1, 'snap'], [27.3, 1], [27.6, 0, 'back']]);
    p = { yaw: 20, bend: .75 * bow, sy: 1 - .15 * Math.exp(-Math.max(0, t - 25.9) * 12), legL: { x: -24, y: 0 }, legR: { x: 24, y: 0 },
      armL: t < 26.15 ? { x: -70, y: -220, hand: 'grab', side: 1 } : { x: -70 + 40 * bow, y: -130, hand: 'open', side: 1 }, armR: { x: 90, y: -190 + 60 * bow, hand: 'grab', side: -1 },
      ears: t < 26.0 ? { L: -.15, R: .2 } : { L: -1.35, R: 1.35, bendL: .4, bendR: -.4 },
      face: bow > .3 ? { eyes: { type: 'happy' }, brows: 'up', mouth: talk('rab_L3', t, { type: 'smile' }) } : { eyes: { lid: .4, lx: .3 }, browL: 'flat', browR: 'up', mouth: talk('rab_L3', t, { type: 'grin' }) } };
    return { x: X, y: Y, p, wand: 'R', inHat: false, wearHat: t >= 26.15, liftHat: t >= 25.9 && t < 26.15 };
  }
  p = { yaw: 0, ears: { L: -.08 + (ears < 0 ? -.4 : 0), R: .1, bendR: ears < .2 ? .7 : 0 }, armL: { x: -40, y: -60 }, armR: { x: 40, y: -60 }, face: { eyes: { ly: -.6 }, brows: 'up', mouth: { type: 'smile', teeth: 0 } } };
  return { x, y, p, inHat: true };
}

// —————————————————— magician → magibunny (20–30 s) ——————————————————
function bunny(t) {
  const u = E.io(seg(t, K.morph[0], K.morph[1]));
  const sp = mixSpec(MAGICIAN, MAGIBUNNY, u), X = 1185;
  const shake = u > .02 && u < .98 ? Math.sin(t * 50) * .04 : 0;
  const squash = key(t, [[K.morph[0], 1], [K.morph[0] + .2, .8, 'o'], [K.morph[0] + .4, 1.1, 'snap'], [K.morph[0] + .6, 1]]);
  let armL = { x: -sp.arm.x - sp.arm.len * .3, y: sp.arm.y + sp.arm.len * .85, hand: 'open', side: 1 }, armR = { x: sp.arm.x + sp.arm.len * .3, y: sp.arm.y + sp.arm.len * .85, hand: 'open', side: -1 };
  let face = u < .1 ? { eyes: { type: 'wide' }, brows: 'sad', mouth: { type: 'scream' } } : { eyes: { type: 'wide' }, brows: 'up', mouth: { type: 'o' } }, head = {}, legR = { x: sp.leg.x + 12, y: 0 }, yaw = 20;
  if (t >= K.paws[0]) {   // looks at his new paws: up in front of the face, turned over, a look down, two blinks, then up at the rabbit
    const lift = E.io(seg(t, K.paws[0], K.paws[0] + .4)), turn = Math.sin(seg(t, 23.0, 23.8) * Math.PI);
    armL = { x: lerp(armL.x, -34, lift), y: lerp(armL.y, -150, lift), hand: turn > .5 ? 'wave' : 'open', side: 1, rot: turn > .5 ? -1.2 : undefined };
    armR = { x: lerp(armR.x, 40, lift), y: lerp(armR.y, -156, lift), hand: turn > .5 ? 'wave' : 'open', side: -1, rot: turn > .5 ? -1.9 : undefined };
    const blink = (t > 24.1 && t < 24.2) || (t > 24.4 && t < 24.47);
    face = t < 24.6 ? { eyes: { ly: .8, lid: blink ? 1 : 0 }, brows: 'up', mouth: { type: 'o', open: .6 } } : { eyes: { type: 'wide', lx: .9, ly: -.4 }, brows: 'sad', mouth: { type: 'wavy', open: .5 } };
    head = { tilt: t < 24.6 ? .25 : -.1, dy: t < 24.6 ? 6 : 0 }; yaw = t < 24.6 ? 10 : 35;
  }
  if (t >= 25.2) {   // indignant: fists, stomps on the beat
    const st = K.stomp.map(s => Math.max(0, 1 - Math.abs(t - s + .12) / .12)).reduce((a, b) => Math.max(a, b), 0);
    face = { eyes: { lid: .38, lx: .7, ly: -.5 }, brows: 'angry', mouth: { type: 'frown' } }; yaw = 30;
    armL = { x: -sp.arm.x - 20, y: -40, hand: 'fist', side: 1 }; armR = { x: sp.arm.x + 26, y: -42, hand: 'fist', side: -1 };
    legR = { x: sp.leg.x + 12, y: -30 * st, ang: -.3 * st };
    head = { tilt: -.12 };
    return { X, p: { yaw, sy: 1 - .12 * (K.stomp.some(s => t >= s && t < s + .1) ? 1 : 0), earGrow: 1, armL, armR, legL: { x: -sp.leg.x - 12, y: 0 }, legR, head, face, ears: { L: -.5, R: .5, bendL: -.4, bendR: .4 } }, sp };
  }
  return { X, p: { yaw, sy: squash * (1 + shake), sx: 1 / Math.sqrt(squash), earGrow: clamp(u * 1.4 - .2, 0, 1), armL, armR, legL: { x: -sp.leg.x - 12, y: 0 }, legR, head, face }, sp };
}

// —————————————————— smoke, zap, stars ——————————————————
const PUFFS = (() => { const R = mulberry(77), a = []; for (let i = 0; i < 26; i++) a.push({ dx: (R() - .5) * 420, dy: -60 - R() * 460, r: 50 + R() * 70, t0: K.smoke[0] + R() * .35, drift: (R() - .5) * 60, rise: 30 + R() * 50 }); return a; })();
function smoke(t) {
  for (const s of PUFFS) {
    const a = t - s.t0; if (a < 0) continue;
    const grow = E.back(clamp(a / .35)), fade = clamp((K.smoke[1] + 1.6 - t) / 1.6 + (s.dx < 0 ? .1 : 0) - (Math.abs(s.dx) < 120 && s.dy > -380 ? .25 * clamp((t - 20.4) / 1) : 0));
    const r = s.r * grow * (.35 + .65 * fade); if (r < 6) continue;
    const x = 1185 + s.dx + s.drift * a, y = FLOOR + s.dy - s.rise * a;
    T.shape(T.ell(x, y, r, r * .9), { fill: '#D8DBDB', lw: 5 });
    T.shape(T.arc(x - r * .2, y - r * .25, r * .55, r * .45, Math.PI * 1.1, Math.PI * 1.7, 8), { closed: false, lw: 3, line: '#9DA1A1' });
  }
}
function zap(t, from, to) {
  if (t < K.zap - .04 || t > K.zap + .3) return;
  const R = mulberry(Math.floor(t * 30) + 3), pts = [from];
  for (let i = 1; i < 7; i++) { const u = i / 7; pts.push([lerp(from[0], to[0], u) + (R() - .5) * 40, lerp(from[1], to[1], u) + (R() - .5) * 40]); } pts.push(to);
  T.shape(T.noodle ? pts : pts, { closed: false, lw: 16, line: P.ink }); T.shape(pts, { closed: false, lw: 7, line: P.white });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r0 = 30, r1 = 70 + 20 * (i % 2); T.stroke([[to[0] + Math.cos(a) * r0, to[1] + Math.sin(a) * r0], [to[0] + Math.cos(a) * r1, to[1] + Math.sin(a) * r1]], 6); }
}
function stars(t, cx, cy) { for (let i = 0; i < 3; i++) { const a = t * 6 + i * TAU / 3, x = cx + Math.cos(a) * 80, y = cy + Math.sin(a) * 18; T.shape([[x, y - 14], [x + 4, y - 4], [x + 14, y], [x + 4, y + 4], [x, y + 14], [x - 4, y + 4], [x - 14, y], [x - 4, y - 4]], { fill: P.white, lw: 4 }); } }

// —————————————————— subtitles (period title cards) + the easel sign ——————————————————
function card(g, text) {
  const size = 36; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `${size}px "IM Fell English SC"`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(text).width, w = tw + size * 2, h = size * 1.9, cx = 960, cy = 984, x0 = cx - w / 2, y0 = cy - h / 2;
  g.fillStyle = 'rgba(11,12,13,.93)'; g.beginPath(); g.roundRect(x0, y0, w, h, 8); g.fill();
  g.strokeStyle = P.paper; g.lineWidth = 2.2; g.beginPath(); g.roundRect(x0 + 7, y0 + 7, w - 14, h - 14, 6); g.stroke(); g.lineWidth = 1; g.beginPath(); g.roundRect(x0 + 12, y0 + 12, w - 24, h - 24, 5); g.stroke();
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const ax = sx > 0 ? x0 + 12 : x0 + w - 12, ay = sy > 0 ? y0 + 12 : y0 + h - 12; g.fillStyle = P.paper; g.beginPath(); g.arc(ax + sx * 7, ay + sy * 7, 3, 0, 7); g.fill(); g.lineWidth = 1.3; g.beginPath(); g.arc(ax + sx * 7, ay + sy * 7, 7, 0, 7); g.stroke(); }
  g.fillStyle = P.paper; g.fillText(text, cx, cy + 2); g.restore();
  return { x0, y0, x1: x0 + w, y1: y0 + h };
}
function easel(g) {   // a painted billboard on an easel at the side of the stage: the title, readable for the whole first shot
  const x = 1830, y = FLOOR - 40;
  T.stroke([[x - 70, y + 60], [x - 20, y - 300]], 10); T.stroke([[x + 70, y + 60], [x + 20, y - 300]], 10); T.stroke([[x, y + 40], [x, y - 300]], 8);
  T.shape(T.rr(x - 150, y - 330, 300, 230, 10), { fill: '#E4E7E7', lw: 6 });
  const [a, b] = T.tx(x, y - 255), z = T.zoom();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.font = `${44 * z}px Shrikhand`;
  for (const [i, w] of ['The Unlucky', 'Magician'].entries()) { const yy = b + i * 58 * z; g.strokeStyle = P.ink; g.lineWidth = 8 * z; g.strokeText(w, a, yy); g.fillStyle = P.white; g.fillText(w, a, yy); }
  g.font = `${17 * z}px Limelight`; g.fillStyle = P.ink; g.fillText('TONIGHT  ·  ONE  ACT', a, b + 120 * z); g.restore();
}

// —————————————————— the frame ——————————————————
const HAT_HEAD = (H) => topHat(6, -H.ry + 16, -.06, .95);
export function draw(t0) {
  const t = Math.min(t0, DUR - 1e-4), tc = twos(t), bt = t / BEAT, sh = shotAt(t)[2], cam = camAt(t);
  const g = F.sg; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, 1920, 1080);
  T.frame(tc, { amp: 1 }); T.S.lw = 6;
  const z = cam.z; T.BASE.splice(0, 6, ...camM(cam)); T.S.lwScale = 1; T.reset();
  drawBG(g, BK, cam);
  const stopped = STOPS.some(([a, b]) => t >= a && t < b), breath = stopped ? Math.floor(STOPS.find(([a, b]) => t >= a && t < b)[0] / BEAT) : bt;
  // spotlights + footlights
  footGlow(1);
  const M = magician(tc), magX = M.X;
  const morphing = tc >= K.morph[0];
  spotlight(morphing ? 1185 : magX + 20, 1, 240);
  if (tc >= 25.6) spotlight(1490, .8, 170);
  if (sh === 'S1') easel(g);
  // theatrical shadow of the magician on the floor (a soft dark ellipse)
  T.fillOnly(T.ell(morphing ? 1185 : magX, FLOOR + 14, morphing ? 90 : 120, 16), 'rgba(10,11,12,.35)', { boil: 0 });
  // table, hat inside, the rabbit inside the hat
  table(breath);
  const hatState = M.hat === 'table' && !(tc >= 25.9) ? 'table' : null;
  const R = rabbit(tc, [magX + 110 + 12 * E.io(seg(tc, K.snatch, K.snatch + .2)) + 30, FLOOR - 300]);
  if (hatState === 'table') topHat(HAT_ON_TABLE[0], HAT_ON_TABLE[1], 0, 1, { upside: true, inside: true });
  if (R && R.inHat) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); const [ax, ay] = T.tx(0, HAT_ON_TABLE[1] + 2); g.rect(0, 0, 1920, ay); const [ex, ey] = T.tx(HAT_ON_TABLE[0], HAT_ON_TABLE[1]); g.ellipse(ex, ey, 48 * z, 10 * z, 0, 0, Math.PI); g.clip();
    drawToon({ x: R.x, y: R.y, k: RK, ...R.p, hold: R.wand ? { armR: (e, a) => wand(e[0] + 4, e[1] - 4, R.wandPoint ? Math.PI + .2 : -1.3 + .25 * Math.sin(tc * 8), 118) } : null }, RABBIT);
    g.restore();
  }
  // the magician (or the morph)
  const wandAt = {};
  const holdM = { armL: (e) => { wandAt.L = e; if (M.wand === 'L') wand(e[0] + 8, e[1] - 4, -1.2 + (M.raw ? .4 : 0), 118); }, armR: (e) => { wandAt.R = e;
    if (M.wand === 'R') { const spin = M.twirl ? (tc - 6.2) / 2 * TAU * 4.5 : 0, ang = (tc >= 8.6 ? -.15 : -1.2) + spin;
      if (M.twirl && Math.abs(E.io((tc - 6.2) / 2)) > 0) { const dv = TAU * 4.5 / 30 * 2; for (let i = 1; i <= 3; i++) { g.globalAlpha = .25 / i; wand(e[0] + 8, e[1] - 4, ang - dv * i / 3, 118); g.globalAlpha = 1; } T.stroke(T.arc(e[0] + 8, e[1] - 4, 66, 66, ang - dv, ang, 12), 4); }
      wand(e[0] + 8, e[1] - 4, ang, 118); }
    if (M.hat === 'hand') { const hp = M.hatPose; T.push(); T.translate(e[0] - 40 * Math.cos(hp.ang), e[1] - 40 * Math.sin(hp.ang)); topHat(0, 0, hp.upside ? hp.ang - Math.PI : hp.ang, 1, { upside: hp.upside }); T.pop(); } } };
  if (!morphing) {
    const Mp = M.raw ? { ...M.p } : { x: magX, y: FLOOR, ...M.p };
    drawToon({ ...Mp, hold: holdM, onHead: M.hat === 'head' ? HAT_HEAD : null, k: 1 }, MAGICIAN);
    if (M.wand === 'xfer' || M.wand === 'xfer2') { const u = M.wand === 'xfer' ? seg(tc, 5.85, 6.0) : seg(tc, 9.3, 9.5), a = M.wand === 'xfer' ? wandAt.L : wandAt.R, b = M.wand === 'xfer' ? wandAt.R : wandAt.L; if (a && b) { T.push(); T.translate(magX, FLOOR); wand(lerp(a[0], b[0], u) + 8, lerp(a[1], b[1], u) - 4, -1.2, 118); T.pop(); } }
    if (M.stars) stars(tc, magX + 10, FLOOR - 580);
  } else {
    const B = bunny(tc); drawToon({ x: B.X, y: FLOOR, k: 1, ...B.p }, B.sp);
  }
  if (hatState === 'table') topHat(HAT_ON_TABLE[0], HAT_ON_TABLE[1], 0, 1, { upside: true, walls: true });
  // the rabbit out of the hat (S6): on the table, the top hat on its head
  if (R && !R.inHat) {
    const liftU = seg(tc, 25.9, 26.15);
    if (R.liftHat) { const hx = lerp(HAT_ON_TABLE[0], R.x, liftU), hy = lerp(HAT_ON_TABLE[1], R.y - 154, liftU) - 60 * Math.sin(Math.PI * liftU); topHat(hx, hy, lerp(Math.PI, 0, liftU) - Math.PI, 1, { upside: true }); }
    else if (!R.wearHat) topHat(HAT_ON_TABLE[0], HAT_ON_TABLE[1], 0, 1, { upside: true });
    drawToon({ x: R.x, y: R.y, k: RK, ...R.p, onHead: R.wearHat ? (H) => topHat(0, -H.ry * .65, .08, 1 / RK) : null, hold: { armR: (e) => wand(e[0] + 4, e[1] - 4, -1.0, 118) } }, RABBIT);
  }
  if (tc >= K.smoke[0] && tc < 22.2) smoke(tc);
  if (tc >= 18.0 && tc < 18.8 && R) zap(tc, [R.x - 150 * RK - 40, R.y - 190 * RK], [magX + 20, FLOOR - 360]);
  // front frame (proscenium), the audience
  drawBG(g, FR, cam);
  const clap = (t >= K.applause1[0] && t < K.applause1[1]) || (t >= K.applause2[0] && t < K.applause2[1]) ? 1 : 0;
  if (sh === 'S1' || sh === 'S6') audience(breath, clap, t);
  // the main curtain: closed at 0, parts on the beat over the first bar
  if (t < K.curtain[1] + .05) curtain(E.io(seg(t, K.curtain[0] + .1, K.curtain[1])), t);
  // the iris (synced to the last bar): a circle that closes on the transformed magician
  if (t >= K.iris[0]) {
    const u = E.io(seg(t, K.iris[0], K.iris[1] - .1)), [cx, cy] = T.tx(1185, FLOOR - 120), r = lerp(1300, 0, u);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.beginPath(); g.rect(0, 0, 1920, 1080); if (r > .5) g.arc(cx, cy, r, 0, TAU, true); g.fill('evenodd'); g.restore();
  }
  // subtitle cards
  for (const [a, b, text] of SUBS) if (t >= a && t < b) card(g, text);
  const f = Math.round(t * 30), cut = SHOTS.some(s => s[0] > 0 && Math.round(s[0] * 30) === f);
  post(F, t, { jump: cut ? 3 : 0 });
}
// sound and cue events for the mixer
export const EV = (() => {
  const ev = []; const add = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  add(0.1, 'curtain'); for (let n = 0; n < 5; n++) add(K.walkIn[0] + n * BEAT, 'step');
  add(K.crouch, 'crouch'); add(K.bow, 'bow'); add(K.tie + .28, 'boing'); add(K.applause1[0], 'applause', { dur: 1.2 });
  add(K.hatOff, 'hat_lift'); add(4.8, 'whoosh'); add(5.0, 'tap'); add(5.2, 'tap'); add(K.hatDown, 'hat_down'); add(5.2, 'step'); add(5.4, 'step');
  for (let i = 0; i < 10; i++) add(6.2 + i * .2, 'twirl'); add(K.point, 'ding');
  add(K.handIn, 'rustle'); add(K.earsUp[0], 'slide_up', { dur: 1.1 }); add(K.grab, 'grab'); add(K.duck, 'slide_down'); add(K.dive[0], 'whoosh'); add(K.dive[1], 'thud');
  for (let i = 0; i < 7; i++) add(K.windmill[0] + i * .2, 'flutter'); add(K.popOut, 'pop'); add(K.popOut + .3, 'land');
  add(K.rabbitUp, 'pop_small'); add(K.snatch, 'snatch'); for (let i = 0; i < 2; i++) add(K.baton[0] + i * BEAT, 'swish');
  add(K.scare, 'take'); add(K.zap, 'zap'); add(K.smoke[0], 'poof'); add(K.morph[0], 'shrink', { dur: 2.4 });
  for (const s of [22.6, 23.0, 23.8, 24.15, 24.45, 24.6]) add(s, 'tick');
  add(K.hop, 'hop'); add(K.hatOn, 'hat_on'); add(K.bow3, 'bow_small'); add(K.applause2[0], 'applause', { dur: 2.4 });
  for (const s of K.stomp) add(s, 'stomp');
  return ev.sort((a, b) => a.t - b.t);
})();
export const TEXTS = t => t < 4.0 ? [{ id: 'easel', text: 'The Unlucky Magician', x0: 1500, y0: 300, x1: 1700, y1: 460 }] : [];
