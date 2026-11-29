// Concept sheets for Paco & Milo, rendered with the real engine (three.js r170, flat-shaded facets, GTAO, DOF).
// ?view=lineup&char=milo        three variants side by side
// ?view=head&char=milo&v=A      head portrait of one variant (3/4)
// ?view=expr&char=milo&v=A&e=happy   one expression, close-up
// ?view=turn&char=milo&v=A      model sheet: front, 3/4, side, back
// ?view=pair                    Milo and Paco together
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { buildMilo, MILO } from '../assets/characters/models/milo.js';
import { buildPaco, PACO } from '../assets/characters/models/paco.js';
import { lightRig } from '../assets/lighting/studio.js';
import { aim, LENS } from '../assets/cameras/presets.js';
import { EXPR } from '../assets/characters/expressions/expressions.js';
import { POSES } from '../assets/characters/rigs/poses.js';
import { groundFeet } from '../assets/characters/rigs/rig.js';

const QS = new URLSearchParams(location.search);
const W = innerWidth, H = innerHeight, view = QS.get('view') || 'lineup', who = QS.get('char') || 'milo', V = QS.get('v') || 'A';
const SSAA = +(QS.get('ssaa') ?? 1);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#efe7d8');
const camera = new THREE.PerspectiveCamera(LENS.normal, W / H, .1, 200);

// —— studio: a sand cyclorama (smooth, so the faceted characters stay the only facets) ——
{
  const g = new THREE.PlaneGeometry(60, 1, 1, 80), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const s = (p.getY(i) + .5) * 40;   // 0..40 along the profile
    let y, z; const R = 5, fz = 8;
    if (s < 14) { y = 0; z = fz - s; } else if (s < 14 + Math.PI * R / 2) { const a = (s - 14) / R; y = R - R * Math.cos(a); z = fz - 14 - R * Math.sin(a); } else { y = R + (s - 14 - Math.PI * R / 2); z = fz - 14 - R; }
    p.setY(i, y); p.setZ(i, z);
  }
  g.computeVertexNormals();
  const cyc = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 1, side: THREE.DoubleSide })); cyc.receiveShadow = true; scene.add(cyc);
}
const plinth = (x, z, r = .55) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, .09, 8), new THREE.MeshStandardMaterial({ color: '#c58462', roughness: .95, flatShading: true }));
  m.position.set(x, .045, z); m.rotation.y = Math.PI / 8; m.castShadow = m.receiveShadow = true; scene.add(m);
  const t = new THREE.Mesh(new THREE.CylinderGeometry(r * .93, r * .93, .012, 8), new THREE.MeshStandardMaterial({ color: '#d39a76', roughness: .95, flatShading: true }));
  t.position.set(x, .096, z); t.rotation.y = Math.PI / 8; t.receiveShadow = true; scene.add(t);
  return .102;
};
const L = lightRig(scene, 'studio', { extent: 4, target: [0, 1, 0] });

// —— characters ——
const make = (c, v) => (c === 'milo' ? buildMilo(v) : buildPaco(v));
const DEF = { milo: MILO, paco: PACO };
function place(C, x, z, ry, y = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry * Math.PI / 180; g.add(C.root); scene.add(g); C.holder = g; return C;
}
function settle(C, pose, face) { C.pose(pose); if (face) C.setFace(face); scene.updateMatrixWorld(true); groundFeet(C); scene.updateMatrixWorld(true); }
const headPos = C => new THREE.Vector3().setFromMatrixPosition(C.J.head.matrixWorld).add(new THREE.Vector3(0, .2 * (C.S.head.s || 1), 0));

const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: .18, aoScale: 1.6, aoThickness: .6 });
post.bloom.strength = .08; post.bloom.threshold = 1.2;
post.vig.uniforms.amt.value = .22; post.vig.uniforms.warm.value = .14; post.vig.uniforms.contrast.value = .06; post.vig.uniforms.sat.value = 1.04;
const dof = (focusDist, aper, maxCoc = 10) => { post.dof.focus = focusDist; post.dof.aper = aper; post.dof.maxCoc = maxCoc; };

// —— 2D overlay ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g2 = ov.getContext('2d');
const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
function header(title, sub) {
  g2.save(); g2.fillStyle = '#354c63'; g2.font = `600 ${H * .036}px "Josefin Sans"`; g2.textBaseline = 'top';
  g2.fillText(title, W * .035, H * .045);
  g2.font = `500 ${H * .022}px Quicksand`; g2.fillStyle = 'rgba(53,76,99,.78)'; g2.fillText(sub, W * .035, H * .045 + H * .048);
  // palette chips
  ['#D17A42', '#536B46', '#DDB044', '#E9DEC8', '#354C63'].forEach((c, i) => { g2.fillStyle = c; const s = H * .026, x = W * .965 - (5 - i) * s * 1.35, y = H * .05; g2.beginPath(); g2.moveTo(x, y + s * .5); g2.lineTo(x + s * .5, y); g2.lineTo(x + s, y + s * .5); g2.lineTo(x + s * .5, y + s); g2.closePath(); g2.fill(); });
  g2.restore();
}
function label(x, y, a, b, align = 'center', pill = false) {
  g2.save(); g2.textAlign = align; g2.textBaseline = 'top';
  if (pill) { g2.font = `600 ${H * .026}px "Josefin Sans"`; const w = g2.measureText(a).width + H * .05, h = H * .046; g2.fillStyle = 'rgba(239,231,216,.9)'; g2.beginPath(); g2.roundRect(x - w / 2, y - h * .22, w, h, h / 2); g2.fill(); }
  g2.font = `600 ${H * .026}px "Josefin Sans"`; g2.fillStyle = '#354c63'; g2.fillText(a, x, y);
  if (b) { g2.font = `500 ${H * .0155}px Quicksand`; g2.fillStyle = 'rgba(53,76,99,.8)'; wrap(b, x, y + H * .036, W * .25, H * .02, align); }
  g2.restore();
}
function wrap(t, x, y, mw, lh) { const ws = t.split(' '); let line = ''; for (const w of ws) { const tt = line ? line + ' ' + w : w; if (g2.measureText(tt).width > mw && line) { g2.fillText(line, x, y); y += lh; line = w; } else line = tt; } if (line) g2.fillText(line, x, y); }

// —— views ——
const TITLE = 'PACO & MILO — ITALIANO CANTANDO';
const NAME = { milo: 'MILO', paco: 'PACO' };
const CS = [];
function setup() {
  if (view === 'lineup') {
    const sp = who === 'milo' ? 1.45 : 1.2, poses = who === 'milo' ? ['miloPresent', 'miloPoint', 'miloWelcome'] : ['pacoHello', 'pacoThink', 'pacoShrug'];
    ['A', 'B', 'C'].forEach((v, i) => {
      const x = (i - 1) * sp, top = plinth(x, 0, who === 'milo' ? .52 : .45);
      const C = place(make(who, v), x, 0, [-14, 6, 18][i], top);
      settle(C, POSES[QS.get('pose') === 'stand' ? 'stand' : poses[i]], EXPR[['happy', 'curious', 'listening'][i]]);
      CS.push(C);
    });
    const ht = who === 'milo' ? 2.35 : 2.05;
    aim(camera, { target: [0, ht * .47, 0], az: 4, el: 7, height: ht * 1.5, fov: LENS.normal, aspect: W / H });
    dof(camera.position.length(), 60, 6);
  } else if (view === 'head' || view === 'expr') {
    const top = plinth(0, 0);
    const C = place(make(who, V), 0, 0, 0, top);
    const e = view === 'expr' ? (QS.get('e') || 'neutral') : 'neutral';
    const hp = { neutral: [-2, -6, 2], happy: [-6, -4, 6], laugh: [-12, -2, 8], surprised: [-8, -6, 0], curious: [-4, -8, 14], skeptical: [3, -12, -8], worried: [6, -2, -6], determined: [4, -6, 0], singing: [-14, -4, 6], listening: [0, -14, 10] }[e];
    settle(C, { ...POSES.stand, head: hp, neck: [hp[0] * .3, hp[1] * .3, 0] }, EXPR[e]);
    CS.push(C);
    const t = headPos(C), s = C.S.head.s || 1;
    const eye = new THREE.Vector3(0, .23 * s, .26 * s).applyMatrix4(C.J.head.matrixWorld);
    aim(camera, { target: [t.x, t.y + .02 * s, t.z], az: view === 'head' ? -30 : -22, el: 5, height: (who === 'milo' ? 1.05 : 1.02) * s, fov: LENS.portrait, aspect: W / H });
    dof(camera.position.distanceTo(eye), 55, 7);
  } else if (view === 'turn') {
    const sp = who === 'milo' ? 1.05 : .92;
    [0, 40, 90, 180].forEach((ry, i) => {
      const x = (i - 1.5) * sp, C = place(make(who, V), x, 0, ry, 0);
      settle(C, POSES.stand, EXPR.neutral); CS.push(C);
    });
    const ht = who === 'milo' ? 2.35 : 1.9;
    aim(camera, { target: [0, ht * .5, 0], az: 0, el: 3, height: ht * 1.36, fov: LENS.tele, aspect: W / H });
    dof(camera.position.length(), 0, 0);
  } else if (view === 'pair') {
    const top = plinth(0, 0, 1.15);
    const M = place(make('milo', QS.get('mv') || 'A'), -.44, 0, 16, top), P = place(make('paco', QS.get('pv') || 'A'), .5, .14, -20, top);
    settle(M, { ...POSES.miloPresent, head: [9, 6, 4], neck: [4, 2, 0] }, { ...EXPR.happy, look: [.75, -.4] });
    settle(P, { ...POSES.pacoThink, head: [-12, -10, 6], neck: [-4, -4, 0] }, { ...EXPR.curious, look: [-.8, .5] }); CS.push(M, P);
    aim(camera, { target: [0, 1.12, 0], az: -10, el: 6, height: 2.85, fov: LENS.normal, aspect: W / H });
    dof(camera.position.length(), 60, 6);
  }
}
setup();

function hud() {
  g2.clearRect(0, 0, W, H);
  if (QS.get('nohud')) return;
  const D = DEF[who];
  if (view === 'lineup') {
    header(TITLE, `${NAME[who]} · three design variants · Mediterranean Low Poly · concept v1`);
    CS.forEach((C, i) => { const v = ['A', 'B', 'C'][i]; const p = toScreen(new THREE.Vector3(C.holder.position.x, 0, .6)); label(p[0], H * .885, `${NAME[who]} ${D[v].label}`, D[v].note); });
  } else if (view === 'head') { label(W * .5, H * .925, `${NAME[who]} ${D[V].label}`, null, 'center', true); }
  else if (view === 'expr') { label(W * .5, H * .925, (QS.get('e') || 'neutral').toUpperCase(), null, 'center', true); }
  else if (view === 'turn') {
    header(TITLE, `${NAME[who]} ${D[V].label} · model sheet · front · three-quarter · side · back`);
  } else if (view === 'pair') { header(TITLE, 'Milo A + Paco A · scale and pairing test'); }
}

window.DUR = 1;
window.render = t => { post.composer.render(); hud(); };
await document.fonts.load(`600 40px "Josefin Sans"`); await document.fonts.load(`500 20px Quicksand`);
window.render(0);
window.DBG = { scene, camera, CS };
window.READY = true;
