// PARTE 3 — LA DECISIONE (evening). He paces the room (real steps, planted feet locked), checks himself on the front
// camera, then mimes each option while the cards appear (A accept / B excuse / C truth); the narrator hands the choice
// to the viewers: vote card A · B · C.
import { placeLines, sampleFrom, evOf, textsOf, NONE } from './common.js';
import { walk, rotY } from '../shared/animation/timeline.js';
import { BODY } from '../shared/animation/rig.js';

const stance = (rp, yaw) => ({ L: [rp[0] + rotY([1.4, BODY.ankleY, 0], yaw)[0], BODY.ankleY, rp[2] + rotY([1.4, BODY.ankleY, 0], yaw)[2]], R: [rp[0] + rotY([-1.4, BODY.ankleY, 0], yaw)[0], BODY.ankleY, rp[2] + rotY([-1.4, BODY.ankleY, 0], yaw)[2]] });
export function build(D) {
  const L = placeLines(D, ['P3_01', 'P3_02', 'P3_03', 'P3_04', 'P3_05', 'P3_06'], 1.0, { P3_02: .9, P3_03: .5, P3_04: .3, P3_05: .3, P3_06: .5 });
  const [l1, l2, l3, l4, l5, l6] = L;
  // pacing: walk right, turn round, walk back, turn to the camera
  const w1 = walk({ from: [-5, 0, 0], to: [2.5, 0, 0], t0: .3, stepT: .55 });
  const tA = w1.tEnd + .1, yA = w1.yaw, yB = -Math.PI / 2;
  const sB = stance([2.5, 0, 0], yB);
  const w2 = walk({ from: [2.5, 0, 0], to: [-.8, 0, 0], t0: tA + .9, stepT: .55 });
  const tC = w2.tEnd + .1, yC = -.45, sC = stance([-.8, 0, 0], yC);
  const lastL = w2.feet.L[w2.feet.L.length - 1][1], lastR = w2.feet.R[w2.feet.R.length - 1][1];
  const C = {
    rootPos: [...w1.root, [tA + .9, [2.5, 0, 0]], ...w2.root], rootYaw: [[0, yA], [tA, yA], [tA + .8, yB], [w2.root[0][0], yB], [tC, yB], [tC + .8, yC]],
    footL: [...w1.feet.L, [tA, w1.feet.L[w1.feet.L.length - 1][1]], [tA + .4, sB.L], ...w2.feet.L.slice(1), [tC, lastL], [tC + .4, sC.L]],
    footR: [...w1.feet.R, [tA + .4, w1.feet.R[w1.feet.R.length - 1][1]], [tA + .8, sB.R], ...w2.feet.R.slice(1), [tC + .4, lastR], [tC + .8, sC.R]],
    bob: [...w1.bob, [tA, 0], ...w2.bob, [tC, 0]],
    hips: [[0, [0, 8.2, 0]], [l6.t, [0, 8.2, 0]], [l6.t + .5, [0, 8.1, .1]]],
    spineP: [[0, .14], [l3.t, .14], [l3.t + .3, -.06], [l4.t, .1], [l5.t, .14], [l6.t, .2]], spineY: [[0, 0], [l4.t, 0], [l4.t + .3, .12], [l5.t, 0]], spineR: [[0, 0], [l3.t + .3, .08], [l4.t, 0]],
    headP: [[0, .1], [l2.t, .1], [l2.t + .4, .05], [l3.t, .02], [l3.t + .3, -.05], [l4.t, .04], [l5.t, .25], [l6.t, .05]],
    headY: [[0, 0], [l1.t + .4, -.3], [l1.t + 1.5, 0], [l4.t, 0], [l4.t + .3, .25], [l4.t + 1.6, -.1], [l5.t, 0]],
    headR: [[0, 0], [l3.t + .3, .18], [l4.t, -.1], [l5.t, .05], [l6.t, .2]],
    handL: [[0, [2.6, 7.6, .8]], [l2.t - .2, [2.6, 7.6, .8]], [l2.t + .4, [2.3, 13.0, 5.0]], [l3.t - .1, [2.3, 13.0, 5.0]], [l3.t + .35, [3.5, 10.4, 2.2]], [l4.t, [3.5, 10.4, 2.2]],
      [l4.t + l4.d * .5, [2.2, 11.6, 3.6]], [l5.t - .1, [2.2, 11.6, 3.6]], [l5.t + .3, [2.6, 7.8, 1.0]], [l6.t, [2.6, 7.8, 1.0]]],
    handR: [[0, [-2.6, 7.4, -.4]], [l3.t - .1, [-2.6, 7.4, .4]], [l3.t + .35, [-3.5, 10.4, 2.2]], [l4.t, [-3.5, 10.4, 2.2]], [l4.t + .35, [-.55, 13.0, 2.6]], [l4.t + l4.d * .5, [-.55, 13.0, 2.6]],
      [l4.t + l4.d * .5 + .3, [-2.6, 7.6, .6]], [l5.t, [-2.6, 7.6, .6]], [l5.t + .35, [-.7, 11.8, 2.7]], [l6.t, [-.7, 11.8, 2.7]], [l6.t + .5, [-.6, 11.6, 2.75]]],
    palmL: [[0, 'in'], [l2.t, 'back'], [l3.t + .2, 'up'], [l4.t + .3, 'back'], [l5.t + .2, 'in']], palmR: [[0, 'in'], [l3.t + .2, 'up'], [l4.t + .2, 'in'], [l5.t + .2, 'back']],
    dirL: [[0, NONE], [l2.t + .1, NONE], [l2.t + .2, [-.1, .9, .4]], [l3.t, [-.1, .9, .4]], [l3.t + .1, NONE], [l4.t + .3, NONE], [l4.t + .4, [-.15, .92, .35]], [l5.t, [-.15, .92, .35]], [l5.t + .1, NONE]],
    dirR: [[0, NONE], [l4.t + .2, NONE], [l4.t + .3, [.2, .8, .5]], [l4.t + l4.d * .5, [.2, .8, .5]], [l4.t + l4.d * .5 + .1, NONE]],
    poleL: [[0, [5, 8, -1.5]], [l2.t, [5, 9, -2]]], poleR: [[0, [-5, 8, -1.5]], [l4.t + .2, [-5, 9, -2]]],
    gripL: [[0, .72]], gripR: [[0, .3], [l4.t + .2, .3], [l4.t + .35, .75], [l4.t + l4.d * .5, .75], [l4.t + l4.d * .5 + .2, .3], [l6.t + .3, .1]],
    chairZ: [[0, -3.0]], phoneWhere: [[0, 'L']], phoneState: [[0, 'p2a'], [l2.t + .1, 'selfie'], [l3.t, 'p3a']],
    camP: [[0, [-16.5, 12.6, 30]], [.6, [-16.5, 12.6, 30]], [w1.tEnd, [-9.5, 12.6, 29.5]], [w2.root[0][0], [-9.5, 12.6, 29.5]], [w2.tEnd, [-12, 12.6, 28.5]], [l2.t - .05, [-11, 12.6, 28]], [l2.t, [-7.5, 14.0, 17.5]], [l3.t - .05, [-7.3, 14.0, 17]], [l3.t, [-9.5, 12.4, 25]], [l6.t, [-9.5, 12.4, 24.5]], [l6.t + .9, [-6.8, 14.6, 17.2]], [l6.t + l6.d + .8, [-6.5, 14.6, 16.4]]],
    camT: [[0, [-4.8, 10.2, 0]], [.6, [-4.8, 10.2, 0]], [w1.tEnd, [2.2, 10.2, 0]], [w2.root[0][0], [2.2, 10.2, 0]], [w2.tEnd, [-.8, 10.0, 0]], [l2.t - .05, [-1.0, 10.0, 0]], [l2.t, [-.6, 13.4, .3]], [l3.t - .05, [-.6, 13.4, .3]], [l3.t, [-.8, 11.0, .3]], [l6.t, [-.8, 11.0, .3]], [l6.t + .9, [-.6, 13.6, .4]]],
  };
  const FK = [[0, 'preoccupato', .7], [l2.t + .3, 'terrorizzato', .9], [l2.t + 1.6, 'preoccupato', 1], [l3.t + .2, 'imbarazzato', 1], [l4.t + .3, 'determinato', 1], [l4.t + l4.d * .5 + .2, 'felice', .6],
    [l5.t + .2, 'preoccupato', .9], [l6.t + .3, 'innamorato', .45]];
  const GZ = [[0, [0, -.1]], [l1.t + .4, [-.5, -.1]], [l1.t + 1.5, [0, -.2]], [l2.t + .2, [0, .25]], [l3.t, [0, 0]], [l4.t + .3, [.5, .15]], [l4.t + 1.6, [0, 0]], [l5.t + .2, [0, -.55]], [l6.t + .3, [0, .05]]];
  const BLINKS = [1.6, 3.8, 6.0, l2.t + 2.2, l3.t + 1.0, l4.t + .2, l5.t + 1.1, l6.t + 1.6];
  const endAt = l6.t + l6.d + .9;
  const S = { time: 'evening', title: 'LA DECISIONE', titleAt: [.2, 3.0], dayLabel: 'Giorno 1 · sera', dayBadge: 'GIORNO 1', lines: L, C, FK, GZ, BLINKS, endAt, DUR: endAt + 5.0,
    bag: [-11.5, 5.6, 2.0], options: [{ k: 'A', text: 'Accetta così com\'è', t: l3.t + .1 }, { k: 'B', text: 'Inventa una scusa', t: l4.t + .1 }, { k: 'C', text: 'Dice la verità sulle foto', t: l5.t + .1 }],
    vote: [{ k: 'A', text: 'Accetta la videochiamata' }, { k: 'B', text: '"La webcam è rotta"' }, { k: 'C', text: 'Dice la verità a Sofia' }] };
  S.faceFx = (F, t) => { F.fx.stink = .3; if (t > l2.t + .3 && t < l3.t) F.fx.sweat = 1; if (t > l6.t + .3) { F.pupil = 1.4; F.cheek.blush = .5; F.fx.hearts = 0; } };
  S.poseFx = (P, t) => { const sw = Math.sin((t - .3) / .55 * Math.PI); if (t < tC) { P.arms.L.hand[2] += sw * .7; P.arms.R.hand[2] -= sw * .7; }   // arm swing while walking
    if (t > l4.t + l4.d * .5 && t < l5.t) P.arms.L.hand[0] += Math.sin(t * 26) * .3; };   // shakes the "broken" phone
  S.extra = (o, t) => { o.optFocus = t >= l5.t ? 2 : t >= l4.t ? 1 : t >= l3.t ? 0 : -1; if (t >= l6.t) o.optFocus = -1; o.hideOptions = t >= l6.t; };
  S.sample = t => sampleFrom(S, t);
  S.EV = evOf(L, [{ t: 0, s: 'music', cue: 'evening_tension' }, ...[...w1.feet.L, ...w1.feet.R, ...w2.feet.L, ...w2.feet.R].map(k => ({ t: k[0], s: 'step_soft' })).filter((e, i, a) => e.t > .35 && a.findIndex(x => Math.abs(x.t - e.t) < .05) === i),
    { t: l2.t + .2, s: 'shutter' }, { t: l3.t, s: 'card' }, { t: l4.t, s: 'card' }, { t: l5.t, s: 'card' }, { t: l6.t - .05, s: 'music', cue: 'stop' }, { t: endAt, s: 'end_card' }, { t: endAt, s: 'music', cue: 'vote' }]);
  S.TEXTS = textsOf(L);
  return S;
}
