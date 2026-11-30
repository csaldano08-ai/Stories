// labels.js — Swiss-style technical labels at native resolution over the pixel image: flush-left cards, one colour
// chip per energy (heat / water / steam / motion), a 2-px leader to a 3D anchor re-projected every frame, clip-reveal
// entrances (cubic-bezier .7,0,.2,1), at most a few labels at a time. Plus the opening title and the energy chain.
import * as THREE from 'three';
const E = u => { u = Math.max(0, Math.min(1, u)); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const HEAT = '#ff8a2a', WATER = '#3f8fd8', STEAM = '#eef4fb', MOTION = '#e8c35a', METAL = '#9aa3b2';
// [t0, t1, text, chip colour, anchor (loco-local) or fn, card side]
const LABELS = [
  [10.2, 14.6, 'FOCOLARE', HEAT, [-1.8, 2.25, 0], 'L'], [11.0, 14.6, 'CARBONE SULLA GRIGLIA', HEAT, [-1.4, 1.8, .2], 'R'],
  [16.0, 21.4, 'TUBI DI FUMO', HEAT, [1.0, 2.38, -.04], 'L'], [17.0, 21.4, 'ACQUA', WATER, [2.3, 1.95, 0], 'R'], [18.2, 21.4, 'VAPORE', STEAM, [2.6, 3.27, 0], 'L'],
  [22.5, 23.9, 'REGOLATORE', METAL, [1.5, 3.47, 0], 'R'], [24.9, 25.9, 'TUBO DEL VAPORE', STEAM, [4.6, 2.3, .8], 'L'],
  [25.8, 29.8, 'CILINDRO', METAL, (c) => [c.D.cylX + .35, c.D.yc + .3, c.D.cylZ], 'R'], [26.2, 29.8, 'PISTONE', MOTION, (c) => [c.L.P.side[1].piston.position.x, c.D.yc, c.D.cylZ], 'L'],
  [27.0, 29.8, 'BIELLA MOTRICE', MOTION, (c) => { const m = c.L.P.side[1].main; return [m.position.x + Math.cos(m.rotation.z) * 1.3, m.position.y + Math.sin(m.rotation.z) * 1.3, c.D.rodZ]; }, 'R'],
];
const CHAIN = [['COMBUSTIONE', HEAT], ['CALORE', '#ff5a3a'], ['VAPORE', STEAM], ['PISTONE', MOTION], ['RUOTE', '#b8402f']];

export function makeLabels(cv, W, H, cam) {
  cv.width = W; cv.height = H; const g = cv.getContext('2d'), k = H / 1920, v = new THREE.Vector3();
  const proj = (p, X) => { v.set(p[0] + X, p[1], p[2]).project(cam); return [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H, v.z]; };
  function card(x, y, text, chip, u, dir) {
    g.font = `600 ${30 * k}px Barlow, 'Barlow Condensed', sans-serif`; const tw = g.measureText(text).width, w = tw + 62 * k, h = 50 * k;
    const x0 = dir === 'L' ? x - w : x; g.save(); g.beginPath(); g.rect(x0, y - h / 2, w * E(u), h); g.clip();
    g.fillStyle = '#ffffff'; g.fillRect(x0, y - h / 2, w, h); g.fillStyle = chip; g.fillRect(x0 + 14 * k, y - 11 * k, 22 * k, 22 * k); g.strokeStyle = '#111'; g.lineWidth = 2 * k; g.strokeRect(x0 + 14 * k, y - 11 * k, 22 * k, 22 * k);
    g.fillStyle = '#111111'; g.fillText(text, x0 + 48 * k, y + 10 * k); g.restore(); return x0;
  }
  function draw(t, ctx) {
    g.clearRect(0, 0, W, H);
    // opening title (Swiss: flush left, big, clip-reveal)
    if (t > .5 && t < 4.6) { const u = Math.min((t - .5) / .5, (4.6 - t) / .4, 1); g.save(); g.beginPath(); g.rect(0, 170 * k, W, 360 * k); g.clip(); g.translate(0, (1 - E(u)) * 120 * k);
      g.font = `800 ${92 * k}px Barlow, sans-serif`; g.lineJoin = 'miter';
      for (const [txt, y] of [['Come funziona', 300], ['una locomotiva', 392], ['a vapore?', 484]]) {   // pixel drop shadow + dark outline: readable over smoke and sky
        g.fillStyle = '#1c1530'; g.fillText(txt, 72 * k + 8 * k, y * k + 8 * k); g.strokeStyle = '#1c1530'; g.lineWidth = 10 * k; g.strokeText(txt, 72 * k, y * k); g.fillStyle = '#ffffff'; g.fillText(txt, 72 * k, y * k); }
      g.restore();
      g.fillStyle = '#ffffff'; g.fillRect(72 * k, 180 * k, 90 * k * E(u), 8 * k); }
    for (const [t0, t1, text, chip, anchor, dir] of LABELS) { if (t < t0 || t > t1) continue; const u = Math.min((t - t0) / .3, (t1 - t) / .25, 1);
      const a = typeof anchor === 'function' ? anchor(ctx) : anchor; const [ax, ay, az] = proj(a, ctx.X); if (az > 1) continue;
      const lx = dir === 'L' ? Math.max(260 * k, ax - 200 * k) : Math.min(W - 260 * k, ax + 200 * k), ly = Math.max(260 * k, Math.min(H - 360 * k, ay - 150 * k));
      g.strokeStyle = '#ffffff'; g.lineWidth = 3 * k; g.globalAlpha = E(u); g.beginPath(); g.moveTo(ax, ay); g.lineTo(lx, ly); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ax, ay, 6 * k, 0, 7); g.fill(); g.globalAlpha = 1;
      card(lx, ly, text, chip, u, dir); }
    // the energy chain (scene 6): five steps revealed on the beat, a progress rule underneath
    if (t > 30.4 && t < 36.8) { const y = 1560 * k, n = CHAIN.length; g.font = `700 ${34 * k}px Barlow, sans-serif`;
      let x = 64 * k; for (let i = 0; i < n; i++) { const ti = 30.6 + i * .8, u = Math.min((t - ti) / .3, (36.8 - t) / .3, 1); if (u <= 0) break;
        const [txt, col] = CHAIN[i], tw = g.measureText(txt).width; g.save(); g.beginPath(); g.rect(x - 4 * k, y - 50 * k, tw + 70 * k, 90 * k); g.clip(); g.translate(0, (1 - E(u)) * 60 * k);
        g.fillStyle = col; g.fillRect(x, y - 30 * k, 18 * k, 18 * k); g.fillStyle = '#ffffff'; g.fillText(txt, x + 26 * k, y - 10 * k); g.restore();
        x += tw + 26 * k + (i < n - 1 ? 18 * k : 0); if (i < n - 1 && u > .5) { g.fillStyle = '#ffffff'; g.fillText('→', x - 6 * k, y - 10 * k); x += 30 * k; } }
      const p = Math.min(1, (t - 30.6) / 4.0); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(64 * k, y + 20 * k, (W - 128 * k), 2 * k); g.fillStyle = '#ffffff'; g.fillRect(64 * k, y + 20 * k, (W - 128 * k) * p, 2 * k); }
  }
  return { draw, LABELS, CHAIN };
}
