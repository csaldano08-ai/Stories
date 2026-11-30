// flames.js — firebox flames as flat posterised shapes (dark red → red → orange → yellow → pale yellow), animated by
// domain-warped value noise flowing upward. Layers are vertical sheets inside the firebox, behind the section plane,
// so they are hidden until the section opens and they never leave the firebox (the sheets are sized to its inside).
import * as THREE from 'three';

export function makeFlames({ x0, x1, y0, y1, zs = [-.42, -.3, -.18], clip = [] }) {
  const g = new THREE.Group(), mats = [];
  const C = ['#7c1a16', '#c8361c', '#ee6f1d', '#f8b632', '#fff0a6'].map(c => new THREE.Color(c));
  zs.forEach((z, i) => {
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, clippingPlanes: clip, clipping: clip.length > 0,
      uniforms: { t: { value: 0 }, seed: { value: i * 17.3 }, C: { value: C }, depthK: { value: i } },
      vertexShader: `varying vec2 vUv;
        #include <clipping_planes_pars_vertex>
        void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        #include <clipping_planes_vertex>
        gl_Position = projectionMatrix * mvPosition; }`,
      fragmentShader: `uniform float t, seed, depthK; uniform vec3 C[5]; varying vec2 vUv;
        #include <clipping_planes_pars_fragment>
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ float a = .5, s = 0.; for (int k = 0; k < 4; k++) { s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
        void main(){
          #include <clipping_planes_fragment>
          vec2 p = vec2(vUv.x * 9., vUv.y * 3.2); vec2 w = vec2(fbm(p + vec2(0., -t * 1.7)), fbm(p * 1.3 + vec2(3.1, -t * 2.3)));
          float f = fbm(p * .9 + w * 1.6 + vec2(0., -t * 2.6));
          float hgt = vUv.y, v = f * 1.55 - hgt * (1.05 + .25 * depthK) + .32 - depthK * .06;   // tall in the middle of the grate, low at the walls
          v -= pow(abs(vUv.x - .5) * 2., 4.) * .35;
          if (v < .18) discard;
          int i = v > .78 ? 4 : v > .6 ? 3 : v > .44 ? 2 : v > .3 ? 1 : 0;
          vec3 c = C[0]; for (int k = 0; k < 5; k++) if (k == i) c = C[k];
          gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        }` });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), m); pl.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); g.add(pl); mats.push(m);
  });
  return { group: g, update: tt => { for (const m of mats) m.uniforms.t.value = tt; } };
}
