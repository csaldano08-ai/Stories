// Mouth shapes for Spanish and Italian speech and singing. Values drive face.js mouth controls:
// open (jaw), wide (corners out), round (lips forward / narrow), teeth (upper teeth shown), tongue.
// Both languages are vowel-led: the five vowels carry most of the visible shape; consonants are brief closures between them.
export const VISEME = {
  rest: { open: 0,   wide: 0,    round: 0,   teeth: 0 },
  A:    { open: .85, wide: .2,   round: 0,   teeth: .4 },    // a
  E:    { open: .48, wide: .6,   round: 0,   teeth: .7 },    // e, è, é
  I:    { open: .24, wide: .9,   round: 0,   teeth: 1 },     // i, y (vowel)
  O:    { open: .58, wide: -.25, round: .85, teeth: .2 },    // o, ò, ó
  U:    { open: .26, wide: -.55, round: 1,   teeth: 0 },     // u, ú
  MBP:  { open: 0,   wide: -.08, round: .1,  teeth: 0 },     // m, b, p (es: b/v) — lips sealed
  FV:   { open: .1,  wide: .25,  round: 0,   teeth: 1 },     // f, v (it)
  LDTN: { open: .36, wide: .2,   round: 0,   teeth: .6, tongue: 1 },   // l, d, t, n, ñ
  S:    { open: .14, wide: .5,   round: 0,   teeth: 1 },     // s, z, c+e/i
  R:    { open: .3,  wide: .1,   round: .1,  teeth: .4, tongue: .6 },  // r, rr
  CH:   { open: .24, wide: -.15, round: .5,  teeth: .8 },    // ch, ci/ce (it), sci, gli, ll, y (consonant)
  K:    { open: .34, wide: .15,  round: 0,   teeth: .3 },    // c, k, q, g, j, gu
};

// letters / digraphs → viseme, longest match first (lower-case, accents kept)
const MAP = [
  ['sci', 'CH'], ['sce', 'CH'], ['gli', 'CH'], ['gn', 'LDTN'], ['ch', 'CH'], ['ll', 'CH'], ['rr', 'R'], ['qu', 'K'], ['gu', 'K'], ['ci', 'CH'], ['ce', 'CH'], ['gi', 'CH'], ['ge', 'CH'],
  ['a', 'A'], ['á', 'A'], ['à', 'A'], ['e', 'E'], ['é', 'E'], ['è', 'E'], ['i', 'I'], ['í', 'I'], ['ì', 'I'], ['y', 'I'], ['o', 'O'], ['ó', 'O'], ['ò', 'O'], ['u', 'U'], ['ú', 'U'], ['ù', 'U'], ['ü', 'U'],
  ['m', 'MBP'], ['b', 'MBP'], ['p', 'MBP'], ['f', 'FV'], ['v', 'FV'], ['l', 'LDTN'], ['d', 'LDTN'], ['t', 'LDTN'], ['n', 'LDTN'], ['ñ', 'LDTN'],
  ['s', 'S'], ['z', 'S'], ['x', 'S'], ['r', 'R'], ['c', 'K'], ['k', 'K'], ['q', 'K'], ['g', 'K'], ['j', 'K'], ['h', null],
];
export function visemesOf(word, lang = 'it') {
  const w = word.toLowerCase().normalize('NFC'), out = [];
  for (let i = 0; i < w.length;) {
    const m = MAP.find(([k]) => w.startsWith(k, i));
    if (!m) { i++; continue; }
    // ci/ce/gi/ge: Spanish c+e/i is S, g+e/i is K (jota); Italian is CH. Keep the vowel that follows.
    let v = m[1];
    if (lang === 'es' && ['ci', 'ce'].includes(m[0])) v = 'S';
    if (lang === 'es' && ['gi', 'ge'].includes(m[0])) v = 'K';
    if (v) out.push(v);
    if (['ci', 'ce', 'gi', 'ge'].includes(m[0])) { out.push(m[0][1] === 'i' ? 'I' : 'E'); }
    i += m[0].length;
  }
  return out;
}
