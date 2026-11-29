// puffs.js — cumulus-like puffs for clouds and locomotive smoke: real low-poly spheres with a 3-tone cel material
// (top / middle / underside chosen from the world normal), opaque, so the pipeline's depth outline inks them exactly
// like the reference look's chunky pixel smoke. The smoke is stateless: every puff is a function of the story time τ.
import * as THREE from 'three';
import { hash } from './particles.js';

export const PUFF_GEO = new THREE.IcosahedronGeometry(1, 1);

export function puffMaterial(top, mid, bottom, { lightDir = [-.35, .85, .4] } = {}) {
  return new THREE.ShaderMaterial({ uniforms: { cT: { value: new THREE.Color(top) }, cM: { value: new THREE.Color(mid) }, cB: { value: new THREE.Color(bottom) }, L: { value: new THREE.Vector3(...lightDir).normalize() } },
    vertexShader: `varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal);
      #ifdef USE_INSTANCING
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.);
      #else
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.);
      #endif
      }`,
    fragmentShader: `uniform vec3 cT, cM, cB, L; varying vec3 vN; void main(){ float d = dot(normalize(vN), L); vec3 c = d > .45 ? cT : d > -.1 ? cM : cB; gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
      }` });
}

// smoke: one puff per exhaust beat (rate per second of story time), born at the chimney top at the train's position at
// that beat, rising with a decaying speed, growing, drifting back in still air, shrinking away at the end of its life
export function makeSmoke({ rate = 5, life = 4.6, colours = ['#ffffff', '#f0e9f6', '#c6b6dc'] } = {}) {
  const per = 3, n = Math.ceil(rate * life + 2) * per, mesh = new THREE.InstancedMesh(PUFF_GEO, puffMaterial(...colours), n);
  mesh.frustumCulled = false; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  function update(tau, trainXat, chimney) {   // chimney = [dx, y] relative to the train position
    let j = 0; const k1 = Math.floor(tau * rate), k0 = Math.ceil((tau - life) * rate);
    for (let k = Math.max(0, k0); k <= k1 && j < n; k++) { const b = k / rate, age = tau - b; if (age < 0) continue; const u = age / life;
      const xb = trainXat(b) + chimney[0], rise = 1.9 * (1 - Math.exp(-age / .8)) + age * .38, grow = .26 + .74 * (1 - Math.exp(-age / 1.0)), fade = u > .82 ? Math.max(0, 1 - (u - .82) / .18) : 1;
      for (let s = 0; s < per && j < n; s++, j++) { const h1 = hash(k * 7.3 + s * 3.1), h2 = hash(k * 2.9 + s * 5.7), h3 = hash(k * 4.1 + s);
        p.set(xb - age * .55 + (h1 - .5) * .5 * (1 + age) + (s - 1) * .45 * grow, chimney[1] + rise + (h2 - .5) * .35 * (1 + age), (h3 - .5) * .45 * (1 + age * .6));
        const r = grow * fade * (s === 1 ? 1 : .74) * (.85 + .3 * h2); sc.set(r * 1.1, r * .9, r); q.setFromAxisAngle(p.clone().set(0, 1, 0), h1 * 6.28); m.compose(p, q, sc); mesh.setMatrixAt(j, m); } }
    for (; j < n; j++) { sc.set(0, 0, 0); m.compose(p.set(0, -1e5, 0), q, sc); mesh.setMatrixAt(j, m); }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}
