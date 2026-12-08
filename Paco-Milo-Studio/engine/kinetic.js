// Kinetic typography for rap music videos (episode 3+, reusable). Replaces the old "pill + karaoke" subtitles.
// Draws on a 2D canvas over the 3D frame; every frame is a pure function of t.
//
// Elements
//   LINE  — the sung words of one line, revealed word by word ON their measured start (lyrics_timeline.json), an optional
//           smaller translation row under them. Max two rows on screen. No boxes, no panels, no outlines: clean type and
//           a soft shadow only for legibility. Spanish words warm white, the word being sung lifts to light blue;
//           Italian words warm white, the episode's vocabulary words in their own colour.
//   HERO  — the protagonist Italian word, big, placed near its object or beside the singer, with its own entrance style
//           (pop, slide, drop, syllables, rotate, wipe). A small Spanish source word sits above it. Repetitions of the
//           word pulse once (no constant bouncing); the word holds still while it is read and leaves with a quick fade.
//   ACCENT — a short graphic flick (three ticks) next to a hero on a strong musical accent.
// Placement is decided ONCE per element (at its start time) by placeBlock(): the first candidate position that stays in
// the platform safe area and does not cover any obstacle (faces, hands, the object) wins; the text then stays put.
import { clamp } from './facet.js';

export const KPAL = { white: '#FFF4E3', blue: '#9FDCFF', trWhite: 'rgba(255,244,227,.86)', shadow: 'rgba(28,20,12,.42)' };
export const KFONT = { line: '"Barlow Condensed"', hero: 'Montserrat', tr: 'Montserrat' };

const easeOut = u => 1 - Math.pow(1 - clamp(u), 3);
const backOut = (u, s = 1.9) => { u = clamp(u) - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const bounceOnce = u => { u = clamp(u); return u < .72 ? easeOut(u / .72) : 1 - .07 * Math.sin(Math.PI * (u - .72) / .28); };

// —— layout ——
// safe area for 9:16 social video: top ~12 % (status, profile), bottom ~22 % (captions, buttons), right ~13 % (icons)
export function safeArea(W, H) { return { x0: W * .065, x1: W * .87, y0: H * .115, y1: H * .78 }; }
const overlap = (a, b) => !(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0);
// size: {w, h}; candidates: [{x, y, align}] (x,y = block centre); obstacles: rects {x0,y0,x1,y1}
export function placeBlock(size, candidates, obstacles, safe) {
  let best = null, bestScore = Infinity;
  for (const [i, c] of candidates.entries()) {
    let r = { x0: c.x - size.w / 2, x1: c.x + size.w / 2, y0: c.y - size.h / 2, y1: c.y + size.h / 2 };
    // slide into the safe area rather than reject
    const dx = Math.max(0, safe.x0 - r.x0) - Math.max(0, r.x1 - safe.x1), dy = Math.max(0, safe.y0 - r.y0) - Math.max(0, r.y1 - safe.y1);
    r = { x0: r.x0 + dx, x1: r.x1 + dx, y0: r.y0 + dy, y1: r.y1 + dy };
    const hits = obstacles.reduce((n, o) => n + (overlap(r, o) ? (o.weight ?? 1) : 0), 0);
    const score = hits * 1000 + i;
    if (score < bestScore) { bestScore = score; best = { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2, rect: r, covered: hits }; }
  }
  return best;
}

export function makeKinetic({ g, W, H, SC }) {
  const L = { line: 94 * SC, lineMin: 66 * SC, tr: 42 * SC, hero: 176 * SC, heroSrc: 50 * SC, gap: 14 * SC };

  function font(kind, px, weight) { return `${weight} ${px}px ${kind === 'line' ? KFONT.line : KFONT.hero}`; }
  function setShadow(on) { if (on) { g.shadowColor = KPAL.shadow; g.shadowBlur = 14 * SC; g.shadowOffsetY = 3 * SC; } else { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; } }

  // measure a line: rows of words (uppercase, condensed); shrinks to fit maxW, splits into two rows if it must
  function layoutLine(line, maxW) {
    const words = line.words.map(w => ({ ...w, txt: w.w.toUpperCase() }));
    let px = L.line, rows;
    const widthOf = (ws, p) => { g.font = font('line', p, 800); const sp = g.measureText(' ').width; return ws.reduce((s, w) => s + g.measureText(w.txt).width * (w.big ? 1.18 : 1), 0) + sp * (ws.length - 1); };
    while (px > L.lineMin && widthOf(words, px) > maxW) px -= 2 * SC;
    if (widthOf(words, px) <= maxW) rows = [words];
    else {   // split at the most balanced word boundary
      px = L.line; let bestK = 1, bestD = Infinity;
      for (let k = 1; k < words.length; k++) { const d = Math.abs(widthOf(words.slice(0, k), px) - widthOf(words.slice(k), px)); if (d < bestD) { bestD = d; bestK = k; } }
      rows = [words.slice(0, bestK), words.slice(bestK)];
      while (px > L.lineMin && Math.max(...rows.map(r => widthOf(r, px))) > maxW) px -= 2 * SC;
    }
    g.font = font('line', px, 800); const sp = g.measureText(' ').width;
    for (const r of rows) { let x = 0; for (const w of r) { w.wpx = g.measureText(w.txt).width * (w.big ? 1.18 : 1); w.x = x; x += w.wpx + sp; } r.width = x - sp; }
    const hasTr = !!line.tr && rows.length === 1;
    const h = rows.length * px * 1.02 + (hasTr ? L.gap + L.tr * 1.1 : 0);
    const w = Math.max(...rows.map(r => r.width), hasTr ? (g.font = font('tr', L.tr, 600), g.measureText(line.tr).width) : 0);
    return { rows, px, hasTr, w, h };
  }

  function measureHero(hero) {
    let px = hero.size ?? L.hero; g.font = font('hero', px, 900);
    while (g.measureText(hero.text).width > W * .78 && px > 70 * SC) { px -= 4 * SC; g.font = font('hero', px, 900); }
    const w = g.measureText(hero.text).width;
    return { px, w: Math.max(w, 10), h: px * .95 + (hero.src ? L.heroSrc * 1.25 : 0) };
  }

  // —— drawing ——
  function drawLine(el, t) {
    const { line, lay, pos } = el; if (!lay) return;
    const tIn = line.words[0].t0 - .08, tOut = el.tOut;
    if (t < tIn || t > tOut + .2) return;
    const outA = 1 - clamp((t - tOut) / .16), outY = -14 * SC * clamp((t - tOut) / .16);
    g.save(); g.textBaseline = 'middle';
    const top = pos.y - lay.h / 2;
    lay.rows.forEach((row, ri) => {
      const y = top + lay.px * (ri + .5) * 1.02 + outY;
      const x0 = pos.x - row.width / 2;
      for (const w of row) {
        const s = t - (w.t0 - .05); if (s < 0) continue;
        const u = clamp(s / (el.inDur ?? .17));
        const active = t >= w.t0 - .02 && t <= w.t1 + .06;
        let col = w.col ?? KPAL.white;
        if (w.lang === 'es' && active && !w.col) col = KPAL.blue;
        const sc = (el.style === 'rise' ? 1 : .74 + .26 * backOut(u, 2.2)) * (active && w.col ? 1.04 : 1);
        const dy = el.style === 'rise' ? (1 - easeOut(u)) * 26 * SC : 0;
        g.globalAlpha = outA * easeOut(u);
        g.font = font('line', lay.px * (w.big ? 1.18 : 1), 800); setShadow(true);
        g.fillStyle = col;
        const cx = x0 + w.x + w.wpx / 2;
        g.save(); g.translate(cx, y + dy); g.scale(sc, sc); g.textAlign = 'center'; g.fillText(w.txt, 0, 0); g.restore();
      }
    });
    if (lay.hasTr) {
      const a = clamp((t - (line.words[0].t0 + .1)) / .2);
      g.globalAlpha = outA * a; g.font = font('tr', L.tr, 600); g.fillStyle = KPAL.trWhite; g.textAlign = 'center'; setShadow(true);
      g.fillText(line.tr, pos.x, top + lay.rows.length * lay.px * 1.02 + L.gap + L.tr * .55 + outY + (1 - easeOut(a)) * 10 * SC);
    }
    g.restore();
  }

  function drawHero(el, t) {
    const { hero, m, pos } = el; if (!pos) return;
    if (t < hero.t0 - .05 || t > hero.t1 + .2) return;
    const s = t - hero.t0, outU = clamp((t - hero.t1) / .16), alphaOut = 1 - outU;
    const dur = hero.inDur ?? .22, u = clamp(s / dur);
    let x = pos.x, y = pos.y + m.h / 2 - m.px * .06, sc = 1, rot = hero.tilt ?? 0, a = easeOut(clamp(s / .1)), clipU = 1;
    switch (hero.style) {
      case 'pop': sc = .2 + .8 * backOut(u, 2.6); rot += (1 - easeOut(u)) * -8; break;
      case 'slide': x += (1 - backOut(u, 1.2)) * (hero.from === 'right' ? 1 : -1) * W * .55; break;
      case 'drop': y -= (1 - bounceOnce(u)) * 170 * SC; break;
      case 'rot': rot += (1 - backOut(u, 1.6)) * -16; sc = .8 + .2 * easeOut(u); break;
      case 'wipe': clipU = easeOut(u); x += (1 - easeOut(u)) * -24 * SC; break;
      case 'syll': break;
      case 'beat': sc = .2 + .8 * backOut(u, 2.6); break;
    }
    // swap (comic word change): the hero flips over to another word, gets struck through, flips back
    const sw = hero.swap;
    let flip = 1, showSwap = false;
    if (sw && t > sw.t0 - .1 && t < sw.t1 + .1) {
      if (t < sw.t0) flip = 1 - clamp((t - (sw.t0 - .1)) / .1);
      else if (t < sw.t1) { showSwap = true; flip = Math.min(clamp((t - sw.t0) / .1), 1 - clamp((t - (sw.t1 - .1)) / .1)); }
      else flip = clamp((t - sw.t1) / .1);
    }
    // repetitions: a single pulse each
    let pulse = 0; for (const h of hero.hits || []) if (t >= h && t < h + .3) pulse = Math.max(pulse, Math.exp(-9 * (t - h)));
    for (const h of hero.beats || []) if (t >= h && t < h + .25) pulse = Math.max(pulse, .6 * Math.exp(-11 * (t - h)));   // RITMO: one soft pulse per beat
    sc *= 1 + .07 * pulse; y -= outU * 14 * SC;
    g.save(); g.globalAlpha = a * alphaOut; g.textBaseline = 'alphabetic'; setShadow(true);
    if (hero.src) {   // the Spanish source word, small, above
      const sa = clamp((t - (hero.srcT ?? hero.t0)) / .15);
      g.globalAlpha = a * alphaOut * sa; g.font = font('tr', L.heroSrc, 700); g.fillStyle = KPAL.blue; g.textAlign = 'center';
      g.fillText(hero.src, pos.x, pos.y - m.h / 2 + L.heroSrc * .9);
      g.globalAlpha = a * alphaOut;
    }
    g.translate(x, y); g.rotate(rot * Math.PI / 180); g.scale(sc, sc * Math.max(.001, flip));
    if (showSwap) {   // the other word, in the Spanish colour, struck through once it has been read
      g.font = font('hero', m.px * .86, 900); g.textAlign = 'center'; g.fillStyle = sw.color ?? KPAL.blue; g.fillText(sw.text, 0, 0);
      if (sw.strike) { const tw = g.measureText(sw.text).width, su = easeOut(clamp((t - sw.t0 - .28) / .14)); if (su > 0) { setShadow(false); g.strokeStyle = sw.strikeColor ?? '#FF6B6B'; g.lineCap = 'round'; g.lineWidth = 12 * SC; g.beginPath(); g.moveTo(-tw / 2 - 8 * SC, -m.px * .3); g.lineTo(-tw / 2 - 8 * SC + (tw + 16 * SC) * su, -m.px * .3 - 14 * SC * su); g.stroke(); } }
      g.restore(); return;
    }
    g.font = font('hero', m.px, 900); g.textAlign = 'center'; g.fillStyle = hero.color;
    if (hero.style === 'syll' && hero.syll) {   // syllables appear on their own sung times
      let xx = -m.w / 2; g.textAlign = 'left';
      for (const sy of hero.syll) {
        const ww = g.measureText(sy.text).width, su = clamp((t - sy.t) / .15);
        if (su > 0) { g.save(); g.globalAlpha *= easeOut(su); g.translate(xx + ww / 2, 0); g.scale(.6 + .4 * backOut(su, 2), .6 + .4 * backOut(su, 2)); g.textAlign = 'center'; g.fillText(sy.text, 0, 0); g.restore(); }
        xx += ww;
      }
    } else {
      if (clipU < 1) { g.beginPath(); g.rect(-m.w / 2 - 20, -m.px * 1.2, (m.w + 40) * clipU, m.px * 1.6); g.clip(); }
      g.fillText(hero.text, 0, 0);
      if (pulse > .02) { setShadow(false); g.globalAlpha *= pulse * .35; g.fillStyle = '#ffffff'; g.fillText(hero.text, 0, 0); }
    }
    g.restore();
  }

  function drawAccent(ac, t) {
    const s = t - ac.t; if (s < 0 || s > .32) return;
    const u = s / .32, a = 1 - u;
    g.save(); g.globalAlpha = a; g.strokeStyle = ac.color; g.lineCap = 'round'; g.lineWidth = 7 * SC; setShadow(false);
    for (let k = 0; k < 3; k++) {
      const ang = (ac.dir ?? -1) * (25 + k * 30) * Math.PI / 180 + (ac.side === 'left' ? Math.PI : 0), r0 = (24 + 30 * easeOut(u)) * SC, r1 = r0 + (26 - 14 * u) * SC;
      g.beginPath(); g.moveTo(ac.x + Math.cos(ang) * r0, ac.y + Math.sin(ang) * r0); g.lineTo(ac.x + Math.cos(ang) * r1, ac.y + Math.sin(ang) * r1); g.stroke();
    }
    g.restore();
  }

  return {
    L, layoutLine, measureHero, placeBlock,
    draw(t, els) {
      for (const el of els.lines) drawLine(el, t);
      for (const el of els.heroes) drawHero(el, t);
      for (const ac of els.accents || []) drawAccent(ac, t);
    },
  };
}
