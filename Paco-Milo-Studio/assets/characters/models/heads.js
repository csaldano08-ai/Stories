// Heads for the two species, built from deformed icosahedra. Everything is in head-joint space (the joint sits on top of
// the neck; +z is the face). Each builder returns the head geometry and the face-rig config (anchors, colours, ranges).
import * as THREE from 'three';
import { blob, tube, plate, mesh, sstep, gauss, clamp, DEG } from '../../../engine/facet.js';

const browGeo = (bw, bh, color, seed, arch = .4) => blob({
  detail: 1, r: [bw, bh, bh * .8], color, seed, jitter: .05, cj: .03,
  shape: (q, n) => { const f = (n.x + 1) / 2; q.y *= 1.15 - .6 * f; q.y += bh * arch * (1 - n.x * n.x); q.z *= 1 - .3 * f; },
});

function whiskers(h, o) {
  const g = new THREE.Group(); g.position.copy(h.p).addScaledVector(h.n, -.004);
  o.ang.forEach((a, i) => {
    const w = mesh(tube({ rings: [{ y: 0, rx: o.r, rz: o.r }, { y: -o.len * (1 - i * .08), rx: o.r * .4, rz: o.r * .4 }], seg: 3, color: o.color, cj: 0, caps: [false, true] }));
    w.rotation.set(0, o.back * DEG, (90 + a) * DEG, 'YZX');
    w.position.y = -i * o.gap; g.add(w);
  });
  return g;
}

// —— Milo: an angular orange tabby. Flat brow plane, cheek tufts that read as facets, a compact flat-fronted muzzle ——
export function catHead(o) {
  const s = o.s, R = [.268 * s * (o.wide ?? 1), .245 * s, .26 * s], cy = .225 * s, cz = .02 * s;
  const C = o.col;
  const shape = (q, n) => {
    const tuft = gauss(n.y + .28, .26) * sstep(.45, .95, Math.abs(n.x));
    q.x *= 1 + (o.cheek ?? .22) * tuft; q.y -= .035 * s * tuft;
    const ty = .7 * R[1]; if (q.y > ty) q.y = ty + (q.y - ty) * .6;             // flattened crown
    if (n.y > .3) q.x *= 1 - .12 * sstep(.3, 1, n.y);                            // skull narrows to the top
    q.z += .022 * s * gauss(n.y - .25, .16) * sstep(0, .7, n.z);                 // brow plane
    const mz = gauss(n.x, .34) * gauss(n.y + .32, .22) * sstep(.25, .95, n.z);  // muzzle block
    q.z += (o.muzzle ?? .07) * s * mz; q.y -= .012 * s * mz;
    if (mz > .25) q.z = Math.min(q.z, R[2] * 1.1);                               // flat muzzle front
    if (n.y < -.35) q.x *= 1 - .3 * sstep(-.35, -1, n.y);                        // narrow chin
    if (n.z < -.25) q.z *= .9 + .1 * sstep(-.25, -1, n.z) * 0;                   // flatter back of the skull: angular in profile
    q.z += .03 * s * gauss(n.y + .05, .2) * sstep(.5, 1, n.z);                    // nose bridge
  };
  const color = (M) => {
    const nx = M.x / R[0], ny = M.y / R[1], nz = M.z / R[2];
    if ((nz > .55 && ny < -.12 && ny > -.8 && Math.abs(nx) < .36) || (ny < -.6 && nz > .1 && Math.abs(nx) < .42)) return C.cream;
    if (ny > .34 && nz > .1) {   // tabby forehead marks: a centre bar and two side bars
      const ax = Math.abs(nx);
      if (ax < .07 || Math.abs(ax - .27) < .065) return C.stripe;
    }
    if (Math.abs(nx) > .78 && ny > -.08 && ny < .2 && nz > -.2) return C.stripe;   // cheek bars
    if (ny > .55 && nz < -.1 && Math.abs(nx) < .5 && (Math.round(nz * 6) % 2 === 0)) return C.stripe;
    return C.fur;
  };
  const geo = blob({ detail: 2, r: R, shape, color, jitter: .1, seed: o.seed ?? 11, cj: .045 });
  geo.translate(0, cy, cz);

  const ear = () => {
    const er = [.105 * s, .145 * s, .05 * s];
    const g = blob({
      detail: 1, r: er, seed: (o.seed ?? 11) + 5, jitter: .08, cj: .04,
      shape: (q, n) => { const f = (n.y + 1) / 2; q.x *= 1 - .88 * Math.pow(f, 1.15); q.z *= 1 - .65 * f; if (n.z > 0) q.z -= er[2] * .9 * (1 - Math.abs(n.x)) * (1 - f * .6); q.y += er[1] * .85; },
      color: (M, N) => (N.z > .35 && Math.abs(M.x) < er[0] * .55 && M.y < er[1] * 1.45 && M.y > er[1] * .2) ? C.pink : C.fur,
    });
    return g;
  };
  const nose = () => { const g = mesh(plate({ pts: [[-.026 * s, .01 * s], [.026 * s, .01 * s], [.004 * s, -.016 * s], [-.004 * s, -.016 * s]], depth: .014 * s, color: C.nose, cj: 0 })); return g; };
  const cfg = {
    col: { mouth: '#3a1d1c', tongue: '#c76a6c', teeth: '#f4efe6', sclera: C.sclera, iris: C.iris, iris2: C.iris2, pupil: '#1f1716', lid: C.fur, lidLo: C.fur, socket: C.socket },
    eye: { x: .118 * s, y: cy + .03 * s, w: .062 * s, h: .044 * s, tilt: 9, shape: 'almond', iris: 1.02, pupil: [.3, .86], flat: .22 },
    brow: { x: .118 * s, y: cy + .108 * s, ang: 3, range: .03 * s, build: () => browGeo(.058 * s, .012 * s, C.brow, 21), lift: .006 },
    mouth: { y: cy - .108 * s, w: .052 * s, curve: 5 / s, top: .002 * s, notch: .006 * s },
    jaw: { max: 15, pivotZ: cz - .09 * s, dy: .03 * s, fall: .07 * s, zBack: cz - .05 * s, zFront: cz + .14 * s, xw: .2 * s },
    ear: { x: .165 * s, z: cz - .03 * s, rot: [-8, -14, -16], build: ear, sink: -.035 * s },
    center: [{ x: 0, y: cy - .055 * s, build: nose, lift: .002, flat: .2 }],
    side: [{ x: .1 * s, y: cy - .08 * s, build: h => whiskers(h, { ang: [14, 2, -10], len: .23 * s, r: .0032 * s, gap: .012 * s, back: 12, color: C.whisker }) }],
  };
  return { geo, cfg };
}

// —— Paco: a grey mouse. Long faceted snout, high round crown, big polygonal ears, pink nose bead ——
export function mouseHead(o) {
  const s = o.s, R = [.24 * s, .235 * s, .24 * s], cy = .2 * s, cz = .0;
  const C = o.col, sn = o.snout ?? 1;
  const shape = (q, n) => {
    const f = sstep(-.2, 1, n.z), f2 = Math.pow(f, 1.5);
    q.z += f2 * .27 * s * sn;                                                     // long faceted snout
    q.x *= 1 - .6 * f2; q.y = q.y * (1 - .46 * f2) - .06 * s * f2 * f2;
    q.x *= 1 + .16 * gauss(n.y + .2, .3) * sstep(.3, .9, Math.abs(n.x)) * (1 - f2);   // cheeks
    if (n.y > .35) q.x *= 1 - .16 * sstep(.35, 1, n.y);                         // crown ridge: no sphere on top
    q.x *= .94;
    if (n.y > .5) q.y = .5 * R[1] + (q.y - .5 * R[1]) * .82;
    if (n.z < 0) { q.z *= 1.14; q.y *= 1.02; }                                    // long skull: an egg, not a ball
  };
  const color = (M) => {
    if ((M.y < -.36 * R[1] && M.z > -.02 * s) || (M.z > R[2] * 1.35 && M.y < -.035 * s)) return C.light;
    return C.fur;
  };
  const geo = blob({ detail: 2, r: R, shape, color, jitter: .1, seed: o.seed ?? 31, cj: .045 });
  geo.translate(0, cy, cz);

  const er = [.16 * s * (o.ear ?? 1), .155 * s * (o.ear ?? 1), .03 * s];
  const ear = () => {
    const g = blob({ detail: 1, r: er, seed: (o.seed ?? 31) + 7, jitter: .1, cj: .04, color: C.fur,
      shape: (q, n) => { if (n.z > 0) q.z -= er[2] * 1.7 * (1 - n.x * n.x - n.y * n.y); q.y += er[1] * .82; q.x *= 1 + .08 * n.y; } });
    const pts = Array.from({ length: 7 }, (_, k) => { const a = Math.PI / 2 + k * 2 * Math.PI / 7; return [Math.cos(a) * er[0] * .66, er[1] * .8 + Math.sin(a) * er[1] * .64]; });
    const inner = plate({ pts, depth: .004 * s, color: C.pink, cj: .03, seed: 44 });
    inner.translate(0, 0, -er[2] * .35);
    const pos = g.attributes.position.array, ip = inner.attributes.position.array, col = g.attributes.color.array, ic = inner.attributes.color.array;
    const P = new Float32Array(pos.length + ip.length); P.set(pos); P.set(ip, pos.length);
    const Cc = new Float32Array(col.length + ic.length); Cc.set(col); Cc.set(ic, col.length);
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); m.computeVertexNormals();
    return m;
  };
  const nose = () => mesh(blob({ detail: 1, r: [.03 * s, .024 * s, .026 * s], color: C.nose, seed: 41, jitter: .05, cj: .03 }));
  const cfg = {
    col: { mouth: '#3a1d1f', tongue: '#cf7a7c', teeth: '#f6f2ea', sclera: C.sclera, iris: C.iris, iris2: C.iris2, pupil: '#120d0c', lid: C.fur, lidLo: C.fur, socket: C.socket },
    eye: { x: .092 * s, y: cy + .05 * s, w: .043 * s, h: .046 * s, tilt: 4, shape: 'round', iris: .78, pupil: [.42, .46], flat: .28 },
    brow: { x: .095 * s, y: cy + .118 * s, ang: 2, range: .03 * s, build: () => browGeo(.044 * s, .011 * s, C.brow, 23, .5), lift: .006 },
    mouth: { y: cy - .112 * s, w: .04 * s, curve: 9 / s, top: .002 * s, notch: .004 * s, buck: { w: .011 * s, h: .02 * s } },
    jaw: { max: 14, pivotZ: cz - .06 * s, dy: .02 * s, fall: .06 * s, zBack: cz - .02 * s, zFront: cz + .24 * s, xw: .14 * s },
    ear: { x: .155 * s, z: cz - .045 * s, rot: [-6, 26, -30], build: ear, sink: -.04 * s },
    center: [{ x: 0, y: cy - .055 * s, build: nose, lift: -.008 * s, flat: .1 }],
    side: [{ x: .05 * s, y: cy - .07 * s, build: h => whiskers(h, { ang: [12, 0, -12], len: .2 * s, r: .0028 * s, gap: .01 * s, back: 18, color: C.whisker }) }],
  };
  return { geo, cfg };
}
