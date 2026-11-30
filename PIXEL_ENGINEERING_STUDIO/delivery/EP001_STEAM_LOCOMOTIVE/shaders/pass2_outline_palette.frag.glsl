// pass2_outline_palette — extracted verbatim from engine/pixel.js (three.js r170 ShaderMaterial; three supplies built-in uniforms/attributes and #include chunks)
uniform sampler2D tL; uniform vec2 res; uniform vec3 ink; uniform float ol, inkK, dith, er, ea; uniform vec3 pal[48]; uniform int nPal; uniform float dbg; varying vec2 vUv;
    vec3 lin2srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    vec3 oklab(vec3 c){ vec3 l = vec3(.4122214708*c.r+.5363325363*c.g+.0514459929*c.b, .2119034982*c.r+.6806995451*c.g+.1073969566*c.b, .0883024619*c.r+.2817188376*c.g+.6299787005*c.b); l = pow(max(l, 0.), vec3(1./3.));
      return vec3(.2104542553*l.x+.7936177850*l.y-.0040720468*l.z, 1.9779984951*l.x-2.4285922050*l.y+.4505937099*l.z, .0259040371*l.x+.7827717662*l.y-.8086757660*l.z); }
    float bayer(vec2 p){ int x = int(mod(p.x, 4.)), y = int(mod(p.y, 4.)); int i = x + y * 4; float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
      for (int k = 0; k < 16; k++) if (k == i) return m[k] / 16. - .5; return 0.; }
    void main(){ vec2 px = 1. / res; vec4 C = texture2D(tL, vUv); vec3 c = C.rgb; float z = C.a;
      // silhouette outline: this pixel is nearer than a neighbour by a relative margin → ink (1 px, inside the near object)
      if (ol > .5) { float zN = texture2D(tL, vUv + vec2(0., px.y)).a, zS = texture2D(tL, vUv - vec2(0., px.y)).a, zE = texture2D(tL, vUv + vec2(px.x, 0.)).a, zW = texture2D(tL, vUv - vec2(px.x, 0.)).a;
        float zmax = max(max(zN, zS), max(zE, zW)); if (zmax - z > er * z + ea && z < 900.) c = mix(c, ink, inkK); }
      c += dith * bayer(gl_FragCoord.xy) * .06;
      vec3 s = lin2srgb(clamp(c, 0., 1.));
      if (nPal > 0) { vec3 o = oklab(c); float best = 1e9; vec3 bc = s; for (int k = 0; k < 48; k++) { if (k >= nPal) break; vec3 pc = pal[k]; float d = distance(oklab(pc), o); if (d < best) { best = d; bc = lin2srgb(pc); } } s = bc; }
      if (dbg > .5) s = vec3(z / 20.);
      gl_FragColor = vec4(s, 1.); }
