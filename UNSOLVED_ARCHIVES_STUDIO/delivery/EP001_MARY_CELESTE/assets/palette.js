// palette.js — CINEMATIC INVESTIGATION 3D. One palette for every module: petrol blue, dark grey, black, archive beige,
// off-white, and ONE desaturated red reserved for evidence, links and the "hypothesis" badge (never decoration).
import * as THREE from 'three';

export const PAL = {
  // core identity
  petrol: '#1f4a55', petrolD: '#133540', petrolL: '#3f6e78', ink: '#0d1114', grey: '#2b3136', greyL: '#4a535a', greyM: '#6d767c',
  beige: '#d8c9a8', beigeD: '#b8a682', paper: '#ece5d3', offwhite: '#f1ede4', red: '#a8453c', redL: '#c56a5f',
  // sea & sky (petrol family)
  seaDeep: '#16353e', seaMid: '#24505b', seaFoam: '#c9d3cf', fog: '#7d8f93', skyTop: '#5d7078', skyHor: '#a9b4b2',
  // ship
  hull: '#22272b', hullBand: '#d9d2c0', bottom: '#5a2f2a', deck: '#9d8f76', deckD: '#7e725e', mast: '#8a7458', spar: '#6b5944',
  sail: '#e9e3d4', sailD: '#c9c1ae', rope: '#3a3128', rope2: '#5b4c3b', iron: '#3c4247', brass: '#a88a4a', barrel: '#8a6a46', barrelHoop: '#3a3a3a',
  water: '#2f6470', waterCap: '#3f7a86',
  // people (period clothing, muted)
  coat: '#2a3340', coatB: '#3b2f2a', shirt: '#d9d3c4', dress: '#4a3a44', skin: '#c9a48a', hat: '#1d1f22', wool: '#6b6255',
  // map
  land: '#cdbf9c', landD: '#a99a76', coast: '#f1ede4', ocean: '#1b4350', oceanD: '#12313b', grid: '#5c8790', route: '#f1ede4', routeDoc: '#c56a5f',
};
export const C = k => new THREE.Color(PAL[k] || k);

// matte "studio" material: physically lit, rough, no texture; the look comes from light, fog and composition
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: PAL[c] || c, roughness: .82, metalness: 0, ...o });
export const flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: PAL[c] || c, ...o });
