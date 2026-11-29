// matteo.js — Matteo's identity as DATA. Every concept builds its look from this object; the series will change it
// episode by episode through the viewers' votes (hair, clothes, glasses, skin, weight, posture) without touching the rig.
export const MATTEO = {
  name: 'Matteo', age: 22,
  build: { weight: .85, slouch: .7 },            // weight 0 (slim) … 1 (heavy): torso/belly/limb girth only, never bone lengths
  skin: { base: '#f0bf98', shade: '#d6936f', pimples: 14, pimpleSeed: 7, stubble: .35, shine: .55, eyebags: .7 },
  hair: { style: 'mess', color: '#5a3a24', shade: '#3e2616', grease: .7 },   // 'mess' (start) | 'short' | 'side' | 'buzz' — future votes
  glasses: { style: 'thick', frame: '#262330', lens: 'coke', magnify: 1.28, tape: true },   // magnify: eyes look bigger behind the lenses
  top: { kind: 'hoodie', color: '#4b5a3e', shade: '#38442e', emblem: 'gg', stains: 3, tight: .8 },   // hoodie a size too small over the belly
  tee: { color: '#2b2d33' },
  pants: { kind: 'joggers', color: '#3b3f4a', shade: '#2b2e37' },
  shoes: { color: '#e9e6dd', sole: '#bcb7ab', accent: '#c94b3b' },
  headset: { on: 'neck', color: '#1f2026', accent: '#7cf5d0' },              // 'neck' | 'head' | 'off'
  props: { can: true },                                                      // energy-drink can on the desk
};
// what a vote can change later, with the allowed range (the rig ignores all of it)
export const MODULES = {
  hair: ['mess', 'short', 'side', 'buzz'], glasses: ['thick', 'thin', 'none'], top: ['hoodie', 'tee', 'shirt'],
  headset: ['neck', 'head', 'off'], weight: [.45, 1], pimples: [0, 20], posture: [0, 1],
};
export const SOFIA_HINT = { age: 23, hair: '#2a1d17', top: '#c9553f', skin: '#e5b08a' };
