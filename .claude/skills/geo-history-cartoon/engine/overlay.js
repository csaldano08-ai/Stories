// overlay.js — the 2D layer for a vertical 1080×1920 frame: subtitles, map labels, animated numbers, year tags,
// charts, badges (RECONSTRUCTION / DRAMATISATION / SCHEMATIC), a scale bar and the source line.
// Safe areas for TikTok / Shorts / Reels: nothing important above y≈170, right of x≈930 or below y≈1600.
// Every string drawn is registered in TEXTS (for the reading-time check).
export const PAL = { ink: '#1d1915', cream: '#f6efdf', amber: '#ffb347', amberCore: '#ffd27a', teal: '#3fb6b2', red: '#e0523e', sea: '#bcdbe6', white: '#ffffff' };
export const SAFE = { top: 170, bottom: 1600, left: 70, right: 930 };
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const outBack = t => { t = Math.max(0, Math.min(1, t)); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export function makeOverlay(canvas) {
  const g = canvas.getContext('2d'); const W = canvas.width, H = canvas.height; const TEXTS = [];
  const font = (w, px, fam = 'Barlow Condensed') => `${w} ${px}px "${fam}"`;
  function reg(t, s, x, y, px) { TEXTS.push({ t: +t.toFixed(2), s, x: Math.round(x), y: Math.round(y), px }); }
  function textFx(s, x, y, { px = 40, w = 600, fam, col = PAL.white, align = 'left', shadow = true, a = 1, outline = 0, track = 0 } = {}) {
    g.save(); g.globalAlpha = a; g.font = font(w, px, fam); g.textAlign = align; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = track + 'px';
    if (shadow) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = px * .25; g.shadowOffsetY = px * .05; }
    if (outline) { g.lineJoin = 'round'; g.lineWidth = outline; g.strokeStyle = 'rgba(15,12,10,.85)'; g.strokeText(s, x, y); g.shadowColor = 'transparent'; }
    g.fillStyle = col; g.fillText(s, x, y); g.restore();
  }
  return {
    g, W, H, TEXTS,
    clear() { g.clearRect(0, 0, W, H); },
    // subtitle: one or two lines, centred, Inter 800 with a dark outline; **word** = highlighted keyword (amber)
    subtitle(t, s, { t0, t1, who = 'NARRATOR', col = PAL.white, y = 1420 }) {
      const a = Math.min(ease((t - t0) / .12), ease((t1 - t) / .12)); if (a <= 0) return;
      g.save(); g.font = font(800, 50, 'Inter');
      const words = s.split(' '), lines = []; let cur = '';
      for (const w of words) { const test = cur ? cur + ' ' + w : w; if (g.measureText(test.replace(/\*\*/g, '')).width > 820 && cur) { lines.push(cur); cur = w; } else cur = test; }
      lines.push(cur);
      lines.forEach((ln, i) => {
        const yy = y + i * 64 - (lines.length - 1) * 64 + (1 - a) * 10;
        const plain = ln.replace(/\*\*/g, ''); const tw = g.measureText(plain).width; let x = W / 2 - tw / 2;
        let hi = false;
        for (const part of ln.split(/(\*\*)/)) {
          if (part === '**') { hi = !hi; continue; }
          g.globalAlpha = a; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(12,10,8,.9)'; g.strokeText(part, x, yy);
          g.fillStyle = hi ? PAL.amberCore : col; g.fillText(part, x, yy); x += g.measureText(part).width;
        }
        reg(t, plain, W / 2, yy, 50);
      });
      if (who !== 'NARRATOR') { g.font = font(800, 26, 'Inter'); g.fillStyle = col; g.globalAlpha = a * .95; const lw = g.measureText(who).width; g.lineWidth = 6; g.strokeStyle = 'rgba(12,10,8,.9)'; const yy = y - (lines.length - 1) * 64 - 58; g.strokeText(who, W / 2 - lw / 2, yy); g.fillText(who, W / 2 - lw / 2, yy); }
      g.restore();
    },
    // a label pinned to a projected point (with a leader tick); fades with `a`
    label(t, s, x, y, { px = 34, col = PAL.white, a = 1, dy = -18, w = 600, align = 'center', track = 4, dot = false } = {}) {
      if (a <= .01) return; if (dot) { g.save(); g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.restore(); }
      textFx(s, x, y + dy, { px, col, a, w, align, track }); reg(t, s, x, y + dy, px);
    },
    // a big number that counts up, with a unit and a small source line
    bigNumber(t, { t0, t1, x, y, value, dec = 0, prefix = '', unit = '', note = '', col = PAL.white, px = 170, approx = false }) {
      const a = Math.min(ease((t - t0) / .25), ease((t1 - t) / .3)); if (a <= 0) return;
      const k = ease((t - t0) / .9); const v = value * k;
      const s = (approx ? '≈ ' : '') + prefix + v.toFixed(dec);
      const sc = .9 + .1 * outBack((t - t0) / .4);
      g.save(); g.translate(x, y); g.scale(sc, sc);
      textFx(s, 0, 0, { px, w: 800, col, a, align: 'center' });
      g.font = font(800, px); const tw = g.measureText(s).width;
      if (unit) textFx(unit, tw / 2 + 12, -px * .05, { px: px * .36, w: 600, col, a, align: 'left' });
      if (note) textFx(note, 0, px * .36, { px: 26, w: 500, col: 'rgba(255,255,255,.82)', a, align: 'center' });
      g.restore(); reg(t, s + ' ' + unit, x, y, px); if (note) reg(t, note, x, y + px * .36, 26);
    },
    // a year tag: printed card that slides in from the left with a rule under the year
    yearTag(t, { t0, t1, x = 80, y = 260, year, text = '', col = PAL.amberCore }) {
      const a = Math.min(ease((t - t0) / .2), ease((t1 - t) / .25)); if (a <= 0) return;
      const sl = (1 - outBack((t - t0) / .45)) * -60;
      g.save(); g.globalAlpha = a; g.translate(x + sl, y);
      g.font = font(800, 92); const yw = g.measureText(String(year)).width;
      g.font = font(600, 34); const tw = text ? g.measureText(text).width : 0;
      g.fillStyle = 'rgba(14,20,28,.72)'; g.beginPath(); g.roundRect(-22, -92, Math.max(yw, tw) + 44, text ? 160 : 118, 10); g.fill();
      g.restore();
      textFx(String(year), x + sl, y, { px: 92, w: 800, col, a, shadow: false });
      g.save(); g.globalAlpha = a; g.fillStyle = col; g.fillRect(x + sl, y + 12, yw, 5); g.restore();
      if (text) textFx(text, x + sl, y + 52, { px: 34, w: 600, col: PAL.cream, a, shadow: false });
      reg(t, year + ' ' + text, x, y, 92);
    },
    // a badge in a corner: RECONSTRUCTION · DRAMATISATION · SCHEMATIC ROUTE · etc.
    badge(t, s, { t0, t1, x = 70, y = 200, col = PAL.cream, bg = 'rgba(14,20,28,.62)' }) {
      const a = Math.min(ease((t - t0) / .25), ease((t1 - t) / .25)); if (a <= 0) return;
      g.save(); g.globalAlpha = a; g.font = font(600, 26); if ('letterSpacing' in g) g.letterSpacing = '3px';
      const tw = g.measureText(s).width; g.fillStyle = bg; g.beginPath(); g.roundRect(x, y - 30, tw + 34, 42, 21); g.fill();
      g.fillStyle = col; g.fillText(s, x + 17, y); g.restore(); reg(t, s, x, y, 26);
    },
    sourceLine(t, s, { a = 1, y = 1880 } = {}) { if (a <= 0) return; textFx(s, 40, y, { px: 22, w: 500, col: 'rgba(255,255,255,.7)', a, shadow: true }); },
    scaleBar(t, { x, y, px, km, a = 1 }) {
      if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = PAL.white; g.lineWidth = 4; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6;
      g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x, y); g.lineTo(x + px, y); g.lineTo(x + px, y - 10); g.stroke(); g.restore();
      textFx(`${km} km`, x + px / 2, y - 18, { px: 30, w: 600, align: 'center', a }); reg(t, `${km} km`, x + px / 2, y - 18, 30);
    },
    // a line chart in a box: data [[x,y]...], reveal 0…1, optional "from" polyline (screen points) to morph out of
    chart(t, { box, data, xr, yr, reveal = 1, a = 1, col = PAL.amber, title, unit, ticksX = [], ticksY = [], from = null, morph = 1, note, dropAfter = null, colDrop = PAL.red, area = true, labels = [] }) {
      if (a <= 0) return; const [bx, by, bw, bh] = box;
      const X = v => bx + (v - xr[0]) / (xr[1] - xr[0]) * bw, Y = v => by + bh - (v - yr[0]) / (yr[1] - yr[0]) * bh;
      g.save(); g.globalAlpha = a;
      // axes and ticks
      const ax = ease(morph * 1.5 - .3);
      g.globalAlpha = a * ax; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by + bh); g.lineTo(bx + bw, by + bh); g.stroke();
      g.font = font(500, 26); g.fillStyle = 'rgba(255,255,255,.8)'; g.textAlign = 'center';
      for (const tx of ticksX) { g.fillText(String(tx), X(tx), by + bh + 34); g.fillRect(X(tx) - 1, by + bh, 2, 8); }
      g.textAlign = 'right'; for (const [v, l] of ticksY) { g.fillText(l, bx - 12, Y(v) + 9); g.globalAlpha = a * ax * .25; g.fillRect(bx, Y(v), bw, 1.5); g.globalAlpha = a * ax; }
      g.globalAlpha = a;
      if (title) { textFx(title, bx, by - 30, { px: 38, w: 600, col: PAL.cream, a: a * ax }); reg(t, title, bx, by - 30, 38); }
      if (unit) { textFx(unit, bx, by - 2, { px: 24, w: 500, col: 'rgba(255,255,255,.75)', a: a * ax, shadow: false }); reg(t, unit, bx, by, 24); }
      // the series, resampled so it can morph from another polyline (a ship route on screen)
      const n = 96, pts = [];
      const xs0 = data[0][0], xs1 = data[data.length - 1][0];
      for (let i = 0; i < n; i++) {
        const xv = xs0 + (xs1 - xs0) * i / (n - 1); let k = 0; while (k < data.length - 2 && data[k + 1][0] < xv) k++;
        const [x0, y0] = data[k], [x1, y1] = data[k + 1], u = (xv - x0) / (x1 - x0 || 1);
        let px = X(xv), py = Y(y0 + (y1 - y0) * Math.max(0, Math.min(1, u)));
        if (from) { const f = from[Math.min(from.length - 1, Math.round(i / (n - 1) * (from.length - 1)))]; const m = ease(morph); px = f[0] + (px - f[0]) * m; py = f[1] + (py - f[1]) * m; }
        pts.push([px, py, xv]);
      }
      const m = Math.max(2, Math.round(reveal * n));
      if (area && morph >= 1) { g.globalAlpha = a * .18; g.fillStyle = col; g.beginPath(); g.moveTo(pts[0][0], by + bh); for (let i = 0; i < m; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineTo(pts[m - 1][0], by + bh); g.fill(); g.globalAlpha = a; }
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (let i = 1; i < m; i++) {
        const dropping = dropAfter != null && pts[i][2] > dropAfter;
        g.strokeStyle = dropping ? colDrop : col; g.lineWidth = 9; g.shadowColor = dropping ? colDrop : col; g.shadowBlur = 14;
        g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke();
      }
      g.shadowBlur = 0;
      const hd = pts[m - 1]; g.fillStyle = '#fff'; g.beginPath(); g.arc(hd[0], hd[1], 10, 0, 7); g.fill();
      for (const L of labels) { if (L.at > (xs0 + (xs1 - xs0) * reveal)) continue; const lx = X(L.at), ly = Y(L.v); g.fillStyle = L.col || PAL.cream; g.beginPath(); g.arc(lx, ly, 7, 0, 7); g.fill(); textFx(L.s, lx + (L.dx || 0), ly + (L.dy || -22), { px: 28, w: 600, col: L.col || PAL.cream, a, align: L.align || 'center' }); reg(t, L.s, lx, ly, 28); }
      if (note) { textFx(note, bx, by + bh + 74, { px: 22, w: 500, col: 'rgba(255,255,255,.7)', a: a * ax, shadow: false }); reg(t, note, bx, by + bh + 74, 22); }
      g.restore();
      return { head: hd, pts, X, Y };
    },
    title(t, s, { t0, t1, x = 540, y = 760, px = 210, col = PAL.cream, sub = '', track = 24 }) {
      const a = Math.min(ease((t - t0) / .3), ease((t1 - t) / .4)); if (a <= 0) return;
      // letters land one by one (tracking closes as they arrive)
      const k = ease((t - t0) / .8); const tr = track + (1 - k) * 60;
      textFx(s, x, y, { px, w: 800, col, a, align: 'center', track: tr, outline: 0 }); reg(t, s, x, y, px);
      if (sub) { textFx(sub, x, y + px * .38, { px: px * .2, w: 600, col: 'rgba(255,255,255,.86)', a: a * ease((t - t0 - .4) / .4), align: 'center', track: 6 }); reg(t, sub, x, y + px * .38, px * .2); }
    },
    textFx, reg, ease, outBack,
  };
}
