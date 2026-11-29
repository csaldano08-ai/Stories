// phone.js — Matteo's phone: the chat with Sofia (states advance with the story), the selfie camera, or off.
import * as THREE from 'three';
const CHAT = {
  base: [['S', 'ahah sei troppo|simpatico'], ['M', 'lo so B-)']],
  p1a: ['base', ['S', 'dai, mandami una|foto!']],
  p1b: ['p1a', ['M', '#PHOTO']],
  p1c: ['p1b', ['S', 'Indovina? Arrivo|nella tua città|tra 15 giorni!!', 1]],
  p2a: ['p1c', ['M', 'davvero?? :D|non vedo l\'ora'], ['S', 'Stasera|videochiamata? :)', 1]],
  p3a: ['p2a', ['M', '...']],
};
function msgs(k) { const d = CHAT[k]; if (!d) return []; if (Array.isArray(d[0])) return d; return [...msgs(d[0]), ...d.slice(1)]; }
export function makeChatPhone(K) {
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.35, .16), K.M('#25232b')));
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 480; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 2.2), new THREE.MeshBasicMaterial({ map: tex })); scr.position.z = .085; scr.userData.outline = false; g.add(scr);
  let last = '';
  function draw(state, t) {
    const key = state === 'selfie' ? 'selfie' + Math.floor(t * 2) % 2 : state; if (key === last) return; last = key; const c = cv.getContext('2d'), w = 256, h = 480;
    if (state === 'off') { c.fillStyle = '#0b0b0f'; c.fillRect(0, 0, w, h); tex.needsUpdate = true; return; }
    if (state === 'selfie') {   // front camera: a crude preview of his own face + REC dot
      c.fillStyle = '#3a3346'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2bf98'; c.beginPath(); c.ellipse(128, 250, 82, 96, 0, 0, 7); c.fill(); c.fillStyle = '#4a3020'; c.beginPath(); c.ellipse(128, 175, 92, 50, 0, Math.PI, 0); c.fill();
      c.strokeStyle = '#2b2420'; c.lineWidth = 10; c.strokeRect(70, 218, 50, 40); c.strokeRect(136, 218, 50, 40); c.fillStyle = '#d24a47'; for (const [x, y] of [[90, 300], [170, 290], [150, 320], [100, 330]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
      c.fillStyle = '#ffffff'; c.font = '700 20px Arial'; c.fillText('Fotocamera', 70, 40); if (Math.floor(t * 2) % 2) { c.fillStyle = '#ff3b30'; c.beginPath(); c.arc(40, 34, 9, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, h - 70, w, 70); c.fillStyle = '#fff'; c.beginPath(); c.arc(128, h - 35, 22, 0, 7); c.fill(); tex.needsUpdate = true; return; }
    c.fillStyle = '#f4f2ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f1f24'; c.fillRect(0, 0, w, 62); c.fillStyle = '#ff7eb3'; c.beginPath(); c.arc(34, 31, 18, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = '700 22px Arial'; c.fillText('Sofia ♥', 64, 39);
    const list = msgs(state); const hOf = ([, txt]) => txt === '#PHOTO' ? 142 : 24 + txt.split('|').length * 21;
    const tot = list.reduce((a, m) => a + hOf(m), 0); let y = Math.min(76, h - 8 - tot); c.save(); c.beginPath(); c.rect(0, 62, w, h - 62); c.clip();
    for (const [who, txt, hi] of list) { const me = who === 'M'; c.font = '600 17px Arial';
      if (txt === '#PHOTO') { const x = w - 132; c.fillStyle = '#fff'; c.fillRect(x, y, 118, 130); c.fillStyle = '#8fd3f4'; c.fillRect(x + 6, y + 6, 106, 96); c.fillStyle = '#f3dfab'; c.fillRect(x + 6, y + 80, 106, 22);
        c.fillStyle = '#f2efe6'; c.fillRect(x + 50, y + 44, 18, 40); c.fillStyle = '#f2bf98'; c.beginPath(); c.arc(x + 59, y + 36, 10, 0, 7); c.fill(); c.fillStyle = '#4a3020'; c.fillRect(x + 50, y + 25, 18, 6);
        c.fillStyle = '#666'; c.font = '600 13px Arial'; c.fillText('estate 2019', x + 8, y + 122); y += 142; continue; }
      const lines = txt.split('|'), bw = 176, bh = 14 + lines.length * 21, x = me ? w - bw - 12 : 12;
      c.fillStyle = hi ? '#ffd234' : me ? '#5cc8ff' : '#ffffff'; c.beginPath(); c.roundRect(x, y, bw, bh, 12); c.fill(); c.fillStyle = '#1f1f24'; lines.forEach((l, i) => c.fillText(l, x + 10, y + 26 + i * 21)); y += bh + 10; }
    c.restore();
    tex.needsUpdate = true;
  }
  draw('base', 0);
  return { group: g, draw };
}
