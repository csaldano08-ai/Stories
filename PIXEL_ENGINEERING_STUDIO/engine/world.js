// world.js — the sunset valley: sky dome with a dithered gradient, sun, layered mountains, rolling hills, instanced
// trees and grass tufts, rocks, clouds, a long straight track (rails, sleepers, ballast). All geometry is low-poly
// and cel-shaded, so it shares the locomotive's pixel grammar; distance fog keeps depth readable.
import * as THREE from 'three';
import { toon, PAL } from './materials.js';
import { hash } from './particles.js';
import { puffMaterial, PUFF_GEO } from './puffs.js';
const noise = (x, z) => Math.sin(x * .021 + Math.sin(z * .017) * 2) * .6 + Math.sin(z * .031 + x * .007) * .4 + Math.sin(x * .053 - z * .049) * .25;

export function buildWorld({ trackLen = 900, ss = 2 } = {}) {
  const g = new THREE.Group();
  // sky dome: dusk gradient in FLAT BANDS with a 4×4 ordered dither between them, on the ART pixel grid (gl_FragCoord / ss),
  // the hand-made pixel-art sky of the reference look (no smooth gradient, no banding noise)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ss: { value: ss }, C: { value: ['#f4a77a', '#ea8b80', '#d3708e', '#ab5990', '#7d4b91', '#56407f'].map(c => new THREE.Color(c)) } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float ss; uniform vec3 C[6]; varying vec3 vD;
      float bayer(vec2 p){ int x = int(mod(p.x, 4.)), y = int(mod(p.y, 4.)), i = x + y * 4; float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
        for (int k = 0; k < 16; k++) if (k == i) return (m[k] + .5) / 16.; return .5; }
      void main(){ float t = clamp(pow(max(vD.y + .02, 0.) / .62, .8), 0., 1.) * 5.;
        float b = bayer(floor(gl_FragCoord.xy / ss)), f = fract(t); int i = int(floor(t)) + ((f > .62 && f - .62 > b * .38) ? 1 : 0);
        vec3 c = C[5]; for (int k = 0; k < 6; k++) if (k == i) c = C[k];
        gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
      }` })); sky.renderOrder = -100; g.add(sky);
  // mountain layers (far: hazy violet, near: dusky blue-green)
  const ridge = (z, h, col, seed, xs = 1600) => { const n = 80, pos = [], idx = []; for (let i = 0; i <= n; i++) { const x = -xs / 2 + i / n * xs, y = h * (.45 + .55 * Math.abs(Math.sin(i * .37 + seed) * Math.cos(i * .13 + seed * 2))) ; pos.push(x, -2, z, x, y, z + (hash(i + seed) - .5) * 20); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, toon(col, { side: THREE.DoubleSide, fog: true })); g.add(m); };
  ridge(-520, 210, '#9a78b8', 1); ridge(-380, 150, '#8a68a8', 2); ridge(-250, 95, '#6f5a98', 3); ridge(-160, 55, '#4f7a4a', 4);
  ridge(520, 180, '#9a78b8', 5); ridge(300, 90, '#6f5a98', 6);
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
  // clouds: small cumulus clusters, cel two-tone (cream top / lavender underside), opaque so the depth outline inks them
  const cloudM = puffMaterial('#f6dcc6', '#d6a9c4', '#9f86bd');
  for (let i = 0; i < 70; i++) { const c = new THREE.Group(), x = -260 + hash(i * 3.7) * 760, y = 28 + Math.pow(hash(i * 5.1), 1.3) * 95, z = -120 - hash(i * 2.9) * 260, n = 4 + Math.floor(hash(i * 8.3) * 4), w = 5 + hash(i * 6.1) * 9;
    for (let k = 0; k < n; k++) { const b = new THREE.Mesh(PUFF_GEO, cloudM), r = w * (.45 + hash(i * 7 + k) * .55); b.scale.set(r * 1.25, r * .8, r); b.position.set((k - n / 2) * w * .75, hash(i * 11 + k) * w * .35 + (k % 2) * w * .2, hash(i + k) * 4); c.add(b); }
    c.position.set(x, y, z); g.add(c); }
  // power line along the far side of the track (poles every 40 m, two sagging wires)
  const poleM = toon('#2a2438', { fog: true }), wireM = new THREE.MeshBasicMaterial({ color: '#2a2438', fog: true });
  for (let x = -460; x <= 460; x += 40) { const pole = new THREE.Mesh(new THREE.BoxGeometry(.22, 9, .22), poleM); pole.position.set(x, 4.5 + H(x, -17), -17); g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, 2.2), poleM); arm.position.set(x, 8.6 + H(x, -17), -17); g.add(arm);
    for (const dz of [-.9, .9]) { const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(new THREE.Vector3(x + u * 40, 8.55 + H(x, -17) - Math.sin(u * Math.PI) * 1.1, -17 + dz)); }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, .03, 4), wireM)); } }
  // dirt path beside the rails (camera side), pinkish earth like a dusty service track
  const dirt = new THREE.Mesh(new THREE.BoxGeometry(trackLen, .12, 3.2), toon('earth', { fog: true })); dirt.position.set(0, -.44, 3.7); g.add(dirt);
  return { group: g, H };
}
export function worldLights(scene) {
  scene.fog = new THREE.Fog('#c98aa4', 70, 560);
  const hemi = new THREE.HemisphereLight('#ffd0bc', '#4a3a6e', 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffb070', 2.6); sun.position.set(-60, 12, -90); scene.add(sun);   // low sunset key, from behind-left (rim)
  const fill = new THREE.DirectionalLight('#9aa6ff', .75); fill.position.set(30, 25, 60); scene.add(fill);   // cool sky fill on the camera side
  return { hemi, sun, fill };
}
