// ocean.js — open Atlantic: a sum of Gerstner waves evaluated identically in GLSL (surface) and JS (buoyancy), a dense
// polar grid that follows the camera in fixed steps (no swimming), petrol-blue shading with a sky Fresnel, soft sun
// glint, crest foam, and two ship-aware terms: the surface is discarded inside each hull's waterline footprint (no sea
// inside the ship, even in cutaways) and a foam band marks the contact line around the hull.
import * as THREE from 'three';
import { PAL } from './palette.js';

export const WAVES = [   // [dirX, dirZ, wavelength m, amplitude m, steepness 0..1, speed factor]
  [1, .18, 64, .62, .45, 1], [.86, -.5, 38, .32, .5, 1], [.7, .7, 17, .14, .55, 1], [1, -.15, 9.5, .07, .6, 1], [.3, 1, 5.2, .035, .6, 1],
];
const G = 9.81;
export function waveAt(x, z, t, out = { x: 0, y: 0, z: 0 }) {   // Gerstner displacement of the point (x, 0, z) at time t
  let dx = 0, dy = 0, dz = 0;
  for (const [ax, az, L, A, Q] of WAVES) { const n = Math.hypot(ax, az), kx = ax / n, kz = az / n, k = 2 * Math.PI / L, w = Math.sqrt(G * k), ph = k * (kx * x + kz * z) - w * t;
    dx += Q * A * kx * Math.cos(ph); dz += Q * A * kz * Math.cos(ph); dy += A * Math.sin(ph); }
  out.x = dx; out.y = dy; out.z = dz; return out;
}
export const heightAt = (x, z, t) => waveAt(x, z, t).y;   // (horizontal shift ignored: small at these steepnesses)

const WGLSL = WAVES.map(([ax, az, L, A, Q]) => { const n = Math.hypot(ax, az); return `w(p, t, vec2(${(ax / n).toFixed(5)}, ${(az / n).toFixed(5)}), ${L.toFixed(3)}, ${A.toFixed(4)} * lod(${L.toFixed(3)}), ${Q.toFixed(3)}, D, N);`; }).join('\n        ');

export function makeOcean({ maxShips = 2 } = {}) {
  const segR = 180, segA = 160, rings = [], pos = [], idx = [];
  for (let i = 0; i <= segR; i++) rings.push(i === 0 ? 0 : 1.2 * Math.pow(1.045, i) - 1.2 + .25 * i);   // dense near the centre, ~2 km at the rim
  for (let i = 0; i <= segR; i++) for (let j = 0; j < segA; j++) { const a = j / segA * Math.PI * 2; pos.push(Math.cos(a) * rings[i], 0, Math.sin(a) * rings[i]); }
  for (let i = 0; i < segR; i++) for (let j = 0; j < segA; j++) { const a = i * segA + j, b = i * segA + (j + 1) % segA, c = (i + 1) * segA + (j + 1) % segA, d = (i + 1) * segA + j; idx.push(a, c, d, a, b, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const U = { t: { value: 0 }, sunDir: { value: new THREE.Vector3(-.4, .35, -.6).normalize() }, deep: { value: new THREE.Color(PAL.seaDeep) }, mid: { value: new THREE.Color(PAL.seaMid) },
    sky: { value: new THREE.Color(PAL.skyHor) }, foamC: { value: new THREE.Color(PAL.seaFoam) }, nShips: { value: 0 },
    shipInv: { value: Array.from({ length: maxShips }, () => new THREE.Matrix4()) }, shipLB: { value: Array.from({ length: maxShips }, () => new THREE.Vector2(1, 1)) },
    fogColor: { value: new THREE.Color(PAL.fog) }, fogNear: { value: 60 }, fogFar: { value: 900 }, fogK: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, fog: false,
    vertexShader: `uniform float t; varying vec3 vW; varying vec3 vN; varying float vCrest;
      void w(vec2 p, float t, vec2 d, float L, float A, float Q, inout vec3 D, inout vec3 N){ float k = 6.2831853 / L, om = sqrt(9.81 * k), ph = k * dot(d, p) - om * t, c = cos(ph), s = sin(ph);
        D += vec3(Q * A * d.x * c, A * s, Q * A * d.y * c); N += vec3(-d.x * k * A * c, -Q * k * A * s, -d.y * k * A * c); }
      float dc; float lod(float L){ return 1. - smoothstep(L * 3., L * 9., dc); }   // waves shorter than the grid can carry at this distance fade out (no streak aliasing)
      void main(){ vec4 wp = modelMatrix * vec4(position, 1.); vec2 p = wp.xz; vec3 D = vec3(0.), N = vec3(0., 1., 0.); dc = length(wp.xyz - cameraPosition);
        ${WGLSL}
        wp.xyz += D; vW = wp.xyz; vN = normalize(N); vCrest = D.y; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform vec3 sunDir, deep, mid, sky, foamC, fogColor; uniform float t, fogNear, fogFar, fogK; uniform int nShips; uniform mat4 shipInv[${maxShips}]; uniform vec2 shipLB[${maxShips}];
      varying vec3 vW; varying vec3 vN; varying float vCrest;
      float hb(float x, float L, float B){ float u = x / (L * .5); float bow = u > .1 ? pow(max(0., 1. - pow((u - .1) / .9, 2.1)), .55) : 1.; float st = u < -.3 ? max(.5, 1. - pow((-u - .3) / .7, 2.6)) : 1.; return B * .5 * min(bow, st); }
      void main(){
        float contact = 1e3;
        for (int i = 0; i < ${maxShips}; i++) { if (i >= nShips) break; vec3 q = (shipInv[i] * vec4(vW, 1.)).xyz; float L = shipLB[i].x, B = shipLB[i].y;
          if (abs(q.x) < L * .5) { float h = hb(q.x, L, B) * .96; float d = abs(q.z) - h; if (d < 0.) discard; contact = min(contact, d * clamp(7.8 / B, 1., 4.5)); }
          else { float h = .0; vec2 e = vec2(abs(q.x) - L * .5, max(abs(q.z) - h, 0.)); contact = min(contact, length(e) * clamp(7.8 / B, 1., 4.5)); } }
        vec3 V = normalize(cameraPosition - vW), N = normalize(vN); float fres = pow(1. - max(dot(N, V), 0.), 4.);
        vec3 c = mix(deep, mid, clamp(.5 + vCrest * .6, 0., 1.)); c = mix(c, sky, fres * .32);
        vec3 H = normalize(sunDir + V); c += vec3(1., .96, .88) * pow(max(dot(N, H), 0.), 160.) * .12;
        float brk = fract(sin(dot(floor(vW.xz * 1.7), vec2(12.9898, 78.233))) * 43758.5453);   // whitecaps break up into flecks, not soft blotches
        float foam = smoothstep(.95, 1.12, vCrest) * .22 * step(.45, brk) + (1. - smoothstep(.05, .9, contact)) * .85;
        c = mix(c, foamC, clamp(foam, 0., 1.));
        float dist = length(cameraPosition - vW), f = fogK * smoothstep(fogNear, fogFar, dist); c = mix(c, fogColor, f);
        gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false;
  function update(t, cam, ships = []) {   // ships: [{ root (Object3D), L, B }]
    U.t.value = t; const step = 4; mesh.position.set(Math.round(cam.position.x / step) * step, 0, Math.round(cam.position.z / step) * step);
    U.nShips.value = ships.length; ships.forEach((s, i) => { s.root.updateMatrixWorld(true); U.shipInv.value[i].copy(s.root.matrixWorld).invert(); U.shipLB.value[i].set(s.L, s.B); });
  }
  return { mesh, update, uniforms: U };
}

// buoyancy: heave / pitch / roll of a hull of length L and beam B at (x, z) heading h, from the waves under it
// (averaged over the hull, which filters the short waves the way a real hull does)
export function floatPose(x, z, heading, L, B, t) {
  const c = Math.cos(heading), s = Math.sin(heading), at = (u, v) => heightAt(x + c * u - s * v, z + s * u + c * v, t);
  let sum = 0, n = 0, fore = 0, aft = 0, port = 0, stbd = 0;
  for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) { const u = i / 4 * L * .45, v = j / 2 * B * .45, h = at(u, v); sum += h; n++; if (i > 0) fore += h; if (i < 0) aft += h; if (j > 0) port += h; if (j < 0) stbd += h; }
  return { y: sum / n, pitch: Math.atan2((fore - aft) / 20, L * .45) * .8, roll: Math.atan2((port - stbd) / 18, B * .45) * .55 };
}
// a sky dome: overcast gradient (petrol-grey zenith → pale horizon) with a soft brighter patch toward the sun
export function makeSky() {
  return new THREE.Mesh(new THREE.SphereGeometry(4000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(PAL.skyTop) }, hor: { value: new THREE.Color(PAL.skyHor) }, sun: { value: new THREE.Vector3(-.4, .35, -.6).normalize() }, k: { value: 1 } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 top, hor, sun; uniform float k; varying vec3 vD; void main(){ float h = clamp(vD.y, 0., 1.); vec3 c = mix(hor, top, pow(h, .55));
      c += vec3(.12, .11, .09) * pow(max(dot(vD, sun), 0.), 6.) * k; if (vD.y < 0.) c = hor; gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
    }` }));
}
