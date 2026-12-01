// bench.js — the CRIME TRACE benchmark scene (identical for every style): a man walks down a corridor, opens a door,
// enters an office, reaches the desk and picks up a folder; at 12.4 s TRACE FREEZE: the reconstruction freezes,
// loses its colour, the evidence (folder, handle, footprints, path) turns red, the camera keeps orbiting.
// ?style=A..E  &fmt=v (1080×1920 family) — stateless render(t), DUR = 15 s, window.BENCH timings.
import * as THREE from 'three';
import { makeStyle, gouraud } from '../engine/styles.js';
import { buildSet, PLAN } from '../engine/env.js';
import { envMaterials } from '../engine/envmats.js';
import { makePerformer, makeTrajectory, planSteps, fwdOf, leftOf } from '../engine/anim.js';
import { makePipeline } from '../engine/post.js';
import { makePuppet } from '../engine/puppet.js';

const ss = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = THREE.MathUtils.lerp;
export const DUR = 15, T_FREEZE = 12.4, T_CUT1 = 5.45, T_CUT2 = T_FREEZE;

export async function run(Q) {
  const t0 = performance.now(), id = Q.get('style') || 'E', W = innerWidth, H = innerHeight;
  const S = await makeStyle(id, { W, H });
  const scene = new THREE.Scene(); scene.background = new THREE.Color({ A: '#11161a', B: '#3a3f42', C: '#d8d2c2', D: '#cfc6b0', E: '#1a2226' }[id]);
  if (id === 'A') scene.fog = new THREE.Fog('#11161a', 6, 16);
  const M = envMaterials(id, gouraud), { set, parts } = buildSet(M); scene.add(set);
  set.traverse(o => { if (o.isMesh && S.renderer.shadowMap.enabled) { o.castShadow = o.receiveShadow = true; } });
  // ——— lights (same rig for every style; A has no shadow maps, uses its blob shadow) ———
  const LI = { A: [.55, 9, 2.2, 3.5], B: [.55, 7, 2.6, 3.0], C: [.6, 6, 2.2, 2.6], D: [.8, 6, 1.8, 2.4], E: [.5, 8, 2.6, 3.2] }[id];
  scene.add(new THREE.HemisphereLight('#b9c6ca', '#2b3034', LI[0]));
  for (const [x, z] of PLAN.lamps) { const p = new THREE.PointLight('#ffe2b8', LI[1], 6.5, 1.6); p.position.set(x, 2.25, z); scene.add(p); }
  const sun = new THREE.DirectionalLight('#dfe9ee', LI[2]); sun.position.set(6.5, 4.6, 8.0); sun.target.position.set(.3, 0, 9.8); scene.add(sun, sun.target);
  const spot = new THREE.SpotLight('#ffe8c8', LI[3] * 10, 9, .9, .5, 1.4); spot.position.set(0, 2.7, 3.2); spot.target.position.set(0, 0, 6.2); scene.add(spot, spot.target);
  if (S.renderer.shadowMap.enabled) { for (const l of [sun, spot]) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.0006; l.shadow.normalBias = .02; }
    Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3, bottom: -3, near: 1, far: 16 }); }
  const lampP = new THREE.PointLight('#ffcf8a', LI[1] * .5, 3, 1.8); const lb = parts.deskLamp.userData.bulb.clone(); parts.deskLamp.localToWorld(lb); lampP.position.copy(lb); scene.add(lampP);
  // ——— the man ———
  const ch = S.character('detective', 0); const puppet = ch.puppet || null;
  scene.add(puppet ? puppet.root : ch.rig.root); if (puppet) scene.add(ch.rig.root);
  // door: lever press, push with the hand, free swing
  const door = parts.door, lever = door.userData.handle.userData.corridor, leverOff = door.userData.handle.userData.office;
  const doorAng = t => .45 * ss(4.95, 5.45, t) + (1.62 - .45) * ss(5.42, 6.35, t), leverAng = t => -.5 * ss(4.62, 4.9, t) * (1 - ss(5.05, 5.3, t));
  const setDoor = t => { door.rotation.y = -doorAng(t); lever.rotation.z = leverAng(t); leverOff.rotation.z = -leverAng(t); door.updateMatrixWorld(true); };
  const gripW = () => { const p = V(-.06, 0, 0); lever.localToWorld(p); return p; };
  // root motion: corridor → stop at the door → through the doorway → stop in front of the desk
  const traj = makeTrajectory([0, 1.6], 0, [{ t0: .3, t1: 4.4, pts: [[.05, 6.58]] }, { t0: 5.0, t1: 8.95, pts: [[.04, 7.0], [.08, 7.45], [.45, 8.45], [.72, 9.2]], yawEnd: 0 }]);
  // the folder (evidence): on the desk, then lifted to the reading position in front of the chest
  const folder = parts.evidence, deskP = folder.position.clone(), deskQ = folder.quaternion.clone(), T_GRAB = 10.35, T_READ = 11.35;
  const readPose = () => { const r = traj(T_READ), f = fwdOf(r.yaw); const p = r.p.clone().addScaledVector(f, .34).add(V(0, 1.16, 0)); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, r.yaw, 0, 'YXZ')); return { p, q }; };
  const RP = readPose();
  const folderPose = t => { const u = ss(T_GRAB + .08, T_READ, t); const p = deskP.clone().lerp(RP.p, u); p.y += Math.sin(Math.PI * u) * .12 + (t > T_READ ? Math.sin((t - T_READ) * 2.1) * .006 : 0); return { p, q: deskQ.clone().slerp(RP.q, ss(.15, 1, u)) }; };
  const edge = (fp, side) => V(side * (.12 - .015), .012, .02).applyQuaternion(fp.q).add(fp.p);   // folder edge midpoints (−x = his right)
  const script = { dur: DUR, traj,
    layers: { lean: t => .5 * ss(9.25, 10.15, t) * (1 - ss(10.5, 11.3, t)) + .12 * ss(10.9, 11.5, t), crouch: t => .07 * ss(9.3, 10.1, t) * (1 - ss(10.5, 11.2, t)), headPitch: t => 0 },
    look: t => (t > 3.4 && t < 5.4) ? gripW() : (t > 8.6) ? folderPose(t).p : traj(Math.min(t + 1, DUR)).p.clone().add(V(0, 1.55, 0)).addScaledVector(fwdOf(traj(t).yaw), 2),
    lookW: t => (t > 3.4 && t < 5.4) || t > 8.6 ? .9 : .6,
    hands: {
      L: (t, c) => { if (t > 3.8 && t < 5.9) return { p: gripW().add(V(0, .015, -.01)), w: ss(3.9, 4.55, t) * (1 - ss(5.38, 5.75, t)), pole: c.sh.clone().addScaledVector(c.lf, .5).add(V(0, -.3, -.3)), fingers: V(0, -.35, 1).normalize(), thumb: V(-.4, .6, 0).normalize(), grip: .85 };
        if (t > 10.7) { const fp = folderPose(t); return { p: edge(fp, 1), w: ss(10.75, 11.25, t), pole: c.sh.clone().addScaledVector(c.lf, .4).add(V(0, -.4, -.2)), fingers: V(-1, 0, 0).applyQuaternion(fp.q), thumb: V(0, 1, 0).applyQuaternion(fp.q), grip: .7 }; } return null; },
      R: (t, c) => { if (t < 9.2) return null; const fp = folderPose(t); return { p: edge(fp, -1), w: ss(9.3, 10.25, t), pole: c.sh.clone().addScaledVector(c.lf, -.45).add(V(0, -.35, -.25)), fingers: V(1, 0, .2).applyQuaternion(fp.q).normalize(), thumb: V(0, 1, 0).applyQuaternion(fp.q), grip: lerp(.35, .78, ss(10.2, 10.4, t)) }; },
    },
  };
  const P = makePerformer(ch, script);
  // ——— TRACE: footprints and path (red, shown only in TRACE FREEZE) ———
  const trace = new THREE.Group(); scene.add(trace); const printTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(32, 52, 22, 46, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(32, 128, 17, 24, 0, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); return t; })();
  const prints = [];
  for (const s of P.steps) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.1, .27), new THREE.MeshBasicMaterial({ color: '#c23b2e', map: printTex, alphaTest: .5, transparent: true, depthWrite: false }));
    m.rotation.set(-Math.PI / 2, 0, -s.to.yaw + Math.PI, 'YXZ'); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, s.to.yaw + Math.PI, 0); m.position.set(s.to.p.x, .004, s.to.p.z).addScaledVector(fwdOf(s.to.yaw), .03); trace.add(m); prints.push(m); }
  const dashes = []; for (let d = 0, t = .3; t < T_FREEZE; t += .05) { const r = traj(t); if (dashes.length && r.p.distanceTo(dashes[dashes.length - 1].position) < .22) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(.03, .12), new THREE.MeshBasicMaterial({ color: '#c23b2e', transparent: true, depthWrite: false }));
    m.rotation.set(-Math.PI / 2, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = r.yaw; m.position.set(r.p.x, .003, r.p.z); trace.add(m); dashes.push(m); }
  // ——— cameras: corridor tracking → door detail (cut on action) → office pan + push-in → TRACE FREEZE orbit ———
  const cam = new THREE.PerspectiveCamera(48, W / H, .05, 60);
  const C = V(.72, 1.12, 9.3);
  function camAt(t) {
    if (t < T_CUT1) { const r = traj(t), track = [V(r.p.x - .5, 1.62, r.p.z - 2.3), V(r.p.x, 1.25, r.p.z + 1.3)], side = [V(.72, 1.62, 5.05), V(.16, 1.12, 6.92)], k = ss(3.6, 4.6, t);
      const p = track[0].lerp(side[0], k), l = track[1].lerp(side[1], k); p.x = THREE.MathUtils.clamp(p.x, -.72, .72); return [p, l]; }
    if (t < T_CUT2) { const r = traj(t), head = r.p.clone().add(V(0, 1.35, 0)), k = ss(8.9, 10.0, t);
      const p = V(-1.9, 1.55, 10.9).lerp(V(-.95, 1.45, 10.35), k), l = V(0, 1.3, 7.3).lerp(head, ss(5.9, 7.2, t)).lerp(V(.66, 1.0, 9.55), k * .7); return [p, l]; }
    const u = ss(T_CUT2, DUR, t), a = THREE.MathUtils.degToRad(lerp(146, 228, u)), rad = lerp(1.96, 2.05, u);
    return [V(C.x + Math.cos(a) * rad, lerp(1.45, 2.05, u), C.z + Math.sin(a) * rad), C.clone().add(V(0, -.15 * u, 0))];
  }
  // ——— pipeline + overlay ———
  const PL = makePipeline(S, scene, cam, { W, H }); PL.markEvidence(folder); PL.markEvidence(lever); PL.markEvidence(trace);
  const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d'), k = W / 1080;
  const proj = p => { const v = p.clone().project(cam); return [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H, v.z]; };
  const BENCH = { setupMs: 0, frames: [], tris: 0 }; window.BENCH = BENCH;
  const draw = (t) => {
    const f0 = performance.now(), tp = Math.min(t, T_FREEZE);   // TRACE FREEZE: the performance stops, the camera does not
    setDoor(tp); const q = P.pose(tp); const fp = tp > T_GRAB ? folderPose(tp) : { p: deskP, q: deskQ }; folder.position.copy(fp.p); folder.quaternion.copy(fp.q); folder.updateMatrixWorld(true);
    if (puppet) puppet.update(cam, tp);
    const fz = ss(T_FREEZE, T_FREEZE + .8, t);
    trace.visible = fz > 0; prints.forEach((m, i) => { m.material.opacity = ss(T_FREEZE + .2 + i * .06, T_FREEZE + .45 + i * .06, t); }); dashes.forEach((m, i) => { m.material.opacity = .9 * ss(T_FREEZE + .1 + i * .02, T_FREEZE + .3 + i * .02, t); });
    const [cp, cl] = camAt(t); cam.position.copy(cp); cam.lookAt(cl); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    PL.render({ freeze: fz * .92 });
    // overlay: minimal benchmark label, TRACE FREEZE signature, evidence pin
    g.clearRect(0, 0, W, H); g.font = `600 ${22 * k}px "IBM Plex Mono"`; g.fillStyle = id === 'C' || id === 'D' ? 'rgba(20,24,27,.85)' : 'rgba(233,228,216,.85)'; g.fillText(`${S.name}  ·  ${t.toFixed(2)} s`, 40 * k, 70 * k);
    if (fz > 0) { g.globalAlpha = fz; g.fillStyle = '#c23b2e'; g.fillRect(40 * k, 98 * k, 8 * k, 44 * k); g.font = `800 ${46 * k}px "Barlow Condensed"`; g.fillStyle = id === 'C' || id === 'D' ? '#14181b' : '#f1ede4'; g.fillText('TRACE FREEZE', 60 * k, 138 * k);
      const [x, y, z] = proj(folder.position.clone().add(V(0, .05, 0))); if (z < 1) { const u = ss(T_FREEZE + .6, T_FREEZE + 1.1, t); g.globalAlpha = u; g.strokeStyle = '#c23b2e'; g.lineWidth = 2.5 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90 * k, y - 120 * k); g.lineTo(x + 130 * k, y - 120 * k); g.stroke();
        g.fillStyle = '#c23b2e'; g.beginPath(); g.arc(x, y, 6 * k, 0, 7); g.fill(); g.font = `800 ${34 * k}px "Barlow Condensed"`; g.fillText('PROVA 01 · FASCICOLO', x + 138 * k, y - 110 * k); g.font = `400 ${20 * k}px "IBM Plex Mono"`; g.fillStyle = id === 'C' || id === 'D' ? '#14181b' : '#e9e4d8'; g.fillText('ricostruzione illustrativa', x + 140 * k, y - 82 * k); }
      g.globalAlpha = 1; }
    BENCH.frames.push([+t.toFixed(3), +(performance.now() - f0).toFixed(1)]); BENCH.last = q;
  };
  window.render = draw; window.DUR = DUR; window.QA = () => ({ ik: P.qa, steps: P.steps.length });
  window.EV = [{ t: 0, s: 'start' }, { t: T_CUT1, s: 'cut' }, { t: T_FREEZE, s: 'freeze' }];
  draw(0); BENCH.setupMs = +(performance.now() - t0).toFixed(0); S.renderer.info.autoReset = true; BENCH.tris = S.renderer.info.render.triangles; BENCH.calls = S.renderer.info.render.calls;
  window.READY = true;
}
