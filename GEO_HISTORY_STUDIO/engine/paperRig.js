// paperRig.js — 2.5D cut-paper characters drawn in Canvas2D with a real hierarchy:
// root (hips) → torso → neck → head (hair, ears, eyes + lids, brows, nose, mouth, accessories)
//              → shoulders → upper arm → forearm → hand (palm + thumb + 3 fingers: open / grip / point / flat)
//              → hips → thigh → shin → shoe
// Arms and legs reach targets with an analytic two-bone IK (segment lengths are constants; a target out of reach is
// clamped and logged in rig.QA, never stretched). The finished drawing gets a cut-card edge and a separate soft shadow.
// Coordinates: character canvas pixels, y down; the root is the hip centre. `face` = +1 (looking right) or −1.
export const INK = '#2a211b';
const TAU = Math.PI * 2;
export function ik2(sx, sy, tx, ty, l1, l2, bend = 1) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const max = l1 + l2 - 1e-3, min = Math.abs(l1 - l2) + 1e-3;
  let clamped = false; if (d > max) { dx *= max / d; dy *= max / d; d = max; clamped = true; } if (d < min) { dx *= min / d; dy *= min / d; d = min; clamped = true; }
  const a = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const a1 = a - bend * c; const ex = sx + Math.cos(a1) * l1, ey = sy + Math.sin(a1) * l1;
  return { ex, ey, hx: sx + dx, hy: sy + dy, a1, a2: Math.atan2(sy + dy - ey, sx + dx - ex), clamped };
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function inked(ctx, fill, lw = 5) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
function shade(ctx, path, col) { ctx.save(); ctx.clip(path); ctx.fillStyle = col; ctx.fill(); ctx.restore(); }
// a limb segment: tapered capsule from (x1,y1) w1 to (x2,y2) w2
function seg(ctx, x1, y1, x2, y2, w1, w2, fill, lw = 5, shadeCol) {
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a);
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); ctx.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
  ctx.arc(x2, y2, w2 / 2, a + Math.PI / 2, a - Math.PI / 2, true);
  ctx.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2);
  ctx.arc(x1, y1, w1 / 2, a - Math.PI / 2, a + Math.PI / 2, true);
  ctx.closePath(); inked(ctx, fill, lw);
  if (shadeCol) { ctx.save(); ctx.clip(); ctx.beginPath(); ctx.moveTo(x1 - nx * w1 * .5, y1 - ny * w1 * .5); ctx.lineTo(x2 - nx * w2 * .5, y2 - ny * w2 * .5); ctx.lineWidth = Math.min(w1, w2) * .45; ctx.strokeStyle = shadeCol; ctx.stroke(); ctx.restore(); }
}
// the one hand used everywhere: palm, thumb, three fingers (never more), posed by curl
export function drawHand(ctx, x, y, ang, s, pose, skin, skinShade, mirror = 1, fingersOnly = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s * mirror);
  const curl = { open: [0, 0, 0], grip: [1, 1, 1], point: [0, 1, 1], flat: [0, 0, 0], fist: [1.2, 1.2, 1.2], hold: [.75, .75, .75] }[pose] || [0, 0, 0];
  const spread = pose === 'open' ? .22 : pose === 'flat' ? .04 : .1;
  // fingers (drawn first, palm overlaps their roots)
  for (let i = 0; i < 3; i++) {
    const fa = (i - 1) * spread, c = curl[i], L1 = 15, L2 = 13 * (1 - .15 * c);
    const bx = 22, by = (i - 1) * 9.5;
    const x1 = bx + Math.cos(fa) * L1, y1 = by + Math.sin(fa) * L1;
    const a2 = fa + c * 1.9, x2 = x1 + Math.cos(a2) * L2, y2 = y1 + Math.sin(a2) * L2;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.lineWidth = 14.5; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.lineWidth = 9.5; ctx.strokeStyle = skin; ctx.stroke();
  }
  // palm (skipped on the second pass over a held prop: only the fingers and thumb wrap over it)
  if (!fingersOnly) { ctx.beginPath(); ctx.ellipse(10, 0, 19, 17, 0, 0, TAU); inked(ctx, skin, 5);
  ctx.beginPath(); ctx.ellipse(6, 6, 12, 7, .3, 0, TAU); ctx.fillStyle = skinShade; ctx.globalAlpha = .45; ctx.fill(); ctx.globalAlpha = 1; }
  // thumb (on the near side, wraps over a held object when gripping)
  const tc = pose === 'open' || pose === 'flat' ? 0 : pose === 'point' ? .9 : .7;
  const tb = [6, -13], ta = -.9 + tc * 1.2, tx = tb[0] + Math.cos(ta) * 17, ty = tb[1] + Math.sin(ta) * 17;
  ctx.beginPath(); ctx.moveTo(tb[0], tb[1]); ctx.lineTo(tx, ty); ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke();
  ctx.lineWidth = 10; ctx.strokeStyle = skin; ctx.stroke();
  ctx.restore();
  // returns the grip point (where a held object's handle sits), in canvas coordinates
  const gx = x + Math.cos(ang) * 26 * s - Math.sin(ang) * 2 * s * mirror, gy = y + Math.sin(ang) * 26 * s + Math.cos(ang) * 2 * s * mirror;
  return { gx, gy };
}
// eyes, lids, brows, mouth: the expression system
export function drawFace(ctx, P, F, C) {
  const look = F.look || [0, 0];
  for (const side of [-1, 1]) {
    const ex = P.eyeX * side + (F.turn || 0) * 10, ey = P.eyeY, rw = P.eyeW, rh = P.eyeH;
    const sq = side < 0 ? (F.squintL || 0) : (F.squintR || 0);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(ex, ey, rw, rh * (1 - .35 * sq), 0, 0, TAU); ctx.fillStyle = '#fbf7ee'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.beginPath(); ctx.arc(ex + look[0] * rw * .45, ey + look[1] * rh * .4, rw * .52, 0, TAU); ctx.fillStyle = C.iris; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + look[0] * rw * .45, ey + look[1] * rh * .4, rw * .3, 0, TAU); ctx.fillStyle = '#16110d'; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + look[0] * rw * .45 - rw * .18, ey + look[1] * rh * .4 - rh * .2, rw * .13, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
    // upper lid: closes from the top (blink = 1 closed); lower lid rises for a smile/squint
    const lid = Math.max(F.lid || 0, F.blink || 0);
    ctx.fillStyle = C.lid; ctx.fillRect(ex - rw - 2, ey - rh - 2, rw * 2 + 4, (rh * 2 + 4) * lid);
    if (lid > .05) { ctx.beginPath(); ctx.moveTo(ex - rw, ey - rh + (rh * 2) * lid); ctx.lineTo(ex + rw, ey - rh + (rh * 2) * lid); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke(); }
    const low = F.lowLid || 0; if (low > 0) { ctx.fillStyle = C.lid; ctx.fillRect(ex - rw - 2, ey + rh * (1 - 2 * low * .5), rw * 2 + 4, rh * 2); }
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(ex, ey, rw, rh * (1 - .35 * sq), 0, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
    // brow: angle (+ = inner end down = cross/determined), raise in px
    const b = side < 0 ? (F.browL || F.brow || { a: 0, y: 0 }) : (F.browR || F.brow || { a: 0, y: 0 });
    const by = ey - rh - P.browGap - (b.y || 0), bw = P.browW, ba = (b.a || 0) * side;
    ctx.save(); ctx.translate(ex, by); ctx.rotate(ba);
    ctx.beginPath(); ctx.moveTo(-bw / 2, 3); ctx.quadraticCurveTo(0, -6 - (b.arch || 0) * 6, bw / 2, 3);
    ctx.lineWidth = P.browT; ctx.strokeStyle = C.brow; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
  }
  // mouth: open (0…1), smile (−1…1), width, round ('o' vowel)
  const m = F.mouth || {}; const op = Math.max(0, Math.min(1, m.open || 0)), sm = m.smile || 0, rnd = m.round || 0;
  const mw = P.mouthW * (1 - .45 * rnd) * (1 + .12 * sm), mx = (F.turn || 0) * 8, my = P.mouthY;
  const h = 4 + op * P.mouthH * (1 + .4 * rnd);
  ctx.beginPath();
  ctx.moveTo(mx - mw / 2, my - sm * 14);
  ctx.quadraticCurveTo(mx, my - 2 + sm * 16 - h * .15, mx + mw / 2, my - sm * 14);   // upper lip
  ctx.quadraticCurveTo(mx, my + h + sm * 18, mx - mw / 2, my - sm * 14);              // lower lip
  ctx.closePath();
  if (op > .05) {
    ctx.fillStyle = '#5a1f1c'; ctx.fill();
    ctx.save(); ctx.clip(); ctx.beginPath(); ctx.ellipse(mx, my + h + sm * 6, mw * .32, h * .45, 0, 0, TAU); ctx.fillStyle = '#d06a5e'; ctx.fill();
    ctx.fillStyle = '#fbf7ee'; ctx.fillRect(mx - mw / 2, my - sm * 14 - 6, mw, 6 + h * .18); ctx.restore();
  }
  ctx.lineWidth = 4.5; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
}

// ------------------------------------------------------------------ character definition + draw
// spec: proportions, colours and per-character drawing callbacks (torso, hair, accessories)
// pose (all coordinates relative to the hip root, in the character's own facing — the rig mirrors for face −1):
//   x, y, face (±1), lean (rad), bob (px), hideLegs,
//   head {rot, dx, dy, turn}, expr {look, blink, lid, lowLid, brow|browL|browR, mouth, squintL, squintR},
//   arms {far|near: {hand:[x,y], pose, ang (hand rotation offset), bend}}, legs {far|near: {foot:[x,y], bend}},
//   hold {far|near: fn(ctx, grip)} — a held prop is drawn between the palm and the fingers' wrap
export function makeCharacter(S) {
  const QA = { clamps: [], frames: 0, reach: {} };
  const mk = () => { const c = document.createElement('canvas'); c.width = S.w; c.height = S.h; return [c, c.getContext('2d')]; };
  const [cv, ctx0] = mk(), [tmp, tx] = mk(), [out, ox] = mk(), [shadow, sx] = mk();
  const [cvF, ctxF] = mk(), [outF, oxF] = mk();   // the near arm as a separate cut-out layer (goes in front of desks and props)
  let ctx = ctx0;
  let last = {};
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  function draw(pose, t = 0) {
    QA.frames++;
    const p = Object.assign({ x: S.w / 2, y: S.hipY, face: 1, lean: 0, bob: 0, head: {}, expr: {}, arms: {}, legs: {}, hold: {} }, pose);
    ctx = ctx0; ctx.clearRect(0, 0, S.w, S.h); ctxF.clearRect(0, 0, S.w, S.h);
    ctx.save(); ctx.translate(p.x, p.y + p.bob); if (p.face < 0) ctx.scale(-1, 1);
    const J = {};   // joints, root space
    // ---- legs
    if (!p.hideLegs) for (const side of ['far', 'near']) {
      const lp = p.legs[side] || {}, hx = (side === 'far' ? -1 : 1) * S.hipW / 2;
      const f = lp.foot || [hx, S.legL1 + S.legL2 - 1];
      const k = ik2(hx, 0, f[0], f[1], S.legL1, S.legL2, lp.bend ?? -1);
      if (k.clamped && !lp.straight) QA.clamps.push([+t.toFixed(2), S.name, side + 'Leg']);
      J[side + 'Leg'] = k;
      const col = side === 'far' ? S.legFar : S.leg;
      seg(ctx, hx, 0, k.ex, k.ey, S.legW, S.legW * .9, col, 5);
      seg(ctx, k.ex, k.ey, k.hx, k.hy, S.legW * .9, S.legW * .75, col, 5);
      // shoe: points along the facing, sole flat to the ground unless tilted
      ctx.save(); ctx.translate(k.hx, k.hy); ctx.rotate(lp.shoe || 0);
      ctx.beginPath(); ctx.moveTo(-S.legW * .45, -6); ctx.quadraticCurveTo(S.shoeL * .9, -16, S.shoeL, 6); ctx.lineTo(S.shoeL, 12); ctx.lineTo(-S.legW * .55, 12); ctx.closePath();
      inked(ctx, side === 'far' ? S.shoeFar : S.shoe, 5); ctx.restore();
    }
    // ---- torso frame
    const lean = p.lean, top = rot(0, -S.torsoH, lean);
    const sh = s => rot(s * S.shW / 2, -S.torsoH + S.shDrop, lean);
    J.neck = top; J.shFar = sh(-1); J.shNear = sh(1);
    const hd = p.head; const headA = lean + (hd.rot || 0);
    const hc = [top[0] + (hd.dx || 0) + rot(0, -S.headR * .82, headA)[0], top[1] + (hd.dy || 0) + rot(0, -S.headR * .82, headA)[1]];
    J.head = hc;
    const arm = (side) => {
      const ap = p.arms[side] || {}, s0 = side === 'far' ? J.shFar : J.shNear;
      const hand = ap.hand || [s0[0] + (side === 'far' ? -8 : 8), s0[1] + S.armL1 + S.armL2 - 4];
      let k;   // default: the elbow takes the lower of the two IK solutions (arms hang from shoulders), unless a pose says otherwise
      if (ap.bend !== undefined) k = ik2(s0[0], s0[1], hand[0], hand[1], S.armL1, S.armL2, ap.bend);
      else { const ka = ik2(s0[0], s0[1], hand[0], hand[1], S.armL1, S.armL2, 1), kb = ik2(s0[0], s0[1], hand[0], hand[1], S.armL1, S.armL2, -1); k = ka.ey >= kb.ey ? ka : kb; }
      if (k.clamped && !ap.straight) QA.clamps.push([+t.toFixed(2), S.name, side + 'Arm']);
      J[side + 'Arm'] = k; return { k, ap, s0 };
    };
    const drawArm = ({ k, ap, s0 }, side) => {
      const col = side === 'far' ? S.sleeveFar : S.sleeve;
      seg(ctx, s0[0], s0[1], k.ex, k.ey, S.armW, S.armW * .9, col, 5, S.sleeveShade);
      seg(ctx, k.ex, k.ey, k.hx, k.hy, S.armW * .9, S.armW * .72, col, 5, S.sleeveShade);
      if (S.cuff) { const a = k.a2; ctx.save(); ctx.translate(k.hx, k.hy); ctx.rotate(a); rr(ctx, -10, -S.armW * .42, 12, S.armW * .84, 4); inked(ctx, S.cuff, 4); ctx.restore(); }
      const ha = k.a2 + (ap.ang || 0);
      const g = { gx: k.hx + Math.cos(ha) * 30 * S.handS, gy: k.hy + Math.sin(ha) * 30 * S.handS, ang: ha };
      J[side + 'Grip'] = g;
      const hold = p.hold[side];
      if (hold && ap.pose !== 'open') { // palm first, prop, then the fingers over it: the prop is held, not glued to the wrist
        drawHand(ctx, k.hx, k.hy, ha, S.handS, 'flat', S.skin, S.skinShade, side === 'far' ? -1 : 1);
        ctx.save(); hold(ctx, g); ctx.restore();
        drawHand(ctx, k.hx, k.hy, ha, S.handS, ap.pose || 'grip', S.skin, S.skinShade, side === 'far' ? -1 : 1, true);
      } else {
        if (hold) { ctx.save(); hold(ctx, g); ctx.restore(); }
        drawHand(ctx, k.hx, k.hy, ha, S.handS, ap.pose || 'open', S.skin, S.skinShade, side === 'far' ? -1 : 1);
      }
    };
    const far = arm('far'), near = arm('near');
    if (!p.farArmFront) drawArm(far, 'far');
    // torso (character callback draws clothes in the torso frame: origin at hips, up = −y)
    ctx.save(); ctx.rotate(lean); S.drawTorso(ctx, p, t); ctx.restore();
    // neck + head
    seg(ctx, top[0], top[1] + 8, top[0] + (hd.dx || 0) * .5, top[1] - S.neckH, S.neckW, S.neckW, S.skin, 5);
    ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(headA);
    S.drawHead(ctx, p, t, drawFace);
    ctx.restore();
    if (p.farArmFront) drawArm(far, 'far');
    if (p.split) { ctxF.setTransform(ctx0.getTransform()); ctx = ctxF; drawArm(near, 'near'); ctxF.setTransform(1, 0, 0, 1, 0, 0); ctx = ctx0; }
    else drawArm(near, 'near');
    if (S.drawFront) { ctx.save(); ctx.rotate(lean); S.drawFront(ctx, p, t); ctx.restore(); }
    ctx.restore();
    // ---- cut-card finish: silhouette → cream card edge (dilated) under the drawing; shadow = dark silhouette
    const finish = (src, dst, dx) => {
      tx.clearRect(0, 0, S.w, S.h); tx.globalCompositeOperation = 'source-over'; tx.drawImage(src, 0, 0);
      tx.globalCompositeOperation = 'source-in'; tx.fillStyle = S.card || '#f3ead6'; tx.fillRect(0, 0, S.w, S.h); tx.globalCompositeOperation = 'source-over';
      dx.clearRect(0, 0, S.w, S.h); const r = S.edge || 7;
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; dx.drawImage(tmp, Math.cos(a) * r, Math.sin(a) * r); }
      dx.globalCompositeOperation = 'source-in'; dx.fillStyle = 'rgba(0,0,0,0.35)'; dx.fillRect(0, 0, S.w, S.h); dx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; dx.drawImage(tmp, Math.cos(a) * (r - 1.5), Math.sin(a) * (r - 1.5) - 1); }
      dx.drawImage(src, 0, 0);
    };
    finish(cv, out, ox); if (p.split) finish(cvF, outF, oxF); else oxF.clearRect(0, 0, S.w, S.h);
    sx.clearRect(0, 0, S.w, S.h); sx.filter = 'blur(10px)'; sx.drawImage(out, 0, 0); if (p.split) sx.drawImage(outF, 0, 0); sx.filter = 'none';
    sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgba(20,12,6,0.5)'; sx.fillRect(0, 0, S.w, S.h); sx.globalCompositeOperation = 'source-over';
    // joints in canvas space for interaction (grip points etc.)
    const toC = ([x, y]) => [p.x + (p.face < 0 ? -x : x), p.y + p.bob + y];
    last = { J, toC };
    return out;
  }
  return { draw, canvas: out, front: outF, shadow, QA, spec: S, joints: () => last };
}
