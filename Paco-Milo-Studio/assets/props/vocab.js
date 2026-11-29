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
export function handshake() {
  const g = new THREE.Group();
  const hand = (col, s) => {
    const h = new THREE.Group();
    h.add(mesh(tube({ rings: [{ y: 0, rx: .045, rz: .045 }, { y: .16, rx: .04, rz: .04 }], seg: 6, color: s > 0 ? PAL.olive : PAL.mustard, seed: 220 + s })));
    const palm = mesh(blob({ detail: 1, r: [.05, .06, .03], color: col, seed: 222 + s, jitter: .1 })); palm.position.y = .2; h.add(palm);
    h.rotation.z = s * 70 * DEG; h.position.set(-s * .16, 0, 0);
    return h;
  };
  g.add(hand(PAL.cream, 1), hand(PAL.pinkGrey, -1));
  g.position.y = .25;
  const w = new THREE.Group(); w.add(g); return w;
}

export const VOCAB_BUILD = { mouse: mouseFigurine, cheese: cheeseWedge, handshake };
