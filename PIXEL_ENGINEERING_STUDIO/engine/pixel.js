// pixel.js — "PIXEL ENGINEERING HD" render pipeline (not a filter on a finished video):
//   1. the 3D scene renders at a CONTROLLED internal resolution × ss (e.g. 360×640 × 2) with depth + stencil;
//   2. a box downsample to the internal resolution (each art pixel = the average of ss×ss samples → stable edges, no
//      sub-pixel crawl when the camera moves slowly);
//   3. at art resolution: 1-px ink outline from depth discontinuities (silhouettes only), optional palette snapping
//      (nearest colour in a fixed palette, OKLab distance) and a 4×4 ordered dither for smooth gradients;
//   4. a nearest-neighbour upscale to the output (1080×1920): every art pixel = an exact k×k block.
// Labels and UI are drawn afterwards at full resolution (crisp type over pixel image — a deliberate hybrid).
import * as THREE from 'three';

const FSQ = new THREE.BufferGeometry(); FSQ.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const quad = mat => { const m = new THREE.Mesh(FSQ, mat); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return s; };
const VS = `varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

export function makePixelPipeline(renderer, { outW = 1080, outH = 1920, artW = 360, artH = 640, ss = 2, ink = '#1a1420', outline = 1, inkK = .55, palette = null, dither = .0, near = .1, far = 1000, pick = false, edgeRel = .06, edgeAbs = .05 }) {
  const hi = new THREE.WebGLRenderTarget(artW * ss, artH * ss, { depthBuffer: true, stencilBuffer: true, type: THREE.HalfFloatType });
  hi.depthTexture = new THREE.DepthTexture(artW * ss, artH * ss, THREE.UnsignedInt248Type); hi.depthTexture.format = THREE.DepthStencilFormat;
  const lo = new THREE.WebGLRenderTarget(artW, artH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType });
  const art = new THREE.WebGLRenderTarget(artW, artH, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const PAL = (palette || []).slice(0, 48).map(h => new THREE.Color(h)); while (PAL.length < 48) PAL.push(new THREE.Color(-1, -1, -1));
  // 2. box downsample (colour average, depth = nearest sample) → lo (rgb, a = linear depth)
  // pick = true: the art pixel takes ONE real sample — the one closest to the cell's mean colour — so edges stay hard
  // (no blended in-between colours, the clean pixel-art look) while the choice is as stable in time as the average.
  const down = new THREE.ShaderMaterial({ uniforms: { tC: { value: hi.texture }, tD: { value: hi.depthTexture }, ss: { value: ss }, res: { value: new THREE.Vector2(artW * ss, artH * ss) }, cn: { value: near }, cf: { value: far }, pick: { value: pick ? 1 : 0 } },
    vertexShader: VS, fragmentShader: `#include <packing>
    uniform sampler2D tC, tD; uniform float ss, cn, cf, pick; uniform vec2 res; varying vec2 vUv;
    void main(){ vec3 c = vec3(0.); float dmin = 1e9; vec2 base = floor(vUv * res / ss) * ss;
      for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { if (float(i) >= ss || float(j) >= ss) continue; vec2 uv = (base + vec2(float(i), float(j)) + .5) / res;
        c += texture2D(tC, uv).rgb; float z = texture2D(tD, uv).x; dmin = min(dmin, -perspectiveDepthToViewZ(z, cn, cf)); }
      c /= ss * ss;
      if (pick > .5) { float best = 1e9; vec3 bc = c; float bz = dmin;
        for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { if (float(i) >= ss || float(j) >= ss) continue; vec2 uv = (base + vec2(float(i), float(j)) + .5) / res;
          vec3 s = texture2D(tC, uv).rgb; float d = dot(s - c, s - c); if (d < best) { best = d; bc = s; bz = -perspectiveDepthToViewZ(texture2D(tD, uv).x, cn, cf); } }
        c = bc; dmin = min(dmin * 1.0, bz); }
      gl_FragColor = vec4(c, dmin); }` });
  // 3. outline + palette + dither at art resolution → art (sRGB)
  const post = new THREE.ShaderMaterial({ uniforms: { tL: { value: lo.texture }, res: { value: new THREE.Vector2(artW, artH) }, ink: { value: new THREE.Color(ink) }, ol: { value: outline }, inkK: { value: inkK },
      dbg: { value: 0 }, er: { value: edgeRel }, ea: { value: edgeAbs }, pal: { value: PAL }, nPal: { value: palette ? Math.min(48, palette.length) : 0 }, dith: { value: dither } },
    vertexShader: VS, fragmentShader: `uniform sampler2D tL; uniform vec2 res; uniform vec3 ink; uniform float ol, inkK, dith, er, ea; uniform vec3 pal[48]; uniform int nPal; uniform float dbg; varying vec2 vUv;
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
      gl_FragColor = vec4(s, 1.); }` });
  // 4. nearest upscale to the screen
  const up = new THREE.ShaderMaterial({ uniforms: { tA: { value: art.texture } }, vertexShader: VS, fragmentShader: `uniform sampler2D tA; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tA, vUv); }` });
  const S = { down: quad(down), post: quad(post), up: quad(up) }, cam = new THREE.Camera();
  function render(scene, camera) {
    down.uniforms.cn.value = camera.near; down.uniforms.cf.value = camera.far;
    renderer.setRenderTarget(hi); renderer.clear(true, true, true); renderer.render(scene, camera);
    renderer.setRenderTarget(lo); renderer.render(S.down, cam);
    renderer.setRenderTarget(art); renderer.render(S.post, cam);
    renderer.setRenderTarget(null); renderer.render(S.up, cam);
  }
  return { render, hi, lo, art, uniforms: post.uniforms, artW, artH, k: outW / artW };
}
