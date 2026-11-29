// PARTE 1 — IL MESSAGGIO (night). Gaming at the desk, a chip, a defeat; Sofia; the photo from four years ago (the
// 2019 Matteo, same rig with an older look); the present; the message "tra 15 giorni" → the playground's silent panic.
import { placeLines, pgSegment, sampleFrom, evOf, textsOf, SEAT, FEET_SEAT, NONE } from './common.js';
import { pose } from '../shared/animation/rig.js';
import { face as exprFace } from '../shared/animation/face.js';

export function build(D) {
  const L = placeLines(D, ['P1_01', 'P1_02', 'P1_03', 'P1_04', 'P1_05', 'P1_06', 'P1_07'], .9, { P1_03: .5, P1_05: .2, P1_06: .3, P1_07: .5 });
  const [l1, l2, l3, l4, l5, l6, l7] = L;
  const n0 = l7.t + l7.d + .3;                       // the notification
  const l8 = { id: 'P1_08', t: n0 + (9.15 - 3.05), d: D.P1_08 || 4.2, text: '' }; l8.text = 'Quindici giorni. Quindici giorni per diventare il ragazzo delle foto.'; L.push(l8);
  const tc = l2.t + .2, td = l2.t + l2.d * .72, tg = l3.t + .55;
  const photo = [l5.t + l5.d * .32, l6.t + .15];
  const GAME = { L: [2.6, 8.0, 4.1], R: [1.0, 8.0, 3.9] }, READ = { L: [.9, 9.0, 4.2], R: [-.45, 8.8, 4.0] }, LAZY = { L: [1.3, 8.2, 3.9], R: [-.9, 8.7, 2.95] };
  const C = {
    rootPos: [[0, [0, 0, 0]]], rootYaw: [[0, 0]], hips: [[0, SEAT], [l6.t - .3, SEAT], [l6.t + .4, [0, 5.1, -.85]], [l7.t, [0, 5.1, -.85]], [l7.t + .6, SEAT]],
    footL: [[0, FEET_SEAT.L]], footR: [[0, FEET_SEAT.R]],
    spineP: [[0, .22], [td, .22], [td + .25, -.05], [td + 1.1, .02], [tg, .1], [l6.t - .3, .14], [l6.t + .4, -.16], [l7.t, -.16], [l7.t + .6, .14]],
    spineY: [[0, .3], [tg - .5, .3], [tg + .3, -.05], [l6.t, -.05], [l6.t + .4, .05]],
    spineR: [[0, 0]],
    headP: [[0, .1], [tc + .5, .1], [tc + .8, -.02], [tc + 1.6, .1], [td, .1], [td + .25, -.2], [td + 1.1, .15], [tg, .3], [l6.t, .3], [l6.t + .4, -.05], [l7.t, -.05], [l7.t + .6, .3]],
    headY: [[0, .42], [tg - .5, .42], [tg + .3, .12], [l6.t, .12], [l6.t + .4, -.35], [l7.t, -.35], [l7.t + .6, .12]],
    headR: [[0, .03], [l6.t + .4, -.1], [l7.t + .6, .04]],
    handL: [[0, GAME.L], [td, GAME.L], [td + .3, [2.5, 12.5, 3.1]], [td + .7, [2.5, 12.3, 3.1]], [td + 1.1, GAME.L], [tg - .45, GAME.L], [tg, [1.65, 7.95, 4.3]], [tg + .7, READ.L],
      [l6.t, READ.L], [l6.t + .4, LAZY.L], [l7.t, LAZY.L], [l7.t + .6, READ.L]],
    handR: [[0, GAME.R], [tc, GAME.R], [tc + .45, [-3.4, 8.6, 4.5]], [tc + .65, [-3.4, 8.65, 4.45]], [tc + 1.1, [.15, 11.3, 3.2]], [tc + 1.5, [.15, 11.25, 3.2]], [tc + 1.9, GAME.R],
      [td, GAME.R], [td + .3, [-1.9, 13.2, 3.3]], [td + .7, [-1.9, 13.0, 3.3]], [td + 1.1, GAME.R], [tg + .2, GAME.R], [tg + .9, READ.R], [l6.t, READ.R], [l6.t + .4, LAZY.R], [l7.t, LAZY.R], [l7.t + .6, READ.R]],
    palmL: [[0, 'down'], [td + .1, 'out'], [td + 1.0, 'down'], [tg - .1, 'down'], [tg + .3, 'back'], [l6.t + .2, 'up'], [l7.t + .3, 'back']],
    palmR: [[0, 'down'], [tc + .5, 'in'], [tc + 1.0, 'back'], [tc + 1.7, 'down'], [td + .1, 'out'], [td + 1.0, 'down'], [tg + .5, 'back'], [l6.t + .2, 'back'], [l7.t + .3, 'back']],
    dirL: [[0, NONE], [tg + .3, NONE], [tg + .5, [-.12, .72, .68]], [l6.t + .1, [-.12, .72, .68]], [l6.t + .2, NONE], [l7.t + .3, NONE], [l7.t + .4, [-.12, .72, .68]]],
    dirR: [[0, NONE], [tc + .9, NONE], [tc + 1.0, [.3, .9, .1]], [tc + 1.6, [.3, .9, .1]], [tc + 1.7, NONE], [tg + .5, NONE], [tg + .6, [.2, .72, .66]], [l6.t + .1, [.2, .72, .66]], [l6.t + .2, [.4, -.3, .5]], [l7.t + .3, [.4, -.3, .5]], [l7.t + .4, [.2, .72, .66]]],
    poleL: [[0, [5, 8, -1.5]], [td, [5, 8, -1.5]], [td + .2, [6, 14, -1]], [td + 1.0, [5, 8, -1.5]], [tg, [4.8, 8.5, -1.5]]],
    poleR: [[0, [-5, 8, -1.5]], [td, [-5, 8, -1.5]], [td + .2, [-6, 14, -1]], [td + 1.0, [-5, 8, -1.5]], [tg, [-4.8, 8.5, -1.5]]],
    gripL: [[0, .2], [tg - .1, .2], [tg, .75], [l6.t + .2, .6], [l7.t + .3, .72]], gripR: [[0, .2], [tc + .5, .2], [tc + .65, .85], [tc + 1.5, .85], [tc + 1.7, .2], [tg + .7, .45], [l6.t + .2, .5], [l7.t + .3, .45]],
    chairZ: [[0, 0]],
    phoneWhere: [[0, 'desk'], [tg, 'L']], phoneState: [[0, 'base'], [l4.t + l4.d * .62, 'p1a'], [l5.t + .25, 'p1b'], [n0, 'p1c']],
    chip: [[0, 0], [tc + .62, 1], [tc + 1.3, 0]], flash: [[0, 0], [td, 1], [td + .9, 0]],
    camP: [[0, [-11.5, 11.2, 29]], [l2.t, [-10.5, 11.4, 27.5]], [l2.t + .7, [-5.6, 12.4, 17.6]], [l3.t, [-5.4, 12.3, 17.2]], [l3.t + .5, [-9.5, 11.6, 25]], [l4.t, [-9.2, 11.6, 24.4]], [l4.t + .6, [-4.8, 12.4, 19.4]],
      [l6.t - .05, [-4.6, 12.3, 18.8]], [l6.t, [-6.6, 11.0, 24.5]], [l7.t - .05, [-6.2, 11.0, 23.5]], [l7.t, [-10.3, 11.4, 26.6]]],
    camT: [[0, [1.2, 9.6, 2.5]], [l2.t, [1.2, 9.8, 2.5]], [l2.t + .7, [.9, 11.4, 2.0]], [l3.t, [.9, 11.4, 2.0]], [l3.t + .5, [1.0, 10.0, 2.2]], [l4.t, [1.0, 10.0, 2.2]], [l4.t + .6, [.7, 11.0, 2.4]],
      [l6.t - .05, [.7, 11.0, 2.4]], [l6.t, [0, 9.8, 1.2]], [l7.t - .05, [0, 9.9, 1.2]], [l7.t, [.7, 9.4, 1.6]]],
  };
  // the tested panic (silent now): notification at n0 → stand up → hair → turn → despair → buckle
  const pg = pgSegment(C, n0, 3.0);
  const FK = [[0, 'determinato', .6], [tc + .4, 'felice', .5], [tc + 1.9, 'determinato', .6], [td, 'arrabbiato', 1], [td + 1.2, 'preoccupato', .5], [tg + .2, 'felice', .8], [l3.t + l3.d * .6, 'innamorato', 1],
    [l4.t + .2, 'felice', .9], [l5.t + .2, 'imbarazzato', .9], [l6.t, 'neutro', 1], [l7.t + .4, 'felice', .75], ...pg.FK];
  const GZ = [[0, [.55, -.05]], [tg - .4, [.55, -.05]], [tg - .1, [.1, -.5]], [tg + .6, [0, -.6]], [l5.t + .3, [-.5, -.3]], [l5.t + 1.2, [0, -.6]], [l6.t + .3, [-.45, .02]], [l7.t + .5, [0, -.6]], ...pg.GZ];
  const BLINKS = [1.9, 4.4, tc + 2.3, td + 1.6, l3.t + 1.6, l4.t + 1.2, l6.t + .9, l6.t + 2.4, l7.t + .2, n0 + 2.1, n0 + 4.2, n0 + 5.5, n0 + 8.9, n0 + 11.0];
  const S = { time: 'night', title: 'IL MESSAGGIO', titleAt: [.2, 3.2], dayLabel: '15 giorni prima', lines: L, C, FK, GZ, BLINKS, photo: true, endAt: pg.end, DUR: pg.end + 2.6 };
  S.poseFx = (P, t) => {
    if (t < tg - .5 && !(t > tc && t < tc + 1.9) && !(t > td && t < td + 1.1)) { const k = (h, s) => Math.sin(t * 23 + s) * .06; P.arms.L.hand[1] += k(0, 0); P.arms.R.hand[1] += k(0, 2); P.arms.L.grip = .2 + Math.abs(Math.sin(t * 17)) * .3; }   // typing
    if (t > l6.t + .4 && t < l7.t) { P.arms.R.hand[0] += Math.sin(t * 14) * .25; P.arms.R.grip = .6 + Math.sin(t * 14) * .2; }   // scratches his belly
  };
  S.faceFx = (F, t) => {
    if (t > tc + 1.15 && t < tc + 2.3) { F.mouth.open = Math.max(0, Math.sin((t - tc) * 18)) * .35; F.cheek.puff = .5; }   // munching
    if (t > l6.t && t < l7.t + .3) { F.lidL.up = F.lidR.up = .5; F.mouth.asym = .6; F.fx.stink = 1; F.fx.sweat = .7; }
    if (t < l3.t) F.fx.stink = .5;
  };
  S.extra = (o, t) => {
    o.notif = t >= n0 && t < n0 + 3.1 ? { a: Math.min(1, (t - n0) / .2, (n0 + 3.1 - t) / .25), label: 'SOFIA · ADESSO', text: 'Arrivo nella tua città|tra 15 giorni!' } : null;
    o.photoOn = t >= photo[0] && t < photo[1];
    if (o.photoOn) { const u = (t - photo[0]) / (photo[1] - photo[0]); o.photoPose = pose('heroic', exprFace('felice')); o.photoPose.face.gaze = [0, 0];
      o.cam = { p: [197.6 + u * .5, 10.6, 36 - u * 2.5], t: [200, 9.0, 0], fov: 30 }; }
  };
  S.sample = t => sampleFrom(S, t);
  S.EV = evOf(L, [{ t: 0, s: 'music', cue: 'night_groove' }, { t: 0, s: 'typing', d: tg - .6 }, { t: tc + 1.15, s: 'crunch' }, { t: td, s: 'defeat' }, { t: td + .35, s: 'desk_slam' },
    { t: l3.t - .25, s: 'buzz' }, { t: l4.t + l4.d * .62, s: 'msg' }, { t: l5.t + .25, s: 'send' }, { t: photo[0], s: 'shutter' }, { t: photo[0], s: 'music', cue: 'photo_sting' }, { t: photo[1], s: 'music', cue: 'back_to_reality' },
    { t: n0 - .05, s: 'music', cue: 'stop' }, { t: n0, s: 'notify' }, { t: n0, s: 'buzz' }, { t: n0 + 3.2, s: 'shuffle' }, { t: n0 + 3.5, s: 'hand_desk' }, { t: n0 + 4.0, s: 'chair_roll' }, { t: n0 + 4.65, s: 'stand_settle' },
    { t: n0 + 5.1, s: 'hair_rub' }, { t: n0 + 6.0, s: 'step' }, { t: n0 + 6.5, s: 'step' }, { t: n0 + 6.05, s: 'turn_whoosh' }, { t: n0 + 3.0, s: 'music', cue: 'panic' }, { t: n0 + 7.85, s: 'sting' },
    { t: n0 + 9.3, s: 'despair_hit' }, { t: n0 + 10.5, s: 'buckle_thud' }, { t: n0 + 10.5, s: 'music', cue: 'sad_trombone' }, { t: pg.end, s: 'end_card' }]);
  S.TEXTS = textsOf(L);
  return S;
}
