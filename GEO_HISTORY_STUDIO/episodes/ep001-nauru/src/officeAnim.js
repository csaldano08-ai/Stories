// officeAnim.js — S05 / S06b performance: who moves when, and every contact.
// Contacts are solved, not faked: a hand target is the 3D contact point (folder edge, cover edge, ledger cover)
// projected onto the character's own card through the camera ray, so on screen the fingers land on the object.
// The folder exists once: in the assistant's hand until she lays it down, then as the 3D folder on the desk.
import * as THREE from 'three';
import { poseAt, lip, blink, ss, lerp, inOut, outBack, onTwos, clamp } from '../engine/anim.js';
import { EXPR } from './characters.js';
import { K, LINES } from './story.js';

export const BOARD_SHOT = { p: new THREE.Vector3(-1.15, 1.75, 1.52), l: new THREE.Vector3(-1.15, 1.75, -2.15) };
export function makeOfficeAnim(O, drawBoard) {
  const env = window.LIP || {}; const line = id => LINES.find(l => l.id === id);
  const off = O.off, ast = O.ast, So = off.spec, Sa = ast.spec;
  const FOLDER = new THREE.Vector3(-.14, .79, -.74);
  O.folder.position.copy(FOLDER); O.folder.rotation.y = .12;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // canvas pixel → root coordinates of a character (root = hip, facing +1 unless mirrored)
  const toRoot = (spec, px, py, face = 1, y = spec.hipY) => [(px - spec.w / 2) * face, py - y];
  // the official's near hand reaching a world point (wrist placed so the grip point lands on it)
  const reachOff = (world, cam, pullback = 22) => { const [px, py] = O.offFront.toCanvas(world, cam); const [x, y] = toRoot(So, px, py);
    const sh = [So.shW / 2, -So.torsoH + So.shDrop], d = Math.hypot(x - sh[0], y - sh[1]); return [x - (x - sh[0]) / d * pullback, y - (y - sh[1]) / d * pullback]; };
  // assistant walk: feet locked on the floor, hips moving at a steady speed (world x in metres → canvas px)
  const WALK = { t0: K.astEnter[0], t1: K.astEnter[1], x0: 1.8, x1: .55, steps: 6 };
  function walk(t) {
    const { t0, t1, x0, x1, steps } = WALK; const u = clamp((t - t0) / (t1 - t0)); const hipX = lerp(x0, x1, inOut(u) * .25 + u * .75);
    const L = (x1 - x0) / steps; const ph = u * steps; const k = Math.min(steps - 1, Math.floor(ph)), f = ph - k;
    const feet = { far: x0, near: x0 };
    for (let i = 0; i <= k; i++) { const who = i % 2 ? 'near' : 'far'; const target = x0 + (i + 1) * L + (i === steps - 1 ? 0 : L * .5) * 0; feet[who] = i < k ? target : lerp(feet[who], target, inOut(f)); }
    const moving = u < 1 ? (k % 2 ? 'near' : 'far') : null; const lift = u < 1 ? Math.sin(f * Math.PI) * 40 : 0;
    return { hipX, feet, moving, lift, bob: u < 1 ? -Math.abs(Math.sin(ph * Math.PI)) * 10 : 0 };
  }
  const folder2D = (squash) => (ctx, g) => { ctx.translate(g.gx, g.gy); ctx.rotate(g.ang - Math.PI / 2 + .25); ctx.scale(1, squash);
    ctx.beginPath(); ctx.roundRect(-70, -12, 150, 104, 6); ctx.fillStyle = '#c8553d'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#2a211b'; ctx.stroke();
    ctx.fillStyle = '#f2ead6'; ctx.fillRect(76, -6, 6, 92); };
  const ledgerOpen = t => inOut(ss(K.ledger[0] + .25, K.ledger[1], t));
  function update(t, cam) {
    const tt = onTwos(t), inA = t < 64;
    // ---------------- props
    const placed = t >= K.place[1];
    O.folder.visible = inA && placed;
    const open = inOut(ss(K.open[0], K.open[1], t));
    O.hinge.rotation.z = open * Math.PI * .97;
    const popU = outBack(ss(K.pop[0], K.pop[1], t), 1.2), col = inOut(ss(K.collapse[0], K.collapse[1], t));
    O.pop.visible = popU > .01; O.tower.scale.set(1, Math.max(.01, popU), 1); O.tower.rotation.z = -col * 1.35; O.tower.position.x = col * .06;
    const pa = (t - K.pop[0]) * 2.4; O.plane.position.set(Math.cos(pa) * .12, .22 * popU - col * .2, Math.sin(pa) * .12); O.plane.rotation.set(0, -pa, col * 1.2); O.plane.visible = popU > .5;
    O.ledger.visible = !inA; O.lh.rotation.z = ledgerOpen(t) * Math.PI * .96;
    O.model.visible = true; O.flag.wave(t);
    // ---------------- the official (seated, near arm on the front layer)
    const o = { hideLegs: true, split: true, y: So.hipY, expr: { ...EXPR.confident }, head: { turn: 0 }, arms: {}, hold: {}, lean: 0 };
    const breathe = Math.sin(t * 1.6) * 3; o.bob = breathe;
    const restN = [So.shW / 2 + 40, -So.torsoH + 250], restF = [-So.shW / 2 - 40, -So.torsoH + 250];   // forearms on the desk
    o.arms.near = { hand: restN, pose: 'flat' }; o.arms.far = { hand: restF, pose: 'flat' };
    if (inA) {
      if (t < K.astEnter[1]) { o.expr = { ...EXPR.confident }; o.head.turn = .1; }
      else if (t < 43) { o.head = { turn: .5, rot: .06 }; o.expr = { ...EXPR.confident, look: [1, 0] }; }
      // the reach: hand to the cover's free edge, contact, grip, follow the edge while it flips, release
      O.folder.updateMatrixWorld(true);   // contact points must come from this frame's transforms (workers render frames in any order)
      const edge = O.front.localToWorld(v3(.34, .006, 0)); const coverNow = edge.clone();
      const REL = K.open[0] + .33;   // he lifts the cover past vertical and lets it fall open by itself
      if (t >= K.reach[0] && t < REL + .35) {
        const tgt = reachOff(t < REL ? coverNow : (O.hinge.rotation.z = Math.PI * .97 * inOut(ss(K.open[0], K.open[1], REL)), O.folder.updateMatrixWorld(true), O.front.localToWorld(v3(.34, .006, 0))), cam);
        O.hinge.rotation.z = open * Math.PI * .97; O.folder.updateMatrixWorld(true);
        const u = inOut(ss(K.reach[0], K.reach[1], t));
        o.arms.near = { hand: [lerp(restN[0], tgt[0], u), lerp(restN[1], tgt[1], u)], pose: t < K.reach[1] - .05 ? 'open' : t < REL ? 'grip' : 'open' };
        if (t > REL) { const r = inOut(ss(REL, REL + .35, t)); o.arms.near.hand = [lerp(tgt[0], restN[0], r), lerp(tgt[1], restN[1], r)]; }
        o.lean = .06 * u; o.head = { turn: .5, rot: .12 * u }; o.expr = { ...EXPR.confident, look: [1, .6] };
      }
      if (t >= K.pop[0] && t < 46.4) { const u = ss(K.pop[0], K.pop[0] + .5, t); o.arms.near = { hand: [lerp(restN[0], So.shW / 2 + 190, u), lerp(restN[1], -So.torsoH - 20, u)], pose: 'open' }; o.arms.far = { hand: [lerp(restF[0], -So.shW / 2 - 190, u), lerp(restF[1], -So.torsoH - 20, u)], pose: 'open' }; o.expr = { ...EXPR.delighted, look: [0, -.3] }; o.head = { turn: 0, rot: -.05, dy: -6 }; }
      if (t >= 46.4) { o.expr = { ...EXPR.confident, look: [.4, .3] }; o.head = { turn: .2 }; }
      if (t >= K.collapse[0]) { const u = ss(K.collapse[0], K.collapse[0] + .3, t); o.expr = u > .5 ? { ...EXPR.nervous, look: [.6, .8] } : o.expr; o.head = { turn: .3, rot: .08 }; }
      const O1 = line('O1'); const m = lip(env.O1, O1.t, tt); if (m > 0) o.expr = { ...o.expr, mouth: { ...(o.expr.mouth || {}), open: Math.max(m, .05), smile: .6 } };
    } else {
      // S06b: the ledger. He watches it open, then they look at each other; deadpan through the silence
      o.head = { turn: .45 }; o.expr = { ...EXPR.neutral, look: [1, .7] };
      if (t > K.look[0]) { o.expr = { ...EXPR.deadpan, look: [1, -.1] }; o.head = { turn: .55, rot: .04 }; }
      if (t > 68.9) { const u = ss(68.9, 69.4, t); o.expr = { ...EXPR.nervous, look: [lerp(1, 0, u), 0] }; o.head = { turn: lerp(.55, 0, u) }; }
    }
    o.expr = { ...o.expr, blink: blink(t, 7) };
    off.draw(o, t); O.offCard.refresh(); O.offFront.refresh();
    // ---------------- the assistant (standing at the desk's right end, facing left = face −1)
    const a = { face: -1, expr: { ...EXPR.neutral }, head: { turn: .2 }, arms: {}, hold: {}, legs: {}, lean: 0 };
    let hipX = .55;
    const restAN = [Sa.shW / 2 - 10, -Sa.torsoH + 250], restAF = [-Sa.shW / 2 + 10, -Sa.torsoH + 255];
    a.arms.near = { hand: restAN, pose: 'open' }; a.arms.far = { hand: restAF, pose: 'open' };
    const legLen = Sa.legL1 + Sa.legL2 - 2;
    a.legs = { far: { foot: [-22, legLen] }, near: { foot: [24, legLen] } };
    if (inA) {
      if (t < K.astEnter[0]) { hipX = 9; }
      else if (t < K.astEnter[1] + .01) {
        const w = walk(t); hipX = w.hipX; a.bob = w.bob;
        const fx = side => (hipX - w.feet[side]) * 600;   // world metres → canvas px; facing −1 flips x
        const LM = Sa.legL1 + Sa.legL2 - 4, hx = { far: -Sa.hipW / 2, near: Sa.hipW / 2 }, drop = Math.max(...['far', 'near'].map(sd => LM + 2 - Math.sqrt(Math.max(0, LM * LM - (fx(sd) - hx[sd]) ** 2))), 0);
        a.bob = drop;   // the hips dip with the stride: the planted foot stays on the floor at full leg length or less
        a.legs = { far: { foot: [fx('far'), legLen - drop - (w.moving === 'far' ? w.lift : 0)] }, near: { foot: [fx('near'), legLen - drop - (w.moving === 'near' ? w.lift : 0)] } };
        a.arms.far = { hand: [restAF[0] + Math.sin(t * 7) * 30, restAF[1]], pose: 'open' };
        a.arms.near = { hand: [Sa.shW / 2 + 70, -Sa.torsoH + 190], pose: 'grip' }; a.hold.near = folder2D(1);
        a.expr = { ...EXPR.neutral, look: [1, 0] };
      }
      if (t >= K.astEnter[1] && t < K.place[1]) {   // lay the folder down where the 3D folder will be
        const tgt = O.astCard.toCanvas(FOLDER.clone().add(v3(.17, .01, 0)), cam); const [x, y] = toRoot(Sa, tgt[0], tgt[1], -1);
        const u = inOut(ss(K.astEnter[1], K.place[1] - .08, t));
        a.arms.near = { hand: [lerp(Sa.shW / 2 + 70, x - 20, u), lerp(-Sa.torsoH + 190, y - 6, u)], pose: 'grip' }; a.hold.near = folder2D(lerp(1, .28, u)); a.lean = .12 * u;
        a.expr = { ...EXPR.neutral, look: [1, .8] };
      }
      if (t >= K.place[1]) { const u = inOut(ss(K.place[1], K.place[1] + .35, t)); a.lean = .12 * (1 - u); a.arms.near = { hand: restAN, pose: 'open' }; }
      const A2 = line('A2');
      if (t >= A2.t - .2 && t < 43.2) { a.expr = { ...EXPR.curious, look: [1, -.1] }; a.head = { turn: .35, rot: -.05 }; a.arms.far = { hand: [-Sa.shW / 2 - 120, -Sa.torsoH + 120], pose: 'point' }; }
      if (t >= 43.2) { a.expr = { ...EXPR.nervous, look: [1, .5] }; a.head = { turn: .3, rot: .08 }; }
      if (t >= K.pop[1]) { a.expr = { ...EXPR.worried, look: [1, .3] }; a.head = { turn: .3, rot: .1, dy: 4 }; a.arms.far = { hand: [-Sa.shW / 2 + 20, -Sa.torsoH + 40], pose: 'grip' }; }   // hand to her chin
      if (t >= K.collapse[0] + .2) { a.expr = { ...EXPR.deadpan, look: [1, .4] }; }
      const m = lip(env.A2, A2.t, tt); if (m > 0) a.expr = { ...a.expr, mouth: { ...(a.expr.mouth || {}), open: Math.max(m, .05) } };
    } else {
      // S06b: she opens the ledger (hand to the cover's edge, grip, flip), reads, looks up at him
      a.expr = { ...EXPR.neutral, look: [1, .8] }; a.head = { turn: .3, rot: .1 };
      O.ledger.updateMatrixWorld(true);
      const edge = O.lh.localToWorld(v3(.3, .008, .11));
      const LREL = K.ledger[0] + .55;   // lifts the cover past vertical, lets go, it falls open
      if (t >= K.ledger[0] && t < LREL + .35) {
        let e2 = edge; if (t >= LREL) { O.lh.rotation.z = ledgerOpen(LREL) * Math.PI * .96; O.ledger.updateMatrixWorld(true); e2 = O.lh.localToWorld(v3(.3, .008, .11)); O.lh.rotation.z = ledgerOpen(t) * Math.PI * .96; O.ledger.updateMatrixWorld(true); }
        const tgt = O.astCard.toCanvas(e2, cam); const [x, y] = toRoot(Sa, tgt[0], tgt[1], -1);
        const u = inOut(ss(K.ledger[0], K.ledger[0] + .25, t));
        a.arms.near = { hand: [lerp(restAN[0], x - 18, u), lerp(restAN[1], y - 8, u)], pose: t < K.ledger[0] + .22 ? 'open' : t < LREL ? 'grip' : 'open' };
        if (t >= LREL) { const r = inOut(ss(LREL, LREL + .35, t)); a.arms.near.hand = [lerp(x - 18, restAN[0], r), lerp(y - 8, restAN[1], r)]; }
        a.lean = .2 * u;
      }
      if (t > K.ledger[1] + .2) { a.expr = { ...EXPR.worried, look: [1, .9] }; }
      if (t > K.look[0]) { const u = ss(K.look[0], K.look[1], t); a.expr = { ...EXPR.worried, look: [1, lerp(.9, -.1, u)] }; a.head = { turn: .35, rot: lerp(.1, 0, u) }; }
      const A3 = line('A3'); const m = lip(env.A3, A3.t, tt); if (m > 0) a.expr = { ...EXPR.nervous, look: [1, -.1], mouth: { open: Math.max(m, .05), smile: -.2 } };
      if (t > A3.t + 2.1) a.expr = { ...EXPR.deadpan, look: [1, -.1] };
      if (t > 68.9) { const u = ss(68.9, 69.4, t); a.expr = { ...EXPR.deadpan, look: [lerp(1, 0, u), 0] }; a.head = { turn: lerp(.35, 0, u) }; }
    }
    a.expr = { ...a.expr, blink: blink(t, 4) }; a.bob = (a.bob || 0) + Math.sin(t * 1.4) * 2;
    ast.draw(a, t); O.astCard.refresh();
    O.astCard.group.position.x = hipX; O.astCard.group.visible = hipX < 5; O.contact.position.x = hipX;
    // ---------------- camera
    const wide = { p: v3(.1, 1.55, 2.8), l: v3(.1, 1.02, -1) };
    const boardShot = BOARD_SHOT;
    const mid = { p: v3(.08, 1.5, 2.2), l: v3(.08, .98, -.9) };
    const m0 = v3(-.55, .86, -.62), el = 38 * Math.PI / 180;
    const modelShot = { p: m0.clone().add(v3(0, Math.sin(el), Math.cos(el)).multiplyScalar(.405)), l: m0 };
    let P, Lk;
    const mixS = (A, B, u) => { P = A.p.clone().lerp(B.p, u); Lk = A.l.clone().lerp(B.l, u); };
    if (inA) {
      if (t < 40.2) mixS(boardShot, wide, inOut(ss(38.7, 40.2, t)));
      else if (t < 43) mixS(wide, mid, inOut(ss(41.5, 43, t)) * .5);
      else if (t < 49.4) { mixS(wide, mid, .5 + .5 * inOut(ss(43, 44.2, t))); }
      else mixS(mid, modelShot, inOut(ss(K.push[0], K.push[1], t)));
      if (t > K.push[1]) mixS(modelShot, modelShot, 0);
    } else {
      mixS(mid, mid, 0);
      const winC = O.wall.toWorld(1240 + 450, 260 + 450); const win = { p: winC.clone().add(v3(0, 0, .9)), l: winC };
      if (t > 68.6) mixS(mid, win, inOut(ss(68.6, 70.2, t)));
    }
    cam.position.copy(P); cam.lookAt(Lk); cam.fov = 40; cam.updateProjectionMatrix();
    if (drawBoard) drawBoard(t);
    return {};
  }
  return { update };
}
