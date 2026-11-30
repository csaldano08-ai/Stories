// PACO — anthropomorphic grey mouse. Curious, humorous, energetic, expressive.
// Three design variants for approval: same rig and face controls, different proportion, ear size, snout and knitwear.
import { buildCharacter } from './body.js';
import { PAL } from '../../../engine/palette.js';

const base = {
  name: 'Paco',
  dims: { hipY: .75, spine: .13, chestH: .26, neckY: .04, neckLen: .075, shW: .165, shY: -.03, upper: .27, fore: .25, hipW: .078, thigh: .35, shin: .32, tailN: 14, tailSeg: .068 },
  body: { waist: [.14, .108], chest: [.168, .118], hip: [.162, .118], shoulder: .17, neck: .068, arm: [.056, .047, .038], leg: [.078, .06, .045] },
  hand: { palmLen: .072, w: .036, th: .022, spread: .023, fingerX: .002, ph1: .036, ph2: .03, fr: .0165 },
  foot: { w: .052, len: .1, shoe: false },
  col: {
    fur: PAL.pacoFur, light: PAL.pacoLight, pink: PAL.pink, nose: '#d9837a', brow: '#55545a', whisker: '#e9e4da',
    sclera: '#f6f2e8', iris: '#4a3328', iris2: '#6a4a36', socket: '#838186',
    sweater: PAL.mustard, rib: PAL.mustardDark, shirt: PAL.sand, trousers: PAL.blue,
    hand: PAL.pinkGrey, foot: PAL.pinkGrey, shoe: PAL.sand, sole: '#cdbfa6', cuff: PAL.blueLight, bandCol: PAL.sand,
  },
  outfit: { top: 'sweater', collar: 'crew', sleeve: 'long', hem: -.05 },
  tail: { r0: .024, r1: .009, seg: 5, color: () => PAL.pinkGrey },
  head: { kind: 'mouse', s: .95, snout: 1, ear: 1, seed: 31 },   // was 1.06: reduced ~10 % at the director's request (ep03) so it sits in proportion with the cat's head in close-ups
  ankleCol: PAL.pinkGrey,
  neckCol: PAL.pacoLight,
};

export const PACO = {
  A: { label: 'A · Classico', note: 'compact and lively, crew-neck mustard sweater with rib bands, navy trousers, bare feet', ...base },
  B: { label: 'B · Slanciato', note: 'taller and slimmer, bigger ears, longer snout, roll-neck sweater, sand sneakers',
    ...base,
    dims: { ...base.dims, hipY: .82, thigh: .385, shin: .355, chestH: .27, upper: .29, fore: .27 },
    body: { ...base.body, waist: [.128, .1], chest: [.158, .112], hip: [.15, .11], arm: [.052, .044, .036], leg: [.073, .056, .042] },
    foot: { w: .05, len: .105, shoe: true },
    outfit: { top: 'sweater', collar: 'roll', sleeve: 'long', hem: -.06 },
    head: { kind: 'mouse', s: 1.0, snout: 1.18, ear: 1.16, seed: 33 } },
  C: { label: 'C · Geometrico', note: 'bolder head, V-neck over a sand collar, geometric zig-zag chest band, rolled trouser cuffs, terracotta sneakers',
    ...base,
    dims: { ...base.dims, hipY: .73, chestH: .27, shW: .172 },
    body: { ...base.body, chest: [.176, .122], shoulder: .18, arm: [.058, .049, .039] },
    foot: { w: .054, len: .102, shoe: true },
    outfit: { top: 'sweater', collar: 'vee', sleeve: 'long', hem: -.05, cuff: true, band: [.34, .44, .52, .6] },
    col: { ...base.col, shoe: PAL.terracotta, sole: '#9c5a35' },
    head: { kind: 'mouse', s: 1.12, snout: .9, ear: .96, seed: 37 } },
};

export const buildPaco = v => buildCharacter(PACO[v] ?? PACO.A);
