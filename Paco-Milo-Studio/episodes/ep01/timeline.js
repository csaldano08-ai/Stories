// Episode 01 timeline — the single source for acting, props, cameras and HUD (lyrics live in lyrics.json).
// Grid: first beat 0.232 s, beat 0.5106 s (117.5 BPM), bar 2.0425 s, downbeat phase 3 → downbeats at 1.764 + 2.0425·n.
import { POSES } from '../../assets/characters/rigs/poses.js';
import { EXPR } from '../../assets/characters/expressions/expressions.js';

export const FPS = 30, PREVIEW_END = 44.6, DUR_FULL = 66.75;
export const GRID = { beat0: .232, beat: .5106, phase: 3 };
export const DB = n => 1.764 + 2.0425 * n;   // downbeat n
export const MARK = { milo: [-0.42, -0.08], paco: [0.42, 0.22] };
export const HEAD_H = { milo: 1.76, paco: 1.48 };

const S = POSES.stand;
const P = {
  // Milo
  miloTable: { ...S, spine: [8, 0, 0], chest: [5, 0, 0], head: [16, 0, 0], shL: [-38, 0, 6], elL: [-42], shR: [-30, 0, 8], elR: [-50], handL: { curl: .45 }, handR: { curl: .3 } },
  miloWave: { ...S, chest: [-3, 0, 0], shL: [-32, 0, 70], elL: [-78], handL: { curl: .05, spread: .4, thumb: 0 }, shR: [4, 0, 10], elR: [-20] },
  miloSing: { ...S, spine: [-6, 0, 0], chest: [-6, 0, 0], shL: [-34, -20, 46], elL: [-38], shR: [-34, -20, 46], elR: [-38], handL: { curl: .08, spread: .4, thumb: 0 }, handR: { curl: .08, spread: .4, thumb: 0 } },
  miloChest: { ...S, spine: [-4, 0, 0], chest: [-5, 0, 0], shR: [-38, 0, 8], elR: [-118], wrR: [0, 0, -12], handR: { curl: .2 }, shL: [-30, -20, 40], elL: [-32], handL: { curl: .1, spread: .4 } },
  miloLaugh: { ...S, spine: [-8, 0, 0], chest: [-6, 0, 0], shR: [-22, 0, 16], elR: [-98], handR: { curl: .45 }, shL: [6, 0, 14], elL: [-28] },
  miloInvite: { ...S, spine: [2, 6, 0], shL: [-46, -26, 34], elL: [-34], handL: { curl: .05, spread: .5, thumb: 0 }, shR: [4, 0, 10], elR: [-22] },
  miloListen: { ...S, spine: [3, 4, 0], shL: [-22, 0, 6], elL: [-72], shR: [-22, 0, 6], elR: [-72], handL: { curl: .55 }, handR: { curl: .55 } },
  miloEncourage: { ...S, spine: [-2, 6, 0], shL: [-42, -22, 30], elL: [-62], shR: [-42, -22, 30], elR: [-62], handL: { curl: .05, spread: .5, thumb: 0 }, handR: { curl: .05, spread: .5, thumb: 0 } },
  miloPoint: { ...S, chest: [0, 8, 0], shL: [-72, 0, 12], elL: [-8], handL: { curl: .95, point: 1, thumb: .9 }, shR: [4, 0, 10], elR: [-20] },
  miloPresent: { ...S, chest: [0, 6, 0], shL: [-40, -30, 30], elL: [-46], wrL: [-10, 0, 0], handL: { curl: .06, spread: .5, thumb: 0 }, shR: [4, 0, 12], elR: [-24] },
  miloSingB: { ...S, chest: [-4, 0, 0], shR: [-36, 0, 8], elR: [-112], handR: { curl: .25 }, shL: [-26, -14, 34], elL: [-52], handL: { curl: .08, spread: .4 } },
  miloSingC: { ...S, chest: [-2, -6, 0], shR: [-78, 0, 12], elR: [-10], handR: { curl: .95, point: 1, thumb: .9 }, shL: [-20, -10, 26], elL: [-55] },
  miloFinale: { ...S, spine: [-8, 0, 0], chest: [-6, 0, 0], shL: [-158, 0, 28], elL: [-16], shR: [-158, 0, 28], elR: [-16], handL: { curl: .05, spread: .6, thumb: 0 }, handR: { curl: .05, spread: .6, thumb: 0 } },
  miloDanceA: { ...S, spine: [-4, 0, 0], shL: [-28, -12, 36], elL: [-80], handL: { curl: .45 }, shR: [-6, 0, 24], elR: [-40], handR: { curl: .3 } },
  miloDanceB: { ...S, spine: [-4, 0, 0], shR: [-28, -12, 36], elR: [-80], handR: { curl: .45 }, shL: [-6, 0, 24], elL: [-40], handL: { curl: .3 } },
  miloWaveR: { ...S, chest: [-3, 0, 0], shR: [-32, 0, 70], elR: [-78], handR: { curl: .05, spread: .4, thumb: 0 }, shL: [4, 0, 10], elL: [-20] },
  miloBow: { ...S, spine: [24, 0, 0], chest: [10, 0, 0], head: [10, 0, 0], shR: [-52, -30, 14], elR: [-84], handR: { curl: .3 }, shL: [-18, 0, 62], elL: [-12], handL: { curl: .05, spread: .6, thumb: 0 } },
  // Paco
  pacoSurprised: { ...S, spine: [-6, 0, 0], chest: [-5, 0, 0], shL: [-22, 0, 26], elL: [-62], shR: [-22, 0, 26], elR: [-62], handL: { curl: .02, spread: .7, thumb: 0 }, handR: { curl: .02, spread: .7, thumb: 0 } },
  pacoAmused: { ...S, shL: [-30, 0, 6], elL: [-78], shR: [-30, 0, 6], elR: [-78], handL: { curl: .45 }, handR: { curl: .45 } },
  pacoPointTable: { ...S, chest: [0, -10, 0], shR: [12, 0, 78], elR: [-6], handR: { curl: .95, point: 1, thumb: .9 }, shL: [-12, 0, 14], elL: [-40] },
  pacoShy: { ...S, spine: [6, 0, 0], shL: [-16, 0, 4], elL: [-62], shR: [-16, 0, 4], elR: [-62], handL: { curl: .5 }, handR: { curl: .5 } },
  pacoTimid: { ...S, shL: [-36, 0, 4], elL: [-108], shR: [-36, 0, 4], elR: [-108], handL: { curl: .55 }, handR: { curl: .55 } },
  pacoConfident: { ...S, spine: [-6, 0, 0], chest: [-5, 0, 0], shL: [-36, -20, 56], elL: [-30], shR: [-36, -20, 56], elR: [-30], handL: { curl: .04, spread: .7, thumb: 0 }, handR: { curl: .04, spread: .7, thumb: 0 } },
  pacoAnnounce: { ...S, chest: [-4, 0, 0], shR: [-152, 10, 12], elR: [-18], handR: { curl: .95, point: 1, thumb: .9 }, shL: [6, 0, 14], elL: [-30] },
  pacoPointFig: { ...S, shR: [-66, 0, 32], elR: [-8], handR: { curl: .95, point: 1, thumb: .9 }, shL: [4, 0, 12], elL: [-26] },
  pacoPointCheese: { ...S, chest: [0, -6, 0], shR: [-58, 0, 52], elR: [-8], handR: { curl: .95, point: 1, thumb: .9 }, shL: [4, 0, 12], elL: [-26] },
  pacoSingA: { ...S, chest: [-3, 0, 0], shL: [-22, -10, 34], elL: [-56], shR: [-22, -10, 34], elR: [-56], handL: { curl: .1, spread: .5 }, handR: { curl: .1, spread: .5 } },
  pacoSingB: { ...S, shL: [-40, 0, 8], elL: [-110], handL: { curl: .3 }, shR: [-28, -10, 40], elR: [-50], handR: { curl: .08, spread: .5 } },
  pacoAsk: { ...S, chest: [-2, 0, 0], shL: [-30, -10, 34], elL: [-84], handL: { curl: .05, spread: .5, thumb: 0 }, shR: [-6, 0, 16], elR: [-36], handR: { curl: .35 } },
  pacoSelf: { ...S, shR: [-38, 0, 8], elR: [-120], wrR: [0, 0, -12], handR: { curl: .15, spread: .3 }, shL: [4, 0, 12], elL: [-24] },   // flat hand on his chest: "me?"
  pacoDanceA: { ...S, spine: [-3, 0, 0], shL: [-20, -10, 30], elL: [-84], handL: { curl: .5 }, shR: [-8, 0, 22], elR: [-46], handR: { curl: .35 } },
  pacoDanceB: { ...S, spine: [-3, 0, 0], shR: [-20, -10, 30], elR: [-84], handR: { curl: .5 }, shL: [-8, 0, 22], elL: [-46], handL: { curl: .35 } },
  pacoThank: { ...S, spine: [6, 0, 0], chest: [4, 0, 0], head: [6, 0, 0], shR: [-38, 0, 8], elR: [-120], wrR: [0, 0, -12], handR: { curl: .15, spread: .3 }, shL: [4, 0, 12], elL: [-24] },
  pacoFinale: { ...S, spine: [-8, 0, 0], chest: [-6, 0, 0], shL: [-160, 0, 30], elL: [-14], shR: [-160, 0, 30], elR: [-14], handL: { curl: .05, spread: .7, thumb: 0 }, handR: { curl: .05, spread: .7, thumb: 0 } },
};
const k = (t, v, d = .45) => ({ t, v, d });
const E = EXPR;

export const ACTORS = {
  milo: {
    who: 'milo', seed: 3, stride: 1.05, headH: HEAD_H.milo,
    path: [{ t: 0, p: [-0.98, -0.58] }, { t: 6.1, p: [-0.98, -0.58] }, { t: 7.1, p: MARK.milo }],
    facing: [k(0, { ry: -128 }), k(6.0, { ry: -128 }), k(7.1, { ry: 52 }, 1.0), k(28.8, { ry: 52 }), k(29.6, { ry: 36 }, .8), k(34.3, { ry: 36 }), k(35.1, { ry: 28 }, .8),
      // full episode only (t > 44.6): open to the camera for the dance, back to Paco for the question, out again for the goodbye
      k(44.6, { ry: 28 }), k(45.6, { ry: 20 }, .9), k(50.6, { ry: 20 }), k(51.5, { ry: 36 }, .8), k(58.4, { ry: 36 }), k(59.1, { ry: 16 }, .7), k(60.6, { ry: 16 }), k(61.6, { ry: 18 }, 1.0)],   // 59 s: Milo's bow is to the audience
    poses: [
      k(0, P.miloTable), k(5.9, P.miloTable), k(6.6, S, .6), k(7.2, P.miloWave, .45), k(8.3, P.miloWave), k(8.9, P.miloListen, .6),
      // 8–28.7 s: the sung dialogue — Milo answers each question of Paco's
      k(10.5, P.miloListen), k(11.2, P.miloSing, .5), k(12.5, P.miloSing), k(13.3, P.miloChest, .6), k(14.2, P.miloChest),
      k(14.9, P.miloLaugh, .45), k(16.2, P.miloLaugh), k(16.9, P.miloListen, .55), k(18.4, P.miloListen), k(19.1, P.miloChest, .5), k(20.4, P.miloChest),
      k(21.0, S, .5), k(22.5, S), k(23.2, P.miloPoint, .45), k(24.3, P.miloPoint), k(24.9, S, .5), k(26.5, S),   // arms down: Paco's close-up stays clear
      k(27.2, P.miloPresent, .5), k(28.5, P.miloPresent), k(29.1, P.miloSing, .5), k(30.9, P.miloSing),
      k(31.35, P.miloPoint, .35), k(32.6, P.miloPoint), k(33.3, P.miloPresent, .35), k(34.5, P.miloPresent),
      k(35.0, P.miloSing, .45), k(DB(17), P.miloSing), k(DB(17) + .4, P.miloSingB, .4), k(DB(18), P.miloSingB), k(DB(18) + .4, P.miloSingC, .4),
      k(DB(19), P.miloSingC), k(DB(19) + .45, P.miloSing, .45), k(42.4, P.miloSing), k(43.1, P.miloFinale, .6), k(44.6, P.miloFinale),
      k(45.3, P.miloDanceA, .5), k(DB(22), P.miloDanceA), k(DB(22) + .35, P.miloDanceB, .35), k(DB(23), P.miloDanceB), k(DB(23) + .35, P.miloDanceA, .35), k(DB(24), P.miloDanceA),
      k(DB(24) + .5, P.miloListen, .5), k(54.9, P.miloListen), k(55.7, P.miloPresent, .5), k(56.8, P.miloPresent), k(57.4, P.miloChest, .5), k(58.4, P.miloChest),
      k(59.1, P.miloBow, .6), k(59.9, P.miloBow), k(60.7, S, .6), k(61.2, S), k(61.7, P.miloWaveR, .45), k(63.6, P.miloWaveR), k(64.3, S, .6), k(66.75, S),
    ],
    faces: [
      k(0, E.neutral), k(6.3, E.happy, .5), k(8.9, E.listening, .4), k(10.6, E.listening), k(11.0, E.happy, .4), k(14.2, E.happy), k(14.6, E.laugh, .3), k(16.2, E.laugh),
      k(16.7, E.listening, .4), k(18.6, E.listening), k(19.0, E.happy, .35), k(20.6, E.happy), k(21.0, E.listening, .35), k(22.7, E.listening), k(23.1, E.happy, .35),
      k(24.6, E.happy), k(25.0, E.listening, .35), k(26.8, E.listening), k(27.2, E.happy, .35), k(31.2, E.happy), k(34.4, E.singing, .4), k(44.6, E.singing), k(45.2, E.happy, .5), k(50.8, E.happy), k(51.4, E.curious, .5), k(54.6, E.curious), k(55.3, E.happy, .4), k(66.75, E.happy),
    ],
    gaze: [k(0, 'table'), k(6.0, 'table'), k(6.5, 'paco', .4), k(19.3, 'paco'), k(19.7, 'cat', .3), k(20.3, 'cat'), k(20.7, 'paco', .35),
      k(27.3, 'paco'), k(27.7, 'cheese', .3), k(28.5, 'cheese'), k(29.0, 'cat', .3), k(29.6, 'cat'), k(30.0, 'paco', .35), k(31.3, 'fig', .3), k(32.4, 'fig'), k(32.9, 'cheese', .3), k(33.9, 'cheese'), k(34.6, 'cam', .4), k(36.3, 'cam'), k(36.7, 'paco', .35), k(38.2, 'paco'), k(38.6, 'cam', .35), k(44.6, 'cam'),
      k(45.2, 'paco', .4), k(47.0, 'paco'), k(47.4, 'cam', .35), k(49.2, 'cam'), k(49.6, 'paco', .35), k(58.6, 'paco'), k(59.0, 'cam', .4), k(66.75, 'cam')],
    fx: [{ t0: 7.2, t1: 8.4, type: 'wave', side: 'L' }, { t0: 11.3, t1: 12.3, type: 'nod' }, { t0: 14.6, t1: 16.2, type: 'laugh' }, { t0: 23.3, t1: 24.2, type: 'nod' }, { t0: 27.4, t1: 28.5, type: 'nod' }, { t0: 61.8, t1: 63.5, type: 'wave', side: 'R' }],
  },
  paco: {
    who: 'paco', seed: 7, stride: .82, headH: HEAD_H.paco,
    path: [{ t: 0, p: [4.0, -2.6] }, { t: 4.4, p: [4.0, -2.6] }, { t: 8.8, p: MARK.paco }, { t: 28.4, p: MARK.paco }, { t: 29.3, p: [0.42, 0.42] }, { t: 50, p: [0.42, 0.42] }],
    facing: [k(0, { ry: -52 }), k(8.6, { ry: -52 }), k(9.4, { ry: -78 }, .8), k(28.4, { ry: -78 }), k(29.3, { ry: -44 }, .8), k(34.3, { ry: -44 }), k(35.1, { ry: -38 }, .8),
      k(44.6, { ry: -38 }), k(45.6, { ry: -24 }, .9), k(50.4, { ry: -24 }), k(51.3, { ry: -46 }, .9), k(58.5, { ry: -46 }), k(59.2, { ry: -18 }, .7), k(61.6, { ry: -20 })],   // 59 s: both thank the audience
    poses: [
      k(0, S), k(8.5, S), k(9.2, P.pacoAsk, .5), k(10.3, P.pacoAsk), k(10.9, P.pacoAmused, .5), k(12.2, P.pacoAmused), k(12.7, P.pacoConfident, .4), k(13.9, P.pacoConfident),
      k(14.55, P.pacoPointTable, .4), k(16.0, P.pacoPointTable), k(16.8, P.pacoPointFig, .45), k(18.3, P.pacoPointFig), k(18.9, P.pacoAmused, .5), k(20.3, P.pacoAmused),
      k(20.9, P.pacoSelf, .4), k(22.4, P.pacoSelf), k(22.9, P.pacoSurprised, .35), k(24.0, P.pacoSurprised), k(24.6, P.pacoAsk, .4), k(26.4, P.pacoAsk),
      k(27.0, P.pacoAmused, .5), k(28.2, P.pacoAmused), k(28.8, P.pacoSingA, .4), k(29.9, P.pacoSingA),
      k(30.25, P.pacoPointFig, .3), k(31.3, P.pacoPointFig), k(31.8, S, .45), k(32.55, P.pacoPointCheese, .3), k(33.3, P.pacoPointCheese),
      k(34.0, S, .5), k(34.9, P.pacoSingA, .45), k(DB(17), P.pacoSingA), k(DB(17) + .4, P.pacoSingB, .4), k(DB(18) + .2, P.pacoSingB),
      k(DB(18) + .6, P.pacoConfident, .4), k(DB(19), P.pacoConfident), k(DB(19) + .45, P.pacoSingA, .45), k(42.4, P.pacoSingA), k(43.1, P.pacoFinale, .6), k(44.6, P.pacoFinale),
      k(45.3, P.pacoDanceA, .5), k(DB(22), P.pacoDanceA), k(DB(22) + .35, P.pacoDanceB, .35), k(DB(23), P.pacoDanceB), k(DB(23) + .35, P.pacoDanceA, .35), k(DB(24), P.pacoDanceA),
      k(DB(24) + .6, POSES.pacoThink, .6), k(52.6, POSES.pacoThink), k(53.3, POSES.pacoShrug, .45), k(54.7, POSES.pacoShrug), k(55.4, S, .5), k(56.0, P.pacoSurprised, .3), k(56.9, P.pacoSurprised),
      k(57.5, P.pacoThank, .45), k(59.6, P.pacoThank), k(60.3, S, .6), k(61.2, S), k(61.7, POSES.pacoHello, .45), k(63.6, POSES.pacoHello), k(64.3, S, .6), k(66.75, S),
    ],
    faces: [
      k(0, E.curious), k(8.9, E.curious), k(10.6, E.curious), k(11.2, E.happy, .4), k(14.1, E.happy), k(14.5, E.curious, .3), k(16.3, E.curious), k(18.6, E.curious),
      k(19.0, E.happy, .35), k(20.5, E.happy), k(20.9, E.curious, .3), k(22.6, E.curious), k(23.0, E.surprised, .3), k(24.0, E.surprised), k(24.4, E.curious, .35),
      k(26.6, E.curious), k(27.0, E.happy, .35), k(28.3, E.happy), k(28.8, E.happy, .3), k(34.3, E.happy), k(34.8, E.singing, .4), k(44.6, E.singing), k(45.2, E.happy, .5), k(50.8, E.happy), k(51.5, E.curious, .5), k(54.6, E.curious), k(56.0, E.surprised, .3), k(56.8, E.surprised), k(57.4, E.happy, .4), k(66.75, E.happy),
    ],
    gaze: [k(0, 'milo'), k(8.4, 'milo'), k(14.3, 'milo'), k(14.6, 'table', .3), k(16.3, 'table'), k(16.7, 'milo', .35), k(19.4, 'milo'), k(19.8, 'cat', .3), k(20.4, 'cat'), k(20.8, 'milo', .35), k(23.3, 'milo'), k(23.7, 'fig', .3), k(24.3, 'fig'),
      k(24.7, 'table', .3), k(26.4, 'table'), k(26.8, 'milo', .3), k(27.4, 'milo'), k(27.8, 'cheese', .3), k(28.5, 'cheese'), k(28.9, 'cat', .3), k(29.9, 'cat'), k(30.2, 'fig', .25), k(31.2, 'fig'), k(31.5, 'milo', .3), k(32.5, 'cheese', .25), k(33.2, 'cheese'), k(33.6, 'milo', .3), k(34.4, 'milo'), k(34.8, 'cam', .4), k(36.3, 'cam'), k(36.7, 'milo', .35), k(38.2, 'milo'), k(38.6, 'cam', .35), k(44.6, 'cam'),
      k(45.2, 'milo', .4), k(47.0, 'milo'), k(47.4, 'cam', .35), k(49.2, 'cam'), k(49.6, 'milo', .35), k(50.9, 'milo'), k(51.3, 'sky', .4), k(52.5, 'sky'), k(52.9, 'milo', .35), k(58.6, 'milo'), k(59.1, 'cam', .4), k(66.75, 'cam')],
    fx: [{ t0: 12.3, t1: 13.4, type: 'nod' }, { t0: 57.6, t1: 58.5, type: 'nod' }, { t0: 61.8, t1: 63.5, type: 'wave', side: 'L' }],
  },
};

// groove amount per character (0 = still, 1 = full dance), interpolated
export const GROOVE = {
  milo: [[0, 0], [8.4, 0], [9.2, .15], [14.0, .15], [14.6, .1], [16.4, .1], [17.0, .15], [28.4, .15], [29.0, .3], [34.2, .3], [34.9, .85], [42.5, .85], [43.5, .3], [44.6, .3], [45.4, .9], [50.4, .9], [51.2, .15], [54.4, .15], [55.0, .1], [60.8, .1], [61.6, .3], [64.0, .3], [65.0, 0], [66.75, 0]],
  paco: [[0, 0], [9.0, 0], [12.5, .12], [14.0, .12], [14.4, 0], [28.4, 0], [29.0, .3], [34.2, .3], [34.9, .9], [42.5, .9], [43.5, .3], [44.6, .3], [45.4, .95], [50.2, .95], [51.0, 0], [60.8, 0], [61.6, .3], [64.0, .3], [65.0, 0], [66.75, 0]],
};

// props: vocabulary objects
export const PROPS = {
  cat: { in: 19.3, out: 34.9, at: [-0.56, 0.78, 0.95], bump: 28.72 },   // gato → gatto
  fig: { in: 23.3, out: 34.9, at: [0.0, 0.78, 1.05], bump: 30.38 },       // ratón → topo
  cheese: { rise: 27.38, out: 34.9, home: [-1.75, .78, -1.18], at: [0.56, .88, 0.95], bump: 32.44 },   // queso → formaggio: rises from the café table
  hands: { in: 54.62, out: 59.4, at: [0.0, 0.78, 1.0], size: 1.3 },   // amigo → amico: a handshake on a plinth, in front of the pair (where the figurine stood)
};
export const CARDS = [
  { es: 'gato', it: 'gatto', t_es: 17.84, t_it: 19.3, t1: 21.0, obj: 'cat' },
  { es: 'ratón', it: 'topo', t_es: 21.86, t_it: 23.3, t1: 25.2, obj: 'fig' },
  { es: 'queso', it: 'formaggio', t_es: 26.06, t_it: 27.38, t1: 28.6, obj: 'cheese' },
  { es: 'amigo', it: 'amico', t_es: 54.0, t_it: 55.86, t1: 59.2, obj: 'hands' },
];
export const TITLE = { t0: 1.0, t1: 5.6 };
// end: the words of the episode, then a fade on the last second (the track is silent from ~63.5 s)
export const RECAP = { t0: 63.2, words: [['ratón', 'topo'], ['queso', 'formaggio'], ['amigo', 'amico']], fade: [65.9, 66.75] };

// shots: [t0, t1, name] — camera functions live in main.js (they read live positions)
export const SHOTS = [
  [0, DB(2), 'crane'], [DB(2), 8.63, 'arrive'],
  // the sung dialogue: a cut on each question and each answer (Paco's questions in singles, Milo's answers with the object in a two-shot)
  [8.63, 10.4, 'pacoClose'], [10.4, 14.0, 'miloMed'], [14.0, 16.4, 'twoTable'], [16.4, 18.44, 'pacoQ2'], [18.44, 20.42, 'twoGatto'],
  [20.42, 22.46, 'pacoQ3'], [22.46, 24.4, 'twoTopo'], [24.4, 26.56, 'pacoQ4'], [26.56, 28.7, 'twoFormaggio'],
  // refrain: the three objects in a row
  [28.7, 31.48, 'lineupA'], [31.48, DB(16), 'lineupB'], [DB(16), DB(19), 'arc'], [DB(19), PREVIEW_END, 'pullback'],
  // full episode only
  [PREVIEW_END, DB(23), 'danceWide'], [DB(23), DB(24), 'danceLow'], [DB(24), 54.6, 'pacoAsk'], [54.6, 56.6, 'twoAnswer'], [56.6, 58.6, 'pacoThanks'], [58.6, DB(29), 'bowWide'], [DB(29), 99, 'finale'],
  // (vertical frame: a side-by-side two-shot of the pair needs ~1.6 m of width, so two-shots here are full shots)
];
