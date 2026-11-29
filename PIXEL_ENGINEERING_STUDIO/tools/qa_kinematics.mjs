// qa_kinematics.mjs — measures the BUILT locomotive (three.js meshes, the same code the film renders) at every frame
// of the film's 60 fps timeline and reports real numbers: link lengths, mesh-to-pin gaps, piston/valve/crosshead
// clearances, steam-state vs piston-direction consistency, rolling without slip, exhaust beats per turn.
// Usage (from PIXEL_ENGINEERING_STUDIO, with node_modules → $LIB/node_modules):  node tools/qa_kinematics.mjs [fps] > qa.json
import * as THREE from 'three';
import { buildLocomotive, DIM as D, GEAR } from '../engine/locomotive.js';
import { walschaerts, verify, cylinderState, pin } from '../engine/kinematics.js';
import { DUR, V, tau, trainX } from '../episodes/ep001_steam/src/film.js';
import fs from 'fs';

const FPS = +(process.argv[2] || 60), N = Math.round(DUR * FPS), L = buildLocomotive(), X0 = trainX(0);
const G = s => ({ ...GEAR, phase: s > 0 ? 0 : Math.PI / 2 });
const worst = {}, put = (k, v, f) => { const a = Math.abs(v); if (!(k in worst) || a > worst[k].v) worst[k] = { v: a, frame: f }; };
const minc = {}, low = (k, v, f) => { if (!(k in minc) || v < minc[k].v) minc[k] = { v, frame: f }; };
let mis = null, dirOK = 0, dirN = 0, prevPx = null, prevTh = null, prevX = null, tauMono = true, slip = 0;
const endOf = (m, len) => { const e = new THREE.Vector3(len, 0, 0); m.updateMatrixWorld(true); return m.localToWorld(e); };
for (let f = 0; f <= N; f++) {
  const t = f / FPS, X = trainX(t), th = (X - X0) / D.R; L.update(th); L.root.updateMatrixWorld(true);
  if (prevX !== null) { if (X < prevX - 1e-9) tauMono = false; slip = Math.max(slip, Math.abs((X - prevX) - D.R * (th - prevTh))); }
  for (const s of [-1, 1]) {
    const S = L.P.side[s], g = G(s), st = walschaerts(g, th), v = verify(g, st);
    for (const k in v) put(`len_${k}`, v[k], f);
    // mesh level: the main rod mesh starts at the crank pin of the driving wheel and ends at the crosshead
    const drv = L.P.wheels.find(W => W.x === 0 && W.s === s), cp = drv.cp.position, ms = S.main.position;
    put('mesh_mainRod_start_vs_crankpin', Math.hypot(ms.x - cp.x, ms.y - cp.y), f);
    // every rod mesh: its far end (local x = its own length) must land on the pin the solver says it joins
    for (const [name, m, tgt] of [['mainRod', S.main, st.X], ['eccentricRod', S.ecc, st.T], ['radiusRod', S.radius, st.Ct], ['combinationLever', S.lever, st.Ct], ['unionLink', S.union, st.Cb]]) {
      const e = endOf(m, m.userData.len); put(`mesh_${name}_end_vs_pin`, Math.hypot(e.x - tgt[0], e.y - tgt[1]), f); }
    // coupling rod: every coupled crank pin on that side lies on the rod line, at its own x
    const cy = S.cpl.position.y; for (const W of L.P.wheels.filter(W => W.s === s)) put('mesh_couplingRod_vs_pins', W.cp.position.y - cy, f);
    // clearances (metres, ≥ 0 means no interpenetration)
    const px = S.piston.position.x, cv0 = S.cylX[0], cv1 = S.cylX[1];
    low('piston_to_back_cover', (px - .06) - cv0, f); low('piston_to_front_cover', cv1 - (px + .06), f);
    const xh = S.xh.position.x; low('crosshead_in_slidebars_rear', (xh - .17) - (D.L + .05 - .625), f); low('crosshead_in_slidebars_front', (D.L + .05 + .625) - (xh + .17), f);
    const vx = S.valve.position.x; low('valve_head_to_chest_rear', (vx - .22 - .04) - (cv0 + .05), f); low('valve_head_to_chest_front', (cv1 - .05) - (vx + .22 + .04), f);
    // steam acts on the side that pushes the piston the way it is moving
    if (prevPx && prevPx[s] !== undefined) { const dx = px - prevPx[s]; if (Math.abs(dx) > 1e-4) { dirN++; const cs = cylinderState(g, th); if (Math.sign(dx) === cs.dir) dirOK++; else (mis ??= []).push({ f, s, f_stroke: +cs.f.toFixed(3) }); } }
    (prevPx ??= {})[s] = px;
  }
  prevTh = th; prevX = X;
}
const thEnd = (trainX(DUR) - X0) / D.R, turns = thEnd / (2 * Math.PI);
let chuffs = null; try { const ev = JSON.parse(fs.readFileSync(new URL('../episodes/ep001_steam/audio/events.json', import.meta.url))); chuffs = (ev.ev || ev).filter(e => e.s === 'chuff').length; } catch {}
const out = { fps: FPS, frames: N + 1, duration_s: DUR, speed_m_s: V, speed_km_h: V * 3.6, wheel_turn_s: 2 * Math.PI * D.R / V, film_distance_m: trainX(DUR) - X0, wheel_turns: turns,
  exhaust_beats_expected: Math.floor(turns * 4), chuff_events: chuffs, time_monotonic: tauMono, rolling_slip_max_m: slip,
  steam_side_matches_piston_direction: `${dirOK}/${dirN}`, mismatch_sample: (mis || []).slice(0, 8), mismatch_max_stroke_fraction: Math.max(0, ...(mis || []).map(m => Math.min(m.f_stroke, 1 - m.f_stroke))), max_abs_error_m: worst, min_clearance_m: minc };
console.log(JSON.stringify(out, null, 1));
