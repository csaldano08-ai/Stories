// Episode 02 set dressing, added on top of the piazza: a food stall (bread, milk, apples, strawberries)
// on the right of the marks, and a gelateria cart with a big cone sign on the left. Deterministic, no textures.
import * as THREE from 'three';
import { blob, tube, plate, disc, mesh, paint, DEG } from '../../engine/facet.js';
import { PAL } from '../../engine/palette.js';
import { bread, apple, strawberry, gelatoCone } from '../props/food.js';

const WOOD = '#9A7247', WOOD2 = '#7E5C38', CANVAS = '#f3ead8';

function awning(w, d, color, seed) {   // striped pitched canvas on two poles
  const g = new THREE.Group(), N = Math.max(4, Math.round(w / .38));
  for (let k = 0; k < N; k++) {
    const s = mesh(plate({ pts: [[0, 0], [w / N, 0], [w / N, -d], [0, -d]], depth: .018, color: k % 2 ? color : CANVAS, cj: .02, seed: seed + k }));
    s.position.set(-w / 2 + k * (w / N), 0, 0); s.rotation.x = -62 * DEG; g.add(s);
    const tip = mesh(plate({ pts: [[0, 0], [w / N, 0], [w / N - .04, -.15], [.04, -.15]], depth: .016, color: k % 2 ? color : CANVAS, cj: .02, seed: seed + 40 + k }));
    tip.position.set(-w / 2 + k * (w / N), -d * Math.sin(62 * DEG), d * Math.cos(62 * DEG)); g.add(tip);
  }
  return g;
}

// —— the food stall ——
export function foodStall(seed = 400) {
  const g = new THREE.Group();
  const counter = mesh(blob({ detail: 1, r: [.95, .09, .5], color: WOOD, seed, jitter: .04 })); counter.position.y = .86; g.add(counter);
  const front = mesh(plate({ pts: [[-.95, 0], [.95, 0], [.9, -.74], [-.9, -.74]], depth: .03, color: WOOD2, cj: .03, seed: seed + 1 }));
  front.position.set(0, .82, .48); g.add(front);
  for (const sx of [-1, 1]) {
    const leg = mesh(tube({ rings: [{ y: 0, rx: .05, rz: .05 }, { y: 2.05, rx: .04, rz: .04 }], seg: 5, color: WOOD2, seed: seed + 2 }));
    leg.position.set(sx * .86, 0, -.38); g.add(leg);
  }
  const top = awning(2.3, 1.15, PAL.terracotta, seed + 10); top.position.set(0, 2.1, -.42); g.add(top);
  // goods: a bread basket, milk bottles in a crate, apples, strawberries
  const basket = mesh(tube({ rings: [{ y: 0, rx: .2, rz: .15 }, { y: .12, rx: .24, rz: .18 }], seg: 7, color: '#B08D57', cj: .05, seed: seed + 20, caps: [true, false] }));
  basket.position.set(-.6, .9, .05); g.add(basket);
  for (const [dx, dz, ry] of [[-.05, 0, .4], [.07, .04, 1.9], [0, -.06, 3.1]]) {
    const b = bread(); b.scale.setScalar(.8); b.position.set(-.6 + dx, .95, .05 + dz); b.rotation.y = ry; g.add(b);
  }
  const crate = mesh(tube({ rings: [{ y: 0, rx: .17, rz: .13 }, { y: .16, rx: .17, rz: .13 }], seg: 4, color: WOOD2, cj: .04, seed: seed + 24, caps: [true, false], rot: Math.PI / 4 }));
  crate.position.set(-.08, .9, -.1); g.add(crate);
  for (const [dx, dz] of [[-.06, 0], [.05, .05], [.04, -.06]]) {
    const bt = mesh(tube({ rings: [{ y: 0, rx: .035, rz: .035 }, { y: .14, rx: .036, rz: .036 }, { y: .18, rx: .018, rz: .018 }, { y: .21, rx: .018, rz: .018 }], seg: 6, color: '#F7F3EA', cj: .015, seed: seed + 26 }));
    bt.position.set(-.08 + dx, .92, -.1 + dz); g.add(bt);
  }
  for (let k = 0; k < 6; k++) { const a = apple(); a.scale.setScalar(.78); a.position.set(.42 + (k % 3) * .11 - .11, .9 + Math.floor(k / 3) * .005, (k % 2) * .1 - .03); a.rotation.y = k * 1.2; g.add(a); }
  for (let k = 0; k < 5; k++) { const f = strawberry(); f.scale.setScalar(.7); f.position.set(.72 + (k % 3) * .08 - .08, .9, .22 + Math.floor(k / 3) * .09 - .04); f.rotation.y = k * 1.5; g.add(f); }
  return g;
}

// —— the gelateria cart ——
export function gelatoCart(seed = 440) {
  const g = new THREE.Group();
  const body = mesh(blob({ detail: 1, r: [.8, .5, .45], color: '#F2EADA', seed, jitter: .04 })); body.position.y = .95; g.add(body);
  const band = mesh(plate({ pts: [[-.78, 0], [.78, 0], [.74, -.2], [-.74, -.2]], depth: .03, color: PAL.blue, cj: .03, seed: seed + 1 }));
  band.position.set(0, 1.18, .42); g.add(band);
  for (const sx of [-1, 1]) {
    const wheel = mesh(disc({ r: .3, seg: 9, depth: .06, color: WOOD2, cj: .04, seed: seed + 2 }));
    wheel.rotation.y = 90 * DEG; wheel.position.set(sx * .62, .3, 0); g.add(wheel);
    const hub = mesh(disc({ r: .07, seg: 6, depth: .08, color: PAL.mustard, cj: .03, seed: seed + 3 }));
    hub.rotation.y = 90 * DEG; hub.position.set(sx * .64, .3, 0); g.add(hub);
  }
  const pole = mesh(tube({ rings: [{ y: 0, rx: .03, rz: .03 }, { y: 1.5, rx: .025, rz: .025 }], seg: 5, color: WOOD2, seed: seed + 4 }));
  pole.position.set(.45, 1.1, -.12); g.add(pole);
  const um = new THREE.Group(); const NU = 8;
  for (let k = 0; k < NU; k++) {
    const a0 = k * 2 * Math.PI / NU, a1 = (k + 1) * 2 * Math.PI / NU, r = 1.0;
    const gpts = new THREE.BufferGeometry();
    const apex = [0, .3, 0], p0 = [Math.cos(a0) * r, 0, Math.sin(a0) * r], p1 = [Math.cos(a1) * r, 0, Math.sin(a1) * r];
    gpts.setAttribute('position', new THREE.Float32BufferAttribute([...apex, ...p0, ...p1], 3));
    gpts.computeVertexNormals();
    um.add(mesh(paint(gpts, k % 2 ? PAL.blue : CANVAS, .02, seed + 10 + k)));
  }
  um.position.set(.45, 2.6, -.12); g.add(um);
  // the sign: a big cone with a chocolate scoop
  const sign = gelatoCone(); sign.scale.setScalar(2.2); sign.position.set(-.45, 1.35, -.05); sign.rotation.z = 8 * DEG; g.add(sign);
  const case_ = mesh(tube({ rings: [{ y: 0, rx: .55, rz: .3 }, { y: .22, rx: .5, rz: .27 }], seg: 6, color: '#DCE8EE', cj: .02, seed: seed + 30 }));
  case_.position.set(0, 1.2, 0); g.add(case_);
  return g;
}

// adds both to the scene; positions chosen around the marks (characters at x = ±0.42)
export function buildMarket(scene) {
  const stall = foodStall(); stall.position.set(2.5, 0, -0.9); stall.rotation.y = -58 * DEG; scene.add(stall);
  const cart = gelatoCart(); cart.position.set(-2.6, 0, 0.35); cart.rotation.y = 46 * DEG; scene.add(cart);
  stall.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  cart.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return {
    stall, cart,
    anchors: {
      stallTop: new THREE.Vector3(2.0, 1.0, -0.62),
      stallMilk: new THREE.Vector3(2.44, .95, -.97),
      stallApples: new THREE.Vector3(2.84, .95, -1.09),
      stallBerries: new THREE.Vector3(3.08, .95, -1.28),
      stallBread: new THREE.Vector3(2.0, .98, -.72),
      cartFront: new THREE.Vector3(-2.2, 1.2, 0.7),
      cartSign: new THREE.Vector3(-3.0, 1.9, 0.15),
    },
  };
}
