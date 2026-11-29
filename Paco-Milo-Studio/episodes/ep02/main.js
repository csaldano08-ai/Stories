// Episode 02 — Aprende Italiano. 1080×1920, 30 fps, deterministic in t (window.render(t) draws any frame alone).
// The master soundtrack is never touched; the mouths are driven only by the isolated vocal stem + word timeline.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { buildMilo } from '../../assets/characters/models/milo.js';
import { buildPaco } from '../../assets/characters/models/paco.js';
import { buildPiazza } from '../../assets/environments/piazza.js';
import { buildMarket } from '../../assets/environments/market.js';
import { FOOD } from '../../assets/props/food.js';
import { lightRig } from '../../assets/lighting/studio.js';
import { clamp, lerp, sstep, DEG } from '../../engine/facet.js';
import { makeActor, makeLipsync, trackAt, pathAt, ease } from '../../engine/act.js';
import { ACTORS, GROOVE, HOLD, MARK, MARK2, TITLE, RECAP, SHOTS, HEAD_H, DUR, BEAT_DROP } from './timeline.js';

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
const market = buildMarket(scene);
const L = lightRig(scene, 'golden', { extent: 9, target: [0, 0, -1.2], shadowMap: 3072, shadowSoft: 3 });
L.key.position.set(-7.5, 8.5, 6.5); L.key.color.set('#ffe6c6'); L.key.intensity = 2.7; L.hemi.color.set('#d4e2ee'); L.hemi.groundColor.set('#d8c3a2'); L.hemi.intensity = 1.05; L.key.target.position.set(-.3, 0, -1.2);

// —— cast (series design, reused exactly: no redesign) ——
const CH = { milo: buildMilo('A'), paco: buildPaco('A') };
const holders = {};
for (const w of ['milo', 'paco']) { holders[w] = new THREE.Group(); holders[w].add(CH[w].root); scene.add(holders[w]); }

// —— hand-held food props: a grip under Milo's left wrist; a mount kept world-upright inside it ——
const grip = new THREE.Group(); grip.position.set(0, -.15, .025); CH.milo.J.wrL.add(grip);
const mount = new THREE.Group(); grip.add(mount);
const SIZE = { pane: 1.0, latte: 1.4, mela: 1.15, acqua: 1.25, fragola: 1.3, gelato: 1.0 };   // display scale: small foods read larger
const foods = {}; for (const k in FOOD) { const o = FOOD[k](); o.visible = false; mount.add(foods[k] = o); }
// food origins are base-centred: shift down a little so the item sits IN the palm, not on top of it
for (const k in foods) foods[k].position.y = -.025;
const pop = s => s <= 0 ? 0 : 1 - Math.exp(-9 * s) * Math.cos(17 * s);
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
function updateHold(t) {
  holders.milo.updateMatrixWorld(true);
  mount.parent.matrixWorld.decompose(_v, _q, _s);
  mount.quaternion.copy(_q).invert();   // the mount cancels the hand's rotation: a glass of milk stays upright
  const yaw = trackAt(ACTORS.milo.facing, t, (a, b, u) => ({ ry: lerp(a.ry, b.ry, u) })).ry;
  mount.rotation.y += yaw * DEG;        // ...but yaws with the body, so labels face where Milo faces
  const palm = grip.getWorldPosition(new THREE.Vector3());
  for (const h of HOLD) {
    const o = foods[h.key], on = t > h.fly0 && t < h.release + .3;
    o.visible = on; if (!on) continue;
    const sIn = pop((t - h.fly0) / .55), sOut = 1 - sstep(h.release, h.release + .28, t);
    o.scale.setScalar(Math.max(1e-3, (SIZE[h.key] ?? 1) * Math.min(1, sIn) * sOut));
    if (t >= h.catch) { o.position.set(0, -.025, 0); o.rotation.y = 0; }
    else {   // flight: a little arc from the stall/cart into the palm, landing exactly in the hand at catch time
      const src = market.anchors[h.from], u = ease((t - h.fly0) / (h.catch - h.fly0));
      const w = src.clone().lerp(palm, u); w.y += Math.sin(Math.PI * u) * .55;
      o.position.copy(mount.worldToLocal(w)); o.position.y -= .025; o.rotation.y = (1 - u) * 5;
    }
  }
  return palm;
}

// —— data ——
const lyrics = await (await fetch(new URL('lyrics_timeline.json', import.meta.url))).json();
const env = await (await fetch(new URL('../../audio/ep02/analysis/vocal_env.json', import.meta.url))).json();
const BEATS = (await (await fetch(new URL('../../audio/ep02/analysis/beats.json', import.meta.url))).json()).beats;
const mouth = makeLipsync(lyrics, env);
const CARDS = lyrics.vocab.map(v => ({ es: v.es, it: v.it, t_es: v.t_es, t_it: v.t_it, t1: v.t1 }));

// the measured beat list (tempo drifts ±12 %): fractional beat index at t, linear between beats
function btAt(t) {
  const B = BEATS, n = B.length, med = .5803;
  if (t <= B[0]) return (t - B[0]) / med;
  if (t >= B[n - 1]) return n - 1 + (t - B[n - 1]) / med;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B[m] <= t) lo = m; else hi = m; }
  return lo + (t - B[lo]) / (B[lo + 1] - B[lo]);
}

// —— context for the actors (pure functions of t) ——
const headPos = (who, t) => { const p = pathAt(ACTORS[who].path, t); return new THREE.Vector3(p.x, HEAD_H[who], p.z); };
const grooveAt = (who, t) => { const G = GROOVE[who]; let i = 0; while (i < G.length - 2 && G[i + 1][0] <= t) i++; return lerp(G[i][1], G[i + 1][1], ease(clamp((t - G[i][0]) / Math.max(.01, G[i + 1][0] - G[i][0])))); };
let PALM = new THREE.Vector3(0, 1.2, 0);
function target(name, t, who) {
  if (name === 'milo' || name === 'paco') return headPos(name, t).add(new THREE.Vector3(0, .02, 0));
  if (name === 'cam') return camera.position.clone();
  if (name === 'grip') return PALM.clone();
  if (name === 'stall') return new THREE.Vector3(2.3, 1.15, -0.85);
  if (name === 'cart') return new THREE.Vector3(-2.45, 1.5, 0.45);
  if (name === 'table') return set.anchors.cafeTable.clone();
  if (name === 'sky') return new THREE.Vector3(1.4, 4.4, 3.2);
  return null;
}
const ctx = {
  beat0: BEATS[0], beat: .5803, phase: 0, btAt, holders, headPos, mouth,
  groove: (t, who) => grooveAt(who, t),
  gazeTarget: (keys, t, who) => trackAt(keys.map(k => ({ ...k, v: target(k.v, t, who) })), t, (a, b, u) => a.clone().lerp(b, u)),
};
const actors = { milo: makeActor(CH.milo, ACTORS.milo, ctx), paco: makeActor(CH.paco, ACTORS.paco, ctx) };

// —— post ——
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: .22, aoScale: 1.5, aoThickness: .7 });
post.bloom.strength = .1; post.bloom.threshold = 1.15;
post.vig.uniforms.amt.value = .2; post.vig.uniforms.warm.value = .08; post.vig.uniforms.contrast.value = .07; post.vig.uniforms.sat.value = 1.05;

// —— cameras ——
const V = (...a) => new THREE.Vector3(...a);
const orbit = (c, az, el, d) => c.clone().add(V(Math.cos(el * DEG) * Math.sin(az * DEG), Math.sin(el * DEG), Math.cos(el * DEG) * Math.cos(az * DEG)).multiplyScalar(d));
function shotAt(t) { const f = QS.get('force'); if (f) return [t - 1, t + 1, f]; for (const s of SHOTS) if (t >= s[0] && t < s[1]) return s; return SHOTS.at(-1); }
function cam(t) {
  const [t0, t1, name] = shotAt(t), u = clamp((t - t0) / (t1 === 99 ? DUR - t0 : t1 - t0)), e = ease(u), sm = u * u * (3 - 2 * u);
  const Hm = headPos('milo', t), Hp = headPos('paco', t), mid = Hm.clone().lerp(Hp, .5);
  let pos, look, fov = 34, focus = mid, aper = 20;
  switch (name) {
    case 'crane': pos = V(1.2, 14.5, 9.0).lerp(V(2.4, 1.6, 7.8), e); look = V(-2.2, 16.5, -19).lerp(V(-0.3, 1.1, -0.6), e); fov = lerp(40, 35, e); focus = Hm; aper = 4; break;   // ep01's crane: down past the bell tower
    case 'arrive': pos = V(-1.9, 1.5, 6.9).lerp(V(-1.4, 1.45, 6.1), sm); look = V(0.35, 1.0, -0.3); fov = 38; focus = mid; aper = 7; break;   // stall right, cart left, Paco walks in
    case 'pacoCU': { const c = Hp.clone().add(V(0, -.05, 0)); pos = orbit(c, lerp(-66, -60, sm), 2, lerp(2.25, 2.0, sm)); look = c.clone().add(V(0, -.07, 0)); fov = 30; focus = Hp; aper = 38; break; }
    case 'miloMed': { const c = Hm.clone().add(V(0, -.16, 0)); pos = orbit(c, lerp(26, 20, sm), 2, lerp(2.6, 2.3, sm)); look = c; fov = 30; focus = Hm; aper = 28; break; }
    case 'pacoCU2': { const c = Hp.clone().add(V(0, -.04, 0)); pos = orbit(c, lerp(-56, -52, sm), 4, lerp(2.0, 1.88, sm)); look = c.clone().add(V(0, -.06, 0)); fov = 29; focus = Hp; aper = 40; break; }
    case 'miloMed2': { const c = Hm.clone().add(V(0, -.14, 0)); pos = orbit(c, 16, 0, lerp(2.35, 2.0, sm)); look = c; fov = 30; focus = Hm; aper = 30; break; }   // push in on "¡Pues escucha!"
    case 'twoWide': { const c = mid.clone().add(V(0, -.3, 0)); pos = orbit(c, lerp(-6, 2, sm), 4, lerp(4.4, 5.7, e)); look = c; fov = 33; focus = mid; aper = 9; break; }   // the camera backs off as the beat drops
    case 'miloPane': { const c = Hm.clone().lerp(PALM, .5).add(V(0, .03, 0)); pos = orbit(c, lerp(14, 8, sm), -4, lerp(2.5, 2.28, sm)); look = c; fov = 32; focus = PALM; aper = 20; break; }
    case 'pacoQ2': { const c = Hp.clone().add(V(0, -.06, 0)); pos = orbit(c, lerp(-70, -63, sm), 2, lerp(2.3, 2.1, sm)); look = c.clone().add(V(0, -.06, 0)); fov = 30; focus = Hp; aper = 34; break; }
    case 'miloLatte': { const c = Hm.clone().lerp(PALM, .5).add(V(0, .03, 0)); pos = orbit(c, lerp(10, 4, sm), -5, lerp(2.5, 2.28, sm)); look = c; fov = 32; focus = PALM; aper = 20; break; }
    case 'pacoQ3': { const c = Hp.clone().add(V(0, -.28, 0)); pos = orbit(c, lerp(-38, -33, sm), 4, lerp(3.4, 3.0, sm)); look = c.clone().add(V(.15, 0, 0)); fov = 32; focus = Hp; aper = 15; break; }   // wide enough to read the point at the stall
    case 'miloMela': { const c = Hm.clone().lerp(PALM, .5).add(V(0, .03, 0)); pos = orbit(c, lerp(6, 0, sm), -4, lerp(2.5, 2.28, sm)); look = c; fov = 32; focus = PALM; aper = 22; break; }
    case 'pacoQ4': { const c = Hp.clone().add(V(0, -.14, 0)); pos = orbit(c, lerp(-58, -52, sm), 2, lerp(2.5, 2.3, sm)); look = c.clone().add(V(0, -.04, 0)); fov = 31; focus = Hp; aper = 30; break; }   // wide enough for the hand at the throat
    case 'miloAcqua': { const c = Hm.clone().lerp(PALM, .58).add(V(0, .04, 0)); pos = orbit(c, lerp(12, 6, sm), -6, lerp(2.45, 2.25, sm)); look = c; fov = 32; focus = PALM; aper = 20; break; }   // bottle above the karaoke pill
    case 'pacoQ5': { const c = Hp.clone().add(V(0, -.24, 0)); pos = orbit(c, lerp(-34, -30, sm), 3, lerp(3.2, 2.9, sm)); look = c.clone().add(V(.15, 0, 0)); fov = 32; focus = Hp; aper = 16; break; }
    case 'twoFragola': { const c = mid.clone().add(V(0, -.28, 0)); pos = orbit(c, lerp(4, 10, sm), 2, lerp(4.6, 4.2, sm)); look = c; fov = 32; focus = PALM; aper = 12; break; }
    case 'cartTrack': { pos = V(2.4, 1.5, 4.8).lerp(V(-1.9, 1.5, 4.9), sm); const c = mid.clone().add(V(0, -.32, 0)); look = c; fov = 34; focus = mid; aper = 10; break; }   // lateral truck as they cross to the gelateria
    case 'miloGelato': { const c = Hm.clone().lerp(PALM, .5).add(V(0, .03, 0)); pos = orbit(c, lerp(-6, 4, sm), -3, lerp(2.7, 2.4, sm)); look = c; fov = 32; focus = PALM; aper = 18; break; }   // the cone close, the cart sign behind
    case 'pacoProud': { const c = Hp.clone().add(V(0, -.07, 0)); pos = orbit(c, lerp(-50, -44, sm), 2, lerp(2.3, 2.1, sm)); look = c.clone().add(V(0, -.06, 0)); fov = 30; focus = Hp; aper = 32; break; }
    case 'miloOrder': { const c = Hm.clone().add(V(-.12, -.2, 0)); pos = orbit(c, lerp(-4, 5, sm), 2, lerp(3.1, 2.75, sm)); look = c; fov = 31; focus = PALM; aper = 14; break; }   // the cart and its cone sign behind him
    case 'pacoSly': { const c = Hp.clone().add(V(0, -.05, 0)); pos = orbit(c, lerp(-62, -56, sm), 1, lerp(2.2, 2.0, sm)); look = c.clone().add(V(0, -.06, 0)); fov = 30; focus = Hp; aper = 36; break; }
    case 'miloNo': { const c = Hm.clone().add(V(0, -.12, 0)); pos = orbit(c, lerp(8, 14, sm), 0, lerp(2.45, 2.2, sm)); look = c; fov = 30; focus = Hm; aper = 28; break; }
    case 'danceWide': { const c = V(-0.65, 1.28, 0.35); pos = orbit(c, lerp(-12, 6, sm), 9, lerp(5.4, 5.0, sm)); look = c; fov = 33; focus = mid; aper = 9; break; }
    default: { const c = V(-0.7, 1.3, 0.3); pos = orbit(c, lerp(4, 8, e), lerp(7, 16, e), lerp(5.0, 8.6, e)); look = c.clone().add(V(0, lerp(0, .9, e), 0)); fov = lerp(33, 37, e); focus = mid; aper = lerp(9, 4, e); }
  }
  camera.fov = fov; camera.position.copy(pos); camera.lookAt(look); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  post.dof.focus = camera.position.distanceTo(focus); post.dof.aper = aper; post.dof.maxCoc = 9;
  return name;
}

// —— HUD (same design language as episode 01) ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const GOLD = '#F2C14E', GREEN = '#8DC26F', CREAM = '#f6efe0', BLUE = 'rgba(53,76,99,.86)';
const LC = l => l === 'es' ? GOLD : GREEN;
function pill(x, y, w, h, c = BLUE) { g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill(); }
const lineSpan = (L, i) => { const nx = lyrics.lines[i + 1]; let b = Math.max(L.t1 + .6, L.t0 + 1.8); if (nx) b = Math.min(b, nx.t0 - .25); return [L.t0 - .35, b]; };
function karaoke(t) {
  const i = lyrics.lines.findIndex((L, k) => { const [a, b] = lineSpan(L, k); return t >= a && t < b; });
  if (i < 0) return;
  const Ln = lyrics.lines[i], [a, b] = lineSpan(Ln, i), al = sstep(a, a + .2, t) * (1 - sstep(b - .2, b, t));
  let fs = 66 * SC; const fs2 = 42 * SC, y = H * .79;
  g.save(); g.globalAlpha = al; g.textBaseline = 'middle';
  g.font = `700 ${fs}px Quicksand`;
  const sep = ' ';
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
  });
  if (Ln.tr) { g.font = `600 ${fs2}px Quicksand`; g.fillStyle = LC(Ln.tr.lang); g.textAlign = 'center'; g.fillText(Ln.tr.text, W / 2, y + 66 * SC); g.textAlign = 'left'; }
  g.restore();
}
function cards(t) {
  CARDS.forEach(c => {
    if (t < c.t_es - .05 || t > c.t1 + .3) return;
    if (CARDS.some(d => d !== c && d.t_es > c.t_es && t >= d.t_es - .05)) return;
    const sx = W / 2, sy = H * .145;
    const a = pop((t - c.t_es + .05) / .55) * (1 - sstep(c.t1, c.t1 + .3, t)), it = sstep(c.t_it - .05, c.t_it + .12, t);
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
  g.save(); g.globalAlpha = a * .82; g.fillStyle = CREAM; g.beginPath(); g.roundRect(W * .08, 200 * SC, W * .84, 260 * SC, 40 * SC); g.fill();
  g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const T = TITLE.line1, fs = 104 * SC; g.font = `700 ${fs}px "Josefin Sans"`;
  const ws = [...T].map(ch => g.measureText(ch).width), tr = 10 * SC, tot = ws.reduce((p, q) => p + q, 0) + tr * (T.length - 1);
  let x = W / 2 - tot / 2; g.textAlign = 'left'; g.shadowColor = 'rgba(246,239,224,.9)'; g.shadowBlur = 24 * SC;
  [...T].forEach((ch, i) => { const s = t - (TITLE.t0 + i * .06), off = s < 0 ? 1 : Math.exp(-7 * s) * Math.cos(12 * s); g.globalAlpha = a * clamp(s * 4); g.fillStyle = '#354C63'; g.fillText(ch, x, 300 * SC + off * 60 * SC); x += ws[i] + tr; });
  g.globalAlpha = a * sstep(TITLE.t0 + .8, TITLE.t0 + 1.3, t); g.textAlign = 'center';
  g.font = `700 ${48 * SC}px "Josefin Sans"`; g.fillStyle = '#C9772F'; g.fillText(TITLE.line2, W / 2, 372 * SC);
  g.font = `500 ${32 * SC}px Quicksand`; g.fillStyle = '#354C63'; g.fillText(TITLE.line3, W / 2, 428 * SC);
  g.restore();
}
function recap(t) {
  if (t < RECAP.t0) return;
  const a = sstep(RECAP.t0, RECAP.t0 + .5, t), x = W / 2, y0 = 190 * SC, rowH = 76 * SC;
  g.save(); g.globalAlpha = a * .84; g.fillStyle = CREAM; g.beginPath(); g.roundRect(W * .12, y0 - 100 * SC, W * .76, 140 * SC + rowH * RECAP.words.length, 40 * SC); g.fill();
  g.globalAlpha = a; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.font = `700 ${56 * SC}px "Josefin Sans"`; g.fillStyle = '#354C63'; g.fillText('PACO & MILO', x, y0 - 38 * SC);
  RECAP.words.forEach(([es, it], i) => {
    const s = t - (RECAP.t0 + .5 + i * .3), al = a * clamp(s * 3), y = y0 + 56 * SC + i * rowH + 24 * SC * Math.exp(-7 * Math.max(0, s)) * (s < 0 ? 0 : 1);
    if (s <= 0) return;
    g.globalAlpha = al; g.font = `600 ${46 * SC}px "Josefin Sans"`; g.textAlign = 'right'; g.fillStyle = '#C9772F'; g.fillText(es, x - 42 * SC, y);
    g.textAlign = 'center'; g.fillStyle = 'rgba(53,76,99,.7)'; g.fillText('→', x, y);
    g.textAlign = 'left'; g.fillStyle = '#4F7A3A'; g.fillText(it, x + 42 * SC, y);
  });
  g.restore();
}
function fade(t) { const [a, b] = RECAP.fade, k = sstep(a, b, t); if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = '#1d1a17'; g.fillRect(0, 0, W, H); g.restore(); }
function hud(t) { g.clearRect(0, 0, W, H); if (QS.get('nohud')) return; title(t); cards(t); karaoke(t); recap(t); fade(t); }

// —— render ——
function render(t) {
  // order keeps every frame a pure function of t: arms first (the palm does not depend on the camera),
  // then the camera (it frames the palm), then the final acting pass whose 'cam' gazes read that camera.
  actors.milo.update(t);
  PALM = updateHold(t);
  const shot = cam(t);
  actors.milo.update(t); actors.paco.update(t);
  updateHold(t);
  set.update(t);
  if (!QS.get('dry')) { post.composer.render(); hud(t); }
  window.SHOT = shot;
}
const FROM = +(QS.get('from') ?? 0);
window.DUR = +(QS.get('dur') ?? DUR) - FROM;
window.render = t => render(t + FROM);
await document.fonts.load(`700 60px "Josefin Sans"`); await document.fonts.load(`700 60px Quicksand`); await document.fonts.load(`600 40px Quicksand`);
render(+(QS.get('t') ?? 20));
window.DBG = { scene, camera, CH, actors, headPos, grip, mount, foods, market, mouth, lyrics };
window.READY = true;
