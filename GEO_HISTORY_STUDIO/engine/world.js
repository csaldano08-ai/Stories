// world.js — the reusable geographic world: renderer, one metric frame, globe, island, sea, sun, sky, shadows.
// An episode creates one world, adds its own props, and drives the camera with geoCamera()/keys.
import * as THREE from 'three';
import { makeFrame, R } from './geo.js';
import { makeGlobe } from './globe.js';
import { makeIsland, makeSea } from './island.js';

export async function loadJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error('missing ' + u); return r.json(); }
export function loadTex(u) { return new Promise((res, rej) => new THREE.TextureLoader().load(u, res, undefined, () => rej(new Error('missing ' + u)))); }

export async function makeWorld({ base = './engine/data/', place = 'nauru.json', bbox, sunEcef, islandOpts = {}, W = 1080, Hh = 1920 }) {
  const [borders, isl, tex] = await Promise.all([loadJSON(base + 'world_borders.json'), loadJSON(base + place), loadTex(base + 'earth_bluemarble_4k.jpg')]);
  const F = makeFrame(isl.origin.lon, isl.origin.lat);
  const scene = new THREE.Scene();
  const globe = makeGlobe(F, { tex, borders, sunEcef, bbox, res: [W, Hh] });
  scene.add(globe.group);
  const island = makeIsland(isl, islandOpts);
  scene.add(island.group);
  const sea = makeSea(island, { sun: globe.sunLocal });
  scene.add(sea.mesh);
  // sky dome for low shots (fades out with height so the globe and stars take over)
  const skyU = { top: { value: new THREE.Color(0x6fa6d6) }, hor: { value: new THREE.Color(0xdcebf2) }, k: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, transparent: true,
    vertexShader: `varying vec3 vD;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){ vD = normalize(position); vec4 w = modelMatrix*vec4(position,1.); gl_Position = projectionMatrix*viewMatrix*w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `uniform vec3 top, hor; uniform float k; varying vec3 vD;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      void main(){
        #include <logdepthbuf_fragment>
        float e = clamp(vD.y, -0.1, 1.); vec3 c = mix(hor, top, pow(max(e,0.), .55));
        gl_FragColor = vec4(c, k);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -2; scene.add(sky);
  // light: one warm sun (direction = the globe's sun), a cool sky fill
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
  sun.position.copy(globe.sunLocal).multiplyScalar(30); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -4.5; sc.right = 4.5; sc.top = 4.5; sc.bottom = -4.5; sc.near = 1; sc.far = 80;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.004;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe3f5, 0x5a5040, 1.1); scene.add(hemi);
  return {
    scene, F, globe, island, sea, sky, skyU, sun, hemi,
    // shadow frustum follows the subject (tight frustum = sharp shadows, no acne); size in km
    shadowOn(cx, cz, size) {
      sun.target.position.set(cx, 0, cz); sun.position.copy(globe.sunLocal).multiplyScalar(30).add(sun.target.position);
      sc.left = -size; sc.right = size; sc.top = size; sc.bottom = -size; sc.updateProjectionMatrix();
      sun.shadow.bias = -0.00015 * size; sun.shadow.normalBias = 0.0012 * size;
    },
    update(cam, t) {
      const alt = globe.update(cam);
      sea.uni.time.value = t;
      sea.uni.fade.value = 1 - THREE.MathUtils.smoothstep(alt, 250, 900);
      skyU.k.value = 1 - THREE.MathUtils.smoothstep(alt, 40, 400);
      sky.position.copy(cam.position).setY(0);
      return alt;
    },
  };
}

export function makeRenderer(canvas, W, H, ss = 1) {
  const q = new URLSearchParams(location.search);
  const r = new THREE.WebGLRenderer({ canvas, antialias: q.get('aa') !== '0', logarithmicDepthBuffer: q.get('logd') !== '0', preserveDrawingBuffer: true });
  r.setPixelRatio(ss); r.setSize(W, H, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  return r;
}
export { THREE, R };
