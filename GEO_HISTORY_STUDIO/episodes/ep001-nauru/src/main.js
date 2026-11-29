// main.js — EP001 page: builds the world, the paper stage and the office; per frame renders the visible set(s),
// composites transitions, draws the overlay. Contract: window.render(t), DUR, READY, EV (sound events), TEXTS.
import * as THREE from 'three';
import { makeWorld, makeRenderer, loadJSON } from '../engine/world.js';
import { makeOverlay, PAL } from '../engine/overlay.js';
import { ss, inOut, lerp, clamp } from '../engine/anim.js';
import { DUR, LINES, COL, BLOCKS, TRANS, K } from './story.js';
import { makeWorldShots } from './worldShots.js';

const q = new URLSearchParams(location.search); const SS = +(q.get('ss') || 1);
if (q.get('mode') === 'sheet') { const { sheet } = await import('./sheet.js'); await sheet(document.getElementById('ov'), q.get('who')); window.DUR = 1; window.render = () => {}; window.READY = true; await new Promise(() => {}); }
const W = 1080, H = 1920;
await Promise.all(['500 30px "Barlow Condensed"', '600 30px "Barlow Condensed"', '800 30px "Barlow Condensed"', '400 30px "Lilita One"', '600 30px Inter', '800 30px Inter'].map(f => document.fonts.load(f)));
try { window.LIP = await loadJSON('voices/lipsync.json'); } catch { window.LIP = {}; }
const renderer = makeRenderer(document.getElementById('gl'), W, H, SS); renderer.localClippingEnabled = true;
const sunLL = [118, 18].map(v => v * Math.PI / 180);
const world = await makeWorld({ base: 'engine/data/', bbox: [90, 215, -55, 35], sunEcef: [Math.cos(sunLL[1]) * Math.cos(sunLL[0]), Math.cos(sunLL[1]) * Math.sin(sunLL[0]), Math.sin(sunLL[1])] });
const wcam = new THREE.PerspectiveCamera(40, W / H, .002, 1e6);
const shots = makeWorldShots(world);
const { makeField } = await import('./field.js');
const { makeOffice } = await import('./office.js');
const { makeOfficeAnim } = await import('./officeAnim.js');
const nauru = await loadJSON('engine/data/nauru.json');
const field = makeField();
const office = makeOffice(world, { coast: nauru.coast });
const ov = makeOverlay(document.getElementById('ov'));
// ---- the chart (illustrative shape only: the verified anchors are written on it, the curve between is schematic)
const CHART = { data: [[1906, 2], [1920, 6], [1940, 9], [1950, 14], [1960, 24], [1968, 40], [1975, 78], [1981, 80], [1991, 66], [2000, 30], [2006, 10]],
  xr: [1906, 2006], yr: [0, 100], ticksX: [1906, 1968, 2006] };
function boardDraw(t) {   // the same chart on the office wall board (the match from the map's chart)
  const g = office.bg, w = 900, h = 760; g.fillStyle = '#18222c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8a46a'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18);
  const X = v => 90 + (v - 1906) / 100 * 740, Y = v => 640 - v / 100 * 480; const upto = t < 50 ? 1975 : lerp(1975, 2006, ss(55, 63, t));
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 3; g.beginPath(); g.moveTo(90, 160); g.lineTo(90, 640); g.lineTo(830, 640); g.stroke();
  g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; let prev = null;
  for (let x = 1906; x <= upto; x += 1) { let k = 0; while (k < CHART.data.length - 2 && CHART.data[k + 1][0] < x) k++; const [x0, y0] = CHART.data[k], [x1, y1] = CHART.data[k + 1]; const y = y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    if (prev) { g.strokeStyle = x > 1985 ? PAL.red : PAL.amber; g.beginPath(); g.moveTo(X(prev[0]), Y(prev[1])); g.lineTo(X(x), Y(y)); g.stroke(); } prev = [x, y]; }
  g.font = '600 40px "Barlow Condensed"'; g.fillStyle = '#f6efdf'; g.fillText('PHOSPHATE ECONOMY · ILLUSTRATIVE TREND', 70, 110);
  g.font = '500 30px "Barlow Condensed"'; for (const x of CHART.ticksX) g.fillText(String(x), X(x) - 28, 690);
  office.board.refresh();
}
const oanim = makeOfficeAnim(office, boardDraw);
// the board's plot area as seen from the board shot: the map chart lands exactly there (the match into the office)
const { BOARD_SHOT } = await import('./officeAnim.js');
office.scene.updateMatrixWorld(true);
const BOX = (() => { const c = new THREE.PerspectiveCamera(40, W / H, .02, 50); c.position.copy(BOARD_SHOT.p); c.lookAt(BOARD_SHOT.l); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const pr = v => { const p = v.project(c); return [(p.x * .5 + .5) * W, (1 - (p.y * .5 + .5)) * H]; };
  const a = pr(office.board.toWorld(90, 160)), b = pr(office.board.toWorld(830, 640)); return [a[0], a[1], b[0] - a[0], b[1] - a[1]]; })();
// ---- compositor: two sets rendered to targets, mixed by a shaped mask
const RT = () => new THREE.WebGLRenderTarget(W * SS, H * SS, { samples: 4, colorSpace: THREE.SRGBColorSpace });
const rtA = RT(), rtB = RT();
const comp = new THREE.ShaderMaterial({
  uniforms: { a: { value: rtA.texture }, b: { value: rtB.texture }, k: { value: 0 }, mode: { value: 0 }, c: { value: new THREE.Vector2(.5, .5) }, rect: { value: new THREE.Vector4(0, 0, 1, 1) }, zoomA: { value: 1 }, zoomB: { value: 1 }, asp: { value: W / H } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D a, b; uniform float k, mode, zoomA, zoomB, asp; uniform vec2 c; uniform vec4 rect; varying vec2 vUv;
    void main(){
      vec2 ua = (vUv - c) / zoomA + c, ub = (vUv - c) / zoomB + c;
      vec4 A = texture2D(a, ua), B = texture2D(b, ub);
      float m = k;
      if (mode > .5 && mode < 1.5) { vec2 d = (vUv - c) * vec2(asp, 1.); float r = length(d); float R = k * 1.25; m = 1. - smoothstep(R - .004, R + .004, r); if (k <= 0.) m = 0.; }
      if (mode > 1.5) { vec2 lo = mix(rect.xy, vec2(0.), k), hi = mix(rect.zw, vec2(1.), k); float inside = step(lo.x, vUv.x)*step(vUv.x, hi.x)*step(lo.y, vUv.y)*step(vUv.y, hi.y); m = inside * smoothstep(0., .25, k); }
      gl_FragColor = mix(A, B, m);
    }`,
  depthTest: false, depthWrite: false,
});
const quadScene = new THREE.Scene(); quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp)); const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const setOf = t => (BLOCKS.find(b => t >= b[0] && t < b[1]) || BLOCKS[BLOCKS.length - 1])[2];
const sets = { world: { scene: world.scene, cam: wcam }, field: { scene: field.scene, cam: field.cam }, office: { scene: office.scene, cam: office.cam } };
function updateSet(name, t) { if (name === 'world') return shots.update(t, wcam); if (name === 'field') return field.update(t); world.island.terrain.material.clippingPlanes = []; world.island.setState({ mined: t < 64 ? .36 : 1 }); return oanim.update(t, office.cam); }
// ---- overlay schedule
const proj = (v, cam) => { const p = v.clone().project(cam); return [(p.x * .5 + .5) * W, (1 - (p.y * .5 + .5)) * H, p.z]; };
const visible = (v, cam) => { const p = v.clone().project(cam); if (p.z > 1) return false; const d = v.clone().sub(world.F.center).normalize(), e = cam.position.clone().sub(v).normalize(); return d.dot(e) > .02; };
function overlay(t, info) {
  ov.clear(); const g = ov.g; const cam = wcam; const set = setOf(t);
  // subtitles: each line's cards share the take's duration by length
  const DURS = window.VDUR || {};
  for (const L of LINES) { const d = DURS[L.id] || 3; if (t < L.t - .1 || t > L.t + d + .4) continue;
    const tot = L.cards.reduce((s, c) => s + c.length, 0); let acc = 0;
    L.cards.forEach((c, i) => { const c0 = L.t + d * acc / tot - (i ? 0 : .08); acc += c.length; const c1 = i === L.cards.length - 1 ? L.t + d + .35 : L.t + d * acc / tot - .02;
      ov.subtitle(t, c, { t0: c0, t1: c1, who: L.who, col: COL[L.who] }); }); }
  if (set === 'world' && info) {
    const A = shots.A;
    // S01 title
    ov.title(t, 'NAURU', { t0: K.title[0], t1: K.title[1], y: 640, px: 220, sub: 'THE ISLAND THAT SOLD ITSELF' });
    // S02 globe labels and the place marker
    const gl = ss(9.0, 9.6, t) * (1 - ss(11.6, 12.2, t));
    if (gl > 0) for (const [k, s, px] of [['australia', 'AUSTRALIA', 42], ['png', 'PAPUA NEW GUINEA', 26], ['nz', 'NEW ZEALAND', 28]]) { if (!visible(A[k], cam)) continue; const [x, y] = proj(A[k], cam); ov.label(t, s, x, y, { px, a: gl, track: 6, col: '#f4e9d0' }); }
    if (gl > 0 && visible(A.pacific, cam)) { const [x, y] = proj(A.pacific, cam); ov.label(t, 'PACIFIC OCEAN', clamp(x, 200, 860), clamp(y, 300, 1300), { px: 34, a: gl * .9, col: PAL.sea, w: 500, track: 10 }); }
    const mk = ss(9.2, 9.7, t) * (1 - ss(13.0, 13.6, t));
    if (mk > 0 && visible(A.nauru, cam)) { const [x, y] = proj(A.nauru, cam); const pr = ((t - 9.2) % 1.2) / 1.2;
      g.save(); g.globalAlpha = mk; g.strokeStyle = PAL.amberCore; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 14 + pr * 60, 0, 7); g.globalAlpha = mk * (1 - pr); g.stroke(); g.globalAlpha = mk; g.fillStyle = PAL.amberCore; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 60, y - 110); g.lineTo(x + 230, y - 110); g.stroke(); g.restore(); ov.label(t, 'NAURU', x + 145, y - 110, { px: 44, a: mk, w: 800, track: 8, col: PAL.amberCore }); }
    // distance to Australia (schematic dashed arc) during the dive
    const da = ss(10.0, 10.5, t) * (1 - ss(11.6, 12.0, t));
    if (da > 0) { const pts = shots.routes[0].filter(p => visible(p, cam)).map(p => proj(p, cam)); if (pts.length > 2) { g.save(); g.globalAlpha = da; g.setLineDash([14, 12]); g.strokeStyle = '#f6efdf'; g.lineWidth = 3; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore();
      const m = pts[pts.length >> 1]; ov.label(t, '> 3,000 km to Australia', m[0] + 20, m[1], { px: 32, a: da, align: 'left' }); } }
    ov.bigNumber(t, { t0: 11.4, t1: 15.0, x: 540, y: 470, value: 21, unit: 'km²', note: 'land area · CIA World Factbook / Britannica', approx: true, px: 180 });
    ov.badge(t, '3rd SMALLEST COUNTRY ON EARTH', { t0: 12.0, t1: 15.0, x: 290, y: 600, col: PAL.amberCore });
    if (t > 13.2 && t < 15.3) { const a = ss(13.2, 13.6, t) * (1 - ss(14.9, 15.3, t)); const p0 = proj(new THREE.Vector3(-1, 0, 2.9), cam), p1 = proj(new THREE.Vector3(1, 0, 2.9), cam); ov.scaleBar(t, { x: p0[0], y: p0[1] + 40, px: p1[0] - p0[0], km: 2, a }); }
    // S02→S03 rewind
    if (t > K.rewind[0] - .2 && t < K.rewind[1] + 1.4) { const a = ss(K.rewind[0] - .2, K.rewind[0], t) * (1 - ss(K.rewind[1] + 1, K.rewind[1] + 1.4, t)); const yr = Math.round(lerp(2020, 1900, ss(K.rewind[0], K.rewind[1], t)));
      ov.yearTag(t, { t0: K.rewind[0] - .2, t1: K.rewind[1] + 1.4, year: yr === 1900 ? 'c. 1900' : yr, text: 'before mining · reconstruction' }); }
    ov.badge(t, 'RECONSTRUCTION · RELIEF ×3 · LAND COVER ILLUSTRATIVE', { t0: 15.4, t1: 19.2, x: 60, y: 1700 });
    if (t > 18.0 && t < 19.6) ov.yearTag(t, { t0: 18.0, t1: 19.6, year: 'TIME-LAPSE', text: 'many thousands of years of seabirds', col: PAL.cream });
    if (t > 20.2 && t < 22.6) { const a = ss(20.4, 20.8, t) * (1 - ss(22.3, 22.6, t));
      for (const [k, s, c] of [['phos', 'PHOSPHATE ROCK', PAL.amberCore], ['lime', 'CORAL LIMESTONE', '#ffffff']]) { const [x, y] = proj(A[k], cam); ov.label(t, s, clamp(x, 200, 880), y, { px: 36, a, col: c, w: 800, dy: 12 }); } }
    ov.badge(t, 'SIMPLIFIED CROSS-SECTION · NOT TO SCALE · GUANO-DERIVED (STANDARD ACCOUNT)', { t0: 20.0, t1: 22.6, x: 40, y: 1700 });
    // S04 timeline tags, the tonnage, the routes → chart
    for (const [t0, t1, yr, txt] of K.tags) ov.yearTag(t, { t0, t1, year: yr, text: txt, y: 290 });
    ov.badge(t, 'MACHINES ENLARGED ×3–6 FOR LEGIBILITY', { t0: 29.4, t1: 34.5, x: 60, y: 1700 });
    ov.bigNumber(t, { t0: 35.6, t1: 37.4, x: 540, y: 560, value: 2, unit: 'million t / yr', note: 'phosphate output, 1970s · US Bureau of Mines', approx: true, px: 150 });
    let routePts = null;
    if (t > K.route[0] && t < K.chart[1]) {
      const r = ss(K.route[0], K.route[1] - .6, t), fade = 1 - ss(K.chart[0] + .2, K.chart[0] + .5, t);
      shots.routes.forEach((rt, j) => { const pts = rt.filter(p => visible(p, cam)).map(p => proj(p, cam)); const n = Math.max(2, Math.round(pts.length * r));
        if (j === 0) routePts = pts.slice(0, n);
        g.save(); g.globalAlpha = fade; g.strokeStyle = PAL.amber; g.lineWidth = 7; g.shadowColor = PAL.amber; g.shadowBlur = 14; g.lineCap = 'round'; g.beginPath(); pts.slice(0, n).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); });
      ov.badge(t, 'EXPORT ROUTES · SCHEMATIC', { t0: K.route[0] + .3, t1: K.chart[0] + .4, x: 60, y: 1700, col: PAL.amberCore });
    }
    if (t > K.chart[0] && t < 38.7) { const mo = inOut(ss(K.chart[0], K.chart[0] + 1.0, t));
      const from = routePts && routePts.length > 4 ? routePts : null;
      ov.chart(t, { box: BOX, data: CHART.data, xr: CHART.xr, yr: CHART.yr, reveal: lerp(.45, .69, ss(K.chart[0] + .3, 38.4, t)), from, morph: mo, a: 1, area: false,
        title: 'PHOSPHATE ECONOMY', unit: 'illustrative trend · shape only', ticksX: CHART.ticksX, note: 'anchors: independence 1968 · ~2 Mt/yr output in the 1970s (USBM)',
        labels: [{ at: 1968, v: 40, s: '1968', dx: -40 }, { at: 1975, v: 78, s: 'one of the highest incomes per person (est.)', align: 'left', dx: -330, dy: -30 }] }); }
    // S06 depletion: the year, the chart going down, ~80 %
    if (t > 53.2 && t < 64.3) { const a = ss(53.2, 53.7, t) * (1 - ss(63.9, 64.3, t));
      const yr = Math.round(lerp(1970, 2005, ss(54, 62, t))); ov.yearTag(t, { t0: 53.2, t1: 64.3, year: yr >= 2000 ? '2000s' : String(Math.floor(yr / 10) * 10) + 's', text: 'mining history · time-lapse', y: 290 });
      ov.chart(t, { box: [170, 830, 740, 300], data: CHART.data, xr: CHART.xr, yr: CHART.yr, reveal: lerp(.69, 1, ss(55, 63, t)), a, title: 'PHOSPHATE ECONOMY', unit: 'illustrative trend · shape only', ticksX: [1906, 2006], dropAfter: 1985, area: false }); }
    ov.bigNumber(t, { t0: 60.4, t1: 64.2, x: 540, y: 600, value: 80, unit: '%', note: 'of the land mined · the interior plateau ("Topside")', approx: true, px: 170, col: '#ffd0c4' });
    ov.badge(t, 'RECONSTRUCTION · MINED AREA SCHEMATIC', { t0: 53.0, t1: 60.2, x: 60, y: 1700 });
    // S07: rehabilitation and today's income (documented items only)
    if (t > 71 && t < 76) { const a = ss(71.2, 71.7, t) * (1 - ss(75.4, 76, t)); const [x, y] = proj(A.regrow, cam); ov.label(t, 'REHABILITATION ON MINED LAND', x, y - 30, { px: 32, a, dot: true, col: '#bff0b0' }); ov.label(t, 'Nauru Rehabilitation Corporation · since 1999 · location illustrative', x, y + 14, { px: 22, a, col: '#e6f5e0', w: 500 }); }
    if (t > 72.2 && t < 76.2) { const a = ss(72.2, 72.7, t) * (1 - ss(75.6, 76.2, t)); ov.label(t, 'TODAY: FISHING LICENCE FEES', 540, 420, { px: 40, a, col: PAL.sea, track: 3 }); ov.label(t, 'the largest non-aid income (RNZ, 2021) · plus aid and a new trust fund', 540, 462, { px: 24, a, col: PAL.sea, w: 500 }); }
    ov.badge(t, 'PRESENT DAY', { t0: 70.4, t1: 75.8, x: 60, y: 300, col: PAL.cream });
    if (t > K.end[0]) { ov.title(t, 'THE ISLAND THAT SOLD ITSELF', { t0: K.end[0], t1: 85, y: 820, px: 74, sub: 'EP001 · NAURU', track: 4 }); }
    const srcA = ss(.2, .8, t);
    const src = t < 15 || t > 76 ? 'Imagery: NASA Blue Marble · Borders: Natural Earth · Coast: © OpenStreetMap contributors (ODbL) via geoBoundaries' : 'Island geometry: © OpenStreetMap contributors (ODbL) via geoBoundaries · relief, land cover and machines reconstructed';
    ov.sourceLine(t, src, { a: srcA * .9, y: 1880 });
  }
  if (set === 'office' && t < 39.0) ov.chart(t, { box: BOX, data: CHART.data, xr: CHART.xr, yr: CHART.yr, reveal: .69, a: 1 - ss(38.6, 38.95, t), ticksX: CHART.ticksX, area: false });
  if (set === 'office') ov.badge(t, 'SATIRICAL DRAMATISATION · IMAGINARY CHARACTERS · NOT A REAL EVENT OR QUOTE', { t0: 38.8, t1: 70, x: 40, y: 1700 });
  if (set === 'office' && t > 46.8 && t < 50.2) ov.bigNumber(t, { t0: 46.8, t1: 50.2, x: 500, y: 300, value: 1, prefix: 'A$', unit: 'billion', note: 'phosphate trust at its peak, c. 1991 · Commonwealth Secretariat', approx: true, px: 140 });
  if (set === 'field') ov.badge(t, 'IMAGINARY CHARACTER', { t0: 22.9, t1: 29, x: 60, y: 1700 });
}
// ---- events for the sound (window.EV): picture-synchronous
const EV = [];
const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });
[0.25, .55, .7, .85, 1.0, 1.15].forEach((t, i) => ev(t, i < 3 ? 'thud_soft' : 'coin', {}));
ev(K.wealthOut[0], 'sink', { dur: 1.6 }); ev(K.scar[0], 'rumble', { dur: 2.4 }); ev(5.2, 'whoosh_out', { dur: 2.2 }); ev(K.title[0], 'title');
ev(10.3, 'whoosh_in', { dur: 2.4 }); ev(9.3, 'ping'); ev(11.4, 'tick_count', { dur: .9 }); ev(12.7, 'rise', { dur: 1.8 }); ev(K.rewind[0], 'rewind', { dur: 1.0 });
ev(15.5, 'birds', { dur: 5 }); ev(K.section[0], 'cut_open', { dur: 1.0 }); ev(K.layer[0], 'layer', { dur: 2.2 });
ev(22.4, 'paper_slide'); ev(23.1, 'paper_pop'); ev(27.8, 'boing'); ev(28.6, 'iris', { dur: .8 });
for (let t = 29.3; t < 34.5; t += 2.4) { ev(t + .2, 'dig'); ev(t + 1.3, 'dump'); }
ev(31.0, 'truck', { dur: 2.6 }); ev(33.7, 'tip', { dur: .6 }); ev(33.9, 'conveyor', { dur: 1.2 }); ev(35.0, 'horn'); ev(35.0, 'ship', { dur: 3.5 });
K.tags.forEach(([t0]) => ev(t0, 'stamp')); ev(35.6, 'tick_count', { dur: .9 }); ev(K.route[0], 'line_draw', { dur: 2.4 }); ev(K.chart[0], 'morph', { dur: 1.0 });
for (let t = K.astEnter[0]; t < K.astEnter[1]; t += .3) ev(t, 'step');
ev(K.place[1] - .05, 'folder_down'); ev(K.reach[1], 'paper_grab'); ev(K.open[0] + .1, 'paper_flip'); ev(K.pop[0], 'pop_up'); ev(K.pop[0] + .5, 'cash_register');
ev(46.8, 'tick_count', { dur: .9 }); ev(K.collapse[0], 'collapse', { dur: .8 }); ev(K.push[0], 'push', { dur: 3 });
ev(53.2, 'tick_loop', { dur: 9 }); ev(54.0, 'machines', { dur: 8 }); ev(60.4, 'tick_count', { dur: .9 }); ev(57.5, 'chart_fall', { dur: 5.5 });
ev(K.ledger[0] + .25, 'book_open'); ev(68.9, 'chair_creak'); ev(69.6, 'window', { dur: .8 }); ev(72.2, 'gulls', { dur: 4 }); ev(75.6, 'whoosh_out', { dur: 4 }); ev(K.end[0], 'title');
window.EV = EV;
// ---- render
window.DUR = DUR;
let lastSet = null;
window.render = (t) => {
  const tr = TRANS.find(x => t >= x[0] && t < x[1]);
  let info = null;
  if (!tr) {
    const s = setOf(t); const r = updateSet(s, t); if (s === 'world') info = r; const S = sets[s];
    renderer.setRenderTarget(null); renderer.render(S.scene, S.cam);
  } else {
    const [t0, t1, A, B, kind, o] = tr; const u = (t - t0) / (t1 - t0);
    const ra = updateSet(A, t); renderer.setRenderTarget(rtA); renderer.render(sets[A].scene, sets[A].cam);
    const rb = updateSet(B, t); renderer.setRenderTarget(rtB); renderer.render(sets[B].scene, sets[B].cam);
    if (A === 'world') info = ra; if (B === 'world') info = info || rb;
    comp.uniforms.mode.value = kind === 'iris' ? 1 : kind === 'window' ? 2 : 0;
    comp.uniforms.k.value = kind === 'cut' ? (u > .5 ? 1 : 0) : inOut(u);
    comp.uniforms.zoomA.value = kind === 'match' ? lerp(1, o.zoom, inOut(u)) : 1; comp.uniforms.zoomB.value = kind === 'match' ? lerp(1 / o.zoom, 1, inOut(u)) : 1;
    if (kind === 'window') { comp.uniforms.rect.value.set(o.x0, 1 - o.y1, o.x1, 1 - o.y0); }
    renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
  }
  overlay(t, info);
  window.TEXTS = ov.TEXTS;
};
// rig QA without rendering: run every character pose of the film at 30 fps and collect IK clamps
window.QA_RIG = () => { for (const c of [office.off, office.ast, field.ast]) c.QA.clamps.length = 0;
  for (let f = 0; f < DUR * 30; f++) { const t = f / 30; const s = setOf(t); if (s === 'field') field.update(t); if (s === 'office') oanim.update(t, office.cam); }
  const all = [...office.off.QA.clamps, ...office.ast.QA.clamps, ...field.ast.QA.clamps];
  const by = {}; for (const [t, who, limb] of all) { const k = who + ':' + limb; (by[k] ||= []).push(t); }
  const spans = {}; for (const k in by) { const ts = by[k].sort((a, b) => a - b); const sp = []; let a = ts[0], b = ts[0]; for (const x of ts.slice(1)) { if (x - b > .05) { sp.push([a, b]); a = x; } b = x; } sp.push([a, b]); spans[k] = sp; }
  return { frames: DUR * 30, clampFrames: all.length, spans }; };
window.QA_INFO = () => ({ minedShare: world.island.stats.minedShare, offClamps: office.off.QA.clamps.length, astClamps: office.ast.QA.clamps.length + field.ast.QA.clamps.length, clampList: [...office.off.QA.clamps, ...office.ast.QA.clamps, ...field.ast.QA.clamps].slice(0, 40) });
try { window.VDUR = await loadJSON('voices/dur.json'); } catch { window.VDUR = {}; }
// warm-up: compile every set's shaders once
for (const s of ['world', 'field', 'office']) { updateSet(s, s === 'world' ? 1 : s === 'field' ? 24 : 41); renderer.compile(sets[s].scene, sets[s].cam); }
window.render(0);
window.READY = true;
