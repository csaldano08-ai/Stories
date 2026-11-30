// finish.js — the image chain shared by every shot: scenes render into multisampled HDR targets at a supersampled size,
// get composited (dissolves, masked wipes, match cuts) and finished in one pass: box downsample (anti-aliasing),
// depth of field from a focus distance (rack focus), a restrained grade (no VHS, no glitch), a soft vignette and a very
// light grain (0.03, never on type: type is drawn afterwards on the overlay canvas).
import * as THREE from 'three';

const FSQ = new THREE.BufferGeometry(); FSQ.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const VS = `varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const quad = m => { const s = new THREE.Scene(), q = new THREE.Mesh(FSQ, m); q.frustumCulled = false; s.add(q); return s; };

export function makeFinish(renderer, { W, H, ss = 1.5, samples = 4 }) {
  const w = Math.round(W * ss), h = Math.round(H * ss);
  const mk = () => { const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthBuffer: true, stencilBuffer: true }); t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type); t.depthTexture.format = THREE.DepthStencilFormat; return t; };
  const A = mk(), B = mk(), out = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const U = { tA: { value: A.texture }, tB: { value: B.texture }, dA: { value: A.depthTexture }, blend: { value: 0 }, mode: { value: 0 }, res: { value: new THREE.Vector2(w, h) },
    focus: { value: 20 }, aperture: { value: 0 }, near: { value: .1 }, far: { value: 5000 }, vign: { value: .32 }, grain: { value: .03 }, frame: { value: 0 }, lift: { value: new THREE.Vector3(0, 0, 0) },
    maskC: { value: new THREE.Vector2(.5, .5) }, maskR: { value: 0 }, ss: { value: ss } };
  const comp = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: `#include <packing>
    uniform sampler2D tA, tB, dA; uniform float blend, mode, focus, aperture, near, far, vign, grain, frame, maskR, ss; uniform vec2 res, maskC; uniform vec3 lift; varying vec2 vUv;
    float lin(float z){ return -perspectiveDepthToViewZ(z, near, far); }
    vec3 sampleA(vec2 uv){ // box-filter the supersampled image + gather blur by circle of confusion (rack focus)
      float z = lin(texture2D(dA, uv).x), coc = aperture * abs(z - focus) / max(z, .001) * res.y;
      coc = clamp(coc, 0., 14.); vec3 s = vec3(0.); float n = 0.;
      for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 12.) * max(coc, ss * .5); vec2 o = vec2(cos(a), sin(a)) * r / res; s += texture2D(tA, uv + o).rgb; n += 1.; }
      return s / n; }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + frame * .618) * 43758.5453); }
    void main(){
      vec3 a = sampleA(vUv), b = texture2D(tB, vUv).rgb, c = a;
      if (mode < .5) c = mix(a, b, blend);                                                   // dissolve
      else if (mode < 1.5) { float d = distance(vUv * vec2(res.x / res.y, 1.), maskC * vec2(res.x / res.y, 1.)); c = mix(b, a, smoothstep(maskR, maskR + .02, d)); }   // iris / object mask: B inside the circle
      else { c = mix(b, a, smoothstep(blend - .08, blend + .08, 1. - vUv.y)); }               // vertical wipe (fog front): A at blend 0, B at blend 1
      c += lift; float v = distance(vUv, vec2(.5)); c *= 1. - vign * smoothstep(.35, .85, v);
      c += (h(gl_FragCoord.xy) - .5) * grain;
      gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
    }` });
  const S = quad(comp), cam = new THREE.Camera();
  return { A, B, U, size: [w, h],
    renderScene(scene, camera, target) { renderer.setRenderTarget(target); renderer.clear(true, true, true); renderer.render(scene, camera); },
    present() { renderer.setRenderTarget(null); renderer.render(S, cam); U.frame.value++; } };
}
