// Episode 03 — La Ropa (melodic rap). Single source for acting, IK grabs, carried props, cameras and typography layout.
// Words and times live in lyrics_timeline.json (forced-aligned on the vocal stem); beats in audio/ep03/analysis/beats.json.
// Cast (series ids): paco = grey mouse, yellow sweater — asks in Spanish; milo = orange cat, green jacket — answers in Italian.
// Body-local points [x, y, z]: x = the character's LEFT, y up from the ground, z forward.
import { POSES } from '../../assets/characters/rigs/poses.js';
import { EXPR } from '../../assets/characters/expressions/expressions.js';

export const FPS = 30, DUR = 60.0, BEAT_DROP = 9.195, MUSIC_END = 59.935;
export const HEAD_H = { milo: 1.75, paco: 1.445 };
const k = (t, v, d = .4) => ({ t, v, d });
const S = POSES.stand, E = EXPR;
const SG = { ...E.singing, mouth: { open: 0, smile: .4, teeth: 0 } };            // singing face, mouth driven by lip-sync only
const SGc = { ...SG, brow: { up: .3, ang: -2 }, lid: { up: .22, lo: .2 } };       // the cat's cooler singing face
const LI = E.listening, HAP = { ...E.happy, mouth: { open: 0, smile: .9, wide: .4, teeth: 0 } };
const WOW = { ...E.surprised, mouth: { open: 0, round: .5, smile: 0 } };         // surprise with the mouth free for words
const SHOCK = { lid: { up: 0, lo: 0 }, brow: { up: 1, ang: -8 }, mouth: { open: .75, round: .85, smile: -.2 }, ears: { perk: 1 } };
const SMUG = { lid: { up: .3, lo: .22, slant: 4 }, brow: { upL: .5, upR: .1, ang: -4 }, mouth: { open: 0, smile: .7, wide: .3 }, ears: { perk: .4 } };

// —— poses (arms that reach for things are finished by IK; these give the body and the free arm) ——
const P = {
  // cat: relaxed, sure of himself
  miloTalk: { ...S, chest: [-2, 4, 0], shR: [-26, -12, 30], elR: [-62], handR: { curl: .15, spread: .4 }, shL: [0, 0, 10], elL: [-24], handL: { curl: .4 } },
  miloStreet: { ...S, chest: [-3, -6, 0], shL: [-30, -20, 46], elL: [-40], handL: { curl: .05, spread: .6, thumb: 0 }, shR: [2, 0, 10], elR: [-20] },   // "a la italiana!" — opens an arm to the street
  miloEar: { ...S, head: [0, 0, -6], shR: [-62, 0, 58], elR: [-128], wrR: [0, 0, -10], handR: { curl: .2, spread: .3 }, shL: [0, 0, 10], elL: [-20] },   // "¡escucha!" hand cupped to the ear
  miloCount: { ...S, chest: [-4, 0, 0], shR: [-44, -10, 20], elR: [-70], handR: { curl: .9, point: 1, thumb: .8 }, shL: [0, 0, 10], elL: [-24] },   // finger up on the pickup
  miloReach: { ...S, spine: [8, 0, 0], chest: [4, 0, 0], shR: [-60, 0, 10], elR: [-30], handR: { curl: .7, thumb: .6 }, shL: [0, 0, 12], elL: [-22] },
  miloReachLow: { ...S, spine: [16, 0, 0], chest: [8, 0, 0], neck: [6, 0, 0], shR: [-30, 0, 8], elR: [-20], handR: { curl: .7, thumb: .6 }, shL: [0, 0, 12], elL: [-26], knL: [10], knR: [10] },
  miloShowR: { ...S, chest: [-3, -6, 0], shR: [-50, -18, 20], elR: [-60], handR: { curl: .75, thumb: .6 }, shL: [-20, 0, 22], elL: [-60], handL: { curl: .1, spread: .5 } },
  miloPointL: { ...S, chest: [0, 10, 0], shL: [-60, -30, 12], elL: [-8], handL: { curl: .95, point: 1, thumb: .9 }, shR: [-10, 0, 14], elR: [-40] },
  miloRapA: { ...S, chest: [-3, 4, 0], shL: [-18, 0, 14], elL: [-58], handL: { curl: .4 }, shR: [-34, -18, 30], elR: [-64], handR: { curl: .2, spread: .4 } },
  miloRapB: { ...S, chest: [-3, -4, 0], shR: [-18, 0, 14], elR: [-58], handR: { curl: .4 }, shL: [-34, -18, 30], elL: [-64], handL: { curl: .2, spread: .4 } },
  miloLapels: { ...S, spine: [-4, 0, 0], chest: [-6, 0, 0], head: [-6, 0, 0], shL: [-30, 0, 20], elL: [-110], handL: { curl: .85, thumb: .7 }, shR: [-30, 0, 20], elR: [-110], handR: { curl: .85, thumb: .7 } },
  miloChef: { ...S, chest: [-2, 6, 0], shR: [-58, -10, 24], elR: [-118], wrR: [0, 0, 20], handR: { curl: .35, spread: 0, thumb: .2 }, shL: [-6, 0, 12], elL: [-30] },   // "qué elegante" fingertips gesture
  miloGlasses: { ...S, spine: [4, 0, 0], shR: [-50, 0, 14], elR: [-40], handR: { curl: .7, thumb: .6 }, shL: [0, 0, 12], elL: [-24] },
  miloCool: { ...S, spine: [-4, 0, 0], chest: [-4, 0, 0], head: [-4, 0, 4], shL: [-38, -22, 16], elL: [-118], handL: { curl: .9, thumb: .8 }, shR: [-38, -22, 16], elR: [-118], handR: { curl: .9, thumb: .8 } },   // arms crossed (rapper)
  miloFingerGuns: { ...S, chest: [-4, 0, 0], shL: [-56, -26, 16], elL: [-30], handL: { curl: .95, point: 1, thumb: 0 }, shR: [-56, -26, 16], elR: [-30], handR: { curl: .95, point: 1, thumb: 0 } },
  miloApprove: { ...S, chest: [-3, 8, 0], shR: [-48, -30, 22], elR: [-40], handR: { curl: .9, thumb: 0 }, shL: [-8, 0, 12], elL: [-30] },   // thumbs up
  miloLaugh: { ...S, spine: [-8, 0, 0], chest: [-6, 0, 0], head: [-10, 0, 0], shL: [-14, 0, 10], elL: [-96], handL: { curl: .5 }, shR: [-14, 0, 10], elR: [-96], handR: { curl: .5 } },   // hands on the belly
  miloShrug: { ...S, chest: [-2, 0, 0], head: [0, 0, 8], shL: [-18, 0, 40], elL: [-86], handL: { curl: .05, spread: .7, thumb: 0 }, shR: [-18, 0, 40], elR: [-86], handR: { curl: .05, spread: .7, thumb: 0 } },
  miloWalk: { ...S, chest: [-3, 0, 0], shL: [4, 0, 9], shR: [4, 0, 9], elL: [-26], elR: [-26] },
  // mouse: curious, spontaneous
  pacoAsk: { ...S, chest: [-2, 0, 0], shL: [-30, -10, 34], elL: [-84], handL: { curl: .05, spread: .5, thumb: 0 }, shR: [-6, 0, 16], elR: [-36], handR: { curl: .35 } },
  pacoPlease: { ...S, spine: [4, 0, 0], head: [6, 0, 8], shL: [-46, -24, 10], elL: [-104], handL: { curl: .3 }, shR: [-46, -24, 10], elR: [-104], handR: { curl: .3 } },   // hands together: "¿me enseñas…?"
  pacoPointR: { ...S, chest: [0, -12, 0], shR: [-54, -30, 10], elR: [-10], handR: { curl: .95, point: 1, thumb: .9 }, shL: [0, 0, 14], elL: [-30] },
  pacoPointL: { ...S, chest: [0, 12, 0], shL: [-54, -30, 10], elL: [-10], handL: { curl: .95, point: 1, thumb: .9 }, shR: [0, 0, 14], elR: [-30] },
  pacoChin: { ...S, spine: [10, 0, 0], chest: [6, 0, 0], head: [8, 0, 6], shR: [-46, 0, 12], elR: [-138], wrR: [10, 0, 0], handR: { curl: .55 }, shL: [-20, 0, 8], elL: [-96], handL: { curl: .4 } },   // studies the trousers
  pacoRapA: { ...S, chest: [-3, 4, 0], shR: [-16, 0, 12], elR: [-52], handR: { curl: .4 }, shL: [-30, -16, 28], elL: [-60], handL: { curl: .2, spread: .4 } },
  pacoRapB: { ...S, chest: [-3, -4, 0], shL: [-16, 0, 12], elL: [-52], handL: { curl: .4 }, shR: [-30, -16, 28], elR: [-60], handR: { curl: .2, spread: .4 } },
  pacoWow: { ...S, spine: [-6, 0, 0], chest: [-5, 0, 0], shL: [-22, 0, 26], elL: [-62], shR: [-22, 0, 26], elR: [-62], handL: { curl: .02, spread: .7, thumb: 0 }, handR: { curl: .02, spread: .7, thumb: 0 } },
  pacoClap: { ...S, chest: [-3, 0, 0], shL: [-44, -30, 8], elL: [-100], handL: { curl: .1, spread: .1 }, shR: [-44, -30, 8], elR: [-100], handR: { curl: .1, spread: .1 } },
  pacoReach: { ...S, spine: [6, 0, 0], shR: [-80, 0, 12], elR: [-30], handR: { curl: .65, thumb: .6 }, shL: [0, 0, 12], elL: [-24] },
  pacoHatOn: { ...S, spine: [-3, 0, 0], shR: [-120, 0, 30], elR: [-70], handR: { curl: .65, thumb: .6 }, shL: [0, 0, 12], elL: [-24] },
  pacoBrim: { ...S, chest: [-3, -6, 0], head: [-4, 10, 4], shR: [-108, -6, 34], elR: [-104], handR: { curl: .7, thumb: .6 }, shL: [-10, 0, 30], elL: [-80], handL: { curl: .2, spread: .5 } },   // touches the brim at the mirror
  pacoGlasses: { ...S, spine: [4, 0, 0], shR: [-60, 0, 14], elR: [-46], handR: { curl: .7, thumb: .6 }, shL: [0, 0, 12], elL: [-24] },
  pacoProud: { ...S, spine: [-6, 0, 0], chest: [-6, 0, 0], head: [-6, 0, 0], shL: [-22, 0, 22], elL: [-100], handL: { curl: .7 }, shR: [-22, 0, 22], elR: [-100], handR: { curl: .7 } },   // hands on the hips
  pacoPose: { ...S, spine: [-4, 6, 0], chest: [-4, 8, 0], head: [-6, -8, 6], shR: [-64, -20, 30], elR: [-80], handR: { curl: .95, point: 1, thumb: 0 }, shL: [-18, 0, 20], elL: [-96], handL: { curl: .7 } },   // rapper point
  pacoTag: { ...S, chest: [-2, 0, 0], shL: [-40, 0, 20], elL: [-110], handL: { curl: .6, thumb: .5 }, shR: [-6, 0, 14], elR: [-40] },
  pacoShock: { ...S, spine: [-6, 0, 0], chest: [-4, 0, 0], head: [2, 0, 0], shL: [-40, 0, 20], elL: [-110], handL: { curl: .6, thumb: .5 }, shR: [-30, 0, 46], elR: [-40], handR: { curl: .02, spread: .9, thumb: 0 }, knL: [8], knR: [8] },
  pacoDizzy: { ...S, spine: [4, 0, 6], chest: [2, 0, 6], head: [4, 0, 12], shL: [-6, 0, 18], elL: [-30], shR: [-6, 0, 18], elR: [-30], knL: [12], knR: [4] },
  pacoShrug: { ...S, chest: [-2, 0, 0], head: [0, 0, -8], shL: [-18, 0, 40], elL: [-86], handL: { curl: .05, spread: .7, thumb: 0 }, shR: [-18, 0, 40], elR: [-86], handR: { curl: .05, spread: .7, thumb: 0 } },
  pacoWalk: { ...S, chest: [-3, 0, 0], shL: [4, 0, 9], shR: [4, 0, 9], elL: [-30], elR: [-30] },
  pacoCool: { ...S, spine: [-4, 0, 0], chest: [-4, 0, 0], head: [-4, 0, -4], shL: [-38, -22, 16], elL: [-118], handL: { curl: .9, thumb: .8 }, shR: [-38, -22, 16], elR: [-118], handR: { curl: .9, thumb: .8 } },
};

// —— where things are (must match assets/environments/street.js ST) ——
export const SPOT = {
  milo: { start: [-3.55, -0.5], rack: [-4.3, -0.98], point: [-4.05, -0.62], shoes: [-1.82, -0.98], jacket: [-1.05, -0.45], via: [0.4, 0.45], mirror: [0.95, -1.3], glasses: [2.1, -1.5], show: [1.85, -0.72], final: [5.4, -0.72] },
  paco: { start: [-2.7, -0.3], trousers: [-3.0, -0.85], shoes: [-1.0, -0.7], jacket: [-0.35, -0.3], hats: [-0.34, -1.03], mirror: [0.52, -0.67], glasses: [1.02, -1.35], show: [1.0, -0.55], final: [4.55, -0.52] },
};

export const ACTORS = {
  milo: {
    who: 'milo', seed: 3, stride: 1.05, headH: HEAD_H.milo, beatWalk: true, wrapFacing: true,
    style: { amp: .8, patterns: [0, 1, 3, 5, 5, 4], step: .035 },
    path: [{ t: 0, p: SPOT.milo.start }, { t: 9.55, p: SPOT.milo.start }, { t: 10.45, p: SPOT.milo.rack },
      { t: 14.5, p: SPOT.milo.rack }, { t: 15.3, p: SPOT.milo.point },
      { t: 18.15, p: SPOT.milo.point }, { t: 20.2, p: SPOT.milo.shoes },
      { t: 23.3, p: SPOT.milo.shoes }, { t: 23.95, p: SPOT.milo.jacket },
      { t: 26.85, p: SPOT.milo.jacket }, { t: 28.1, p: SPOT.milo.via }, { t: 29.4, p: SPOT.milo.mirror },
      { t: 31.8, p: SPOT.milo.mirror }, { t: 32.75, p: SPOT.milo.glasses },
      { t: 34.05, p: SPOT.milo.glasses }, { t: 34.75, p: SPOT.milo.show },
      { t: 48.0, p: SPOT.milo.show }, { t: 55.4, p: SPOT.milo.final }],
    // facing: { ry } absolute, { at } turn toward a point/character (resolved from the position at that time, shortest
    // turn), { spin } relative extra turn
    facing: [k(0, { ry: 40 }), k(9.5, { ry: 40 }),
      k(10.35, { at: 'maglietta' }, .35), k(11.0, { at: 'maglietta' }), k(11.45, { ry: 20 }, .45),
      k(13.55, { ry: 20 }), k(13.95, { at: 'maglietta' }, .4), k(14.35, { at: 'maglietta' }), k(14.9, { ry: 60 }, .5),
      k(20.05, { ry: 75 }), k(20.35, { at: 'scarpe' }, .3), k(20.7, { at: 'scarpe' }), k(21.05, { ry: 18 }, .35),
      k(22.75, { ry: 18 }), k(23.05, { at: 'scarpe' }, .3), k(23.3, { at: 'scarpe' }), k(23.9, { ry: 30 }, .5),
      k(25.75, { ry: 30 }), k(26.75, { spin: 360 }, 1.0), k(27.1, { spin: 0 }),
      k(29.2, { ry: 160 }), k(29.6, { ry: -20 }, .4), k(31.75, { ry: -20 }),
      k(32.7, { ry: 200 }), k(33.0, { at: 'glassesA' }, .3), k(33.9, { at: 'glassesA' }), k(34.3, { ry: 18 }, .45),
      k(36.3, { ry: 18 }), k(36.6, { ry: 36 }, .4),
      k(47.9, { ry: 36 }), k(48.3, { ry: 90 }, .4), k(55.4, { ry: 90 }), k(56.0, { ry: 22 }, .6)],
    poses: [
      k(0, P.miloTalk), k(3.6, P.miloTalk), k(4.0, P.miloStreet, .35), k(5.2, P.miloStreet), k(5.6, S, .4),
      k(7.1, S), k(7.35, P.miloEar, .3), k(8.25, P.miloEar), k(8.6, P.miloCount, .3), k(9.1, P.miloCount), k(9.4, P.miloWalk, .3),
      k(10.3, P.miloWalk), k(10.6, P.miloReach, .3), k(10.95, P.miloReach), k(11.4, P.miloShowR, .4), k(13.5, P.miloShowR),
      k(13.8, P.miloReach, .3), k(14.3, P.miloReach), k(14.7, P.miloWalk, .35),
      k(15.55, P.miloRapA, .3), k(15.8, P.miloPointL, .25), k(17.0, P.miloPointL), k(17.35, P.miloRapB, .3), k(18.1, P.miloRapB), k(18.4, P.miloWalk, .3),
      k(20.05, P.miloWalk), k(20.35, P.miloReachLow, .3), k(20.75, P.miloReachLow), k(21.15, P.miloShowR, .35), k(22.7, P.miloShowR),
      k(23.0, P.miloReachLow, .3), k(23.35, P.miloReachLow), k(23.7, P.miloWalk, .3),
      k(24.6, P.miloRapA, .4), k(25.2, P.miloLapels, .3), k(27.05, P.miloLapels), k(27.4, P.miloWalk, .35),
      k(28.9, P.miloWalk), k(29.4, P.miloRapB, .4), k(30.6, P.miloRapB), k(30.95, P.miloChef, .3), k(31.6, P.miloChef), k(32.0, P.miloWalk, .3),
      k(32.7, P.miloWalk), k(33.0, P.miloGlasses, .3), k(34.0, P.miloGlasses), k(34.35, P.miloFingerGuns, .3), k(35.3, P.miloFingerGuns), k(35.6, P.miloCool, .35), k(36.35, P.miloCool),
      k(36.7, S, .4), k(38.6, S), k(38.95, P.miloApprove, .3), k(39.9, P.miloApprove), k(40.25, P.miloRapA, .35), k(41.0, P.miloRapA),
      k(41.4, P.miloCool, .4), k(43.0, P.miloCool), k(43.25, P.miloLaugh, .25), k(44.4, P.miloLaugh), k(44.7, P.miloShrug, .3), k(45.7, P.miloShrug),
      k(46.3, P.miloRapA, .5), k(47.9, P.miloRapA), k(48.3, P.miloWalk, .4), k(55.3, P.miloWalk), k(55.9, P.miloCool, .5), k(60, P.miloCool)],
    ik: [
      { t0: 10.4, t1: 11.25, side: 'R', target: 'rest:maglietta', in: .35, out: .3 },      // takes the T-shirt off the rail
      { t0: 11.1, t1: 13.75, side: 'R', target: 'hold:milo:showShirt', in: .35, out: .3 },  // shows it
      { t0: 13.65, t1: 14.4, side: 'R', target: 'rest:maglietta', in: .3, out: .3 },        // hangs it back
      { t0: 15.75, t1: 17.2, side: 'L', target: 'point:milo:L:pantaloni', in: .25, out: .3 },
      { t0: 20.1, t1: 20.85, side: 'R', target: 'lift:scarpe', in: .3, out: .3 },           // picks the shoes up by the laces
      { t0: 20.7, t1: 22.95, side: 'R', target: 'hold:milo:showShoes', in: .3, out: .3 },
      { t0: 22.85, t1: 23.45, side: 'R', target: 'lift:scarpe', in: .25, out: .25 },        // puts them back
      { t0: 25.15, t1: 27.15, side: 'L', target: 'lapel:milo:L', in: .3, out: .3 },        // both hands on the lapels
      { t0: 25.15, t1: 27.15, side: 'R', target: 'lapel:milo:R', in: .3, out: .3 },
      { t0: 33.05, t1: 33.55, side: 'R', target: 'rest:glassesA', in: .3, out: .15 },
      { t0: 33.45, t1: 34.15, side: 'R', target: 'face:milo', in: .2, out: .25 },
    ],
    faces: [
      k(0, HAP), k(2.3, LI, .2), k(3.4, LI), k(3.8, SGc, .2), k(5.2, SGc), k(5.4, LI, .2), k(7.0, LI), k(7.2, SGc, .15), k(8.2, SGc), k(8.5, SMUG, .3),
      k(9.3, LI, .2), k(11.1, LI), k(11.25, SGc, .12), k(13.6, SGc), k(13.75, LI, .15), k(15.6, LI), k(15.72, SGc, .12), k(18.1, SGc), k(18.3, LI, .15),
      k(20.55, LI), k(20.7, SGc, .12), k(22.8, SGc), k(23.0, LI, .15), k(25.0, LI), k(25.12, SGc, .12), k(27.3, SGc), k(27.5, LI, .15),
      k(29.4, LI), k(29.55, SGc, .12), k(31.85, SGc), k(32.0, LI, .15), k(34.05, LI), k(34.17, SGc, .12), k(36.4, SGc), k(36.55, LI, .15),
      k(38.7, LI), k(38.83, SGc, .12), k(41.0, SGc), k(41.15, SMUG, .2), k(43.05, SMUG), k(43.15, { ...E.laugh, mouth: { open: 0, smile: .9, teeth: 0 } }, .1), k(45.6, { ...E.laugh, mouth: { open: 0, smile: .9, teeth: 0 } }),
      k(46.0, E.laugh, .3), k(47.0, E.laugh), k(47.5, SMUG, .4), k(60, SMUG)],
    gaze: [k(0, 'paco'), k(9.5, 'paco'), k(9.8, 'rack', .3), k(11.2, 'rack'), k(11.4, 'cam', .3), k(12.4, 'cam'), k(12.6, 'paco', .3), k(13.6, 'paco'), k(13.8, 'rack', .25), k(14.4, 'rack'), k(14.7, 'paco', .3),
      k(15.8, 'trousers', .3), k(16.6, 'trousers'), k(16.8, 'cam', .3), k(18.1, 'cam'), k(18.3, 'street', .3), k(20.0, 'shoes', .3), k(20.8, 'shoes'), k(21.0, 'cam', .3), k(21.8, 'grip', .3), k(22.3, 'cam', .3), k(22.8, 'shoes', .3), k(23.4, 'shoes'), k(23.7, 'paco', .3),
      k(25.2, 'cam', .3), k(27.2, 'cam'), k(27.4, 'street', .3), k(28.9, 'paco', .4), k(30.7, 'paco'), k(30.9, 'cam', .3), k(31.9, 'cam'), k(32.1, 'glasses', .3), k(33.8, 'glasses'), k(34.1, 'cam', .3),
      k(36.4, 'paco', .3), k(38.8, 'paco'), k(39.0, 'cam', .3), k(40.2, 'paco', .3), k(43.6, 'paco'), k(43.8, 'cam', .3), k(45.6, 'paco', .4), k(47.9, 'paco'), k(48.2, 'street', .4), k(55.4, 'street'), k(55.9, 'cam', .5)],
    fx: [{ t0: 2.4, t1: 3.2, type: 'nod' }, { t0: 6.0, t1: 6.8, type: 'nod' }, { t0: 14.6, t1: 15.4, type: 'nod' }, { t0: 43.2, t1: 44.4, type: 'laugh' }, { t0: 46.0, t1: 47.0, type: 'laugh' }],
  },
  paco: {
    who: 'paco', seed: 7, stride: .85, headH: HEAD_H.paco, beatWalk: true, beatWalkPhase: Math.PI / 2, wrapFacing: true,
    style: { amp: 1.0, patterns: [2, 4, 4, 5, 1, 0], step: .055 },
    path: [{ t: 0, p: SPOT.paco.start }, { t: 13.75, p: SPOT.paco.start }, { t: 14.65, p: SPOT.paco.trousers },
      { t: 18.2, p: SPOT.paco.trousers }, { t: 20.0, p: SPOT.paco.shoes },
      { t: 23.3, p: SPOT.paco.shoes }, { t: 23.75, p: SPOT.paco.jacket },
      { t: 27.05, p: SPOT.paco.jacket }, { t: 28.0, p: SPOT.paco.hats },
      { t: 29.2, p: SPOT.paco.hats }, { t: 29.95, p: SPOT.paco.mirror },
      { t: 31.85, p: SPOT.paco.mirror }, { t: 32.55, p: SPOT.paco.glasses },
      { t: 33.75, p: SPOT.paco.glasses }, { t: 34.35, p: SPOT.paco.show },
      { t: 48.2, p: SPOT.paco.show }, { t: 55.3, p: SPOT.paco.final }],
    facing: [k(0, { ry: -40 }), k(9.3, { ry: -40 }), k(9.6, { ry: -25 }, .3), k(13.6, { ry: -25 }),
      k(14.55, { at: 'pantaloni', off: 60 }, .5), k(15.7, { at: 'pantaloni', off: 60 }), k(16.0, { at: 'pantaloni', off: 40 }, .3), k(17.9, { at: 'pantaloni', off: 40 }),
      k(20.0, { ry: 80 }), k(20.4, { at: 'milo' }, .4), k(23.3, { at: 'milo' }), k(23.7, { at: 'milo' }, .4), k(27.0, { at: 'milo' }),
      k(28.2, { at: 'cappello' }, .35), k(28.45, { at: 'cappello' }), k(28.8, { ry: 10 }, .32), k(29.25, { ry: 10 }), k(29.95, { at: 'mirror' }, .45), k(31.7, { at: 'mirror' }),
      k(32.6, { at: 'glassesB' }, .3), k(33.7, { at: 'glassesB' }), k(34.3, { ry: -20 }, .5), k(36.3, { ry: -20 }), k(36.6, { ry: -8 }, .3),
      k(48.1, { ry: -8 }), k(48.5, { ry: 90 }, .4), k(55.3, { ry: 90 }), k(55.9, { ry: -25 }, .6)],
    poses: [
      k(0, S), k(2.2, S), k(2.45, P.pacoAsk, .25), k(3.3, P.pacoAsk), k(3.7, S, .4), k(5.4, S), k(5.65, P.pacoPlease, .3), k(6.9, P.pacoPlease), k(7.3, P.pacoWow, .4), k(8.3, P.pacoWow), k(8.7, S, .4),
      k(9.3, S), k(9.5, P.pacoPointR, .2), k(10.9, P.pacoPointR), k(11.3, P.pacoRapA, .35), k(12.4, P.pacoClap, .3), k(13.4, P.pacoClap), k(13.7, P.pacoWalk, .3),
      k(14.6, P.pacoWalk), k(14.9, P.pacoRapB, .3), k(15.6, P.pacoRapB), k(15.9, P.pacoChin, .35), k(17.7, P.pacoChin), k(18.1, P.pacoRapA, .3), k(18.4, P.pacoWalk, .3),
      k(19.9, P.pacoWalk), k(20.25, P.pacoRapB, .3), k(20.6, P.pacoWow, .3), k(22.5, P.pacoWow), k(22.8, S, .3),
      k(23.45, S), k(23.6, P.pacoPointL, .2), k(24.9, P.pacoPointL), k(25.3, P.pacoClap, .35), k(27.0, P.pacoClap), k(27.3, P.pacoWalk, .3),
      k(28.1, P.pacoWalk), k(28.3, P.pacoReach, .25), k(28.6, P.pacoReach), k(28.85, P.pacoHatOn, .25), k(29.25, P.pacoHatOn), k(29.6, P.pacoWalk, .3),
      k(29.95, P.pacoWalk), k(30.3, P.pacoBrim, .3), k(31.6, P.pacoBrim), k(31.9, P.pacoWalk, .3),
      k(32.55, P.pacoWalk), k(32.75, P.pacoGlasses, .25), k(33.6, P.pacoGlasses), k(34.0, P.pacoRapA, .35), k(35.0, P.pacoRapA), k(35.3, P.pacoCool, .35), k(36.3, P.pacoCool),
      k(36.6, P.pacoProud, .3), k(37.7, P.pacoProud), k(38.0, P.pacoPose, .3), k(38.7, P.pacoPose), k(39.0, S, .4), k(40.9, S),
      k(41.2, P.pacoTag, .3), k(42.5, P.pacoTag), k(42.65, P.pacoShock, .12), k(43.8, P.pacoShock), k(44.2, P.pacoDizzy, .4), k(45.6, P.pacoDizzy),
      k(46.0, P.pacoShrug, .4), k(47.4, P.pacoShrug), k(47.9, P.pacoWalk, .4), k(55.2, P.pacoWalk), k(55.8, P.pacoCool, .5), k(60, P.pacoCool)],
    ik: [
      { t0: 28.15, t1: 28.65, side: 'R', target: 'lift:cappello', in: .3, out: .15 },     // takes the hat from the stand
      { t0: 28.55, t1: 29.35, side: 'R', target: 'crown:paco', in: .2, out: .3 },          // puts it on
      { t0: 32.55, t1: 33.05, side: 'R', target: 'rest:glassesB', in: .3, out: .15 },
      { t0: 32.95, t1: 33.65, side: 'R', target: 'face:paco', in: .2, out: .3 },
      { t0: 41.15, t1: 41.6, side: 'L', target: 'tag:paco', in: .3, out: .12 },           // grabs the price tag on the hat
      { t0: 41.5, t1: 43.85, side: 'L', target: 'hold:paco:readTag', in: .25, out: .35 },
      { t0: 45.9, t1: 46.55, side: 'R', target: 'face:paco', in: .25, out: .25 },         // pushes the glasses back up
    ],
    faces: [
      k(0, HAP), k(2.25, SG, .15), k(3.3, SG), k(3.5, LI, .2), k(5.4, LI), k(5.55, SG, .12), k(6.9, SG), k(7.1, LI, .2), k(8.2, LI), k(8.5, HAP, .3),
      k(9.2, SG, .1), k(11.25, SG), k(11.4, HAP, .2), k(13.45, HAP), k(13.55, SG, .1), k(15.75, SG), k(15.9, { ...E.curious, mouth: { open: 0, smile: .25 } }, .25), k(18.0, { ...E.curious, mouth: { open: 0, smile: .25 } }), k(18.1, SG, .1),
      k(20.55, SG), k(20.7, WOW, .15), k(22.7, WOW), k(23.0, HAP, .2), k(23.35, SG, .1), k(25.0, SG), k(25.15, HAP, .2), k(27.5, HAP), k(27.6, SG, .1), k(29.0, SG),
      k(29.2, { ...E.happy, mouth: { open: .2, smile: 1, teeth: .6 } }, .3), k(31.8, { ...E.happy, mouth: { open: .2, smile: 1, teeth: .6 } }), k(31.85, SG, .1), k(34.0, SG), k(34.2, SMUG, .25), k(36.3, SMUG),
      k(36.4, SG, .1), k(38.2, SG), k(38.4, HAP, .25), k(40.9, HAP), k(41.0, SG, .1), k(42.55, SG), k(42.62, SHOCK, .08), k(44.0, SHOCK), k(44.4, E.worried, .4), k(45.8, E.worried),
      k(46.3, HAP, .4), k(47.5, E.laugh, .4), k(48.0, HAP, .4), k(60, SMUG)],
    gaze: [k(0, 'milo'), k(9.3, 'milo'), k(9.5, 'rack', .25), k(10.6, 'rack'), k(10.8, 'milo', .3), k(13.6, 'milo'), k(13.8, 'trousers', .3), k(14.6, 'trousers'), k(14.8, 'cam', .3), k(15.6, 'cam'), k(15.8, 'trousers', .3), k(17.6, 'trousers'), k(17.8, 'milo', .3),
      k(18.3, 'street', .3), k(19.9, 'milo', .3), k(20.6, 'grip', .3), k(22.6, 'grip'), k(22.8, 'milo', .3), k(23.45, 'cam', .3), k(24.3, 'milo', .3),
      k(27.1, 'street', .3), k(28.0, 'hats', .25), k(28.7, 'hats'), k(29.0, 'cam', .3), k(29.8, 'mirror', .3), k(31.7, 'mirror'), k(31.9, 'glasses', .3), k(33.2, 'glasses'), k(33.6, 'cam', .3),
      k(36.4, 'cam', .3), k(38.7, 'cam'), k(38.9, 'milo', .3), k(40.9, 'milo'), k(41.05, 'tag', .2), k(42.6, 'tag'), k(42.75, 'cam', .12), k(43.9, 'cam'), k(44.2, 'milo', .4),
      k(47.9, 'milo'), k(48.2, 'street', .4), k(55.3, 'street'), k(55.8, 'cam', .5)],
    fx: [{ t0: 11.4, t1: 12.3, type: 'nod' }, { t0: 25.3, t1: 26.2, type: 'nod' }, { t0: 38.4, t1: 39.2, type: 'nod' }, { t0: 47.5, t1: 48.0, type: 'laugh' }],
  },
};

// groove: off in the spoken intro (a light sway only), in on the drop; the cat grooves lower than the mouse
export const GROOVE = {
  milo: [[0, .12], [9.0, .12], [9.195, .7], [43.0, .7], [43.2, .2], [45.6, .2], [46.3, .8], [55.3, .8], [56.0, .35], [60, .25]],
  paco: [[0, .15], [9.0, .15], [9.195, .85], [41.1, .85], [41.3, .1], [45.6, .1], [46.4, .95], [55.3, .95], [56.0, .4], [60, .3]],
};

// carried props: anchor tracks (resolved in main.js)
export const CARRY = {
  maglietta: [{ t: 0, at: 'rest:maglietta' }, { t: 10.9, at: 'hang:milo:R:maglietta', blend: .12 }, { t: 14.1, at: 'rest:maglietta', blend: .18 }],
  scarpe: [{ t: 0, at: 'rest:scarpe' }, { t: 20.6, at: 'dangle:milo:R:scarpe', blend: .2 }, { t: 23.15, at: 'rest:scarpe', blend: .2 }],
  cappello: [{ t: 0, at: 'rest:cappello' }, { t: 28.45, at: 'hang:paco:R:cappello', blend: .12 }, { t: 29.1, at: 'head:paco:hat', blend: .22 }],
  glassesA: [{ t: 0, at: 'rest:glassesA' }, { t: 33.4, at: 'held:milo:R:glasses', blend: .12 }, { t: 33.95, at: 'head:milo:glasses', blend: .18 }],
  glassesB: [{ t: 0, at: 'rest:glassesB' }, { t: 32.85, at: 'held:paco:R:glasses', blend: .12 }, { t: 33.45, at: 'head:paco:glasses', blend: .18 },
    { t: 42.62, at: 'head:paco:glassesLow', blend: .12 }, { t: 46.35, at: 'head:paco:glasses', blend: .25 }],
  tag: [{ t: 0, at: 'hat:tag' }, { t: 41.45, at: 'hang:paco:L:tag', blend: .12 }, { t: 43.75, at: 'hat:tag', blend: .3 }],
};

// —— cameras: [t0, t1, name]. Cuts land on beats/phrase starts; moves follow the music ——
export const SHOTS = [
  [0, 2.25, 'open'],          // both already in frame, gentle dolly-in, no titles
  [2.25, 3.55, 'pacoCU'],     // "¿Qué te vas a poner?"
  [3.55, 5.4, 'miloCU'],      // "¡Quiero vestir a la italiana!"
  [5.4, 7.05, 'pacoCU2'],     // "¿Me enseñas algunas palabras?"
  [7.05, 9.195, 'miloPush'],  // "¡Claro, escucha!" — slow push-in, the finger on the pickup
  [9.195, 11.2, 'dropWide'],  // DROP: fast dolly-out to a low two-shot, the cat goes to the rack
  [11.2, 13.6, 'miloShirt'],  // "Maglietta…" — the cat shows the T-shirt
  [13.6, 15.72, 'pacoRack'],  // "¿Y cómo se dice pantalones?" — the mouse goes to the trousers
  [15.72, 18.12, 'trousers'], // "Pantaloni…" — the cat points, the mouse studies them
  [18.12, 20.62, 'trackWalk'], // lateral tracking, walking on the beat to the shoe table
  [20.62, 21.28, 'miloShoes'],
  [21.28, 22.8, 'shoesInsert'], // dedicated shot: the yellow sneakers, the singer's face kept in frame
  [22.8, 25.1, 'pacoJacket'], // "¿Y cómo se dice chaqueta?"
  [25.1, 27.32, 'jacketLow'], // "Giacca…" low angle, the twirl
  [27.32, 29.5, 'hatTrack'],  // "¿Y si me pongo un sombrero?" — to the hat stand, hat on
  [29.5, 31.85, 'mirror'],    // "Cappello…" — the mirror (real reflection), the cat sings beside it
  [31.85, 34.12, 'glassesTwo'], // "¿Y cómo se dice gafas de sol?" — both take glasses, short orbit
  [34.12, 36.4, 'miloCool'],  // "Occhiali da sole…" — rapper attitude
  [36.4, 38.75, 'pacoHero'],  // "¡Ya tengo mi estilo italiano!" low angle dolly-in
  [38.75, 41.05, 'twoStyle'], // "Sei elegante…"
  [41.05, 43.1, 'pacoTag'],   // "¿Y cuánto cuesta todo esto?" — the price tag
  [43.1, 45.75, 'miloLaugh'], // "¡Ah, ah! È meglio non saperlo."
  [45.75, 48.2, 'reaction'],
  [48.2, 55.3, 'strut'],      // the walk down the street on the beat (instrumental)
  [55.3, 99, 'finale'],       // final pose, crane up while the music fades
];

// —— kinetic typography layout per line: where the sung line goes and the hero word style ——
// place: 'low' (lower-middle band), 'high' (upper band), 'side' (beside the singer), 'auto' (solver picks)
export const TYPO = {
  lines: {
    i1: { place: 'low', style: 'pop' }, i2: { place: 'low', style: 'rise' }, i3: { place: 'low', style: 'pop' }, i4: { place: 'low', style: 'rise' },
    q1: { place: 'high', style: 'pop', big: ['camiseta?'] }, a1: { place: 'low', style: 'rise' },
    q2: { place: 'low', style: 'pop', big: ['pantalones?'] }, a2: { place: 'low', style: 'rise' },
    q3: { place: 'high', style: 'pop', big: ['zapatos?'] }, a3: { place: 'low', style: 'rise' },
    q4: { place: 'low', style: 'pop', big: ['chaqueta?'] }, a4: { place: 'low', style: 'rise' },
    q5: { place: 'high', style: 'pop', big: ['sombrero?'] }, a5: { place: 'low', style: 'rise' },
    q6: { place: 'low', style: 'pop', big: ['gafas', 'de', 'sol?'] }, a6: { place: 'low', style: 'rise' },
    q7: { place: 'low', style: 'pop' }, a7: { place: 'low', style: 'rise' }, q8: { place: 'high', style: 'pop' }, a8: { place: 'low', style: 'rise' },
  },
  // hero words: one entrance style each (never the same twice); anchor = what it sits next to
  heroes: {
    maglietta: { style: 'pop', anchor: 'obj:maglietta', tilt: -4 },
    pantaloni: { style: 'slide', from: 'left', anchor: 'obj:pantaloni', tilt: 0 },
    scarpe: { style: 'drop', anchor: 'obj:scarpe', tilt: 3 },
    giacca: { style: 'syll', anchor: 'singer', tilt: 0, syll: ['GIAC', 'CA'] },
    cappello: { style: 'rot', anchor: 'obj:cappello', tilt: -3 },
    'occhiali da sole': { style: 'wipe', anchor: 'singer', tilt: 0, size: 128 },
  },
};
