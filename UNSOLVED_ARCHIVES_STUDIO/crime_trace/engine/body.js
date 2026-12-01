// body.js — CRIME TRACE character builder. A character is ONE skinned mesh on the shared skeleton (rig.js), modelled
// as continuous parametric surfaces (head, torso/jacket, sleeves, hands, trousers, shoes, hair) whose cross-sections
// follow anatomy, not spheres and cylinders glued together. Clothing is modular: a garment REPLACES the body region it
// covers (no hidden skin under it → no interpenetration, fewer triangles). Every part maps into one texture atlas
// (one material for a whole cast: 4 outfits per 2048² atlas). `lod` scales the tessellation (0.55 = PS2-like ~2.5k
// triangles, 1 = ~6k), `details` adds modelled lapels/tie/collar (styles that do not paint them).
import * as THREE from 'three';
import { makeSkeleton } from './rig.js';

export const ATLAS = 2048;
const LAYOUT = { jacket: [0, 0, 512, 512], trousers: [512, 0, 256, 512], head: [0, 512, 512, 512], skin: [768, 0, 64, 64], hair: [832, 0, 128, 128],
  shoes: [768, 64, 64, 64], shirt: [768, 128, 64, 64], tie: [960, 0, 64, 128], lapel: [768, 192, 64, 64], sole: [832, 128, 64, 64], hand: [896, 128, 64, 64] };
export function rectOf(name, slot = 0) { const [x, y, w, h] = LAYOUT[name], ox = (slot % 2) * 1024, oy = Math.floor(slot / 2) * 1024; return [x + ox, y + oy, w, h]; }
const uvIn = (rect, s, t) => [(rect[0] + THREE.MathUtils.clamp(s, 0, 1) * rect[2]) / ATLAS, 1 - (rect[1] + (1 - THREE.MathUtils.clamp(t, 0, 1)) * rect[3]) / ATLAS];

// ——— geometry accumulator: param surfaces with skin weights ———
class Acc {
  constructor(rig) { this.rig = rig; this.idx = Object.fromEntries(rig.list.map((b, i) => [b.name, i])); this.P = []; this.UV = []; this.SI = []; this.SW = []; this.I = []; this.tag = []; this.n = 0; }
  vert(p, w, uv, tag = 0) { const ws = Object.entries(w).filter(([, v]) => v > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4); const sum = ws.reduce((s, [, v]) => s + v, 0) || 1;
    this.P.push(p.x, p.y, p.z); this.UV.push(uv[0], uv[1]); const si = [0, 0, 0, 0], sw = [0, 0, 0, 0]; ws.forEach(([b, v], k) => { si[k] = this.idx[b]; sw[k] = v / sum; }); this.SI.push(...si); this.SW.push(...sw); this.tag.push(tag); return this.n++; }
  // grid surface: f(i/nu, j/nv) -> { p, w, uv }; closed in u adds a seam column (separate UVs)
  // orientation is automatic: faces point away from the surface centroid (closed tubes, domes), or along `out` (flat parts)
  surf(nu, nv, f, { closedU = true, flip = false, tag = 0, out = null } = {}) {
    const base = this.n, cols = nu + 1, i0 = this.I.length;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const r = f(i / nu, j / nv, i, j); this.vert(r.p, r.w, r.uv, tag); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * cols + i, b = a + 1, c = a + cols + 1, d = a + cols; this.I.push(a, b, c, a, c, d); }
    const P = this.P, v3 = k => new THREE.Vector3(P[3 * k], P[3 * k + 1], P[3 * k + 2]); const cen = new THREE.Vector3(); for (let k = base; k < this.n; k++) cen.add(v3(k)); cen.divideScalar(this.n - base);
    let score = 0; const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (let t = i0; t < this.I.length; t += 3) { const A = v3(this.I[t]), B = v3(this.I[t + 1]), C = v3(this.I[t + 2]); e1.subVectors(B, A); e2.subVectors(C, A); const n = e1.cross(e2);
      score += out ? n.dot(out) : n.dot(A.add(B).add(C).divideScalar(3).sub(cen)); }
    if ((score < 0) !== flip) for (let t = i0; t < this.I.length; t += 3) { const x = this.I[t + 1]; this.I[t + 1] = this.I[t + 2]; this.I[t + 2] = x; }
  }
  fan(ringIdx, center, flip = false) { for (let i = 0; i < ringIdx.length - 1; i++) flip ? this.I.push(center, ringIdx[i + 1], ringIdx[i]) : this.I.push(center, ringIdx[i], ringIdx[i + 1]); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.UV, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.SW, 4)); g.setAttribute('tag', new THREE.Float32BufferAttribute(this.tag, 1));
    g.setIndex(this.I); g.computeVertexNormals(); return g; }
}
const ss = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = THREE.MathUtils.lerp;
// piecewise-linear profile through [x, y] keys
const prof = keys => x => { if (x <= keys[0][0]) return keys[0][1]; for (let k = 0; k < keys.length - 1; k++) if (x <= keys[k + 1][0]) { const [a, va] = keys[k], [b, vb] = keys[k + 1], t = (x - a) / (b - a), s = t * t * (3 - 2 * t); return va + (vb - va) * s; } return keys[keys.length - 1][1]; };
// superellipse section point: half width w (x), front depth f (+z), back depth bk (−z), exponent e
function sect(th, w, f, bk, e = 2.4) { const c = Math.cos(th), s = Math.sin(th), pc = Math.sign(c) * Math.pow(Math.abs(c), 2 / e), ps = Math.sign(s) * Math.pow(Math.abs(s), 2 / e); return [w * pc, (s >= 0 ? f : bk) * ps]; }

// ——— OUTFITS (the modular wardrobe): colours are style-independent identities, painted per style in atlas.js ———
export const OUTFITS = {
  detective: { kind: 'male', jacket: '#3d4a52', trousers: '#2f3338', shirt: '#d8d4c8', tie: '#6b2b28', shoes: '#1d1b1a', hair: '#2a2420', skin: '#c9a184', hairStyle: 'side', jacketLen: .44 },
  clerk: { kind: 'female', jacket: '#6d5a4a', trousers: '#3b3d42', shirt: '#e4dccb', tie: null, shoes: '#2a2422', hair: '#3a2a22', skin: '#d2ab90', hairStyle: 'bob', jacketLen: .43 },
};

export function buildCharacter({ outfit = 'detective', slot = 0, lod = 1, details = true, over = {} } = {}) {
  const O = OUTFITS[outfit], rig = makeSkeleton(O.kind, over), J = rig.J, H = rig.H, A = new Acc(rig);
  const nR = n => Math.max(6, Math.round(n * lod)), R = name => rectOf(name, slot);
  const fem = O.kind === 'female';
  // ———— HEAD: rings from chin to crown, superellipse sections with front/back depth; nose, brow, cheeks, jaw ————
  const hc = new THREE.Vector3(0, 0, J.Head.z), y0 = .862 * H, y1 = 1.0 * H, hy = h => lerp(y0, y1, h);
  const sc = fem ? .96 : 1;
  const W = prof([[0, .016], [.1, .03], [.22, .038], [.4, .042], [.55, .045], [.7, .047], [.82, .043], [.92, .032], [.98, .016], [1, .002]].map(([a, b]) => [a, b * sc]));
  const F = prof([[0, .044], [.1, .05], [.25, .054], [.45, .056], [.6, .058], [.72, .055], [.84, .046], [.93, .03], [.98, .014], [1, .002]].map(([a, b]) => [a, b * sc]));
  const BK = prof([[0, .008], [.12, .022], [.3, .045], [.5, .056], [.66, .06], [.8, .055], [.9, .042], [.97, .022], [1, .002]].map(([a, b]) => [a, b * sc]));
  const headPt = (th, h, off = 0) => { let [x, z] = sect(th, W(h) * H + off, F(h) * H + off, BK(h) * H + off, 2.25);
    if (details || lod >= .8) { const fr = Math.max(0, Math.sin(th)), cen = Math.pow(fr, 40);   // features only on the face side
      z += cen * H * (.011 * ss(.3, .36, h) * (1 - ss(.38, .56, h)) + .005 * ss(.38, .46, h) * (1 - ss(.52, .6, h)));   // nose: tip + bridge
      z += Math.pow(fr, 12) * H * .003 * ss(.17, .21, h) * (1 - ss(.25, .29, h));                                     // lips
      z += Math.pow(fr, 6) * H * .005 * ss(.55, .6, h) * (1 - ss(.62, .68, h));                                      // brow ridge
      z -= Math.pow(fr, 10) * (1 - cen) * H * .006 * ss(.44, .5, h) * (1 - ss(.55, .6, h));                          // eye sockets
      z += Math.pow(fr, 6) * H * .004 * ss(.02, .07, h) * (1 - ss(.11, .16, h));                                     // chin
      x *= 1 + .05 * Math.pow(fr, 2) * ss(.36, .42, h) * (1 - ss(.46, .52, h)); }                                    // cheekbones
    return new THREE.Vector3(x + hc.x, hy(h), z + hc.z); };
  const headW = h => ({ Head: ss(.0, .12, h) * .85 + .15 * (h > .1 ? 1 : 0) + (h > .12 ? .15 : 0), Neck: 1 - ss(0, .12, h) });
  const HNU = nR(24), HNV = nR(16);
  A.surf(HNU, HNV, (u, v) => { const th = u * Math.PI * 2; return { p: headPt(th, v), w: v < .1 ? headW(v) : { Head: 1 }, uv: uvIn(R('head'), u, v) }; }, { tag: 1 });
  // ears
  for (const sx of [1, -1]) { const eh = .5, ec = new THREE.Vector3(sx * (W(eh) * H - .002 * H), hy(eh), hc.z - .006 * H);
    A.surf(6, 3, (u, v) => { const a = u * Math.PI * 2, r = (1 - v * .6); return { p: ec.clone().add(new THREE.Vector3(sx * v * .012 * H, Math.sin(a) * .028 * H * r, Math.cos(a) * .014 * H * r)), w: { Head: 1 }, uv: uvIn(R('skin'), u, v) }; }); }
  // ———— NECK (skin) ————
  const nb = J.Neck.clone(), nt = new THREE.Vector3(0, hy(.12), hc.z - .012 * H);
  A.surf(nR(12), 4, (u, v) => { const th = u * Math.PI * 2, [x, z] = sect(th, (fem ? .029 : .034) * H, (fem ? .03 : .034) * H, (fem ? .032 : .036) * H, 2.1); const c = nb.clone().lerp(nt, v);
    return { p: new THREE.Vector3(x, c.y, z + c.z), w: { Neck: ss(0, .5, v) * .6 + .4, Spine2: (1 - ss(0, .5, v)) * .6 }, uv: uvIn(R('skin'), u, v) }; });
  // ———— HAIR: a shell offset from the scalp, hairline varies with the angle (front higher, back lower) ————
  const hairOff = (fem ? .011 : .006) * H;
  const hairline = th => { const fr = Math.sin(th); return fem ? (fr > 0 ? lerp(.58, .79, Math.pow(fr, 3)) : lerp(.58, .2, Math.pow(-fr, 1.2))) : (fr > 0 ? lerp(.56, .79, Math.pow(fr, 2)) : lerp(.56, .3, Math.pow(-fr, 1.4))); };
  A.surf(nR(24), nR(8), (u, v) => { const th = u * Math.PI * 2, h0 = hairline(th), h = lerp(h0, 1, v), side = Math.cos(th);
    let off = hairOff * (1 - .5 * v * v) + (O.hairStyle === 'side' ? .004 * H * Math.max(0, Math.sin(th)) * ss(.6, .9, v) * (side > 0 ? 1 : .4) : 0);   // side part volume
    if (fem) off += .01 * H * (1 - v) * (1 - Math.max(0, Math.sin(th)));                                                                                   // bob volume at the back/sides
    const p = headPt(th, h, off); if (fem && v < .25) p.y -= (.25 - v) * .03 * H * (1 - Math.max(0, Math.sin(th)));
    return { p, w: { Head: 1 }, uv: uvIn(R('hair'), u, v) }; }, { tag: 2 });
  // ———— TORSO = JACKET / BLOUSE ————
  const yB = O.jacketLen * H, yT = .858 * H;
  const TW = prof(fem ? [[.43, .106], [.5, .1], [.57, .078], [.64, .08], [.7, .088], [.745, .09], [.785, .091], [.81, .086], [.835, .064], [.85, .04], [.858, .036]]
                     : [[.44, .097], [.5, .094], [.56, .088], [.63, .09], [.7, .097], [.745, .098], [.785, .097], [.81, .092], [.835, .072], [.85, .044], [.858, .039]]);
  const TF = prof(fem ? [[.43, .07], [.5, .066], [.57, .056], [.64, .066], [.7, .074], [.745, .07], [.785, .058], [.81, .05], [.835, .04], [.858, .035]]
                     : [[.44, .074], [.5, .07], [.56, .066], [.63, .069], [.7, .073], [.745, .071], [.785, .061], [.81, .051], [.835, .041], [.858, .037]]);
  const TB = prof(fem ? [[.43, .074], [.5, .07], [.57, .058], [.64, .058], [.7, .062], [.785, .062], [.81, .055], [.835, .045], [.858, .036]]
                     : [[.44, .072], [.5, .068], [.56, .062], [.63, .06], [.7, .062], [.785, .06], [.81, .052], [.835, .046], [.858, .038]]);
  const torsoW = (y, x) => { const yh = y / H, w = {}; const k = [['Hips', 0], ['Spine', .59], ['Spine1', .655], ['Spine2', .72], ['Neck', .845]];
    for (let i = 0; i < k.length; i++) { const lo = i ? (k[i - 1][1] + k[i][1]) / 2 : -1, hi = i < k.length - 1 ? (k[i][1] + k[i + 1][1]) / 2 : 9, bl = .025;
      w[k[i][0]] = ss(lo - bl, lo + bl, yh) * (1 - ss(hi - bl, hi + bl, yh)); }
    const sh = ss(.76, .82, yh) * ss(.045 * H, .09 * H, Math.abs(x)) * .55; if (sh > 0) { const s = x > 0 ? 'LeftShoulder' : 'RightShoulder'; for (const b in w) w[b] *= 1 - sh; w[s] = sh; }
    const lg = (1 - ss(.45, .53, yh)) * .55 * ss(.0, .04 * H, Math.abs(x) + .01 * H); if (lg > 0) { const s = x > 0 ? 'LeftUpLeg' : 'RightUpLeg'; for (const b in w) w[b] *= 1 - lg; w[s] = (w[s] || 0) + lg; }   // hem follows the thighs
    return w; };
  const TNV = nR(20), TNU = nR(24);
  A.surf(TNU, TNV, (u, v) => { const th = u * Math.PI * 2, y = lerp(yB, yT, v), yh = y / H; let [x, z] = sect(th, TW(yh) * H, TF(yh) * H, TB(yh) * H, 2.6);
    z += J.Spine1.z * ss(.6, .7, yh); if (yh < .47) { const fl = ss(.47, .44, yh) * .006 * H; x += Math.sign(x) * fl; z += Math.sign(z) * fl; }   // hem flare
    if (yh > .79 && yh < .85) { const shoulderDrop = Math.pow(Math.abs(Math.cos(th)), 4) * ss(.8, .84, yh) * .012 * H; x *= 1; return { p: new THREE.Vector3(x, y - shoulderDrop, z), w: torsoW(y, x), uv: uvIn(R('jacket'), u, v) }; }
    return { p: new THREE.Vector3(x, y, z), w: torsoW(y, x), uv: uvIn(R('jacket'), u, v) }; }, { tag: 3 });
  // collar (stands behind the neck, open at the front)
  A.surf(nR(14), 2, (u, v) => { const th = Math.PI * (.6 + 1.8 * u), y = lerp(.842, .868, v) * H; const [x, z] = sect(th, (.038 - .002 * v) * H, .039 * H, (.04 - .002 * v) * H, 2.2);
    return { p: new THREE.Vector3(x, y, z + J.Neck.z), w: { Neck: .5 * v + .2, Spine2: .8 - .5 * v }, uv: uvIn(R(details ? 'shirt' : 'jacket'), u, .95) }; }, { closedU: true });
  if (details) {   // lapels: thin flaps on the chest following the jacket surface (+3 mm), from the collar to the button point
    for (const sx of [1, -1]) A.surf(4, nR(8), (u, v) => { const yh = lerp(.615, .842, v), wdt = lerp(.004, .046, ss(0, 1, v)) - .012 * ss(.85, 1, v), inner = lerp(.002, .034, v);
      const x = sx * (inner + u * wdt) * H, th = Math.atan2(1, x / (TW(yh) * H)); const [, zz] = sect(Math.PI / 2 - Math.asin(THREE.MathUtils.clamp(x / (TW(yh) * H), -1, 1)) * 0, TW(yh) * H, TF(yh) * H, TB(yh) * H, 2.6);
      const zf = TF(yh) * H * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / (TW(yh) * H), 2.6)), 1 / 2.6) + .004 * H + J.Spine1.z * ss(.6, .7, yh);
      return { p: new THREE.Vector3(x, yh * H, zf), w: torsoW(yh * H, x), uv: uvIn(R('lapel'), u, v) }; }, { closedU: false, tag: 3, out: new THREE.Vector3(0, 0, 1) });
    if (O.tie) A.surf(2, nR(8), (u, v) => { const yh = lerp(.625, .84, v), wd = lerp(.011, .006, v) * (v > .92 ? 1.4 : 1), x = (u - .5) * 2 * wd * H;
      const zf = TF(yh) * H * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / (TW(yh) * H), 2.6)), 1 / 2.6) + .0025 * H + J.Spine1.z * ss(.6, .7, yh);
      return { p: new THREE.Vector3(x, yh * H, zf), w: torsoW(yh * H, x), uv: uvIn(R('tie'), u, v) }; }, { closedU: false, tag: 3, out: new THREE.Vector3(0, 0, 1) });
  }
  // ———— SLEEVES (arm chain: inside the shoulder → elbow → wrist) ————
  for (const [s, sx] of [['Left', 1], ['Right', -1]]) {
    const a0 = J[`${s}Arm`], e = J[`${s}ForeArm`], wr = J[`${s}Hand`], dir = e.clone().sub(a0).normalize(), st = a0.clone().addScaledVector(dir, -.04 * H).add(new THREE.Vector3(-sx * .016 * H, -.006 * H, 0));
    const L1 = st.distanceTo(e), L2 = e.distanceTo(wr), Lt = L1 + L2, fwd = new THREE.Vector3(0, 0, 1), side = dir.clone().cross(fwd).normalize(), front = side.clone().cross(dir).normalize();
    const RAD = prof(fem ? [[0, .02], [.1, .034], [.2, .036], [.36, .033], [.5, .028], [.56, .028], [.75, .027], [.97, .024], [1, .025]] : [[0, .02], [.1, .034], [.2, .037], [.36, .035], [.5, .031], [.56, .031], [.75, .03], [.97, .027], [1, .028]]);
    A.surf(nR(12), nR(16), (u, v) => { const th = u * Math.PI * 2, d = v * Lt, c = d < L1 ? st.clone().lerp(e, d / L1) : e.clone().lerp(wr, (d - L1) / L2), r = RAD(v) * H, rz = r * (v > .5 ? .92 : 1);
      const p = c.addScaledVector(side, Math.cos(th) * r).addScaledVector(front, Math.sin(th) * rz); const ue = L1 / Lt;
      const wE = ss(ue - .05, ue + .05, v); return { p, w: { [`${s}Arm`]: (1 - wE) * (v < .08 ? .7 + v * 3.7 : 1), [`${s}ForeArm`]: wE, [`${s}Shoulder`]: v < .08 ? (.3 - v * 3.7) : 0 }, uv: uvIn(R('jacket'), .55 + .4 * u, v) }; }, { tag: 4 });
    // shirt cuff ring just inside the sleeve end
    A.surf(nR(10), 1, (u, v) => { const th = u * Math.PI * 2, c = wr.clone().addScaledVector(dir, (v - .6) * .02 * H), r = .023 * H; return { p: c.addScaledVector(side, Math.cos(th) * r).addScaledVector(front, Math.sin(th) * r * .9), w: { [`${s}ForeArm`]: 1 }, uv: uvIn(R('shirt'), u, v) }; });
    // ———— HAND: palm block → finger mitten (4 grooves) + thumb; frame: x along fingers, y palm normal, z thumb side ————
    const hx = dir.clone(), hz = new THREE.Vector3(0, 0, 1).sub(hx.clone().multiplyScalar(hx.z)).normalize(), hy = hz.clone().cross(hx).multiplyScalar(sx).normalize();   // hy points out of the palm
    const hp = (a, b, c) => wr.clone().addScaledVector(hx, a).addScaledVector(hy, b).addScaledVector(hz, c);
    const palmL = .056 * H, finL = .05 * H, hw = (fem ? .021 : .024) * H, ht = (fem ? .0075 : .0085) * H;
    // palm: wrist → knuckles, flattened rounded box
    A.surf(nR(10), nR(5), (u, v) => { const th = u * Math.PI * 2, x = v * palmL * 1.04, w = hw * lerp(.74, 1, ss(0, .45, v)), tk = ht * lerp(1, 1.08, v);
      const [cy, cz] = sect(th, tk, w, w, 3.4); return { p: hp(x, cy, cz - .002 * H), w: { [`${s}Hand`]: ss(0, .15, v) * .8 + .2, [`${s}ForeArm`]: (1 - ss(0, .15, v)) * .8 }, uv: uvIn(R('hand'), u, v) }; }, { tag: 5 });
    // four fingers (index → little), natural rest curl, all on the finger bone (hand control = curl)
    [[.72, 1, .036], [.24, 1.08, .04], [-.24, 1.02, .038], [-.7, .84, .03]].forEach(([zc, len, fl]) => {
      const fr = (fem ? .0058 : .0064) * H * (zc < -.6 ? .86 : 1), L = fl * H * len, z0 = zc * hw * .95;
      A.surf(nR(6), nR(4), (u, v) => { const th = u * Math.PI * 2, x = palmL * .98 + v * L, curl = -v * v * .32 * L, r = fr * lerp(1, .78, v), [cy, cz] = sect(th, r * .9, r, r, 2.2);
        return { p: hp(x - v * v * .08 * L, cy + curl, z0 + cz * .95), w: { [`${s}HandIndex1`]: ss(0, .3, v) * .9 + .1, [`${s}Hand`]: (1 - ss(0, .3, v)) * .9 }, uv: uvIn(R('hand'), u, .6 + .4 * v) }; }, { tag: 5 }); });
    A.surf(nR(8), nR(5), (u, v) => { const th = u * Math.PI * 2, b0 = hp(.012 * H, -.002 * H, hw * .75), b1 = hp(.045 * H, -.012 * H, hw * 1.35), c = b0.clone().lerp(b1, v), r = (fem ? .0072 : .0082) * H * lerp(1.15, .7, v * v);
      const ax = b1.clone().sub(b0).normalize(), n1 = ax.clone().cross(hy).normalize(), n2 = ax.clone().cross(n1).normalize();
      return { p: c.addScaledVector(n1, Math.cos(th) * r).addScaledVector(n2, Math.sin(th) * r), w: { [`${s}HandThumb1`]: ss(.1, .5, v), [`${s}Hand`]: 1 - ss(.1, .5, v) }, uv: uvIn(R('hand'), u, v) }; }, { tag: 5 });
    // ———— TROUSERS (hip → knee → ankle) ————
    const hp0 = J[`${s}UpLeg`], kn = J[`${s}Leg`], an = J[`${s}Foot`], lst = hp0.clone().add(new THREE.Vector3(-sx * .008 * H, .035 * H, 0)), M1 = lst.distanceTo(kn), M2 = kn.distanceTo(an), Mt = M1 + M2;
    const LR = prof(fem ? [[0, .036], [.1, .044], [.2, .051], [.35, .048], [.5, .036], [.54, .035], [.68, .036], [.9, .03], [1, .032]] : [[0, .036], [.1, .044], [.2, .05], [.35, .049], [.5, .039], [.54, .038], [.68, .039], [.9, .033], [1, .035]]);
    A.surf(nR(14), nR(18), (u, v) => { const th = u * Math.PI * 2, d = v * Mt, c = d < M1 ? lst.clone().lerp(kn, d / M1) : kn.clone().lerp(an, (d - M1) / M2), r = LR(v) * H;
      const crease = (1 + .06 * Math.pow(Math.max(0, Math.sin(th)), 30)), x = Math.cos(th) * r * (v < .15 ? lerp(.86, 1, v / .15) : 1), z = Math.sin(th) * r * crease * (v > .5 ? .95 : 1);
      const p = new THREE.Vector3(c.x + x, c.y + (v > .97 ? -.004 * H * Math.max(0, Math.sin(th)) : 0), c.z + z), uk = M1 / Mt, wK = ss(uk - .05, uk + .05, v);
      return { p, w: { [`${s}UpLeg`]: (1 - wK) * (v < .1 ? .55 + 4.5 * v : 1), [`${s}Leg`]: wK, Hips: v < .1 ? .45 - 4.5 * v : 0 }, uv: uvIn(R('trousers'), u, v) }; }, { tag: 6 });
    // ———— SHOE: heel → toe, flat sole at y = 0 ————
    const heel = an.clone().add(new THREE.Vector3(0, 0, -.036 * H)), toe = J[`${s}Toe_End`].clone().add(new THREE.Vector3(0, 0, .012 * H)), fl = toe.z - heel.z;
    const SW = prof([[0, .021], [.15, .026], [.5, .027], [.72, .029], [.9, .025], [1, .017]]), SH = prof([[0, .06], [.3, .064], [.5, .046], [.72, .032], [.92, .026], [1, .018]]);
    A.surf(nR(12), nR(9), (u, v) => { const th = u * Math.PI * 2, z = heel.z + v * fl, w = SW(v) * H, hgt = SH(v) * H, [x, yy] = sect(th, w, hgt, .01 * H, 2.8);
      const y = Math.max(0, yy + (yy > 0 ? 0 : .01 * H)) + .0, p = new THREE.Vector3(an.x + x + sx * .002 * H * v, y, z), ut = (J[`${s}ToeBase`].z - heel.z) / fl;
      return { p, w: { [`${s}Foot`]: 1 - ss(ut - .08, ut + .04, v), [`${s}ToeBase`]: ss(ut - .08, ut + .04, v) }, uv: uvIn(R(yy < .002 * H ? 'sole' : 'shoes'), u, v) }; }, { tag: 7 });
  }
  const geo = A.geometry();
  return { rig, geo, tris: A.I.length / 3, outfit: O, slot };
}

// bind a geometry to its rig as a SkinnedMesh with the given material
export function skin(ch, material) { const m = new THREE.SkinnedMesh(ch.geo, material); m.add(ch.rig.bones.Hips); m.bind(ch.rig.skeleton); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; ch.rig.root.add(m); ch.mesh = m; return m; }
