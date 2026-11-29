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
  pacoFinale: { ...S, spine: [-8, 0, 0], chest: [-6, 0, 0], shL: [-160, 0, 30], elL: [-14], shR: [-160, 0, 30], elR: [-14], handL: { curl: .05, spread: .7, thumb: 0 }, handR: { curl: .05, spread: .7, thumb: 0 } },
};
const k = (t, v, d = .45) => ({ t, v, d });
const E = EXPR;

export const ACTORS = {
  milo: {
    who: 'milo', seed: 3, stride: 1.05, headH: HEAD_H.milo,
    path: [{ t: 0, p: [-0.98, -0.58] }, { t: 6.1, p: [-0.98, -0.58] }, { t: 7.1, p: MARK.milo }],
    facing: [k(0, { ry: -128 }), k(6.0, { ry: -128 }), k(7.1, { ry: 52 }, 1.0), k(34.3, { ry: 52 }), k(35.1, { ry: 28 }, .8)],
    poses: [
      k(0, P.miloTable), k(5.9, P.miloTable), k(6.6, S, .6), k(7.2, P.miloWave, .45), k(8.3, P.miloWave), k(8.9, P.miloSing, .6),
      k(10.9, P.miloSing), k(11.6, P.miloChest, .6), k(12.9, P.miloChest), k(13.6, P.miloSing, .6), k(14.4, P.miloSing),
      k(14.9, P.miloLaugh, .45), k(16.3, P.miloLaugh), k(17.0, P.miloInvite, .6), k(19.0, P.miloInvite), k(19.7, P.miloSing, .6),
      k(21.0, P.miloSing), k(21.7, P.miloListen, .6), k(24.5, P.miloListen), k(25.2, P.miloEncourage, .6), k(28.0, P.miloEncourage),
      k(28.7, S, .5), k(31.35, P.miloPoint, .35), k(32.6, P.miloPoint), k(33.3, P.miloPresent, .35), k(34.5, P.miloPresent),
      k(35.0, P.miloSing, .45), k(DB(17), P.miloSing), k(DB(17) + .4, P.miloSingB, .4), k(DB(18), P.miloSingB), k(DB(18) + .4, P.miloSingC, .4),
      k(DB(19), P.miloSingC), k(DB(19) + .45, P.miloSing, .45), k(42.4, P.miloSing), k(43.1, P.miloFinale, .6), k(50, P.miloFinale),
    ],
    faces: [
      k(0, E.neutral), k(6.3, E.happy, .5), k(8.6, E.singing, .4), k(14.2, E.singing), k(14.6, E.laugh, .3), k(16.3, E.laugh), k(16.9, E.singing, .4),
      k(21.0, E.singing), k(21.6, E.listening, .5), k(25.0, E.happy, .5), k(28.4, E.happy), k(31.2, E.happy), k(34.4, E.singing, .4), k(50, E.singing),
    ],
    gaze: [k(0, 'table'), k(6.0, 'table'), k(6.5, 'paco', .4), k(9.4, 'paco'), k(9.8, 'sky', .5), k(11.4, 'sky'), k(11.9, 'paco', .4),
      // 16.63–21.13 the camera stands at Paco's height (his eye-line), so Milo sings his invitation into the lens; back on Paco before the cut
      k(16.63, 'paco'), k(17.1, 'cam', .45), k(20.6, 'cam'), k(21.1, 'paco', .45), k(30.0, 'paco'), k(31.3, 'fig', .3), k(32.4, 'fig'), k(32.9, 'cheese', .3), k(33.9, 'cheese'), k(34.6, 'cam', .4), k(36.3, 'cam'), k(36.7, 'paco', .35), k(38.2, 'paco'), k(38.6, 'cam', .35), k(50, 'cam')],
    fx: [{ t0: 7.2, t1: 8.4, type: 'wave', side: 'L' }, { t0: 14.6, t1: 16.2, type: 'laugh' }, { t0: 18.2, t1: 19.0, type: 'beckon', side: 'L' }, { t0: 22.4, t1: 23.6, type: 'nod' }, { t0: 26.0, t1: 27.2, type: 'nod' }],
  },
  paco: {
    who: 'paco', seed: 7, stride: .82, headH: HEAD_H.paco,
    path: [{ t: 0, p: [4.0, -2.6] }, { t: 4.4, p: [4.0, -2.6] }, { t: 8.8, p: MARK.paco }, { t: 28.4, p: MARK.paco }, { t: 29.3, p: [0.42, 0.42] }, { t: 50, p: [0.42, 0.42] }],
    facing: [k(0, { ry: -52 }), k(8.6, { ry: -52 }), k(9.4, { ry: -78 }, .8), k(28.4, { ry: -78 }), k(29.3, { ry: -58 }, .8), k(34.3, { ry: -58 }), k(35.1, { ry: -38 }, .8)],
    poses: [
      k(0, S), k(9.0, S), k(9.4, P.pacoSurprised, .35), k(10.6, P.pacoSurprised), k(11.3, P.pacoAmused, .6), k(14.1, P.pacoAmused),
      k(14.55, P.pacoPointTable, .4), k(16.2, P.pacoPointTable), k(16.9, P.pacoShy, .6), k(21.0, P.pacoShy), k(21.5, P.pacoTimid, .5),
      k(24.0, P.pacoTimid), k(24.6, P.pacoConfident, .55), k(28.2, P.pacoConfident), k(28.8, P.pacoAnnounce, .45), k(29.9, P.pacoAnnounce),
      k(30.25, P.pacoPointFig, .3), k(31.3, P.pacoPointFig), k(31.8, S, .45), k(32.55, P.pacoPointCheese, .3), k(33.3, P.pacoPointCheese),
      k(34.0, S, .5), k(34.9, P.pacoSingA, .45), k(DB(17), P.pacoSingA), k(DB(17) + .4, P.pacoSingB, .4), k(DB(18) + .2, P.pacoSingB),
      k(DB(18) + .6, P.pacoConfident, .4), k(DB(19), P.pacoConfident), k(DB(19) + .45, P.pacoSingA, .45), k(42.4, P.pacoSingA), k(43.1, P.pacoFinale, .6), k(50, P.pacoFinale),
    ],
    faces: [
      k(0, E.curious), k(8.9, E.curious), k(9.3, E.surprised, .3), k(10.7, E.surprised), k(11.3, E.happy, .5), k(14.1, E.happy),
      k(14.5, E.curious, .3), k(16.5, E.curious), k(17.0, E.worried, .5), k(21.0, E.worried), k(21.5, { ...E.singing, lid: { up: .35, lo: .2 }, brow: { up: .55, ang: -10 } }, .5),
      k(24.0, { ...E.singing, lid: { up: .35, lo: .2 }, brow: { up: .55, ang: -10 } }), k(24.6, E.singing, .5), k(28.3, E.singing), k(28.8, E.happy, .3), k(34.3, E.happy), k(34.8, E.singing, .4), k(50, E.singing),
    ],
    gaze: [k(0, 'milo'), k(8.4, 'milo'), k(14.3, 'milo'), k(14.6, 'table', .3), k(16.3, 'table'), k(16.7, 'milo', .35), k(21.0, 'milo'), k(21.4, 'down', .4), k(23.6, 'down'),
      k(24.3, 'milo', .4), k(29.9, 'milo'), k(30.2, 'fig', .25), k(31.2, 'fig'), k(31.5, 'milo', .3), k(32.5, 'cheese', .25), k(33.2, 'cheese'), k(33.6, 'milo', .3), k(34.4, 'milo'), k(34.8, 'cam', .4), k(36.3, 'cam'), k(36.7, 'milo', .35), k(38.2, 'milo'), k(38.6, 'cam', .35), k(50, 'cam')],
    fx: [{ t0: 11.4, t1: 13.0, type: 'nod' }, { t0: 26.2, t1: 27.6, type: 'nod' }],
  },
};

// groove amount per character (0 = still, 1 = full dance), interpolated
export const GROOVE = {
  milo: [[0, 0], [8.4, 0], [9.2, .35], [14.0, .35], [14.6, .1], [16.4, .1], [17.0, .4], [21.0, .4], [21.6, .15], [28.0, .2], [29.0, .3], [34.2, .3], [34.9, .85], [42.5, .85], [43.5, .3], [50, .3]],
  paco: [[0, 0], [9.0, 0], [11.5, .15], [14.0, .15], [14.4, 0], [21.2, 0], [22.5, .2], [24.4, .45], [28.0, .45], [29.0, .3], [34.2, .3], [34.9, .9], [42.5, .9], [43.5, .3], [50, .3]],
};

// props: vocabulary objects
export const PROPS = {
  fig: { in: 30.0, out: 34.9, at: [0.0, 0.78, 1.0], to: [-0.45, 1.05, 0.85], move: 32.35 },
  cheese: { rise: 32.46, out: 34.9, home: [-1.75, .78, -1.18], at: [0.12, .9, 0.95] },
};
export const CARDS = [
  { es: 'ratón', it: 'topo', t_es: 30.0, t_it: 31.38, t1: 32.4, obj: 'fig' },
  { es: 'queso', it: 'formaggio', t_es: 32.46, t_it: 33.32, t1: 34.6, obj: 'cheese' },
];
export const TITLE = { t0: 1.0, t1: 5.6 };

// shots: [t0, t1, name] — camera functions live in main.js (they read live positions)
export const SHOTS = [
  [0, DB(2), 'crane'], [DB(2), 8.63, 'arrive'], [8.63, DB(5), 'miloMed'], [DB(5), DB(6), 'pacoClose'], [DB(6), 16.63, 'twoTable'],
  [16.63, 21.13, 'otsMilo'], [21.13, DB(11), 'pacoTry'], [DB(11), DB(13), 'twoEncourage'], [DB(13), DB(15), 'vocabFig'],
  [DB(15), DB(16), 'vocabCheese'], [DB(16), DB(19), 'arc'], [DB(19), 99, 'pullback'],
];
