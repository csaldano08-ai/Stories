// archive.js — ARCHIVE RECONSTRUCTION demo (any style: ?style=A..E, default C = final art direction). An archive floor plan (drawn from the same PLAN data that builds
// the set, so every line is where the 3D element will stand) lies on the desk; the plan becomes the floor of the set,
// walls rise from their plan lines, furniture rises from its footprints, the paper gives way to the floors, the camera
// cranes from the top view to a 3/4 view, and the reconstruction comes alive (the man walks in).
import * as THREE from 'three';
import { makeStyle } from '../engine/styles.js';
import { PLAN } from '../engine/env.js';
import { makePerformer, makeTrajectory } from '../engine/anim.js';
import { buildWorld } from './demo_common.js';

const ss = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp;
export const DUR = 9;
const X0 = -3.0, X1 = 3.0, Z0 = -.4, Z1 = 12.8;   // plan sheet extent in metres

function drawPlan() {
  const ppm = 170, Wc = Math.round((X1 - X0) * ppm), Hc = Math.round((Z1 - Z0) * ppm), c = document.createElement('canvas'); c.width = Wc; c.height = Hc; const g = c.getContext('2d');
  const px = x => (x - X0) * ppm, pz = z => (z - Z0) * ppm;
  // labels are drawn turned by 180°: the camera looks along +z (top of the screen = +z) from the top view to the
  // final 3/4 view, so the sheet reads upright all the way and the crane never swings the plan round
  const txt = (s, x, y) => { const m = g.measureText(s).width, fs = parseFloat(g.font.split(' ')[1]); g.save(); g.translate(x + m / 2, y - fs * .35); g.rotate(Math.PI); g.fillText(s, -m / 2, fs * .35); g.restore(); };
  g.fillStyle = '#e4dcc7'; g.fillRect(0, 0, Wc, Hc); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(80,60,30,${Math.random() * .06})`; g.fillRect(Math.random() * Wc, Math.random() * Hc, 2, 2); }
  g.strokeStyle = 'rgba(60,80,90,.18)'; g.lineWidth = 1; for (let x = Math.ceil(X0); x <= X1; x += .5) { g.beginPath(); g.moveTo(px(x), 0); g.lineTo(px(x), Hc); g.stroke(); } for (let z = Math.ceil(Z0); z <= Z1; z += .5) { g.beginPath(); g.moveTo(0, pz(z)); g.lineTo(Wc, pz(z)); g.stroke(); }
  // walls (poché) with openings
  g.fillStyle = '#26292b';
  for (const [x0, z0, x1, z1, , ops] of PLAN.walls) { const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux, t = .06;
    const seg = (a, b) => { g.beginPath(); for (const [s, k] of [[a, -1], [b, -1], [b, 1], [a, 1]]) { const x = x0 + ux * s + nx * t * k, z = z0 + uz * s + nz * t * k; g.lineTo(px(x), pz(z)); } g.closePath(); g.fill(); };
    let cur = 0; for (const o of [...ops].sort((a, b) => a.at - b.at)) { const a = o.at - o.w / 2, b = o.at + o.w / 2; seg(cur, a); if (o.window) { g.strokeStyle = '#26292b'; g.lineWidth = 2; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(px(x0 + ux * a + nx * .04 * k), pz(z0 + uz * a + nz * .04 * k)); g.lineTo(px(x0 + ux * b + nx * .04 * k), pz(z0 + uz * b + nz * .04 * k)); g.stroke(); } } cur = b; } seg(cur, L); }
  // door swing of the main door, side doors
  const D = PLAN.door; g.strokeStyle = '#26292b'; g.lineWidth = 3; g.beginPath(); g.moveTo(px(D.hinge[0]), pz(D.hinge[1])); g.lineTo(px(D.hinge[0]), pz(D.hinge[1] + D.w)); g.stroke(); g.setLineDash([10, 8]); g.beginPath(); g.arc(px(D.hinge[0]), pz(D.hinge[1]), D.w * ppm, 0, Math.PI / 2); g.stroke(); g.setLineDash([]);
  // furniture footprints + labels
  g.font = '600 30px "IBM Plex Mono"'; const NAMES = { desk: 'SCRIVANIA', chair: 'SEDIA', cabinet: 'SCHEDARIO', shelf: 'SCAFFALE', coatrack: 'ATTACCAPANNI' };
  for (const f of PLAN.furniture) { if (f.on) continue; g.save(); g.translate(px(f.x), pz(f.z)); g.rotate(-(f.yaw || 0)); g.strokeStyle = '#3a3f42'; g.lineWidth = 3; if (f.kind === 'coatrack') { g.beginPath(); g.arc(0, 0, .2 * ppm, 0, 7); g.stroke(); } else g.strokeRect(-f.w / 2 * ppm, -f.d / 2 * ppm, f.w * ppm, f.d * ppm); g.restore();
    if (NAMES[f.kind] && f.kind !== 'cabinet' || (f.kind === 'cabinet' && f.z < 8.2)) { g.fillStyle = '#3a3f42'; txt(NAMES[f.kind], px(f.x) - 70, pz(f.z) + (f.kind === 'desk' ? 8 : -40)); } }
  g.font = '800 64px "Barlow Condensed"'; g.fillStyle = '#26292b'; txt('CORRIDOIO', px(-.5), pz(3.2)); txt('UFFICIO', px(-.9), pz(9.0));
  g.font = '800 72px "Barlow Condensed"'; txt('PIANTA · PIANO TERRA', px(-.9), pz(12.55)); g.font = '600 30px "IBM Plex Mono"'; txt('RICOSTRUZIONE ILLUSTRATIVA · SCALA 1:50', px(-1.6), pz(12.05));
  g.strokeStyle = '#26292b'; g.lineWidth = 3; g.strokeRect(px(1.2), pz(.3), ppm * 1.5, 14); g.fillStyle = '#26292b'; g.fillRect(px(1.2), pz(.3), ppm * .5, 14); g.fillRect(px(2.2), pz(.3), ppm * .5, 14); txt('0      1 m', px(1.2), pz(.3) + 46);
  g.strokeStyle = '#a8453c'; g.lineWidth = 6; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(px(0), pz(1.6)); g.lineTo(px(.05), pz(6.6)); g.lineTo(px(.08), pz(7.45)); g.lineTo(px(.45), pz(8.45)); g.lineTo(px(.72), pz(9.28)); g.stroke(); g.setLineDash([]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export async function run(Q) {
  const W = innerWidth, H = innerHeight, S = await makeStyle(Q.get('style') || 'C', { W, H }), r = S.renderer;   // C = final art direction (chosen 2026-12-01)
  const { scene, set, parts } = buildWorld(S, { ceiling: false });
  const ch = S.character('detective', 0); scene.add(ch.rig.root);
  const P = makePerformer(ch, { dur: DUR, traj: makeTrajectory([0, 1.6], 0, [{ t0: 6.4, t1: 9.6, pts: [[.05, 5.2]] }]) });
  // the plan sheet: a paper plane over the whole set, slightly above the floors; a desk around it at the start
  const planTex = drawPlan(), paper = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), new THREE.MeshBasicMaterial({ map: planTex, transparent: true }));
  paper.rotation.x = -Math.PI / 2; paper.position.set((X0 + X1) / 2, .006, (Z0 + Z1) / 2); scene.add(paper);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: '#15191b', transparent: true })); desk.rotation.x = -Math.PI / 2; desk.position.y = .004; scene.add(desk);
  // rising elements: walls from their lines (staggered from the door outwards), furniture from footprints, lamps last
  const risers = [];
  for (const w of parts.walls) { const p = w.userData.plan, cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2; risers.push({ o: w, t0: 2.2 + Math.hypot(cx, cz - 7) * .08, dur: .9 }); }
  risers.push({ o: parts.door, t0: 2.9, dur: .7 });
  for (const f of parts.furniture) { const p = f.userData.plan; risers.push({ o: f, t0: (p.on ? 3.9 : 3.3) + (p.z - 7.5) * .06, dur: .7, base: f.position.y }); }
  for (const l of parts.lamps) l.traverse(o => { if (o.isMesh) o.visible = false; });   // no ceiling in the maquette view: pendant lamps would hang from nothing
  const cam = new THREE.PerspectiveCamera(42, W / H, .05, 80);
  const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d'), K = W / 1080;
  window.render = t => {
    P.pose(t);
    for (const R of risers) { const u = ss(R.t0, R.t0 + R.dur, t); if (R.drop) { R.o.position.y = 2.8 + (1 - u) * 3; R.o.visible = u > 0; continue; } R.o.scale.y = Math.max(1e-3, u); R.o.visible = u > 0; if (R.base !== undefined) R.o.position.y = R.base * u; }
    ch.rig.root.visible = t > 5.6; const pf = 1 - ss(4.6, 6.0, t); paper.material.opacity = .15 + .85 * pf; desk.material.opacity = 1 - ss(1.6, 2.8, t); desk.visible = desk.material.opacity > 0;
    // camera: top view of the document → crane down to a 3/4 view of the corridor and office
    const k = ss(1.2, 6.2, t), tgt = V(0, 0, 6.2).lerp(V(.25, .5, 6.3), k), pos = V(0, 21, 6.25).lerp(V(-1.7, 8.0, -2.4), k);
    cam.position.copy(pos); cam.up.set(0, 0, 1).lerp(V(0, 1, 0), ss(0, .4, k)).normalize(); cam.lookAt(tgt); cam.updateProjectionMatrix();
    r.render(scene, cam);
    g.clearRect(0, 0, W, H); g.font = `600 ${22 * K}px "IBM Plex Mono"`; { const tw = g.measureText(`ARCHIVE RECONSTRUCTION · ${t.toFixed(2)} s`).width; g.fillStyle = 'rgba(16,20,22,.6)'; g.fillRect(32 * K, 46 * K, tw + 16 * K, 34 * K); } g.fillStyle = 'rgba(233,228,216,.9)'; g.fillText(`ARCHIVE RECONSTRUCTION · ${t.toFixed(2)} s`, 40 * K, 70 * K);
    const a = ss(2.0, 2.6, t) * (1 - ss(7.6, 8.2, t)); if (a > 0) { g.globalAlpha = a; g.font = `800 ${46 * K}px "Barlow Condensed"`; g.fillStyle = 'rgba(16,20,22,.72)'; g.fillRect(32 * K, 90 * K, g.measureText('DALLA PIANTA ALLA RICOSTRUZIONE').width + 52 * K, 60 * K); g.fillStyle = '#c23b2e'; g.fillRect(40 * K, 98 * K, 8 * K, 44 * K); g.fillStyle = '#f1ede4'; g.fillText('DALLA PIANTA ALLA RICOSTRUZIONE', 60 * K, 138 * K); g.globalAlpha = 1; }
  };
  window.DUR = DUR; window.render(0); window.READY = true;
}
