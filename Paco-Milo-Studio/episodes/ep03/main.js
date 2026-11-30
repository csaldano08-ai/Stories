// Episode 03 — La Ropa. 1080×1920, 30 fps, deterministic in t (window.render(t) draws any frame alone).
// The master soundtrack is never touched; mouths are driven only by the isolated vocal stem + forced-aligned words.
// New in ep03: arm IK for real grabs, the carry system (hangers, shoes, hat, glasses, price tag), the shopping street,
// and the kinetic typography that replaces the old pill subtitles (engine/kinetic.js).
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { buildMilo } from '../../assets/characters/models/milo.js';
import { buildPaco } from '../../assets/characters/models/paco.js';
import { buildStreet } from '../../assets/environments/street.js';
import { sunglasses, priceTag, WORD_COL } from '../../assets/props/clothes.js';
import { lightRig } from '../../assets/lighting/studio.js';
import { clamp, lerp, sstep, DEG } from '../../engine/facet.js';
import { makeActor, makeLipsync, trackAt, pathAt, ease } from '../../engine/act.js';
import { makeCarry, uprightAt, rigidAt, offsetM, bodyYaw } from '../../engine/carry.js';
import { makeKinetic, safeArea, KPAL } from '../../engine/kinetic.js';
import { ACTORS, GROOVE, CARRY, SHOTS, TYPO, HEAD_H, DUR, BEAT_DROP, SPOT } from './timeline.js';

const QS = new URLSearchParams(location.search);
const W = innerWidth, H = innerHeight, SSAA = +(QS.get('ssaa') ?? 1), SC = H / 1920;
await document.fonts.load('800 60px "Barlow Condensed"'); await document.fonts.load('900 60px Montserrat'); await document.fonts.load('700 60px Montserrat'); await document.fonts.load('600 60px Montserrat');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#efe2c9');
const camera = new THREE.PerspectiveCamera(34, W / H, .1, 400);
const V = (...a) => new THREE.Vector3(...a);

const set = buildStreet(scene);
const L = lightRig(scene, 'golden', { extent: 10, target: [0, 0, -1], shadowMap: 3072, shadowSoft: 3 });
L.key.position.set(-6.5, 8.5, 7.5); L.key.color.set('#ffe4c2'); L.key.intensity = 2.65; L.hemi.color.set('#d4e2ee'); L.hemi.groundColor.set('#dcc6a4'); L.hemi.intensity = 1.05; L.key.target.position.set(0, 0, -1);

// —— cast (series design reused exactly; the mouse head is the -10 % size the director asked for) ——
const CH = { milo: buildMilo('A'), paco: buildPaco('A') };
const holders = {};
for (const w of ['milo', 'paco']) { holders[w] = new THREE.Group(); holders[w].add(CH[w].root); scene.add(holders[w]); }
// grip points under each wrist (inside the closed hand)
const GRIP = { milo: [0, -.15, .025], paco: [0, -.125, .02] };
const grips = {};
for (const w of ['milo', 'paco']) { grips[w] = {}; for (const s of ['L', 'R']) { const g = new THREE.Group(); g.position.set(...GRIP[w]); CH[w].J['wr' + s].add(g); grips[w][s] = g; } }

// —— props that travel ——
const glassesA = sunglasses({ sep: .236, lw: .1, lh: .066, arm: .14, seed: 700 });   // the cat's pair
const glassesB = sunglasses({ sep: .174, lw: .078, lh: .058, arm: .12, seed: 710 }); // the mouse's pair
const tag = priceTag('€ 999');
for (const o of [glassesA, glassesB, tag]) set.group.add(o);
const HAT_S = .62;
const FIT = {   // head-joint space fits, measured on the models (tools/probe.mjs headInfo)
  'milo:glasses': offsetM([0, .262, .318], [0, 0, 0]),
  'paco:glasses': offsetM([0, .222, .372], [-4 * DEG, 0, 0]),
  'paco:glassesLow': offsetM([0, .158, .432], [20 * DEG, 0, 0]),
  'paco:hat': offsetM([0, .372, .11], [14 * DEG, 0, 0], HAT_S),
};

// —— data ——
const lyrics = await (await fetch(new URL('lyrics_timeline.json', import.meta.url))).json();
const env = await (await fetch(new URL('../../audio/ep03/analysis/vocal_env.json', import.meta.url))).json();
const BEATS = (await (await fetch(new URL('../../audio/ep03/analysis/beats.json', import.meta.url))).json()).beats;
const mouth = makeLipsync(lyrics, env);
function btAt(t) {
  const B = BEATS, n = B.length, med = (B[n - 1] - B[0]) / (n - 1);
  if (t <= B[0]) return (t - B[0]) / med;
  if (t >= B[n - 1]) return n - 1 + (t - B[n - 1]) / med;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B[m] <= t) lo = m; else hi = m; }
  return lo + (t - B[lo]) / (B[lo + 1] - B[lo]);
}

// —— named points ——
const restPos = k => new THREE.Vector3().setFromMatrixPosition(set.rest[k]);
const POINT = {
  maglietta: () => restPos('maglietta').add(V(0, -.2, 0)), pantaloni: () => restPos('pantaloni').add(V(0, -.28, 0)),
  scarpe: () => restPos('scarpe').add(V(0, .06, 0)), cappello: () => restPos('cappello').add(V(0, .05, 0)),
  glassesA: () => restPos('glassesA'), glassesB: () => restPos('glassesB'),
  mirror: () => set.anchors.mirror.clone(), rack: () => set.anchors.rack.clone(), shoes: () => set.anchors.shoes.clone(),
  hats: () => set.anchors.hats.clone(), glasses: () => set.anchors.glasses.clone(), trousers: () => restPos('pantaloni').add(V(0, -.25, 0)),
};

// facing keys with { at } / { spin } -> absolute ry, resolved once from each actor's path (shortest turns)
const wrap = a => ((a % 360) + 540) % 360 - 180;
for (const who of ['milo', 'paco']) {
  let prev = 0;
  for (const key of ACTORS[who].facing) {
    const v = key.v; let ry;
    if (v.ry !== undefined) ry = prev + wrap(v.ry - prev);
    else if (v.spin !== undefined) ry = prev + v.spin;
    else {
      const me = pathAt(ACTORS[who].path, key.t);
      const tp = v.at === 'milo' || v.at === 'paco' ? (() => { const o = pathAt(ACTORS[v.at].path, key.t); return V(o.x, 0, o.z); })() : POINT[v.at]();
      ry = prev + wrap(Math.atan2(tp.x - me.x, tp.z - me.z) / DEG + (v.off ?? 0) - prev);
    }
    key.v = { ry }; prev = ry;
  }
}

const headPos = (who, t) => { const p = pathAt(ACTORS[who].path, t); return new THREE.Vector3(p.x, HEAD_H[who], p.z); };
const grooveAt = (who, t) => { const G = GROOVE[who]; let i = 0; while (i < G.length - 2 && G[i + 1][0] <= t) i++; return lerp(G[i][1], G[i + 1][1], ease(clamp((t - G[i][0]) / Math.max(.01, G[i + 1][0] - G[i][0])))); };
const bodyPt = (who, p) => { holders[who].updateMatrixWorld(true); return holders[who].localToWorld(V(...p)); };
const HOLD = { 'milo:showShirt': [-.3, 1.5, .3], 'milo:showShoes': [-.24, 1.28, .32], 'paco:readTag': [.17, 1.44, .3] };
function target(name, t, who) {
  if (name === 'milo' || name === 'paco') return headPos(name, t).add(V(0, .02, 0));
  if (name === 'cam') return camera.position.clone();
  if (name === 'grip') return grips.milo.R.getWorldPosition(V());
  if (name === 'street') { const h = headPos(who, t); return V(h.x + 3, h.y - .1, h.z + 1.2); }
  if (name === 'tag') return tag.getWorldPosition(V());
  if (POINT[name]) return POINT[name]();
  return null;
}
function ikTarget(spec, t, who) {
  const [kind, a, b, c] = spec.split(':');
  if (kind === 'rest') return restPos(a);
  if (kind === 'lift') return restPos(a).add(V(0, a === 'scarpe' ? .11 : HAT_S * .13, 0));
  if (kind === 'hold') return bodyPt(a, HOLD[a + ':' + b]);
  if (kind === 'point') { CH[a].J['sh' + b].updateWorldMatrix(true, false); const sh = CH[a].J['sh' + b].getWorldPosition(V()); return sh.clone().add(POINT[c]().sub(sh).normalize().multiplyScalar(.6)); }
  if (kind === 'lapel') return CH[a].J.chest.localToWorld(V(b === 'L' ? .085 : -.085, .05, .2));
  if (kind === 'face') return V().setFromMatrixPosition(rigidAt(CH[a].J.head, FIT[a + ':glasses']).multiply(offsetM([-.14, 0, -.03])));
  if (kind === 'crown') return new THREE.Vector3().setFromMatrixPosition(rigidAt(CH[a].J.head, FIT['paco:hat']).multiply(offsetM([0, .13, 0])));
  if (kind === 'tag') return tag.getWorldPosition(V()).add(V(0, .03, 0));
  return null;
}
const ctx = {
  beat0: BEATS[0], beat: .58, phase: 0, btAt, holders, headPos, mouth,
  groove: (t, who) => grooveAt(who, t),
  gazeTarget: (keys, t, who) => trackAt(keys.map(k => ({ ...k, v: target(k.v, t, who) })), t, (a, b, u) => a && b ? a.clone().lerp(b, u) : (b || a)),
  ikTarget, grip: (who, side) => grips[who][side],
};
const actors = { milo: makeActor(CH.milo, ACTORS.milo, ctx), paco: makeActor(CH.paco, ACTORS.paco, ctx) };

// —— carry ——
const OBJ = { maglietta: set.heroes.maglietta, scarpe: set.heroes.scarpe, cappello: set.heroes.cappello, glassesA, glassesB, tag };
const ITEM_OFF = {   // object origin relative to the grip, in an upright body-yawed frame
  maglietta: offsetM([0, .02, 0]), cappello: offsetM([0, -.13 * HAT_S, 0], [0, 0, 0], HAT_S), tag: offsetM([0, -.01, 0]),
  scarpe: offsetM([0, -.11, 0], [0, 90 * DEG, 0]), glasses: offsetM([.14, 0, .03]),
};
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function resolve(spec, t) {
  const [kind, a, b, c] = spec.split(':');
  if (kind === 'rest') return set.rest[a].clone();
  if (kind === 'hang' || kind === 'dangle' || kind === 'held') {
    const yaw = bodyYaw(holders[a]) + (c === 'maglietta' ? -12 * DEG : 0);
    return uprightAt(grips[a][b], V(), yaw).multiply(ITEM_OFF[c]);
  }
  if (kind === 'head') return rigidAt(CH[a].J.head, FIT[a + ':' + b]);
  if (kind === 'hat') {   // the tag hangs from the hat's brim (right side), upright, never scaled with the hat
    const hm = set.heroes.cappello.matrixWorld; hm.decompose(_p, _q, _s);
    const pos = V(-.16, .0, .04).multiply(_s).applyQuaternion(_q).add(_p);
    const yaw = new THREE.Euler().setFromQuaternion(_q, 'YXZ').y;
    return new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1));
  }
  return null;
}
const carry = makeCarry(resolve);
for (const key of ['maglietta', 'scarpe', 'cappello', 'glassesA', 'glassesB', 'tag']) carry.add(OBJ[key], CARRY[key]);
const objPos = name => name === 'jacket' ? CH.milo.J.chest.getWorldPosition(V()) : OBJ[name] ? OBJ[name].getWorldPosition(V()) : (POINT[name] ? POINT[name]() : null);

// —— post ——
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: .22, aoScale: 1.5, aoThickness: .7 });
post.bloom.strength = .12; post.bloom.threshold = 1.05;
post.vig.uniforms.amt.value = .22; post.vig.uniforms.warm.value = .09; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.sat.value = 1.07;

// —— cameras ——
const orbit = (c, az, el, d) => c.clone().add(V(Math.cos(el * DEG) * Math.sin(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG) * Math.cos(az * DEG)).multiplyScalar(d));
const yawOf = who => bodyYaw(holders[who]) / DEG;
// a camera in front of the singer, off the singer→listener line toward the street side (the face always visible)
function dialogAz(sp, li, off = 38) { const a = Math.atan2(li.x - sp.x, li.z - sp.z) / DEG; const A = a + off, B = a - off; return Math.cos(A * DEG) > Math.cos(B * DEG) ? A : B; }
function shotAt(t) { const f = QS.get('force'); if (f) return [t - 1, t + 1, f]; for (const s of SHOTS) if (t >= s[0] && t < s[1]) return s; return SHOTS.at(-1); }
function cam(t) {
  const [t0, t1, name] = shotAt(t), u = clamp((t - t0) / (t1 === 99 ? DUR - t0 : t1 - t0)), e = ease(u), sm = u * u * (3 - 2 * u);
  const Hm = headPos('milo', t), Hp = headPos('paco', t), mid = Hm.clone().lerp(Hp, .5);
  let pos, look, fov = 32, focus = mid, aper = 16;
  switch (name) {
    case 'open': { const c = mid.clone().add(V(-.05, -.42, 0)); pos = orbit(c, lerp(-8, -2, sm), 5, lerp(3.75, 3.45, sm)); look = c; fov = 40; aper = 7; break; }
    case 'pacoCU': { const c = Hp.clone().add(V(0, -.26, 0)); pos = orbit(c, dialogAz(Hp, Hm), 2, lerp(2.9, 2.75, sm)); look = c; fov = 30; focus = Hp; aper = 22; break; }
    case 'miloCU': { const c = Hm.clone().add(V(0, -.3, 0)); pos = orbit(c, dialogAz(Hm, Hp), 2, lerp(3.1, 2.95, sm)); look = c; fov = 30; focus = Hm; aper = 20; break; }
    case 'pacoCU2': { const c = Hp.clone().add(V(0, -.24, 0)); pos = orbit(c, dialogAz(Hp, Hm, 30), 0, lerp(2.75, 2.55, sm)); look = c; fov = 30; focus = Hp; aper = 24; break; }
    case 'miloPush': { const c = Hm.clone().add(V(0, -.32, 0)); pos = orbit(c, dialogAz(Hm, Hp, 32), 3, lerp(3.4, 2.8, e)); look = c; fov = 30; focus = Hm; aper = 20; break; }
    case 'dropWide': { const k = ease(clamp((t - BEAT_DROP) / .6)); const c = Hm.clone().add(V(0, -.25, 0)).lerp(mid.clone().add(V(-.25, -.5, 0)), k); pos = orbit(c, lerp(14, -4, sm), lerp(3, -7, k), lerp(2.7, 4.2, k)); look = c.clone().add(V(0, lerp(0, .1, k), 0)); fov = lerp(30, 42, k); aper = lerp(18, 8, k); break; }
    case 'miloShirt': { const sp = OBJ.maglietta.getWorldPosition(V()).add(V(0, -.2, 0)); const c = Hm.clone().lerp(sp, .45); pos = orbit(c, lerp(16, 8, sm), -3, lerp(3.1, 2.9, sm)); look = c; fov = 34; focus = Hm; aper = 16; break; }
    case 'pacoRack': { const c = Hp.clone().add(V(-.15, -.32, 0)); pos = orbit(c, lerp(-62, -54, sm), 3, lerp(2.7, 2.55, sm)); look = c; fov = 36; focus = Hp; aper = 14; break; }
    case 'trousers': { const c = mid.clone().lerp(POINT.pantaloni(), .3).add(V(0, -.25, 0)); pos = orbit(c, lerp(-10, -2, sm), -4, 3.7); look = c; fov = 40; aper = 7; break; }
    case 'trackWalk': { const x = (Hm.x + Hp.x) / 2; pos = V(x + lerp(.6, .2, sm), 1.2, 2.55); look = V(x - .1, 1.08, -.8); fov = 42; aper = 6; break; }
    case 'miloShoes': { const c = Hm.clone().add(V(0, -.45, 0)); pos = orbit(c, 24, 6, 3.0); look = c; fov = 34; focus = Hm; aper = 14; break; }
    case 'shoesInsert': { const sp = OBJ.scarpe.getWorldPosition(V()); const c = sp.clone().lerp(Hm, .5); pos = orbit(c, yawOf('milo') - 22 + lerp(-3, 3, sm), -2, lerp(1.95, 1.8, sm)); look = c; fov = 32; focus = sp; aper = 20; break; }
    case 'pacoJacket': { const c = Hp.clone().lerp(Hm, .4).add(V(0, -.42, 0)); pos = orbit(c, dialogAz(Hp, Hm, 40), 3, lerp(3.4, 3.2, sm)); look = c; fov = 38; focus = Hp; aper = 12; break; }
    case 'jacketLow': { const c = Hm.clone().add(V(0, -.62, 0)); pos = orbit(c, 22, -7, lerp(3.4, 3.0, sm)); look = c.clone().add(V(0, .14, 0)); fov = 36; focus = Hm; aper = 12; break; }
    case 'hatTrack': { const c = Hp.clone().add(V(0, -.38, 0)); pos = orbit(c, lerp(-30, -14, sm), 4, lerp(2.8, 2.6, sm)); look = c; fov = 36; focus = Hp; aper = 12; break; }
    case 'mirror': { const n = set.mirrorN, tg = V(n.z, 0, -n.x); pos = Hp.clone().add(n.clone().multiplyScalar(lerp(1.75, 1.6, sm))).add(tg.multiplyScalar(-.2)).add(V(0, .62, 0)); look = V(.5, 1.28, -1.35); fov = 42; focus = POINT.mirror(); aper = 8; break; }   // high over the mouse's shoulder: his head low in frame, the mirror (live reflection) and the singing cat above it
    case 'glassesTwo': { const c = mid.clone().add(V(-.1, -.35, 0)); pos = orbit(c, lerp(34, 24, sm), 3, lerp(3.2, 2.95, sm)); look = c; fov = 40; aper = 8; break; }
    case 'miloCool': { const c = Hm.clone().add(V(0, -.36, 0)); pos = orbit(c, yawOf('milo') + lerp(-14, 8, sm), -5, lerp(2.8, 2.6, sm)); look = c.clone().add(V(0, .05, 0)); fov = 32; focus = Hm; aper = 16; break; }
    case 'pacoHero': { const c = Hp.clone().add(V(0, -.45, 0)); pos = orbit(c, yawOf('paco') + 6, -11, lerp(2.9, 2.25, e)); look = c.clone().add(V(0, .12, 0)); fov = 34; focus = Hp; aper = 16; break; }
    case 'twoStyle': { const c = mid.clone().add(V(0, -.38, 0)); pos = orbit(c, lerp(-16, -6, sm), 2, lerp(3.3, 3.1, sm)); look = c; fov = 40; aper = 8; break; }
    case 'pacoTag': { const c = Hp.clone().add(V(.02, -.16, 0)); pos = orbit(c, yawOf('paco') - 4, 1, lerp(2.3, 2.1, sm)); look = c; fov = 30; focus = Hp; aper = 22; break; }
    case 'miloLaugh': { const c = Hm.clone().add(V(0, -.32, 0)); pos = orbit(c, yawOf('milo') - 18, 0, lerp(2.8, 2.65, sm)); look = c; fov = 30; focus = Hm; aper = 20; break; }
    case 'reaction': { const c = mid.clone().add(V(0, -.38, 0)); pos = orbit(c, lerp(-4, 4, sm), 3, 3.2); look = c; fov = 40; aper = 8; break; }
    case 'strut': { const x = (Hm.x + Hp.x) / 2; pos = V(x + lerp(1.1, -.2, sm), .8, 2.75); look = V(x, 1.15, -.6); fov = 42; aper = 6; break; }
    default: { const x = (Hm.x + Hp.x) / 2, c = V(x, 1.15, -.62); pos = orbit(c, lerp(-2, 6, e), lerp(2, 16, e), lerp(3.4, 6.0, e)); look = c.clone().add(V(0, lerp(0, .5, e), 0)); fov = lerp(40, 44, e); aper = lerp(7, 4, e); }
  }
  camera.fov = fov; camera.position.copy(pos); camera.lookAt(look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  post.dof.focus = camera.position.distanceTo(focus); post.dof.aper = aper; post.dof.maxCoc = 9;
  set.refl.visible = name === 'mirror';
  return name;
}

// —— the scene at time t (no drawing) ——
function poseAt(t) {
  actors.milo.update(t); actors.paco.update(t);
  carry.update(t);
  const shot = cam(t);
  actors.milo.update(t); actors.paco.update(t);   // gaze 'cam' reads this frame's camera
  carry.update(t);
  return shot;
}

// —— kinetic typography: elements built once, positions solved once per element ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const kin = makeKinetic({ g, W, H, SC });
const SAFE = safeArea(W, H);
const project = v => { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, z: p.z }; };
function faceRect(who, t, grow = 1) {   // the head on screen, a little generous
  const h = headPos(who, t), c = project(h), top = project(h.clone().add(V(0, .3, 0))), r = Math.max(30, Math.abs(c.y - top.y)) * grow;
  return { x0: c.x - r * 1.2, x1: c.x + r * 1.2, y0: c.y - r * 1.3, y1: c.y + r * 1.05, weight: 20 };   // never on a face
}
const OBJ_C = { mirror: [0, .02, 0, .5], jacket: [0, -.12, 0, .34], maglietta: [0, -.32, 0, .34], pantaloni: [0, -.36, 0, .36], scarpe: [0, -.06, 0, .2], cappello: [0, .05, 0, .16], tag: [0, -.05, 0, .1], glassesA: [0, 0, 0, .12], glassesB: [0, 0, 0, .1] };
function objRect(name, rad = .2) { const oc = OBJ_C[name]; if (oc) rad = oc[3]; const p0 = objPos(name); const p = p0 && oc ? p0.add(V(oc[0], oc[1], oc[2])) : p0; if (!p) return null; const c = project(p), e = project(p.clone().add(V(0, rad, 0))); const r = Math.abs(c.y - e.y); return { x0: c.x - r, x1: c.x + r, y0: c.y - r, y1: c.y + r, weight: 4, c }; }
const VOC = Object.fromEntries(lyrics.vocab.map(v => [v.it, v]));
const ITEM_OF = { maglietta: 'maglietta', pantaloni: 'pantaloni', scarpe: 'scarpe', cappello: 'cappello', 'occhiali da sole': 'glassesA', giacca: 'jacket' };
const COLOR_OF = { maglietta: WORD_COL.maglietta, pantaloni: WORD_COL.pantaloni, scarpe: WORD_COL.scarpe, giacca: WORD_COL.giacca, cappello: WORD_COL.cappello, 'occhiali da sole': WORD_COL.occhiali };
const norm = w => w.toLowerCase().replace(/[¿?¡!,.]/g, '');
const ELS = { lines: [], heroes: [], accents: [] };
const cutAfter = t => (SHOTS.find(sh => sh[0] > t) ?? [99])[0];   // text leaves at the first cut after its line ends
// sample times for an element living over [t0, t1]: its start and the start of every shot it crosses
const lifeSamples = (t0, t1) => [t0 + .05, ...SHOTS.filter(s => s[0] > t0 + .05 && s[0] < t1).map(s => s[0] + .05), (t0 + t1) / 2];
function obstaclesOver(t0, t1, withObjects) {
  const out = [];
  for (const ts of lifeSamples(t0, t1)) {
    poseAt(ts);
    out.push(faceRect('milo', ts), faceRect('paco', ts));
    if (withObjects) for (const it of withObjects) { const r = objRect(it); if (r && (it === 'jacket' || it === 'mirror' || OBJ[it]?.visible) && r.c.z < 1 && r.c.x > -50 && r.c.x < W + 50 && r.c.y > -50 && r.c.y < H + 50) out.push(r); }
  }
  return out;
}
function lineWords(Ln, spec) {
  return Ln.words.map(w => {
    const n = norm(w.w); let col = null, big = false;
    if (Ln.lang === 'it' || w.lang === 'it') for (const v of lyrics.vocab) if (n.startsWith(norm(v.it).split(' ')[0]) && v.a === Ln.id) col = COLOR_OF[v.it];
    if (spec.big && spec.big.some(b => norm(b) === n)) { big = true; col = KPAL.blue; }
    return { ...w, col, big };
  });
}
function buildTypography() {
  const Ls = lyrics.lines;
  const heroLine = {};   // answer line id -> its laid-out line (shown as one block with the hero, no translation row)
  // heroes first (lines avoid them)
  for (const v of lyrics.vocab) {
    const spec = TYPO.heroes[v.it]; const ans = Ls.find(l => l.id === v.a);
    const hero = { text: v.it.toUpperCase(), color: COLOR_OF[v.it], t0: v.t_it, t1: Math.min(ans.t1 + .35, cutAfter(ans.t1 - .05) - .04), hits: v.hits.slice(1), style: spec.style, from: spec.from, tilt: spec.tilt, src: v.es, srcT: v.t_it, size: spec.size ? spec.size * SC : undefined };
    if (spec.syll) { const w0 = ans.words.find(w => norm(w.w).startsWith(norm(v.it).split(' ')[0])); hero.syll = [{ text: spec.syll[0], t: w0.t0 }, { text: spec.syll[1], t: w0.t0 + (w0.t1 - w0.t0) * .5 }]; }
    const item = ITEM_OF[v.it];
    const baseSize = hero.size ?? kin.L.hero;
    const hl = { ...ans, words: lineWords(ans, TYPO.lines[ans.id] || {}), tr: null }, hlay = kin.layoutLine(hl, W * .8);
    heroLine[ans.id] = { line: hl, lay: hlay };
    const obs = obstaclesOver(hero.t0, hero.t1, item ? [item, ...(item === 'cappello' ? ['mirror'] : [])] : []);
    poseAt(hero.t0 + .05);
    let m, pl, gap;
    for (const k of [1, .82, .68, .56]) {   // shrink the hero until the block fits without touching a face
      hero.size = baseSize * k; m = kin.measureHero(hero);
      gap = 34 * SC + Math.abs(Math.sin((hero.tilt ?? 0) * DEG)) * m.w / 2 + .07 * m.px;
      const size = { w: Math.max(m.w * 1.07, hlay.w) + 30 * SC, h: m.h + gap + hlay.h };
      const band = { x0: 0, x1: W, y0: H * .62, y1: H * .8, weight: 5 };
      const or = item ? objRect(item) : null;
      let cands;
      if (or) cands = [{ x: or.c.x, y: or.y0 - size.h / 2 - 20 * SC }, { x: W / 2, y: or.y0 - size.h / 2 - 20 * SC }, { x: W * .3, y: H * .3 }, { x: W * .7, y: H * .3 }, { x: W / 2, y: H * .2 }, { x: W / 2, y: H * .5 }, { x: or.c.x, y: or.y1 + size.h / 2 + 20 * SC }];
      else { const f = faceRect('milo', hero.t0); cands = [{ x: W / 2, y: f.y0 - size.h / 2 - 30 * SC }, { x: W / 2, y: H * .22 }, { x: W / 2, y: H * .5 }, { x: W / 2, y: f.y1 + size.h / 2 + 40 * SC }]; }
      for (const yy of [.2, .28, .36, .46, .54, .66, .72]) for (const xx of [.5, .38, .62]) cands.push({ x: W * xx, y: H * yy });
      pl = kin.placeBlock(size, cands, [...obs, band, ...(or ? [or] : [])], SAFE);
      if (pl.covered < 20) break;
    }
    const hpos = { x: pl.x, y: pl.rect.y0 + m.h / 2 };
    ELS.heroes.push({ hero, m, pos: hpos, rect: pl.rect, covered: pl.covered });
    heroLine[ans.id].pos = { x: pl.x, y: pl.rect.y0 + m.h + gap + hlay.h / 2 };
    ELS.accents.push({ t: hero.t0, x: pl.x + Math.min(m.w, W * .78) / 2 + 10 * SC, y: pl.rect.y0 + m.h * .35, color: hero.color, dir: -1 });
  }
  Ls.forEach((Ln, i) => {
    const spec = TYPO.lines[Ln.id] || { place: 'low', style: 'pop' };
    const hb = heroLine[Ln.id];
    const line = hb ? hb.line : { ...Ln, words: lineWords(Ln, spec), tr: Ln.tr?.text };
    const lay = hb ? hb.lay : kin.layoutLine(line, W * .8);
    const nx = Ls[i + 1], tOut = Math.min(Ln.t1 + .5, nx ? nx.t0 - .1 : Ln.t1 + .9, cutAfter(Ln.t1 - .05) - .04);
    const t0 = Ln.words[0].t0;
    if (hb) { ELS.lines.push({ line, lay, pos: hb.pos, style: spec.style, tOut, covered: 0 }); return; }
    const size = { w: lay.w + 30 * SC, h: lay.h + 20 * SC };
    const obs = obstaclesOver(t0, tOut, ['maglietta', 'scarpe', 'cappello', 'tag']);
    for (const he of ELS.heroes) if (he.hero.t0 < tOut && he.hero.t1 > t0) obs.push({ ...he.rect, weight: 9 });
    const low = [{ x: W / 2, y: H * .74 }, { x: W / 2, y: H * .69 }, { x: W / 2, y: H * .63 }, { x: W / 2, y: H * .56 }, { x: W / 2, y: H * .2 }, { x: W / 2, y: H * .3 }];
    const high = [{ x: W / 2, y: H * .2 }, { x: W / 2, y: H * .26 }, { x: W / 2, y: H * .33 }, { x: W / 2, y: H * .74 }, { x: W / 2, y: H * .68 }];
    const pl = kin.placeBlock(size, spec.place === 'high' ? high : low, obs, SAFE);
    ELS.lines.push({ line, lay, pos: pl, style: spec.style, tOut, covered: pl.covered });
  });
}
buildTypography();
function hud(t) { g.clearRect(0, 0, W, H); if (QS.get('nohud')) return; kin.draw(t, ELS); }

// —— render ——
function render(t) {
  const shot = poseAt(t);
  set.update(t);
  if (!QS.get('dry')) { post.composer.render(); hud(t); }
  window.SHOT = shot;
}
const FROM = +(QS.get('from') ?? 0);
window.DUR = +(QS.get('dur') ?? DUR) - FROM;
window.render = t => render(t + FROM);
render(+(QS.get('t') ?? 12));
window.DBG = { scene, camera, CH, actors, headPos, grips, carry, OBJ, set, mouth, lyrics, ELS, poseAt, ikTarget, project };
window.READY = true;
