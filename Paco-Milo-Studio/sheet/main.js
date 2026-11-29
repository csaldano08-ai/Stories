// Sheet layout page: tiles rendered stills on the sand ground with the series type (no 3D).
// ?app=sheet&imgs=a.jpg,b.jpg&cols=3&title=…&sub=…&caps=cap1|cap2
const QS = new URLSearchParams(location.search), W = innerWidth, H = innerHeight;
const cv = document.getElementById('ov'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
const imgs = (QS.get('imgs') || '').split(',').filter(Boolean), cols = +(QS.get('cols') || 3), caps = (QS.get('caps') || '').split('|');
const load = src => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('missing ' + src)); i.src = src; });
const IM = await Promise.all(imgs.map(load));
await document.fonts.load('600 40px "Josefin Sans"'); await document.fonts.load('500 20px Quicksand');
function draw() {
  g.fillStyle = '#efe7d8'; g.fillRect(0, 0, W, H);
  const top = H * .13, pad = W * .022, rows = Math.ceil(IM.length / cols), capH = caps[0] ? H * .045 : 0;
  g.fillStyle = '#354c63'; g.font = `600 ${H * .036}px "Josefin Sans"`; g.textBaseline = 'top'; g.fillText(QS.get('title') || '', pad * 1.6, H * .035);
  g.font = `500 ${H * .021}px Quicksand`; g.fillStyle = 'rgba(53,76,99,.78)'; g.fillText(QS.get('sub') || '', pad * 1.6, H * .035 + H * .05);
  ['#D17A42', '#536B46', '#DDB044', '#E9DEC8', '#354C63'].forEach((c, i) => { g.fillStyle = c; const s = H * .024, x = W - pad * 1.6 - (5 - i) * s * 1.35, y = H * .045; g.beginPath(); g.moveTo(x, y + s / 2); g.lineTo(x + s / 2, y); g.lineTo(x + s, y + s / 2); g.lineTo(x + s / 2, y + s); g.closePath(); g.fill(); });
  const cw = (W - pad * (cols + 1)) / cols, chMax = (H - top - pad * (rows + .4)) / rows - capH;
  IM.forEach((im, k) => {
    const r = Math.floor(k / cols), c = k % cols, ar = im.width / im.height;
    let w = cw, h = w / ar; if (h > chMax) { h = chMax; w = h * ar; }
    const x = pad + c * (cw + pad) + (cw - w) / 2, y = top + r * (chMax + capH + pad);
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, H * .012); g.clip(); g.drawImage(im, x, y, w, h); g.restore();
    if (caps[k]) { g.fillStyle = '#354c63'; g.font = `600 ${H * .022}px "Josefin Sans"`; g.textAlign = 'center'; g.fillText(caps[k], x + w / 2, y + h + H * .012); g.textAlign = 'left'; }
  });
}
window.DUR = 1; window.render = () => draw(); draw(); window.READY = true;
