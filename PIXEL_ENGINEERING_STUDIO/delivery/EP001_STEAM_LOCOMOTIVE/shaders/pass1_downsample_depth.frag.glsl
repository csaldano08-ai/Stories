// pass1_downsample_depth — extracted verbatim from engine/pixel.js (three.js r170 ShaderMaterial; three supplies the built-in uniforms/attributes and #include chunks)
#include <packing>
    uniform sampler2D tC, tD; uniform float ss, cn, cf; uniform vec2 res; varying vec2 vUv;
    void main(){ vec3 c = vec3(0.); float dmin = 1e9; vec2 base = floor(vUv * res / ss) * ss;
      for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { if (float(i) >= ss || float(j) >= ss) continue; vec2 uv = (base + vec2(float(i), float(j)) + .5) / res;
        c += texture2D(tC, uv).rgb; float z = texture2D(tD, uv).x; dmin = min(dmin, -perspectiveDepthToViewZ(z, cn, cf)); }
      gl_FragColor = vec4(c / (ss * ss), dmin); }
