// materials.js — PIXEL ENGINEERING HD material system: cel shading with a 3-step ramp, a fixed functional palette
// (structure / moving parts / energy), matte (no specular), section-plane support. Colours are chosen to stay distinct
// after the art-resolution downsample (no two neighbouring parts share a tone).
import * as THREE from 'three';
export const PAL = {
  // structure
  body: '#3a3d63', bodyD: '#2b2d4a', band: '#8f98cc', smoke: '#2a2b42', frame: '#262638', cab: '#3a3d63', roof: '#25263a', buffer: '#d93a2e',
  // running gear (moving parts get the warm/bright tones so the mechanism reads)
  wheel: '#d6452f', tyre: '#b9bccb', rod: '#e6e8f0', crosshead: '#f2c94c', piston: '#f0b040', valve: '#3ad0b0', gear: '#9aa3b2', cylinder: '#8fb0dc',
  // interior & energy
  fire: '#ff8a2a', coal: '#2a2326', ember: '#ff4a2a', firebox: '#a8603c', tube: '#9aa3ad', water: '#3f8fd8', waterD: '#2f6fb8', steam: '#eef4fb', exhaust: '#b9c3d0', copper: '#c47a3a', brass: '#c9a24a',
  // world
  rail: '#b5b0c0', sleeper: '#5a3a2e', ballast: '#8a6e6a', grass: '#4e8b3a', grassD: '#2f5d2a', tree: '#3c6e3a', treeD: '#2b5030', rock: '#8a7a9a', earth: '#c99a86',
  ink: '#1c1530',
};
const RAMP = (() => { const d = new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (c, o = {}) => new THREE.MeshToonMaterial({ color: PAL[c] || c, gradientMap: RAMP, ...o });
export const glow = (c, o = {}) => new THREE.MeshBasicMaterial({ color: PAL[c] || c, ...o });
