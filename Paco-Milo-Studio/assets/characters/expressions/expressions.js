// Facial expression presets for the face rig (assets/characters/rigs/face.js).
// brow.ang > 0 drops the inner end (cross / determined), < 0 lifts it (worried / sad); lid.slant follows the same sign.
// Per-side keys (upL, upR, angL, angR, loL, loR, slantL, slantR) override the shared value for asymmetric looks.
export const EXPR = {
  neutral:   { lid: { up: .12, lo: .05 }, brow: { up: 0, ang: 0 }, mouth: { smile: .15 } },
  happy:     { lid: { up: .06, lo: .32 }, brow: { up: .35, ang: -4 }, mouth: { open: .32, smile: .95, wide: .45, teeth: .8 }, ears: { perk: .4 } },
  laugh:     { lid: { up: .58, lo: .5 }, brow: { up: .6, ang: -8 }, mouth: { open: .72, smile: .85, wide: .45, teeth: 1 }, look: [0, .2], ears: { perk: .3 } },
  surprised: { lid: { up: 0, lo: 0 }, brow: { up: 1, ang: -6 }, mouth: { open: .62, round: .9, smile: 0 }, ears: { perk: 1 } },
  curious:   { lid: { up: .1, lo: .12 }, brow: { upL: .85, upR: .05, ang: 0 }, mouth: { smile: .25, open: .06, round: .3 }, look: [.45, .1], ears: { perkL: .8, perkR: .2 } },
  skeptical: { lid: { upL: .15, upR: .48, lo: .15 }, brow: { upL: .65, upR: -.35, angL: -6, angR: 10 }, mouth: { smile: -.25, wide: -.15 }, look: [-.35, 0] },
  worried:   { lid: { up: .22, lo: .05, slant: -8 }, brow: { up: .45, ang: -15 }, mouth: { smile: -.55, open: .1, wide: -.1 }, ears: { droop: .5 } },
  determined:{ lid: { up: .34, lo: .12, slant: 8 }, brow: { up: -.45, ang: 14 }, mouth: { smile: -.2, wide: .25 }, ears: { perk: -.4 } },
  singing:   { lid: { up: .28, lo: .22 }, brow: { up: .55, ang: -7 }, mouth: { open: .72, round: .35, smile: .45, teeth: .6 }, look: [0, .3] },
  listening: { lid: { up: .14, lo: .08 }, brow: { up: .2, ang: -3 }, mouth: { smile: .3 }, ears: { perk: .7 }, look: [.35, 0] },
};
