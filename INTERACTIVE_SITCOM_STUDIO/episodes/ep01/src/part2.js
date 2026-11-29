// PARTE 2 — LO SPECCHIO (morning). A real planar mirror: Matteo faces it (yaw −90°), sucks his belly in (the belly
// group is scaled — a modular body control), lets it go, sniffs the hoodie, tries to touch his toes (hands reach the
// knees), turns in two steps, drops into the chair, eats a chip; Sofia asks for a video call tonight.
import { placeLines, sampleFrom, evOf, textsOf, SEAT, UP, FEET_SEAT, FEET_UP, NONE } from './common.js';
import { rotY } from '../shared/animation/timeline.js';

export function build(D) {
  const L = placeLines(D, ['P2_01', 'P2_02', 'P2_03', 'P2_04', 'P2_05', 'P2_06', 'P2_07'], 1.1, { P2_02: .2, P2_04: .4, P2_05: .5, P2_06: .5, P2_07: .4 });
  const [l1, l2, l3, l4, l5, l6, l7] = L;
  const Y0 = -Math.PI / 2;                                   // facing the mirror (−X)
  const fL = rotY(FEET_UP.L, Y0), fR = rotY(FEET_UP.R, Y0);
  const ti = l2.t + .3, tr = l3.t + .25, ts = l4.t + .35, tb = l5.t + .2, tu = l6.t + .1;      // inhale, release, sniff, bend, up
  const tt = tu + 1.0, tsit = tt + 1.1, tch = tsit + 1.0, n0 = l7.t + l7.d + .2;             // turn, sit, chip, notification
  const ARMS = { L: [2.7, 7.9, .9], R: [-2.7, 7.9, .9] }, READ = { L: [.9, 9.0, 4.7], R: [-.45, 8.8, 4.6] };
  const C = {
    rootPos: [[0, [0, 0, 0]]], rootYaw: [[0, Y0], [tt, Y0], [tt + .9, 0]],
    hips: [[0, UP], [tb, UP], [tb + .7, [0, 8.05, .25]], [l6.t - .2, [0, 8.05, .25]], [tu + .5, UP], [tsit, UP], [tsit + .35, [0, 6.4, .2]], [tsit + .65, [0, 5.05, -.5]], [tsit + .85, SEAT]],
    footL: [[0, fL], [tt, fL], [tt + .45, FEET_UP.L], [tsit + .9, FEET_UP.L], [tsit + 1.3, FEET_SEAT.L]],
    footR: [[0, fR], [tt + .45, fR], [tt + .9, FEET_UP.R], [tsit + .95, FEET_UP.R], [tsit + 1.35, FEET_SEAT.R]],
    spineP: [[0, .12], [ti, .12], [ti + .5, -.14], [tr, -.14], [tr + .3, .24], [ts, .2], [tb, .2], [tb + .7, .9], [l6.t - .2, .9], [tu + .5, .12], [tsit, .12], [tsit + .3, .55], [tsit + .7, .2], [tch, .18]],
    spineY: [[0, 0], [ts, 0], [ts + .4, .25], [ts + 1.6, .25], [ts + 2.0, 0]],
    spineR: [[0, 0], [ts + .4, -.12], [ts + 2.0, 0]],
    headP: [[0, .05], [ti, .05], [ti + .5, -.1], [tr, -.1], [tr + .3, .35], [ts, .2], [ts + .4, .4], [ts + 1.6, .3], [ts + 2.0, .1], [tb + .7, .35], [l6.t - .2, .4], [tu + .5, .05], [tsit + .7, .1], [n0, .3]],
    headY: [[0, 0], [ts, 0], [ts + .4, .75], [ts + 1.5, .7], [ts + 1.8, -.2], [ts + 2.2, 0], [tt, 0], [tt + .3, -.3], [tt + .9, 0], [tch + 1.5, 0], [n0 - .5, .12]],
    headR: [[0, 0], [ts + .4, .15], [ts + 2.0, 0], [tb + .7, .08]],
    handL: [[0, [.5, 12.9, 3.8]], [.9, [.6, 12.7, 3.7]], [1.4, ARMS.L], [ti, ARMS.L], [ti + .5, [3.0, 8.8, .6]], [tr, [3.0, 8.8, .6]], [tr + .3, ARMS.L], [ts, ARMS.L], [ts + .18, [4.3, 13.6, 2.9]], [ts + .35, [1.4, 16.6, -.4]], [ts + 2.0, [1.4, 16.5, -.4]], [ts + 2.4, ARMS.L],
      [tb, ARMS.L], [tb + .7, [1.25, 6.8, 2.9]], [l6.t - .2, [1.25, 6.4, 2.9]], [tu + .5, ARMS.L], [tsit + .2, ARMS.L], [tsit + .6, [2.6, 7.0, .6]], [tch, [1.6, 8.0, 3.6]], [n0 - .9, [1.6, 8.0, 3.6]], [n0 - .3, [1.65, 7.95, 4.3]], [n0 + .4, READ.L]],
    handR: [[0, [-.5, 12.9, 3.8]], [.9, [-.6, 12.7, 3.7]], [1.4, ARMS.R], [ti, ARMS.R], [ti + .5, [-3.0, 8.8, .6]], [tr, [-3.0, 8.8, .6]], [tr + .3, ARMS.R], [ts + .8, ARMS.R], [ts + 1.1, [-.3, 13.6, 4.2]], [ts + 2.2, [-.3, 13.4, 4.2]], [ts + 2.5, ARMS.R],
      [tb, ARMS.R], [tb + .7, [-1.25, 6.8, 2.9]], [l6.t - .2, [-1.25, 6.4, 2.9]], [tu + .5, ARMS.R], [tsit + .2, ARMS.R], [tsit + .6, [-2.6, 7.0, .6]], [tch, [-3.4, 8.6, 4.5]], [tch + .2, [-3.4, 8.65, 4.45]], [tch + .65, [.15, 11.3, 3.2]], [tch + 1.1, [.15, 11.25, 3.2]],
      [tch + 1.6, [-1.6, 8.0, 3.2]], [n0 + .2, [-1.6, 8.0, 3.2]], [n0 + .8, READ.R]],
    palmL: [[0, 'back'], [1.4, 'in'], [ts, 'out'], [ts + 2.3, 'in'], [tb + .3, 'back'], [tu + .3, 'in'], [tch, 'down'], [n0 - .1, 'back']],
    palmR: [[0, 'back'], [1.4, 'in'], [ts + .9, 'out'], [ts + 2.4, 'in'], [tb + .3, 'back'], [tu + .3, 'in'], [tch - .3, 'in'], [tch + .5, 'back'], [tch + 1.3, 'down'], [n0 + .4, 'back']],
    dirL: [[0, NONE], [n0, NONE], [n0 + .1, [-.12, .72, .68]]], dirR: [[0, NONE], [tch + .4, NONE], [tch + .5, [.3, .9, .1]], [tch + 1.0, [.3, .9, .1]], [tch + 1.1, NONE], [n0 + .5, NONE], [n0 + .6, [.2, .72, .66]]],
    poleL: [[0, [5, 8, -1.5]], [ts, [5, 8, -1.5]], [ts + .2, [6, 15, -1]], [ts + 2.3, [5, 8, -1.5]], [tb, [5, 8, -1.5]], [tb + .5, [4, 9, -4]], [tu + .3, [5, 8, -1.5]]],
    poleR: [[0, [-5, 8, -1.5]], [ts + .8, [-5, 8, -1.5]], [ts + 1.0, [-6, 12, 1]], [ts + 2.4, [-5, 8, -1.5]], [tb, [-5, 8, -1.5]], [tb + .5, [-4, 9, -4]], [tu + .3, [-5, 8, -1.5]]],
    gripL: [[0, .3], [n0 - .4, .3], [n0 - .3, .75]], gripR: [[0, .3], [tch, .3], [tch + .2, .85], [tch + 1.0, .85], [tch + 1.2, .3], [n0 + .5, .45]],
    belly: [[0, 1], [ti, 1], [ti + .5, .84], [tr - .05, .84], [tr + .12, 1.1], [tr + .3, .97], [tr + .45, 1.0]],
    chairZ: [[0, 0], [tsit + .6, 0], [tsit + .75, -.45], [tsit + 1.0, -.1]],
    phoneWhere: [[0, 'desk'], [n0 - .3, 'L']], phoneState: [[0, 'p1c'], [n0, 'p2a']], chip: [[0, 0], [tch + .22, 1], [tch + .9, 0]],
    camP: [[0, [3.0, 14.6, 12.5]], [l3.t - .05, [2.6, 14.5, 12.0]], [l3.t, [-6.6, 12.0, 28.5]], [l4.t - .05, [-6.4, 12.0, 27.5]], [l4.t, [-7.5, 14.4, 18.5]], [l5.t - .05, [-7.3, 14.3, 18]],
      [l5.t, [-12.0, 10.6, 17.0]], [l6.t + .4, [-11.6, 10.6, 16.4]], [tu + .4, [-7.0, 11.4, 25.5]], [tch + 1.4, [-6.0, 11.4, 23.5]], [n0 + .6, [-4.8, 12.4, 19.4]]],
    camT: [[0, [-6.0, 13.2, .6]], [l3.t - .05, [-6.0, 13.2, .6]], [l3.t, [-1.4, 10.8, .8]], [l4.t - .05, [-1.4, 10.8, .8]], [l4.t, [-1.2, 13.4, .8]], [l5.t - .05, [-1.2, 13.4, .8]],
      [l5.t, [-1.6, 8.4, .6]], [l6.t + .4, [-1.6, 8.6, .6]], [tu + .4, [.2, 9.8, 1.2]], [tch + 1.4, [.4, 10.2, 1.6]], [n0 + .6, [.7, 11.0, 2.4]]],
  };
  const FK = [[0, 'neutro', 1], [l1.t + 1.0, 'imbarazzato', .8], [ti, 'determinato', 1], [tr, 'preoccupato', 1], [ts + 1.1, 'terrorizzato', .85], [ts + 2.6, 'preoccupato', .6],
    [tb + .5, 'determinato', 1], [l6.t - .9, 'terrorizzato', .7], [tu + .3, 'preoccupato', .5], [tsit + .8, 'felice', .5], [tch + .4, 'felice', .8], [n0 + .1, 'sorpreso', 1], [n0 + 1.7, 'terrorizzato', 1]];
  const GZ = [[0, [0, .05]], [ts + .3, [.6, -.4]], [ts + 2.0, [0, 0]], [tb + .5, [0, -.5]], [tu + .3, [0, 0]], [tt, [-.4, 0]], [tt + .9, [0, 0]], [n0 - .4, [0, -.6]]];
  const BLINKS = [2.4, 4.8, l2.t + .1, tr + .6, l4.t + .1, tb - .2, tu + .7, tt + .2, tch + 1.3, n0 - 1.0, n0 + 2.4];
  const endAt = n0 + 3.2;
  const S = { time: 'day', title: 'LO SPECCHIO', titleAt: [.2, 3.0], dayLabel: 'Giorno 1 · mattina', dayBadge: 'GIORNO 1', lines: L, C, FK, GZ, BLINKS,
    mirror: { p: [-6.0, 9.2, 1.0], ry: Math.PI / 2, w: 5.4, h: 15.4 }, endAt, DUR: endAt + 2.6 };
  S.faceFx = (F, t) => {
    if (t > .5 && t < 1.7) { const u = Math.sin(Math.PI * (t - .5) / 1.2); F.mouth.open = .85 * u; F.mouth.round = .7 * u; F.lidL.up = F.lidR.up = .2 + .6 * u; }   // a yawn
    if (t > ti + .4 && t < tr) { F.cheek.puff = .85; F.tremble = .6; F.fx.sweat = 1; }
    if (t > ts + .9 && t < ts + 2.6) F.fx.stink = Math.min(1, (t - ts - .9) * 2.5);
    else F.fx.stink = .35;
    if (t > tb + .5 && t < l6.t) { F.tremble = .8; F.fx.sweat = 1; }
    if (t > tch + .7 && t < tch + 1.6) { F.mouth.open = Math.max(0, Math.sin((t - tch) * 18)) * .35; F.cheek.puff = .5; }
    if (t > n0 + 1.7) F.fx.sweat = 1;
  };
  S.poseFx = (P, t) => {
    if (t > ts + 1.1 && t < ts + 2.3) P.arms.R.hand[0] += Math.sin(t * 22) * .45;   // fans the smell away
    if (t > tb + .7 && t < l6.t) { P.arms.L.hand[1] += Math.sin(t * 30) * .06; P.arms.R.hand[1] += Math.sin(t * 31) * .06; }   // straining
  };
  S.extra = (o, t) => { o.notif = t >= n0 && t < n0 + 3.0 ? { a: Math.min(1, (t - n0) / .2, (n0 + 3.0 - t) / .25), label: 'SOFIA · ADESSO', text: 'Stasera|videochiamata? :)' } : null; };
  S.sample = t => sampleFrom(S, t);
  S.EV = evOf(L, [{ t: 0, s: 'music', cue: 'morning' }, { t: .5, s: 'yawn' }, { t: ti, s: 'inhale' }, { t: tr, s: 'belly_pop' }, { t: tr, s: 'music', cue: 'boing' }, { t: ts + .3, s: 'sniff' }, { t: ts + 1.0, s: 'music', cue: 'stink_sting' },
    { t: tb + .5, s: 'strain' }, { t: tt, s: 'step' }, { t: tt + .45, s: 'step' }, { t: tsit + .65, s: 'chair_plop' }, { t: tch + .75, s: 'crunch' },
    { t: n0 - .3, s: 'buzz' }, { t: n0 - .05, s: 'music', cue: 'stop' }, { t: n0, s: 'notify' }, { t: n0 + 1.7, s: 'music', cue: 'dread' }, { t: endAt, s: 'end_card' }]);
  S.TEXTS = textsOf(L);
  return S;
}
