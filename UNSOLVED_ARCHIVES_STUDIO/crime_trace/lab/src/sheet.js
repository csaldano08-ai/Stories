// sheet.js — character sheet rendered from the ACTUAL model: turnaround (front, 3/4, side, back), wireframe with the
// triangle count, skeleton overlay, and a strip of poses from the animation library. ?style=A..E &outfit=detective|clerk
import * as THREE from 'three';
import { makeStyle } from '../engine/styles.js';

export async function run(Q) {
  const style = Q.get('style') || 'E', W = innerWidth, H = innerHeight;
  const S = await makeStyle(style, { W, H, sheet: true });
  const cast = (Q.get('cast') || 'detective,clerk').split(',');
  const views = [['FRONTE', 0], ['3/4', -.75], ['PROFILO', -Math.PI / 2], ['RETRO', Math.PI]];
  const chars = cast.map((o, k) => S.character(o, k));
  const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
  window.DUR = 0; window.READY = true;
  window.render = async () => {
    g.clearRect(0, 0, W, H); S.renderer.setScissorTest(false); S.renderer.setViewport(0, 0, W, H); S.renderer.setClearColor(S.sheetBg, 1); S.renderer.clear(); S.renderer.setScissorTest(true);
    const rows = chars.length, cellW = W / 5, cellH = (H - 120) / rows;
    chars.forEach((ch, r) => {
      ch.pose && ch.pose('idle', 0);
      const cols = [...views.map(([n, yaw]) => ({ n, yaw, wire: false })), { n: 'WIREFRAME', yaw: -.75, wire: true }];
      cols.forEach((c, k) => { const x = k * cellW, y = 120 + r * cellH;
        ch.setYaw(c.yaw); S.setWire(ch, c.wire);
        S.renderView({ x, y: H - y - cellH, w: cellW, h: cellH }, ch, c.yaw);
        g.font = '600 22px "IBM Plex Mono"'; g.fillStyle = S.inkCol; g.fillText(c.n, x + 18, y + 30); });
      S.setWire(ch, false); ch.setYaw(0);
      g.font = '600 20px "IBM Plex Mono"'; g.fillStyle = S.inkCol; g.fillText(`${ch.label} · ${ch.tris} tri · ${ch.bones} ossa · ${ch.materials} materiale`, 18, 120 + r * cellH + cellH - 16);
    });
    S.renderer.setScissorTest(false);
    g.font = '800 54px "Barlow Condensed"'; g.fillStyle = S.inkCol; g.fillText(`${S.name}`, 18, 62);
    g.font = '400 20px "IBM Plex Mono"'; g.fillText(S.tagline, 20, 96);
  };
}
