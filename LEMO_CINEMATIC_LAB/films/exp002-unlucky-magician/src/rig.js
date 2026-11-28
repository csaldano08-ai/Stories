// rig.js — one parametric rubber-hose rig for the three characters of THE UNLUCKY MAGICIAN
// (MAGICIAN, RABBIT, MAGIBUNNY = the magician turned into a small rabbit) and the continuous morph between them.
//
// Construction (why it holds up in every view):
// - The head is an ellipsoid. Every facial feature lives at a (azimuth, elevation) on it and is projected for the
//   current yaw, so front, 3/4, profile and back views are the same head, not four drawings that drift apart.
// - The torso is a stack of elliptic cross-sections (half-width a, half-depth b, belly bulge c). Its outline, the shirt
//   front, the buttons and the bow tie are all projected from those sections.
// - Limbs are rubber hoses of CONSTANT length: the bend is solved so the arc length always equals the rest length.
//   A hose only stretches when a pose asks for it explicitly (stretch: true), so elasticity is a choice, not an error.
// - Coordinates: character-local, origin on the ground between the feet, y down. 1 unit = 1 px at k = 1.
import * as T from './toon.js';
import { P, pieEye, brow, mouth, glove, shoe, ribbon, fillLocal } from './kit.js';
import { clamp, lerp, TAU } from '/core/lib.js';
const { shape, stroke, ell, arc, spline, quad, push, pop, translate, rotate, scale, S } = T;
const D2R = Math.PI / 180;

// ———————————————————— specs ————————————————————
export const MAGICIAN = {
  name: 'MAGICIAN',
  head: { cy: -456, rx: 82, ry: 96, jowl: .16, skin: P.white, shade: P.pale,
    eyeAz: .26, eyeEl: .16, eyeRx: 19, eyeRy: 29, browEl: .66, browW: 34,
    nose: { el: -.17, r: 19, out: .6, col: P.pale }, mous: 1, mousEl: -.4, mouthEl: -.64, mouthW: 54,
    hair: 1, hairCol: P.ink, curl: 1, earH: 1, earR: 1, earLen: 0, earW: 30, muzzle: 0, muzzleCol: P.white,
    teeth: 0, whisk: 0, tuft: 0, mousW: 16 },
  body: { shY: -342, hipY: -180, a: [48, 72, 52], b: [38, 62, 42], bulge: 20, col: P.ink, shade: P.dark,
    front: 1, frontW: [.46, .30, .16], frontCol: P.white, studs: 1, bow: 1, tails: 128, cotton: 0, neck: 14 },
  arm: { x: 44, y: -328, len: 150, w: 15, col: P.ink, glove: 1 },
  leg: { x: 24, len: 168, w: 15, col: P.ink, foot: 0, spats: 1 },   // foot 0 = shoe, 1 = rabbit foot
  height: 545,
};
export const RABBIT = {
  name: 'RABBIT',
  head: { cy: -212, rx: 60, ry: 56, jowl: .3, skin: P.light, shade: P.mid, foldR: 1.6,
    eyeAz: .3, eyeEl: .26, eyeRx: 16, eyeRy: 25, browEl: .7, browW: 24,
    nose: { el: -.08, r: 8, out: .25, col: P.ink }, mous: 0, mousEl: -.24, mouthEl: -.40, mouthW: 30,
    hair: 0, hairCol: P.ink, curl: 0, earH: 0, earR: 0, earLen: 118, earW: 36, muzzle: 1, muzzleCol: P.white,
    teeth: 1, whisk: 1, tuft: 1 },
  body: { shY: -152, hipY: -62, a: [30, 50, 44], b: [28, 46, 38], bulge: 8, col: P.light, shade: P.mid,
    front: 1, frontW: [.55, .62, .5], frontCol: P.white, studs: 0, bow: 0, tails: 0, cotton: 1, neck: 4 },
  arm: { x: 28, y: -142, len: 82, w: 12, col: P.light, glove: 1 },
  leg: { x: 22, len: 60, w: 13, col: P.light, foot: 1, spats: 0 },
  height: 270,
};
// the magician as a rabbit: rabbit body plan, but HIS nose, moustache, curl, brows, shirt front and bow tie
export const MAGIBUNNY = {
  name: 'MAGIBUNNY',
  head: { cy: -172, rx: 52, ry: 52, jowl: .2, skin: P.mid, shade: P.dmid, foldL: -.5,
    eyeAz: .3, eyeEl: .3, eyeRx: 13, eyeRy: 18, browEl: .78, browW: 22,
    nose: { el: -.1, r: 12, out: .5, col: P.pale }, mous: 1, mousEl: -.36, mouthEl: -.64, mouthW: 26, mousW: 11,
    hair: 0, hairCol: P.ink, curl: 1, earH: 0, earR: 0, earLen: 92, earW: 30, muzzle: 1, muzzleCol: P.white,
    teeth: 0, whisk: 0, tuft: 0 },
  body: { shY: -118, hipY: -48, a: [26, 42, 38], b: [24, 38, 32], bulge: 6, col: P.mid, shade: P.dmid,
    front: 1, frontW: [.42, .34, .2], frontCol: P.white, studs: 0, bow: 1, tails: 0, cotton: 1, neck: 4 },
  arm: { x: 24, y: -110, len: 66, w: 11, col: P.mid, glove: 1 },
  leg: { x: 18, len: 46, w: 12, col: P.mid, foot: 1, spats: 0 },
  height: 220,
};

// ———————————————————— spec interpolation (the morph) ————————————————————
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const toHex = v => '#' + v.map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
export function mixSpec(a, b, u) {
  if (u <= 0) return a; if (u >= 1) return b;
  const f = (x, y) => {
    if (typeof x === 'number') return lerp(x, y, u);
    if (typeof x === 'string' && x[0] === '#') { const p = hex(x), q = hex(y); return toHex(p.map((v, i) => lerp(v, q[i], u))); }
    if (Array.isArray(x)) return x.map((v, i) => f(v, y[i]));
    if (x && typeof x === 'object') { const o = {}; for (const k in x) o[k] = f(x[k], y[k]); return o; }
    return u < .5 ? x : y;
  };
  return f(a, b);
}

// ———————————————————— constant-length rubber hose ————————————————————
function bezLen(d, h) { let L = 0, px = 0, py = 0; for (let i = 1; i <= 20; i++) { const t = i / 20, x = 2 * (1 - t) * t * d / 2 + t * t * d, y = 2 * (1 - t) * t * h; L += Math.hypot(x - px, y - py); px = x; py = y; } return L; }
export function hoseBend(d, L) {
  if (d >= L) return 0; let lo = 0, hi = L * 1.2;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (bezLen(d, m) < L) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const QA = { limbs: [] };   // every limb drawn: { who, part, rest, drawn, stretch }
// a → b with rest length L; side = which way it bows (±1); returns the end point actually reached
function limb(who, part, a, b, L, side, w, col, o = {}) {
  let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-6;
  let end = b;
  if (d > L && !o.stretch) { end = [a[0] + dx / d * L, a[1] + dy / d * L]; d = L; }
  const h = d < L ? hoseBend(d, L) * (Math.sign(side) || 1) : 0;
  shape(T.noodle(a, end, h, w, w), { fill: col, lw: S.lw * .8 });
  QA.limbs.push({ who, part, rest: L, drawn: o.stretch ? Math.max(d, L) : (d < L ? bezLen(d, Math.abs(h)) : d), stretch: !!o.stretch });
  return end;
}

// ———————————————————— helpers ————————————————————
const prof3 = (v, t) => { // quadratic through v[0] (t=0), v[1] (t=.55), v[2] (t=1)
  const t1 = .55, a = v[0], b = v[1], c = v[2];
  const l0 = (t - t1) * (t - 1) / ((0 - t1) * (0 - 1)), l1 = (t - 0) * (t - 1) / ((t1 - 0) * (t1 - 1)), l2 = (t - 0) * (t - t1) / ((1 - 0) * (1 - t1));
  return a * l0 + b * l1 + c * l2;
};
function rabbitFoot(x, y, dir, k = 1, ang = 0, col = P.white) {
  push(); translate(x, y); rotate(ang); scale(dir * k, k);
  shape(spline([[-14, 0], [-18, -12], [-4, -18], [22, -17], [44, -12], [52, -3], [44, 4], [10, 4]], true, 6), { fill: col, lw: S.lw * .9 });
  for (const yy of [-9, -3]) stroke([[40, yy], [50, yy + 1]], S.lw * .55, { boil: .4 });
  pop();
}
function spat(x, y, k = 1) { shape(T.rr(x - 13 * k, y - 22 * k, 26 * k, 16 * k, 5 * k), { fill: P.white, lw: S.lw * .7 }); }

// ———————————————————— the rig ————————————————————
// p: { x, y, k, yaw(deg), sx, sy, lean, hop, t,
//      head: { yaw, tilt, dx, dy, sx, sy }, face: { eyes:{type,lx,ly,lid,lidTilt,side}, eyesL, eyesR, brows | browL/browR, mouth:{type,open,w}, teeth },
//      armL/armR: { x, y, hand, rot, flip, stretch, side, behind, front, k },  legL/legR: { x, y, ang, dir, stretch },
//      tails: swing rad, ears: { L: ang, R: ang, bendL, bendR }, earGrow (0..1 override),
//      hold: { R: fn(handPoint, angle) } to draw a prop in a hand, behind: fn(), front: fn(), who }
export function drawToon(p, spec) {
  const who = p.who || spec.name, H = spec.head, B = spec.body, A = spec.arm, Lg = spec.leg;
  const th = (p.yaw || 0) * D2R, cth = Math.cos(th), sth = Math.sin(th);
  const sx = p.sx ?? 1, sy = p.sy ?? 1, lean = p.lean || 0, hop = p.hop || 0, bend = p.bend || 0;
  // body space → character space: squash/stretch about the ground, lean (shear), then the waist bend about the hips
  const pivY = B.hipY * sy, cb = Math.cos(bend), sb = Math.sin(bend);
  const Bp = (x, y) => { const X = x * sx - lean * y * sy, Y = y * sy - pivY; return [X * cb - Y * sb, X * sb + Y * cb + pivY - hop]; };
  const bodyMatrix = () => { translate(0, pivY - hop); rotate(bend); translate(0, -pivY); T.transform(sx, 0, -lean * sy, sy, 0, 0); };
  push(); translate(p.x || 0, p.y || 0); scale(p.k || 1);
  if (p.rot) { const pv = p.pivot || [0, 0]; translate(pv[0], pv[1]); rotate(p.rot); translate(-pv[0], -pv[1]); }   // whole-body rotation (dives, flips)
  const facing = Math.abs(p.yaw || 0) < 12 ? 0 : Math.sign(p.yaw);

  // —— torso geometry ——
  const N = 12, rowsY = [], rows = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = lerp(B.shY, B.hipY, t), a = prof3(B.a, t), b = prof3(B.b, t), c = B.bulge * Math.sin(Math.PI * Math.min(1, t * 1.2));
    const xc = c * sth, half = Math.sqrt(a * a * cth * cth + b * b * sth * sth);
    rows.push({ t, y, a, b, c, xc, half }); rowsY.push(y);
  }
  const R0 = rows[0], RN = rows[N];
  const torso = [];
  for (const r of rows) torso.push([r.xc + r.half, r.y]);
  torso.push([RN.xc, RN.y + RN.b * .22 + 6]);
  for (let i = N; i >= 0; i--) torso.push([rows[i].xc - rows[i].half, rows[i].y]);
  torso.push([R0.xc, R0.y - 14]);
  const torsoPts = spline(torso, true, 6);
  // where a point at cross-section angle phi (0 = front centre) lands, and whether it faces us
  const onBody = (r, phi) => ({ x: r.xc + r.a * Math.sin(phi) * cth + r.b * Math.cos(phi) * sth, z: -r.a * Math.sin(phi) * sth + r.b * Math.cos(phi) * cth });
  const delta = r => Math.atan2(r.a * sth, r.b * cth);

  // —— limb anchors ——
  const shoulder = s => Bp(s * A.x * cth, A.y);
  const hip = s => Bp(s * Lg.x * cth, B.hipY + 4);
  const zSide = s => -s * sth;                      // > 0 = this side is nearer the camera
  const order = [-1, 1].sort((a, b) => zSide(a) - zSide(b));   // far side first

  const drawArm = s => {
    const key = s < 0 ? 'armL' : 'armR', a = p[key] || {};
    const sh = shoulder(s), tgt = [a.x ?? s * (A.x + 40) * cth, a.y ?? (A.y + A.len * .8)];
    const end = limb(who, key, sh, tgt, A.len, a.side ?? s * -1, A.w, A.col, a);
    const ang = a.rot ?? Math.atan2(end[1] - sh[1], end[0] - sh[0]);
    if (p.hold && p.hold[key] && a.holdBehind) p.hold[key](end, ang);
    if (A.glove) glove(end[0], end[1], ang, a.hand || 'open', (a.k || 1) * A.w / 15 * .92, { flip: a.flip ?? s < 0 });
    if (p.hold && p.hold[key] && !a.holdBehind) p.hold[key](end, ang);
  };
  const drawLeg = s => {
    const key = s < 0 ? 'legL' : 'legR', l = p[key] || {};
    const hp = hip(s), foot = [l.x ?? s * (Lg.x + 8), l.y ?? 0];
    const ankleH = Lg.foot > .5 ? 8 : 10;
    const end = limb(who, key, hp, [foot[0], foot[1] - ankleH], Lg.len, l.side ?? (facing || s) * .6, Lg.w, Lg.col, l);
    const dir = l.dir ?? (facing || s);
    const fx = end[0] - dir * 4, fy = end[1] + ankleH;
    if (Lg.foot > .5) rabbitFoot(fx - dir * 6, fy, dir, (Lg.len / 60) * .55 + .45, l.ang || 0, mixCol(P.ink, P.white, Lg.foot));
    else shoe(fx - dir * 6, fy, dir, 1.05, l.ang || 0);
    if (Lg.spats > .05) spat(end[0], fy - 2, Lg.spats);
  };

  // —— coat tails (behind) ——
  const drawTails = () => {
    if (B.tails < 4) return;
    const sw = p.tails || 0;
    for (const s of [-1, 1]) {
      // the root follows the body (bend included); the tail itself hangs with gravity and swings with the motion
      const root = Bp(s * B.a[2] * .5 * cth - B.b[2] * .7 * sth, B.hipY - 36), pts = [];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8, ang = sw * .9 * u + Math.sin(sw * 2 + u * 2) * .1 * u, out = s * (14 + 40 * u) * Math.abs(cth) - Math.sign(sth || 1) * (Math.abs(sth) * 26 * u);
        pts.push([root[0] + out - Math.sin(ang) * B.tails * u * (Math.sign(sth) || 1), root[1] + Math.cos(ang) * B.tails * u]);
      }
      const c = spline(pts, false, 4);
      shape(ribbon(c, 30, 20, true), { fill: B.tails > 4 && B.col === P.ink ? P.dark : B.col, lw: S.lw * .85 });
    }
  };
  const drawCotton = (front) => {
    if (B.cotton < .05) return;
    const r = RN, pt = onBody(r, Math.PI), z = pt.z;
    if ((z > 0) !== front) return;
    const [cx, cy] = Bp(pt.x - sth * 6, r.y - 10);
    shape(spline([[cx - 16, cy], [cx - 12, cy - 15], [cx, cy - 19], [cx + 13, cy - 14], [cx + 17, cy], [cx + 10, cy + 14], [cx - 9, cy + 15]], true, 4).map(q => [q[0], q[1]]), { fill: P.white, lw: S.lw * .8 });
  };

  if (p.behind) p.behind();
  drawCotton(false);
  if (cth >= -.2) drawTails();
  for (const s of order) if (zSide(s) < -.05) drawArm(s);   // far arm behind everything
  for (const s of order) drawLeg(s);
  for (const s of order) if (zSide(s) >= -.05 && p[s < 0 ? 'armL' : 'armR']?.behind) drawArm(s);

  // —— torso ——
  push(); bodyMatrix();
  shape(torsoPts, {
    fill: B.shade, lw: S.lw, shade: () => {
      // hard-edged form shadow: base colour shifted toward the upper-left light
      fillLocal(torsoPts.map(q => [q[0] - 9 - Math.abs(sth) * 4, q[1] - 6]), B.col);
      // shirt front / belly patch (only the part that faces us)
      if (B.front > .02) {
        const L = [], Rr = [];
        for (const r of rows) {
          const w = prof3(B.frontW, r.t), dl = delta(r), lo = Math.max(-w, -Math.PI / 2 - dl), hi = Math.min(w, Math.PI / 2 - dl);
          if (lo >= hi) continue;
          L.push([onBody(r, lo).x, r.y]); Rr.push([onBody(r, hi).x, r.y]);
        }
        if (L.length > 2) fillLocal(spline([...L, ...Rr.reverse()], true, 3), B.frontCol);
      }
    }
  });
  // studs on the shirt front
  if (B.studs) for (const tt of [.22, .42, .62]) {
    const r = rows[Math.round(tt * N)], pt = onBody(r, 0); if (pt.z > .2) T.dot(pt.x, r.y, 3.4);
  }
  pop();
  drawCotton(true);
  if (cth < -.2) drawTails();

  // —— head ——
  const hTh = th + (p.head?.yaw || 0) * D2R, ch = Math.cos(hTh), shh = Math.sin(hTh);
  const neck = Bp(R0.xc * .6, B.shY + 4);
  const hc = Bp(R0.xc * .8 + (p.head?.dx || 0), H.cy + (p.head?.dy || 0));
  // neck (short) — a stub of skin under the head
  if (B.neck > 2) shape(T.rr(neck[0] - 12, neck[1] - B.neck - 8, 24, B.neck + 14, 8), { fill: H.skin, lw: S.lw * .8 });
  // bow tie at the neck, on the front of the body
  if (B.bow > .05) {
    const pt = onBody(R0, 0);
    if (pt.z > -.1) {
      const [bx, by] = Bp(pt.x, B.shY - 2), wk = (.35 + .65 * Math.abs(Math.cos(delta(R0)))) * B.bow, sz = 1 + (spec === MAGIBUNNY ? -.25 : 0);
      push(); translate(bx, by); rotate(p.bowRot || 0); scale(wk * sz * (p.bowS || 1), sz);
      shape([[0, 0], [-34, -16], [-30, 0], [-34, 16]], { fill: P.ink, lw: S.lw * .8 });
      shape([[0, 0], [34, -16], [30, 0], [34, 16]], { fill: P.ink, lw: S.lw * .8 });
      shape(T.rr(-8, -9, 16, 18, 5), { fill: P.dark, lw: S.lw * .8 });
      pop();
    }
  }
  for (const s of order) if (zSide(s) >= -.05 && !p[s < 0 ? 'armL' : 'armR']?.behind && !p[s < 0 ? 'armL' : 'armR']?.front) drawArm(s);

  push(); translate(hc[0], hc[1]); rotate((p.head?.tilt || 0) + bend); scale(p.head?.sx || 1, p.head?.sy || 1);
  drawHead(p, spec, ch, shh, hTh);
  if (p.onHead) p.onHead(spec.head);
  pop();
  for (const s of order) if (p[s < 0 ? 'armL' : 'armR']?.front) drawArm(s);
  if (p.front) p.front();
  pop();
}
const mixCol = (a, b, u) => toHex(hex(a).map((v, i) => lerp(v, hex(b)[i], clamp(u))));

// ———————————————————— head ————————————————————
// head alone (model sheets): centre at (x, y)
export function headOnly(x, y, k, spec, face = {}, yaw = 0, o = {}) {
  const th = yaw * D2R; push(); translate(x, y); scale(k); rotate(o.tilt || 0); scale(o.sx || 1, o.sy || 1);
  drawHead({ face, ears: o.ears, earGrow: o.earGrow }, spec, Math.cos(th), Math.sin(th), th); pop();
}
function drawHead(p, spec, ch, shh, hTh) {
  const H = spec.head, rx = H.rx, ry = H.ry, f = p.face || {};
  const proj = (az, el, r = 1) => { const a = az + hTh; return { x: rx * Math.sin(a) * Math.cos(el) * r, y: -ry * Math.sin(el) * r, z: Math.cos(a) * Math.cos(el) }; };
  const outline = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, s = Math.sin(a); outline.push([Math.cos(a) * rx * (1 + H.jowl * Math.max(0, s)), s * ry]); }
  // —— ears (behind the skull) ——
  const earLen = H.earLen * (p.earGrow ?? 1);
  if (earLen > 3) for (const s of [-1, 1]) {
    // leaf-shaped ear: narrow at the root, widest at 45 %, pointed tip; an optional fold (the rabbit's floppy right ear)
    const base = proj(s * .34, .74), e = p.ears || {}, ang = (s < 0 ? e.L : e.R) ?? s * .1, bend = (s < 0 ? e.bendL : e.bendR) ?? 0;
    const fold = (s < 0 ? (e.foldL ?? H.foldL) : (e.foldR ?? H.foldR)) || 0, n = 14, c = [];
    let x = base.x + Math.sin(ang) * 4, y = base.y + 4, a = ang;
    for (let i = 0; i <= n; i++) { const u = i / n; c.push([x, y]); a = ang + bend * u * u + (u > .6 ? fold * s * Math.min(1, (u - .6) / .2) : 0); x += Math.sin(a) * earLen / n; y -= Math.cos(a) * earLen / n; }
    const W = H.earW * (.6 + .4 * Math.min(1, earLen / 60)), wAt = u => W * (.42 + .62 * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** .8) * (1 - .55 * u * u);
    const Lp = [], Rp = [], Li = [], Ri = [];
    for (let i = 0; i <= n; i++) { const u = i / n, q0 = c[Math.max(0, i - 1)], q1 = c[Math.min(n, i + 1)]; let dx = q1[0] - q0[0], dy = q1[1] - q0[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; const w = wAt(u) / 2;
      Lp.push([c[i][0] - dy * w, c[i][1] + dx * w]); Rp.push([c[i][0] + dy * w, c[i][1] - dx * w]); if (i > 1 && i < n) { Li.push([c[i][0] - dy * w * .45, c[i][1] + dx * w * .45]); Ri.push([c[i][0] + dy * w * .45, c[i][1] - dx * w * .45]); } }
    const tip = c[n], outline = spline([...Lp, [tip[0] + (tip[0] - c[n - 1][0]) * .6, tip[1] + (tip[1] - c[n - 1][1]) * .6], ...Rp.reverse()], true, 3);
    shape(outline, { fill: H.skin, lw: S.lw * .9, shade: () => { if (ch > .05) fillLocal(spline([...Li, ...Ri.reverse()], true, 3), P.dmid); } });
  }
  // —— human ears ——
  if (H.earH > .05) for (const s of [-1, 1]) {
    const e = proj(s * Math.PI / 2, .02); if (e.z > .3) continue;   // near ear in profile is drawn after the head
    shape(ell(e.x * 1.02 + s * 6 * Math.abs(ch), e.y, 11 * H.earH, 17 * H.earH), { fill: H.skin, lw: S.lw * .8 });
  }
  // —— skull ——
  shape(outline, {
    fill: H.shade, lw: S.lw, shade: () => {
      fillLocal(outline.map(q => [q[0] - 8, q[1] - 7]), H.skin);
      // muzzle
      if (H.muzzle > .05) { const m = proj(0, -.22); if (m.z > -.2) fillLocal(ell(m.x * .92, m.y + 4, rx * .52 * (.55 + .45 * Math.abs(ch)), ry * .42), H.muzzleCol); }
      // hair cap above the projected hairline (slicked, with a shine)
      if (H.hair > .05) {
        const hl = [], hairEl = az => { const c = Math.cos(az); return .36 + .56 * Math.max(0, c) - 1.1 * Math.max(0, -c) - .1 * Math.exp(-(az - .25) * (az - .25) * 30) + .05 * Math.sin(az); };
        for (let i = 0; i <= 30; i++) { const a = -Math.PI / 2 + i / 30 * Math.PI, az = a - hTh, el = lerp(1.2, hairEl(az), H.hair); hl.push([rx * Math.sin(a) * Math.cos(el) * 1.02, -ry * Math.sin(el)]); }
        fillLocal([[hl[0][0] - 40, -ry * 2], ...hl, [hl[hl.length - 1][0] + 40, -ry * 2]], H.hairCol);
        const sh = proj(-.25, .78); if (sh.z > 0) stroke(arc(sh.x, sh.y + 8, rx * .34, ry * .16, Math.PI * 1.15, Math.PI * 1.7, 8), S.lw * .55, { line: P.mid, boil: .5 });
      }
    }
  });
  // —— eyes ——
  const eyeOf = (s) => {
    const e = proj(s * H.eyeAz, H.eyeEl); if (e.z < -.02) return null;
    const fk = .62 + .38 * clamp(e.z / Math.cos(H.eyeEl));
    return { x: e.x, y: e.y, fk, z: e.z };
  };
  const look = { ...(f.eyes || {}) };
  look.lx = clamp((look.lx ?? 0) + shh * .55, -1, 1);
  for (const s of [-1, 1]) {
    const e = eyeOf(s); if (!e) continue;
    const o = { ...look, ...(s < 0 ? f.eyesL : f.eyesR), lidCol: H.skin };
    const sq = o.sq ?? 1;
    pieEye(e.x, e.y, H.eyeRx * e.fk, H.eyeRy * sq, o);
  }
  // —— brows ——
  for (const s of [-1, 1]) {
    const b = proj(s * H.eyeAz * 1.05, H.browEl + (f.browY || 0)); if (b.z < .05) continue;
    const type = (s < 0 ? f.browL : f.browR) ?? f.brows ?? 'flat';
    if (type !== 'none') brow(b.x, b.y, H.browW * (.5 + .5 * b.z), type, s);
  }
  // —— mouth (under the moustache) ——
  const m = proj(0, H.mouthEl);
  if (m.z > -.1) {
    const mo = f.mouth || { type: 'smile' }, wk = .55 + .45 * clamp(m.z);
    if (mo.type === 'scream') {
      const w = (mo.w ?? H.mouthW) * wk * .9, h = w * (mo.open ?? .9), cx = m.x + shh * 4, cy = m.y;
      const top = [], bot = []; for (let i = 0; i <= 12; i++) { const u = i / 12, x = cx - w / 2 + u * w; top.push([x, cy - h * .3 + Math.sin(u * TAU * 2.5) * 3]); bot.push([x, cy + h * .7 - Math.sin(u * Math.PI) * h * .15 + Math.sin(u * TAU * 3 + 1) * 4]); }
      shape([...top, ...bot.reverse()], { fill: P.ink, lw: S.lw * .9, shade: () => { fillLocal([[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy - h * .12], [cx - w, cy - h * .12]], P.white); fillLocal(ell(cx, cy + h * .62, w * .3, h * .2), P.dmid); } });
    } else mouth(m.x + shh * 4, m.y, (mo.w ?? H.mouthW) * wk, mo.type, mo);
    if (H.teeth > .05 && (mo.teeth ?? 1)) { const t0 = proj(0, -.2); shape(T.rr(t0.x - 9 * wk, t0.y + 6, 18 * wk, 15, 3), { fill: P.white, lw: S.lw * .65 }); stroke([[t0.x, t0.y + 7], [t0.x, t0.y + 20]], S.lw * .45); }
  }
  // —— whiskers ——
  if (H.whisk > .05) for (const s of [-1, 1]) { const w0 = proj(s * .28, -.16); if (w0.z < .1) continue; for (const dy of [-5, 4]) stroke([[w0.x, w0.y + dy], [w0.x + s * 34 * (.4 + .6 * Math.abs(ch)) + shh * 10, w0.y + dy * 2.2 - 3]], S.lw * .45, { boil: .6 }); }
  // —— moustache (two curled ribbons projected on the face) ——
  if (H.mous > .05) for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const u = i / 10, q = proj(s * (.03 + .5 * u), H.mousEl - .05 * Math.sin(Math.PI * u) + .12 * Math.pow(u, 4), 1.06); if (q.z < -.15) break; pts.push([q.x, q.y]); }
    if (pts.length > 2) {
      const last = pts[pts.length - 1], dirx = Math.sign(last[0] - pts[0][0]) || s;
      pts.push([last[0] + dirx * 7, last[1] - 10], [last[0] + dirx * 1, last[1] - 18], [last[0] - dirx * 5, last[1] - 12]);   // the curl at the tip
      shape(ribbon(spline(pts, false, 4), (H.mousW || 15) * H.mous, 3.5, true), { fill: P.ink, lw: S.lw * .7 });
    }
  }
  // —— nose ——
  const n = proj(0, H.nose.el); if (n.z > -.35) {
    const out = (rx + H.nose.r * H.nose.out) / rx, nn = proj(0, H.nose.el, out);
    shape(ell(nn.x, nn.y, H.nose.r * 1.05, H.nose.r * .92), { fill: H.nose.col, lw: S.lw * .9 });
    T.dot(nn.x - H.nose.r * .35, nn.y - H.nose.r * .3, Math.max(1.6, H.nose.r * .2), P.white);
  }
  // —— near human ear in profile ——
  if (H.earH > .05) for (const s of [-1, 1]) { const e = proj(s * Math.PI / 2, .02); if (e.z <= .3) continue; shape(ell(e.x - Math.sign(shh) * 10, e.y, 12 * H.earH, 18 * H.earH), { fill: H.skin, lw: S.lw * .8, shade: () => fillLocal(arc(e.x - Math.sign(shh) * 10, e.y, 6, 10, -1, 1, 6), H.shade) }); }
  // —— the curl (silhouette signature) ——
  if (H.curl > .05) {
    const c = proj(.12, .9), k2 = H.curl;
    const pts = [[c.x, c.y + 6], [c.x + 10 * k2, c.y - 16 * k2], [c.x + 26 * k2, c.y - 22 * k2], [c.x + 32 * k2, c.y - 8 * k2], [c.x + 22 * k2, c.y + 2 * k2], [c.x + 16 * k2, c.y - 8 * k2]];
    shape(ribbon(spline(pts, false, 5), 9 * k2, 3, true), { fill: P.ink, lw: S.lw * .5 });
  }
  if (H.tuft > .05) { const c = proj(0, 1.0); for (const dx of [-10, 0, 10]) shape(ribbon(quad([c.x + dx * .6, c.y + 8], [c.x + dx, c.y - 8], [c.x + dx * 1.6, c.y - 18], 6), 9, 2, true), { fill: H.skin, lw: S.lw * .6 }); }
}

// ———————————————————— props ————————————————————
export function wand(x, y, ang, len = 118, k = 1) {
  push(); translate(x, y); rotate(ang); scale(k);
  shape(T.rr(-len * .25, -5, len, 10, 4), { fill: P.ink, lw: S.lw * .7 });
  shape(T.rr(len * .75 - 16, -5.5, 16, 11, 4), { fill: P.white, lw: S.lw * .7 });
  shape(T.rr(-len * .25, -5.5, 14, 11, 4), { fill: P.white, lw: S.lw * .7 });
  pop();
}
// top hat: base of the crown at (x, y), tilt ang; open = 0..1 shows the dark opening seen from above
export function topHat(x, y, ang = 0, k = 1, o = {}) {
  push(); translate(x, y); rotate(ang); scale(k, k * (o.sy || 1));
  const w = 92, h = 118;
  if (o.upside) { // crown down, opening up (on the table). inside: back half of the brim + the dark opening (behind anything in the hat); walls: crown + front half of the brim (in front)
    const R1 = w / 2 + 34, r1 = 15, R0 = w / 2 + 2, r0 = 10;
    const all = !o.inside && !o.walls;
    if (o.inside || all) {
      shape([...T.arc(0, 0, R1, r1, Math.PI, TAU, 20), ...T.arc(0, 0, R0, r0, TAU, Math.PI, 20)], { fill: P.ink, lw: S.lw });
      shape(ell(0, 0, R0, r0), { fill: '#000', lw: S.lw * .7 });
      shape(T.arc(0, 1, R0 - 4, r0 - 3, Math.PI * 1.05, Math.PI * 1.95, 12).concat([[0, 2]]), { fill: P.dark, stroke: false, boil: .3 });
    }
    if (o.walls || all) {
      shape([[-w / 2, 2], [-w / 2 + 6, h], [w / 2 - 6, h], [w / 2, 2], ...T.arc(0, 2, w / 2, 9, 0, Math.PI, 12)], { fill: P.ink, lw: S.lw });
      shape(T.rect(-w / 2 + 3, h * .62, w - 6, 16), { fill: P.dmid, lw: S.lw * .6 });
      shape([...T.arc(0, 0, R1, r1, 0, Math.PI, 20), ...T.arc(0, 0, R0, r0, Math.PI, 0, 20)], { fill: P.ink, lw: S.lw });
      stroke(T.arc(0, 3, R1 - 6, r1 - 4, .2, Math.PI - .2, 14), S.lw * .5, { line: P.dmid });
    }
  } else {
    shape(ell(0, 0, w / 2 + 34, 14), { fill: P.ink, lw: S.lw });
    shape([[-w / 2, 0], [-w / 2 + 4, -h], [w / 2 - 4, -h], [w / 2, 0]], { fill: P.ink, lw: S.lw });
    shape(ell(0, -h, w / 2 - 4, 11), { fill: P.dark, lw: S.lw * .8 });
    shape(T.rect(-w / 2 + 1, -26, w - 2, 16), { fill: P.dmid, lw: S.lw * .6 });
    stroke(quad([-w / 2 + 14, -h + 16], [-w / 2 + 12, -h * .5], [-w / 2 + 16, -30]), S.lw * .6, { line: P.mid, boil: .5 });
  }
  pop();
}
