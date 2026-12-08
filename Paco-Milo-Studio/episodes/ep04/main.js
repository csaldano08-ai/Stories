// Episode 04 — Freestyle italiano ("Piano, piano"). 1080×1920, 30 fps, deterministic in t (window.render(t) draws any
// frame alone). The master soundtrack is never touched; mouths move only from the isolated vocal stem + aligned words.
// New in ep04: the FLUID acting layer (engine/act.js), fingertip IK on keys and pads driven by one press schedule that
// also sinks the keys and lights the pads, the studio set, light accents on the drop/beat, the MICROFONO→¿TELÉFONO?
// typographic swap and beat-synced typography for RITMO / RIMA. ?fluid=0 renders the same staging with the old layer.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { buildMilo } from '../../assets/characters/models/milo.js';
import { buildPaco } from '../../assets/characters/models/paco.js';
import { buildStudio } from '../../assets/environments/studio.js';
import { WORD_COL } from '../../assets/props/music.js';
import { lightRig } from '../../assets/lighting/studio.js';
import { clamp, lerp, sstep, DEG } from '../../engine/facet.js';
import { makeActor, makeLipsync, trackAt, pathAt, ease } from '../../engine/act.js';
import { makeCarry, uprightAt, rigidAt, offsetM, bodyYaw } from '../../engine/carry.js';
import { makeKinetic, safeArea, KPAL } from '../../engine/kinetic.js';
import { ACTORS, GROOVE, CARRY, SHOTS, TYPO, HEAD_H, DUR, BEAT_DROP, SPOT, MIC } from './timeline.js';

const QS = new URLSearchParams(location.search);
const W = innerWidth, H = innerHeight, SSAA = +(QS.get('ssaa') ?? 1), SC = H / 1920;
if (QS.get('fluid') === '0') for (const w of ['milo', 'paco']) ACTORS[w].fluid = false;   // before/after comparison
await document.fonts.load('800 60px "Barlow Condensed"'); await document.fonts.load('900 60px Montserrat'); await document.fonts.load('700 60px Montserrat'); await document.fonts.load('600 60px Montserrat');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#2b2f3c');
const camera = new THREE.PerspectiveCamera(34, W / H, .05, 200);
const V = (...a) => new THREE.Vector3(...a);

const set = buildStudio(scene);
const L = lightRig(scene, 'golden', { extent: 5, target: [0, .5, -1.2], shadowMap: 3072, shadowSoft: 3 });
L.key.position.set(-2.6, 4.2, 3.6); L.key.color.set('#ffe2bf'); L.key.intensity = 2.15; L.hemi.color.set('#c9c3e8'); L.hemi.groundColor.set('#5a4636'); L.hemi.intensity = .6; L.key.target.position.set(0, .6, -1.2);

// —— cast (series design reused exactly) ——
const CH = { milo: buildMilo('A'), paco: buildPaco('A') };
const holders = {};
for (const w of ['milo', 'paco']) { holders[w] = new THREE.Group(); holders[w].add(CH[w].root); scene.add(holders[w]); }
// grip (inside the closed hand) and fingertip (index tip, for keys and pads) under each wrist
const GRIP = { milo: [0, -.15, .025], paco: [0, -.125, .02] }, TIP = { milo: [0, -.212, .03], paco: [0, -.172, .026] };
const grips = {}, tips = {};
for (const w of ['milo', 'paco']) { grips[w] = {}; tips[w] = {}; for (const s of ['L', 'R']) { const g = new THREE.Group(); g.position.set(...GRIP[w]); CH[w].J['wr' + s].add(g); grips[w][s] = g; const p = new THREE.Group(); p.position.set(...TIP[w]); CH[w].J['wr' + s].add(p); tips[w][s] = p; } }
const FIT = { 'paco:hp': offsetM([0, .19, -.012], [0, 0, 0]) };   // headphones on the mouse: cups at the head's equator, band in front of the ears

// —— data ——
const lyrics = await (await fetch(new URL('lyrics_timeline.json', import.meta.url))).json();
const env = await (await fetch(new URL('../../audio/ep04/analysis/vocal_env.json', import.meta.url))).json();
const BEATS = (await (await fetch(new URL('../../audio/ep04/analysis/beats.json', import.meta.url))).json()).beats;
const mouth = makeLipsync(lyrics, env);
function btAt(t) {
  const B = BEATS, n = B.length, med = (B[n - 1] - B[0]) / (n - 1);
  if (t <= B[0]) return (t - B[0]) / med;
  if (t >= B[n - 1]) return n - 1 + (t - B[n - 1]) / med;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B[m] <= t) lo = m; else hi = m; }
  return lo + (t - B[lo]) / (B[lo + 1] - B[lo]);
}
const beatsIn = (a, b) => BEATS.filter(x => x >= a && x <= b);

// —— the press schedule: fingers and instrument read the same list ——
const PRESS = [{ kind: 'pad', i: 9, t0: BEAT_DROP - .005, t1: BEAT_DROP + .14, ch: 'drop' }];
{
  const KEYSEQ = [2, 4, 5, 4, 7, 5, 4, 2];
  beatsIn(24.9, 26.95).forEach((b, n) => PRESS.push({ kind: 'key', i: KEYSEQ[n % KEYSEQ.length], t0: b, t1: b + .2, ch: 'keys' }));
  const PR = [12, 13, 8, 13], PL = [1, 5, 0, 4];
  for (const [a, c] of [[29.35, 31.5], [47.9, 60.4]]) beatsIn(a, c).forEach((b, n) => {
    PRESS.push({ kind: 'pad', i: PR[n % 4], t0: b, t1: b + .13, ch: 'R' });
    const half = b + (BEATS[1] - BEATS[0]) / 2; if (half < c) PRESS.push({ kind: 'pad', i: PL[n % 4], t0: half, t1: half + .12, ch: 'L' });
  });
}
const padPos = i => set.anchors.pad(i), keyPos = i => set.anchors.key(i);
// fingertip path for one channel: hover over the next target, strike down fast at its time, hold, lift
function fingerAt(ch, t) {
  const L = PRESS.filter(p => p.ch === ch); if (!L.length) return null;
  let i = L.findIndex(p => p.t1 > t); if (i < 0) i = L.length - 1;
  const p = L[i], at = q => (q.kind === 'key' ? keyPos(q.i) : padPos(q.i)), hov = ch === 'keys' ? .028 : .035;
  const tgt = at(p), prev = i > 0 ? L[i - 1] : null;
  if (t >= p.t0) { const d = t < p.t1 - .05 ? 1 : 1 - (t - (p.t1 - .05)) / .05; return tgt.add(V(0, -.003 * d + hov * (1 - d), 0)); }
  const from = prev ? at(prev) : tgt.clone(), s0 = prev ? prev.t1 : p.t0 - .3, u = clamp((t - s0) / Math.max(.05, p.t0 - .06 - s0));
  const hover = from.lerp(tgt, ease(u)).add(V(0, hov + Math.sin(Math.PI * u) * .015, 0));
  const k = clamp((t - (p.t0 - .06)) / .06);   // the strike accelerates into the key
  return hover.add(V(0, -hov * k * k, 0));
}

// —— named points ——
const restPos = k => new THREE.Vector3().setFromMatrixPosition(set.rest[k]);
const OBJ = { mic: set.heroes.mic, phone: set.heroes.phone, headphones: set.heroes.headphones, guitar: set.heroes.guitar };
const POINT = {
  mic: () => restPos('mic'), pad: () => padPos(9), keys: () => keyPos(6), drum: () => padPos(6), guitar: () => restPos('guitar').add(V(0, .2, 0)),
  hp: () => restPos('headphones'), headphones: () => OBJ.headphones.getWorldPosition(V()), phone: () => OBJ.phone.getWorldPosition(V()), micStand: () => set.anchors.micHead(),
  screen: () => set.anchors.screen(),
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

// the mic stand: capsule at chin height at the mouse's right-front, from his real facing at the mic spot
{
  const ry = trackAt(ACTORS.paco.facing, 5, (a, b, u) => ({ ry: lerp(a.ry, b.ry, u) })).ry * DEG;
  const [sx, sz] = MIC.spot, f = V(Math.sin(ry), 0, Math.cos(ry)), r = V(-Math.cos(ry), 0, Math.sin(ry));
  const head = V(sx, MIC.y, sz).addScaledVector(f, MIC.fwd).addScaledVector(r, MIC.right);
  set.placeMic(head, V(sx, MIC.y, sz));
}
const headPos = (who, t) => { const p = pathAt(ACTORS[who].path, t); return new THREE.Vector3(p.x, HEAD_H[who], p.z); };
const grooveAt = (who, t) => { const G = GROOVE[who]; let i = 0; while (i < G.length - 2 && G[i + 1][0] <= t) i++; return lerp(G[i][1], G[i + 1][1], ease(clamp((t - G[i][0]) / Math.max(.01, G[i + 1][0] - G[i][0])))); };
const bodyPt = (who, p) => { holders[who].updateMatrixWorld(true); return holders[who].localToWorld(V(...p)); };
const HOLD = { 'milo:showMic': [-.14, 1.5, .27], 'milo:showGuitar': [-.26, 1.36, .34], 'paco:phone': [.2, 1.42, .26] };
const GUITAR_NECK = new THREE.Vector3(0, .5, .03);
function target(name, t, who) {
  if (name === 'milo' || name === 'paco') return headPos(name, t).add(V(0, .02, 0));
  if (name === 'cam') return camera.position.clone();
  if (POINT[name]) return POINT[name]();
  return null;
}
function hpCup(side) { const m = rigidAt(CH.paco.J.head, FIT['paco:hp']); return V().setFromMatrixPosition(m.multiply(offsetM([side === 'R' ? -.31 : .31, 0, 0]))); }
function ikTarget(spec, t, who) {
  const [kind, a, b] = spec.split(':');
  if (kind === 'rest') return restPos(a);
  if (kind === 'padStrike') return fingerAt('drop', t);
  if (kind === 'keyPlay') return fingerAt('keys', t);
  if (kind === 'padPlay') return fingerAt(a, t);
  if (kind === 'hold') return bodyPt(a, HOLD[a + ':' + b]);
  if (kind === 'pocket') return bodyPt(a, [b === 'L' ? .19 : -.19, .8, .03]);
  if (kind === 'neck') return GUITAR_NECK.clone().applyMatrix4(set.rest.guitar);
  if (kind === 'lift') return restPos(a).add(V(0, .06, 0));
  if (kind === 'cupR') return hpCup('R');
  if (kind === 'cupL') return hpCup('L');
  return null;
}
const ctx = {
  beat0: BEATS[0], beat: BEATS[1] - BEATS[0], phase: 0, btAt, holders, headPos, mouth,
  groove: (t, who) => grooveAt(who, t),
  gazeTarget: (keys, t, who) => trackAt(keys.map(k => ({ ...k, v: target(k.v, t, who) })), t, (a, b, u) => a && b ? a.clone().lerp(b, u) : (b || a)),
  ikTarget, grip: (who, side, tip) => (tip ? tips : grips)[who][side],
};
const actors = { milo: makeActor(CH.milo, ACTORS.milo, ctx), paco: makeActor(CH.paco, ACTORS.paco, ctx) };

// —— carry ——
const ITEM_OFF = {   // object origin relative to the grip, in an upright body-yawed frame
  mic: offsetM([0, 0, 0], [-14 * DEG, 0, 0]), phone: offsetM([0, .06, .01], [0, 205 * DEG, 0], 1.35),
  headphones: offsetM([0, -.2, 0], [0, 0, 0]), guitar: offsetM([0, -.5, -.03], [8 * DEG, 0, 0]),
};
function resolve(spec, t) {
  const [kind, a, b, c] = spec.split(':');
  if (kind === 'none') return null;
  if (kind === 'rest') return set.rest[a].clone();
  if (kind === 'hold') return uprightAt(grips[a][b], V(), bodyYaw(holders[a])).multiply(ITEM_OFF[c]);
  if (kind === 'head') return rigidAt(CH[a].J.head, FIT[a + ':' + b]);
  return null;
}
const carry = makeCarry(resolve);
for (const key of ['mic', 'phone', 'headphones', 'guitar']) carry.add(OBJ[key], CARRY[key]);
const objPos = name => OBJ[name] ? OBJ[name].getWorldPosition(V()) : (POINT[name] ? POINT[name]() : null);

// —— post ——
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: .2, aoScale: 1.4, aoThickness: .7 });
post.bloom.strength = .22; post.bloom.threshold = .9;
post.vig.uniforms.amt.value = .26; post.vig.uniforms.warm.value = .06; post.vig.uniforms.contrast.value = .08; post.vig.uniforms.sat.value = 1.08;

// —— light accents: dim in the spoken intro, bloom on the drop, breathe gently with the beat ——
function lights(t) {
  const drop = clamp((t - BEAT_DROP) / .08), settle = Math.exp(-Math.max(0, t - BEAT_DROP) * 2.2);
  const bt = btAt(t), beatPulse = t > BEAT_DROP ? Math.exp(-6 * (bt - Math.floor(bt))) * .25 : 0;
  const k = .35 + drop * (.75 + .8 * settle + beatPulse), fade = 1 - clamp((t - 59.6) / 1.1) * .5;
  set.accent.purple.intensity = 4.5 * k * fade; set.accent.blue.intensity = 3.8 * k * fade; set.accent.orange.intensity = 2.6 * k * fade;
  set.ledMats.forEach((m, i) => m.emissiveIntensity = (.5 + 1.1 * k) * (i === 2 ? .8 : 1));
}

// —— cameras ——
const orbit = (c, az, el, d) => c.clone().add(V(Math.cos(el * DEG) * Math.sin(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG) * Math.cos(az * DEG)).multiplyScalar(d));
const yawOf = who => bodyYaw(holders[who]) / DEG;
const frontAz = (who, k = .55) => { const y = yawOf(who); return y + wrap(0 - y) * k; };   // between his facing and the room's front (+z)
const DESK_Z = -2.5;   // desk-reverse cameras live above the instruments, between the desk and the back wall
function dialogAz(sp, li, off = 38) { const a = Math.atan2(li.x - sp.x, li.z - sp.z) / DEG; const A = a + off, B = a - off; return Math.cos(A * DEG) > Math.cos(B * DEG) ? A : B; }
function shotAt(t) { const f = QS.get('force'); if (f) return [t - 1, t + 1, f]; for (const s of SHOTS) if (t >= s[0] && t < s[1]) return s; return SHOTS.at(-1); }
function cam(t) {
  const [t0, t1, name] = shotAt(t), u = clamp((t - t0) / (t1 === 99 ? DUR - t0 : t1 - t0)), e = ease(u), sm = u * u * (3 - 2 * u);
  const Hm = headPos('milo', t), Hp = headPos('paco', t), mid = Hm.clone().lerp(Hp, .5);
  let pos, look, fov = 32, focus = mid, aper = 16;
  switch (name) {
    case 'enter': { const c = Hp.clone().lerp(V(.8, 1.0, -.6), .5).add(V(0, -.25, 0)); pos = V(lerp(-.45, -.25, sm), 1.32, lerp(2.0, 1.85, sm)); look = c; fov = 44; focus = Hp; aper = 9; break; }   // the mouse walks in towards camera-left, the cat at the desk in depth
    case 'miloCU': { const c = Hm.clone().add(V(0, -.3, 0)); pos = orbit(c, dialogAz(Hm, Hp), 2, lerp(2.9, 2.75, sm)); look = c; fov = 30; focus = Hm; aper = 20; break; }
    case 'pacoCU': { const c = Hp.clone().add(V(0, -.26, 0)); pos = orbit(c, dialogAz(Hp, Hm, 40), 1, lerp(2.7, 2.55, sm)); look = c; fov = 30; focus = Hp; aper = 22; break; }   // 40° off the line to the cat (was 62°: his head turned to the cat showed in profile with the mic at the throat)
    case 'miloPad': { const pd = padPos(9), c = pd.clone().lerp(Hm, .5); pos = V(lerp(.98, .85, e), lerp(1.78, 1.7, e), -2.45); look = c; fov = 46; focus = Hm; aper = 12; break; }   // diagonal from behind the desk: his face and the finger coming down
    case 'dropWide': { const k = ease(clamp((t - BEAT_DROP) / .75)); const c = mid.clone().add(V(-.05, lerp(-.3, -.48, k), 0)); pos = orbit(c, lerp(-4, 6, sm), lerp(2, -6, k), lerp(2.2, 3.9, k)); look = c.clone().add(V(0, lerp(0, .06, k), 0)); fov = lerp(36, 42, k); aper = lerp(14, 8, k); break; }   // on the hit: pull back to both
    case 'miloMic': { const mp = OBJ.mic.getWorldPosition(V()), c = Hm.clone().lerp(mp, .35).add(V(0, -.12, 0)); pos = orbit(c, dialogAz(Hm, Hp, 30), 2, lerp(2.5, 2.35, sm)); look = c; fov = 32; focus = Hm; aper = 18; break; }
    case 'phoneGag': { const c = mid.clone().add(V(.1, -.32, 0)); pos = orbit(c, lerp(8, 14, sm), 3, lerp(3.2, 3.0, sm)); look = c; fov = 38; focus = Hp; aper = 10; break; }
    case 'pacoHp': { const c = Hp.clone().add(V(0, -.3, 0)); pos = V(lerp(2.18, 2.12, sm), 1.52, lerp(-1.8, -1.72, sm)); look = c; fov = 46; focus = Hp; aper = 10; break; }   // from the table side: his face as the headphones go on
    case 'twoCuffie': { const c = mid.clone().add(V(0, -.4, 0)); pos = orbit(c, lerp(4, 12, sm), 2, lerp(3.4, 3.2, sm)); look = c; fov = 40; aper = 8; break; }
    case 'guitarTrack': { const x = lerp(Hm.x, Hp.x, .5); pos = V(x + lerp(.2, -.05, sm), 1.22, 1.55); look = V(x, 1.02, -1.0); fov = 46; aper = 7; break; }
    case 'miloGuitar': { const gp = OBJ.guitar.getWorldPosition(V()), c = Hm.clone().lerp(gp, .45); pos = orbit(c, dialogAz(Hm, Hp, 28), 0, lerp(2.9, 2.7, sm)); look = c; fov = 34; focus = Hm; aper = 14; break; }
    case 'airGuitar': { const c = Hp.clone().lerp(Hm, .5).add(V(0, -.5, 0)); pos = orbit(c, lerp(18, 26, sm), -10, lerp(3.4, 3.2, sm)); look = c.clone().add(V(0, .14, 0)); fov = 36; focus = Hp; aper = 14; break; }   // low angle on both: the mouse's rock pose and the cat singing with the guitar beside him (was centred on the mouse, whose head hid the singer)
    case 'pacoKeys': { const c = Hp.clone().add(V(0, -.3, 0)); pos = orbit(c, lerp(-58, -48, sm), 3, lerp(2.5, 2.35, sm)); look = c; fov = 36; focus = Hp; aper = 12; break; }
    case 'keysInsert': { const k5 = keyPos(5), c = k5.clone().add(V(0, .16, .12)); pos = k5.clone().add(V(lerp(.48, .4, sm), .5, -.44)); look = c; fov = 48; focus = k5; aper = 12; break; }   // behind the keyboard, right of the screen: the finger on the keys
    case 'twoKeys': { const c = Hm.clone().lerp(Hp, .35).add(V(0, -.38, 0)); pos = V(lerp(.75, .62, sm), 1.78, -2.45); look = c; fov = 46; focus = Hm; aper = 10; break; }   // diagonal from behind the desk: the cat sings at the keys, the mouse beside him
    case 'pacoDrum': { const c = Hp.clone().add(V(-.12, -.3, 0)); pos = orbit(c, lerp(8, 18, sm), 3, lerp(2.6, 2.45, sm)); look = c; fov = 34; focus = Hp; aper = 14; break; }
    case 'padsInsert': { const pd = padPos(6), c = pd.clone().add(V(0, .16, .12)); pos = pd.clone().add(V(lerp(.42, .34, sm), .5, -.44)); look = c; fov = 48; focus = pd.clone().add(V(0, .05, .05)); aper = 9; break; }
    case 'drumTwo': { const c = mid.clone().add(V(0, -.4, 0)); pos = V(lerp(1.0, .9, sm), 1.85, -2.45); look = c; fov = 48; aper = 8; break; }   // diagonal from behind the desk's right end
    case 'centerLow': { const k = ease(clamp((t - t0) / 1.2)); const c = mid.clone().add(V(0, -.5, 0)); pos = orbit(c, lerp(-14, -4, sm), lerp(-2, -8, k), lerp(3.8, 3.2, k)); look = c.clone().add(V(0, .1, 0)); fov = 40; aper = 8; break; }
    case 'rhythmOrbit': { const c = mid.clone().add(V(0, -.42, 0)); pos = orbit(c, lerp(-18, 16, sm), 3, 3.15); look = c; fov = 40; aper = 8; break; }
    case 'pacoRhyme': { const c = Hp.clone().add(V(0, -.26, 0)); pos = orbit(c, dialogAz(Hp, Hm, 60), 1, lerp(2.75, 2.6, sm)); look = c; fov = 30; focus = Hp; aper = 20; break; }
    case 'miloRhyme': { const c = Hm.clone().add(V(0, -.3, 0)); pos = orbit(c, dialogAz(Hm, Hp, 30), 2, lerp(2.95, 2.8, sm)); look = c; fov = 30; focus = Hm; aper = 20; break; }
    case 'pacoBoss': { const c = Hp.clone().add(V(0, -.48, 0)); pos = orbit(c, frontAz('paco') + 4, -12, lerp(2.7, 2.2, e)); look = c.clone().add(V(0, .14, 0)); fov = 34; focus = Hp; aper = 16; break; }
    case 'miloLaugh': { const c = mid.clone().lerp(Hm, .55).add(V(0, -.38, 0)); pos = orbit(c, dialogAz(Hm, Hp, 58), 1, lerp(3.1, 2.95, sm)); look = c; fov = 34; focus = Hm; aper = 14; break; }
    case 'jam': { const c = mid.clone().add(V(0, -.45, 0)); pos = orbit(c, lerp(-10, 12, sm), 4, lerp(3.3, 3.5, sm)); look = c; fov = 42; aper = 8; break; }   // both dance in the middle of the room
    default: { const c = mid.clone().add(V(0, -.5, 0)); pos = orbit(c, lerp(12, 2, e), lerp(4, 16, e), lerp(3.5, 5.6, e)); look = c.clone().add(V(0, lerp(0, .25, e), 0)); fov = lerp(42, 46, e); aper = lerp(8, 5, e); }   // the camera cranes up and back while the music plays out
  }
  camera.fov = fov; camera.position.copy(pos); camera.lookAt(look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  post.dof.focus = camera.position.distanceTo(focus); post.dof.aper = aper; post.dof.maxCoc = 9;
  return name;
}

// —— the scene at time t (no drawing) ——
function poseAt(t) {
  actors.milo.update(t); actors.paco.update(t);
  carry.update(t);
  const shot = cam(t);
  actors.milo.update(t); actors.paco.update(t);   // gaze 'cam' reads this frame's camera
  carry.update(t);
  set.press(PRESS, t); lights(t);
  return shot;
}

// —— kinetic typography ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const kin = makeKinetic({ g, W, H, SC });
const SAFE = safeArea(W, H);
const project = v => { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, z: p.z }; };
function faceRect(who, t, grow = 1) {
  const h = headPos(who, t), c = project(h), top = project(h.clone().add(V(0, .3, 0))), r = Math.max(30, Math.abs(c.y - top.y)) * grow;
  return { x0: c.x - r * 1.2, x1: c.x + r * 1.2, y0: c.y - r * 1.3, y1: c.y + r * 1.05, weight: 20 };   // never on a face
}
const OBJ_C = { mic: [0, .05, 0, .14], headphones: [0, 0, 0, .2], guitar: [0, 0, 0, .42], keys: [0, .02, 0, .3], drum: [0, .02, 0, .22], phone: [0, 0, 0, .1] };
function objRect(name, rad = .2) { const oc = OBJ_C[name]; if (oc) rad = oc[3]; const p0 = objPos(name); const p = p0 && oc ? p0.add(V(oc[0], oc[1], oc[2])) : p0; if (!p) return null; const c = project(p), e = project(p.clone().add(V(0, rad, 0))); const r = Math.abs(c.y - e.y); return { x0: c.x - r, x1: c.x + r, y0: c.y - r, y1: c.y + r, weight: 4, c }; }
const ITEM_OF = { microfono: 'mic', cuffie: 'headphones', chitarra: 'guitar', tastiera: 'keys', batteria: 'drum', ritmo: null, rima: null };
const COLOR_OF = WORD_COL;
const norm = w => w.toLowerCase().replace(/[¿?¡!,.]/g, '');
const ELS = { lines: [], heroes: [], accents: [] };
const cutAfter = t => (SHOTS.find(sh => sh[0] > t) ?? [99])[0];
const lifeSamples = (t0, t1) => [t0 + .05, ...SHOTS.filter(s => s[0] > t0 + .05 && s[0] < t1).map(s => s[0] + .05), (t0 + t1) / 2];
function obstaclesOver(t0, t1, withObjects) {
  const out = [];
  for (const ts of lifeSamples(t0, t1)) {
    poseAt(ts);
    out.push(faceRect('milo', ts), faceRect('paco', ts));
    if (withObjects) for (const it of withObjects) { const r = objRect(it); if (r && (!OBJ[it] || OBJ[it].visible) && r.c.z < 1 && r.c.x > -50 && r.c.x < W + 50 && r.c.y > -50 && r.c.y < H + 50) out.push(r); }
  }
  return out;
}
function lineWords(Ln, spec) {
  return Ln.words.map(w => {
    const n = norm(w.w); let col = null, big = false;
    if (Ln.lang === 'it' || w.lang === 'it') for (const v of lyrics.vocab) if (n === v.it && v.a === Ln.id) col = COLOR_OF[v.it];
    if (spec.big && spec.big.some(b => norm(b) === n)) { big = true; col = KPAL.blue; }
    return { ...w, col, big };
  });
}
function buildTypography() {
  const Ls = lyrics.lines, heroLine = {};
  for (const v of lyrics.vocab) {
    const spec = TYPO.heroes[v.it]; const ans = Ls.find(l => l.id === v.a);
    const hero = { text: v.it.toUpperCase(), color: COLOR_OF[v.it], t0: v.t_it, t1: Math.min(ans.t1 + .35, cutAfter(ans.t1 - .05) - .04), hits: v.hits.slice(1), style: spec.style, from: spec.from, tilt: spec.tilt, src: v.es, srcT: v.t_it, size: spec.size ? spec.size * SC : undefined };
    if (spec.syll) { const w0 = ans.words.find(w => norm(w.w) === v.it), n = spec.syll.length; hero.syll = spec.syll.map((text, k) => ({ text, t: w0.t0 + (w0.t1 - w0.t0) * k / n })); }
    if (spec.swap) hero.swap = { ...spec.swap, t0: lyrics.telefono.t0, t1: lyrics.telefono.t1 + .45, color: KPAL.blue };
    if (spec.style === 'beat') hero.beats = beatsIn(hero.t0 + .3, hero.t1);
    const item = ITEM_OF[v.it];
    const baseSize = hero.size ?? kin.L.hero;
    const hl = { ...ans, words: lineWords(ans, TYPO.lines[ans.id] || {}), tr: null }, hlay = kin.layoutLine(hl, W * .8);
    heroLine[ans.id] = { line: hl, lay: hlay };
    const obs = obstaclesOver(hero.t0, hero.t1, item ? [item] : []);
    poseAt(hero.t0 + .05);
    let m, pl, gap;
    for (const k of [1, .82, .68, .56]) {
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
    if (spec.style === 'beat' || spec.beatAccents)   // RITMO / RIMA: a flick on every beat, alternating sides
      beatsIn(hero.t0 + .3, hero.t1 - .1).forEach((b, n) => ELS.accents.push({ t: b, x: pl.x + (n % 2 ? 1 : -1) * (Math.min(m.w, W * .78) / 2 + 10 * SC), y: pl.rect.y0 + m.h * .35, color: hero.color, dir: -1, side: n % 2 ? 'right' : 'left' }));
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
    const obs = obstaclesOver(t0, tOut, ['mic', 'phone', 'headphones', 'guitar']);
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
  if (!QS.get('dry')) { post.composer.render(); hud(t); }
  window.SHOT = shot;
}
const FROM = +(QS.get('from') ?? 0);
window.DUR = +(QS.get('dur') ?? DUR) - FROM;
window.render = t => render(t + FROM);
render(+(QS.get('t') ?? 12));
window.DBG = { scene, camera, CH, actors, headPos, grips, tips, carry, OBJ, set, mouth, lyrics, ELS, poseAt, ikTarget, project, PRESS };
window.READY = true;
