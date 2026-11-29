// face.js — ONE set of facial controls for all six concepts. Each concept maps these numbers onto its own
// technique (morph targets, lid shells, Canvas paths, puppet part swaps), so an expression or a lip-sync track
// written once plays on every design and survives hair / glasses / clothing changes.
//
// brow{L,R}:  raise (−1 down … +1 up), tilt (+ = inner end up = sad/worried, − = inner end down = angry), squash (0…1)
// lid{L,R}:   up (0 open … 1 closed), lo (0 … 1 raised lower lid, smile squint)
// gaze:       [x, y] (−1 … 1), pupil (0.6 … 1.4 size), tremble (0…1 comic fear)
// mouth:      open (0…1), smile (−1 frown … +1 grin), wide (−1 narrow … +1 wide), round (0…1 "o"), asym (−1…1 crooked),
//             teeth (0 none, 1 upper, 2 both / clenched), tongue (0…1)
// cheek:      puff (0…1), blush (0…1)
// fx:         sweat (0…1 drops), stink (0…1 smell lines), hearts (0…1), shock (0…1 burst lines), question (0…1 ?), vein (0…1 anger mark)
export function neutralFace() {
  return {
    browL: { raise: 0, tilt: 0, squash: 0 }, browR: { raise: 0, tilt: 0, squash: 0 },
    lidL: { up: .22, lo: .05 }, lidR: { up: .22, lo: .05 },   // lazy: lids always a bit heavy
    gaze: [0, 0], pupil: 1, tremble: 0,
    mouth: { open: 0, smile: .05, wide: 0, round: 0, asym: .15, teeth: 0, tongue: 0 },
    cheek: { puff: 0, blush: 0 },
    fx: { sweat: .25, stink: .35, hearts: 0, shock: 0, question: 0, vein: 0 },
  };
}
const merge = (a, b) => { const o = JSON.parse(JSON.stringify(a)); for (const k in b) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) ? { ...o[k], ...b[k] } : b[k]; return o; };
const both = (brow, lid) => ({ ...(brow ? { browL: brow, browR: brow } : {}), ...(lid ? { lidL: lid, lidR: lid } : {}) });

// the ten required expressions (same values for every concept)
export const EXPRESSIONS = {
  neutro: {},
  felice: { ...both({ raise: .35, tilt: .1 }, { up: .1, lo: .45 }), mouth: { open: .35, smile: .95, wide: .45, teeth: 1, asym: .1 }, cheek: { blush: .15 } },
  innamorato: { ...both({ raise: .55, tilt: .45 }, { up: .32, lo: .3 }), gaze: [0, .25], pupil: 1.35, mouth: { open: .12, smile: .7, wide: -.1, asym: .35 }, cheek: { blush: 1 }, fx: { hearts: 1 } },
  imbarazzato: { browL: { raise: .2, tilt: .6 }, browR: { raise: .3, tilt: .55 }, ...both(null, { up: .3, lo: .25 }), gaze: [-.75, -.45], mouth: { open: .08, smile: .35, wide: .55, asym: -.55, teeth: 2 }, cheek: { blush: .9 }, fx: { sweat: 1 } },
  preoccupato: { ...both({ raise: .4, tilt: .85 }, { up: .12, lo: .1 }), gaze: [.15, -.2], pupil: .85, mouth: { open: .18, smile: -.55, wide: .25, asym: .3, teeth: 2 }, fx: { sweat: .9 } },
  arrabbiato: { ...both({ raise: -.75, tilt: -.95, squash: .6 }, { up: .38, lo: .3 }), pupil: .7, mouth: { open: .45, smile: -.75, wide: .7, teeth: 2 }, cheek: { puff: .2, blush: .35 }, fx: { vein: 1 } },
  sorpreso: { ...both({ raise: 1, tilt: .2 }, { up: 0, lo: 0 }), pupil: .62, mouth: { open: .9, smile: 0, wide: -.35, round: .85 }, fx: { shock: 1 } },
  confuso: { browL: { raise: .85, tilt: .1 }, browR: { raise: -.45, tilt: -.3, squash: .3 }, lidL: { up: .05, lo: 0 }, lidR: { up: .45, lo: .2 }, gaze: [.4, .5], mouth: { open: .1, smile: -.25, wide: .1, asym: .9, round: .2 }, fx: { question: 1 } },
  terrorizzato: { ...both({ raise: 1, tilt: 1 }, { up: 0, lo: 0 }), pupil: .5, tremble: 1, mouth: { open: 1, smile: -.6, wide: .6, round: .25, teeth: 2 }, fx: { sweat: 1, shock: .7, stink: .8 } },
  determinato: { ...both({ raise: -.4, tilt: -.6, squash: .3 }, { up: .28, lo: .22 }), gaze: [0, .05], mouth: { open: 0, smile: .4, wide: .35, asym: -.35 }, cheek: { puff: .15 } },
};
export const EXPR_ORDER = ['neutro', 'felice', 'innamorato', 'imbarazzato', 'preoccupato', 'arrabbiato', 'sorpreso', 'confuso', 'terrorizzato', 'determinato'];
export const face = name => merge(neutralFace(), EXPRESSIONS[name] || {});

// visemes (Italian vowels + closed/teeth shapes) — the mouth part only, layered on the current expression
export const VISEMES = {
  rest: { open: 0, round: 0, wide: 0 }, A: { open: .85, round: .1, wide: .2 }, E: { open: .45, round: 0, wide: .65 },
  I: { open: .25, round: 0, wide: .85 }, O: { open: .6, round: .8, wide: -.3 }, U: { open: .3, round: 1, wide: -.6 },
  MBP: { open: 0, round: 0, wide: -.1 }, FV: { open: .12, teeth: 1, wide: .2 }, S: { open: .12, teeth: 2, wide: .55 },
};
export function withViseme(F, v, w = 1) { const o = JSON.parse(JSON.stringify(F)), m = VISEMES[v] || VISEMES.rest; for (const k in m) o.mouth[k] = (o.mouth[k] ?? 0) * (1 - w) + m[k] * w; return o; }
export const blink = (F, u) => { const o = JSON.parse(JSON.stringify(F)); o.lidL.up = o.lidL.up + (1 - o.lidL.up) * u; o.lidR.up = o.lidR.up + (1 - o.lidR.up) * u; return o; };
