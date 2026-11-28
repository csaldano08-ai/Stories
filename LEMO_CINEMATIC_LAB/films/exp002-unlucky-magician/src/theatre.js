// theatre.js — the 1930s stage: painted once into cached canvases (back: backdrop, floor; front: proscenium, valance, legs,
// footlight hoods), plus the live layers: the main curtain, the magician's table, spotlights, footlight glow, the audience.
// World units: the stage floor is at y = FLOOR, the proscenium opening spans x 160–2240.
import * as T from './toon.js';
import { P } from './kit.js';
import { wash, makeBG, withCanvas, drawBG } from './bgkit.js';
import { mulberry, clamp, lerp, TAU } from '/core/lib.js';
const { shape, stroke, ell, arc, rr, rect, spline, quad } = T;

export const FLOOR = 900, APRON = 1010, TABLE = { x: 1420, top: FLOOR - 214 }, STAGE = { x0: 160, x1: 2240 };

export function paintBack() {
  const bg = makeBG(-300, -300, 2700, 1500, 1.3);
  withCanvas(bg, (g, raw) => {
    // house wall (dark) behind everything
    wash(rect(-310, -310, 3020, 1820), '#3F4344', { line: false, seed: 1, edge: 0 });
    // backdrop: a painted night-sky drape: mid-grey with soft folds, a crescent moon and stars
    wash(rect(150, 30, 2100, FLOOR - 26), '#7C8181', { seed: 2, edge: .2 });
    raw(); for (let x = 150; x < 2250; x += 70) { g.fillStyle = 'rgba(20,22,23,.08)'; g.fillRect(x, 30, 26, FLOOR - 30); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x + 34, 30, 14, FLOOR - 30); }
    wash(spline([[1760, 210], [1700, 250], [1680, 320], [1712, 392], [1780, 424], [1738, 374], [1730, 312], [1752, 252]], true, 6), '#B9BDBD', { seed: 3, edge: .1 });
    const R = mulberry(9); for (let i = 0; i < 26; i++) { const x = 220 + R() * 1960, y = 70 + R() * 520, s = 8 + R() * 10; if (Math.abs(x - 1730) < 120 && y < 470) continue; wash([[x, y - s], [x + s * .3, y - s * .3], [x + s, y], [x + s * .3, y + s * .3], [x, y + s], [x - s * .3, y + s * .3], [x - s, y], [x - s * .3, y - s * .3]], '#A9ADAD', { seed: i + 10, edge: 0, lw: 2 }); }
    // stage floor: boards in perspective toward a vanishing point above the stage
    wash(rect(150, FLOOR - 4, 2100, APRON - FLOOR + 8), '#9FA3A3', { seed: 4, edge: .08 });
    raw(); g.strokeStyle = 'rgba(30,32,33,.35)'; g.lineWidth = 2;
    for (let i = -14; i <= 14; i++) { const xb = 1200 + i * 150, xt = 1200 + i * 118; g.beginPath(); g.moveTo(xt, FLOOR); g.lineTo(xb, APRON); g.stroke(); }
    for (const y of [FLOOR + 30, FLOOR + 66]) { g.beginPath(); g.moveTo(150, y); g.lineTo(2250, y); g.stroke(); }
    // the apron front and the dark pit below
    wash(rect(100, APRON, 2200, 26), '#4E5253', { seed: 5 });
    wash(rect(-310, APRON + 26, 3020, 600), '#2C2F30', { line: false, seed: 6, edge: 0 });
  });
  return bg;
}
export function paintFront() {
  const bg = makeBG(-300, -300, 2700, 1500, 1.3);
  const g0 = bg.cv.getContext('2d'); g0.clearRect(0, 0, bg.cv.width, bg.cv.height);
  withCanvas(bg, (g, raw) => {
    g.clearRect(0, 0, bg.cv.width, bg.cv.height);
    // side legs (static velvet drapes) with fold shading and gold-ish tie-back tassels (in greys)
    for (const [x0, x1, s] of [[150, 370, 1], [2030, 2250, -1]]) {
      const pts = spline([[x0, 20], [x1, 20], [x1 - s * 10, 300], [x1 + s * 22, 560], [x1 - s * 4, 760], [x1 + s * 14, FLOOR + 10], [x0, FLOOR + 10]], true, 6);
      wash(pts, '#4C5051', { seed: x0, edge: .25 });
      raw(); for (let x = x0 + 18; x < x1 - 10; x += 34) { g.fillStyle = 'rgba(10,11,12,.16)'; g.fillRect(x, 20, 12, FLOOR - 10); }
      const tx = s > 0 ? x1 - 30 : x0 + 30; wash(rr(tx - 24, 470, 48, 18, 8), '#B4B8B8', { seed: 7 + x0 }); wash(spline([[tx - 10, 486], [tx + 10, 486], [tx + 16, 560], [tx, 584], [tx - 16, 560]], true, 4), '#A4A8A8', { seed: 8 + x0 });
    }
    // valance: scalloped swags across the top
    wash(rect(120, -30, 2160, 92), '#3E4243', { seed: 11, edge: .2 });
    for (let x = 150; x < 2250; x += 210) wash(spline([[x, 50], [x + 210, 50], [x + 190, 118], [x + 105, 150], [x + 20, 118]], true, 6), '#55595A', { seed: x + 2, edge: .2 });
    for (let x = 150; x <= 2250; x += 210) wash(spline([[x - 14, 40], [x + 14, 40], [x + 10, 160], [x, 176], [x - 10, 160]], true, 4), '#A4A8A8', { seed: x + 3 });
    // proscenium arch: thick moulded frame with rosettes
    wash([[-310, -310], [2710, -310], [2710, 1050], [2300, 1050], [2300, -60], [100, -60], [100, 1050], [-310, 1050]], '#5C6061', { seed: 12, edge: .3 });
    wash([[60, -100], [2340, -100], [2340, 1040], [2290, 1040], [2290, -48], [110, -48], [110, 1040], [60, 1040]], '#8A8E8E', { seed: 13, edge: .15 });
    for (const x of [80, 2320]) for (let y = 60; y < 1000; y += 120) wash(ell(x, y, 16, 16), '#B0B4B4', { seed: y + x });
    for (let x = 220; x < 2300; x += 200) wash(ell(x, -76, 18, 14), '#B0B4B4', { seed: x + 5 });
    // a crest at the top centre (a plain ornament, no text)
    wash(spline([[1080, -50], [1320, -50], [1300, -150], [1200, -196], [1100, -150]], true, 6), '#9A9E9E', { seed: 14 });
    wash(ell(1200, -110, 40, 34), '#C2C6C6', { seed: 15 });
    // footlight hoods along the apron
    for (let x = 300; x < 2120; x += 120) wash([[x - 40, APRON + 4], [x + 40, APRON + 4], [x + 30, APRON - 26], [x - 30, APRON - 26]], '#2E3132', { seed: x });
  }, true);
  return bg;
}

// live: the main curtain (two halves that part; the title is painted across them and splits with them)
export function curtain(o, t) {
  const u = o, g = T.g;
  for (const s of [-1, 1]) {
    const inner = lerp(1200, s < 0 ? 470 : 1930, u), outer = s < 0 ? 150 : 2250;
    const x0 = Math.min(inner, outer), x1 = Math.max(inner, outer), w = x1 - x0, nf = 9;
    const top = [], bot = [];
    for (let i = 0; i <= nf; i++) { const x = lerp(x0, x1, i / nf); top.push([x, 30]); }
    for (let i = nf; i >= 0; i--) { const x = lerp(x0, x1, i / nf), swing = s * Math.sin(t * 6 + i) * 6 * (u > 0 && u < 1 ? 1 : 0); bot.push([x + swing + (i % 2 ? 8 : -8), FLOOR + 12 - (i % 2 ? 0 : 10)]); }
    shape([...top, ...bot], { fill: '#4A4E4F', boil: .5, shade: () => {
      for (let i = 0; i < nf; i++) { const xa = lerp(x0, x1, (i + .2) / nf), xb = lerp(x0, x1, (i + .55) / nf); g.fillStyle = 'rgba(8,9,10,.28)'; const a = T.tx(xa, 30), b = T.tx(xb, FLOOR + 20); g.setTransform(1, 0, 0, 1, 0, 0); g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
      const a = T.tx(x0, FLOOR - 70), b = T.tx(x1, FLOOR + 20); g.fillStyle = 'rgba(220,224,224,.16)'; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);   // braid band
    } });
  }
}
// the magician's little round table with a fringed cloth (breathes with the beat)
export function table(bt, k = 1) {
  const { x, top } = TABLE, sq = 1 + .05 * Math.cos(TAU * bt);
  T.push(); T.translate(x, FLOOR); T.scale(1 / Math.sqrt(sq), sq); T.translate(-x, -FLOOR);
  shape(rr(x - 20, top + 10, 40, FLOOR - top - 30, 10), { fill: P.dark });
  shape(spline([[x - 90, FLOOR + 4], [x - 50, FLOOR - 22], [x + 50, FLOOR - 22], [x + 90, FLOOR + 4]], false, 4).concat([[x + 90, FLOOR + 8], [x - 90, FLOOR + 8]]), { fill: P.dark });
  // cloth: top ellipse + skirt with a scalloped fringe
  const sk = []; for (let i = 0; i <= 12; i++) { const a = i / 12; sk.push([x - 128 + a * 256, top + 70 + (i % 2 ? 10 : 0)]); }
  shape([[x - 120, top], ...sk.reverse().reverse(), [x + 120, top]].concat([]), { fill: P.light, shade: () => { const a = T.tx(x + 50, top), b = T.tx(x + 130, top + 90); T.g.setTransform(1, 0, 0, 1, 0, 0); T.g.fillStyle = 'rgba(40,44,45,.25)'; T.g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); } });
  shape(ell(x, top, 122, 20), { fill: P.pale });
  T.pop();
}
// spotlight: a soft cone from above-left and a pool on the floor, following a world x
export function spotlight(x, a = 1, w = 230) {
  const g = T.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen';
  const [tx0, ty0] = T.tx(x - 520, -60), [bl, by] = T.tx(x - w, FLOOR + 30), [br] = T.tx(x + w, FLOOR + 30), [tx1] = T.tx(x - 470, -60);
  const gr = g.createLinearGradient(0, ty0, 0, by); gr.addColorStop(0, `rgba(255,255,250,${.03 * a})`); gr.addColorStop(1, `rgba(255,255,250,${.13 * a})`);
  g.fillStyle = gr; g.beginPath(); g.moveTo(tx0, ty0); g.lineTo(tx1, ty0); g.lineTo(br, by); g.lineTo(bl, by); g.closePath(); g.fill();
  const [cx, cy] = T.tx(x, FLOOR + 10), rx = (br - bl) / 2, pool = g.createRadialGradient(cx, cy, 2, cx, cy, rx);
  pool.addColorStop(0, `rgba(255,255,250,${.26 * a})`); pool.addColorStop(1, 'rgba(255,255,250,0)'); g.fillStyle = pool; g.beginPath(); g.ellipse(cx, cy, rx, rx * .22, 0, 0, TAU); g.fill();
  g.restore();
}
export function footGlow(a = 1) {
  const g = T.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'screen';
  const [x0, y0] = T.tx(300, APRON - 30), [x1, y1] = T.tx(2120, FLOOR - 260);
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, `rgba(255,255,248,${.18 * a})`); gr.addColorStop(1, 'rgba(255,255,248,0)');
  g.fillStyle = gr; g.fillRect(x0 - 200, y1, x1 - x0 + 400, y0 - y1); g.restore();
}
// the audience: a row of heads in silhouette in the foreground (world y below the apron), bobbing on the beat; gloved hands clap
const HEADS = (() => { const R = mulberry(31), a = []; for (let x = 120; x < 2300; x += 150 + R() * 40) a.push({ x, r: 62 + R() * 16, hat: R() < .35 ? (R() < .5 ? 'bowler' : 'cloche') : (R() < .5 ? 'bun' : 'bald'), ph: R() * TAU }); return a; })();
export function audience(bt, clap = 0, t = 0) {
  for (const h of HEADS) {
    const bob = Math.abs(Math.sin(Math.PI * bt + h.ph * .2)) * 6 + (clap ? Math.abs(Math.sin(t * 22 + h.ph)) * 6 : 0), y = 1230 - bob;
    shape(spline([[h.x - h.r * 1.5, 1500], [h.x - h.r * 1.4, y + h.r * 1.1], [h.x, y + h.r * .7], [h.x + h.r * 1.4, y + h.r * 1.1], [h.x + h.r * 1.5, 1500]], true, 4), { fill: '#1B1D1E', lw: 4, line: '#0B0C0D' });
    shape(ell(h.x, y, h.r * .82, h.r), { fill: '#222526', lw: 4, line: '#0B0C0D' });
    if (h.hat === 'bowler') { shape(ell(h.x, y - h.r * .55, h.r * 1.15, h.r * .2), { fill: '#151718', lw: 4 }); shape(arc(h.x, y - h.r * .55, h.r * .7, h.r * .7, Math.PI, TAU, 14), { fill: '#151718', lw: 4 }); }
    if (h.hat === 'cloche') shape(spline([[h.x - h.r * .95, y - h.r * .2], [h.x - h.r * .8, y - h.r * .95], [h.x, y - h.r * 1.15], [h.x + h.r * .8, y - h.r * .95], [h.x + h.r * .95, y - h.r * .2]], true, 5), { fill: '#151718', lw: 4 });
    if (h.hat === 'bun') shape(ell(h.x + h.r * .1, y - h.r * .95, h.r * .35, h.r * .3), { fill: '#222526', lw: 4 });
    if (clap) for (const s of [-1, 1]) {   // white gloves clapping above the heads
      const c = Math.abs(Math.sin(t * 22 + h.ph)), hx = h.x + s * (8 + c * 22), hy = y - h.r * 1.3 - 30 * clap;
      T.push(); T.translate(hx, hy); T.rotate(s * (.6 - c * .5)); shape(ell(0, 0, 18, 24), { fill: '#C0C4C4', lw: 4 }); T.pop();
    }
  }
}
export { drawBG };
