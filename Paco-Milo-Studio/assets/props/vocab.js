// Vocabulary objects: each new word gets a small faceted 3D object (built in code, Mediterranean Low Poly).
// Every builder returns a Group whose origin sits at the object's base centre, about 0.35–0.5 m tall.
import * as THREE from 'three';
import { blob, tube, plate, mesh, paint, DEG } from '../../engine/facet.js';
import { PAL } from '../../engine/palette.js';

// ratón → topo: a sitting mouse figurine on a little sand plinth
export function mouseFigurine() {
  const g = new THREE.Group();
  g.add(mesh(tube({ rings: [{ y: .06, rx: .2, rz: .2 }, { y: 0, rx: .22, rz: .22 }], seg: 8, color: PAL.sand, seed: 201, dome: 0, jitter: 0, rot: Math.PI / 8 })));
  const body = mesh(blob({ detail: 1, r: [.11, .14, .1], color: '#8e8c8f', seed: 202, jitter: .12 })); body.position.set(0, .2, 0); g.add(body);
  const belly = mesh(blob({ detail: 1, r: [.07, .1, .04], color: '#d9d3c9', seed: 203, jitter: .1 })); belly.position.set(0, .19, .07); g.add(belly);
  const head = mesh(blob({ detail: 1, r: [.085, .08, .09], color: '#8e8c8f', seed: 204, jitter: .12, shape: (q, n) => { if (n.z > 0) { q.z += n.z * n.z * .07; q.x *= 1 - .4 * n.z * n.z; q.y *= 1 - .3 * n.z * n.z; } } }));
  head.position.set(0, .37, .03); g.add(head);
  const nose = mesh(blob({ detail: 0, r: [.017, .015, .015], color: '#d9837a', seed: 205, jitter: 0 })); nose.position.set(0, .36, .17); g.add(nose);
  for (const s of [-1, 1]) {
    const ear = mesh(blob({ detail: 1, r: [.06, .06, .012], color: n => '#8e8c8f', seed: 206, jitter: .1 })); ear.position.set(s * .07, .45, .0); ear.rotation.set(0, s * 20 * DEG, -s * 25 * DEG); g.add(ear);
    const inner = mesh(blob({ detail: 0, r: [.035, .035, .006], color: PAL.pink, seed: 207, jitter: 0 })); inner.position.set(s * .072, .45, .012); inner.rotation.copy(ear.rotation); g.add(inner);
    const eye = mesh(blob({ detail: 0, r: [.011, .013, .006], color: '#2a1f1c', seed: 208, jitter: 0 })); eye.position.set(s * .035, .39, .105); g.add(eye);
  }
  const tail = mesh(tube({ rings: [{ y: 0, rx: .012, rz: .012 }, { y: .12, rx: .009, rz: .009, x: -.05 }, { y: .2, rx: .006, rz: .006, x: -.02 }], seg: 4, color: PAL.pinkGrey, seed: 209 }));
  tail.position.set(0, .08, -.1); tail.rotation.x = -70 * DEG; g.add(tail);
  return g;
}

// gato → gatto: a sitting cat figurine on the same sand plinth (orange, cream chest and muzzle, pointed ears, tail
// curled round the paws), the cat-side twin of the mouse figurine
export function catFigurine() {
  const g = new THREE.Group(), fur = PAL.miloFur;
  g.add(mesh(tube({ rings: [{ y: .06, rx: .2, rz: .2 }, { y: 0, rx: .22, rz: .22 }], seg: 8, color: PAL.sand, seed: 201, dome: 0, jitter: 0, rot: Math.PI / 8 })));
  const body = mesh(blob({ detail: 1, r: [.1, .16, .1], color: fur, seed: 252, jitter: .12 })); body.position.set(0, .21, 0); g.add(body);
  const chest = mesh(blob({ detail: 1, r: [.06, .1, .04], color: PAL.cream, seed: 253, jitter: .1 })); chest.position.set(0, .23, .07); g.add(chest);
  for (const s of [-1, 1]) { const paw = mesh(blob({ detail: 0, r: [.03, .025, .045], color: PAL.cream, seed: 254 + s, jitter: 0 })); paw.position.set(s * .045, .085, .08); g.add(paw); }
  const head = mesh(blob({ detail: 1, r: [.09, .08, .08], color: fur, seed: 256, jitter: .12, shape: (q, n) => { if (n.y > 0) q.y *= .9; } }));
  head.position.set(0, .41, .02); g.add(head);
  const muzzle = mesh(blob({ detail: 0, r: [.045, .03, .03], color: PAL.cream, seed: 257, jitter: 0 })); muzzle.position.set(0, .385, .085); g.add(muzzle);
  const nose = mesh(blob({ detail: 0, r: [.013, .01, .01], color: '#d9837a', seed: 258, jitter: 0 })); nose.position.set(0, .4, .113); g.add(nose);
  for (const s of [-1, 1]) {
    const ear = mesh(plate({ pts: [[-.034, 0], [.034, 0], [0, .075]], depth: .016, color: fur })); ear.position.set(s * .052, .465, .0); ear.rotation.set(-8 * DEG, s * 12 * DEG, -s * 14 * DEG); g.add(ear);
    const inner = mesh(plate({ pts: [[-.018, 0], [.018, 0], [0, .045]], depth: .006, color: PAL.pink })); inner.position.set(s * .052, .47, .011); inner.rotation.copy(ear.rotation); g.add(inner);
    const eye = mesh(blob({ detail: 0, r: [.011, .015, .006], color: '#2a1f1c', seed: 259, jitter: 0 })); eye.position.set(s * .035, .425, .085); g.add(eye);
  }
  const tail = mesh(tube({ rings: [{ y: 0, rx: .018, rz: .018 }, { y: .1, rx: .016, rz: .016, x: .06 }, { y: .16, rx: .013, rz: .013, x: .14 }, { y: .19, rx: .01, rz: .01, x: .2 }], seg: 5, color: fur, seed: 260 }));
  tail.position.set(-.06, .06, -.06); tail.rotation.set(-90 * DEG, 0, 30 * DEG); g.add(tail);
  return g;
}

// queso → formaggio: a wedge of cheese with round holes (faceted prism, rind on the curved side)
export function cheeseWedge() {
  const g = new THREE.Group();
  const R = .3, H = .17, A = 50 * DEG, N = 4;
  const pts = [[0, 0]]; for (let k = 0; k <= N; k++) { const a = -A / 2 + A * k / N; pts.push([Math.sin(a) * R, Math.cos(a) * R]); }
  const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  let geo = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: false }); geo.deleteAttribute('uv'); geo = geo.toNonIndexed();
  geo.rotateX(-Math.PI / 2); geo.translate(0, 0, R * .55); geo.computeVertexNormals();
  paint(geo, (M, N2) => (Math.hypot(M.x, M.z - R * .55) > R * .9 && Math.abs(N2.y) < .5) ? '#d9a63a' : '#efcb62', .04, 211);
  g.add(mesh(geo));
  // holes: small dark-gold discs on the faces
  [[.03, .07, .13, 0], [-.04, .1, .05, 0], [.0, .05, -.03, 0], [-.02, H + .001, .1, 1], [.05, H + .001, .02, 1]].forEach(([x, y, z, top], k) => {
    const d = mesh(blob({ detail: 0, r: [.022, .022, .004], color: '#c99430', seed: 212 + k, jitter: 0 }));
    d.position.set(x, y, z);
    if (top) d.rotation.x = -Math.PI / 2; else d.rotation.y = (x > 0 ? 1 : -1) * 65 * DEG;
    g.add(d);
  });
  return g;
}

// amigo → amico: two faceted hands meeting in a handshake (one orange-cream, one pink-grey)
// amigo → amico: a handshake on the same sand plinth as the figurine. Left forearm olive with a cream shirt cuff and a
// cream hand (Milo), right forearm mustard with a ribbed cuff and a pink-grey hand (Paco), clasped, thumbs on top.
export function handshake() {
  const g = new THREE.Group();
  g.add(mesh(tube({ rings: [{ y: .06, rx: .2, rz: .2 }, { y: 0, rx: .22, rz: .22 }], seg: 8, color: PAL.sand, seed: 201, dome: 0, jitter: 0, rot: Math.PI / 8 })));
  const arm = (s, col, cuff) => {   // s = -1 left (Milo), +1 right (Paco)
    const a = new THREE.Group();
    a.add(mesh(tube({ rings: [{ y: 0, rx: .056, rz: .056 }, { y: .2, rx: .05, rz: .05 }], seg: 7, color: col, seed: 230 + s })));
    a.add(mesh(tube({ rings: [{ y: .19, rx: .057, rz: .057 }, { y: .228, rx: .053, rz: .053 }], seg: 7, color: cuff, seed: 233 + s })));
    a.rotation.z = s * 62 * DEG; a.position.set(s * .25, .13, 0); return a;
  };
  g.add(arm(-1, PAL.olive, PAL.cream), arm(1, PAL.mustard, PAL.mustardDark));
  const part = (r, col, seed, x, y, z, rz = 0) => { const m = mesh(blob({ detail: 1, r, color: col, seed, jitter: .08 })); m.position.set(x, y, z); m.rotation.z = rz; g.add(m); };
  part([.072, .05, .056], PAL.cream, 240, -.018, .252, .004, -.25);     // Milo's hand
  part([.066, .046, .052], PAL.pinkGrey, 241, .02, .244, -.004, .25);   // Paco's hand
  part([.026, .018, .02], PAL.cream, 242, .036, .292, .03, .5);         // thumbs
  part([.024, .017, .019], PAL.pinkGrey, 243, -.034, .286, -.03, -.5);
  return g;
}

export const VOCAB_BUILD = { mouse: mouseFigurine, cheese: cheeseWedge, handshake };
