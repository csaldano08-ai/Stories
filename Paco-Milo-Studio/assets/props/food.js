// Episode 02 food props — Mediterranean Low Poly, built in code like every other asset.
// Every builder returns a Group whose origin is the object's base centre, sized to be held in a hand
// (the holder scales them slightly up for display shots). Translucency is kept controlled: one dedicated
// material per translucent prop, never the shared MAT (brief §10: "riflessi e trasparenze controllate").
import * as THREE from 'three';
import { blob, tube, plate, disc, mesh, DEG } from '../../engine/facet.js';
import { PAL } from '../../engine/palette.js';

const CRUST = '#C98A4A', CRUMB = '#EFDFB9', MILK = '#F7F3EA', GLASS = '#DCE8EE';
const glassMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .28, metalness: 0, transparent: true, opacity: .72, depthWrite: false });

// pan → pane: a pagnotta with three cream slashes on the crust
export function bread() {
  const g = new THREE.Group();
  const loaf = mesh(blob({ detail: 1, r: [.15, .085, .1], color: CRUST, seed: 301, jitter: .1, shape: (q, n) => { if (n.y < -.2) { q.y *= .55; } } }));
  loaf.position.y = .075; g.add(loaf);
  for (const k of [-1, 0, 1]) {
    const cut = mesh(plate({ pts: [[-.012, 0], [.012, 0], [.009, .072], [-.009, .072]], depth: .012, color: CRUMB, cj: .05, seed: 303 + k }));
    cut.position.set(k * .052, .128, .052 - Math.abs(k) * .012); cut.rotation.set(-62 * DEG, 0, k * 14 * DEG); g.add(cut);
  }
  return g;
}

// leche → latte: a faceted glass of milk (translucent glass, milk inside, a white top disc)
export function milkGlass() {
  const g = new THREE.Group(), gm = glassMat();
  const glass = mesh(tube({ rings: [{ y: 0, rx: .047, rz: .047 }, { y: .145, rx: .058, rz: .058 }], seg: 8, color: GLASS, cj: .015, seed: 310, caps: [true, false] }), gm);
  g.add(glass);
  const milk = mesh(tube({ rings: [{ y: .008, rx: .04, rz: .04 }, { y: .118, rx: .051, rz: .051 }], seg: 8, color: MILK, cj: .012, seed: 311 }));
  g.add(milk);
  const top = mesh(disc({ r: .051, seg: 8, depth: .008, color: '#FFFDF6', cj: .01, seed: 312 })); top.rotation.x = -90 * DEG; top.position.y = .122; g.add(top);
  return g;
}

// manzana → mela: a red apple with a dimple, a stem and one olive leaf
export function apple() {
  const g = new THREE.Group();
  const body = mesh(blob({ detail: 1, r: [.062, .058, .062], color: '#C4452F', seed: 315, jitter: .07, shape: (q, n) => { if (n.y > .75) q.y -= .016 * (n.y - .75) / .25; } }));
  body.position.y = .058; g.add(body);
  const stem = mesh(tube({ rings: [{ y: 0, rx: .006, rz: .006 }, { y: .03, rx: .005, rz: .005, x: .008 }], seg: 4, color: '#6B4A2B', seed: 316 }));
  stem.position.set(0, .1, 0); g.add(stem);
  const leaf = mesh(plate({ pts: [[0, 0], [.03, .012], [.055, 0], [.03, -.012]], depth: .005, color: PAL.oliveLight, seed: 317 }));
  leaf.position.set(.012, .122, 0); leaf.rotation.set(-50 * DEG, 0, 14 * DEG); g.add(leaf);
  return g;
}

// agua → acqua: a translucent water bottle with a blue cap (controlled reflections, no caustics)
export function waterBottle() {
  const g = new THREE.Group(), gm = glassMat(); gm.opacity = .6; gm.roughness = .2;
  const body = mesh(tube({ rings: [{ y: 0, rx: .05, rz: .05 }, { y: .13, rx: .052, rz: .052 }, { y: .175, rx: .03, rz: .03 }, { y: .215, rx: .021, rz: .021 }], seg: 8, color: '#CFE4EC', cj: .012, seed: 320, caps: [true, false] }), gm);
  g.add(body);
  const water = mesh(tube({ rings: [{ y: .006, rx: .044, rz: .044 }, { y: .115, rx: .046, rz: .046 }], seg: 8, color: '#7FB5CC', cj: .02, seed: 321 }));
  g.add(water);
  const cap = mesh(tube({ rings: [{ y: .215, rx: .023, rz: .023 }, { y: .245, rx: .023, rz: .023 }], seg: 8, color: PAL.blue, cj: .03, seed: 322 }));
  g.add(cap);
  return g;
}

// fresa → fragola: a strawberry with cream seeds and a green crown
export function strawberry() {
  const g = new THREE.Group();
  const body = mesh(blob({ detail: 1, r: [.055, .07, .055], color: '#C73B33', seed: 325, jitter: .08, shape: (q, n) => { if (n.y < 0) { q.x *= 1 + .18 * -n.y; q.z *= 1 + .18 * -n.y; } } }));
  body.position.y = .062; g.add(body);
  for (let k = 0; k < 9; k++) {
    const a = k * 2.23 + .7, yy = .032 + (k % 3) * .028;
    const seed = mesh(blob({ detail: 0, r: [.005, .007, .003], color: '#F2E3C8', seed: 326 + k, jitter: 0 }));
    const rr = .052 * (1 - Math.abs(yy - .055) * 3);
    seed.position.set(Math.cos(a) * rr, yy + .018, Math.sin(a) * rr); g.add(seed);
  }
  for (let k = 0; k < 5; k++) {
    const a = k * 2 * Math.PI / 5;
    const leaf = mesh(plate({ pts: [[0, 0], [.02, .008], [.038, 0], [.02, -.008]], depth: .004, color: PAL.olive, seed: 332 + k }));
    leaf.position.set(Math.cos(a) * .012, .124, Math.sin(a) * .012); leaf.rotation.set(-20 * DEG, -a, 0, 'YXZ'); g.add(leaf);
  }
  return g;
}

// helado → gelato: a waffle cone with two chocolate scoops and a drip
export function gelatoCone() {
  const g = new THREE.Group();
  const cone = mesh(tube({ rings: [{ y: 0, rx: .004, rz: .004 }, { y: .15, rx: .052, rz: .052 }], seg: 7, color: '#D9A86A', cj: .05, seed: 340 }));
  g.add(cone);
  const rim = mesh(tube({ rings: [{ y: .148, rx: .055, rz: .055 }, { y: .162, rx: .057, rz: .057 }], seg: 7, color: '#C08A4C', cj: .04, seed: 341 }));
  g.add(rim);
  const scoop = mesh(blob({ detail: 1, r: [.062, .055, .062], color: '#6B4A33', seed: 342, jitter: .1 })); scoop.position.y = .2; g.add(scoop);
  const scoop2 = mesh(blob({ detail: 1, r: [.047, .042, .047], color: '#573A27', seed: 343, jitter: .1 })); scoop2.position.y = .272; g.add(scoop2);
  const drip = mesh(plate({ pts: [[-.01, 0], [.01, 0], [.007, -.038], [-.004, -.03]], depth: .008, color: '#6B4A33', seed: 344 }));
  drip.position.set(.045, .185, .028); drip.rotation.y = -.5; g.add(drip);
  return g;
}

export const FOOD = { pane: bread, latte: milkGlass, mela: apple, acqua: waterBottle, fragola: strawberry, gelato: gelatoCone };
