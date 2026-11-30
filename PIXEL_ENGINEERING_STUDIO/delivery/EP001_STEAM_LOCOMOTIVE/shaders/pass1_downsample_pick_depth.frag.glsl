// pass1_downsample_pick_depth — extracted verbatim from engine/pixel.js (three.js r170 ShaderMaterial; three supplies built-in uniforms/attributes and #include chunks)
#include <packing>
    uniform sampler2D tC, tD; uniform float ss, cn, cf, pick; uniform vec2 res; varying vec2 vUv;
    void main(){ vec3 c = vec3(0.); float dmin = 1e9; vec2 base = floor(vUv * res / ss) * ss;
      for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { if (float(i) >= ss || float(j) >= ss) continue; vec2 uv = (base + vec2(float(i), float(j)) + .5) / res;
        c += texture2D(tC, uv).rgb; float z = texture2D(tD, uv).x; dmin = min(dmin, -perspectiveDepthToViewZ(z, cn, cf)); }
      c /= ss * ss;
      if (pick > .5) { float best = 1e9; vec3 bc = c; float bz = dmin;
        for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { if (float(i) >= ss || float(j) >= ss) continue; vec2 uv = (base + vec2(float(i), float(j)) + .5) / res;
          vec3 s = texture2D(tC, uv).rgb; float d = dot(s - c, s - c); if (d < best) { best = d; bc = s; bz = -perspectiveDepthToViewZ(texture2D(tD, uv).x, cn, cf); } }
        c = bc; dmin = min(dmin * 1.0, bz); }
      gl_FragColor = vec4(c, dmin); }
