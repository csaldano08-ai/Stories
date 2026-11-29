// island.js — a small island rebuilt from its real coastline (OSM via geoBoundaries) in the local metric frame.
// What is measured: the coastline (and districts). What is reconstructed (declared on screen): the relief (a profile
// from published descriptions: fringing reef flat, narrow coastal belt, escarpment, raised central plateau), the land
// cover, the mining front over time, pinnacle fields, trees and houses. Heights are exaggerated ×VE (stated).
// One time-like uniform drives the story: `mined` (0 … 1 of the island's documented mining history).
import * as THREE from 'three';
import { fbm, vnoise, rng, smooth, clamp, lerp } from './noise.js';
import { localKm } from './geo.js';

export function makeIsland(data, opts = {}) {
  const O = Object.assign({ halfW: 4.2, n: 336, VE: 3, lagoon: [166.9208, -0.5333], mineStart: [166.913, -0.532],
    runway: { c: [166.9175, -0.5468], len: 2.15, w: 0.045, hdg: 118 }, reef: .2, belt: .17, seed: 7, keep: [] }, opts);
  const { coast } = data; const lon0 = data.origin.lon, lat0 = data.origin.lat;
  const L = (lon, lat) => localKm(lon, lat, lon0, lat0);
  const N = O.n, H = O.halfW, step = 2 * H / (N - 1);
  // ---- signed distance to the coast (km, + inland) on the grid
  const segs = []; for (let i = 0; i < coast.length - 1; i++) segs.push([coast[i], coast[i + 1]]);
  const inside = (x, z) => { let c = false; for (const [a, b] of segs) { if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const segDist = (x, z) => { let m = 1e9; for (const [a, b] of segs) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); const ex = a[0] + t * dx - x, ez = a[1] + t * dz - z; m = Math.min(m, ex * ex + ez * ez); } return Math.sqrt(m); };
  const sd = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -H + i * step, z = -H + j * step; const d = segDist(x, z); sd[j * N + i] = inside(x, z) ? d : -d; }
  const sdAt = (x, z) => {   // bilinear
    const fi = clamp((x + H) / step, 0, N - 1.001), fj = clamp((z + H) / step, 0, N - 1.001), i = fi | 0, j = fj | 0, u = fi - i, v = fj - j;
    return lerp(lerp(sd[j * N + i], sd[j * N + i + 1], u), lerp(sd[(j + 1) * N + i], sd[(j + 1) * N + i + 1], u), v);
  };
  const [lgx, lgz] = L(...O.lagoon), [msx, msz] = L(...O.mineStart);
  const beltW = (x, z) => O.belt + .09 * (fbm(x * 1.3 + 3, z * 1.3, 3, O.seed) - .5) * 2;
  // ---- relief in metres (before exaggeration)
  function heightM(x, z) {
    const d = sdAt(x, z);
    if (d < 0) { const r = O.reef + .05 * (vnoise(x * 4, z * 4, 3) - .5); return d > -r ? -.5 + .4 * d / r : -.9 - Math.min(900, (-d - r) * 1500); }
    const w = beltW(x, z);
    let h = .6 + 3.6 * smooth(0, w, d);
    const esc = smooth(w + .02, w + .16, d);
    const plateau = 22 + 26 * fbm(x * .55 + 1, z * .55 - 2, 4, O.seed + 5) + 10 * smooth(.6, 1.6, d);
    h += esc * plateau;
    const lr = Math.hypot(x - lgx, z - lgz);   // Buada Lagoon: a depression in the plateau with a small lake
    h = lerp(h, 3 + 30 * smooth(.12, .55, lr), 1 - smooth(.35, .6, lr));
    return h;
  }
  const hk = (x, z) => heightM(x, z) * O.VE / 1000;   // world y (km)
  // ---- the mining order: when (0…1 of the history) each plateau cell is mined; >1 = never (kept land)
  const plateauW = (x, z) => smooth(beltW(x, z) * .8, beltW(x, z) * .8 + .05, sdAt(x, z));
  function mineAge(x, z) {
    const pw = plateauW(x, z); if (pw < .5) return 2;
    const lr = Math.hypot(x - lgx, z - lgz); if (lr < .26) return 2;
    for (const k of O.keep) if (Math.hypot(x - k[0], z - k[1]) < k[2]) return 2;
    const dist = Math.hypot(x - msx, (z - msz) * 1.1);
    const a = dist / 4.2 + .22 * (fbm(x * 1.7, z * 1.7, 4, 11) - .5);
    return clamp(a, 0, 1.0);
  }
  // ---- textures: albedo (land cover before mining), mined albedo, mineAge, height for the sea
  const TS = 2048, TM = 1024;
  const can = document.createElement('canvas'); can.width = can.height = TS; const cx = can.getContext('2d');
  const img = cx.createImageData(TS, TS); const A = img.data;
  const can2 = document.createElement('canvas'); can2.width = can2.height = TS; const cx2 = can2.getContext('2d');
  const img2 = cx2.createImageData(TS, TS); const B = img2.data;
  const ageData = new Uint8Array(TM * TM * 4);
  const hData = new Float32Array(TM * TM);
  const C = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  const forest = C(0x2f6b3a), forest2 = C(0x4f8a45), belt = C(0x7fa35a), sand = C(0xe9dcb8), reefC = C(0xd8e6d2), town = C(0xb9b2a2);
  const lime = C(0xd9d2c2), lime2 = C(0xb7ab98), phos = C(0x9c8466), lake = C(0x3f7f86);
  const rw = O.runway; const [rcx, rcz] = L(...rw.c); const ra = (90 - rw.hdg) * Math.PI / 180; const rdx = Math.cos(ra), rdz = -Math.sin(ra);
  const onRunway = (x, z) => { const px = x - rcx, pz = z - rcz; const a = px * rdx + pz * rdz, b = -px * rdz + pz * rdx; return Math.abs(a) < rw.len / 2 && Math.abs(b) < rw.w / 2; };
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const x = -H + (i + .5) / TS * 2 * H, z = -H + (j + .5) / TS * 2 * H, d = sdAt(x, z), o = (j * TS + i) * 4;
    let c, m;
    const n1 = fbm(x * 9, z * 9, 4, 2), n2 = vnoise(x * 60, z * 60, 4);
    if (d < 0) { c = d > -O.reef ? reefC.map((v, k) => v - 25 * n1) : [40, 70, 80]; m = c; }
    else {
      const w = beltW(x, z);
      if (d < .025) c = sand;
      else if (d < w + .1) {   // coastal belt: palms, gardens, houses (light speckle), the ring road
        const t = n2 > .78 ? town : belt; c = t.map((v, k) => v * (.85 + .3 * n1));
        if (Math.abs(d - w * .55) < .006) c = [88, 84, 78];
      } else c = (n1 > .55 ? forest2 : forest).map(v => v * (.8 + .4 * n2));
      const lr = Math.hypot(x - lgx, z - lgz); if (lr < .13 + .02 * n1) c = lake;
      if (onRunway(x, z)) c = [70, 70, 72];
      // mined look: grey-white limestone pinnacles, pale phosphate-stained pits between them
      const pin = vnoise(x * 140, z * 140, 9);
      m = (pin > .62 ? lime : pin > .35 ? lime2 : phos).map(v => v * (.84 + .3 * n1));
      const scrub = fbm(x * 3.1 + 7, z * 3.1, 4, 21); if (scrub > .58) m = [96, 120, 70].map((v, k) => lerp(m[k], v * (.8 + .4 * n2), smooth(.58, .7, scrub)));
      const pit = fbm(x * 7 + 3, z * 7 - 1, 3, 31); if (pit < .3) m = m.map(v => v * .78);
    }
    A[o] = c[0]; A[o + 1] = c[1]; A[o + 2] = c[2]; A[o + 3] = 255; B[o] = m[0]; B[o + 1] = m[1]; B[o + 2] = m[2]; B[o + 3] = 255;
  }
  cx.putImageData(img, 0, 0); cx2.putImageData(img2, 0, 0);
  for (let j = 0; j < TM; j++) for (let i = 0; i < TM; i++) {
    const x = -H + (i + .5) / TM * 2 * H, z = -H + (j + .5) / TM * 2 * H, o = j * TM + i;
    const a = mineAge(x, z); ageData[o * 4] = Math.round(Math.min(a, 1.99) / 2 * 255); ageData[o * 4 + 3] = 255;
    hData[o] = heightM(x, z);
  }
  const albedo = new THREE.CanvasTexture(can); albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = 8;
  const minedTex = new THREE.CanvasTexture(can2); minedTex.colorSpace = THREE.SRGBColorSpace; minedTex.anisotropy = 8;
  const ageTex = new THREE.DataTexture(ageData, TM, TM, THREE.RGBAFormat); ageTex.needsUpdate = true; ageTex.magFilter = THREE.LinearFilter; ageTex.minFilter = THREE.LinearFilter;
  const heightTex = new THREE.DataTexture(hData, TM, TM, THREE.RedFormat, THREE.FloatType); heightTex.needsUpdate = true; heightTex.magFilter = THREE.LinearFilter; heightTex.minFilter = THREE.LinearFilter;
  // ---- terrain mesh (only land + the reef slope; the deep sea floor is the sea shader's job)
  const geo = new THREE.PlaneGeometry(2 * H, 2 * H, N - 1, N - 1); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position;
  for (let k = 0; k < P.count; k++) { const x = P.getX(k), z = P.getZ(k); P.setY(k, Math.max(hk(x, z), -.08)); }
  geo.computeVertexNormals();
  const uni = { mined: { value: 0 }, minedMap: { value: minedTex }, ageMap: { value: ageTex }, dry: { value: 0 }, halfW: { value: H } };
  const mat = new THREE.MeshStandardMaterial({ map: albedo, roughness: .95, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vIsl;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvIsl = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float mined; uniform sampler2D minedMap; uniform sampler2D ageMap; uniform float dry; uniform float halfW; varying vec2 vIsl;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 u = (vIsl + halfW) / (2.*halfW);
        float age = texture2D(ageMap, u).r * 2.;
        float m = smoothstep(age - .006, age + .006, mined);   // a crisp but anti-aliased mining front
        vec4 mc = texture2D(minedMap, vMapUv);
        diffuseColor.rgb = mix(diffuseColor.rgb, mc.rgb, m);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.05, .98, .88), dry); }`);
  };
  mat.userData.uni = uni;
  const terrain = new THREE.Mesh(geo, mat); terrain.receiveShadow = true; terrain.castShadow = true;
  const group = new THREE.Group(); group.add(terrain);
  // ---- instanced pinnacles, trees, palms, houses
  const R0 = rng(O.seed);
  const dummy = new THREE.Object3D();
  const sample = (count, accept) => { const out = []; let tries = 0; while (out.length < count && tries++ < count * 60) { const x = (R0() * 2 - 1) * H, z = (R0() * 2 - 1) * H; const v = accept(x, z); if (v) out.push([x, z, v]); } return out; };
  const pinPts = sample(16000, (x, z) => { const a = mineAge(x, z); return a <= 1 ? a + 1e-3 : 0; });
  const pinGeo = new THREE.ConeGeometry(1, 1, 5, 1); pinGeo.translate(0, .5, 0);
  const pins = new THREE.InstancedMesh(pinGeo, new THREE.MeshStandardMaterial({ color: 0xd8cfbd, roughness: .9, flatShading: true }), pinPts.length);
  pins.castShadow = true; pins.receiveShadow = true;
  const palmPts = sample(1600, (x, z) => { const d = sdAt(x, z); return d > .03 && d < beltW(x, z) + .05 && !onRunway(x, z) && vnoise(x * 30, z * 30, 5) < .62 ? 1 : 0; });
  const treePts = sample(9000, (x, z) => { const a = mineAge(x, z); const d = sdAt(x, z); return d > beltW(x, z) + .08 && Math.hypot(x - lgx, z - lgz) > .16 ? (a <= 1 ? a + 1e-3 : 5) : 0; });
  const housePts = sample(700, (x, z) => { const d = sdAt(x, z), w = beltW(x, z); return d > .04 && d < w * .78 && Math.abs(d - w * .55) > .02 && !onRunway(x, z) && vnoise(x * 6, z * 6, 8) > .45 ? 1 : 0; });
  const tGeo = new THREE.IcosahedronGeometry(1, 0);
  const trees = new THREE.InstancedMesh(tGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true }), treePts.length); trees.castShadow = true;
  const palmCrown = new THREE.ConeGeometry(1, .5, 7, 1, true); palmCrown.rotateX(Math.PI); palmCrown.translate(0, 1, 0);
  const palmTrunk = new THREE.CylinderGeometry(.06, .09, 1, 5); palmTrunk.translate(0, .5, 0);
  const palms = new THREE.InstancedMesh(palmCrown, new THREE.MeshStandardMaterial({ color: 0x5c9a3c, roughness: .85, flatShading: true, side: THREE.DoubleSide }), palmPts.length); palms.castShadow = true;
  const trunks = new THREE.InstancedMesh(palmTrunk, new THREE.MeshStandardMaterial({ color: 0x8a7258, roughness: .9, flatShading: true }), palmPts.length);
  const hGeo = new THREE.BoxGeometry(1, 1, 1); hGeo.translate(0, .5, 0);
  const houses = new THREE.InstancedMesh(hGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, flatShading: true }), housePts.length); houses.castShadow = true; houses.receiveShadow = true;
  const col = new THREE.Color();
  const tScale = []; treePts.forEach(([x, z], k) => { const s = (.0055 + .0045 * R0()); tScale.push(s); col.setHSL(.27 + .06 * R0(), .45, .22 + .1 * R0()); trees.setColorAt(k, col); });
  const hcol = [0xe8e2d4, 0xd9c9a8, 0xc9d8de, 0xe3b9a0, 0xf0ece0];
  housePts.forEach(([x, z], k) => { col.set(hcol[(R0() * hcol.length) | 0]); houses.setColorAt(k, col); });
  const palmS = palmPts.map(() => .007 + .003 * R0()), houseS = housePts.map(() => [.012 + .01 * R0(), .006 + .004 * R0(), .01 + .008 * R0(), R0() * Math.PI, R0()]);
  const pinS = pinPts.map(() => [.0035 + .003 * R0(), (.005 + .009 * R0()) * O.VE, R0() * 6]);
  group.add(pins, trees, palms, trunks, houses);
  // ---- update for a given history state
  let lastKey = '';
  function setState({ mined = 0, built = 1, regrow = null } = {}) {
    uni.mined.value = mined;
    const key = mined.toFixed(4) + '|' + built.toFixed(3) + '|' + (regrow ? regrow.p.toFixed(3) : '');
    if (key === lastKey) return; lastKey = key;
    pinPts.forEach(([x, z, a], k) => {
      const v = smooth(a - .01, a + .03, mined); const [s, h, r] = pinS[k];
      dummy.position.set(x, hk(x, z) - .004, z); dummy.rotation.set(0, r, 0); dummy.scale.set(s, Math.max(1e-5, h * v), s); dummy.updateMatrix(); pins.setMatrixAt(k, dummy.matrix);
    });
    treePts.forEach(([x, z, a], k) => {
      let v = a > 1 ? 1 : 1 - smooth(a - .02, a + .005, mined);
      if (regrow && a <= 1) { const rr = Math.hypot(x - regrow.x, z - regrow.z); if (rr < regrow.r) v = Math.max(v, .6 * regrow.p); }
      const s = tScale[k] * v; dummy.position.set(x, hk(x, z) + s * .6, z); dummy.rotation.set(0, k, 0); dummy.scale.set(s, s * 1.1, s); dummy.updateMatrix(); trees.setMatrixAt(k, dummy.matrix);
    });
    palmPts.forEach(([x, z], k) => {
      const s = palmS[k], y = hk(x, z);
      dummy.position.set(x, y + s * 2.2, z); dummy.rotation.set(0, k * 1.7, 0); dummy.scale.set(s * .9, s * .9, s * .9); dummy.updateMatrix(); palms.setMatrixAt(k, dummy.matrix);
      dummy.position.set(x, y, z); dummy.scale.set(s, s * 3, s); dummy.updateMatrix(); trunks.setMatrixAt(k, dummy.matrix);
    });
    housePts.forEach(([x, z], k) => {
      const [w, h, dd, r, ord] = houseS[k]; const v = smooth(ord - .05, ord + .05, built);
      dummy.position.set(x, hk(x, z) - .001, z); dummy.rotation.set(0, r, 0); dummy.scale.set(w, Math.max(1e-5, h * v), dd); dummy.updateMatrix(); houses.setMatrixAt(k, dummy.matrix);
    });
    for (const m of [pins, trees, palms, trunks, houses]) m.instanceMatrix.needsUpdate = true;
  }
  setState({});
  // plateau area share mined at full history (for the QA report: compare with the documented ~80 % of the island)
  let land = 0, minable = 0; for (let k = 0; k < TM * TM; k++) { if (hData[k] > 0) { land++; if (ageData[k * 4] < 128) minable++; } }
  return { group, terrain, setState, heightKm: hk, heightM, sdAt, mineAge, L, VE: O.VE, half: H, heightTex, uni, lagoon: [lgx, lgz], mineStart: [msx, msz],
    runway: { c: [rcx, rcz], dir: [rdx, rdz], len: rw.len }, beltW, stats: { minedShare: minable / land } };
}

// the sea: a large disc at sea level, coloured by real-ish depth from the island's height grid, with moving wave normals,
// sun glint, a foam line on the reef edge, and an altitude fade that hands over to the globe imagery.
export function makeSea(isl, { sun, radius = 90 } = {}) {
  const uni = { hTex: { value: isl.heightTex }, halfW: { value: isl.half }, time: { value: 0 }, sun: { value: sun.clone() }, fade: { value: 1 },
    deep: { value: new THREE.Color(0x0a2a47) }, mid: { value: new THREE.Color(0x14658a) }, shallow: { value: new THREE.Color(0x46c9c4) }, sky: { value: new THREE.Color(0xbfd9ea) }, R: { value: radius } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `uniform sampler2D hTex; uniform float halfW, time, fade, R; uniform vec3 sun, deep, mid, shallow, sky; varying vec3 vW;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      void main(){
        #include <logdepthbuf_fragment>
        vec2 u = (vW.xz + halfW)/(2.*halfW);
        float inBox = step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);
        float hm = mix(-1500., texture2D(hTex, u).r, inBox);
        float depth = max(0., -hm);
        float dist = length(vW - cameraPosition);
        vec3 c = mix(shallow, mid, smoothstep(.3, 6., depth));
        c = mix(c, deep, smoothstep(6., 120., depth));
        // waves: two scrolling noise layers → normal (fades with distance so it never shimmers)
        float k = 1. - smoothstep(1.5, 25., dist);
        vec2 p = vW.xz*90.;
        float e = .02;
        float n0 = vn(p + time*vec2(.6,.25)) + .5*vn(p*2.3 - time*vec2(.3,.7));
        float nx = vn(p + vec2(e*90.,0.) + time*vec2(.6,.25)) + .5*vn((p+vec2(e*90.,0.))*2.3 - time*vec2(.3,.7));
        float nz = vn(p + vec2(0.,e*90.) + time*vec2(.6,.25)) + .5*vn((p+vec2(0.,e*90.))*2.3 - time*vec2(.3,.7));
        vec3 N = normalize(vec3(-(nx-n0)*.6*k, 1., -(nz-n0)*.6*k));
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(1. - max(dot(N, V), 0.), 4.);
        c = mix(c, sky, fres*.55);
        vec3 Hh = normalize(sun + V); float sp = pow(max(dot(N, Hh), 0.), 180.) * .5;
        c += vec3(1., .95, .85)*sp*k;
        c *= .82 + .18*max(dot(N, sun), 0.);
        // foam where the reef flat meets the swell (depth .4–3 m), broken by noise
        float fo = smoothstep(.35, .7, depth) * (1. - smoothstep(1.2, 3.5, depth));
        fo *= smoothstep(.35, .75, vn(vW.xz*160. + time*.8));
        c = mix(c, vec3(.95,.97,.96), fo*.75*inBox);
        float edge = 1. - smoothstep(R*.7, R, length(vW.xz));
        gl_FragColor = vec4(c, fade*edge);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 128), mat); m.rotation.x = -Math.PI / 2; m.position.y = 0; m.renderOrder = 1;
  return { mesh: m, uni };
}
