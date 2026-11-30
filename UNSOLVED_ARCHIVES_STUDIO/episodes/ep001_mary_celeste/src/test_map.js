import * as THREE from 'three';
import { makeMap } from '../engine/mapsys.js';
import { geoCamera } from '../engine/geo.js';
import { PLACES as P } from './places.js';
export async function run(Q) {
  const W = innerWidth, H = innerHeight, renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H); document.getElementById('stage').appendChild(renderer.domElement);
  const data = await (await fetch('engine/data/atlantic.json')).json();
  const M = makeMap({ lon0: -35, lat0: 39, data, layers: [{ bbox: [-82, 14, 22, 62], grid: 10 }, { bbox: [-31, 33, -4, 42], grid: 5 }, { bbox: [-75.5, 39.5, -72.5, 41.5], grid: 1, w: 2048, h: 1366 }] });
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0d1114'); scene.add(M.group);
  for (const k of ['newyork', 'slate', 'encounter', 'gibraltar', 'genova']) M.addMarker(k, P[k].lon, P[k].lat, { r: 14 });
  M.addRoute('mc', [[P.newyork.lon, P.newyork.lat], [P.slate.lon, P.slate.lat]], { style: 'ind' });
  M.addRoute('drift', [[P.slate.lon, P.slate.lat], [P.encounter.lon, P.encounter.lat]], { style: 'unknown' });
  M.addRoute('dg', [[P.newyork.lon, P.newyork.lat], [P.encounter.lon, P.encounter.lat], [P.gibraltar.lon, P.gibraltar.lat]], { style: 'ind', color: '#9fb6ba' });
  for (const r of Object.values(M.routes)) r.mesh.material.uniforms.prog.value = 1;
  const cam = new THREE.PerspectiveCamera(32, W / H, 1, 60000); M.update(new THREE.Vector2(W, H));
  const V = [{ lon: -40, lat: 38, d: 9000, tilt: 18 }, { lon: -22, lat: 37.5, d: 2200, tilt: 35, heading: 10 }, { lon: -74, lat: 40.6, d: 260, tilt: 30 }, { lon: -10, lat: 30, d: 26000, tilt: 0 }];
  window.render = t => { const v = V[Math.min(V.length - 1, Math.floor(t))]; geoCamera(M.F, cam, v); cam.near = v.d * .01; cam.far = v.d * 10 + 20000; cam.updateProjectionMatrix(); renderer.render(scene, cam); };
  window.DUR = V.length; window.READY = true;
}
