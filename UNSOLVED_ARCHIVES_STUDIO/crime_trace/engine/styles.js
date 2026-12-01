// styles.js — the five CRIME TRACE lab variants. Each style is a different TECHNIQUE, not a recolour:
//  A RETRO CRIME 3D   — low tessellation (lod .55), detail PAINTED in a nearest-filtered atlas, per-VERTEX (Gouraud)
//                       lighting, no shadow maps (blob shadows), rendered at 1/3 resolution with 15-bit colour + ordered
//                       dither, then upscaled: the PS2 pipeline.
//  B SILENT FIGURES   — smooth tessellation (lod 1.25), modelled lapels/tie, ivory featureless faces, physically based
//                       matte shading, soft PCF shadows + ground-truth ambient occlusion (GTAO), filmic tone mapping.
//  C GRAPHIC NOVEL    — cel shading (3 hard bands, coloured shadow), thick inverted-hull outlines on smoothed normals,
//                       screen-space depth/normal edge lines on the sets, halftone dots in the shadow band, no tone map.
//  D ANIMATED ARCHIVES— 2.5D: the same skeleton drives flat illustrated cut-out parts (ink + paper grain, drawn per
//                       view) inside lit 3D sets (puppet.js).
//  E CRIME TRACE 3D   — smooth model with modelled details, soft 3-band graphic shading with petrol-tinted shadows,
//                       rim light, thin silhouette outlines, matte atlas fabric, cinematic petrol/grey palette, red only
//                       for evidence (the custom mix).
import * as THREE from 'three';
import { buildCharacter, skin } from './body.js';
import { atlasTexture } from './atlas.js';
import { makePuppet } from './puppet.js';

export const STYLE_INFO = {
  A: { name: 'A — RETRO CRIME 3D', tagline: 'low-poly · atlas dipinto · luce per vertice · 1/3 risoluzione + dither', lod: .55, details: false },
  B: { name: 'B — SILENT FIGURES', tagline: 'modellazione liscia · volti avorio senza tratti · PBR opaco · ombre morbide + GTAO', lod: 1.25, details: true },
  C: { name: 'C — CRIME GRAPHIC NOVEL', tagline: 'cel shading a 3 bande · contorni a scafo invertito · linee su profondità/normali · retino', lod: 1, details: true },
  D: { name: 'D — ANIMATED CRIME ARCHIVES', tagline: 'figure articolate 2.5D illustrate · stesso scheletro · set 3D', lod: 1, details: true },
  E: { name: 'E — CRIME TRACE 3D', tagline: 'modello liscio · 3 bande morbide con ombre petrolio · rim · contorno sottile · rosso solo per le prove', lod: 1, details: true },
};

// ——— shading building blocks ———
function gradientMap(stops, soft = false) { stops = [0, 0, 0, 0, ...stops]; const d = new Uint8Array(stops.length * 4);   // first half = surfaces facing away from the light (dot < 0): unlit
  stops.forEach((v, i) => { d.set([v, v, v, 255], i * 4); }); const t = new THREE.DataTexture(d, stops.length, 1); t.magFilter = t.minFilter = soft ? THREE.LinearFilter : THREE.NearestFilter; t.needsUpdate = true; return t; }
// toon material with a coloured shadow tint and an optional rim (onBeforeCompile on MeshToonMaterial)
export function toonMaterial({ map = null, color = '#ffffff', bands = [70, 160, 255], shadowTint = '#a9bcc4', rim = 0, rimColor = '#d9e2e4', halftone = 0, soft = false } = {}) {
  const m = new THREE.MeshToonMaterial({ map, color, gradientMap: gradientMap(bands, soft) });
  m.userData.u = { uTint: { value: new THREE.Color(shadowTint) }, uRim: { value: rim }, uRimC: { value: new THREE.Color(rimColor) }, uHalf: { value: halftone } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, m.userData.u);
    sh.fragmentShader = 'uniform vec3 uTint; uniform float uRim; uniform vec3 uRimC; uniform float uHalf;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { vec3 base = diffuseColor.rgb; float lum = dot(outgoingLight, vec3(.299,.587,.114)), bl = dot(base, vec3(.299,.587,.114)) + 1e-3;
        float k = clamp(lum / bl, 0., 1.4);                                   // lit fraction of the albedo
        vec3 shadowCol = base * uTint;                                         // shadows are a tinted fraction of the albedo, never grey/black
        outgoingLight = mix(shadowCol, outgoingLight, smoothstep(.0, .75, k));
        if (uHalf > 0.) { vec2 q = gl_FragCoord.xy / uHalf; float d = length(fract(q) - .5); float shade = 1. - smoothstep(.15, .55, k); outgoingLight *= 1. - .35 * step(d, .32 * shade + .0) * step(.05, shade); }
        float fres = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.);
        outgoingLight += uRimC * uRim * smoothstep(.62, .75, fres) * .5 * clamp(bl * 3., .25, 1.); }
      #include <opaque_fragment>`); };
  return m;
}
// inverted-hull outline for skinned or static meshes: pushes vertices along the (smoothed) normal by `width` metres
export function outlineMaterial(width, color = '#101418', skinning = true) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }); m.userData.w = { uW: { value: width } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, m.userData.w); sh.vertexShader = 'uniform float uW;\n' + sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
    #if defined( USE_SKINNING ) || defined( USE_ENVMAP )
      transformed += normalize(objectNormal) * uW;
    #else
      transformed += normalize(normal) * uW;
    #endif`); };
  if (!skinning) m.defines = { USE_ENVMAP_FAKE: '' };
  return m;
}
// normals averaged over vertices sharing a position (UV seams, poles) → no shading seams, no outline cracks
export function smoothNormals(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, map = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`; let e = map.get(k); if (!e) map.set(k, e = { v: new THREE.Vector3(), ids: [] }); e.v.x += n.getX(i); e.v.y += n.getY(i); e.v.z += n.getZ(i); e.ids.push(i); }
  for (const { v, ids } of map.values()) { v.normalize(); for (const i of ids) n.setXYZ(i, v.x, v.y, v.z); } n.needsUpdate = true; return geo;
}
// per-vertex (Gouraud) lambert for the PS2 look: lighting computed in the vertex shader, texture in the fragment
export function gouraudMaterial(map = null) {
  return new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog, { map: { value: null }, uAmb: { value: new THREE.Color('#8e9aa2') } }]), lights: true, fog: true,
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      #include <fog_pars_vertex>
      #include <lights_pars_begin>
      varying vec2 vUv; varying vec3 vLit; uniform vec3 uAmb;
      void main(){ vUv = uv;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vec3 n = normalize(normalMatrix * objectNormal); vLit = uAmb;
        #if NUM_DIR_LIGHTS > 0
        for (int i = 0; i < NUM_DIR_LIGHTS; i++) vLit += directionalLights[i].color * max(dot(n, directionalLights[i].direction), 0.);
        #endif
        #if NUM_POINT_LIGHTS > 0
        for (int i = 0; i < NUM_POINT_LIGHTS; i++) { vec3 L = pointLights[i].position - mvPosition.xyz; float d = length(L); vLit += pointLights[i].color * max(dot(n, L / d), 0.) * clamp(1. - d / max(pointLights[i].distance, 1e-3), 0., 1.); }
        #endif
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `#include <common>
      #include <fog_pars_fragment>
      uniform sampler2D map; varying vec2 vUv; varying vec3 vLit;
      void main(){ vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb * vLit, 1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` , });
}
export function gouraud(map) { const m = gouraudMaterial(); m.uniforms.map.value = map; return m; }

export async function makeStyle(id, { W, H, sheet = false } = {}) {
  const info = STYLE_INFO[id], renderer = new THREE.WebGLRenderer({ antialias: id !== 'A', preserveDrawingBuffer: true, stencil: false });
  renderer.setPixelRatio(1); renderer.setSize(W, H); document.getElementById('stage').appendChild(renderer.domElement);
  renderer.shadowMap.enabled = id === 'B' || id === 'C' || id === 'E'; renderer.shadowMap.type = id === 'C' ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = id === 'B' ? THREE.AgXToneMapping : THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const atlas = id === 'D' ? null : atlasTexture(id, ['detective', 'clerk']);
  // one shared material for the whole cast (+ one outline material)
  let charMat, outline = null;
  if (id === 'A') { charMat = gouraudMaterial(atlas); charMat.uniforms.map.value = atlas; }
  else if (id === 'B') charMat = new THREE.MeshStandardMaterial({ map: atlas, roughness: .86, metalness: 0 });
  else if (id === 'C') { charMat = toonMaterial({ map: atlas, bands: [40, 40, 255, 255], shadowTint: '#b4b6cc', rim: 0, halftone: 5 }); outline = outlineMaterial(.0065); }
  else if (id === 'E') { charMat = toonMaterial({ map: atlas, bands: [20, 110, 200, 240, 255], shadowTint: '#b4c7cd', rim: .35, rimColor: '#c9d6d8', soft: true }); outline = outlineMaterial(.0028, '#0e1519'); }
  const S = { id, ...info, renderer, atlas, charMat, sheetBg: new THREE.Color(id === 'A' ? '#3a4248' : id === 'C' ? '#e6e0d2' : id === 'D' ? '#d9d0bd' : '#2b3136'), inkCol: id === 'C' || id === 'D' ? '#1a1d20' : '#e9e4d8' };
  // a small studio for sheets
  const studio = new THREE.Scene(); S.studio = studio;
  const LV = { A: [1.0, 2.2], B: [.9, 2.6], C: [.5, 1.7], D: [.9, 1.6], E: [.85, 2.1] }[id], hemi = new THREE.HemisphereLight('#c9d3d6', '#2b3136', LV[0]), key = new THREE.DirectionalLight('#fff1de', LV[1]); key.position.set(2.2, 3.4, 3); key.castShadow = renderer.shadowMap.enabled;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 2.2, bottom: -.3, near: .1, far: 12 }); key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  const rimL = new THREE.DirectionalLight('#9fb6bd', id === 'A' ? .5 : 1.0); rimL.position.set(-2.5, 2.2, -3);
  studio.add(hemi, key, key.target, rimL);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshStandardMaterial({ color: S.sheetBg.clone().multiplyScalar(.82), roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; if (id !== 'A') studio.add(floor);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 20); S.cam = cam;
  // characters
  S.character = (outfit, slot) => { const ch = buildCharacter({ outfit, slot, lod: info.lod, details: info.details });
    if (id === 'D') { ch.puppet = makePuppet(ch, null); ch.label = { detective: 'DETECTIVE (uomo, 1.78 m)', clerk: 'IMPIEGATA (donna, 1.66 m)' }[outfit]; ch.bones = ch.rig.list.length; ch.stat = `15 carte articolate (30 tri) · 9 disegni × 3 viste · ${ch.rig.list.length} ossa condivise`; ch.setYaw = y => { ch.rig.root.rotation.y = y; ch.rig.root.updateMatrixWorld(true); }; return ch; }
    smoothNormals(ch.geo); skin(ch, charMat);
    if (outline) { const og = ch.geo.clone(); const om = new THREE.SkinnedMesh(og, outline); om.bind(ch.rig.skeleton); om.frustumCulled = false; ch.mesh.add(om); ch.outlineMesh = om; }
    if (id === 'A') { const blob = new THREE.Mesh(new THREE.CircleGeometry(.32, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .35, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = .003; ch.rig.root.add(blob); }
    ch.label = { detective: 'DETECTIVE (uomo, 1.78 m)', clerk: 'IMPIEGATA (donna, 1.66 m)' }[outfit] || outfit; ch.bones = ch.rig.list.length; ch.materials = outline ? '1 + contorno' : 1;
    ch.setYaw = y => { ch.rig.root.rotation.y = y; ch.rig.root.updateMatrixWorld(true); };
    return ch; };
  S.setWire = (ch, on) => { if (!ch.mesh) return; if (on) { ch._m = ch._m || ch.mesh.material; ch.mesh.material = S.wireMat || (S.wireMat = new THREE.MeshBasicMaterial({ color: id === 'C' || id === 'D' ? '#2a2e33' : '#cfd8da', wireframe: true })); if (ch.outlineMesh) ch.outlineMesh.visible = false; }
    else if (ch._m) { ch.mesh.material = ch._m; if (ch.outlineMesh) ch.outlineMesh.visible = true; } };
  // A: render small then upscale (nearest) with 15-bit colour + ordered dither
  let lowRT = null, quad = null;
  if (id === 'A') { quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null }, res: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D t; uniform vec2 res; varying vec2 vUv; float bayer(vec2 p){ int x = int(mod(p.x, 4.)), y = int(mod(p.y, 4.)); int i = x + y * 4;
        float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.; for (int k=0;k<16;k++) if (k==i) return m[k]/16.; return 0.; }
        void main(){ vec2 px = floor(vUv * res); vec3 c = texture2D(t, (px + .5) / res).rgb; c = floor(c * 31. + bayer(px)) / 31.; gl_FragColor = vec4(c, 1.); }` }));
    quad.frustumCulled = false; S.quadScene = new THREE.Scene(); S.quadScene.add(quad); S.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
  S.present = (scene, camera, rect = null) => {   // the style's final image of (scene, camera) into rect (or full frame)
    if (id !== 'A') { if (rect) { renderer.setViewport(rect.x, rect.y, rect.w, rect.h); renderer.setScissor(rect.x, rect.y, rect.w, rect.h); } renderer.render(scene, camera); return; }
    const w = Math.round((rect ? rect.w : W) / 3), h = Math.round((rect ? rect.h : H) / 3);
    if (!lowRT || lowRT.width !== w || lowRT.height !== h) { lowRT && lowRT.dispose(); lowRT = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); lowRT.texture.colorSpace = THREE.SRGBColorSpace; }
    const sc = renderer.getScissorTest(); renderer.setScissorTest(false); renderer.setRenderTarget(lowRT); renderer.setClearColor(scene.background || S.sheetBg, 1); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.setScissorTest(sc);
    quad.material.uniforms.t.value = lowRT.texture; quad.material.uniforms.res.value.set(w, h);
    if (rect) { renderer.setViewport(rect.x, rect.y, rect.w, rect.h); renderer.setScissor(rect.x, rect.y, rect.w, rect.h); } renderer.render(S.quadScene, S.quadCam); };
  S.renderView = (rect, ch, yaw) => { studio.add(ch.rig.root); if (ch.puppet) studio.add(ch.puppet.root); const asp = rect.w / rect.h, hh = 1.05; cam.left = -hh * asp; cam.right = hh * asp; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
    cam.position.set(0, .92, 6); cam.lookAt(0, .92, 0); cam.updateMatrixWorld(); key.position.set(2.2, 3.4, 3); if (ch.puppet) ch.puppet.update(cam, 0); S.present(studio, cam, rect); studio.remove(ch.rig.root); if (ch.puppet) studio.remove(ch.puppet.root); };
  return S;
}
