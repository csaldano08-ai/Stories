// Episode 02 — Aprende Italiano (61.056 s). Single source for acting, props, cameras and HUD;
// words live in lyrics_timeline.json, the beat list in audio/ep02/analysis/beats.json (103.4 BPM with drift:
// the groove follows the measured beats through ctx.btAt, not a fixed grid).
// Cast (series naming): paco = grey mouse, yellow — asks in Spanish; milo = orange cat, green — answers in Italian.
import { POSES } from '../../assets/characters/rigs/poses.js';
import { EXPR } from '../../assets/characters/expressions/expressions.js';

export const FPS = 30, DUR = 61.056, BEAT_DROP = 17.415;   // first rap beat cut (measured beat)
export const MARK = { milo: [-0.42, -0.08], paco: [0.42, 0.22] };
export const MARK2 = { milo: [-1.15, 0.12], paco: [-0.28, 0.5] };   // at the gelato cart, from 37.4 s
export const HEAD_H = { milo: 1.76, paco: 1.48 };

const S = POSES.stand;
const P = {
  // —— Milo (cat): relaxed rapper, holds and shows each food with the LEFT hand ——
  miloIdleCart: { ...S, spine: [4, 8, 0], head: [6, 10, 0], shL: [-26, 0, 6], elL: [-66], shR: [2, 0, 10], elR: [-18], handL: { curl: .5 } },
  miloChat: { ...S, chest: [-3, 0, 0], shL: [-30, -14, 38], elL: [-46], handL: { curl: .15, spread: .4 }, shR: [0, 0, 12], elR: [-26] },
  miloListen: { ...S, spine: [3, 4, 0], shL: [-22, 0, 6], elL: [-72], shR: [-22, 0, 6], elR: [-72], handL: { curl: .55 }, handR: { curl: .55 } },
  miloReady: { ...S, spine: [-5, 0, 0], chest: [-4, 0, 0], shL: [-38, 0, 10], elL: [-100], handL: { curl: .6 }, shR: [-38, 0, 10], elR: [-100], handR: { curl: .6 } },   // "¡Pues escucha!" anticipation
  miloRapA: { ...S, spine: [-3, 0, 0], chest: [-3, 4, 0], shL: [-18, 0, 14], elL: [-58], handL: { curl: .4 }, shR: [-34, -18, 30], elR: [-64], handR: { curl: .2, spread: .4 } },
  miloRapB: { ...S, spine: [-3, 0, 0], chest: [-3, -4, 0], shR: [-18, 0, 14], elR: [-58], handR: { curl: .4 }, shL: [-34, -18, 30], elL: [-64], handL: { curl: .2, spread: .4 } },
  miloHold: { ...S, chest: [-4, 2, 0], shL: [-32, -8, 12], elL: [-74], wrL: [-15, 0, 0], handL: { curl: .52, spread: .15, thumb: .5 }, shR: [-8, 0, 14], elR: [-30], handR: { curl: .35 } },   // prop at chest height
  miloShow: { ...S, chest: [-3, 8, 0], shL: [-42, -22, 14], elL: [-48], wrL: [-15, 0, 0], handL: { curl: .52, spread: .15, thumb: .5 }, shR: [-6, 0, 12], elR: [-26], handR: { curl: .35 } },   // arm out: shows it to Paco / the lens
  miloBeckon: { ...S, chest: [0, 10, 0], shL: [-44, -32, 20], elL: [-42], wrL: [-12, 0, 0], handL: { curl: .25, spread: .4, thumb: .3 }, shR: [0, 0, 12], elR: [-24] },   // open hand toward the stall: the catch
  miloOrder: { ...S, spine: [-6, -6, 0], chest: [-5, -4, 0], shL: [-72, -12, 12], elL: [-58], wrL: [-15, 0, 0], handL: { curl: .52, spread: .15, thumb: .5 }, shR: [-20, 0, 12], elR: [-48], handR: { curl: .2, spread: .4 } },   // cone raised: "Vorrei un gelato"
  miloWag: { ...S, spine: [-4, 0, 0], chest: [-4, 0, 0], shL: [-32, -8, 12], elL: [-76], wrL: [-15, 0, 0], handL: { curl: .52, thumb: .5 }, shR: [-64, -10, 8], elR: [-78], handR: { curl: .9, point: 1, thumb: .8 } },   // "¡Non ci pensare!" index up
  miloDanceA: { ...S, spine: [-4, 0, 0], shL: [-28, -12, 36], elL: [-80], handL: { curl: .45 }, shR: [-6, 0, 24], elR: [-40], handR: { curl: .3 } },
  miloDanceB: { ...S, spine: [-4, 0, 0], shR: [-28, -12, 36], elR: [-80], handR: { curl: .45 }, shL: [-6, 0, 24], elL: [-40], handL: { curl: .3 } },
  miloWaveR: { ...S, chest: [-3, 0, 0], shR: [-32, 0, 70], elR: [-78], handR: { curl: .05, spread: .4, thumb: 0 }, shL: [4, 0, 10], elL: [-20] },
  // —— Paco (mouse): vivacious, asks, reacts ——
  pacoAsk: { ...S, chest: [-2, 0, 0], shL: [-30, -10, 34], elL: [-84], handL: { curl: .05, spread: .5, thumb: 0 }, shR: [-6, 0, 16], elR: [-36], handR: { curl: .35 } },
  pacoBelly: { ...S, spine: [-5, 0, 0], chest: [-4, 0, 0], shL: [-32, 0, 8], elL: [-112], handL: { curl: .5 }, shR: [-32, 0, 8], elR: [-112], handR: { curl: .5 } },   // "¡Muchísima!" hands on the belly
  pacoRapA: { ...S, chest: [-3, 4, 0], shR: [-16, 0, 12], elR: [-52], handR: { curl: .4 }, shL: [-30, -16, 28], elL: [-60], handL: { curl: .2, spread: .4 } },
  pacoRapB: { ...S, chest: [-3, -4, 0], shL: [-16, 0, 12], elL: [-52], handL: { curl: .4 }, shR: [-30, -16, 28], elR: [-60], handR: { curl: .2, spread: .4 } },
  pacoPointStall: { ...S, chest: [0, -12, 0], shR: [-54, -36, 10], elR: [-10], handR: { curl: .95, point: 1, thumb: .9 }, shL: [0, 0, 14], elL: [-30] },   // points right, at the stall
  pacoThirst: { ...S, spine: [2, 0, 0], head: [6, 0, 6], shR: [-66, 0, 6], elR: [-136], wrR: [10, 0, 0], handR: { curl: .6 }, shL: [-6, 0, 14], elL: [-34] },   // hand at the throat: "tengo sed"
  pacoWow: { ...S, spine: [-6, 0, 0], chest: [-5, 0, 0], shL: [-22, 0, 26], elL: [-62], shR: [-22, 0, 26], elR: [-62], handL: { curl: .02, spread: .7, thumb: 0 }, handR: { curl: .02, spread: .7, thumb: 0 } },
  pacoProud: { ...S, spine: [-6, 0, 0], chest: [-5, 0, 0], shL: [-36, -20, 56], elL: [-30], shR: [-36, -20, 56], elR: [-30], handL: { curl: .04, spread: .7, thumb: 0 }, handR: { curl: .04, spread: .7, thumb: 0 } },
  pacoSly: { ...S, spine: [3, 6, 0], head: [2, -6, 8], shR: [-58, -26, 10], elR: [-18], handR: { curl: .95, point: 1, thumb: .9 }, shL: [-14, 0, 8], elL: [-84], handL: { curl: .6 } },   // sly point at Milo: "¿y tú me lo vas a pagar?"
  pacoDanceA: { ...S, spine: [-3, 0, 0], shL: [-20, -10, 30], elL: [-84], handL: { curl: .5 }, shR: [-8, 0, 22], elR: [-46], handR: { curl: .35 } },
  pacoDanceB: { ...S, spine: [-3, 0, 0], shR: [-20, -10, 30], elR: [-84], handR: { curl: .5 }, shL: [-8, 0, 22], elL: [-46], handL: { curl: .35 } },
};
const k = (t, v, d = .45) => ({ t, v, d });
const E = EXPR;
// singing face with a CLOSED keyed mouth: during words the lip-sync opens it from the vocal stem, and the moment
// a character is not the singer his mouth stays shut (episode-2 brief §6 — in ep01 the keyed open mouth leaked)
const SG = { ...E.singing, mouth: { open: 0, smile: .4, teeth: 0 } };
const LI = E.listening;

export const ACTORS = {
  milo: {
    who: 'milo', seed: 3, stride: 1.05, headH: HEAD_H.milo,
    path: [{ t: 0, p: MARK.milo }, { t: 36.5, p: MARK.milo }, { t: 37.5, p: MARK2.milo }],
    facing: [k(0, { ry: 38 }), k(9.3, { ry: 38 }), k(9.8, { ry: 52 }, .6),
      // short turns toward the stall (right) for each catch, back to Paco while singing
      k(18.9, { ry: 52 }), k(19.45, { ry: 24 }, .5), k(20.9, { ry: 24 }), k(21.45, { ry: 52 }, .55),
      k(22.45, { ry: 52 }), k(22.85, { ry: 84 }, .4), k(23.25, { ry: 84 }), k(23.8, { ry: 24 }, .5), k(25.0, { ry: 24 }), k(25.5, { ry: 52 }, .5),
      k(26.95, { ry: 52 }), k(27.35, { ry: 84 }, .4), k(27.75, { ry: 84 }), k(28.3, { ry: 24 }, .5), k(29.4, { ry: 24 }), k(29.9, { ry: 52 }, .5),
      k(30.5, { ry: 52 }), k(30.9, { ry: 80 }, .4), k(31.3, { ry: 80 }), k(31.85, { ry: 24 }, .5), k(32.5, { ry: 24 }), k(33.0, { ry: 52 }, .5),
      k(33.75, { ry: 52 }), k(34.15, { ry: 84 }, .4), k(34.55, { ry: 84 }), k(35.1, { ry: 24 }, .5), k(36.3, { ry: 24 }),
      // to the cart for the gelato and the ending
      k(37.5, { ry: -34 }, 1.0), k(52.6, { ry: -34 }), k(53.4, { ry: -12 }, .8)],
    poses: [
      k(0, P.miloIdleCart), k(9.4, P.miloIdleCart), k(10.0, S, .6), k(12.3, S),
      k(12.8, P.miloChat, .4), k(14.1, P.miloChat), k(14.6, P.miloRapA, .5), k(15.9, P.miloRapA),
      k(16.3, P.miloReady, .35), k(17.1, P.miloReady), k(17.55, P.miloRapB, .35),
      // pane (pops straight into the hand)
      k(18.8, P.miloRapB), k(19.1, P.miloHold, .3), k(19.9, P.miloHold), k(20.3, P.miloShow, .4), k(20.95, P.miloShow), k(21.4, P.miloRapA, .5),
      // latte
      k(22.4, P.miloRapA), k(22.75, P.miloBeckon, .35), k(23.1, P.miloHold, .35), k(24.0, P.miloHold), k(24.4, P.miloShow, .4), k(25.05, P.miloShow), k(25.5, P.miloRapB, .5),
      // mela ("la osserva e la mostra")
      k(27.25, P.miloRapB), k(27.55, P.miloBeckon, .3), k(27.9, P.miloHold, .35), k(28.5, P.miloHold), k(28.9, P.miloShow, .4), k(29.45, P.miloShow), k(29.9, P.miloRapA, .5),
      // acqua
      k(30.8, P.miloRapA), k(31.1, P.miloBeckon, .3), k(31.45, P.miloHold, .35), k(31.95, P.miloHold), k(32.3, P.miloShow, .35), k(32.6, P.miloShow), k(33.0, P.miloRapB, .5),
      // fragola
      k(34.05, P.miloRapB), k(34.35, P.miloBeckon, .3), k(34.7, P.miloHold, .35), k(35.3, P.miloHold), k(35.7, P.miloShow, .4), k(36.3, P.miloShow), k(36.7, P.miloRapA, .5),
      // gelato at the cart
      k(37.3, P.miloRapA), k(37.6, P.miloBeckon, .3), k(37.95, P.miloHold, .35), k(38.6, P.miloHold), k(38.95, P.miloShow, .4), k(39.5, P.miloShow), k(40.0, P.miloHold, .5),
      k(40.8, P.miloHold), k(41.2, P.miloOrder, .5), k(42.7, P.miloOrder), k(43.2, P.miloHold, .5), k(44.0, P.miloHold),
      k(44.45, P.miloWag, .4), k(45.6, P.miloWag), k(46.2, P.miloDanceA, .6),
      k(47.5, P.miloDanceA), k(47.9, P.miloDanceB, .4), k(49.3, P.miloDanceB), k(49.7, P.miloDanceA, .4), k(51.1, P.miloDanceA), k(51.5, P.miloDanceB, .4), k(52.9, P.miloDanceB),
      k(53.5, P.miloWaveR, .5), k(55.6, P.miloWaveR), k(56.4, S, .7), k(61.1, S),
    ],
    faces: [
      k(0, E.happy), k(9.6, LI, .4), k(12.3, LI), k(12.7, SG, .35), k(14.3, SG),
      k(14.7, E.laugh, .3), k(15.9, E.laugh), k(16.25, E.determined, .3), k(17.3, E.determined),
      k(17.55, LI, .3), k(18.75, LI), k(19.0, SG, .25), k(20.8, SG),   // q1 listen, a1 sing — and so on, per measured line
      k(21.15, LI, .3), k(22.75, LI), k(22.95, SG, .2), k(25.2, SG),
      k(25.4, LI, .3), k(27.2, LI), k(27.45, SG, .25), k(29.6, SG),
      k(29.75, LI, .3), k(30.9, LI), k(31.0, SG, .2), k(32.7, SG),
      k(32.85, LI, .3), k(34.1, LI), k(34.25, SG, .2), k(36.4, SG),
      k(36.6, LI, .3), k(37.35, LI), k(37.5, SG, .2), k(39.3, SG),
      k(39.45, LI, .3), k(40.6, LI), k(40.8, SG, .25), k(42.85, SG),
      k(43.0, E.happy, .3), k(43.95, E.happy), k(44.1, E.laugh, .2), k(44.55, E.laugh), k(44.7, SG, .2), k(45.6, SG),
      k(46.1, E.happy, .5), k(61.1, E.happy),
    ],
    // listening face while Paco sings (strict: the non-singer never mouths — the mouth is driven only by sing[],
    // but the face also drops to "listening" so he visibly listens)
    gaze: [k(0, 'cart'), k(9.2, 'cart'), k(9.7, 'paco', .4),
      k(19.0, 'paco'), k(19.35, 'grip', .3), k(20.1, 'grip'), k(20.5, 'cam', .3), k(21.0, 'cam'), k(21.35, 'paco', .3),
      k(22.9, 'paco'), k(23.2, 'grip', .25), k(23.9, 'grip'), k(24.5, 'paco', .3),
      k(27.5, 'paco'), k(27.95, 'grip', .25), k(28.75, 'grip'), k(29.1, 'cam', .3), k(29.5, 'cam'), k(29.9, 'paco', .3),
      k(31.2, 'paco'), k(31.55, 'grip', .25), k(32.1, 'grip'), k(32.45, 'cam', .3), k(32.9, 'cam'), k(33.3, 'paco', .3),
      k(34.4, 'paco'), k(34.8, 'grip', .25), k(35.4, 'grip'), k(35.8, 'paco', .3),
      k(37.7, 'paco'), k(38.05, 'grip', .25), k(38.7, 'grip'), k(39.1, 'paco', .3),
      k(41.1, 'paco'), k(41.5, 'grip', .3), k(42.2, 'grip'), k(42.7, 'paco', .3),
      k(44.3, 'paco'), k(46.3, 'paco'), k(46.8, 'cam', .4), k(49.0, 'cam'), k(49.5, 'paco', .4), k(50.6, 'paco'), k(51.1, 'cam', .4), k(61.1, 'cam')],
    fx: [{ t0: 12.9, t1: 13.9, type: 'nod' }, { t0: 44.0, t1: 44.7, type: 'laugh' }, { t0: 44.7, t1: 45.55, type: 'wave', side: 'R' }, { t0: 53.6, t1: 55.4, type: 'wave', side: 'R' }],
  },
  paco: {
    who: 'paco', seed: 7, stride: .82, headH: HEAD_H.paco,
    path: [{ t: 0, p: [4.5, -2.6] }, { t: 4.6, p: [4.5, -2.6] }, { t: 6.6, p: [3.2, -0.2] }, { t: 9.2, p: MARK.paco }, { t: 36.6, p: MARK.paco }, { t: 37.7, p: MARK2.paco }],   // in FRONT of the stall
    facing: [k(0, { ry: -38 }), k(9.2, { ry: -38 }), k(9.9, { ry: -62 }, .7),
      k(19.2, { ry: -62 }), k(19.8, { ry: -78 }, .5), k(21.1, { ry: -78 }), k(21.6, { ry: -58 }, .5),   // watches Milo's bread
      k(25.0, { ry: -58 }), k(25.6, { ry: -16 }, .5), k(26.9, { ry: -16 }), k(27.6, { ry: -62 }, .5),   // half-turn: points at the stall (+x)
      k(32.55, { ry: -62 }), k(33.2, { ry: -16 }, .5), k(34.1, { ry: -16 }), k(34.7, { ry: -62 }, .5),  // half-turn: discovers the strawberries
      k(36.6, { ry: -62 }), k(37.7, { ry: -36 }, 1.0), k(42.9, { ry: -36 }), k(43.3, { ry: -52 }, .4),  // sly: toward Milo
      k(45.9, { ry: -52 }), k(46.5, { ry: -24 }, .6), k(52.6, { ry: -24 }), k(53.4, { ry: -8 }, .8)],
    poses: [
      k(0, S), k(8.9, S), k(9.5, P.pacoAsk, .45), k(10.9, P.pacoAsk), k(11.5, S, .5), k(12.3, S),
      k(14.3, S), k(14.7, P.pacoBelly, .4), k(15.6, P.pacoBelly), k(16.2, P.pacoRapA, .5),
      k(18.6, P.pacoRapA), k(19.2, P.pacoWow, .45), k(20.6, P.pacoWow), k(21.1, P.pacoRapB, .45),   // q1 then reacts to the bread
      k(22.6, P.pacoRapB), k(23.2, P.pacoRapA, .5), k(24.9, P.pacoRapA),
      k(25.4, P.pacoPointStall, .4), k(26.8, P.pacoPointStall), k(27.4, P.pacoRapB, .5),             // "¿y si quiero una manzana?" points
      k(29.3, P.pacoRapB), k(29.7, P.pacoThirst, .4), k(30.9, P.pacoThirst), k(31.4, P.pacoRapA, .5),// thirst gesture on "tengo sed"
      k(32.5, P.pacoRapA), k(33.1, P.pacoPointStall, .4), k(33.9, P.pacoPointStall), k(34.5, P.pacoWow, .45), k(36.1, P.pacoWow),
      k(36.6, P.pacoRapB, .5), k(38.9, P.pacoRapB),
      k(39.3, P.pacoProud, .4), k(40.4, P.pacoProud), k(41.0, P.pacoRapA, .5), k(42.6, P.pacoRapA),
      k(43.1, P.pacoSly, .4), k(44.6, P.pacoSly), k(45.3, P.pacoWow, .4), k(46.0, P.pacoWow), k(46.6, P.pacoDanceA, .5),
      k(47.9, P.pacoDanceA), k(48.3, P.pacoDanceB, .4), k(49.7, P.pacoDanceB), k(50.1, P.pacoDanceA, .4), k(51.5, P.pacoDanceA), k(51.9, P.pacoDanceB, .4), k(52.9, P.pacoDanceB),
      k(53.5, POSES.pacoHello, .5), k(55.6, POSES.pacoHello), k(56.4, S, .7), k(61.1, S),
    ],
    faces: [
      k(0, E.curious), k(9.4, E.curious), k(12.4, E.listening, .4), k(14.2, E.listening), k(14.5, E.happy, .3), k(15.4, E.happy), k(15.6, E.laugh, .25), k(15.9, E.laugh),
      k(16.1, E.happy, .4), k(17.4, E.happy), k(17.6, SG, .3), k(18.7, SG), k(19.1, E.surprised, .3), k(20.5, E.surprised),
      k(21.2, SG, .3), k(22.75, SG), k(23.1, E.listening, .3), k(25.1, E.listening), k(25.35, SG, .3), k(27.0, SG),
      k(27.4, E.listening, .3), k(29.4, E.listening), k(29.6, SG, .3), k(31.05, SG), k(31.3, E.listening, .3), k(32.5, E.listening),
      k(32.7, SG, .3), k(34.05, SG), k(34.4, E.happy, .3), k(35.3, E.happy), k(35.5, E.laugh, .25), k(36.3, E.laugh),
      k(36.5, SG, .3), k(37.45, SG), k(37.8, E.listening, .3), k(39.15, E.listening), k(39.3, SG, .3), k(40.55, SG),
      k(40.9, E.listening, .3), k(42.8, E.listening), k(43.0, E.skeptical, .3), k(44.2, E.skeptical), k(44.5, E.laugh, .35), k(45.6, E.laugh),
      k(46.2, E.happy, .5), k(61.1, E.happy),
    ],
    gaze: [k(0, 'milo'), k(19.3, 'milo'), k(19.7, 'grip', .3), k(20.5, 'grip'), k(20.9, 'milo', .3),
      k(23.1, 'milo'), k(23.5, 'grip', .3), k(24.4, 'grip'), k(24.9, 'milo', .3),
      k(25.5, 'stall', .4), k(26.9, 'stall'), k(27.4, 'milo', .35), k(27.9, 'milo'), k(28.3, 'grip', .3), k(29.2, 'grip'), k(29.6, 'milo', .3),
      k(31.4, 'milo'), k(31.8, 'grip', .3), k(32.4, 'grip'), k(32.8, 'milo', .3),
      k(33.2, 'stall', .35), k(34.0, 'stall'), k(34.5, 'grip', .3), k(35.6, 'grip'), k(36.0, 'milo', .3),
      k(37.0, 'cart', .4), k(37.8, 'cart'), k(38.2, 'grip', .3), k(38.9, 'grip'), k(39.2, 'cam', .3), k(40.3, 'cam'), k(40.8, 'milo', .3),
      k(44.1, 'milo'), k(46.4, 'milo'), k(46.9, 'cam', .4), k(49.2, 'cam'), k(49.7, 'milo', .4), k(50.8, 'milo'), k(51.3, 'cam', .4), k(61.1, 'cam')],
    fx: [{ t0: 10.0, t1: 10.9, type: 'nod' }, { t0: 14.7, t1: 15.5, type: 'nod' }, { t0: 35.5, t1: 36.3, type: 'laugh' }, { t0: 44.5, t1: 45.4, type: 'laugh' }, { t0: 53.6, t1: 55.4, type: 'wave', side: 'L' }],
  },
};

// groove per character (0 = still, 1 = full dance): quiet talk → beat drop at 17.42 → rap → big outro → fade with the music
export const GROOVE = {
  milo: [[0, 0], [9.5, 0], [10.0, .08], [16.2, .08], [17.0, .2], [17.42, .75], [44.2, .75], [45.6, .6], [46.3, .95], [52.2, .95], [53.3, .35], [55.6, .35], [56.6, 0], [61.1, 0]],
  paco: [[0, 0], [9.5, 0], [10.0, .06], [16.2, .06], [17.0, .2], [17.42, .85], [42.9, .85], [43.4, .3], [45.4, .3], [46.3, 1.0], [52.2, 1.0], [53.3, .35], [55.6, .35], [56.6, 0], [61.1, 0]],
};

// hand-held props: fly from a stall/cart anchor into Milo's left palm (grip), held, then popped away.
// 'from: null' pops straight into the hand. Catches land between his lines, on the measured word starts.
export const HOLD = [
  { key: 'pane', from: 'stallBread', fly0: 18.72, catch: 19.08, release: 21.05 },
  { key: 'latte', from: 'stallMilk', fly0: 22.60, catch: 22.96, release: 25.15 },
  { key: 'mela', from: 'stallApples', fly0: 27.14, catch: 27.50, release: 29.55 },
  { key: 'acqua', from: 'stallMilk', fly0: 30.64, catch: 31.00, release: 32.62 },
  { key: 'fragola', from: 'stallBerries', fly0: 33.90, catch: 34.26, release: 36.40 },
  { key: 'gelato', from: 'cartFront', fly0: 37.16, catch: 37.52, release: 45.90 },
];

export const TITLE = { t0: 1.0, t1: 7.6, line1: 'PACO & MILO', line2: 'APRENDE ITALIANO', line3: 'Episodio 2 · Aprende italiano' };
export const RECAP = { t0: 47.2, words: [['pan', 'pane'], ['leche', 'latte'], ['manzana', 'mela'], ['agua', 'acqua'], ['fresa', 'fragola'], ['helado', 'gelato']], fade: [57.4, 59.6] };

// shots: [t0, t1, name] — camera functions in main.js. Cuts on question/answer boundaries, never per word (brief §8).
export const SHOTS = [
  [0, 2.32, 'crane'], [2.32, 9.45, 'arrive'],
  [9.45, 12.55, 'pacoCU'], [12.55, 14.5, 'miloMed'], [14.5, 16.15, 'pacoCU2'], [16.15, BEAT_DROP, 'miloMed2'],
  [BEAT_DROP, 19.0, 'twoWide'],                       // the beat drops: pull back on the cut
  [19.0, 21.2, 'miloPane'], [21.2, 22.9, 'pacoQ2'], [22.9, 25.2, 'miloLatte'],
  [25.2, 27.4, 'pacoQ3'], [27.4, 29.55, 'miloMela'], [29.55, 30.98, 'pacoQ4'], [30.98, 32.62, 'miloAcqua'],
  [32.62, 34.15, 'pacoQ5'], [34.15, 36.4, 'twoFragola'], [36.4, 37.5, 'cartTrack'], [37.5, 39.22, 'miloGelato'],
  [39.22, 40.7, 'pacoProud'], [40.7, 42.85, 'miloOrder'], [42.85, 44.2, 'pacoSly'], [44.2, 45.95, 'miloNo'],
  [45.95, 52.4, 'danceWide'], [52.4, 99, 'finale'],
];
