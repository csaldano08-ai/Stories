// toon2d.js — 2.5D drawing engine for the 2D concepts (C sitcom, E comic puppet).
// The SAME 3D skeleton (rig.js) is solved, then every part is drawn in Canvas2D from its projected frame:
//   • volumes (head, belly, chest, hands, feet) = projected ellipsoids (exact 2D ellipse of the 3D ellipsoid, ortho approx);
//   • limbs = tapered capsules between projected joints, width from the world radius at that depth;
//   • face features = 2D vector art drawn in a plane tangent to the head, mapped with an affine transform, so the
//     same eye / brow / mouth turns, foreshortens and hides with the head (3/4, profile, back are automatic);
//   • lines are stroked with the identity transform: constant width at every size (and can "boil").
// Parts are depth-sorted every frame. Nothing is a pre-drawn picture: every pose and expression is computed.
import * as THREE from 'three';
import { V } from './rig.js';
import { CAMS } from './views.js';
import { mulberry } from './util.js';

export function makeProjector(W, H) {
  const cam = new THREE.PerspectiveCamera(30, W / H, .2, 500);
  function frame(key, yaw = 0, over = {}) { const c = { ...CAMS[key], ...over }, tg = V(...c.t), y = yaw * Math.PI / 180;
    cam.position.set(tg.x + Math.sin(y) * c.d * Math.cos(c.el), tg.y + Math.sin(c.el) * c.d, tg.z + Math.cos(y) * c.d * Math.cos(c.el)); cam.lookAt(tg); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); }
  const _v = V();
  function P(p) { _v.copy(p).applyMatrix4(cam.matrixWorldInverse); const z = -_v.z; const s = H / 2 / Math.tan(15 * Math.PI / 180) / z;
    return { x: W / 2 + _v.x * s, y: H / 2 - _v.y * s, z, s }; }
  const toCam = p => cam.position.clone().sub(p).normalize();
  return { cam, frame, P, toCam };
}

// ellipse of a projected ellipsoid: centre c, three semi-axis vectors (world) → {x,y,rx,ry,rot,z}
export function projEllipsoid(pr, c, axes) {
  const o = pr.P(c); const J = axes.map(a => { const q = pr.P(c.clone().add(a)); return [q.x - o.x, q.y - o.y]; });
  let a = 0, b = 0, d = 0; for (const [x, y] of J) { a += x * x; b += x * y; d += y * y; }
  const tr = a + d, det = a * d - b * b, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const l1 = tr / 2 + disc, l2 = tr / 2 - disc, rot = .5 * Math.atan2(2 * b, a - d);
  return { x: o.x, y: o.y, rx: Math.sqrt(Math.max(l1, 1e-6)), ry: Math.sqrt(Math.max(l2, 1e-6)), rot, z: o.z };
}
// affine map of a local plane (origin c, unit axes u, v in world, scale k world units per local unit) → setTransform args
export function planeXf(pr, c, u, v, k = 1) { const o = pr.P(c), a = pr.P(c.clone().addScaledVector(u, k)), b = pr.P(c.clone().addScaledVector(v, k));
  return [a.x - o.x, a.y - o.y, b.x - o.x, b.y - o.y, o.x, o.y]; }   // local +y follows v (up on the surface)

// a "pen": fills and strokes with constant width, optional boil (deterministic wobble on twos)
export function makePen(ctx, st) {
  const R = mulberry(1);
  const P = {
    st, ctx, boil: 0,
    wob(pts) { if (!st.boil) return pts; const k = P.boil; return pts.map((p, i) => { const h = Math.sin(i * 12.9898 + k * 78.233 + p[0] * .05) * 43758.5453; const n = (h - Math.floor(h)) - .5; return [p[0] + n * st.boil, p[1] + ((h * 7) % 1 - .5) * st.boil]; }); },
    poly(pts, fill, o = {}) { const q = P.wob(pts); const path = () => { ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }; path();
      P.finish(fill, { ...o, path }); },
    finish(fill, o = {}) {
      if (st.card && !o.noCard) { ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = st.card; ctx.lineWidth = st.cardW; ctx.shadowColor = st.cast; ctx.shadowBlur = st.castBlur; ctx.shadowOffsetX = st.castX; ctx.shadowOffsetY = st.castY; ctx.stroke(); ctx.restore(); ctx.save(); ctx.strokeStyle = st.card; ctx.lineWidth = st.cardW; ctx.stroke(); ctx.restore(); }
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (o.shade) { ctx.save(); ctx.clip(); o.shade(); ctx.restore(); o.path && o.path(); }   // the shade callback replaces the path: rebuild it before the ink
      if (!o.noLine) { ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = o.ink || st.ink; ctx.lineWidth = o.lw ?? st.lw; ctx.stroke(); }
    },
    ellPts(e, n = 40) { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * e.rx, y = Math.sin(a) * e.ry; pts.push([e.x + x * Math.cos(e.rot) - y * Math.sin(e.rot), e.y + x * Math.sin(e.rot) + y * Math.cos(e.rot)]); } return pts; },
    capsule(a, b, ra, rb, n = 10) {   // tapered capsule between screen points a, b with radii ra, rb
      const f = Math.atan2(b.y - a.y, b.x - a.x), pts = [];
      for (let i = 0; i <= n; i++) { const t = f - Math.PI / 2 + Math.PI * i / n; pts.push([b.x + Math.cos(t) * rb, b.y + Math.sin(t) * rb]); }
      for (let i = 0; i <= n; i++) { const t = f + Math.PI / 2 + Math.PI * i / n; pts.push([a.x + Math.cos(t) * ra, a.y + Math.sin(t) * ra]); }
      return pts;
    },
    dots(clipFill, col, step, r) { ctx.fillStyle = col; for (let y = 0; y < ctx.canvas.height; y += step) for (let x = (y / step % 2) * step / 2; x < ctx.canvas.width; x += step) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); } },
  };
  return P;
}
