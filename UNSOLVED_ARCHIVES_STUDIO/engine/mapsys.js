// mapsys.js — the permanent cartography system: a real-proportion Earth (sphere, km, from geo.js) painted with VECTOR
// coastlines (Natural Earth) rasterised into canvas textures at the resolution each zoom needs (world → region →
// detail layers), so coasts stay crisp at every zoom. On top: graticule, markers, and routes in three honest styles:
//   'doc'      documented points joined (solid off-white),
//   'ind'      indicative route — only the general course is known (dashed, lighter),
//   'unknown'  no record of the track (dotted, red-grey), always captioned on screen.
// Routes are ribbons on the sphere with a progress uniform (drawn progressively) and constant on-screen width.
import * as THREE from 'three';
import { R, makeFrame } from './geo.js';
import { PAL } from './palette.js';
const D2R = Math.PI / 180;

function paint(rings, [lo0, la0, lo1, la1], W, H, { grid = 10, ocean = PAL.ocean, oceanD = PAL.oceanD, land = PAL.land, coast = PAL.landD, gridC = PAL.grid } = {}) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const X = lon => (lon - lo0) / (lo1 - lo0) * W, Y = lat => (la1 - lat) / (la1 - la0) * H;
  g.fillStyle = ocean; g.fillRect(0, 0, W, H);   // flat sea: every layer must match so the layer edges never show
  // graticule (thin, under the land)
  g.strokeStyle = gridC; g.globalAlpha = .45; g.lineWidth = Math.max(1, W / 4096);
  for (let lon = Math.ceil(lo0 / grid) * grid; lon <= lo1; lon += grid) { g.beginPath(); g.moveTo(X(lon), 0); g.lineTo(X(lon), H); g.stroke(); }
  for (let lat = Math.ceil(la0 / grid) * grid; lat <= la1; lat += grid) { g.beginPath(); g.moveTo(0, Y(lat)); g.lineTo(W, Y(lat)); g.stroke(); }
  g.globalAlpha = 1;
  const path = () => { g.beginPath(); for (const r of rings) { r.forEach(([lon, lat], i) => i ? g.lineTo(X(lon), Y(lat)) : g.moveTo(X(lon), Y(lat))); g.closePath(); } };
  // a soft coastal shelf (lighter water hugging the coast), then land, then the coastline
  path(); g.strokeStyle = 'rgba(120,170,175,.22)'; g.lineWidth = Math.max(2, W / 600); g.lineJoin = 'round'; g.stroke();
  path(); g.fillStyle = land; g.fill('evenodd');
  path(); g.strokeStyle = coast; g.lineWidth = Math.max(1.2, W / 2600); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
// a lon/lat grid mesh on the sphere covering bbox, UV = equirectangular in that bbox
function patch(F, [lo0, la0, lo1, la1], alt, segX, segY) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= segY; j++) for (let i = 0; i <= segX; i++) { const lon = lo0 + (lo1 - lo0) * i / segX, lat = la1 - (la1 - la0) * j / segY, p = F.toLocal(lon, lat, alt); pos.push(p.x, p.y, p.z); uv.push(i / segX, 1 - j / segY); }
  for (let j = 0; j < segY; j++) for (let i = 0; i < segX; i++) { const a = j * (segX + 1) + i, b = a + 1, c = a + segX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function makeMap({ lon0, lat0, data, layers }) {
  const F = makeFrame(lon0, lat0), group = new THREE.Group();
  // world layer (50 m land): whole globe
  const world = new THREE.Mesh(patch(F, [-180, -85, 180, 85], 0, 256, 128), new THREE.MeshBasicMaterial({ map: paint(data.lo, [-180, -85, 180, 85], 4096, 2048, { grid: 15 }) })); group.add(world);
  // regional + detail layers (10 m land, clipped): each slightly above the previous, edges faded by an alpha ramp
  const L = []; layers.forEach((ly, i) => { const bb = ly.bbox, tex = paint(data.hi.filter(r => r.some(([x, y]) => x >= bb[0] - 1 && x <= bb[2] + 1 && y >= bb[1] - 1 && y <= bb[3] + 1)), bb, ly.w || 4096, ly.h || 2048, { grid: ly.grid || 10 });
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -4 - 4 * i });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec2 e = min(vMapUv, 1. - vMapUv); diffuseColor.a *= smoothstep(0., .03, min(e.x, e.y));`); };
    const mesh = new THREE.Mesh(patch(F, bb, .02 * (i + 1), 160, 90), m); mesh.renderOrder = 1 + i; group.add(mesh); L.push(mesh); });
  // —— markers: a red pin dot + a flat pulse ring on the surface (sizes in km, set per shot via scale) ——
  const markers = {};
  function addMarker(id, lon, lat, { color = PAL.red, r = 18 } = {}) {
    const g = new THREE.Group(), p = F.toLocal(lon, lat, .2), up = p.clone().sub(F.center).normalize(); g.position.copy(p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color, depthTest: false })); dot.rotation.x = -Math.PI / 2; dot.renderOrder = 20; g.add(dot);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 21; g.add(ring);
    g.scale.setScalar(r); group.add(g); markers[id] = { g, dot, ring, lon, lat, r }; return markers[id];
  }
  // —— routes: great-circle-interpolated polylines → ribbons; 'style' decides solid / dashed / dotted ——
  const routes = {};
  function addRoute(id, pts, { style = 'doc', width = 6, color } = {}) {
    const P = []; for (let k = 0; k < pts.length - 1; k++) { const [a, b] = [pts[k], pts[k + 1]], va = lonlatVec(a), vb = lonlatVec(b), ang = va.angleTo(vb), n = Math.max(4, Math.ceil(ang / D2R * 4));
      for (let i = 0; i < n; i++) { const v = slerp(va, vb, i / n); P.push(vecLonLat(v)); } } P.push(pts[pts.length - 1]);
    const pos = [], side = [], along = []; let acc = 0; const L3 = P.map(([lo, la]) => F.toLocal(lo, la, .5));
    for (let i = 0; i < L3.length; i++) { if (i) acc += L3[i].distanceTo(L3[i - 1]); const prev = L3[Math.max(0, i - 1)], next = L3[Math.min(L3.length - 1, i + 1)];
      const dir = next.clone().sub(prev).normalize(), up = L3[i].clone().sub(F.center).normalize(), nrm = new THREE.Vector3().crossVectors(up, dir).normalize();
      for (const s of [-1, 1]) { pos.push(L3[i].x, L3[i].y, L3[i].z); side.push(nrm.x * s, nrm.y * s, nrm.z * s); along.push(acc); } }
    const idx = []; for (let i = 0; i < L3.length - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('side', new THREE.Float32BufferAttribute(side, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(along, 1)); g.setIndex(idx);
    const total = acc, c = new THREE.Color(color || (style === 'unknown' ? PAL.redL : PAL.route));
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, uniforms: { prog: { value: 0 }, total: { value: total }, wpx: { value: width }, col: { value: c }, dash: { value: style === 'doc' ? 0 : style === 'ind' ? 1 : 2 }, scale: { value: 1 }, res: { value: new THREE.Vector2(1080, 1920) } },
      vertexShader: `attribute vec3 side; attribute float along; uniform float wpx, scale; uniform vec2 res; varying float vA;
        void main(){ vA = along; vec4 c0 = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.), c1 = projectionMatrix * viewMatrix * modelMatrix * vec4(position + side, 1.);
          vec2 d = normalize(c1.xy / c1.w - c0.xy / c0.w); c0.xy += d * wpx / res * c0.w; gl_Position = c0; }`,
      fragmentShader: `uniform float prog, total, dash, scale; uniform vec3 col; varying float vA;
        void main(){ if (vA > prog * total) discard; float k = vA / scale; if (dash > .5 && dash < 1.5 && fract(k / 60.) > .58) discard; if (dash > 1.5 && fract(k / 26.) > .35) discard; gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
        }` });
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 15; mesh.frustumCulled = false; group.add(mesh); routes[id] = { mesh, total, style, pts: P }; return routes[id];
  }
  const lonlatVec = ([lon, lat]) => new THREE.Vector3(Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R));
  const vecLonLat = v => [Math.atan2(v.y, v.x) / D2R, Math.asin(v.z / v.length()) / D2R];
  const slerp = (a, b, u) => { const ang = a.angleTo(b); if (ang < 1e-9) return a.clone(); return a.clone().multiplyScalar(Math.sin((1 - u) * ang) / Math.sin(ang)).add(b.clone().multiplyScalar(Math.sin(u * ang) / Math.sin(ang))); };
  // point along a route at fraction u (for the ship token)
  function along(id, u) { const r = routes[id], P = r.pts.map(([lo, la]) => F.toLocal(lo, la, .5)); let L = 0; const seg = []; for (let i = 1; i < P.length; i++) { const d = P[i].distanceTo(P[i - 1]); seg.push(d); L += d; }
    let s = u * L; for (let i = 0; i < seg.length; i++) { if (s <= seg[i]) { const p = P[i].clone().lerp(P[i + 1], s / seg[i]), dir = P[i + 1].clone().sub(P[i]).normalize(); return { p, dir }; } s -= seg[i]; } return { p: P[P.length - 1], dir: P[P.length - 1].clone().sub(P[P.length - 2]).normalize() }; }
  function update(res) { for (const r of Object.values(routes)) r.mesh.material.uniforms.res.value.copy(res); }
  return { F, group, layers: L, world, addMarker, markers, addRoute, routes, along, update };
}
