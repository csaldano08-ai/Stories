// overlay.js — 2D layer, Swiss-motion grammar (flush left, one signal colour #E30613, clip-reveals, no gradients):
// part title, narrator subtitles (safe area, above the bottom UI band), phone notifications, the 2019 photo frame,
// option cards and the vote card. Everything is time-driven by the part script.
const SIG = '#E30613', INK = '#111111', PAPER = '#ffffff';
const E = u => u <= 0 ? 0 : u >= 1 ? 1 : (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export function overlayRenderer(g, S, PART) {
  function wrap(text, max) { const w = text.split(' '), out = []; let l = ''; for (const x of w) { const n = l ? l + ' ' + x : x; if (g.measureText(n).width > max && l) { out.push(l); l = x; } else l = n; } if (l) out.push(l); return out; }
  function reveal(y0, h, u, fn) { g.save(); g.beginPath(); g.rect(0, y0, 1080, h); g.clip(); g.translate(0, (1 - E(u)) * h); fn(); g.restore(); }
  function draw(s, t) {
    const k = g.canvas.height / 1920; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.scale(k, k);
    // part title (first seconds)
    const tt = S.titleAt; if (t >= tt[0] && t < tt[1]) { const u = Math.min((t - tt[0]) / .45, (tt[1] - t) / .35, 1);
      reveal(150, 300, u, () => { g.fillStyle = PAPER; g.fillRect(64, 170, 700, 250); g.fillStyle = SIG; g.fillRect(64, 170, 16, 250);
        g.fillStyle = INK; g.font = '600 26px Inter'; g.fillText(`15 GIORNI PER RIMEDIARE · EPISODIO 1 · PARTE ${PART}/3`, 110, 222); g.font = '800 96px Barlow'; g.fillText(S.title, 106, 330);
        if (S.dayLabel) { g.font = '600 30px Inter'; g.fillStyle = '#666'; g.fillText(S.dayLabel, 110, 390); } }); }
    // day counter (small, top-left) after the title
    if (S.dayBadge && t >= tt[1] && t < S.DUR - 1.2) { g.fillStyle = INK; g.fillRect(64, 150, 196, 64); g.fillStyle = SIG; g.fillRect(64, 150, 10, 64); g.fillStyle = PAPER; g.font = '800 40px Barlow'; g.fillText(S.dayBadge, 92, 197); }
    // phone notification card
    const n = s.notif; if (n && n.a > 0) reveal(150, 300, n.a, () => { g.fillStyle = PAPER; g.fillRect(64, 190, 952, 200); g.fillStyle = SIG; g.fillRect(64, 190, 14, 200);
      g.fillStyle = INK; g.font = '600 26px Inter'; g.fillText(n.label, 108, 242); g.font = '800 58px Barlow'; n.text.split('|').forEach((l, i) => g.fillText(l, 106, 308 + i * 58)); });
    // the 2019 photo: a white print frame + date, slightly rotated
    if (s.photoOn) { g.save(); g.translate(540, 900); g.rotate(-.035); g.strokeStyle = '#ffffff'; g.lineWidth = 70; g.strokeRect(-470, -720, 940, 1360); g.fillStyle = '#ffffff'; g.fillRect(-505, 640, 1010, 150);
      g.fillStyle = '#333'; g.font = 'italic 600 54px Georgia, serif'; g.fillText('estate 2019 ☀', -440, 735); g.restore();
      g.fillStyle = SIG; g.save(); g.translate(820, 300); g.rotate(.18); g.fillRect(-150, -42, 300, 84); g.fillStyle = PAPER; g.font = '800 54px Barlow'; g.textAlign = 'center'; g.fillText('4 ANNI FA', 0, 20); g.restore(); }
    // option cards (part 3)
    if (S.options && !s.hideOptions) S.options.forEach((o, i) => { if (t < o.t) return; const u = Math.min(1, (t - o.t) / .35), y = 1010 + i * 140, on = s.optFocus === i;
      reveal(y - 10, 140, u, () => { g.fillStyle = on ? INK : PAPER; g.fillRect(64, y, 952, 124); g.fillStyle = SIG; g.fillRect(64, y, 108, 124); g.fillStyle = PAPER; g.font = '800 76px Barlow'; g.fillText(o.k, 96, y + 90);
        g.fillStyle = on ? PAPER : INK; g.font = '800 50px Barlow'; g.fillText(o.text, 200, y + 80); }); });
    // narrator subtitles
    const L = S.lines.find(l => t >= l.t && t < l.t + l.d + .25); if (L && !s.hideSubs) { g.font = '600 50px Inter'; const ls = wrap(L.text, 900); g.textAlign = 'center'; g.lineJoin = 'round';
      ls.forEach((l, i) => { const y = 1560 - (ls.length - 1 - i) * 64; g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(l, 540, y); g.fillStyle = '#fff'; g.fillText(l, 540, y); }); g.textAlign = 'left'; }
    // end card: "continua" (parts 1–2) or the vote (part 3)
    if (t >= S.endAt) { const u = Math.min(1, (t - S.endAt) / .3); g.globalAlpha = u; g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, 1080, 1920); g.globalAlpha = 1;
      g.fillStyle = SIG; g.fillRect(80, 560, 64, 64); g.fillStyle = '#f4f1ea'; g.font = '800 120px Barlow'; g.fillText('15 GIORNI', 80, 760); g.fillText('PER RIMEDIARE', 80, 880);
      g.font = '600 32px Inter'; g.fillStyle = '#9a978f'; g.fillText(`EPISODIO 1 · PARTE ${PART}/3`, 84, 950);
      if (S.vote) { g.fillStyle = '#f4f1ea'; g.font = '800 64px Barlow'; g.fillText('COSA DEVE FARE MATTEO?', 80, 1110);
        S.vote.forEach((o, i) => { const y = 1170 + i * 120; g.fillStyle = '#1c1c20'; g.fillRect(80, y, 920, 100); g.fillStyle = SIG; g.fillRect(80, y, 100, 100); g.fillStyle = '#fff'; g.font = '800 64px Barlow'; g.fillText(o.k, 110, y + 74); g.font = '800 46px Barlow'; g.fillText(o.text, 210, y + 66); });
        const p = Math.min(1, (t - S.endAt) / (S.DUR - S.endAt)); g.fillStyle = '#2a2a2e'; g.fillRect(80, 1560, 920, 8); g.fillStyle = SIG; g.fillRect(80, 1560, 920 * p, 8);
        g.fillStyle = '#9a978f'; g.font = '600 30px Inter'; g.fillText('Vota A, B o C: il prossimo episodio lo decidete voi.', 84, 1620); }
      else { g.fillStyle = '#f4f1ea'; g.font = '800 64px Barlow'; g.fillText(`CONTINUA NELLA PARTE ${PART + 1} →`, 80, 1110); } }
  }
  return { draw };
}
