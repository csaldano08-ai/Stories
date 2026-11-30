// overlay.js — everything typographic, drawn at full output resolution AFTER the 3D image (never pixelated, never
// graded): subtitles (no box, thin dark outline, key words in beige, max 2 lines, safe area per format), status badges
// (RICOSTRUZIONE ILLUSTRATIVA / IPOTESI — NON CONFERMATA / TESTIMONIANZA / DOCUMENTATO), labels pinned to 3D points,
// map labels, date stamps, the in-scene title and the end card. Layout adapts to vertical (9:16) and horizontal (16:9).
import * as THREE from 'three';
import { PAL } from './palette.js';
const E = u => { u = Math.max(0, Math.min(1, u)); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const SAFE = { v: { x0: 72, x1: 1008, top: 230, subY: 1470, maxW: 900 }, h: { x0: 120, x1: 1800, top: 90, subY: 940, maxW: 1400 } };

export function makeOverlay(cv, W, H) {
  cv.width = W; cv.height = H; const g = cv.getContext('2d'), fmt = W < H ? 'v' : 'h', S = SAFE[fmt], k = fmt === 'v' ? W / 1080 : H / 1080, v = new THREE.Vector3();
  const font = (w, px, f = 'Inter') => `${w} ${Math.round(px * k)}px "${f}"`;
  function wrap(text, maxW) { const words = text.split(' '), lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t.replace(/\*/g, '')).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; }
  // *word* = highlighted key word (beige); text drawn with a 3 px dark outline, no box
  function drawRich(line, x, y, align) { const parts = line.split(/(\*[^*]+\*)/); const plain = line.replace(/\*/g, ''); let cx = align === 'center' ? x - g.measureText(plain).width / 2 : x;
    for (const p of parts) { if (!p) continue; const hl = p.startsWith('*'), t = hl ? p.slice(1, -1) : p; g.lineWidth = 5 * k; g.strokeStyle = 'rgba(8,10,12,.85)'; g.lineJoin = 'round'; g.strokeText(t, cx, y); g.fillStyle = hl ? PAL.beige : '#f4f1ea'; g.fillText(t, cx, y); cx += g.measureText(t).width; } }
  const api = {
    g, k, fmt, S, clear: () => g.clearRect(0, 0, W, H),
    subtitle(text, u = 1) { if (!text) return; g.font = font(600, fmt === 'v' ? 44 : 40); g.textBaseline = 'alphabetic'; g.globalAlpha = Math.min(1, u * 4);
      const lines = wrap(text, S.maxW * k), lh = (fmt === 'v' ? 56 : 52) * k, y0 = S.subY * k - (lines.length - 1) * lh; lines.slice(0, 3).forEach((l, i) => drawRich(l, W / 2, y0 + i * lh, 'center')); g.globalAlpha = 1; },
    badge(text, kind = 'ill', u = 1, pos = 'tl') {   // status badge: thin rule + mono caps; hypothesis badges are red-outlined
      if (u <= 0) return; g.font = font(600, 24, 'IBM Plex Mono'); const tw = g.measureText(text).width, pad = 14 * k, h = 44 * k, x = pos === 'tl' ? S.x0 * k : W - S.x0 * k - tw - 2 * pad, y = S.top * k;
      g.save(); g.globalAlpha = E(u); g.beginPath(); g.rect(x, y, (tw + 2 * pad) * E(u), h); g.clip();
      g.fillStyle = kind === 'hyp' ? 'rgba(168,69,60,.9)' : 'rgba(13,17,20,.72)'; g.fillRect(x, y, tw + 2 * pad, h);
      if (kind !== 'hyp') { g.fillStyle = kind === 'doc' ? PAL.beige : kind === 'test' ? '#9aa6a8' : PAL.greyM; g.fillRect(x, y, 4 * k, h); }
      g.fillStyle = '#f1ede4'; g.fillText(text, x + pad, y + h * .68); g.restore(); },
    pinLabel(cam, p, text, sub = '', u = 1, side = 1, color = PAL.offwhite) {   // a dot on the 3D point, a leader, two lines of text
      if (u <= 0) return; v.copy(p).project(cam); if (v.z > 1) return; const x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * H;
      g.font = font(800, 34, 'Barlow Condensed'); const tw = g.measureText(text).width + 110 * k;   // keep the label inside the safe area: flip it to the other side if it would leave the frame
      if (side > 0 && x + tw > W - S.x0 * k) side = -1; else if (side < 0 && x - tw < S.x0 * k) side = 1;
      if (x < 0 || x > W || y < 0 || y > H) return;   // anchor out of frame: no label pointing at nothing
      const lx = x + side * 70 * k, ly = Math.max(y - 60 * k, (S.top + 200) * k);   // never above the badge + stamp block
      g.save(); g.globalAlpha = E(u); g.strokeStyle = color; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.lineTo(lx + side * 24 * k, ly); g.stroke();
      g.fillStyle = color; g.beginPath(); g.arc(x, y, 5 * k, 0, 7); g.fill();
      g.font = font(800, 34, 'Barlow Condensed'); g.textAlign = side > 0 ? 'left' : 'right'; g.lineWidth = 4 * k; g.strokeStyle = 'rgba(8,10,12,.7)'; g.strokeText(text, lx + side * 32 * k, ly + 11 * k); g.fillText(text, lx + side * 32 * k, ly + 11 * k);
      if (sub) { g.font = font(400, 22, 'IBM Plex Mono'); g.fillStyle = '#c9cfd0'; g.strokeText(sub, lx + side * 32 * k, ly + 40 * k); g.fillText(sub, lx + side * 32 * k, ly + 40 * k); }
      g.textAlign = 'left'; g.restore(); },
    stamp(text, sub, u = 1, y = .2) {   // a date line (e.g. "7 NOVEMBRE 1872") set flush left in the top safe area
      if (u <= 0) return; g.save(); g.globalAlpha = E(u); const x = S.x0 * k, yy = (S.top + 112) * k + y * 0;   // below the category badge (top … top+44), never touching it
      g.fillStyle = PAL.red; g.fillRect(x, yy - 36 * k, 6 * k, 46 * k * E(u));
      g.font = font(800, 46, 'Barlow Condensed'); g.fillStyle = '#f4f1ea'; g.lineWidth = 4 * k; g.strokeStyle = 'rgba(8,10,12,.6)'; g.strokeText(text, x + 20 * k, yy); g.fillText(text, x + 20 * k, yy);
      if (sub) { g.font = font(400, 24, 'IBM Plex Mono'); g.fillStyle = '#c9cfd0'; g.strokeText(sub, x + 20 * k, yy + 34 * k); g.fillText(sub, x + 20 * k, yy + 34 * k); } g.restore(); },
    title(main, sub, u, x, y, size = 120) {   // in-scene title: tracked caps placed in empty space of the composition
      if (u <= 0) return; g.save(); g.globalAlpha = E(u); g.font = font(800, size, 'Barlow Condensed'); g.letterSpacing = `${12 * k}px`;
      g.fillStyle = '#f4f1ea'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18 * k; g.fillText(main, x, y); g.shadowBlur = 0;
      g.letterSpacing = `${8 * k}px`; g.font = font(600, size * .32, 'IBM Plex Mono'); g.fillStyle = PAL.beige; g.fillText(sub, x + 4 * k, y + size * .48 * k); g.letterSpacing = '0px'; g.restore(); },
    mapLabel(cam, p, text, u = 1, { size = 26, color = '#f1ede4', dx = 14, dy = -12, mono = false } = {}) { if (u <= 0) return; v.copy(p).project(cam); if (v.z > 1) return; const x = (v.x * .5 + .5) * W + dx * k, y = (-v.y * .5 + .5) * H + dy * k;
      g.save(); g.globalAlpha = E(u); g.font = mono ? font(600, size, 'IBM Plex Mono') : font(800, size, 'Barlow Condensed'); g.letterSpacing = mono ? '0px' : `${3 * k}px`; g.lineWidth = 4 * k; g.strokeStyle = 'rgba(8,14,16,.75)'; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); g.letterSpacing = '0px'; g.restore(); },
    endCard(u, main = 'CASO IRRISOLTO', sub = 'MARY CELESTE · 1872') { if (u <= 0) return; g.save(); g.globalAlpha = E(u); g.textAlign = 'center'; g.font = font(800, fmt === 'v' ? 110 : 120, 'Barlow Condensed'); g.letterSpacing = `${14 * k}px`;
      g.fillStyle = '#f4f1ea'; g.fillText(main, W / 2 + 7 * k, H * .47); g.fillStyle = PAL.red; g.fillRect(W / 2 - 160 * k * E(u), H * .47 + 30 * k, 320 * k * E(u), 4 * k);
      g.letterSpacing = `${6 * k}px`; g.font = font(600, 28, 'IBM Plex Mono'); g.fillStyle = PAL.beige; g.fillText(sub, W / 2 + 3 * k, H * .47 + 84 * k); g.letterSpacing = '0px'; g.textAlign = 'left'; g.restore(); },
    source(text, u = 1) { if (u <= 0) return; g.save(); g.globalAlpha = .75 * u; g.font = font(400, 18, 'IBM Plex Mono'); g.fillStyle = '#b9c0c2'; g.fillText(text, S.x0 * k, H - (fmt === 'v' ? 250 : 40) * k); g.restore(); },
  };
  return api;
}
