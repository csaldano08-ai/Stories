// field.js — S03b, the paper stage: the assistant on the island, holding a phosphate sample.
// Layered cards with real parallax: sky, sea, a far coast, two palm layers, the cut ground (the same strata as the
// map's cross-section, so the match cut lands on the same layer), the character, and a foreground grass edge.
import * as THREE from 'three';
import { card, mkCanvas, grain } from '../engine/paperSet.js';
import { makeAssistant, EXPR } from './characters.js';
import { poseAt, lip, blink, ss, lerp, inOut, onTwos } from '../engine/anim.js';
import { K, LINES } from './story.js';

export function makeField() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9cc9e6);
  const L = new THREE.DirectionalLight(0xfff0d8, 2.4); L.position.set(-2, 3, 4); scene.add(L, new THREE.HemisphereLight(0xe6f2ff, 0x6a5a40, 1.3));
  const layer = (w, h, draw, z, y, ppm = 400) => { const [c, g] = mkCanvas(w, h); draw(g, w, h); grain(g, w, h, .05, z * 10 | 0); const k = card(c, { pos: [0, y, z], ppm }); scene.add(k.group); return k; };
  layer(1800, 1400, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5f9fd4'); gr.addColorStop(1, '#d9eef6'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y, s] of [[300, 300, 1], [1200, 200, 1.3], [800, 520, .8]]) { for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x + i * 60 * s, y + (i % 2) * 18, 90 * s, 50 * s, 0, 0, 7); g.fill(); } } }, -6, 2.6, 300);
  layer(2000, 500, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1f6f99'); gr.addColorStop(1, '#3fb6b8'); g.fillStyle = gr; g.fillRect(0, 60, w, h);
    g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 40; i++) g.fillRect((i * 263) % w, 90 + (i * 97) % 380, 50, 5); }, -4.5, 1.0, 330);
  const palm = (g, x, y, s) => { g.strokeStyle = '#5a4430'; g.lineWidth = 26 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 60 * s, y - 300 * s, x + 20 * s, y - 560 * s); g.stroke();
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * .45; g.fillStyle = i % 2 ? '#3f7a3a' : '#4f8e44'; g.beginPath(); g.ellipse(x + 20 * s + Math.cos(a) * 140 * s, y - 540 * s + Math.sin(a) * 60 * s + 40 * s, 160 * s, 30 * s, a, 0, 7); g.fill(); g.strokeStyle = '#2a211b'; g.lineWidth = 4; g.stroke(); } };
  layer(1800, 1000, (g, w, h) => { palm(g, 250, 1000, 1.2); palm(g, 1500, 1000, 1.0); g.fillStyle = '#6f9a4a'; g.beginPath(); g.ellipse(900, 1020, 1000, 140, 0, 0, 7); g.fill(); }, -2.6, 1.0, 380);
  // the cut ground: soil line, phosphate (tan) between limestone pinnacles (grey), exactly the section's palette
  const ground = layer(2200, 900, (g, w, h) => { g.fillStyle = '#d8d0bd'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(120,110,95,.25)'; g.beginPath(); g.arc((i * 733) % w, 200 + (i * 389) % 700, 2 + (i % 5), 0, 7); g.fill(); }
    g.fillStyle = '#9c7a52'; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w; x += 16) { const pin = Math.pow(Math.abs(Math.sin(x * .021) * Math.sin(x * .0067 + 1)), 1.5); g.lineTo(x, Math.max(60, 420 - pin * 300)); } g.lineTo(w, 0); g.fill();
    g.fillStyle = '#5b4a33'; g.fillRect(0, 0, w, 24); g.fillStyle = '#6f9a4a'; g.fillRect(0, 0, w, 12); }, -.4, -.95, 500);
  // the assistant, standing on the ground line (y = 0)
  const ast = makeAssistant(); ast.draw({});
  const ac = card(ast.canvas, { pos: [.15, (ast.spec.legL1 + ast.spec.legL2 + 12) / 600, -.9], anchor: [ast.spec.w / 2, ast.spec.hipY], shadow: ast.shadow, shadowOff: [.05, -.03, -.05] });
  scene.add(ac.group);
  const cam = new THREE.PerspectiveCamera(36, 1080 / 1920, .05, 50);
  const S = ast.spec;
  const env = window.LIP || {};
  // pose keys (seconds) — holds the sample in her near hand: a phosphate pebble, grey-tan with darker grains
  const sample = (ctx, gp) => { ctx.translate(gp.gx, gp.gy); ctx.rotate(gp.ang + .3); ctx.scale(1.7, 1.7); ctx.beginPath(); ctx.moveTo(-26, -6); ctx.lineTo(-12, -24); ctx.lineTo(16, -22); ctx.lineTo(30, -2); ctx.lineTo(18, 18); ctx.lineTo(-14, 20); ctx.closePath();
    ctx.fillStyle = '#a58a66'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#2a211b'; ctx.stroke(); ctx.fillStyle = 'rgba(70,50,30,.5)'; for (let i = 0; i < 7; i++) ctx.fillRect(-14 + (i * 9) % 30, -14 + (i * 13) % 26, 5, 4); };
  const handLow = [S.shW / 2 + 60, -S.torsoH + 240], handUp = [S.shW / 2 + 110, -S.torsoH + 150], handClose = [S.shW / 2 + 150, -S.torsoH + 70];
  const keys = [
    { t: 22.75, p: { y: 1000, lean: 0, head: { rot: .25, turn: .3 }, expr: EXPR.curious, near: handLow, far: [-S.shW / 2 - 10, -40] } },
    { t: 23.5, ease: 'back', p: { y: 0, lean: .05, head: { rot: .22, turn: .3 }, expr: EXPR.curious, near: handUp, far: [-S.shW / 2 - 10, -40] } },
    { t: 24.6, p: { y: 0, lean: .07, head: { rot: .18, turn: .4 }, expr: EXPR.curious, near: handUp, far: [-S.shW / 2 + 40, -S.torsoH + 200] } },
    { t: 25.9, p: { y: 0, lean: -.02, head: { rot: -.12, turn: -.1, dy: -4 }, expr: EXPR.surprised, near: [S.shW / 2 + 100, -S.torsoH + 120], far: [-S.shW / 2 - 60, -S.torsoH + 120] } },
    { t: 26.4, p: { y: 0, lean: -.03, head: { rot: -.22, turn: -.25, dy: -8 }, expr: { ...EXPR.surprised, look: [0, -1] }, near: [S.shW / 2 + 100, -S.torsoH + 130], far: [-S.shW / 2 - 60, -S.torsoH + 130] } },
    { t: 27.6, p: { y: 0, lean: -.03, head: { rot: -.22, turn: -.25, dy: -8 }, expr: { ...EXPR.surprised, look: [0, -1] }, near: [S.shW / 2 + 100, -S.torsoH + 130], far: [-S.shW / 2 - 60, -S.torsoH + 130] } },
    { t: 28.0, ease: 'back', p: { y: 0, lean: .1, head: { rot: .3, turn: .5, dy: 6 }, expr: { ...EXPR.delighted, look: [1, .2] }, near: handClose, far: [S.shW / 2 - 20, -S.torsoH + 60] } },
    { t: 29.4, p: { y: 0, lean: .12, head: { rot: .32, turn: .5, dy: 6 }, expr: { ...EXPR.delighted, look: [1, .2] }, near: handClose, far: [S.shW / 2 - 10, -S.torsoH + 50] } },
  ];
  const A1 = LINES.find(l => l.id === 'A1');
  function update(t) {
    const tt = onTwos(t), q = poseAt(keys, tt);
    const talk = lip(env.A1, A1.t, tt);
    const ex = { ...q.expr, blink: blink(t, 3), mouth: { ...(q.expr.mouth || {}), open: Math.max((q.expr.mouth || {}).open || 0, talk) } };
    ast.draw({ y: S.hipY + q.y, lean: q.lean, head: q.head, expr: ex, arms: { near: { hand: q.near, pose: 'hold' }, far: { hand: q.far, pose: 'open' } }, hold: { near: sample },
      legs: { far: { foot: [-30, S.legL1 + S.legL2 - 2] }, near: { foot: [40, S.legL1 + S.legL2 - 2] } }, bob: Math.sin(t * 2.4) * 2 }, t);
    ac.refresh();
    // camera: settles on her, then dollies into the sample in her hand for the iris
    const j = ast.joints(); const g = j.J.nearGrip; const [px, py] = j.toC([g.gx, g.gy]);
    const sw = ac.toWorld(px, py);
    const into = inOut(ss(28.55, 29.35, t)), set = inOut(ss(22.75, 23.6, t));
    const base = new THREE.Vector3(.05, lerp(.3, .95, set), 2.6), look = new THREE.Vector3(.05, lerp(-.2, .95, set), -.9);
    cam.position.copy(base).lerp(sw.clone().add(new THREE.Vector3(0, 0, .25)), into * .92); cam.lookAt(look.clone().lerp(sw, into)); cam.updateProjectionMatrix();
    return { grip: sw };
  }
  return { scene, cam, update, ast, ac };
}
