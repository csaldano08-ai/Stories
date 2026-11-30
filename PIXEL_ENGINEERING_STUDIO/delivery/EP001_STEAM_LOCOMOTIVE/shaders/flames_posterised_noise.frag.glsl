// flames_posterised_noise — extracted verbatim from engine/flames.js (three.js r170 ShaderMaterial; three supplies built-in uniforms/attributes and #include chunks)
uniform float t, seed, depthK; uniform vec3 C[5]; varying vec2 vUv;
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
        }
