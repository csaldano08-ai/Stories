// particles.js — STATELESS particle systems: every particle is a pure function of time (birth = i·period, looping
// life), so any frame can be rendered alone, in any order, by any worker, and always looks the same.
// Particles are square art-pixels (size in art pixels × ss), coloured by a ramp over their life, clipped by the same
// section plane as the model, and they only move along paths that live INSIDE their container (tube, pipe, water
// body, firebox), so they never cross solid walls.
import * as THREE from 'three';

const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export { hash };

export function makePoints(n, { ss = 2, plane = null, additive = false } = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  const m = new THREE.ShaderMaterial({ transparent: false, depthWrite: false,   /* particles stay out of the depth buffer, so the silhouette outline never inks a 1-px particle */ blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { ss: { value: ss }, plane: { value: new THREE.Vector4(0, 0, 0, 0) }, usePlane: { value: plane ? 1 : 0 } },
    vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC; varying vec3 vW; uniform float ss;
      void main(){ vC = color; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv;
        gl_PointSize = size <= 0. ? 0. : max(1., floor(size + .5)) * ss; }`,
    fragmentShader: `varying vec3 vC; varying vec3 vW; uniform vec4 plane; uniform float usePlane;
      void main(){ if (usePlane > .5 && dot(vW, plane.xyz) + plane.w < 0.) discard; gl_FragColor = vec4(vC, 1.); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 900;   // drawn after every opaque part and section cap (they still depth-TEST)
  const P = g.attributes.position.array, C = g.attributes.color.array, S = g.attributes.size.array;
  for (let i = 0; i < n; i++) P[i * 3 + 1] = -1e5;
  return {
    pts, n,
    setPlane(pl) { if (!pl) { m.uniforms.usePlane.value = 0; return; } m.uniforms.usePlane.value = 1; m.uniforms.plane.value.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); },
    set(i, x, y, z, c, s) { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; S[i] = s; },
    hide(i) { S[i] = 0; P[i * 3 + 1] = -1e5; },   // (SwiftShader still draws 1 px for size 0: park hidden particles far away)
    commit() { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = true; },
  };
}
// colour ramp: [[u, '#hex'], …] → THREE.Color at u∈[0,1]
export function ramp(stops) { const S = stops.map(([u, h]) => [u, new THREE.Color(h)]), out = new THREE.Color();
  return u => { if (u <= S[0][0]) return out.copy(S[0][1]); for (let i = 0; i < S.length - 1; i++) if (u <= S[i + 1][0]) return out.copy(S[i][1]).lerp(S[i + 1][1], (u - S[i][0]) / (S[i + 1][0] - S[i][0])); return out.copy(S[S.length - 1][1]); }; }

// flow along a set of paths (polylines in local coordinates) inside tubes of radius r: illustrative flow, speed v (m/s)
// linear: straight segments between the points (no spline overshoot — ducts stay ducts; QA measures containment)
export function pathFlow(sys, start, count, paths, { v = 2, r = .03, life = null, col, size = 1.5, density = 1, gate = () => 1, linear = false } = {}) {
  const poly = p => { const c = new THREE.CurvePath(); for (let i = 0; i < p.length - 1; i++) c.add(new THREE.LineCurve3(new THREE.Vector3(...p[i]), new THREE.Vector3(...p[i + 1]))); return c; };
  const curves = paths.map(p => linear ? poly(p) : new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q)), false, 'centripetal', 0)); const lens = curves.map(c => c.getLength());
  const tmp = new THREE.Vector3();
  return t => {
    for (let k = 0; k < count; k++) { const i = start + k, ci = k % curves.length, L = lens[ci], period = L / v;
      const ph = (hash(k * 1.37) + t / period) % 1, u = ph;
      const on = hash(k * 7.1 + Math.floor(t / period + hash(k * 1.37)) * 3.3) < density * gate(u, t);
      if (!on) { sys.hide(i); continue; }
      curves[ci].getPointAt(u, tmp); const a = hash(k * 3.9) * 6.283, rr = r * Math.sqrt(hash(k * 5.7));
      sys.set(i, tmp.x, tmp.y + Math.sin(a) * rr, tmp.z + Math.cos(a) * rr, col(u), size); }
  };
}
