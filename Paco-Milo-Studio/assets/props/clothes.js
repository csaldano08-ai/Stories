// Episode 03 props — clothes and accessories in the Mediterranean Low Poly language (faceted, vertex colours, no
// textures except the printed price tag). Each item's colour is the colour of its word in the kinetic subtitles,
// so word and object read as one thing: maglietta orange, pantaloni light blue, scarpe yellow, giacca green,
// cappello violet, occhiali coral.
// Origins: hanger items at the TOP of the hook (the point a hand grips); shoes at the sole centre; the hat at the
// centre of its inner rim (where it sits on a head); glasses at the bridge, lenses facing +z.
import * as THREE from 'three';
import { blob, tube, plate, disc, mesh, DEG } from '../../engine/facet.js';

export const WORD_COL = { maglietta: '#FF8A3D', pantaloni: '#5EC8F2', scarpe: '#FFD23F', giacca: '#5DBB63', cappello: '#A77BF3', occhiali: '#FF7A85' };
const CREAM = '#F6EFE0', WOODH = '#9A7247', METAL = '#B9B4AC';

export function hanger(seed = 600) {
  const g = new THREE.Group();
  const hook = mesh(tube({ rings: [{ y: 0, rx: .006, rz: .006 }, { y: -.06, rx: .006, rz: .006 }], seg: 4, color: METAL, seed, cj: 0 }));
  g.add(hook);
  const top = mesh(tube({ rings: [{ y: 0, rx: .012, rz: .006 }, { y: -.02, rx: .012, rz: .006 }], seg: 4, color: METAL, seed, cj: 0 }));
  top.rotation.z = 90 * DEG; top.position.set(-.006, 0, 0); g.add(top);
  for (const sx of [-1, 1]) {   // the two sloping arms of a wooden hanger
    const arm = mesh(tube({ rings: [{ y: 0, rx: .011, rz: .009 }, { y: .2, rx: .01, rz: .008 }], seg: 5, color: WOODH, seed: seed + 2, cj: .02 }));
    arm.position.set(0, -.065, 0); arm.rotation.z = sx * -72 * DEG; g.add(arm);
  }
  return g;
}

// the T-shirt: a faceted T silhouette on a hanger, a contrasting stripe so it reads at small size
export function tshirt(color = WORD_COL.maglietta, seed = 610) {
  const g = new THREE.Group(); g.add(hanger(seed));
  const pts = [[-.09, 0], [-.2, -.04], [-.27, -.16], [-.2, -.2], [-.16, -.14], [-.16, -.5], [.16, -.5], [.16, -.14], [.2, -.2], [.27, -.16], [.2, -.04], [.09, 0], [.05, -.04], [-.05, -.04]];
  const body = mesh(plate({ pts, depth: .035, color, cj: .03, seed: seed + 1 })); body.position.set(0, -.07, 0); g.add(body);
  const stripe = mesh(plate({ pts: [[-.16, -.27], [.16, -.27], [.16, -.33], [-.16, -.33]], depth: .04, color: CREAM, cj: .02, seed: seed + 2 }));
  stripe.position.set(0, -.07, .002); g.add(stripe);
  const collar = mesh(plate({ pts: [[-.09, 0], [-.05, -.04], [.05, -.04], [.09, 0], [.06, .006], [0, -.03], [-.06, .006]], depth: .042, color: CREAM, cj: .02, seed: seed + 3 }));
  collar.position.set(0, -.07, .001); g.add(collar);
  return g;
}

// trousers folded over the hanger bar: two legs hanging, a waistband fold on top
export function trousers(color = WORD_COL.pantaloni, seed = 620) {
  const g = new THREE.Group(); g.add(hanger(seed));
  const legs = mesh(plate({ pts: [[-.16, 0], [.16, 0], [.17, -.5], [.03, -.5], [0, -.12], [-.03, -.5], [-.17, -.5]], depth: .045, color, cj: .035, seed: seed + 1 }));
  legs.position.set(0, -.1, 0); g.add(legs);
  const fold = mesh(plate({ pts: [[-.17, .02], [.17, .02], [.16, -.06], [-.16, -.06]], depth: .055, color: new THREE.Color(color).multiplyScalar(.82).getStyle(), cj: .02, seed: seed + 2 }));
  fold.position.set(0, -.1, 0); g.add(fold);
  for (const sx of [-1, 1]) {   // cuffs
    const cuff = mesh(plate({ pts: [[-.07, 0], [.07, 0], [.07, -.035], [-.07, -.035]], depth: .05, color: CREAM, cj: .02, seed: seed + 3 }));
    cuff.position.set(sx * .1, -.565, 0); g.add(cuff);
  }
  return g;
}

function sneaker(color, seed) {   // side profile reads as a shoe: long sole, low toe, high heel collar with a dark opening
  const g = new THREE.Group();
  const sole = mesh(blob({ detail: 1, r: [.048, .016, .112], color: '#F7F3EA', seed, jitter: .02, cj: .02 })); sole.position.y = .016; g.add(sole);
  const up = mesh(blob({ detail: 1, r: [.044, .048, .1], color, seed: seed + 1, jitter: .03, cj: .03,
    shape: (q, n) => { if (n.z > 0) q.y *= 1 - .62 * n.z; else q.y *= 1 + .12 * -n.z; if (n.y < 0) q.y *= .5; } }));
  up.position.set(0, .046, -.004); g.add(up);
  const toe = mesh(blob({ detail: 1, r: [.04, .022, .04], color: '#F7F3EA', seed: seed + 4, jitter: .02, cj: .02 })); toe.position.set(0, .03, .075); g.add(toe);
  const collar = mesh(disc({ r: .03, sx: 1, sy: 1.35, seg: 7, depth: .01, color: '#2f2a26', seed: seed + 5 })); collar.rotation.x = -82 * DEG; collar.position.set(0, .094, -.05); g.add(collar);
  for (let k = 0; k < 3; k++) { const l = mesh(plate({ pts: [[-.022, 0], [.022, 0], [.022, -.008], [-.022, -.008]], depth: .006, color: CREAM, cj: .02, seed: seed + 6 + k })); l.rotation.x = -58 * DEG; l.position.set(0, .078 - k * .011, .002 + k * .02); g.add(l); }
  const stripe = mesh(plate({ pts: [[-.05, .0], [.04, .025], [.045, .01], [-.045, -.012]], depth: .092, color: CREAM, cj: .02, seed: seed + 3 }));
  stripe.rotation.y = 90 * DEG; stripe.position.set(0, .05, 0); g.add(stripe);
  return g;
}
// a pair, side by side, origin under the pair's centre
export function sneakers(color = WORD_COL.scarpe, seed = 630) {
  const g = new THREE.Group();
  const a = sneaker(color, seed); a.position.set(-.06, 0, 0); a.rotation.y = 6 * DEG; g.add(a);
  const b = sneaker(color, seed + 10); b.position.set(.065, 0, .015); b.rotation.y = -4 * DEG; g.add(b);
  return g;
}

// a trilby with a narrow brim (fits between the mouse's ears), violet with a cream band
export function hat(color = WORD_COL.cappello, seed = 640) {
  const g = new THREE.Group();
  const brim = mesh(disc({ r: .17, sx: 1, sy: 1.12, seg: 12, depth: .014, color, cj: .03, seed }));
  brim.rotation.x = -90 * DEG; brim.position.y = .006; g.add(brim);
  const crown = mesh(tube({ rings: [{ y: 0, rx: .112, rz: .124 }, { y: .1, rx: .1, rz: .11 }, { y: .13, rx: .07, rz: .085 }], seg: 9, color, cj: .03, seed: seed + 1, caps: [false, true], dome: .25 }));
  g.add(crown);
  const band = mesh(tube({ rings: [{ y: .012, rx: .116, rz: .128 }, { y: .04, rx: .113, rz: .125 }], seg: 9, color: CREAM, cj: .02, seed: seed + 2, caps: [false, false] }));
  g.add(band);
  return g;
}

// sunglasses sized per face: sep = distance between the lens centres, lw/lh = lens size, arm = temple length
export function sunglasses({ sep = .2, lw = .1, lh = .07, arm = .2, color = WORD_COL.occhiali, seed = 650 } = {}) {
  const g = new THREE.Group();
  const lensMat = new THREE.MeshStandardMaterial({ color: '#1c2430', roughness: .18, metalness: .35, flatShading: true });
  for (const sx of [-1, 1]) {
    const pts = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2; const r = 1 - .14 * Math.max(0, Math.sin(a)); return [Math.cos(a) * lw / 2 * (1 + .06 * sx * Math.cos(a)), Math.sin(a) * lh / 2 * r]; });
    const rim = mesh(plate({ pts: pts.map(([x, y]) => [x * 1.18, y * 1.22]), depth: .01, color, cj: .02, seed: seed + sx }));
    rim.position.set(sx * sep / 2, 0, 0); g.add(rim);
    const lens = new THREE.Mesh(plate({ pts, depth: .013, color: '#ffffff', cj: 0, seed: seed + 3 }), lensMat); lens.castShadow = true;
    lens.position.set(sx * sep / 2, 0, .002); g.add(lens);
    const temple = mesh(tube({ rings: [{ y: 0, rx: .006, rz: .005 }, { y: arm, rx: .005, rz: .004 }], seg: 4, color, cj: 0, seed: seed + 5 }));
    temple.rotation.x = -90 * DEG; temple.position.set(sx * (sep / 2 + lw * .58), lh * .18, -.004); g.add(temple);
  }
  const bridge = mesh(tube({ rings: [{ y: 0, rx: .007, rz: .006 }, { y: sep - lw * 1.1, rx: .007, rz: .006 }], seg: 4, color, cj: 0, seed: seed + 7 }));
  bridge.rotation.z = -90 * DEG; bridge.position.set(-(sep - lw * 1.1) / 2, lh * .2, 0); g.add(bridge);
  return g;
}

// a price tag on a string; the only printed texture in the episode (the comic reveal)
export function priceTag(text = '€ 1.999', seed = 660) {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const x = cv.getContext('2d');
  x.fillStyle = '#FFF6E2'; x.fillRect(0, 0, 256, 160);
  x.fillStyle = '#D33A3A'; x.font = '800 66px Montserrat'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 88);
  x.fillStyle = '#3b3b3b'; x.beginPath(); x.arc(24, 80, 9, 0, 7); x.fill();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(.16, .1), new THREE.MeshStandardMaterial({ map: tex, roughness: .8, side: THREE.DoubleSide }));
  card.castShadow = true; card.position.set(.08, -.06, 0); g.add(card);
  const str = mesh(tube({ rings: [{ y: 0, rx: .0025, rz: .0025 }, { y: .07, rx: .0025, rz: .0025 }], seg: 3, color: '#3b3b3b', cj: 0, seed }));
  str.rotation.z = 125 * DEG; g.add(str);
  return g;
}
