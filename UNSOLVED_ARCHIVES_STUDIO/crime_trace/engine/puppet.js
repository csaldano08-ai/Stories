// puppet.js — style D "ANIMATED CRIME ARCHIVES": a 2.5D articulated cut-out driven by the SAME skeleton and animation
// as the 3D characters. Every frame the posed joints are projected along the camera rays onto a puppet plane through
// the pelvis (facing the camera), so on screen each joint lands exactly where the 3D skeleton is (planted feet stay
// planted, hands stay on the handle). Each body part is a flat card drawn in ink (outline, flat muted fill, cross-
// hatching on the shade side, paper grain), with a different drawing for front, side and back views; near limbs are
// layered in front of the torso, far limbs behind it.
import * as THREE from 'three';
import { OUTFITS } from './body.js';

const INK = '#2a2420';
function card(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; draw(g, w, h);
  // paper grain
  const d = g.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] > 0) { const n = (Math.random() - .5) * 14; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function shape(g, pts, fill, lw = 4) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); }
function hatch(g, clip, x0, x1, step = 7, a = .35) { g.save(); g.beginPath(); clip.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip(); g.strokeStyle = `rgba(42,36,32,${a})`; g.lineWidth = 1.6;
  for (let k = -300; k < 600; k += step) { g.beginPath(); g.moveTo(x0 + k, 0); g.lineTo(x0 + k + 300, 600); g.stroke(); } g.restore(); }
const mute = (hex, k = .15) => { const c = new THREE.Color(hex); const l = c.r * .3 + c.g * .59 + c.b * .11; c.lerp(new THREE.Color(l, l, l), k); c.lerp(new THREE.Color('#d8cfb8'), .12); return '#' + c.getHexString(); };
// rounded limb segment (sleeve / trouser) — top width a, bottom width b, drawn along the card's height
function limbDraw(fill, a, b, cuff = null, crease = false) { return (g, w, h) => { const m = 8, pts = [[w / 2 - a / 2, m], [w / 2 + a / 2, m], [w / 2 + b / 2, h - m], [w / 2 - b / 2, h - m]];
  g.beginPath(); g.moveTo(pts[0][0], m + a / 2); g.arc(w / 2, m + a / 2, a / 2, Math.PI, 0); g.lineTo(pts[2][0], h - m - b / 2); g.arc(w / 2, h - m - b / 2, b / 2, 0, Math.PI); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke();
  hatch(g, [[w / 2 + a * .15, m], [w / 2 + a / 2, m], [w / 2 + b / 2, h - m], [w / 2 + b * .15, h - m]], 0, w); if (crease) { g.strokeStyle = 'rgba(42,36,32,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2 - 2, m + 10); g.lineTo(w / 2 - 3, h - m - 6); g.stroke(); }
  if (cuff) { g.fillStyle = cuff; g.fillRect(w / 2 - b / 2 + 2, h - m - 14, b - 4, 10); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(w / 2 - b / 2 + 2, h - m - 14, b - 4, 10); } }; }

function drawings(O) {
  const J = mute(O.jacket), T = mute(O.trousers), S = mute(O.skin, .05), HR = mute(O.hair, .05), SH = O.shirt, TI = O.tie ? mute(O.tie, .1) : null, SO = mute(O.shoes, .05);
  const D = {};
  D.torso = { front: card(160, 256, (g, w, h) => { const P = [[22, 18], [138, 18], [150, 40], [130, 248], [30, 248], [10, 40]]; shape(g, P, J); hatch(g, [[95, 18], [138, 18], [150, 40], [130, 248], [100, 248]], 0, w);
      shape(g, [[58, 16], [102, 16], [80, 120]], SH, 3); if (TI) shape(g, [[75, 22], [85, 22], [88, 112], [80, 126], [72, 112]], TI, 2.5); g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.moveTo(58, 16); g.lineTo(80, 128); g.lineTo(102, 16); g.moveTo(80, 128); g.lineTo(80, 246); g.stroke();
      g.fillStyle = INK; for (const y of [150, 190]) { g.beginPath(); g.arc(86, y, 4, 0, 7); g.fill(); } g.lineWidth = 2.5; g.strokeRect(30, 196, 34, 8); g.strokeRect(96, 196, 34, 8); }),
    side: card(160, 256, (g, w, h) => { const P = [[50, 16], [108, 16], [122, 60], [118, 140], [112, 248], [44, 248], [40, 140], [36, 60]]; shape(g, P, J); hatch(g, [[36, 60], [40, 140], [44, 248], [72, 248], [70, 16], [50, 16]], 0, w);
      g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(104, 20); g.quadraticCurveTo(118, 70, 112, 130); g.stroke(); g.strokeRect(70, 196, 34, 8); }),
    back: card(160, 256, (g, w, h) => { shape(g, [[22, 18], [138, 18], [150, 40], [130, 248], [30, 248], [10, 40]], J); hatch(g, [[22, 18], [70, 18], [70, 248], [30, 248], [10, 40]], 0, w); g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(80, 30); g.lineTo(80, 246); g.stroke(); }) };
  const face = (g, w, h, view) => { const cx = w / 2;
    if (view === 'back') { shape(g, [[cx - 40, 30], [cx + 40, 30], [cx + 46, 110], [cx + 30, 160], [cx - 30, 160], [cx - 46, 110]], HR); hatch(g, [[cx, 30], [cx + 46, 110], [cx + 30, 160], [cx, 160]], 0, w, 6, .45); return; }
    if (view === 'side') { shape(g, [[cx - 34, 40], [cx + 22, 30], [cx + 40, 80], [cx + 52, 104], [cx + 40, 112], [cx + 40, 140], [cx + 24, 172], [cx - 10, 178], [cx - 30, 150], [cx - 42, 96]], S);
      shape(g, [[cx - 42, 96], [cx - 36, 36], [cx + 10, 22], [cx + 36, 40], [cx + 30, 60], [cx - 6, 58], [cx - 14, 90], [cx - 30, 112]], HR); shape(g, [[cx - 14, 104], [cx - 2, 100], [cx - 2, 128], [cx - 14, 126]], S, 2.5);
      g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx + 22, 92); g.lineTo(cx + 34, 92); g.moveTo(cx + 26, 148); g.lineTo(cx + 38, 146); g.stroke(); hatch(g, [[cx - 42, 96], [cx - 30, 150], [cx - 10, 178], [cx + 4, 178], [cx - 8, 110]], 0, w, 6, .3); return; }
    shape(g, [[cx - 38, 50], [cx + 38, 50], [cx + 42, 110], [cx + 30, 160], [cx, 176], [cx - 30, 160], [cx - 42, 110]], S); shape(g, [[cx - 42, 100], [cx - 40, 40], [cx, 24], [cx + 40, 40], [cx + 42, 92], [cx + 30, 64], [cx - 18, 62]], HR);
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(cx + s * 26, 94); g.lineTo(cx + s * 10, 92); } g.stroke(); g.lineWidth = 2.2; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(cx + s * 24, 106); g.lineTo(cx + s * 12, 106); } g.moveTo(cx + 2, 108); g.lineTo(cx + 5, 132); g.lineTo(cx - 3, 134); g.moveTo(cx - 10, 148); g.lineTo(cx + 10, 148); g.stroke();
    hatch(g, [[cx + 10, 60], [cx + 42, 110], [cx + 30, 160], [cx + 8, 172]], 0, w, 6, .28); };
  D.head = Object.fromEntries(['front', 'side', 'back'].map(v => [v, card(128, 192, (g, w, h) => face(g, w, h, v))]));
  D.upper = { front: card(64, 160, limbDraw(J, 42, 34)), side: card(64, 160, limbDraw(J, 40, 32)) }; D.upper.back = D.upper.front;
  D.fore = { front: card(64, 160, limbDraw(J, 34, 28, SH)), side: card(64, 160, limbDraw(J, 32, 26, SH)) }; D.fore.back = D.fore.front;
  D.hand = { front: card(64, 96, (g, w, h) => { shape(g, [[18, 6], [46, 6], [52, 40], [44, 86], [22, 86], [12, 40]], S, 3); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); for (const x of [26, 33, 40]) { g.moveTo(x, 52); g.lineTo(x, 82); } g.stroke(); shape(g, [[12, 30], [4, 52], [10, 60], [18, 44]], S, 2.5); }) }; D.hand.side = D.hand.back = D.hand.front;
  D.thigh = { front: card(64, 192, limbDraw(T, 50, 38, null, true)), side: card(64, 192, limbDraw(T, 48, 36, null, true)) }; D.thigh.back = D.thigh.front;
  D.shin = { front: card(64, 192, limbDraw(T, 38, 34, null, true)), side: card(64, 192, limbDraw(T, 36, 34, null, true)) }; D.shin.back = D.shin.front;
  D.shoe = { side: card(128, 64, (g, w, h) => { shape(g, [[8, 20], [60, 12], [96, 22], [122, 40], [120, 56], [8, 56]], SO, 3.5); g.fillStyle = INK; g.fillRect(8, 50, 114, 6); }),
             front: card(64, 64, (g, w, h) => { shape(g, [[10, 14], [54, 14], [58, 56], [6, 56]], SO, 3.5); }) }; D.shoe.back = D.shoe.front;
  D.neck = { front: card(64, 64, (g, w, h) => { shape(g, [[14, 4], [50, 4], [52, 60], [12, 60]], S, 3); }) }; D.neck.side = D.neck.back = D.neck.front;
  return D;
}

export function makePuppet(ch, S) {
  const O = ch.outfit || OUTFITS.detective, rig = ch.rig, B = rig.bones, H = rig.H, D = drawings(O), root = new THREE.Group(); root.name = 'puppet';
  const mk = (tex) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: .5, side: THREE.DoubleSide })); m.frustumCulled = false; root.add(m); return m; };
  // parts: [key, joint A, joint B, width (m), extra length (m), layer (0 = torso plane, +/− = near/far side), drawing]
  const PARTS = [];
  for (const [s, sd] of [['Left', 1], ['Right', -1]]) {
    PARTS.push({ k: 'thigh', a: `${s}UpLeg`, b: `${s}Leg`, w: .15, ext: .1, side: sd, d: D.thigh }, { k: 'shin', a: `${s}Leg`, b: `${s}Foot`, w: .12, ext: .06, side: sd, d: D.shin },
      { k: 'shoe', a: `${s}Foot`, b: `${s}Toe_End`, w: .1, ext: .1, side: sd, d: D.shoe, shoe: true }, { k: 'upper', a: `${s}Arm`, b: `${s}ForeArm`, w: .12, ext: .06, side: sd, d: D.upper, arm: true },
      { k: 'fore', a: `${s}ForeArm`, b: `${s}Hand`, w: .1, ext: .04, side: sd, d: D.fore, arm: true }, { k: 'hand', a: `${s}Hand`, b: `${s}HandIndex_End`, w: .085, ext: .02, side: sd, d: D.hand, arm: true });
  }
  PARTS.push({ k: 'neck', a: 'Neck', b: 'Head', w: .085, ext: .03, side: 0, d: D.neck }, { k: 'torso', a: 'Neck', b: 'Hips', w: .43, ext: .2, side: 0, d: D.torso, up: true }, { k: 'head', a: 'HeadTop_End', b: 'Neck', w: .21, ext: .04, side: 0, d: D.head, up: true });
  for (const p of PARTS) { p.mesh = mk(p.d.front); }
  const blob = new THREE.Mesh(new THREE.CircleGeometry(.3, 24), new THREE.MeshBasicMaterial({ color: '#2a2420', transparent: true, opacity: .22, depthWrite: false })); blob.rotation.x = -Math.PI / 2; root.add(blob);
  const v = new THREE.Vector3(), plane = new THREE.Plane(), ray = new THREE.Ray();
  function proj(cam, w) { ray.origin.copy(cam.position); ray.direction.copy(w).sub(cam.position).normalize(); const o = new THREE.Vector3(); return ray.intersectPlane(plane, o) || w.clone(); }
  return {
    root,
    update(cam, t) {
      rig.root.updateMatrixWorld(true); const pel = B.Hips.getWorldPosition(new THREE.Vector3()), n = cam.position.clone().sub(pel); n.y = 0; n.normalize(); plane.setFromNormalAndCoplanarPoint(n, pel);
      const q = new THREE.Quaternion(); B.Hips.getWorldQuaternion(q); const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q); fwd.y = 0; fwd.normalize(); const left = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      const c = fwd.dot(n), view = Math.abs(c) > .62 ? (c > 0 ? 'front' : 'back') : 'side', planeRight = new THREE.Vector3(0, 1, 0).cross(n).normalize(), flip = fwd.dot(planeRight) < 0;
      const nearSide = left.dot(n) > 0 ? 1 : -1;   // which side of the body faces the camera
      const J = name => proj(cam, B[name].getWorldPosition(v.clone()));
      for (const p of PARTS) { const A = J(p.a), Bp = J(p.b), m = p.mesh; let dir = Bp.clone().sub(A); const len = dir.length(); dir.normalize();
        const tex = p.d[view] || p.d.front; if (m.material.map !== tex) { m.material.map = tex; m.material.needsUpdate = true; }
        if (p.shoe && view !== 'side') { dir = new THREE.Vector3(0, -1, 0); }
        const mid = A.clone().add(Bp).multiplyScalar(.5); let L = len + p.ext;
        if (p.shoe && view === 'side') { L = len + p.ext; }
        let xAx, yAx, sc;
        if (p.shoe && view === 'side') { xAx = dir.clone().sub(n.clone().multiplyScalar(dir.dot(n))); xAx.y = 0; xAx.normalize(); yAx = new THREE.Vector3(0, 1, 0); sc = [L * 1.05, p.w * .62]; }
        else { yAx = p.up ? A.clone().sub(Bp).normalize() : dir.clone().negate(); xAx = yAx.clone().cross(n).normalize(); sc = [p.w * (flip && view === 'side' ? -1 : 1), L]; }
        m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, yAx, xAx.clone().cross(yAx).normalize())); m.scale.set(sc[0], sc[1], 1);
        if (p.shoe && view === 'side') mid.copy(A).addScaledVector(xAx, len * .35).add(new THREE.Vector3(0, -.03, 0));
        const layer = p.side === 0 ? (p.k === 'head' ? .006 : p.k === 'neck' ? -.004 : 0) : (p.side === nearSide ? 1 : -1) * (p.arm ? .03 : .015) * (view === 'front' || view === 'back' ? .4 : 1);
        m.position.copy(mid).addScaledVector(n, layer + (p.k === 'hand' ? .002 * Math.sign(layer || 1) : 0)); }
      blob.position.set(pel.x, .003, pel.z);
    },
  };
}
