// export_model.mjs — exports the locomotive exactly as the film builds it: a binary glTF (.glb) of the model at θ = 0
// with named parts, and the mechanism animation as data (CSV, one row per 60 fps frame: time, story time τ, distance X,
// wheel angle θ, and every pin of both sides' rods and valve gear), so the motion can be re-used in any 3D package.
// Usage (from PIXEL_ENGINEERING_STUDIO, node_modules → $LIB/node_modules): node tools/export_model.mjs <out dir>
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildLocomotive, DIM as D, GEAR } from '../engine/locomotive.js';
import { walschaerts } from '../engine/kinematics.js';
import { DUR, tau, trainX } from '../episodes/ep001_steam/src/film.js';
import fs from 'fs'; import path from 'path';
globalThis.FileReader ??= class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend?.(); this.onload?.({ target: this }); }); }
  readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = `data:${b.type || 'application/octet-stream'};base64,` + Buffer.from(r).toString('base64'); this.onloadend?.(); this.onload?.({ target: this }); }); } };
const out = process.argv[2] || 'delivery'; fs.mkdirSync(out, { recursive: true });
const L = buildLocomotive(); L.update(0);
// name the parts so they are findable in a DCC tool
const nm = (o, n) => { if (o) o.name = n; };
for (const s of [-1, 1]) { const S = L.P.side[s], k = s > 0 ? 'R' : 'L';
  for (const key of ['cpl', 'main', 'xh', 'prod', 'piston', 'cylinder', 'vchest', 'valve', 'vspindle', 'ret', 'ecc', 'elink', 'radius', 'lever', 'union']) nm(S[key], `${k}_${key}`); }
L.P.wheels.forEach((W, i) => { nm(W.w, `wheel_coupled_${W.x.toFixed(2)}_${W.s > 0 ? 'R' : 'L'}`); nm(W.cp, `crankpin_${i}`); });
nm(L.P.cab, 'cab'); nm(L.P.tender, 'tender'); L.root.name = 'FS740_style_locomotive';
// the toon materials are ShaderMaterial-free MeshToonMaterial / basic: export as standard PBR approximations of their colour
const MC = new Map(); L.root.traverse(o => { if (o.isMesh && o.material && !(o.material.isMeshStandardMaterial)) { const c = o.material.color ? o.material.color.clone() : new THREE.Color('#888'), h = c.getHexString();
  if (!MC.has(h)) MC.set(h, new THREE.MeshStandardMaterial({ color: c, roughness: .8, metalness: 0, side: o.material.side, name: `toon_${h}` })); o.material = MC.get(h); } });
const glb = await new GLTFExporter().parseAsync(L.root, { binary: true, onlyVisible: false });
fs.writeFileSync(path.join(out, 'locomotive_FS740_style.glb'), Buffer.from(glb));
// animation table
const X0 = trainX(0), G = s => ({ ...GEAR, phase: s > 0 ? 0 : Math.PI / 2 }), F = 60, rows = [];
const pins = ['P', 'X', 'E', 'T', 'D', 'Xl', 'Ct', 'Cv', 'Cb'], hdr = ['frame', 't_s', 'tau_s', 'X_m', 'theta_rad'];
for (const k of ['R', 'L']) for (const p of pins) hdr.push(`${k}_${p}_x`, `${k}_${p}_y`);
rows.push(hdr.join(','));
for (let f = 0; f <= DUR * F; f++) { const t = f / F, X = trainX(t), th = (X - X0) / D.R, r = [f, t.toFixed(5), tau(t).toFixed(5), X.toFixed(5), th.toFixed(6)];
  for (const s of [1, -1]) { const st = walschaerts(G(s), th); for (const p of pins) r.push(st[p][0].toFixed(5), st[p][1].toFixed(5)); }
  rows.push(r.join(',')); }
fs.writeFileSync(path.join(out, 'mechanism_animation_60fps.csv'), rows.join('\n') + '\n');
console.log('glb', (glb.byteLength / 1024).toFixed(0), 'KB; csv rows', rows.length - 1);
