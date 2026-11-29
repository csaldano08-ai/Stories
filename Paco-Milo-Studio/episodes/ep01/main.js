// Paco & Milo — Italiano Cantando · Episode 01 "En italiano cantarás" (vertical 1080×1920, 30 fps)
// render(t) is deterministic: camera → actors (pose, face, lip-sync) → props → post → HUD (title, karaoke, vocabulary cards).
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { buildMilo } from '../../assets/characters/models/milo.js';
import { buildPaco } from '../../assets/characters/models/paco.js';
import { buildPiazza } from '../../assets/environments/piazza.js';
import { catFigurine, mouseFigurine, cheeseWedge, handshake } from '../../assets/props/vocab.js';
import { lightRig } from '../../assets/lighting/studio.js';
import { clamp, lerp, sstep, DEG } from '../../engine/facet.js';
import { makeActor, makeLipsync, trackAt, pathAt, ease } from './act.js';
import { ACTORS, GROOVE, GRID, PROPS, CARDS, TITLE, RECAP, SHOTS, HEAD_H, PREVIEW_END, DUR_FULL } from './timeline.js';

const QS = new URLSearchParams(location.search);
const W = innerWidth, H = innerHeight, SSAA = +(QS.get('ssaa') ?? 1), SC = H / 1920;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9e2d2');
const camera = new THREE.PerspectiveCamera(34, W / H, .1, 400);

const set = buildPiazza(scene);
const L = lightRig(scene, 'golden', { extent: 9, target: [0, 0, -1.2], shadowMap: 3072, shadowSoft: 3 });
L.key.position.set(-7.5, 8.5, 6.5); L.key.color.set('#ffe6c6'); L.key.intensity = 2.7; L.hemi.color.set('#d4e2ee'); L.hemi.groundColor.set('#d8c3a2'); L.hemi.intensity = 1.05; L.key.target.position.set(-.3, 0, -1.2);

// —— cast ——
const CH = { milo: buildMilo('A'), paco: buildPaco('A') };
const holders = {};
for (const w of ['milo', 'paco']) { holders[w] = new THREE.Group(); holders[w].add(CH[w].root); scene.add(holders[w]); }

// —— props ——
const cat = catFigurine(), fig = mouseFigurine(), cheese = cheeseWedge(), hands = handshake(); scene.add(cat, fig, cheese, hands);
const pop = s => s <= 0 ? 0 : 1 - Math.exp(-9 * s) * Math.cos(17 * s);
function propsAt(t) {
  const o = {}, bump = b => { const k = t - b; return k > 0 && k < .6 ? 1 + .22 * Math.sin(k / .6 * Math.PI) : 1; };
  // figurines (gato → gatto, ratón → topo): fold in with an overshoot when Milo answers, bob, pulse on their Spanish
  // word in the refrain, fold out together
  for (const [key, F] of [['cat', PROPS.cat], ['fig', PROPS.fig]]) {
    const sIn = pop(t - F.in) * (1 - sstep(F.out, F.out + .4, t));
    o[key] = { p: new THREE.Vector3(...F.at).add(new THREE.Vector3(0, .03 * Math.sin(t * 2.6 + F.in), 0)), s: sIn * bump(F.bump),
               ry: (1 - ease((t - F.in) / .7)) * -3.1 + .3 * Math.sin(t * .9 + F.in) + (key === 'cat' ? .25 : -.25), vis: t > F.in && t < F.out + .4 };
  }
  // cheese: waits on the café table, rises in an arc to the pair when Milo says "formaggio", pulses on "queso", goes home
  const Cz = PROPS.cheese, up = ease((t - Cz.rise) / .8), back = ease((t - Cz.out) / .8), home = new THREE.Vector3(...Cz.home), at = new THREE.Vector3(...Cz.at);
  const p = home.clone().lerp(at, up * (1 - back)); p.y += Math.sin(Math.PI * clamp(up - back)) * .45 * (up < 1 ? 1 : 0) + (up >= 1 && back <= 0 ? .03 * Math.sin(t * 2.4) : 0);
  o.cheese = { p, s: lerp(.62, 1, up * (1 - back)) * bump(Cz.bump), ry: up * (1 - back) * (t - Cz.rise) * 1.6 + .4, vis: true };
  // handshake (amigo → amico): pops in between the pair, sways, pops out
  const Hd = PROPS.hands, hs = pop(t - Hd.in) * (1 - sstep(Hd.out, Hd.out + .35, t));
  o.hands = { p: new THREE.Vector3(...Hd.at).add(new THREE.Vector3(0, .025 * Math.sin(t * 2.2), 0)), s: hs * (Hd.size ?? 1), ry: .2 * Math.sin(t * .8) + (1 - ease((t - Hd.in) / .7)) * -2.4, vis: t > Hd.in && t < Hd.out + .35 };
  return o;
}

// —— data ——
const lyrics = await (await fetch(new URL('lyrics.json', import.meta.url))).json();
const env = await (await fetch(new URL('../../audio/analysis/vocal_env.json', import.meta.url))).json();
const mouth = makeLipsync(lyrics, env);

// —— context for the actors (all from t: never from the previous frame) ——
const headPos = (who, t) => { const p = pathAt(ACTORS[who].path, t); return new THREE.Vector3(p.x, HEAD_H[who], p.z); };
const grooveAt = (who, t) => { const G = GROOVE[who]; let i = 0; while (i < G.length - 2 && G[i + 1][0] <= t) i++; return lerp(G[i][1], G[i + 1][1], ease(clamp((t - G[i][0]) / Math.max(.01, G[i + 1][0] - G[i][0])))); };
let PROPNOW = propsAt(0);
function target(name, t, who) {
  if (name === 'milo' || name === 'paco') return headPos(name, t).add(new THREE.Vector3(0, .02, 0));
  if (name === 'cam') return camera.position.clone();
  if (name === 'table') return set.anchors.cafeTable.clone();
  if (name === 'fig') return PROPNOW.fig.p.clone().add(new THREE.Vector3(0, .25, 0));
  if (name === 'cat') return PROPNOW.cat.p.clone().add(new THREE.Vector3(0, .3, 0));
  if (name === 'cheese') return PROPNOW.cheese.p.clone().add(new THREE.Vector3(0, .1, 0));
  if (name === 'hands') return PROPNOW.hands.p.clone();
  if (name === 'sky') return new THREE.Vector3(1.4, 4.4, 3.2);
  if (name === 'down') { const h = headPos(who, t); return h.add(new THREE.Vector3(-.5, -1.2, .9)); }
  return null;
}
const ctx = {
  beat0: GRID.beat0, beat: GRID.beat, phase: GRID.phase, holders, headPos, mouth,
  groove: (t, who) => grooveAt(who, t),
  gazeTarget: (keys, t, who) => trackAt(keys.map(k => ({ ...k, v: target(k.v, t, who) })), t, (a, b, u) => a.clone().lerp(b, u)),
};
const actors = { milo: makeActor(CH.milo, ACTORS.milo, ctx), paco: makeActor(CH.paco, ACTORS.paco, ctx) };

// —— post ——
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: .22, aoScale: 1.5, aoThickness: .7 });
post.bloom.strength = .1; post.bloom.threshold = 1.15;
Object.assign(post.vig.uniforms, {}); post.vig.uniforms.amt.value = .2; post.vig.uniforms.warm.value = .08; post.vig.uniforms.contrast.value = .07; post.vig.uniforms.sat.value = 1.05;

// —— cameras ——
const V = (...a) => new THREE.Vector3(...a);
const orbit = (c, az, el, d) => c.clone().add(V(Math.cos(el * DEG) * Math.sin(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG) * Math.cos(az * DEG)).multiplyScalar(d));
function shotAt(t) { const f = QS.get('force'); if (f) return [t - 1, t + 1, f]; for (const s of SHOTS) if (t >= s[0] && t < s[1]) return s; return SHOTS.at(-1); }
function cam(t) {
  const [t0, t1, name] = shotAt(t), u = clamp((t - t0) / (t1 === 99 ? DUR_FULL - t0 : t1 - t0)), e = ease(u), sm = u * u * (3 - 2 * u);
  const Hm = headPos('milo', t), Hp = headPos('paco', t), mid = Hm.clone().lerp(Hp, .5);
  let pos, look, fov = 34, focus = mid, aper = 20;
  switch (name) {
    case 'crane': pos = V(1.2, 14.5, 9.0).lerp(V(2.4, 1.6, 7.8), e); look = V(-2.2, 16.5, -19).lerp(V(-0.9, 1.2, -0.9), e); fov = lerp(40, 34, e); focus = Hm; aper = 4; break;
    case 'arrive': pos = V(1.2, 1.5, 7.4).lerp(V(1.0, 1.45, 6.6), sm); look = V(0, 1.0, -0.5); fov = 36; focus = mid; aper = 8; break;
    case 'miloMed': { const c = Hm.clone().add(V(0, -.18, 0)); pos = orbit(c, 30, 3, lerp(2.5, 1.95, sm)); look = c; fov = 30; focus = Hm; aper = 30; break; }
    case 'pacoClose': { const c = Hp.clone().add(V(0, -.03, 0)); pos = orbit(c, -60, 3, lerp(2.15, 1.9, sm)); look = c.clone().add(V(0, -.08, 0)); fov = 30; focus = Hp; aper = 40; break; }   // az −60: Milo's waving hand stays out of frame
    // —— sung dialogue (8.9–28.7 s) ——
    case 'pacoQ2': { const c = Hp.clone().add(V(0, -.14, 0)); pos = orbit(c, lerp(-60, -54, sm), 2, lerp(2.9, 2.6, sm)); look = c.clone().add(V(0, -.04, 0)); fov = 30; focus = Hp; aper = 28; break; }   // "¿Cómo se dice gato?" pointing at Milo
    case 'pacoQ3': { const c = Hp.clone().add(V(0, -.16, 0)); pos = orbit(c, lerp(-66, -72, sm), -3, lerp(2.7, 2.45, sm)); look = c.clone().add(V(0, -.04, 0)); fov = 30; focus = Hp; aper = 30; break; }   // "¿Y cómo se dice ratón?": medium, frontal, hand on his chest
    case 'pacoQ4': { const c = Hp.clone().add(V(0, -.08, 0)); pos = orbit(c, lerp(-74, -78, sm), 0, lerp(2.15, 1.95, sm)); look = c.clone().add(V(0, -.05, 0)); fov = 30; focus = Hp; aper = 36; break; }   // "¿Cómo se dice queso?": close-up from Milo's side (the figurines stay out of frame), Paco glances at the café table
    case 'twoGatto': { const c = V(0.0, 1.15, 0.3); pos = orbit(c, lerp(-12, -8, sm), 3, lerp(5.6, 5.3, sm)); look = c; fov = 31; focus = Hm; aper = 12; break; }   // "¡Gatto!": Milo, hand on chest; the cat figurine
    case 'twoFormaggio': { const c = V(0.05, 1.12, 0.3); pos = orbit(c, lerp(-2, 4, sm), 10, lerp(5.8, 5.4, sm)); look = c; fov = 31; focus = Hm; aper = 12; break; }   // "¡Formaggio!": the cheese flies in from the café table
    case 'twoTopo': { const c = V(0.05, 1.1, 0.3); pos = orbit(c, lerp(8, 2, sm), -5, lerp(5.4, 5.1, sm)); look = c; fov = 31; focus = Hp; aper = 12; break; }   // "¡Topo!": Milo points at Paco; the mouse figurine
    // —— refrain: the three objects in a row ——
    case 'lineupA': { const c = V(0.02, 1.0, 0.5); pos = orbit(c, lerp(-8, -2, sm), 6, lerp(4.9, 4.4, sm)); look = c; fov = 33; focus = V(0, .95, .95); aper = 10; break; }
    case 'lineupB': { const c = V(0.08, 1.0, 0.5); pos = orbit(c, lerp(-16, -10, sm), 10, lerp(4.4, 4.1, sm)); look = c; fov = 33; focus = V(0, .95, .95); aper = 10; break; }   // a little high: Paco's nearer head drops below Milo's
    case 'twoTable': { const c = V(-0.42, 1.1, -0.38); pos = orbit(c, 38, 6, lerp(4.7, 4.35, sm)); look = c; fov = 32; focus = Hp; aper = 14; break; }
    case 'otsMilo': { const c = Hm.clone().add(V(0, -.16, 0)); pos = orbit(c, lerp(14, 9, sm), -9, lerp(2.35, 2.1, sm)); look = c; fov = 32; focus = Hm; aper = 30; break; }   // Paco's point of view: the camera is at his eyes (he is hidden in this shot), Milo sings his invitation into the lens
    case 'pacoTry': { const c = Hp.clone().add(V(0, -.06, 0)); pos = orbit(c, lerp(-80, -58, sm), 3, lerp(2.2, 1.95, sm)); look = c.clone().add(V(0, -.1, 0)); fov = 30; focus = Hp; aper = 36; break; }
    case 'twoEncourage': { const c = mid.clone().add(V(0, -.42, 0)); pos = orbit(c, lerp(4, 12, sm), 5, lerp(4.4, 4.0, sm)); look = c; fov = 32; focus = Hp; aper = 16; break; }   // az > 0: Milo turned toward Paco still shows his face
    case 'vocabFig': { const c = V(0.0, 1.12, 0.3); pos = orbit(c, 4, 6, lerp(4.0, 3.6, sm)); look = c; fov = 33; focus = PROPNOW.fig.vis ? PROPNOW.fig.p : mid; aper = 14; break; }
    case 'vocabCheese': { const cp = PROPNOW.cheese.p.clone(), c = cp.clone().lerp(V(0, 1.45, 0.1), .4); pos = orbit(c, lerp(-42, -22, sm), lerp(10, 6, sm), lerp(3.4, 3.8, sm)); look = c; fov = 32; focus = cp; aper = 20; break; }   // from the left, so Milo does not hide the cheese's flight from the café table
    case 'arc': { const c = V(0.0, 1.12, 0.12); pos = orbit(c, lerp(-32, 24, sm), 6, 4.3); look = c; fov = 34; focus = mid; aper = 12; break; }
    // —— full episode (t > 44.6) ——
    case 'danceWide': { const c = V(0, 1.0, 0.15); pos = orbit(c, lerp(-16, 6, sm), lerp(3, 5, sm), lerp(5.6, 5.0, sm)); look = c; fov = 34; focus = mid; aper = 8; break; }   // the break: both dance, the piazza around them
    case 'danceLow': { const c = V(0.0, 1.05, 0.15); pos = orbit(c, lerp(-10, -2, sm), -7, lerp(5.4, 5.0, sm)); look = c; fov = 32; focus = mid; aper = 12; break; }
    case 'pacoAsk': { const c = Hp.clone().add(V(0, -.05, 0)); pos = orbit(c, lerp(-66, -72, sm), 3, lerp(2.9, 2.3, sm)); look = c.clone().add(V(0, -.08, 0)); fov = 30; focus = Hp; aper = 34; break; }   // Paco thinks, then asks
    case 'twoAnswer': { const c = V(0.04, 1.2, 0.15); pos = orbit(c, lerp(-14, -9, sm), 2, lerp(5.5, 5.2, sm)); look = c; fov = 31; focus = Hm; aper = 12; break; }   // Milo: "Amico!", the handshake between them
    case 'pacoThanks': { const c = Hp.clone().add(V(0, -.12, 0)); pos = orbit(c, lerp(-64, -70, sm), 2, lerp(2.7, 2.45, sm)); look = c.clone().add(V(0, -.06, 0)); fov = 30; focus = Hp; aper = 30; break; }   // Paco: "Grazie, amico!"
    case 'bowWide': { const c = V(0, 1.05, 0.15); pos = orbit(c, lerp(-10, -4, sm), lerp(13, 9, sm), lerp(5.5, 5.2, sm)); look = c; fov = 32; focus = Hm; aper = 8; break; }   // Milo bows to the audience
    case 'finale': { const c = V(0, 1.2, -0.4); pos = orbit(c, lerp(6, 12, e), lerp(5, 22, e), lerp(4.4, 12, e)); look = c.clone().add(V(0, lerp(0, 1.4, e), 0)); fov = lerp(34, 38, e); focus = mid; aper = lerp(10, 3, e); break; }   // the goodbye, then up over the piazza
    default: { const c = V(0, 1.3, -0.4); pos = orbit(c, lerp(10, 16, e), lerp(7, 13, e), lerp(4.2, 8.8, e)); look = c; fov = 34; focus = mid; aper = 5; }
  }
  camera.fov = fov; camera.position.copy(pos); camera.lookAt(look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  post.dof.focus = camera.position.distanceTo(focus); post.dof.aper = aper; post.dof.maxCoc = 9;
  return name;
}

// —— HUD ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const GOLD = '#F2C14E', GREEN = '#8DC26F', CREAM = '#f6efe0', BLUE = 'rgba(53,76,99,.86)';
const LC = l => l === 'es' ? GOLD : GREEN;
const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z < 1]; };
function pill(x, y, w, h, c = BLUE) { g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); }
const lineSpan = (L, i) => { const nx = lyrics.lines[i + 1]; let b = Math.max(L.t1 + .6, L.t0 + 1.8); if (nx) b = Math.min(b, nx.t0 - .3); return [L.t0 - .35, b]; };
function karaoke(t) {
  const i = lyrics.lines.findIndex((L, k) => { const [a, b] = lineSpan(L, k); return t >= a && t < b; });
  if (i < 0) return;
  const Ln = lyrics.lines[i], [a, b] = lineSpan(Ln, i), al = sstep(a, a + .2, t) * (1 - sstep(b - .2, b, t));
  let fs = 66 * SC; const fs2 = 42 * SC, y = H * .79;
  g.save(); g.globalAlpha = al; g.textBaseline = 'middle';
  g.font = `700 ${fs}px Quicksand`;
  const sep = Ln.kind === 'vocab' ? '  ·  ' : ' ';
  let ws = Ln.words.map(w => g.measureText(w.w).width), sw = g.measureText(sep).width, tot = ws.reduce((p, q) => p + q, 0) + sw * (ws.length - 1);
  if (tot > W * .86) { const f = W * .86 / tot; fs *= f; g.font = `700 ${fs}px Quicksand`; ws = ws.map(v => v * f); sw *= f; tot *= f; }
  g.font = `600 ${fs2}px Quicksand`; const trW = Ln.tr ? g.measureText(Ln.tr.text).width : 0;
  const pw = Math.min(W * .94, Math.max(tot, trW) + 90 * SC), ph = Ln.tr ? 190 * SC : 120 * SC;
  pill(W / 2, y + (Ln.tr ? 26 * SC : 0), pw, ph);
  g.font = `700 ${fs}px Quicksand`;
  let x = W / 2 - tot / 2;
  Ln.words.forEach((w, k) => {
    const pr = clamp((t - w.t0) / Math.max(.08, w.t1 - w.t0)), sc = t >= w.t0 ? 1 + .08 * Math.exp(-7 * (t - w.t0)) : 1;
    g.save(); g.translate(x + ws[k] / 2, y); g.scale(sc, sc); g.translate(-(x + ws[k] / 2), -y);
    g.fillStyle = 'rgba(246,239,224,.62)'; g.fillText(w.w, x, y);
    if (pr > 0) { g.save(); g.beginPath(); g.rect(x - 4, y - fs, ws[k] * pr + 8, fs * 2); g.clip(); g.fillStyle = LC(w.lang); g.fillText(w.w, x, y); g.restore(); }
    g.restore();
    x += ws[k] + (k < ws.length - 1 ? sw : 0);
    if (k < ws.length - 1 && Ln.kind === 'vocab') { g.fillStyle = 'rgba(246,239,224,.5)'; g.fillText(sep, x - sw, y); }
  });
  if (Ln.tr) { g.font = `600 ${fs2}px Quicksand`; g.fillStyle = LC(Ln.tr.lang); g.textAlign = 'center'; g.fillText(Ln.tr.text, W / 2, y + 66 * SC); g.textAlign = 'left'; }
  g.restore();
}
function cards(t) {
  CARDS.forEach(c => {
    if (t < c.t_es - .05 || t > c.t1 + .3) return;
    if (CARDS.some(d => d !== c && d.t_es > c.t_es && t >= d.t_es - .05)) return;
    const sx = W / 2, sy = H * .145;
    const a = pop(t - c.t_es + .05) * (1 - sstep(c.t1, c.t1 + .3, t)), it = sstep(c.t_it - .05, c.t_it + .12, t);
    g.save(); g.globalAlpha = clamp(a); g.textBaseline = 'middle'; g.textAlign = 'left';
    const fs = 76 * SC; g.font = `600 ${fs}px "Josefin Sans"`;
    const t1 = c.es, t2 = ' → ', t3 = c.it, w1 = g.measureText(t1).width, w2 = g.measureText(t2).width, w3 = g.measureText(t3).width;
    const w = w1 + (w2 + w3) * it + 100 * SC, y = sy, x0 = sx - w / 2 + 50 * SC;
    pill(sx, y, w, 150 * SC);
    g.font = `700 ${22 * SC}px "Josefin Sans"`; g.fillStyle = 'rgba(246,239,224,.8)'; g.fillText('ESPAÑOL', x0, y - 50 * SC); if (it > .5) g.fillText('ITALIANO', x0 + w1 + w2, y - 50 * SC);
    g.font = `600 ${fs}px "Josefin Sans"`; g.fillStyle = GOLD; g.fillText(t1, x0, y + 14 * SC);
    if (it > 0) { g.globalAlpha = clamp(a) * it; g.fillStyle = CREAM; g.fillText(t2, x0 + w1, y + 14 * SC); g.fillStyle = GREEN; g.fillText(t3, x0 + w1 + w2, y + 14 * SC); }
    g.restore();
  });
}
function title(t) {
  if (t < TITLE.t0 - .1 || t > TITLE.t1 + .1) return;
  const a = sstep(TITLE.t0, TITLE.t0 + .5, t) * (1 - sstep(TITLE.t1 - .5, TITLE.t1, t));
  g.save(); g.globalAlpha = a * .82; g.fillStyle = '#f6efe0'; g.beginPath(); g.roundRect(W * .08, 200 * SC, W * .84, 260 * SC, 40 * SC); g.fill();
  g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const T = 'PACO & MILO', fs = 104 * SC; g.font = `700 ${fs}px "Josefin Sans"`;
  const ws = [...T].map(ch => g.measureText(ch).width), tr = 10 * SC, tot = ws.reduce((p, q) => p + q, 0) + tr * (T.length - 1);
  let x = W / 2 - tot / 2; g.textAlign = 'left'; g.shadowColor = 'rgba(246,239,224,.9)'; g.shadowBlur = 24 * SC;
  [...T].forEach((ch, i) => { const s = t - (TITLE.t0 + i * .06), off = s < 0 ? 1 : Math.exp(-7 * s) * Math.cos(12 * s); g.globalAlpha = a * clamp(s * 4); g.fillStyle = '#354C63'; g.fillText(ch, x, 300 * SC + off * 60 * SC); x += ws[i] + tr; });
  g.globalAlpha = a * sstep(TITLE.t0 + .8, TITLE.t0 + 1.3, t); g.textAlign = 'center';
  g.font = `700 ${48 * SC}px "Josefin Sans"`; g.fillStyle = '#C9772F'; g.fillText('ITALIANO  CANTANDO', W / 2, 372 * SC);
  g.font = `500 ${32 * SC}px Quicksand`; g.fillStyle = '#354C63'; g.fillText('Episodio 1 · En italiano cantarás', W / 2, 428 * SC);
  g.restore();
}
function recap(t) {
  if (t < RECAP.t0) return;
  const a = sstep(RECAP.t0, RECAP.t0 + .5, t), x = W / 2, y0 = 250 * SC, rowH = 104 * SC;
  g.save(); g.globalAlpha = a * .84; g.fillStyle = CREAM; g.beginPath(); g.roundRect(W * .1, y0 - 120 * SC, W * .8, 150 * SC + rowH * RECAP.words.length, 40 * SC); g.fill();
  g.globalAlpha = a; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.font = `700 ${70 * SC}px "Josefin Sans"`; g.fillStyle = '#354C63'; g.fillText('PACO & MILO', x, y0 - 40 * SC);
  RECAP.words.forEach(([es, it], i) => {
    const s = t - (RECAP.t0 + .5 + i * .35), al = a * clamp(s * 3), y = y0 + 70 * SC + i * rowH + 30 * SC * Math.exp(-7 * Math.max(0, s)) * (s < 0 ? 0 : 1);
    if (s <= 0) return;
    g.globalAlpha = al; g.font = `600 ${62 * SC}px "Josefin Sans"`; g.textAlign = 'right'; g.fillStyle = '#C9772F'; g.fillText(es, x - 50 * SC, y);
    g.textAlign = 'center'; g.fillStyle = 'rgba(53,76,99,.7)'; g.fillText('→', x, y);
    g.textAlign = 'left'; g.fillStyle = '#4F7A3A'; g.fillText(it, x + 50 * SC, y);
  });
  g.restore();
}
function fade(t) { const [a, b] = RECAP.fade, k = sstep(a, b, t); if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = '#1d1a17'; g.fillRect(0, 0, W, H); g.restore(); }
function hud(t) { g.clearRect(0, 0, W, H); if (QS.get('nohud')) return; title(t); cards(t); karaoke(t); recap(t); fade(t); }

// —— render ——
function render(t) {
  PROPNOW = propsAt(t);
  const shot = cam(t);
  actors.milo.update(t); actors.paco.update(t);
  holders.paco.visible = shot !== 'otsMilo';   // POV shot: the camera stands in for Paco, whose snout would otherwise poke into the frame edge
  cat.visible = PROPNOW.cat.vis; cat.position.copy(PROPNOW.cat.p); cat.scale.setScalar(Math.max(1e-3, PROPNOW.cat.s)); cat.rotation.y = PROPNOW.cat.ry;
  fig.visible = PROPNOW.fig.vis; fig.position.copy(PROPNOW.fig.p); fig.scale.setScalar(Math.max(1e-3, PROPNOW.fig.s)); fig.rotation.y = PROPNOW.fig.ry;
  cheese.position.copy(PROPNOW.cheese.p); cheese.scale.setScalar(PROPNOW.cheese.s); cheese.rotation.y = PROPNOW.cheese.ry;
  hands.visible = PROPNOW.hands.vis; hands.position.copy(PROPNOW.hands.p); hands.scale.setScalar(Math.max(1e-3, PROPNOW.hands.s)); hands.rotation.y = PROPNOW.hands.ry;
  set.update(t);
  if (!QS.get('dry')) { post.composer.render(); hud(t); }
  window.SHOT = shot;
}
// ?from=a&dur=b renders only a … b (for re-rendering a few shots and splicing them in): the page's t = 0 is film time a
const FROM = +(QS.get('from') ?? 0);
window.DUR = +(QS.get('dur') ?? PREVIEW_END) - FROM;
window.render = t => render(t + FROM);
await document.fonts.load(`700 60px "Josefin Sans"`); await document.fonts.load(`700 60px Quicksand`); await document.fonts.load(`600 40px Quicksand`);
render(+(QS.get('t') ?? 9));
window.DBG = { scene, camera, CH, actors, headPos };
window.READY = true;
