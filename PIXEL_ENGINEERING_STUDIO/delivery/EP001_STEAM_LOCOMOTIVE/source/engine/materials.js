// materials.js — PIXEL ENGINEERING HD material system: cel shading with a 3-step ramp, a fixed functional palette
// (structure / moving parts / energy), matte (no specular), section-plane support. Colours are chosen to stay distinct
// after the art-resolution downsample (no two neighbouring parts share a tone).
import * as THREE from 'three';
export const PAL = {
  // structure
  body: '#2e4d4a', bodyD: '#22393a', band: '#c9a24a', smoke: '#25272e', frame: '#2b2f39', cab: '#3a5a55', roof: '#22262d', buffer: '#b33a2c',
  // running gear (moving parts get the warm/bright tones so the mechanism reads)
  wheel: '#b8402f', tyre: '#c9ccd2', rod: '#d4d7de', crosshead: '#e8c35a', piston: '#f0b040', valve: '#7fd0ff', gear: '#9aa3b2', cylinder: '#3a3f4a',
  // interior & energy
  fire: '#ff8a2a', coal: '#2a2326', ember: '#ff4a2a', firebox: '#7a3a30', tube: '#9aa3ad', water: '#3f8fd8', waterD: '#2f6fb8', steam: '#eef4fb', exhaust: '#b9c3d0', copper: '#c47a3a', brass: '#c9a24a',
  // world
  rail: '#9aa0aa', sleeper: '#5a4030', ballast: '#7a6a62', grass: '#5f8a3c', grassD: '#476a2e', tree: '#3f6a38', treeD: '#2c4f2c', rock: '#7d7784', earth: '#8a6a4a',
  ink: '#1a1420',
};
const RAMP = (() => { const d = new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: PAL[c] || c, gradientMap: RAMP, ...o });
export const glow = (c, o = {}) => new THREE.MeshBasicMaterial({ color: PAL[c] || c, ...o });
