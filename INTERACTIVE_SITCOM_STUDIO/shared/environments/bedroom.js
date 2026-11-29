// bedroom.js — Matteo's room, one layout for every concept; materials, palette and outline come from the concept's
// kit K = { M(color, opts) → material, P: palette, outline(group), glow(color) → unlit material }.
// Units: 1 = 10 cm. Matteo sits at the origin facing +Z; the desk is in front of him, the bed on his right-hand
// side of the frame (−X), the window and wardrobe on the back wall (z = −10).
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const pos = (o, x, y, z) => { o.position.set(x, y, z); return o; };

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

export function makeBedroom(K, opts = {}) {
  const time = opts.time || 'day';
  const P = K.P, g = new THREE.Group(), box = (w, h, d, col, o = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), K.M(col, o)); return m; };
  const at = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  // —— shell ——
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), K.M(P.floor, { pat: P.floorPat })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 3); floor.receiveShadow = true; floor.userData.outline = false; g.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(36, 28), K.M(P.wall, { pat: P.wallPat })); back.position.set(0, 14, -10); back.receiveShadow = true; back.userData.outline = false; g.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(30, 28), K.M(P.wall2, { pat: P.wallPat })); left.rotation.y = Math.PI / 2; left.position.set(-18, 14, 5); left.receiveShadow = true; left.userData.outline = false; g.add(left);
  at(box(36, 1.2, .5, P.trim), 0, .6, -9.8); at(box(.5, 1.2, 30, P.trim), -17.8, .6, 5);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(6.5, 40), K.M(P.rug, { pat: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, .03, 1); rug.receiveShadow = true; rug.userData.outline = false; g.add(rug);
  // —— window with half-closed curtains (a cave, but daylight leaks in) ——
  const sky = canvasTex(256, 256, (c, w, h) => {   // the view out of the window, by time of day
    const SK = { day: [P.sky0, P.sky1], night: ['#0b1030', '#26305e'], evening: ['#5b4a9e', '#ff9a62'] }[time];
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, SK[0]); gr.addColorStop(1, SK[1]); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    if (time === 'night') { c.fillStyle = '#fff6d0'; for (let i = 0; i < 26; i++) c.fillRect((i * 97) % w, (i * 53) % (h * .55), 2, 2); c.beginPath(); c.arc(w * .74, h * .2, 16, 0, 7); c.fill(); }
    if (time === 'evening') { c.fillStyle = '#ffd28a'; c.beginPath(); c.arc(w * .3, h * .62, 26, 0, 7); c.fill(); }
    c.fillStyle = time === 'night' ? '#151a33' : P.roofs; for (let i = 0; i < 9; i++) c.fillRect(i * 30 - 6, h * .62 + (i % 3) * 14, 26, h);
    if (time !== 'day') { c.fillStyle = '#ffd27a'; for (let i = 0; i < 14; i++) c.fillRect((i * 37) % w + 4, h * .7 + (i * 13) % 50, 5, 6); } });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(7, 8), K.glow(sky)); glass.position.set(-4, 13, -9.9); glass.userData.outline = false; g.add(glass);
  for (const [x, w] of [[-4, 7.6]]) { at(box(w, .45, .5, P.trim), x, 17.1, -9.6); at(box(w, .45, .5, P.trim), x, 8.9, -9.6); at(box(.45, 8.6, .5, P.trim), x - 3.6, 13, -9.6); at(box(.45, 8.6, .5, P.trim), x + 3.6, 13, -9.6); at(box(.25, 8, .3, P.trim), x, 13, -9.65); }
  for (const s of [-1, 1]) { const cur = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 10.5, 10, 1, true, 0, Math.PI), K.M(P.curtain, { pat: P.curtainPat, side: THREE.DoubleSide })); cur.rotation.y = Math.PI; cur.scale.set(s < 0 ? 1.4 : 1.1, 1, .5); cur.position.set(-4 + s * (s < 0 ? 2.6 : 3.1), 12.5, -9.3); g.add(cur); }
  // —— desk, monitor, keyboard, clutter ——
  const deskW = 14.5, deskX = 4.75, deskZ = 6.25;
  at(box(deskW, .45, 6.5, P.desk), deskX, 7.18, deskZ);
  for (const [dx, dz] of [[-6.9, -2.9], [6.9, -2.9], [-6.9, 2.9], [6.9, 2.9]]) at(box(.5, 7, .5, P.deskLeg), deskX + dx, 3.5, deskZ + dz);
  at(box(5.5, 3.2, .3, P.deskLeg), deskX + 4, 5.2, deskZ + 3.0);
  const mon = new THREE.Group(); at(mon, 4.6, 7.4, 8.1, Math.PI + .25);
  mon.add(pos(box(.6, 2.2, .6, P.dark), 0, 1.1, -.1)); mon.add(pos(box(2.6, .2, 1.8, P.dark), 0, .1, 0));
  const scr = canvasTex(512, 288, (c, w, h) => { c.fillStyle = '#16122a'; c.fillRect(0, 0, w, h); c.fillStyle = '#2d6a4f'; c.fillRect(0, h * .55, w, h); c.fillStyle = '#ffd166'; for (let i = 0; i < 7; i++) c.fillRect(40 + i * 64, h * .55 - 20 - (i % 3) * 18, 26, 20 + (i % 3) * 18);
    c.fillStyle = '#ef476f'; c.font = '900 34px Arial Black'; c.fillText('DEFEAT', 18, 46); c.fillStyle = '#fff'; c.font = '700 20px Arial'; c.fillText('0 / 11 / 2', 20, 76); c.fillStyle = '#06d6a0'; c.fillRect(w - 150, 20, 130, 14); });
  const frame = box(7.4, 4.4, .4, P.dark); frame.position.set(0, 4.4, 0); mon.add(frame);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 4.0), K.glow(scr)); screen.position.set(0, 4.4, .21); screen.userData.outline = false; mon.add(screen);
  const kb = at(box(5.2, .3, 1.7, P.dark), 2.2, 7.55, 4.2, .12); const rgb = new THREE.Mesh(new THREE.BoxGeometry(5.0, .06, 1.5), K.glow(null, P.rgb)); rgb.position.y = .17; rgb.userData.outline = false; kb.add(rgb);
  at(box(3.2, .08, 2.6, P.pad), 7.0, 7.45, 4.6); at(box(.7, .35, 1.1, P.dark), 7.0, 7.62, 4.6);
  const can = (x, z, col, tilt = 0) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, 1.2, 14), K.M(col)); c.position.set(x, tilt ? .33 : 7.4 + .6, z); if (tilt) { c.rotation.z = Math.PI / 2; c.rotation.y = tilt; } g.add(c); return c; };
  can(8.6, 8.4, P.can); can(10.2, 4.6, P.can2); can(11.0, 5.4, P.can); can(-3.5, 6.5, P.can2, .6); can(3.0, -1.5, P.can, 1.9);
  const pizza = at(box(4.2, .3, 4.2, P.pizzaBox), 9.6, 7.55, 7.6, .3); const slice = new THREE.Mesh(new THREE.ConeGeometry(1.3, .2, 3), K.M(P.pizza)); slice.position.set(.2, .25, .2); slice.rotation.y = .4; pizza.add(slice);
  const lamp = new THREE.Group(); at(lamp, 11.0, 7.4, 8.4); lamp.add(pos(new THREE.Mesh(new THREE.CylinderGeometry(.8, .9, .3, 16), K.M(P.dark)), 0, .15, 0));
  lamp.add(pos(new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 3.6, 8), K.M(P.dark)), 0, 1.9, 0)); const shade = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.3, 16, 1, true), K.M(P.lamp, { side: THREE.DoubleSide })); shade.position.set(-.4, 3.8, -.4); shade.rotation.z = .5; lamp.add(shade);
  // —— PC tower with RGB ring ——
  const pc = at(box(2.6, 5.4, 5.0, P.dark), 11.2, 2.7, 5.6); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.65, .1, 6, 20), K.glow(null, P.rgb)); r.position.set(-1.32, 1.4 - i * 1.5, 0); r.rotation.y = Math.PI / 2; r.userData.outline = false; pc.add(r); }
  // —— gaming chair (rolls; seat front edge at z 1.1 so the feet tuck under it) ——
  const chair = new THREE.Group(); g.add(chair);
  const seat = box(5.0, .75, 4.0, P.chair); seat.position.set(0, 3.38, -.9); chair.add(seat);
  const backr = box(5.0, 9.2, .9, P.chair); backr.position.set(0, 8.3, -3.25); backr.rotation.x = -.1; chair.add(backr);
  for (const x of [-1.4, 1.4]) { const st = box(.7, 9.0, .95, P.chairAccent); st.position.set(x, 8.3, -3.2); st.rotation.x = -.1; chair.add(st); }
  const pil = box(3.2, 1.3, .8, P.chairAccent); pil.position.set(0, 12.0, -2.6); pil.rotation.x = -.1; chair.add(pil);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, 2.4, 10), K.M(P.dark)); post.position.set(0, 1.85, -.9); chair.add(post);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, leg = box(.4, .3, 2.6, P.dark); leg.position.set(Math.sin(a) * 1.3, .65, -.9 + Math.cos(a) * 1.3); leg.rotation.y = a; chair.add(leg);
    const wh = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), K.M(P.dark)); wh.position.set(Math.sin(a) * 2.5, .32, -.9 + Math.cos(a) * 2.5); chair.add(wh); }
  // —— bed (unmade), clothes on the floor ——
  at(box(8.4, 2.6, 16, P.bedFrame), -12.6, 1.3, -1.5); const mat = at(box(8.0, 1.4, 15.4, P.sheet), -12.6, 3.3, -1.5);
  const duvet = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), K.M(P.duvet, { pat: P.duvetPat })); duvet.scale.set(4.3, 1.2, 6.4); duvet.position.set(-12.3, 4.2, .4); duvet.rotation.y = .15; g.add(duvet);
  const pillow = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), K.M(P.sheet)); pillow.scale.set(2.8, .8, 1.6); pillow.position.set(-12.6, 4.4, -7.6); pillow.rotation.z = .2; g.add(pillow);
  const sock = (x, z, r, col) => { const s = new THREE.Mesh(new THREE.CapsuleGeometry(.32, 1.2, 4, 8), K.M(col)); s.rotation.set(Math.PI / 2, 0, r); s.position.set(x, .3, z); g.add(s); };
  sock(-5.8, 5.5, .4, P.sock); sock(-6.6, 6.4, 1.6, P.sock); sock(6.0, -4.0, .9, P.sock2);
  const tee = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), K.M(P.laundry)); tee.scale.set(2.4, .5, 1.6); tee.position.set(-7.6, .4, -5.5); g.add(tee);
  // —— wardrobe (door ajar), shelf with figures, posters ——
  at(box(7.6, 19, 3.4, P.wood), 9.8, 9.5, -8.2); const door = box(3.7, 18, .3, P.wood2); door.position.set(6.2, 9.5, -6.4); door.rotation.y = -.5; g.add(door);
  at(box(5.6, .35, 1.6, P.wood), 1.8, 17.6, -9.1);
  [[.0, P.fig1], [1.3, P.fig2], [2.6, P.fig3], [3.7, P.fig1]].forEach(([x, col], i) => { const f = new THREE.Mesh(i % 2 ? new THREE.ConeGeometry(.45, 1.4, 6) : new THREE.CapsuleGeometry(.35, .7, 4, 8), K.M(col)); f.position.set(-.3 + x, 18.5, -9.1); g.add(f); });
  const poster = (x, y, w, h, draw) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.glow(canvasTex(256, Math.round(256 * h / w), draw), null, true)); m.position.set(x, y, -9.92); m.userData.outline = false; g.add(m); };
  poster(4.6, 13.0, 4.2, 5.6, (c, w, h) => { c.fillStyle = P.posterBg; c.fillRect(0, 0, w, h); c.fillStyle = P.posterFg; c.font = '900 88px Arial Black'; c.fillText('GG', 30, 150); c.font = '900 40px Arial Black'; c.fillText('NO RE', 34, 230); c.fillRect(30, 260, 190, 12); });
  poster(-12.2, 13.0, 4.8, 3.4, (c, w, h) => { c.fillStyle = P.poster2; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.arc(w * .3, h * .55, 50, 0, 7); c.fill(); c.fillStyle = P.posterFg; c.font = '900 36px Arial Black'; c.fillText('LANE', 120, 90); c.fillText('LORDS', 120, 132); });
  K.outline && K.outline(g);
  g.traverse(o => { if (o.isMesh && !o.userData.isOutline && o.userData.outline !== false) { o.castShadow = true; o.receiveShadow = true; } });
  return { group: g, chair, sky, monitorScreen: screen, monitorTex: scr, monitorPos: V(4.6, 11.8, 7.8), lampPos: V(10.4, 11.0, 8.0), windowPos: V(-4, 13, -9.5) };
}

// the phone: a chat with Sofia on its screen (a canvas texture that gets the new message at the notification)
export function makePhone(K) {
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.35, .16), K.M(K.P.phone)); g.add(body);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 480; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 2.2), K.glow(tex)); scr.position.z = .085; scr.userData.outline = false; g.add(scr);
  let last = -1;
  function draw(msg) { if (msg === last) return; last = msg; const c = cv.getContext('2d'), w = 256, h = 480;
    c.fillStyle = '#f4f2ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f1f24'; c.fillRect(0, 0, w, 62); c.fillStyle = '#ff7eb3'; c.beginPath(); c.arc(34, 31, 18, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = '700 22px Arial'; c.fillText('Sofia ♥', 64, 39);
    const bub = (y, txt, me, hi) => { c.font = '600 17px Arial'; const lines = txt.split('|'); const bw = 170, bh = 14 + lines.length * 21; const x = me ? w - bw - 12 : 12;
      c.fillStyle = hi ? '#ffd234' : me ? '#5cc8ff' : '#ffffff'; c.beginPath(); c.roundRect(x, y, bw, bh, 12); c.fill(); c.fillStyle = '#1f1f24'; lines.forEach((l, i) => c.fillText(l, x + 10, y + 26 + i * 21)); return y + bh + 12; };
    let y = 80; y = bub(y, 'ahah sei troppo|simpatico', false); y = bub(y, 'lo so B-)', true); y = bub(y, 'manda un\'altra foto!', false); y = bub(y, '[foto 2019]', true);
    if (msg) bub(y, 'Indovina? Arrivo|nella tua città|tra 15 giorni!!', false, true);
    tex.needsUpdate = true; }
  draw(0);
  return { group: g, draw };
}
