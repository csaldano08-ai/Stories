// paperSet.js — the paper-cut lightbox: flat painted cards standing in a real 3D space, lit, with soft contact shadows
// and parallax, plus the bridge between a 2D character canvas and the 3D set (which canvas pixel lies under a 3D point).
import * as THREE from 'three';
export const PX_PER_M = 600;   // character canvases are drawn at 600 px per metre
export function canvasTex(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
// a card: a plane carrying a canvas, alpha-cut, optionally lit; anchor = canvas pixel that sits at `pos`
export function card(cv, { pos = [0, 0, 0], anchor = null, lit = true, ppm = PX_PER_M, order = 0, shadow = null, shadowOff = [.03, -.02, -.02] } = {}) {
  const tex = canvasTex(cv);
  const w = cv.width / ppm, h = cv.height / ppm;
  const mat = lit ? new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .02, roughness: .95, side: THREE.DoubleSide })
    : new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .02, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.renderOrder = order;
  const g = new THREE.Group(); g.add(m);
  const a = anchor || [cv.width / 2, cv.height / 2];
  m.position.set((cv.width / 2 - a[0]) / ppm, (a[1] - cv.height / 2) / ppm, 0);
  g.position.set(...pos);
  let sh = null;
  if (shadow) { const st = canvasTex(shadow); sh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, opacity: .9 }));
    sh.position.copy(m.position).add(new THREE.Vector3(...shadowOff)); sh.renderOrder = order - 1; g.add(sh); }
  return { group: g, mesh: m, tex, shadowMesh: sh, ppm, cv, anchor: a,
    refresh() { tex.needsUpdate = true; if (sh) sh.material.map.needsUpdate = true; },
    // world point → canvas pixel on this card's plane, seen from `cam` (so a hand drawn there covers the point on screen)
    toCanvas(world, cam) {
      m.updateMatrixWorld(); const inv = m.matrixWorld.clone().invert();
      const o = cam.position.clone(), d = world.clone().sub(o).normalize();
      const n = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld), p0 = new THREE.Vector3().setFromMatrixPosition(m.matrixWorld);
      const tt = p0.clone().sub(o).dot(n) / d.dot(n); const hit = o.add(d.multiplyScalar(tt)).applyMatrix4(inv);
      return [cv.width / 2 + hit.x * ppm, cv.height / 2 - hit.y * ppm];
    },
    toWorld(px, py) { m.updateMatrixWorld(); return new THREE.Vector3((px - cv.width / 2) / ppm, (cv.height / 2 - py) / ppm, 0).applyMatrix4(m.matrixWorld); },
  };
}
// paper grain over any canvas (fixed seed, multiplied)
export function grain(ctx, w, h, k = .07, seed = 3) {
  const im = ctx.getImageData(0, 0, w, h), d = im.data; let s = seed;
  for (let i = 0; i < d.length; i += 4) { s = (s * 16807) % 2147483647; const n = (s / 2147483647 - .5) * 255 * k; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; }
  ctx.putImageData(im, 0, 0);
}
export function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
// a flag texture for Nauru (adopted 1968): blue field, a narrow gold stripe across the middle, a white 12-pointed star
// below the stripe at the hoist (proportions 1:2; stripe 1/24 of the height)
export function nauruFlag(w = 512) {
  const h = w / 2, [c, g] = mkCanvas(w, h);
  g.fillStyle = '#002b7f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc61e'; g.fillRect(0, h / 2 - h / 48, w, h / 24);
  const cx = w / 4 - w * .02, cy = h * .73, R = h * .16, r = R * .55;
  g.beginPath(); for (let i = 0; i < 24; i++) { const a = -Math.PI / 2 + i * Math.PI / 12, rr = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fillStyle = '#fff'; g.fill();
  return c;
}
