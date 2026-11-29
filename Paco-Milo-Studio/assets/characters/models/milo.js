// MILO — anthropomorphic orange tabby cat. Confident, charismatic, theatrical.
// Three design variants for approval; they share palette logic, rig and face controls, and differ in proportion,
// facet density, head geometry and costume cut.
import { buildCharacter } from './body.js';
import { PAL } from '../../../engine/palette.js';

const base = {
  name: 'Milo',
  dims: { hipY: .93, spine: .15, chestH: .3, neckY: .045, neckLen: .1, shW: .195, shY: -.035, upper: .31, fore: .29, hipW: .088, thigh: .42, shin: .4, tailN: 11, tailSeg: .082 },
  body: { waist: [.148, .108], chest: [.198, .132], hip: [.168, .118], shoulder: .2, neck: .076, arm: [.062, .051, .041], leg: [.085, .066, .05] },
  hand: { palmLen: .085, w: .042, th: .025, spread: .027, fingerX: .002, ph1: .042, ph2: .034, fr: .0195 },
  foot: { w: .058, len: .105, shoe: false },
  col: {
    fur: PAL.miloFur, stripe: PAL.miloStripe, cream: PAL.cream, pink: '#e09a86', nose: '#c2705f', brow: '#8a4424', whisker: '#f3ead8',
    sclera: '#efe4c4', iris: '#cf9128', iris2: '#e8b84a', socket: '#c46d33',
    jacket: PAL.olive, jacket2: PAL.oliveLight, shirt: PAL.sand, scarf: PAL.blue, button: '#3b3a2c', trousers: PAL.charcoal,
    hand: PAL.cream, pad: '#d9907e', foot: PAL.cream, shoe: '#7a4a32', sole: '#3a2a22', cuff: PAL.sand, pocketSq: PAL.mustard, tie: PAL.blue,
  },
  outfit: { top: 'jacket', scarf: true, sleeve: 'long', hem: -.085 },
  tail: { r0: .046, r1: .022, seg: 6 },
  head: { kind: 'cat', s: 1, cheek: .17, muzzle: .09, seed: 11 },
  neckCol: PAL.cream,
};
// tabby rings along the tail, cream tip
const tabby = (i, n) => i >= n - 2 ? PAL.cream : (i % 2 ? PAL.miloStripe : PAL.miloFur);

export const MILO = {
  A: { label: 'A · Scultura', note: 'balanced proportions, papercraft facets, open-collar jacket with a blue neckerchief',
    ...base, tail: { ...base.tail, color: tabby } },
  B: { label: 'B · Elegante', note: 'taller and slimmer, smaller head, longer muzzle, sand shirt and blue tie, mustard pocket square, loafers',
    ...base,
    dims: { ...base.dims, hipY: 1.0, thigh: .46, shin: .44, chestH: .31, upper: .33, fore: .31, shW: .19 },
    body: { ...base.body, waist: [.138, .1], chest: [.188, .126], hip: [.158, .112], arm: [.058, .048, .039], leg: [.08, .062, .047] },
    foot: { w: .056, len: .11, shoe: true },
    outfit: { top: 'jacket', tie: true, pocket: true, sleeve: 'long', hem: -.11, vDepth: .38, buttons: [.07, -.01] },
    head: { kind: 'cat', s: .93, cheek: .13, muzzle: .095, wide: .95, seed: 13 },
    tail: { ...base.tail, r0: .042, r1: .02, color: (i, n) => i >= n - 1 ? PAL.cream : PAL.miloFur } },
  C: { label: 'C · Geometrico', note: 'bolder and wider head, big cheek tufts, short muzzle, rolled sleeves, striped Mediterranean tee, cuffed trousers',
    ...base,
    dims: { ...base.dims, hipY: .9, thigh: .41, shin: .39, shW: .205 },
    body: { ...base.body, chest: [.205, .136], shoulder: .21, arm: [.064, .053, .043] },
    outfit: { top: 'jacket', sleeve: 'rolled', cuff: true, hem: -.07, vDepth: .36,
      shirtFn: M => (Math.floor((M.y - .1) / .028) % 2 === 0 ? PAL.sand : PAL.blue), buttons: [.05] },
    col: { ...base.col, shirt: PAL.sand },
    head: { kind: 'cat', s: 1.08, cheek: .32, muzzle: .06, seed: 17 },
    tail: { ...base.tail, r0: .05, r1: .024, color: tabby } },
};

export const buildMilo = v => buildCharacter(MILO[v] ?? MILO.A);
