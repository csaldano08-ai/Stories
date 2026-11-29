// world.js — the sunset valley: sky dome with a dithered gradient, sun, layered mountains, rolling hills, instanced
// trees and grass tufts, rocks, clouds, a long straight track (rails, sleepers, ballast). All geometry is low-poly
// and cel-shaded, so it shares the locomotive's pixel grammar; distance fog keeps depth readable.
import * as THREE from 'three';
import { toon, PAL } from './materials.js';
import { hash } from './particles.js';
const noise = (x, z) => Math.sin(x * .021 + Math.sin(z * .017) * 2) * .6 + Math.sin(z * .031 + x * .007) * .4 + Math.sin(x * .053 - z * .049) * .25;

export function buildWorld({ trackLen = 900 } = {}) {
  const g = new THREE.Group();
  // sky dome: vertical gradient (zenith violet → horizon orange) + sun glow; drawn unlit, behind everything
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: new THREE.Vector3(-.55, .08, -.83).normalize() } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 sun; varying vec3 vD; void main(){ float h = clamp(vD.y, -.1, 1.);
      vec3 c = mix(vec3(1., .55, .32), vec3(.95, .42, .38), smoothstep(0., .12, h)); c = mix(c, vec3(.55, .32, .55), smoothstep(.1, .35, h)); c = mix(c, vec3(.22, .17, .38), smoothstep(.35, .8, h));
      float s = max(0., dot(vD, sun)); c = mix(c, vec3(1., .86, .55), pow(s, 60.) * .9 + pow(s, 8.) * .25); if (s > .9985) c = vec3(1., .95, .78);
      gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
    }` })); sky.renderOrder = -100; g.add(sky);
  // mountain layers (far: hazy violet, near: dusky blue-green)
  const ridge = (z, h, col, seed, xs = 1600) => { const n = 80, pos = [], idx = []; for (let i = 0; i <= n; i++) { const x = -xs / 2 + i / n * xs, y = h * (.45 + .55 * Math.abs(Math.sin(i * .37 + seed) * Math.cos(i * .13 + seed * 2))) ; pos.push(x, -2, z, x, y, z + (hash(i + seed) - .5) * 20); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, toon(col, { side: THREE.DoubleSide, fog: true })); g.add(m); };
  ridge(-520, 210, '#6a4a7a', 1); ridge(-380, 150, '#5a4a72', 2); ridge(-250, 95, '#4a4f6a', 3); ridge(-160, 55, '#3f5a5a', 4);
  ridge(520, 180, '#6a4a7a', 5); ridge(300, 90, '#4a4f6a', 6);
  // rolling ground: heightfield, flat along the track corridor
  const GW = 900, GD = 420, gs = 150; const gg = new THREE.PlaneGeometry(GW, GD, gs, 70); gg.rotateX(-Math.PI / 2); const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i), corr = Math.min(1, Math.max(0, (Math.abs(z) - 6) / 30)); gp.setY(i, -.45 + corr * (noise(x, z) * 9 + Math.abs(z) * .06)); }
  gg.computeVertexNormals(); const ground = new THREE.Mesh(gg, toon('grass', { fog: true })); ground.receiveShadow = true; g.add(ground);
  const H = (x, z) => -.45 + Math.min(1, Math.max(0, (Math.abs(z) - 6) / 30)) * (noise(x, z) * 9 + Math.abs(z) * .06);
  // ballast, sleepers (instanced), rails
  const bal = new THREE.Mesh(new THREE.BoxGeometry(trackLen, .35, 3.6), toon('ballast', { fog: true })); bal.position.y = -.4; g.add(bal);
  const nS = Math.floor(trackLen / .65), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(.24, .14, 2.6), toon('sleeper', { fog: true }), nS); const mm = new THREE.Matrix4();
  for (let i = 0; i < nS; i++) { mm.makeTranslation(-trackLen / 2 + i * .65, -.22, 0); sl.setMatrixAt(i, mm); } g.add(sl);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(trackLen, .15, .07), toon('rail', { fog: true })); r.position.set(0, -.075, s * .7175); g.add(r);
    const f = new THREE.Mesh(new THREE.BoxGeometry(trackLen, .03, .14), toon('rail', { fog: true })); f.position.set(0, -.14, s * .7175); g.add(f); }
  // trees: two-tier low-poly conifers + round deciduous, instanced, away from the track
  const cone = new THREE.ConeGeometry(1, 2, 6, 1), trunk = new THREE.CylinderGeometry(.12, .16, 1, 5), ball = new THREE.IcosahedronGeometry(1, 0);
  const nT = 900, T1 = new THREE.InstancedMesh(cone, toon('tree', { fog: true }), nT), T2 = new THREE.InstancedMesh(cone, toon('treeD', { fog: true }), nT), TT = new THREE.InstancedMesh(trunk, toon('#4a3528', { fog: true }), nT), TB = new THREE.InstancedMesh(ball, toon('#5f7a3a', { fog: true }), nT);
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < nT; i++) { const side = hash(i * 3.1) < .62 ? -1 : 1, z = side > 0 ? 48 + Math.pow(hash(i * 7.7), 1.6) * 140 : -(9 + Math.pow(hash(i * 7.7), 1.6) * 170) /* camera side kept clear up to 48 m */, x = (hash(i * 1.9) - .5) * GW * .95, y = H(x, z), s = 1.4 + hash(i * 5.3) * 2.6;
    const kind = hash(i * 9.1) < .7;
    p.set(x, y + .5 * s * .5, z); sc.set(s * .3, s * .5, s * .3); mm.compose(p, q, sc); TT.setMatrixAt(i, mm);
    if (kind) { p.set(x, y + s * 1.25, z); sc.set(s * .95, s * 1.05, s * .95); mm.compose(p, q, sc); T1.setMatrixAt(i, mm); p.set(x, y + s * 2.05, z); sc.set(s * .7, s * .8, s * .7); mm.compose(p, q, sc); T2.setMatrixAt(i, mm); sc.set(0, 0, 0); mm.compose(p, q, sc); TB.setMatrixAt(i, mm); }
    else { p.set(x, y + s * 1.3, z); sc.set(s * .9, s * .75, s * .9); mm.compose(p, q, sc); TB.setMatrixAt(i, mm); sc.set(0, 0, 0); mm.compose(p, q, sc); T1.setMatrixAt(i, mm); T2.setMatrixAt(i, mm); } }
  g.add(T1, T2, TT, TB);
  // grass tufts near the track (instanced little blades) and rocks
  const nG = 3500, tuft = new THREE.ConeGeometry(.12, .45, 3), GT = new THREE.InstancedMesh(tuft, toon('grassD', { fog: true }), nG);
  for (let i = 0; i < nG; i++) { const side = hash(i * 2.3) < .5 ? -1 : 1, z = side * (2.4 + hash(i * 4.1) * 14), x = (hash(i * 6.7) - .5) * 600, s = .6 + hash(i) * .9; p.set(x, H(x, z) + .1, z); sc.set(s, s, s); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i * 8.8) * 6); mm.compose(p, q, sc); GT.setMatrixAt(i, mm); }
  q.identity(); g.add(GT);
  const nR = 160, RK = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), toon('rock', { fog: true }), nR);
  for (let i = 0; i < nR; i++) { const side = hash(i * 12.1) < .5 ? -1 : 1, z = side * (4 + hash(i * 3.3) * 60), x = (hash(i * 9.4) - .5) * 700, s = .3 + hash(i * 2.2) * 1.4; p.set(x, H(x, z) + s * .3, z); sc.set(s, s * .7, s); mm.compose(p, q, sc); RK.setMatrixAt(i, mm); } g.add(RK);
  // clouds: flat stacked ellipsoids lit by the low sun
  for (let i = 0; i < 26; i++) { const c = new THREE.Group(); const x = (hash(i * 3.7) - .5) * 1400, y = 90 + hash(i * 5.1) * 120, z = -250 - hash(i * 2.9) * 380;
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), toon(k % 2 ? '#f6a27a' : '#c67a8e', { fog: false })); b.scale.set(18 + hash(i * 7 + k) * 22, 4 + hash(i + k) * 4, 10); b.position.set((k - 2) * 16, hash(i * 11 + k) * 5, 0); c.add(b); }
    c.position.set(x, y, z); g.add(c); }
  return { group: g, H };
}
export function worldLights(scene) {
  scene.fog = new THREE.Fog('#d98a78', 60, 520);
  const hemi = new THREE.HemisphereLight('#ffc89a', '#4a3a66', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffb070', 2.6); sun.position.set(-60, 12, -90); scene.add(sun);   // low sunset key, from behind-left (rim)
  const fill = new THREE.DirectionalLight('#9aa6ff', .75); fill.position.set(30, 25, 60); scene.add(fill);   // cool sky fill on the camera side
  return { hemi, sun, fill };
}
