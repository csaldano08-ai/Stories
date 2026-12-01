// envmats.js — the kit's materials per style. Same kit, different technique:
//  A painted low-res textures (tiles, planks, wallpaper) under per-vertex light;  B matte PBR, neutral, AO in post;
//  C 2-band cel + halftone + 2 px screen-space ink lines on every box edge;  D flat illustrated colour + ink lines
//  + paper grain;  E soft 4-band graphic shading, petrol/grey palette, 1 px ink lines.
// Ink lines: kit boxes and planes have 0..1 UVs per face, so the distance to a face border divided by fwidth(uv)
// gives a line of constant SCREEN width on every edge — no extra pass, no geometry.
import * as THREE from 'three';
import { toonMaterial } from './styles.js';

const BASE = { wall: '#5d6c71', wainscot: '#3f4e53', trim: '#2e393d', floorCorr: '#4b5051', floorOffice: '#5b5047', ceiling: '#7f8a8c', door: '#4c4038', doorPanel: '#43382f',
  brass: '#8c7b52', glass: '#a9bfc4', blind: '#bdb8aa', wood: '#5d4b3d', woodD: '#40352d', iron: '#2a2d30', metal: '#606b6d', metalD: '#535d5f', label: '#d9d0b9',
  binder: '#3d4b51', binderB: '#6c5b49', coat: '#3b3734', lampShade: '#cbbb91', bulb: '#fff4d6', folder: '#a58d6a', paper: '#e8e1d1', bakelite: '#1d1c1b' };
const PAL = {
  A: { wall: '#6f6a55', wainscot: '#4f3f2e', floorCorr: '#5a5a50', floorOffice: '#6b4f36', ceiling: '#8a8676', door: '#5a3e28', doorPanel: '#4c3422', wood: '#6e4d30', woodD: '#4a3320', metal: '#6c7470', binder: '#3c5a46', binderB: '#7a5a3a' },
  B: { wall: '#8a8f8c', wainscot: '#6f7471', trim: '#5c605e', floorCorr: '#6a6c69', floorOffice: '#7b7369', ceiling: '#a3a6a2', door: '#6d655c', doorPanel: '#655d54', wood: '#77695a', woodD: '#5c5146', metal: '#7d8380', metalD: '#707673' },
  C: { wall: '#d8d2c2', wainscot: '#7c8a8f', trim: '#2c3134', floorCorr: '#8d9395', floorOffice: '#9a8b78', ceiling: '#e4dfd2', door: '#5f4d40', doorPanel: '#574638', wood: '#7a6450', woodD: '#5a4a3c', metal: '#8a9599', metalD: '#7a8589', binder: '#4a5a66', binderB: '#8c6f52' },
  D: { wall: '#c9c0aa', wainscot: '#6f7f84', trim: '#3a3f42', floorCorr: '#8f9088', floorOffice: '#9c8668', ceiling: '#ddd5c2', door: '#6b5545', doorPanel: '#5f4b3d', wood: '#8a6d52', woodD: '#66513f', metal: '#7f8b8c', metalD: '#727d7e', binder: '#4e6068', binderB: '#94744f' },
  E: {},
};
function canvasTex(w, h, draw, nearest = false, repeat = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (nearest) { t.magFilter = THREE.NearestFilter; } t.anisotropy = 4; return t; }
function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
// painted (A) / subtle (E) surface textures
function surfaceTex(kind, col, style) {
  const A = style === 'A', r = rnd(kind.length * 977 + 13);
  if (kind === 'floorCorr') return canvasTex(A ? 64 : 256, A ? 64 : 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); const c2 = new THREE.Color(col).multiplyScalar(A ? .78 : .9).getStyle();
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { g.fillStyle = c2; g.fillRect(i * w / 2, j * h / 2, w / 2, h / 2); } if (A) for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(0,0,0,${r() * .12})`; g.fillRect(r() * w, r() * h, 1, 1); } }, A, [3.6, 14]);
  if (kind === 'floorOffice') return canvasTex(A ? 64 : 256, A ? 128 : 512, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(0,0,0,${.05 + r() * .12})`; g.fillRect(k * w / 4, 0, w / 4, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(k * w / 4, 0, A ? 1 : 2, h); g.fillRect(k * w / 4, r() * h, w / 4, A ? 1 : 2); }
    if (A) for (let k = 0; k < 200; k++) { g.fillStyle = `rgba(30,15,0,${r() * .18})`; g.fillRect(r() * w, r() * h, 1, 3); } }, A, [6, 3]);
  if (kind === 'wall' && A) return canvasTex(64, 64, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? 'rgba(255,240,200,.07)' : 'rgba(0,0,0,.06)'; g.fillRect(k * 8, 0, 8, h); } for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(0,0,0,${r() * .1})`; g.fillRect(r() * w, r() * h, 1, 1); } }, true, [6, 3]);
  if ((kind === 'door' || kind === 'wood' || kind === 'woodD') && A) return canvasTex(32, 64, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(0,0,0,${.1 + r() * .15})`; g.beginPath(); const x = r() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 4, h / 3, x - 4, 2 * h / 3, x + 2, h); g.stroke(); } }, true);
  if (kind === 'label' || kind === 'paper') return canvasTex(64, 64, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,40,40,.5)'; for (let k = 0; k < 6; k++) g.fillRect(6, 8 + k * 8, w - 12 - (k % 3) * 8, 2); }, A);
  return null;
}
// screen-space ink lines on face borders (box/plane UVs)
function inkLines(mat, px, alpha = 1, col = '#14181b') {
  const u = { uInk: { value: px }, uInkA: { value: alpha }, uInkC: { value: new THREE.Color(col) } };
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => { prev && prev.call(mat, sh, r); Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec2 vInkUv;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vInkUv = uv;');
    sh.fragmentShader = 'varying vec2 vInkUv; uniform float uInk, uInkA; uniform vec3 uInkC;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      { vec2 e = min(vInkUv, 1. - vInkUv) / max(fwidth(vInkUv), vec2(1e-5)); float d = min(e.x, e.y); float ink = (1. - smoothstep(uInk - .5, uInk + .5, d)) * uInkA; gl_FragColor.rgb = mix(gl_FragColor.rgb, uInkC, ink); }`); };
  mat.customProgramCacheKey = () => 'ink' + px; return mat;
}
export function envMaterials(style, gouraud) {
  const cache = {}, pal = { ...BASE, ...(PAL[style] || {}) };
  return kind => {
    if (cache[kind]) return cache[kind];
    const col = pal[kind] || '#888888', emis = kind === 'bulb' ? 1 : kind === 'glass' ? .55 : kind === 'lampShade' ? .25 : 0;
    const tex = (style === 'A' || style === 'E' || style === 'B') ? surfaceTex(kind, col, style) : (kind === 'label' || kind === 'paper') ? surfaceTex(kind, col, style) : null;
    let m;
    if (style === 'A') { m = gouraud(tex || canvasTex(4, 4, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); }, true)); if (emis) m.uniforms.uAmb.value = new THREE.Color(col).multiplyScalar(1.4 * emis + .6); }
    else if (style === 'B') { m = new THREE.MeshStandardMaterial({ color: tex ? '#ffffff' : col, map: tex, roughness: .92, metalness: kind === 'brass' ? .5 : 0 }); }
    else if (style === 'C') { m = toonMaterial({ color: col, map: tex, bands: [35, 35, 255, 255], shadowTint: '#a7abc0', halftone: 5 }); inkLines(m, 1.6, 1); }
    else if (style === 'D') { m = new THREE.MeshLambertMaterial({ color: col, map: tex }); inkLines(m, 1.2, .9, '#2a2420'); }
    else { m = toonMaterial({ color: tex ? '#ffffff' : col, map: tex, bands: [25, 110, 200, 240, 255], shadowTint: '#b0c3c9', soft: true }); inkLines(m, .8, .55, '#101619'); }
    if (emis && style !== 'A') { m.emissive = new THREE.Color(col); m.emissiveIntensity = emis; }
    if (kind === 'glass' && style !== 'A') { m.transparent = false; }
    return (cache[kind] = m);
  };
}
