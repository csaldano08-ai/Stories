import * as THREE from 'three';
import { makePixelPipeline } from '../engine/pixel.js';
import { makeCut } from '../engine/cutaway.js';
import { makePoints, ramp, pathFlow } from '../engine/particles.js';
const Q = new URLSearchParams(location.search), AW = +(Q.get('aw') || 360);
const renderer = new THREE.WebGLRenderer({ antialias: false, stencil: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight); renderer.localClippingEnabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9a26a');
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .1, 200);
const ramp3 = (() => { const d = new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const T = c => new THREE.MeshToonMaterial({ color: c, gradientMap: ramp3 });
scene.add(new THREE.HemisphereLight('#ffe8cc', '#4a3a5a', 1.2)); const sun = new THREE.DirectionalLight('#fff0d0', 2.2); sun.position.set(-5, 8, 6); scene.add(sun);
// a boiler-like closed shell (wall thickness) along x, water inside with tube holes, tubes
const prof = [[.9, -2], [1.0, -2], [1.0, 2], [.9, 2]].map(p => new THREE.Vector2(p[0], p[1]));
const shellG = new THREE.LatheGeometry([...prof, prof[0]], 40); shellG.rotateZ(Math.PI / 2);
const shell = new THREE.Mesh(shellG, T('#3d4a5c')); scene.add(shell);
const sh = new THREE.Shape(); const R = .88, wl = .35; const a0 = Math.asin(wl / R); sh.absarc(0, 0, R, a0, Math.PI - a0, true);
const holes = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const h = new THREE.Path(); h.absarc(-.45 + j * .3, -.45 + i * .3, .1, 0, Math.PI * 2, true); sh.holes.push(h); holes.push([-.45 + j * .3, -.45 + i * .3]); }
const waterG = new THREE.ExtrudeGeometry(sh, { depth: 3.9, bevelEnabled: false, curveSegments: 24 }); waterG.translate(0, 0, -1.95); waterG.rotateY(Math.PI / 2);
const water = new THREE.Mesh(waterG, T('#4fa3e0')); scene.add(water);
const tubes = holes.map(([z, y]) => { const p = [[.08, -1.95], [.1, -1.95], [.1, 1.95], [.08, 1.95]].map(q => new THREE.Vector2(q[0], q[1])); const g = new THREE.LatheGeometry([...p, p[0]], 12); g.rotateZ(Math.PI / 2); g.translate(0, y, z); const m = new THREE.Mesh(g, T('#9aa3ad')); scene.add(m); return m; });
const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 2);
const cut = makeCut(scene, plane, [{ mesh: shell, cap: '#c0503a' }, { mesh: water, cap: '#4fa3e0' }, ...tubes.map(m => ({ mesh: m, cap: '#9aa3ad' }))]);
const P = makePoints(400, { ss: 2 }); scene.add(P.pts); P.setPlane(plane);
const hot = ramp([[0, '#ffe08a'], [.5, '#ff7a2a'], [1, '#b0302a']]);
const flow = pathFlow(P, 0, 240, holes.map(([z, y]) => [[-1.95, y, z], [1.95, y, z]]), { v: 1.2, r: .05, col: hot, size: 1 });
const PL = makePixelPipeline(renderer, { outW: innerWidth, outH: innerHeight, artW: AW, artH: Math.round(AW * innerHeight / innerWidth), ss: 2 });
if (Q.get('dbg')) PL.uniforms.dbg.value = 1;
window.render = t => { plane.constant = 2 - Math.min(1, t / 2) * 2; cut.update(); flow(t); P.commit();
  const a = .6 + t * .15; cam.position.set(Math.sin(a) * 7, 2.2, Math.cos(a) * 7); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); PL.render(scene, cam); };
window.DBG = () => { const px = new Float32Array(4 * 360 * 640); renderer.readRenderTargetPixels(PL.lo, 0, 0, 360, 640, px); let mn = 1e9, mx = -1e9; for (let i = 3; i < px.length; i += 4) { mn = Math.min(mn, px[i]); mx = Math.max(mx, px[i]); }
  const P2 = P.pts.geometry.attributes.position.array; let far = 0; for (let i = 0; i < 240; i++) { const x = P2[i*3], y = P2[i*3+1], z = P2[i*3+2]; if (Math.hypot(y, z) > 1.0 || Math.abs(x) > 2) far++; }
  return { depthMin: mn, depthMax: mx, particlesOutside: far, sample: Array.from(P2.slice(0, 9)) }; };
window.DUR = 6; window.READY = true;
