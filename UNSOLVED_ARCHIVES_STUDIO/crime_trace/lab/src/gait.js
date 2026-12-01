// gait.js — GAIT LAB: the same 8.4 m straight walk evaluated with the current engine (anim.js, ?engine=v2) or the
// frozen pre-rework engine (anim_v1.js, ?engine=v1), so every change to the walk is MEASURED and SEEN, not guessed.
//   ?mode=video  tracking side view + joint curves with a playhead (DUR 7.6 s)
//   ?mode=strip  10-frame film strip of one stride + a Marey-style chronophotograph (skeleton every 1/15 s and the
//                traced paths of pelvis, ankle, toe tip and wrist) — smoothness and phase are visible at a glance
// window.GAIT_METRICS(): cadence, step length, knee/hip/arm ranges, pelvis excursions, foot pitch at toe-off/heel
// strike, toe clearance, and the largest pelvis / hand accelerations (a one-frame jump shows up as a spike).
import * as THREE from 'three';
import { makeStyle } from '../engine/styles.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), deg = THREE.MathUtils.radToDeg;
export const DUR = 7.6, FPS = 30, WIN = [1.8, 5.9];   // steady-state window of the walk

export async function run(Q) {
  const W = innerWidth, H = innerHeight, ver = Q.get('engine') || 'v2', mode = Q.get('mode') || 'video';
  const A = await import(ver === 'v1' ? '../engine/anim_v1.js' : '../engine/anim.js');
  const S = await makeStyle(Q.get('style') || 'C', { W, H }), r = S.renderer;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#d8d2c2');
  scene.add(new THREE.HemisphereLight('#f2ede2', '#6d6a62', 1.0)); const key = new THREE.DirectionalLight('#fff3e2', 2.2); key.position.set(4, 7, 3); scene.add(key);
  const gc = document.createElement('canvas'); gc.width = gc.height = 512; const gg = gc.getContext('2d'); gg.fillStyle = '#cfc8b6'; gg.fillRect(0, 0, 512, 512);
  gg.strokeStyle = '#a79f8a'; gg.lineWidth = 3; gg.strokeRect(0, 0, 512, 512); gg.lineWidth = 1; gg.strokeStyle = '#bdb5a1'; for (let k = 1; k < 4; k++) { gg.beginPath(); gg.moveTo(k * 128, 0); gg.lineTo(k * 128, 512); gg.moveTo(0, k * 128); gg.lineTo(512, k * 128); gg.stroke(); }
  const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(12, 16); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 16), new THREE.MeshLambertMaterial({ map: gt })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 4); scene.add(ground);   // 1 m squares
  const ch = S.character('detective', 0); scene.add(ch.rig.root);
  const traj = A.makeTrajectory([0, 0], 0, [{ t0: .3, t1: 7.0, pts: [[0, 8.4]] }]);
  const P = A.makePerformer(ch, { dur: DUR, traj }), B = ch.rig.bones, wp = n => B[n].getWorldPosition(V());
  const cam = new THREE.PerspectiveCamera(30, 1, .05, 60);
  const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d'), K = W / 1080;
  const LBL = ver === 'v1' ? 'PRIMA · motore v1' : 'DOPO · motore v2';

  // ——— per-frame samples (pose only, no render) ———
  const ang = (a, b, c) => { const u = a.clone().sub(b).normalize(), v = c.clone().sub(b).normalize(); return deg(Math.acos(THREE.MathUtils.clamp(u.dot(v), -1, 1))); };
  const restToe = ch.rig.J.LeftToe_End.y;
  const sample = t => { const q = P.pose(t), rr = traj(t), fw = A.fwdOf(rr.yaw), lf = A.leftOf(rr.yaw), up = V(0, 1, 0), o = {};
    for (const [f, s] of [['L', 'Left'], ['R', 'Right']]) { const hp = wp(`${s}UpLeg`), kn = wp(`${s}Leg`), an = wp(`${s}Foot`), ba = wp(`${s}ToeBase`), te = wp(`${s}Toe_End`), sh = wp(`${s}Arm`), el = wp(`${s}ForeArm`);
      o[`knee${f}`] = 180 - ang(hp, kn, an); const th = kn.clone().sub(hp); o[`hip${f}`] = deg(Math.atan2(th.dot(fw), -th.dot(up)));
      const ua = el.clone().sub(sh); o[`arm${f}`] = deg(Math.atan2(ua.dot(fw), -ua.dot(up))); const fd = ba.clone().sub(an); o[`foot${f}`] = deg(Math.atan2(fd.y, fd.dot(fw)));
      o[`toe${f}`] = te.y - restToe; o[`ankle${f}`] = an.clone(); o[`toeP${f}`] = te.clone(); o[`swing${f}`] = q.feet[f].swing; o[`wrist${f}`] = wp(`${s}Hand`); }
    const hips = wp('Hips'); o.hips = hips; o.pelY = hips.y; o.pelX = hips.clone().sub(rr.p).dot(lf); const hl = wp('LeftUpLeg').sub(wp('RightUpLeg')); o.obl = deg(Math.atan2(hl.y, Math.hypot(hl.x, hl.z)));
    o.pelRot = deg(Math.atan2(hl.dot(fw), hl.dot(lf))); o.speed = rr.speed; o.t = t; return o; };
  const N = Math.round(DUR * FPS), SM = []; for (let f = 0; f <= N; f++) SM.push(sample(f / FPS));
  const restAnkleFoot = (() => { const fd = ch.rig.J.LeftToeBase.clone().sub(ch.rig.J.LeftFoot); return deg(Math.atan2(fd.y, fd.z)); })();

  window.GAIT_METRICS = () => { const inW = SM.filter(s => s.t >= WIN[0] && s.t <= WIN[1]), rng = k => { const v = inW.map(s => s[k]); return +(Math.max(...v) - Math.min(...v)).toFixed(3); };
    const st = P.steps.filter(s => s.t1 >= WIN[0] && s.t1 <= WIN[1]), lens = []; for (let i = 1; i < st.length; i++) lens.push(st[i].to.p.distanceTo(st[i - 1].to.p));
    const kneeSwing = Math.max(...inW.filter(s => s.swingL >= 0).map(s => s.kneeL)), kneeStanceMin = Math.min(...inW.filter(s => s.swingL < 0).map(s => s.kneeL));
    const load = []; for (const s of st.filter(s => s.foot === 'L')) load.push(Math.max(...SM.filter(x => x.t >= s.t1 && x.t <= s.t1 + .18).map(x => x.kneeL)));
    const pitchAt = (k, sel) => +(sel.map(s => s[k] - restAnkleFoot)).reduce((a, b) => a + b, 0) / Math.max(1, sel.length);
    const toeOff = st.filter(s => s.foot === 'L').map(s => SM[Math.round(s.t0 * FPS)]).filter(Boolean), heelStrike = st.filter(s => s.foot === 'L').map(s => SM[Math.round(s.t1 * FPS)]).filter(Boolean);
    const clear = inW.filter(s => s.swingL > .3 && s.swingL < .8).map(s => s.toeL), acc = (key, from = 1, to = N - 1) => { let m = 0, at = 0, ax = null; for (let f = Math.max(1, from); f < Math.min(N, to); f++) { const av = SM[f + 1][key].clone().add(SM[f - 1][key]).sub(SM[f][key].clone().multiplyScalar(2)).multiplyScalar(FPS * FPS), a = av.length(); if (a > m) { m = a; at = f / FPS; ax = av; } } return [+m.toFixed(2), +at.toFixed(2), ax ? ax.toArray().map(v => +v.toFixed(1)) : null]; };
    return { engine: ver, window_s: WIN, cadence_steps_min: +(st.length / (WIN[1] - WIN[0]) * 60).toFixed(1), stepLength_m: +(lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length)).toFixed(3),
      kneeSwingPeak_deg: +kneeSwing.toFixed(1), kneeLoadingPeak_deg: +(load.reduce((a, b) => a + b, 0) / Math.max(1, load.length)).toFixed(1), kneeStanceMin_deg: +kneeStanceMin.toFixed(1),
      hipRange_deg: rng('hipL'), armSwingRange_deg: rng('armL'), pelvisVertical_cm: +(rng('pelY') * 100).toFixed(2), pelvisLateral_cm: +(rng('pelX') * 100).toFixed(2), pelvisRotation_deg: rng('pelRot'), pelvisObliquity_deg: rng('obl'),
      footPitchToeOff_deg: +pitchAt('footL', toeOff).toFixed(1), footPitchHeelStrike_deg: +pitchAt('footL', heelStrike).toFixed(1), toeClearanceMin_cm: +(Math.min(...clear) * 100).toFixed(2),
      pelvisAccMax_ms2_walk: acc('hips', Math.round(WIN[0] * FPS), Math.round(WIN[1] * FPS)), pelvisAccMax_ms2_all: acc('hips'), wristAccMax_ms2_walk: acc('wristL', Math.round(WIN[0] * FPS), Math.round(WIN[1] * FPS)) }; };

  // ——— drawing helpers ———
  const curves = [['kneeL', 'GINOCCHIO SX (°)', '#1f2a30', 0, 75, false], ['kneeR', 'GINOCCHIO DX (°)', '#1f2a30', 0, 75, true], ['armL', 'BRACCIO SX avanti/indietro (°)', '#a8453c', -35, 35, false], ['pelY', 'BACINO altezza (stessa scala per v1 e v2: 13 cm)', '#2f6f86', ch.rig.J.Hips.y - .125, ch.rig.J.Hips.y + .005, false]];
  const drawGraphs = (x0, y0, w, h, tNow) => { g.fillStyle = 'rgba(241,237,228,.94)'; g.fillRect(x0, y0, w, h); g.strokeStyle = '#8a8474'; g.lineWidth = 1 * K; g.strokeRect(x0, y0, w, h);
    const rows = [[0, 1], [2], [3]], rh = h / rows.length; const X = t => x0 + 40 * K + (w - 60 * K) * t / DUR;
    rows.forEach((row, ri) => { const yb = y0 + ri * rh; g.font = `600 ${17 * K}px "IBM Plex Mono"`; g.fillStyle = '#3a3f42'; g.fillText(row.map(i => curves[i][1]).join('  ·  '), x0 + 14 * K, yb + 22 * K);
      for (const i of row) { const [k, , col, lo0, hi0, dash] = curves[i]; const vs = SM.map(s => s[k]); const lo = lo0 ?? Math.min(...vs), hi = hi0 ?? Math.max(...vs) + 1e-4; const Y = v => yb + rh - 10 * K - (rh - 38 * K) * (v - lo) / (hi - lo);
        g.strokeStyle = col; g.lineWidth = 2.2 * K; g.setLineDash(dash ? [6 * K, 5 * K] : []); g.beginPath(); SM.forEach((s, j) => j ? g.lineTo(X(s.t), Y(s[k])) : g.moveTo(X(s.t), Y(s[k]))); g.stroke(); g.setLineDash([]); } });
    g.strokeStyle = '#c23b2e'; g.lineWidth = 2 * K; g.beginPath(); g.moveTo(X(tNow), y0 + 4 * K); g.lineTo(X(tNow), y0 + h - 4 * K); g.stroke(); };

  window.DUR = mode === 'video' ? DUR : 0;
  window.render = t => {
    g.clearRect(0, 0, W, H); r.setScissorTest(false); r.setViewport(0, 0, W, H); r.setClearColor(scene.background, 1); r.clear();
    if (mode === 'video') { P.pose(t); const rr = traj(t), sideH = H * .64;
      if (Q.get('feet')) { cam.position.set(rr.p.x + 1.9, .32, rr.p.z); cam.lookAt(rr.p.x, .2, rr.p.z); } else { cam.position.set(rr.p.x + 5.2, 1.05, rr.p.z + .2); cam.lookAt(rr.p.x, .88, rr.p.z + .2); } cam.aspect = W / sideH; cam.updateProjectionMatrix();   // &feet=1: close-up of the foot roll
      r.setScissorTest(true); r.setViewport(0, H - sideH, W, sideH); r.setScissor(0, H - sideH, W, sideH); r.render(scene, cam); r.setScissorTest(false);
      drawGraphs(18 * K, sideH + 10 * K, W - 36 * K, H - sideH - 28 * K, t);
      g.fillStyle = 'rgba(16,20,22,.72)'; g.fillRect(18 * K, 18 * K, 470 * K, 62 * K); g.fillStyle = '#c23b2e'; g.fillRect(28 * K, 28 * K, 8 * K, 42 * K); g.font = `800 ${38 * K}px "Barlow Condensed"`; g.fillStyle = '#f1ede4'; g.fillText(`CAMMINATA · ${LBL}`, 46 * K, 62 * K);
      g.font = `600 ${18 * K}px "IBM Plex Mono"`; g.fillStyle = '#1f2a30'; g.fillText(`${t.toFixed(2)} s · ${(rr.speed || 0).toFixed(2)} m/s`, 24 * K, sideH - 16 * K); return; }
    // strip: 10 cells over one stride (top) + Marey chronophotograph (bottom)
    const t0 = 3.0, stride = (() => { const s = P.steps.filter(s => s.foot === 'L' && s.t1 > t0); return s.length > 1 ? s[1].t1 - s[0].t1 : 1.0; })();
    const cells = 10, cw = W / cells, chh = H * .5; r.setScissorTest(true);
    for (let i = 0; i < cells; i++) { const t = t0 + stride * i / cells; P.pose(t); const rr = traj(t); cam.position.set(rr.p.x + 4.0, 1.0, rr.p.z); cam.lookAt(rr.p.x, .9, rr.p.z); cam.aspect = cw / chh; cam.updateProjectionMatrix();
      r.setViewport(i * cw, H - chh, cw, chh); r.setScissor(i * cw, H - chh, cw, chh); r.render(scene, cam); }
    r.setScissorTest(false);
    for (let i = 0; i < cells; i++) { g.font = `600 ${16 * K}px "IBM Plex Mono"`; g.fillStyle = '#1f2a30'; g.fillText(`${Math.round(100 * i / cells)}%`, i * cw + 8 * K, 22 * K); g.strokeStyle = 'rgba(30,40,45,.25)'; g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, chh); g.stroke(); }
    const my = chh + 20 * K, mh = H - my - 20 * K; g.fillStyle = '#f1ede4'; g.fillRect(0, my - 10 * K, W, mh + 30 * K);
    const sc = (mh - 70 * K) / 1.85, z0 = 1.0, z1 = z0 + (W - 80 * K) / sc, PX = p => [40 * K + (p.z - z0) * sc, my + mh - 10 * K - p.y * sc];
    const bones = [['Hips', 'Spine2'], ['Spine2', 'Neck'], ['Neck', 'Head'], ['LeftUpLeg', 'LeftLeg'], ['LeftLeg', 'LeftFoot'], ['LeftFoot', 'LeftToeBase'], ['LeftToeBase', 'LeftToe_End'], ['RightUpLeg', 'RightLeg'], ['RightLeg', 'RightFoot'], ['RightFoot', 'RightToeBase'], ['RightToeBase', 'RightToe_End'], ['LeftArm', 'LeftForeArm'], ['LeftForeArm', 'LeftHand'], ['Hips', 'LeftUpLeg'], ['Hips', 'RightUpLeg']];
    for (let t = 1.0; t <= 7.2; t += 1 / 15) { P.pose(t); if (traj(t).p.z < z0 + .2 || traj(t).p.z > z1 - .25) continue; g.lineWidth = 1.4 * K;
      for (const [a, b] of bones) { const pa = PX(wp(a)), pb = PX(wp(b)); g.strokeStyle = a.startsWith('Right') || b.startsWith('Right') ? 'rgba(120,128,132,.55)' : 'rgba(31,42,48,.8)'; g.beginPath(); g.moveTo(...pa); g.lineTo(...pb); g.stroke(); } }
    const trace = (k, col, w) => { g.strokeStyle = col; g.lineWidth = w * K; g.beginPath(); let st = false; for (const s of SM) { const p = s[k]; if (p.z < z0 || p.z > z1) continue; const [x, y] = PX(p); st ? g.lineTo(x, y) : g.moveTo(x, y); st = true; } g.stroke(); };
    trace('hips', '#2f6f86', 3); trace('ankleL', '#c23b2e', 2.5); trace('toePL', '#e08a3c', 2); trace('wristL', '#6b5aa0', 2);
    g.strokeStyle = '#8a8474'; g.lineWidth = 1 * K; g.beginPath(); g.moveTo(PX(V(0, 0, z0))[0], PX(V(0, 0, z0))[1]); g.lineTo(PX(V(0, 0, z1))[0], PX(V(0, 0, z1))[1]); g.stroke();
    g.font = `800 ${30 * K}px "Barlow Condensed"`; g.fillStyle = '#1f2a30'; g.fillText(`CAMMINATA · ${LBL} · un passo doppio in 10 fotogrammi · cronofotografia ogni 1/15 s`, 14 * K, my + 22 * K);
    g.font = `600 ${17 * K}px "IBM Plex Mono"`; [['bacino', '#2f6f86'], ['caviglia sx', '#c23b2e'], ['punta piede sx', '#e08a3c'], ['polso sx', '#6b5aa0']].forEach(([n, c], i) => { g.fillStyle = c; g.fillRect(14 * K + i * 210 * K, my + 36 * K, 26 * K, 6 * K); g.fillStyle = '#1f2a30'; g.fillText(n, 48 * K + i * 210 * K, my + 44 * K); });
  };
  window.render(mode === 'video' ? 0 : 0); window.READY = true;
}
