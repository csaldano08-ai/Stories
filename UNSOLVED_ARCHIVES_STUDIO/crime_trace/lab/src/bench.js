// bench.js — the CRIME TRACE benchmark scene (identical for every style): a man walks down a corridor, opens a door,
// enters an office, reaches the desk and picks up a folder; at 12.4 s TRACE FREEZE: the reconstruction freezes,
// loses its colour, the evidence (folder, handle, footprints, path) turns red, the camera keeps orbiting.
// ?style=A..E  &fmt=v (1080×1920 family) — stateless render(t), DUR = 15 s, window.BENCH timings.
import * as THREE from 'three';
import { makeStyle, gouraud } from '../engine/styles.js';
import { buildSet, PLAN } from '../engine/env.js';
import { envMaterials } from '../engine/envmats.js';
import { makePerformer, makeTrajectory, planSteps, fwdOf, leftOf, heelLocal } from '../engine/anim.js';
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
  const doorAng = t => .3 * ss(4.95, 5.32, t) + (1.62 - .3) * ss(5.28, 6.3, t), leverAng = t => -.5 * ss(4.62, 4.9, t) * (1 - ss(5.05, 5.3, t));
  const setDoor = t => { door.rotation.y = -doorAng(t); lever.rotation.z = leverAng(t); leverOff.rotation.z = -leverAng(t); door.updateMatrixWorld(true); };
  const gripW = () => { const p = V(-.06, 0, 0); lever.localToWorld(p); return p; };
  // root motion: corridor → stop at the door → through the doorway → stop in front of the desk
  const traj = makeTrajectory([0, 1.6], 0, [{ t0: .3, t1: 4.4, pts: [[.05, 6.58]] }, { t0: 4.95, t1: 8.95, pts: [[.04, 7.0], [.08, 7.45], [.45, 8.45], [.72, 9.28]], yawEnd: 0 }]);
  // the folder (evidence): on the desk, then lifted to the reading position in front of the chest
  const folder = parts.evidence, deskP = folder.position.clone(), deskQ = folder.quaternion.clone(), T_GRAB = 10.35, T_READ = 11.35;
  const readPose = () => { const r = traj(T_READ), f = fwdOf(r.yaw); const p = r.p.clone().addScaledVector(f, .34).add(V(0, 1.16, 0)); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.0, r.yaw, 0, 'YXZ')); return { p, q }; };
  const RP = readPose();
  const folderPose = t => { const u = ss(T_GRAB + .08, T_READ, t); const p = deskP.clone().lerp(RP.p, u); p.y += Math.sin(Math.PI * u) * .12 + (t > T_READ ? Math.sin((t - T_READ) * 2.1) * .006 : 0); return { p, q: deskQ.clone().slerp(RP.q, ss(.15, 1, u)) }; };
  const edge = (fp, side) => V(side * (.12 - .015), .012, .02).applyQuaternion(fp.q).add(fp.p);   // folder edge midpoints (−x = his right)
  const script = { dur: DUR, traj,
    layers: { lean: t => .62 * ss(9.25, 10.15, t) * (1 - ss(10.5, 11.3, t)) + .12 * ss(10.9, 11.5, t), crouch: t => .1 * ss(9.3, 10.1, t) * (1 - ss(10.5, 11.2, t)), headPitch: t => 0 },
    look: t => (t > 3.4 && t < 5.4) ? gripW() : (t > 8.6) ? folderPose(t).p : traj(Math.min(t + 1, DUR)).p.clone().add(V(0, 1.55, 0)).addScaledVector(fwdOf(traj(t).yaw), 2),
    lookW: t => (t > 3.4 && t < 5.4) || t > 8.6 ? .9 : .6,
    hands: {
      L: (t, c) => { if (t > 3.8 && t < 5.9) return { p: gripW().add(V(0, .015, -.01)), w: ss(3.9, 4.55, t) * (1 - ss(5.0, 5.3, t)), pole: c.sh.clone().addScaledVector(c.lf, .5).add(V(0, -.3, -.3)), fingers: V(0, -.35, 1).normalize(), thumb: V(-.4, .6, 0).normalize(), grip: .85 };
        if (t > 10.7) { const fp = folderPose(t); return { p: edge(fp, 1), w: ss(10.75, 11.25, t), pole: c.sh.clone().addScaledVector(c.lf, .4).add(V(0, -.4, -.2)), fingers: V(-1, 0, 0).applyQuaternion(fp.q), thumb: V(0, 1, 0).applyQuaternion(fp.q), grip: .7 }; } return null; },
      R: (t, c) => { if (t < 9.2) return null; const fp = folderPose(t); return { p: edge(fp, -1), w: ss(9.5, 10.3, t),   /* v2 gait: upright stance → shoulders higher; reach later, with the lean */ pole: c.sh.clone().addScaledVector(c.lf, -.45).add(V(0, -.35, -.25)), fingers: V(1, 0, .2).applyQuaternion(fp.q).normalize(), thumb: V(0, 1, 0).applyQuaternion(fp.q), grip: lerp(.35, .78, ss(10.2, 10.4, t)) }; },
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
      const p = track[0].lerp(side[0], k), l = track[1].lerp(side[1], k); p.x = THREE.MathUtils.clamp(p.x, -.72, .72); p.z = Math.max(p.z, .3); return [p, l]; }
    if (t < T_CUT2) { const r = traj(t), head = r.p.clone().add(V(0, 1.35, 0)), k = ss(8.9, 10.0, t);
      const p = V(-1.9, 1.55, 10.9).lerp(V(-.95, 1.45, 10.35), k), l = V(0, 1.3, 7.3).lerp(head, ss(5.9, 7.2, t)).lerp(V(.66, 1.0, 9.55), k * .7); return [p, l]; }
    const u = ss(T_CUT2, DUR, t), a = THREE.MathUtils.degToRad(lerp(146, 214, u)), rad = lerp(1.96, 2.05, u);   // ends at 214°: at 228° the lens passed 16 cm from the open door leaf (dark bar in the last frames)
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
    const fz = ss(T_FREEZE, T_FREEZE + .8, t);
    trace.visible = fz > 0; prints.forEach((m, i) => { m.material.opacity = ss(T_FREEZE + .2 + i * .06, T_FREEZE + .45 + i * .06, t); }); dashes.forEach((m, i) => { m.material.opacity = .9 * ss(T_FREEZE + .1 + i * .02, T_FREEZE + .3 + i * .02, t); });
    const [cp, cl] = camAt(t); cam.position.copy(cp); cam.lookAt(cl); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    if (puppet) puppet.update(cam, tp);   // AFTER the camera of THIS frame: with the previous frame's camera, D showed the wrong card view for one frame at every cut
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
  // ——— QA scan over the performance (pose only, no rendering): IK, foot lock, floor, grips, door clearance, camera ———
  window.QA_SCAN = () => { const B = ch.rig.bones, Jr = ch.rig.J, wp = n => B[n].getWorldPosition(V()), out = { frames: 0, ikMaxErr_m: 0, ikClampFrames: 0, plantedFootDriftMax_m: 0, toePenetrationMax_m: 0,
      grip: { door_m: 0, folderRight_m: 0, folderLeft_m: 0 }, doorClearanceMin_m: 9, cameraWallMarginMin_m: 9, cameraPropMin_m: 9, cameraPropNearest: '', cameraBodyMin_m: 9, boneLengthErrMax_m: 0 }; const ref = {};
    const propBoxes = parts.furniture.map(f => [f.userData.plan ? f.userData.plan.kind : 'prop', new THREE.Box3().setFromObject(f)]);   // static furniture
    const restLen = {}; for (const [a, b2] of [['LeftArm', 'LeftForeArm'], ['LeftForeArm', 'LeftHand'], ['LeftUpLeg', 'LeftLeg'], ['LeftLeg', 'LeftFoot'], ['RightArm', 'RightForeArm'], ['RightUpLeg', 'RightLeg']]) restLen[a + '>' + b2] = Jr[a].distanceTo(Jr[b2]);
    for (let f = 0; f <= Math.round(DUR * 30); f++) { const t = f / 30, tp = Math.min(t, T_FREEZE); setDoor(tp); const q = P.pose(tp); out.frames++; out.ikMaxErr_m = Math.max(out.ikMaxErr_m, q.err); out.ikClampFrames += q.clamps ? 1 : 0; if (q.err > .01) (out.ikBad = out.ikBad || []).push([+t.toFixed(2), +q.err.toFixed(3), q.errBy]);
      for (const [f2, s2] of [['L', 'Left'], ['R', 'Right']]) { const ft = q.feet[f2], heelW = B[`${s2}Foot`].localToWorld(heelLocal(ch.rig));   // contact-aware: heel while rolling onto the sole, metatarsals otherwise
        if (ft.swing < 0) { const kind = ft.contact === 'heel' ? 'heel' : 'ball', p = kind === 'heel' ? heelW : wp(`${s2}ToeBase`); if (!ref[f2] || ref[f2].kind !== kind) ref[f2] = { kind, p: p.clone() }; else out.plantedFootDriftMax_m = Math.max(out.plantedFootDriftMax_m, p.distanceTo(ref[f2].p)); } else ref[f2] = null;
        out.toePenetrationMax_m = Math.max(out.toePenetrationMax_m, Jr[`${s2}Toe_End`].y - wp(`${s2}Toe_End`).y, -heelW.y - .002, ft.swing < 0 && !ft.pitch ? Jr[`${s2}Foot`].y - .002 - wp(`${s2}Foot`).y : 0); }
      for (const k in restLen) { const [a, b2] = k.split('>'); out.boneLengthErrMax_m = Math.max(out.boneLengthErrMax_m, Math.abs(wp(a).distanceTo(wp(b2)) - restLen[k])); }
      if (tp > 4.6 && tp < 5.0) out.grip.door_m = Math.max(out.grip.door_m, wp('LeftHand').distanceTo(gripW().add(V(0, .015, -.01))));
      if (tp > 10.3) { const fp = folderPose(tp); out.grip.folderRight_m = Math.max(out.grip.folderRight_m, wp('RightHand').distanceTo(edge(fp, -1))); if (tp > 11.3) out.grip.folderLeft_m = Math.max(out.grip.folderLeft_m, wp('LeftHand').distanceTo(edge(fp, 1))); }
      // door leaf vs body (segment in plan, minus body radii)
      const hg = V(PLAN.door.hinge[0], 0, PLAN.door.hinge[1]), fe = hg.clone().add(V(Math.cos(doorAng(tp)), 0, Math.sin(doorAng(tp))).multiplyScalar(PLAN.door.w));
      if (doorAng(tp) > .05) for (const [n, rr] of [['Spine2', .2], ['Hips', .17], ['LeftArm', .06], ['RightArm', .06], ['LeftLeg', .06], ['RightLeg', .06], ['RightHand', .05], ['LeftFoot', .06], ['RightFoot', .06]]) {
        const p2 = wp(n); p2.y = 0; const d = fe.clone().sub(hg), u = THREE.MathUtils.clamp(p2.clone().sub(hg).dot(d) / d.lengthSq(), 0, 1), c = hg.clone().addScaledVector(d, u); if (n === 'LeftHand') continue; out.doorClearanceMin_m = Math.min(out.doorClearanceMin_m, p2.distanceTo(c) - rr); }
      const [cp] = camAt(t); const m = cp.z < 7 ? Math.min(.9 - Math.abs(cp.x), cp.z - 0) : Math.min(2.6 - Math.abs(cp.x), cp.z - 7.06, 11.6 - cp.z); out.cameraWallMarginMin_m = Math.min(out.cameraWallMarginMin_m, m);
      for (const n of ['Head', 'Spine2', 'Hips', 'LeftHand', 'RightHand']) out.cameraBodyMin_m = Math.min(out.cameraBodyMin_m, cp.distanceTo(wp(n)));
      // camera vs props: furniture boxes and the (moving) door leaf as a plan segment up to its height
      for (const [kind, bx] of propBoxes) { const dd = bx.distanceToPoint(cp); if (dd < out.cameraPropMin_m) { out.cameraPropMin_m = dd; out.cameraPropNearest = `${kind} @ ${t.toFixed(2)} s`; } }
      if (cp.y < 2.15) { const cq = cp.clone(); cq.y = 0; const d = fe.clone().sub(hg), u = THREE.MathUtils.clamp(cq.clone().sub(hg).dot(d) / d.lengthSq(), 0, 1), dd = cq.distanceTo(hg.clone().addScaledVector(d, u)) - .025; if (dd < out.cameraPropMin_m) { out.cameraPropMin_m = dd; out.cameraPropNearest = `door leaf @ ${t.toFixed(2)} s`; } } }
    for (const k in out) if (typeof out[k] === 'number') out[k] = +out[k].toFixed(4); for (const k in out.grip) out.grip[k] = +out.grip[k].toFixed(4); out.steps = P.steps.length; return out; };
  // ——— export of the posed scene at time t (set, character, camera, lights) for the Blender benchmark ———
  window.EXPORT_GLB = async (t) => { draw(t); const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'); const c2 = cam.clone(); c2.name = 'BenchCamera'; scene.add(c2);
    trace.visible = false; const res = await new Promise((ok, ko) => new GLTFExporter().parse(scene, ok, ko, { binary: true, onlyVisible: true })); scene.remove(c2);
    let s2 = '', u = new Uint8Array(res); for (let i = 0; i < u.length; i += 32768) s2 += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s2); };
  draw(0); BENCH.setupMs = +(performance.now() - t0).toFixed(0); S.renderer.info.autoReset = true; let tri = 0, meshes = 0; scene.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.visible) { meshes++; const gq = o.geometry; tri += (gq.index ? gq.index.count : gq.attributes.position.count) / 3; } }); BENCH.tris = Math.round(tri); BENCH.calls = meshes; BENCH.charTris = ch.tris;
  window.READY = true;
}
