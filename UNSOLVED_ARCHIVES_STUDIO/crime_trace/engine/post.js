// post.js — CRIME TRACE image pipeline, shared by all styles:
//  scene → (A: 1/3-res target | others: MSAA HalfFloat target [+ GTAO for B]) → FINAL grade → screen.
// FINAL carries the channel signature: TRACE FREEZE (desaturation of everything that is not evidence, evidence turned
// red with a thin red halo from an evidence MASK rendered at half resolution), vignette, light grain, and for A the
// 15-bit colour + 4×4 ordered dither. The evidence mask is a second render of the same scene with every material
// swapped for black / white, so occlusion is exact (evidence behind a wall stays hidden).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

const FINAL = {
  uniforms: { tDiffuse: { value: null }, tMask: { value: null }, uFreeze: { value: 0 }, uRed: { value: new THREE.Color('#c23b2e') }, uVign: { value: .3 }, uGrain: { value: .02 }, uFrame: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) }, uPix: { value: 0 }, uMaskOn: { value: 0 }, uLift: { value: new THREE.Vector3() }, uSat: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse, tMask; uniform float uFreeze, uVign, uGrain, uFrame, uPix, uMaskOn, uSat; uniform vec3 uRed, uLift; uniform vec2 uRes; varying vec2 vUv;
    float bayer(vec2 p){ vec2 q = mod(p, 4.); float m = mod(q.x + q.y * 4., 16.); int i = int(m);
      float v[16]; v[0]=0.;v[1]=8.;v[2]=2.;v[3]=10.;v[4]=12.;v[5]=4.;v[6]=14.;v[7]=6.;v[8]=3.;v[9]=11.;v[10]=1.;v[11]=9.;v[12]=15.;v[13]=7.;v[14]=13.;v[15]=5.;
      for (int k = 0; k < 16; k++) if (k == i) return v[k] / 16.; return 0.; }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uFrame * .618) * 43758.5453); }
    void main(){
      vec2 uv = vUv; if (uPix > 0.) uv = (floor(vUv * uRes) + .5) / uRes;
      vec3 c = texture2D(tDiffuse, uv).rgb; float lum = dot(c, vec3(.2126, .7152, .0722));
      c = mix(vec3(lum), c, uSat) + uLift;
      float m = 0., halo = 0.;
      if (uMaskOn > 0.) { vec2 px = 1. / uRes * 2.; m = texture2D(tMask, vUv).r; float mx = m;
        for (int k = 0; k < 8; k++) { float a = float(k) * .785398; mx = max(mx, texture2D(tMask, vUv + vec2(cos(a), sin(a)) * px * 1.6).r); }
        halo = clamp(mx - m, 0., 1.); }
      // TRACE FREEZE: the world loses its colour, the evidence turns red, a thin red halo outlines it
      vec3 grey = vec3(lum) * vec3(.94, 1., 1.05) * .92;
      c = mix(c, grey, uFreeze * (1. - m));
      vec3 redC = uRed * (lum * 1.6 + .06);
      c = mix(c, redC, uFreeze * m * .88); c = mix(c, uRed * .95, uFreeze * halo * .9);
      float v = distance(vUv, vec2(.5)); c *= 1. - uVign * smoothstep(.38, .9, v);
      c += (h(gl_FragCoord.xy) - .5) * uGrain;
      if (uPix > 0.) { vec2 p = floor(vUv * uRes); c = floor(c * 31. + bayer(p)) / 31.; }
      gl_FragColor = vec4(c, 1.);
    }` };

export function makePipeline(S, scene, camera, { W, H } = {}) {
  const r = S.renderer, A = S.id === 'A', scale = A ? 1 / 3 : 1, w = Math.round(W * scale), h = Math.round(H * scale);
  const maskRT = new THREE.WebGLRenderTarget(Math.round(W / 2), Math.round(H / 2)); const black = new THREE.MeshBasicMaterial({ color: '#000' }), white = new THREE.MeshBasicMaterial({ color: '#fff' });
  const evidence = new Set();
  const fin = new ShaderPass(FINAL); const U = fin.uniforms; U.tMask.value = maskRT.texture; U.uRes.value.set(w, h); U.uPix.value = A ? 1 : 0;
  U.uVign.value = { A: .22, B: .28, C: .0, D: .18, E: .32 }[S.id]; U.uGrain.value = { A: 0, B: .015, C: 0, D: .03, E: .02 }[S.id];
  let composer;
  if (A) { const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType }); composer = new EffectComposer(r, rt); composer.setPixelRatio(1); composer.setSize(w, h); }
  else { const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); composer = new EffectComposer(r, rt); composer.setPixelRatio(1); composer.setSize(W, H); }
  composer.addPass(new RenderPass(scene, camera));
  if (S.id === 'B') { const ao = new GTAOPass(scene, camera, W, H); ao.updateGtaoMaterial({ radius: .45, distanceExponent: 1.5, thickness: 1, scale: 1.2, samples: 12 }); ao.blendIntensity = .9; composer.addPass(ao); }
  composer.addPass(fin); composer.addPass(new OutputPass());
  function renderMask() { const saved = []; scene.traverse(o => { if (o.isMesh || o.isSkinnedMesh || o.isPoints) { saved.push([o, o.material]); o.material = evidence.has(o) ? white : black; } });
    const bg = scene.background, fog = scene.fog; scene.background = new THREE.Color('#000'); scene.fog = null; r.setRenderTarget(maskRT); r.setClearColor('#000', 1); r.clear(); r.render(scene, camera); r.setRenderTarget(null);
    scene.background = bg; scene.fog = fog; for (const [o, m] of saved) o.material = m; }
  let frame = 0;
  return {
    composer, uniforms: U, markEvidence(obj) { obj.traverse(o => { if (o.isMesh) evidence.add(o); }); },
    render({ freeze = 0 } = {}) { U.uFreeze.value = freeze; U.uMaskOn.value = freeze > 0 ? 1 : 0; U.uFrame.value = frame++;
      if (freeze > 0) renderMask();
      r.setViewport(0, 0, W, H); composer.render(); },
  };
}
