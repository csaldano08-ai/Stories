// Episode 04 — Freestyle italiano ("Piano, piano"). Acting, IK contacts, carried props, cameras and typography layout.
// Words and times: lyrics_timeline.json (forced-aligned on the vocal stem). Beats: audio/ep04/analysis/beats.json.
// Cast (series ids): paco = grey mouse, yellow sweater — asks in Spanish, wants to rap; milo = orange cat, green jacket —
// answers in Italian, the producer. Both actors run the FLUID layer (engine/act.js): overlap, anticipation, drag, life.
// Body-local points [x, y, z]: x = the character's LEFT, y up from the ground, z forward.
import { POSES } from '../../assets/characters/rigs/poses.js';
import { EXPR } from '../../assets/characters/expressions/expressions.js';

export const FPS = 30, BEAT_DROP = 8.459, MUSIC_END = 60.66, DUR = 60.7, SHORT_END = 47.62;
export const HEAD_H = { milo: 1.75, paco: 1.445 };
const k = (t, v, d = .4) => ({ t, v, d });
const S = POSES.stand, E = EXPR;
const SG = { ...E.singing, mouth: { open: 0, smile: .4, teeth: 0 } };
const SGc = { ...SG, brow: { upL: .4, upR: .2, ang: -2 }, lid: { up: .22, lo: .2 }, mouth: { open: 0, smile: .45, teeth: 0, smirk: .35 } };   // the cat: cool, one corner up
const LI = { ...E.listening, mouth: { smile: .3, smirk: .2 } };
const LIp = { ...E.listening, brow: { upL: .35, upR: .15, ang: -2 }, ears: { perk: .8 } };                                                       // the mouse listening, eager
const HAP = { ...E.happy, mouth: { open: 0, smile: .9, wide: .4, teeth: 0 } };
const SMUG = { lid: { upL: .2, upR: .34, lo: .22, slant: 4 }, brow: { upL: .55, upR: .05, ang: -4 }, mouth: { open: 0, smile: .6, wide: .25, smirk: .6 }, ears: { perk: .4 } };
const CURIOUS = { ...E.curious, mouth: { open: 0, smile: .2, smirk: -.3 } };
const PUZZLED = { lid: { upL: .05, upR: .3, lo: .1 }, brow: { upL: .9, upR: -.2, angL: -6, angR: 12 }, mouth: { open: .1, round: .4, smile: -.2, smirk: -.4 }, ears: { perkL: .2, droopR: .4 } };
const EXCITED = { lid: { up: .02, lo: .14 }, brow: { up: .7, ang: -6 }, mouth: { open: 0, smile: 1, wide: .5, teeth: 0 }, ears: { perk: 1 } };
const BOSS = { lid: { up: .36, lo: .26, slant: 6 }, brow: { upL: .1, upR: .5, ang: 6 }, mouth: { open: 0, smile: .7, smirk: .7, wide: .3 }, ears: { perk: .6 } };
const LAUGHc = { ...E.laugh, mouth: { open: 0, smile: .9, teeth: 0, smirk: .3 } };

// —— poses: shapes for the body and the free arm; arms that touch things are finished by IK ——
const P = {
  // cat (milo): relaxed producer
  miloLean: { ...S, spine: [2, 6, 0], chest: [-2, 6, 2], head: [2, -4, 4], shL: [-6, 0, 14], elL: [-38], handL: { curl: .35 }, shR: [-24, -10, 22], elR: [-70], handR: { curl: .3, spread: .3 } },
  miloClaro: { ...S, chest: [-4, 8, 0], shR: [-40, -24, 30], elR: [-58], wrR: [0, 0, -10], handR: { curl: .05, spread: .7, thumb: 0 }, shL: [-4, 0, 12], elL: [-30], handL: { curl: .4 } },
  miloAsk: { ...S, chest: [-3, -6, 0], head: [-4, 8, 6], shL: [-34, -20, 34], elL: [-74], handL: { curl: .1, spread: .5 }, shR: [-6, 0, 12], elR: [-30] },   // "¿estás preparado?" open palm to him
  miloFinger: { ...S, chest: [-4, 0, 0], shR: [-70, -8, 18], elR: [-96], wrR: [8, 0, 0], handR: { curl: .95, point: 1, thumb: .9 }, shL: [-4, 0, 12], elL: [-28] },   // "¡escucha bien!" index up
  miloPad: { ...S, spine: [10, 0, 0], chest: [6, -8, 0], shR: [-40, 0, 10], elR: [-40], handR: { curl: .95, point: 1, thumb: .9 }, shL: [-8, 0, 14], elL: [-34] },
  miloGrab: { ...S, spine: [8, 0, 0], chest: [4, 0, 0], shR: [-50, 0, 10], elR: [-34], handR: { curl: .7, thumb: .6 }, shL: [0, 0, 12], elL: [-24] },
  miloShowMic: { ...S, chest: [-4, -6, 0], head: [-2, 6, -2], shR: [-60, -10, 24], elR: [-96], handR: { curl: .78, thumb: .6 }, shL: [-18, -8, 28], elL: [-62], handL: { curl: .05, spread: .7, thumb: 0 } },
  miloIronic: { ...S, chest: [-2, 4, 0], head: [-2, 10, 10], shR: [-30, 0, 18], elR: [-80], handR: { curl: .78, thumb: .6 }, shL: [-30, -26, 44], elL: [-70], wrL: [0, 0, 20], handL: { curl: .05, spread: .7, thumb: 0 } },
  miloEar: { ...S, head: [0, 0, -8], shR: [-62, 0, 58], elR: [-128], wrR: [0, 0, -10], handR: { curl: .2, spread: .3 }, shL: [-14, -10, 20], elL: [-56], handL: { curl: .3 } },
  miloRapA: { ...S, chest: [-3, 6, 0], shL: [-16, 0, 14], elL: [-56], handL: { curl: .4 }, shR: [-36, -20, 32], elR: [-66], handR: { curl: .2, spread: .4 } },
  miloRapB: { ...S, chest: [-3, -6, 0], shR: [-16, 0, 14], elR: [-56], handR: { curl: .4 }, shL: [-36, -20, 32], elL: [-66], handL: { curl: .2, spread: .4 } },
  miloRapC: { ...S, spine: [-3, 0, 0], chest: [-4, 0, 0], shL: [-44, -30, 20], elL: [-88], handL: { curl: .55 }, shR: [-20, 0, 34], elR: [-40], handR: { curl: .1, spread: .6, thumb: 0 } },   // one hand flat, riding the flow
  miloGuitarShow: { ...S, chest: [-4, -8, 0], shR: [-56, -14, 22], elR: [-70], handR: { curl: .8, thumb: .7 }, shL: [-24, -16, 30], elL: [-68], handL: { curl: .05, spread: .6, thumb: 0 } },
  miloKeys: { ...S, spine: [12, 0, 0], chest: [6, 0, 0], head: [10, 0, 0], shR: [-40, 0, 10], elR: [-50], handR: { curl: .9, point: 1, thumb: .7 }, shL: [-10, 0, 16], elL: [-50], handL: { curl: .3 } },
  miloDrum: { ...S, spine: [12, 0, 0], chest: [6, 0, 0], head: [8, 0, 0], shR: [-40, 0, 10], elR: [-50], handR: { curl: .9, point: 1, thumb: .7 }, shL: [-40, 0, 10], elL: [-50], handL: { curl: .9, point: 1, thumb: .7 } },
  miloRhyme: { ...S, chest: [-4, 10, 0], head: [-4, -6, 0], shR: [-58, -30, 24], elR: [-62], handR: { curl: .95, point: 1, thumb: 0 }, shL: [-6, 0, 16], elL: [-36] },   // "la parola è la stessa": two fingers at him
  miloLaugh: { ...S, spine: [-8, 0, 0], chest: [-6, 0, 0], head: [-10, 0, 0], shL: [-14, 0, 10], elL: [-96], handL: { curl: .5 }, shR: [-14, 0, 10], elR: [-96], handR: { curl: .5 } },
  miloCalm: { ...S, chest: [-2, 0, 0], head: [4, 0, 6], shL: [-36, -24, 30], elL: [-40], wrL: [-30, 0, 0], handL: { curl: .02, spread: .5, thumb: 0 }, shR: [-36, -24, 30], elR: [-40], wrR: [-30, 0, 0], handR: { curl: .02, spread: .5, thumb: 0 } },   // "piano, piano": palms down
  miloWalk: { ...S, chest: [-3, 0, 0], shL: [4, 0, 9], shR: [4, 0, 9], elL: [-26], elR: [-26] },
  miloCool: { ...S, spine: [-4, 0, 0], chest: [-4, 0, 0], head: [-4, 0, 4], shL: [-38, -22, 16], elL: [-118], handL: { curl: .9, thumb: .8 }, shR: [-38, -22, 16], elR: [-118], handR: { curl: .9, thumb: .8 } },   // arms crossed (rapper)
  // mouse (paco): curious, eager, a little too much
  pacoEnter: { ...S, chest: [-4, 0, 0], shL: [-30, -16, 34], elL: [-70], handL: { curl: .05, spread: .6, thumb: 0 }, shR: [-30, -16, 34], elR: [-70], handR: { curl: .05, spread: .6, thumb: 0 } },
  pacoAsk: { ...S, chest: [-2, 0, 0], head: [2, -6, 8], shL: [-30, -10, 34], elL: [-84], handL: { curl: .05, spread: .5, thumb: 0 }, shR: [-6, 0, 16], elR: [-36], handR: { curl: .35 } },
  pacoFist: { ...S, spine: [-4, 0, 0], chest: [-4, 0, 0], shR: [-110, 0, 30], elR: [-80], handR: { curl: 1, thumb: 1 }, shL: [-10, 0, 20], elL: [-60], handL: { curl: .8 } },   // "¡Sí!"
  pacoShrug: { ...S, chest: [-2, 0, 0], head: [0, 0, -8], shL: [-18, 0, 40], elL: [-86], handL: { curl: .05, spread: .7, thumb: 0 }, shR: [-18, 0, 40], elR: [-86], handR: { curl: .05, spread: .7, thumb: 0 } },
  pacoPointMic: { ...S, chest: [0, 10, 0], head: [0, 0, 0], shL: [-50, -26, 12], elL: [-24], handL: { curl: .95, point: 1, thumb: .9 }, shR: [-4, 0, 14], elR: [-30] },
  pacoPhone: { ...S, chest: [-2, 0, 0], head: [6, 0, -10], shL: [-52, 0, 20], elL: [-104], handL: { curl: .55, thumb: .3 }, shR: [-46, 0, 30], elR: [-140], wrR: [0, 0, 20], handR: { curl: .5 } },   // phone in front of his face, scratching his head
  pacoReach: { ...S, spine: [10, 0, 0], shR: [-60, 0, 14], elR: [-30], handR: { curl: .65, thumb: .6 }, shL: [0, 0, 12], elL: [-24] },
  pacoHpOn: { ...S, spine: [-3, 0, 0], shR: [-120, 0, 30], elR: [-70], handR: { curl: .65, thumb: .6 }, shL: [-120, 0, 30], elL: [-70], handL: { curl: .65, thumb: .6 } },
  pacoVibe: { ...S, chest: [-3, 0, 4], head: [4, 0, 10], shL: [-60, 0, 30], elL: [-130], wrL: [0, 0, 10], handL: { curl: .2 }, shR: [-6, 0, 18], elR: [-40] },   // one hand on the headphone cup, eyes closed
  pacoPointR: { ...S, chest: [0, -12, 0], shR: [-54, -30, 10], elR: [-10], handR: { curl: .95, point: 1, thumb: .9 }, shL: [0, 0, 14], elL: [-30] },
  pacoAirGuitar: { ...S, spine: [-5, 0, 0], chest: [-4, -6, 0], head: [-2, 10, 6], shL: [-58, -40, 30], elL: [-20], wrL: [0, 0, 20], handL: { curl: .6 }, shR: [-30, 20, 10], elR: [-90], handR: { curl: .5 }, knL: [16], knR: [6], hipL: [-14, 0, 6] },
  pacoKeysLook: { ...S, spine: [10, 0, 0], chest: [4, 0, 0], head: [12, 0, 6], shL: [-26, 0, 8], elL: [-110], handL: { curl: .5 }, shR: [-46, 0, 12], elR: [-138], wrR: [10, 0, 0], handR: { curl: .55 } },   // leans in, hand on chin
  pacoBob: { ...S, chest: [-2, 0, 0], shL: [-20, -10, 24], elL: [-78], handL: { curl: .9, point: 1, thumb: .7 }, shR: [-20, -10, 24], elR: [-78], handR: { curl: .9, point: 1, thumb: .7 } },   // air-tapping, trying to follow
  pacoRapA: { ...S, chest: [-3, 4, 0], shR: [-16, 0, 12], elR: [-52], handR: { curl: .4 }, shL: [-34, -16, 28], elL: [-62], handL: { curl: .2, spread: .4 } },
  pacoRapB: { ...S, chest: [-3, -4, 0], shL: [-16, 0, 12], elL: [-52], handL: { curl: .4 }, shR: [-34, -16, 28], elR: [-62], handR: { curl: .2, spread: .4 } },
  pacoCopy: { ...S, spine: [-3, 0, 0], chest: [-4, 0, 0], shR: [-44, -30, 20], elR: [-88], handR: { curl: .55 }, shL: [-20, 0, 34], elL: [-40], handL: { curl: .1, spread: .6, thumb: 0 } },   // copies the cat's flow (mirror side, a beat late)
  pacoBoss: { ...S, spine: [-6, 0, 0], chest: [-5, 0, 0], head: [-5, -10, -6], shL: [-38, -22, 16], elL: [-118], handL: { curl: .9, thumb: .8 }, shR: [-38, -22, 16], elR: [-118], handR: { curl: .9, thumb: .8 }, hipL: [0, 0, 8], hipR: [0, 0, 8] },   // arms crossed, chin up
  pacoDeflate: { ...S, spine: [6, 0, 0], chest: [4, 0, 0], head: [8, 0, 0], shL: [-4, 0, 10], elL: [-20], shR: [-4, 0, 10], elR: [-20] },
  pacoWalk: { ...S, chest: [-3, 0, 0], shL: [4, 0, 9], shR: [4, 0, 9], elL: [-30], elR: [-30] },
};

// —— places (x, z) ——
export const SPOT = {
  milo: { pad: [-.45, -1.14], mic: [-.08, -1.08], guitar: [1.15, -1.22], keys: [-1.2, -1.12], drum: [-.45, -1.16], center: [-.22, -.32], drum2: [-.45, -1.16] },
  paco: { in: [2.0, -.08], mic: [.6, -.55], hp: [.84, -.76], keys: [-.35, -.74], drum: [.28, -.92], center: [.52, -.06], end: [.6, -.5] },
};
// the mic stand is placed in main.js from the mouse's mic spot and facing: capsule at chin height, at his right-front
export const MIC = { spot: SPOT.paco.mic, fwd: .16, right: .09, y: 1.26 };

export const ACTORS = {
  milo: {
    who: 'milo', seed: 3, stride: 1.05, beatWalk: false, wrapFacing: true, fluid: true,
    style: { amp: .75, patterns: [0, 1, 3, 5, 5, 2], step: .035 },
    path: [{ t: 0, p: SPOT.milo.pad }, { t: 10.25, p: SPOT.milo.pad }, { t: 10.8, p: SPOT.milo.mic },
      { t: 18.25, p: SPOT.milo.mic }, { t: 19.6, p: SPOT.milo.guitar },
      { t: 23.15, p: SPOT.milo.guitar }, { t: 24.6, p: SPOT.milo.keys },
      { t: 28.1, p: SPOT.milo.keys }, { t: 28.95, p: SPOT.milo.drum },
      { t: 31.7, p: SPOT.milo.drum }, { t: 32.75, p: SPOT.milo.center },
      { t: 60.7, p: SPOT.milo.center }],
    facing: [k(0, { at: 'paco', off: -45 }), k(7.4, { at: 'paco', off: -45 }), k(7.72, { at: 'pad' }, .3), k(8.6, { at: 'pad' }), k(8.95, { at: 'paco', off: -45 }, .35),
      k(10.3, { at: 'paco', off: -45 }), k(10.65, { at: 'mic' }, .3), k(11.05, { at: 'mic' }), k(11.45, { at: 'paco', off: -40 }, .4),
      k(13.55, { at: 'paco', off: -40 }), k(13.85, { at: 'mic' }, .3), k(14.25, { at: 'mic' }), k(14.65, { at: 'paco', off: -40 }, .4),
      k(19.45, { at: 'guitar' }, .35), k(20.0, { at: 'guitar' }), k(20.45, { at: 'paco', off: 45 }, .4), k(22.45, { at: 'paco', off: 45 }), k(22.75, { at: 'guitar' }, .3), k(23.15, { at: 'guitar' }),
      k(24.5, { at: 'keys' }, .35), k(27.1, { at: 'keys' }), k(27.5, { at: 'paco', off: -40 }, .4), k(28.85, { at: 'drum' }, .35), k(31.55, { at: 'drum' }),
      k(32.75, { at: 'paco', off: -40 }), k(33.2, { at: 'paco', off: -45 }, .4), k(46.1, { at: 'paco', off: -45 }), k(46.8, { at: 'paco', off: -62 }, .5), k(60.7, { at: 'paco', off: -62 })],
    poses: [
      k(0, P.miloLean), k(2.9, P.miloLean), k(3.15, P.miloClaro, .3), k(3.75, P.miloClaro), k(4.05, P.miloAsk, .3), k(5.0, P.miloAsk), k(5.4, P.miloLean, .45),
      k(7.4, P.miloLean), k(7.75, P.miloFinger, .28), k(8.0, P.miloFinger), k(8.3, P.miloPad, .25), k(8.75, P.miloPad), k(9.15, P.miloRapA, .35),
      k(10.35, P.miloRapA), k(10.65, P.miloGrab, .3), k(11.05, P.miloGrab), k(11.45, P.miloShowMic, .35), k(12.7, P.miloShowMic), k(12.95, P.miloIronic, .25), k(13.6, P.miloIronic),
      k(13.85, P.miloGrab, .25), k(14.25, P.miloGrab), k(14.65, P.miloRapB, .35), k(15.7, P.miloRapB), k(16.0, P.miloEar, .3), k(17.2, P.miloEar), k(17.55, P.miloRapC, .3),
      k(18.25, P.miloWalk, .4), k(19.45, P.miloWalk), k(19.7, P.miloGrab, .25), k(20.05, P.miloGrab), k(20.45, P.miloGuitarShow, .35), k(22.45, P.miloGuitarShow),
      k(22.75, P.miloGrab, .25), k(23.15, P.miloGrab), k(23.5, P.miloWalk, .3), k(24.4, P.miloWalk), k(24.7, P.miloKeys, .3), k(27.1, P.miloKeys), k(27.5, P.miloRapB, .35),
      k(28.1, P.miloWalk, .3), k(28.85, P.miloWalk), k(29.1, P.miloDrum, .25), k(31.55, P.miloDrum), k(31.9, P.miloWalk, .35),
      k(32.75, P.miloWalk), k(33.05, P.miloRapA, .3), k(34.6, P.miloRapA), k(34.9, P.miloRapC, .3), k(35.7, P.miloRapC), k(36.05, P.miloRapB, .3),
      k(38.35, P.miloRapB), k(38.6, P.miloRhyme, .25), k(39.4, P.miloRhyme), k(39.7, P.miloRapC, .3), k(40.9, P.miloRapC),
      k(41.3, P.miloLean, .4), k(42.95, P.miloLean), k(43.15, P.miloLaugh, .22), k(43.9, P.miloLaugh), k(44.15, P.miloCalm, .28), k(45.4, P.miloCalm),
      k(45.9, P.miloRapA, .45), k(48.6, P.miloRapA), k(48.9, P.miloRapC, .35), k(51.2, P.miloRapC), k(51.5, P.miloRapB, .35), k(54.0, P.miloRapB), k(54.35, P.miloRhyme, .35), k(55.8, P.miloRhyme), k(56.3, P.miloCool, .45), k(60.7, P.miloCool)],
    ik: [
      { t0: 7.95, t1: 8.78, side: 'R', target: 'padStrike:9:8.459', tip: true, in: .3, out: .25 },
      { t0: 10.55, t1: 11.15, side: 'R', target: 'rest:mic', in: .3, out: .2 },
      { t0: 11.05, t1: 13.75, side: 'R', target: 'hold:milo:showMic', in: .3, out: .25 },
      { t0: 13.65, t1: 14.3, side: 'R', target: 'rest:mic', in: .25, out: .25 },
      { t0: 19.55, t1: 20.1, side: 'R', target: 'neck:rest', in: .3, out: .2 },
      { t0: 20.0, t1: 22.85, side: 'R', target: 'hold:milo:showGuitar', in: .3, out: .25 },
      { t0: 22.7, t1: 23.25, side: 'R', target: 'neck:rest', in: .25, out: .25 },
      { t0: 24.7, t1: 27.15, side: 'R', target: 'keyPlay', tip: true, in: .3, out: .3 },
      { t0: 29.05, t1: 31.6, side: 'R', target: 'padPlay:R', tip: true, in: .25, out: .3 },
      { t0: 29.05, t1: 31.6, side: 'L', target: 'padPlay:L', tip: true, in: .25, out: .3 },
    ],
    faces: [
      k(0, LI), k(2.6, SMUG, .3), k(2.95, SGc, .1), k(4.95, SGc), k(5.2, LI, .2), k(7.6, LI), k(7.7, SGc, .1), k(8.4, SGc), k(8.6, SMUG, .2),
      k(9.6, LI, .2), k(11.4, LI), k(11.55, SGc, .1), k(12.85, SGc), k(13.0, { ...SGc, mouth: { open: 0, smile: .5, smirk: .7 } }, .15), k(13.55, { ...SGc, mouth: { open: 0, smile: .5, smirk: .7 } }), k(13.75, SMUG, .2),
      k(15.6, SMUG), k(15.75, SGc, .1), k(18.0, SGc), k(18.2, LI, .2), k(20.1, LI), k(20.2, SGc, .1), k(22.5, SGc), k(22.7, LAUGHc, .2), k(23.2, LAUGHc), k(23.5, LI, .3),
      k(24.65, LI), k(24.75, SGc, .1), k(27.05, SGc), k(27.25, LI, .2), k(29.15, LI), k(29.25, SGc, .1), k(31.6, SGc), k(31.8, LI, .2),
      k(33.85, LI), k(33.95, SGc, .1), k(36.3, SGc), k(36.5, LI, .2), k(38.4, LI), k(38.5, SGc, .1), k(40.85, SGc), k(41.0, LI, .2),
      k(42.85, { ...LI, brow: { upL: .6, upR: .1, ang: -4 } }), k(43.05, LAUGHc, .1), k(45.6, LAUGHc), k(46.2, SMUG, .4), k(60.7, SMUG)],
    gaze: [k(0, 'paco'), k(7.85, 'paco'), k(8.05, 'pad', .2), k(8.8, 'pad'), k(9.0, 'paco', .3), k(10.4, 'paco'), k(10.6, 'mic', .2), k(11.2, 'mic'), k(11.4, 'cam', .3), k(12.4, 'cam'), k(12.6, 'paco', .3), k(13.6, 'paco'), k(13.75, 'mic', .2), k(14.3, 'mic'), k(14.5, 'paco', .3),
      k(16.0, 'cam', .3), k(17.4, 'cam'), k(17.6, 'paco', .3), k(18.3, 'guitar', .3), k(20.0, 'guitar'), k(20.25, 'cam', .3), k(21.2, 'paco', .3), k(22.6, 'paco'), k(22.75, 'guitar', .2), k(23.2, 'guitar'),
      k(24.4, 'keys', .3), k(25.6, 'keys'), k(25.8, 'paco', .3), k(26.3, 'keys', .3), k(27.1, 'keys'), k(27.3, 'paco', .3), k(28.7, 'drum', .3), k(30.2, 'drum'), k(30.4, 'paco', .3), k(31.6, 'paco'),
      k(33.9, 'cam', .3), k(35.0, 'paco', .3), k(36.4, 'paco'), k(38.45, 'cam', .25), k(39.3, 'paco', .3), k(43.2, 'paco'), k(43.4, 'cam', .25), k(44.2, 'paco', .3), k(48.0, 'paco'), k(48.3, 'cam', .4), k(50.5, 'cam'), k(50.8, 'paco', .3), k(53.0, 'paco'), k(53.3, 'cam', .4)],
    fx: [{ t0: 1.0, t1: 1.9, type: 'nod' }, { t0: 6.2, t1: 7.0, type: 'nod' }, { t0: 16.2, t1: 17.1, type: 'nod' }, { t0: 22.7, t1: 23.2, type: 'laugh' }, { t0: 43.1, t1: 44.1, type: 'laugh' }],
  },
  paco: {
    who: 'paco', seed: 7, stride: .82, beatWalk: false, wrapFacing: true, fluid: true,
    style: { amp: 1.0, patterns: [2, 4, 5, 1, 4, 0], step: .055 },
    path: [{ t: 0, p: SPOT.paco.in }, { t: 1.55, p: SPOT.paco.mic },
      { t: 14.3, p: SPOT.paco.mic }, { t: 14.7, p: SPOT.paco.hp }, { t: 15.6, p: SPOT.paco.hp }, { t: 16.1, p: SPOT.paco.mic },
      { t: 23.35, p: SPOT.paco.mic }, { t: 24.55, p: SPOT.paco.keys },
      { t: 27.6, p: SPOT.paco.keys }, { t: 28.4, p: SPOT.paco.drum },
      { t: 31.9, p: SPOT.paco.drum }, { t: 32.85, p: SPOT.paco.center },
      { t: 60.7, p: SPOT.paco.center }],
    facing: [k(0, { ry: -80 }), k(1.4, { at: 'milo', off: 55 }, .4), k(14.2, { at: 'milo', off: 55 }),
      k(14.5, { at: 'hp' }, .3), k(15.0, { at: 'hp' }), k(15.35, { at: 'milo', off: 50 }, .35), k(18.6, { at: 'milo', off: 50 }), k(18.9, { ry: 8 }, .3), k(20.1, { ry: 8 }), k(20.4, { at: 'milo', off: -50 }, .3),
      k(21.3, { at: 'milo', off: -50 }), k(21.55, { ry: -5 }, .3), k(22.9, { ry: -5 }),
      k(24.55, { at: 'keys', off: 35 }, .35), k(26.95, { at: 'keys', off: 35 }), k(27.55, { ry: 40 }, .55), k(27.95, { ry: 40 }), k(28.4, { at: 'milo', off: 45 }, .45), k(31.8, { at: 'milo', off: 45 }),
      k(32.85, { at: 'milo', off: 45 }, .4), k(46.4, { at: 'milo', off: 45 }), k(47.0, { at: 'milo', off: 62 }, .5), k(60.7, { at: 'milo', off: 62 })],
    poses: [
      k(0, P.pacoEnter), k(1.6, P.pacoEnter), k(1.9, P.pacoAsk, .3), k(2.3, P.pacoAsk), k(2.7, S, .4), k(5.3, S), k(5.5, P.pacoFist, .18), k(5.85, P.pacoFist), k(6.15, P.pacoShrug, .3), k(7.1, P.pacoShrug), k(7.45, LIPOSE(), .4),
      k(9.6, LIPOSE()), k(9.85, P.pacoPointMic, .25), k(11.0, P.pacoPointMic), k(11.4, S, .35), k(12.35, S), k(12.65, P.pacoPhone, .3), k(13.85, P.pacoPhone), k(14.15, P.pacoWalk, .3),
      k(14.45, P.pacoReach, .3), k(14.85, P.pacoReach), k(15.1, P.pacoHpOn, .3), k(15.5, P.pacoHpOn), k(15.85, P.pacoVibe, .35), k(18.55, P.pacoVibe), k(18.8, P.pacoPointR, .25), k(20.1, P.pacoPointR),
      k(20.5, S, .35), k(21.2, S), k(21.5, P.pacoAirGuitar, .3), k(22.85, P.pacoAirGuitar), k(23.25, P.pacoWalk, .35), k(24.4, P.pacoWalk), k(24.75, P.pacoKeysLook, .35), k(27.4, P.pacoKeysLook),
      k(27.7, P.pacoPointMic, .25), k(28.35, P.pacoPointMic), k(28.7, P.pacoAsk, .3), k(29.3, P.pacoAsk), k(29.6, P.pacoBob, .3), k(31.6, P.pacoBob), k(31.95, P.pacoWalk, .35),
      k(32.85, P.pacoWalk), k(33.1, P.pacoRapB, .3), k(34.5, P.pacoRapB), k(34.95, P.pacoCopy, .35), k(35.9, P.pacoCopy), k(36.2, P.pacoRapA, .3),
      k(38.3, P.pacoRapA), k(38.6, S, .3), k(40.9, S), k(41.2, P.pacoBoss, .3), k(43.0, P.pacoBoss), k(43.4, P.pacoDeflate, .35), k(45.4, P.pacoDeflate),
      k(45.9, P.pacoShrug, .4), k(46.6, P.pacoShrug), k(47.0, P.pacoRapA, .4), k(49.4, P.pacoRapA), k(49.7, P.pacoCopy, .35), k(52.0, P.pacoCopy), k(52.3, P.pacoVibe, .35), k(54.6, P.pacoVibe), k(54.9, P.pacoRapB, .35), k(56.3, P.pacoRapB), k(56.7, P.pacoBoss, .45), k(60.7, P.pacoBoss)],
    ik: [
      { t0: 12.45, t1: 12.7, side: 'L', target: 'pocket:paco:L', in: .15, out: .1 },
      { t0: 12.62, t1: 14.0, side: 'L', target: 'hold:paco:phone', in: .2, out: .15 },
      { t0: 13.9, t1: 14.2, side: 'L', target: 'pocket:paco:L', in: .12, out: .15 },
      { t0: 14.45, t1: 14.95, side: 'R', target: 'lift:headphones', in: .3, out: .12 },
      { t0: 14.9, t1: 15.6, side: 'R', target: 'cupR', in: .2, out: .3 },
      { t0: 15.05, t1: 15.6, side: 'L', target: 'cupL', in: .25, out: .3 },
    ],
    faces: [
      k(0, EXCITED), k(0.4, SG, .1), k(2.15, SG), k(2.35, LIp, .2), k(5.4, LIp), k(5.5, SG, .08), k(7.1, SG), k(7.3, LIp, .2),
      k(9.65, LIp), k(9.75, SG, .1), k(11.3, SG), k(11.45, LIp, .2), k(12.6, LIp), k(12.8, PUZZLED, .25), k(13.9, PUZZLED), k(14.15, SG, .1), k(15.8, SG),
      k(16.0, { ...E.happy, lid: { up: .9, lo: .5 }, mouth: { open: 0, smile: .9 } }, .3), k(18.55, { ...E.happy, lid: { up: .9, lo: .5 }, mouth: { open: 0, smile: .9 } }), k(18.7, SG, .1), k(20.2, SG),
      k(20.4, LIp, .2), k(21.4, LIp), k(21.55, EXCITED, .2), k(22.9, EXCITED), k(23.2, SG, .1), k(24.75, SG), k(24.9, CURIOUS, .25), k(27.6, CURIOUS), k(27.7, SG, .1), k(29.25, SG),
      k(29.45, EXCITED, .2), k(31.8, EXCITED), k(32.25, SG, .1), k(33.95, SG), k(34.1, LIp, .2), k(35.0, LIp), k(35.15, { ...EXCITED, brow: { upL: .9, upR: .2, ang: -2 } }, .15), k(36.3, LIp, .3),
      k(36.75, SG, .1), k(38.35, SG), k(38.5, LIp, .2), k(41.15, LIp), k(41.25, { ...BOSS, mouth: { open: 0, smile: .7, smirk: .7, wide: .3 } }, .12), k(42.95, BOSS),
      k(43.15, { ...E.surprised, mouth: { open: .1, round: .6, smile: -.2 } }, .15), k(44.1, E.worried, .35), k(45.6, E.worried), k(46.2, HAP, .4), k(60.7, HAP)],
    gaze: [k(0, 'milo'), k(9.7, 'milo'), k(9.85, 'mic', .2), k(11.0, 'mic'), k(11.2, 'milo', .3), k(12.6, 'milo'), k(12.8, 'phone', .2), k(13.85, 'phone'), k(14.0, 'milo', .2),
      k(14.3, 'hp', .25), k(15.0, 'hp'), k(15.2, 'cam', .25), k(15.9, 'milo', .3), k(18.7, 'milo'), k(18.9, 'guitar', .25), k(20.0, 'guitar'), k(20.3, 'milo', .3), k(21.45, 'cam', .25), k(22.85, 'cam'), k(23.0, 'milo', .2),
      k(23.3, 'keys', .3), k(27.0, 'keys'), k(27.4, 'cam', .35), k(28.2, 'cam'), k(28.5, 'milo', .3), k(29.6, 'drum', .3), k(31.7, 'drum'), k(31.9, 'milo', .3),
      k(34.0, 'milo'), k(34.2, 'cam', .3), k(34.9, 'milo', .25), k(41.1, 'milo'), k(41.3, 'cam', .2), k(42.95, 'cam'), k(43.1, 'milo', .15), k(60.7, 'milo')],
    fx: [{ t0: 2.4, t1: 3.2, type: 'nod' }, { t0: 16.0, t1: 18.4, type: 'nod' }, { t0: 25.6, t1: 26.6, type: 'nod' }, { t0: 46.2, t1: 46.9, type: 'laugh' }],
  },
};
function LIPOSE() { return { ...S, chest: [-2, -4, 0], shL: [-10, 0, 14], elL: [-44], handL: { curl: .45 }, shR: [-16, 0, 12], elR: [-58], handR: { curl: .4 } }; }

// groove: the spoken intro is almost a cappella (only life and gestures); in on the drop; low while playing instruments
export const GROOVE = {
  milo: [[0, .08], [8.3, .08], [8.459, .72], [10.4, .72], [10.7, .4], [14.5, .4], [14.8, .72], [24.5, .72], [24.8, .3], [31.6, .3], [32.0, .78], [43.0, .78], [43.2, .2], [45.7, .2], [46.2, .8], [58.6, .8], [59.8, .3], [60.7, .2]],
  paco: [[0, .12], [8.3, .12], [8.459, .9], [12.4, .9], [12.6, .35], [14.2, .35], [15.8, .55], [18.6, .9], [24.6, .9], [24.8, .45], [29.5, .45], [29.7, 1.05], [31.8, 1.05], [32.0, .95], [41.1, .95], [41.3, .25], [45.8, .25], [46.3, 1.0], [58.6, 1.0], [59.8, .3], [60.7, .2]],
};

// carried props: anchor tracks (resolved in main.js)
export const CARRY = {
  mic: [{ t: 0, at: 'rest:mic' }, { t: 11.0, at: 'hold:milo:R:mic', blend: .12 }, { t: 14.1, at: 'rest:mic', blend: .15 }],
  phone: [{ t: 0, at: 'none' }, { t: 12.62, at: 'hold:paco:L:phone' }, { t: 14.05, at: 'none' }],
  headphones: [{ t: 0, at: 'rest:headphones' }, { t: 14.85, at: 'hold:paco:R:headphones', blend: .12 }, { t: 15.45, at: 'head:paco:hp', blend: .2 }],
  guitar: [{ t: 0, at: 'rest:guitar' }, { t: 20.02, at: 'hold:milo:R:guitar', blend: .14 }, { t: 23.05, at: 'rest:guitar', blend: .2 }],
};

// —— cameras [t0, t1, name] ——
export const SHOTS = [
  [0, 2.55, 'enter'],         // the mouse walks in, eager; the cat at the console in depth
  [2.55, 5.3, 'miloCU'],      // "¡Claro! ¿Estás preparado?"
  [5.3, 7.45, 'pacoCU'],      // "¡Sí! ¿Por dónde empezamos?"
  [7.45, 8.459, 'miloPad'],   // "¡Escucha bien!" — from behind the desk: his face, the finger coming down on the pad
  [8.459, 11.45, 'dropWide'], // the hit: the camera pulls back on both, the lights bloom; "¿Cómo se dice micrófono?"
  [11.45, 12.85, 'miloMic'],  // "Microfono…" the cat shows the mic
  [12.85, 14.15, 'phoneGag'], // "…no es un teléfono": the mouse checks his phone, the cat's ironic look
  [14.15, 15.8, 'pacoHp'],    // headphones on
  [15.8, 18.1, 'twoCuffie'],  // "Cuffie…" — the mouse vibing
  [18.1, 20.2, 'guitarTrack'],// lateral track: the cat goes to the guitar
  [20.2, 21.4, 'miloGuitar'], // "Chitarra…"
  [21.4, 23.15, 'airGuitar'], // the mouse's rock pose, low angle
  [23.15, 24.75, 'pacoKeys'], // "¿Y cómo se dice teclado?"
  [24.75, 25.95, 'keysInsert'], // finger on the keys
  [25.95, 27.7, 'twoKeys'],    // from behind the desk, keys in the foreground
  [27.7, 29.3, 'pacoDrum'],   // "¿Y cómo se dice batería?"
  [29.3, 30.4, 'padsInsert'], // fingers on the pads
  [30.4, 32.0, 'drumTwo'],    // from behind the desk: the cat drums, the mouse tries to follow
  [32.0, 33.95, 'centerLow'], // "¿Y cómo se dice ritmo?"
  [33.95, 36.3, 'rhythmOrbit'], // "Ritmo, ritmo…" short orbit on both
  [36.3, 38.45, 'pacoRhyme'], // "¿Y cómo se dice rima?"
  [38.45, 40.85, 'miloRhyme'],// "Rima, rima…"
  [40.85, 43.0, 'pacoBoss'],  // "¡Ya soy un rapero italiano!" low hero angle
  [43.0, 45.75, 'miloLaugh'], // "¡Ah, ah! Piano, piano."
  [45.75, 51.5, 'jam'],
  [51.5, 99, 'outro'],        // dolly out through the studio while the music plays out
];

// —— typography ——
export const TYPO = {
  lines: {
    i1: { place: 'low', style: 'pop' }, i2: { place: 'low', style: 'rise' }, i3: { place: 'low', style: 'pop' }, i4: { place: 'low', style: 'rise' },
    q1: { place: 'high', style: 'pop', big: ['micrófono?'] }, q2: { place: 'low', style: 'pop', big: ['auriculares?'] }, q3: { place: 'high', style: 'pop', big: ['guitarra?'] },
    q4: { place: 'low', style: 'pop', big: ['teclado?'] }, q5: { place: 'low', style: 'pop', big: ['batería?'] }, q6: { place: 'high', style: 'pop', big: ['ritmo?'] },
    q7: { place: 'low', style: 'pop', big: ['rima?'] }, q8: { place: 'high', style: 'pop' },
    a1: { style: 'rise' }, a2: { style: 'rise' }, a3: { style: 'rise' }, a4: { style: 'rise' }, a5: { style: 'rise' }, a6: { style: 'rise' }, a7: { style: 'rise' }, a8: { place: 'low', style: 'rise' },
  },
  heroes: {
    microfono: { style: 'pop', tilt: -3, anchor: 'mic', swap: { text: '¿TELÉFONO?', strike: true } },
    cuffie: { style: 'rot', tilt: 0, anchor: 'headphones' },
    chitarra: { style: 'slide', from: 'right', tilt: 0, anchor: 'guitar' },
    tastiera: { style: 'syll', tilt: 0, anchor: 'keys', syll: ['TAS', 'TIE', 'RA'] },
    batteria: { style: 'drop', tilt: 3, anchor: 'drum' },
    ritmo: { style: 'beat', tilt: 0, anchor: 'singer' },
    rima: { style: 'wipe', tilt: -2, anchor: 'singer', beatAccents: true },
  },
};
