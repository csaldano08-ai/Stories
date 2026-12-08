// Episode 04 props — a small hip-hop production studio in the Mediterranean Low Poly language (faceted, vertex colours).
// Every instrument exposes the points hands interact with (keys, pads, grips) so fingers land on real geometry.
// The colour of each hero item is the colour of its word in the kinetic subtitles:
// microfono warm yellow, cuffie violet, chitarra orange, tastiera lime, batteria coral, ritmo electric blue, rima pink.
import * as THREE from 'three';
import { blob, tube, plate, disc, mesh, paint, DEG } from '../../engine/facet.js';
import { fbox } from '../environments/piazza.js';

export const WORD_COL = { microfono: '#FFC93C', cuffie: '#A86BFF', chitarra: '#FF8A3D', tastiera: '#A6E22E', batteria: '#FF6B6B', ritmo: '#3FD0FF', rima: '#FF4FA3', telefono: '#9FDCFF' };
const M = (g, x = 0, y = 0, z = 0) => { const m = mesh(g); m.position.set(x, y, z); return m; };
const DARK = '#2a2d36', DARK2 = '#3a3e4a', METAL = '#b9b4ac', CREAM = '#F6EFE0';
const emiss = (color, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .5 });

// —— handheld studio microphone (the one the cat shows): origin at the grip centre, capsule up (+y) ——
export function handMic(seed = 800) {
  const g = new THREE.Group();
  g.add(M(tube({ rings: [{ y: -.11, rx: .018, rz: .018 }, { y: .05, rx: .024, rz: .024 }, { y: .07, rx: .03, rz: .03 }], seg: 8, color: DARK, seed, cj: .03 })));
  const grille = M(blob({ detail: 1, r: [.042, .048, .042], color: '#9aa0a8', seed: seed + 1, jitter: .02, cj: .06 }), 0, .11, 0); g.add(grille);
  g.add(M(tube({ rings: [{ y: .07, rx: .033, rz: .033 }, { y: .085, rx: .036, rz: .036 }], seg: 8, color: WORD_COL.microfono, seed: seed + 2, cj: .02 })));
  return g;
}

// —— the mic on a boom stand (for the mouse): returns { group, head } — head = world-space point of the capsule ——
export function micStand(h = 1.36, seed = 810) {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) { const leg = M(tube({ rings: [{ y: 0, rx: .012, rz: .012 }, { y: .34, rx: .012, rz: .012 }], seg: 4, color: DARK2, seed }), 0, .02, 0); leg.rotation.set(0, k * 2.094, 0); leg.rotateZ(78 * DEG); g.add(leg); }
  g.add(M(tube({ rings: [{ y: 0, rx: .018, rz: .018 }, { y: h - .02, rx: .014, rz: .014 }], seg: 6, color: DARK2, seed: seed + 1 }), 0, .05, 0));
  const boom = M(tube({ rings: [{ y: 0, rx: .011, rz: .011 }, { y: .42, rx: .01, rz: .01 }], seg: 5, color: DARK2, seed: seed + 2 }), 0, h + .03, 0); boom.rotation.x = 72 * DEG; g.add(boom);
  const head = new THREE.Group(); head.position.set(0, h + .03 + Math.cos(72 * DEG) * .42, Math.sin(72 * DEG) * .42); g.add(head);
  // shock mount ring + mic body + grille, a pop filter in front
  head.add(M(tube({ rings: [{ y: -.03, rx: .05, rz: .05 }, { y: .03, rx: .05, rz: .05 }], seg: 10, color: DARK, seed: seed + 3, caps: [false, false] })));
  head.add(M(tube({ rings: [{ y: -.09, rx: .028, rz: .028 }, { y: .04, rx: .034, rz: .034 }], seg: 8, color: '#c7ccd2', seed: seed + 4, cj: .04 })));
  head.add(M(blob({ detail: 1, r: [.04, .055, .04], color: '#9aa0a8', seed: seed + 5, jitter: .02, cj: .06 }), 0, .07, 0));
  head.add(M(tube({ rings: [{ y: .02, rx: .036, rz: .036 }, { y: .03, rx: .038, rz: .038 }], seg: 8, color: WORD_COL.microfono, seed: seed + 6 })));
  const pop = new THREE.Mesh(new THREE.CircleGeometry(.075, 14), new THREE.MeshStandardMaterial({ color: '#1b1c22', transparent: true, opacity: .55, side: THREE.DoubleSide, roughness: .9 }));
  pop.position.set(0, .05, .13); head.add(pop);
  head.add(M(tube({ rings: [{ y: 0, rx: .079, rz: .079 }, { y: .008, rx: .079, rz: .079 }], seg: 14, color: DARK, seed: seed + 7, caps: [false, false] }), 0, .05, .13).rotateX(90 * DEG));
  return { group: g, head };
}

// —— headphones sized for a head: the band arcs over the crown tilted forward (in front of the mouse's ears) ——
// origin = centre between the cups at cup height; cups at ±w, band apex at +h
export function headphones({ w = .25, h = .22, tilt = 24, seed = 830 } = {}) {
  const g = new THREE.Group(), band = new THREE.Group(); band.rotation.x = tilt * DEG; g.add(band);
  const N = 12;
  for (let i = 0; i < N; i++) {
    const a0 = Math.PI * i / N, a1 = Math.PI * (i + 1) / N;
    const p0 = new THREE.Vector3(Math.cos(a0) * w, Math.sin(a0) * h, 0), p1 = new THREE.Vector3(Math.cos(a1) * w, Math.sin(a1) * h, 0);
    const seg = M(tube({ rings: [{ y: 0, rx: .014, rz: .022 }, { y: p0.distanceTo(p1) + .004, rx: .014, rz: .022 }], seg: 5, color: i > 2 && i < N - 3 ? WORD_COL.cuffie : DARK, seed: seed + i, cj: .02 }));
    seg.position.copy(p0); seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); band.add(seg);
  }
  for (const sx of [-1, 1]) {
    const cup = new THREE.Group(); cup.position.set(sx * w, 0, 0); cup.rotation.z = sx * 90 * DEG; g.add(cup);
    cup.add(M(tube({ rings: [{ y: -.03, rx: .065, rz: .075 }, { y: .03, rx: .07, rz: .08 }], seg: 10, color: WORD_COL.cuffie, seed: seed + 20, cj: .03 })));
    cup.add(M(tube({ rings: [{ y: .03, rx: .062, rz: .072 }, { y: .05, rx: .058, rz: .068 }], seg: 10, color: DARK, seed: seed + 21, cj: .03 })));   // cushion (towards the head)
    cup.add(M(disc({ r: .035, seg: 8, depth: .006, color: CREAM, seed: seed + 22 }), 0, -.034, 0).rotateX(90 * DEG));
  }
  return g;
}

// —— a smartphone: origin at its centre, screen facing +z ——
export function phone(seed = 850) {
  const g = new THREE.Group();
  g.add(M(fbox(.07, .14, .012, DARK, { seg: [1, 1, 1], seed, cj: .02 })));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.062, .125), emiss('#6fc3ff', .55)); scr.position.z = .0065; g.add(scr);
  return g;
}

// —— acoustic guitar: origin at the body centre, neck along +y, top facing +z ——
export function guitar(seed = 870) {
  const g = new THREE.Group();
  const wood = '#D9893E', dark = '#7a4a24';
  g.add(M(blob({ detail: 1, r: [.19, .21, .055], color: wood, seed, jitter: .02, cj: .04 }), 0, -.06, 0));
  g.add(M(blob({ detail: 1, r: [.15, .15, .052], color: wood, seed: seed + 1, jitter: .02, cj: .04 }), 0, .16, 0));
  g.add(M(disc({ r: .045, seg: 10, depth: .004, color: '#2a1a10', seed: seed + 2 }), 0, .07, .054));
  g.add(M(fbox(.08, .03, .012, dark, { seg: [1, 1, 1], seed: seed + 3 }), 0, -.12, .056));   // bridge
  const neck = M(fbox(.05, .44, .03, dark, { seg: [1, 2, 1], seed: seed + 4 }), 0, .47, .02); g.add(neck);
  g.add(M(fbox(.075, .12, .02, '#5e3a1c', { seg: [1, 1, 1], seed: seed + 5 }), 0, .74, .015));   // headstock
  // strings as thin boxes (not lines: stable under supersampling)
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.0022, .86, .0022), new THREE.MeshStandardMaterial({ color: '#e8e2d2', roughness: .4, metalness: .5 })); s.position.set(-.018 + k * .0072, .3, .062 - (k % 2) * .0005); g.add(s); }
  g.userData.grip = { neck: new THREE.Vector3(0, .5, .03), body: new THREE.Vector3(.04, -.02, .06), strum: new THREE.Vector3(0, .02, .07) };
  return g;
}

// —— MIDI keyboard, 25 keys: origin at the front-centre on the desk; keys[i] = top-centre point of each key ——
export function midiKeys(seed = 890) {
  const g = new THREE.Group(), keys = [], L = .56, kw = L / 15;
  g.add(M(fbox(L + .06, .04, .2, DARK, { seg: [2, 1, 1], seed, cj: .03 }), 0, .02, -.1));
  g.add(M(fbox(L + .06, .03, .06, DARK2, { seg: [1, 1, 1], seed: seed + 1 }), 0, .055, -.17));
  for (let k = 0; k < 4; k++) g.add(M(disc({ r: .011, seg: 8, depth: .008, color: k % 2 ? WORD_COL.tastiera : CREAM, seed: seed + 2 }), -.2 + k * .04, .074, -.17).rotateX(-90 * DEG));
  const whites = [];
  for (let i = 0; i < 15; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(kw * .92, .018, .12), new THREE.MeshStandardMaterial({ color: '#f4f0e6', roughness: .6 })); m.position.set(-L / 2 + kw * (i + .5), .049, -.07); m.castShadow = true; m.receiveShadow = true; g.add(m); whites.push(m); keys.push({ m, p: new THREE.Vector3(m.position.x, .058, -.04), black: false, y0: m.position.y }); }
  const pat = [1, 1, 0, 1, 1, 1, 0];
  for (let i = 0; i < 14; i++) if (pat[i % 7]) { const m = new THREE.Mesh(new THREE.BoxGeometry(kw * .55, .02, .075), new THREE.MeshStandardMaterial({ color: '#1d1f26', roughness: .5 })); m.position.set(-L / 2 + kw * (i + 1), .062, -.095); m.castShadow = true; g.add(m); keys.push({ m, p: new THREE.Vector3(m.position.x, .073, -.08), black: true, y0: m.position.y }); }
  // a thin lime strip: the keyboard's word colour
  g.add(M(fbox(L + .06, .006, .006, WORD_COL.tastiera, { seg: [1, 1, 1], seed: seed + 3 }), 0, .041, .0));
  g.userData.keys = keys;
  return g;
}

// —— drum machine with a 4×4 pad grid: origin at the front-centre; pads[i] = top-centre of each pad ——
export function drumMachine(seed = 910) {
  const g = new THREE.Group(), pads = [];
  g.add(M(fbox(.3, .045, .26, '#3b3f4c', { seg: [1, 1, 1], seed, cj: .03 }), 0, .022, -.13));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.12, .035), emiss('#ff9a62', .8)); scr.rotation.x = -90 * DEG; scr.position.set(-.06, .046, -.235); g.add(scr);
  const cols = ['#FF6B6B', '#FF8A3D', '#FFC93C', '#3FD0FF'];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const col = cols[r];
    const m = new THREE.Mesh(new THREE.BoxGeometry(.05, .012, .045), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .12, roughness: .7 }));
    m.position.set(-.083 + c * .056, .05, -.05 - r * .05); m.castShadow = true; g.add(m);
    pads.push({ m, p: new THREE.Vector3(m.position.x, .057, m.position.z), y0: m.position.y });
  }
  g.userData.pads = pads;
  return g;
}

export function mixer(seed = 930) {
  const g = new THREE.Group();
  const body = M(fbox(.36, .05, .28, '#30333d', { seg: [1, 1, 1], seed, cj: .03 }), 0, .025, -.14); body.rotation.x = -6 * DEG; g.add(body);
  for (let c = 0; c < 6; c++) {
    g.add(M(fbox(.006, .004, .12, '#15161b', { seg: [1, 1, 1], seed: seed + 1 }), -.15 + c * .06, .057, -.09));
    g.add(M(fbox(.022, .014, .016, c % 3 ? CREAM : WORD_COL.batteria, { seg: [1, 1, 1], seed: seed + 2 }), -.15 + c * .06, .064, -.09 + Math.sin(c * 1.7) * .04));
    for (let k = 0; k < 2; k++) g.add(M(disc({ r: .01, seg: 7, depth: .012, color: k ? '#c7ccd2' : WORD_COL.ritmo, seed: seed + 3 }), -.15 + c * .06, .068, -.2 - k * .035).rotateX(-90 * DEG));
  }
  return g;
}

export function monitorSpeaker(seed = 950) {
  const g = new THREE.Group();
  g.add(M(fbox(.2, .3, .22, '#24262e', { seg: [1, 1, 1], seed, cj: .03 }), 0, .15, 0));
  g.add(M(disc({ r: .07, seg: 12, depth: .012, color: '#121318', seed: seed + 1 }), 0, .11, .112));
  g.add(M(disc({ r: .035, seg: 10, depth: .014, color: '#3a3e4a', seed: seed + 2 }), 0, .11, .116));
  g.add(M(disc({ r: .022, seg: 10, depth: .012, color: '#121318', seed: seed + 3 }), 0, .235, .112));
  const led = new THREE.Mesh(new THREE.CircleGeometry(.006, 8), emiss('#3FD0FF', 2)); led.position.set(.07, .04, .112); g.add(led);
  return g;
}

// computer screen with a stylised DAW (coloured clips on tracks): a canvas texture, emissive
export function computer(seed = 970) {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 300; const x = cv.getContext('2d');
  x.fillStyle = '#16181f'; x.fillRect(0, 0, 512, 300);
  const cols = ['#FF6B6B', '#FF8A3D', '#FFC93C', '#A6E22E', '#3FD0FF', '#A86BFF', '#FF4FA3'];
  for (let r = 0; r < 7; r++) { x.fillStyle = '#20232c'; x.fillRect(0, 30 + r * 36, 512, 32); for (let k = 0; k < 5; k++) { const a = (Math.sin(r * 3.1 + k * 1.7) * .5 + .5) * 60 + k * 96, w = 40 + (Math.sin(r + k * 2.3) * .5 + .5) * 50; x.fillStyle = cols[r]; x.globalAlpha = .85; x.fillRect(70 + a * .9, 34 + r * 36, w, 24); x.globalAlpha = 1; } x.fillStyle = cols[r]; x.fillRect(6, 36 + r * 36, 52, 20); }
  x.fillStyle = '#FFC93C'; x.fillRect(250, 24, 3, 270);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.62, .36), new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .55, roughness: .4 }));
  scr.position.set(0, .34, .016); g.add(scr);
  g.add(M(fbox(.66, .4, .03, '#1d1f26', { seg: [1, 1, 1], seed }), 0, .34, 0));
  g.add(M(fbox(.05, .14, .04, '#2a2d36', { seg: [1, 1, 1], seed: seed + 1 }), 0, .08, -.02));
  g.add(M(fbox(.22, .012, .14, '#2a2d36', { seg: [1, 1, 1], seed: seed + 2 }), 0, .006, 0));
  return g;
}

export function vinylShelf(seed = 990) {
  const g = new THREE.Group();
  g.add(M(fbox(.9, .9, .34, '#7E5C38', { seg: [2, 2, 1], seed, cj: .04 }), 0, .45, 0));
  g.add(M(fbox(.84, .38, .3, '#4a3520', { seg: [1, 1, 1], seed: seed + 1 }), 0, .26, .03));
  const cols = ['#FF6B6B', '#3FD0FF', '#FFC93C', '#A86BFF', '#F6EFE0', '#FF8A3D', '#2a2d36', '#A6E22E', '#FF4FA3'];
  for (let k = 0; k < 16; k++) g.add(M(fbox(.02, .31, .3, cols[k % cols.length], { seg: [1, 1, 1], seed: seed + 2 + k, cj: .03 }), -.38 + k * .048, .245, .03).rotateZ((k % 5 - 2) * 2 * DEG));
  // turntable on top
  g.add(M(fbox(.42, .06, .34, '#2a2d36', { seg: [1, 1, 1], seed: seed + 30 }), 0, .93, 0));
  g.add(M(disc({ r: .14, seg: 16, depth: .008, color: '#111216', seed: seed + 31 }), -.03, .966, 0).rotateX(-90 * DEG));
  g.add(M(disc({ r: .045, seg: 10, depth: .01, color: WORD_COL.rima, seed: seed + 32 }), -.03, .968, 0).rotateX(-90 * DEG));
  const arm = M(tube({ rings: [{ y: 0, rx: .006, rz: .006 }, { y: .2, rx: .005, rz: .005 }], seg: 4, color: METAL, seed: seed + 33 }), .16, .98, -.1); arm.rotation.set(90 * DEG, 0, 35 * DEG); g.add(arm);
  return g;
}

// acoustic panel: a hexagon of foam in a colour
export function panelHex(r, color, seed) {
  const pts = Array.from({ length: 6 }, (_, k) => [Math.cos(k * Math.PI / 3) * r, Math.sin(k * Math.PI / 3) * r]);
  return M(plate({ pts, depth: .06, color, cj: .05, seed }));
}

export function guitarStand(seed = 1010) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) { const l = M(tube({ rings: [{ y: 0, rx: .012, rz: .012 }, { y: .32, rx: .011, rz: .011 }], seg: 4, color: DARK2, seed }), sx * .1, 0, .05); l.rotation.z = sx * 12 * DEG; g.add(l); }
  g.add(M(tube({ rings: [{ y: 0, rx: .012, rz: .012 }, { y: .72, rx: .01, rz: .01 }], seg: 4, color: DARK2, seed: seed + 1 }), 0, 0, -.06).rotateX(-12 * DEG));
  return g;
}
