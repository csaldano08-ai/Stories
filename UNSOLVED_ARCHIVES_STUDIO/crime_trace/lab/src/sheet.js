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
  // EXPORT_GLB(): the cast as delivered models — skinned meshes + the shared 33-bone skeleton + the style's painted atlas,
  // in rest pose, side by side. Materials become matte MeshStandardMaterial carrying the atlas (glTF cannot carry the
  // style shaders: toon bands, Gouraud, outlines are rebuilt by the style at load time); outline hulls are left out.
  // Style D exports the skeleton plus the drawn cards in their current (front) state.
  window.EXPORT_GLB = async () => { const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'); const grp = new THREE.Group(); grp.name = `CRIME_TRACE_${style}_cast`;
    const swaps = []; chars.forEach((ch, k) => { ch.setYaw(0); const root = ch.rig.root; swaps.push([root, root.parent, root.position.clone()]); root.position.x = (k - (chars.length - 1) / 2) * .9; grp.add(root);
      if (ch.puppet) { swaps.push([ch.puppet.root, ch.puppet.root.parent, ch.puppet.root.position.clone()]); grp.add(ch.puppet.root); } });
    const mats = []; grp.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m.side === THREE.BackSide) { mats.push([o, m, o.visible]); o.visible = false; return; }
      if (!m.isMeshStandardMaterial) { const n = new THREE.MeshStandardMaterial({ map: m.map || (m.uniforms && m.uniforms.map && m.uniforms.map.value) || null, color: m.color || '#ffffff', roughness: 1, metalness: 0, transparent: !!m.transparent, alphaTest: m.alphaTest || 0, side: m.side }); n.name = m.name || `${style}_mat`; mats.push([o, m, o.visible]); o.material = n; } });
    const res = await new Promise((ok, ko) => new GLTFExporter().parse(grp, ok, ko, { binary: true, onlyVisible: true }));
    for (const [o, m, v] of mats) { o.material = m; o.visible = v; } for (const [o, par, pos] of swaps) { o.position.copy(pos); if (par) par.add(o); }
    let s2 = '', u = new Uint8Array(res); for (let i = 0; i < u.length; i += 32768) s2 += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s2); };
  window.DUR = 0; window.READY = true;
  window.render = async () => {
    g.clearRect(0, 0, W, H); S.renderer.setScissorTest(false); S.renderer.setViewport(0, 0, W, H); S.renderer.setClearColor(S.sheetBg, 1); S.renderer.clear(); S.renderer.setScissorTest(true);
    const rows = chars.length, cellW = W / 5, cellH = (H - 120) / rows;
    chars.forEach((ch, r) => {
      ch.pose && ch.pose('idle', 0);
      const cols = [...views.map(([n, yaw]) => ({ n, yaw, wire: false })), { n: style === 'D' ? 'CARTE 3/4 (nessuna mesh)' : 'WIREFRAME', yaw: -.75, wire: true }];
      cols.forEach((c, k) => { const x = k * cellW, y = 120 + r * cellH;
        ch.setYaw(c.yaw); S.setWire(ch, c.wire);
        S.renderView({ x, y: H - y - cellH, w: cellW, h: cellH }, ch, c.yaw);
        g.font = '600 22px "IBM Plex Mono"'; g.fillStyle = S.inkCol; g.fillText(c.n, x + 18, y + 30); });
      S.setWire(ch, false); ch.setYaw(0);
      g.font = '600 20px "IBM Plex Mono"'; g.fillStyle = S.inkCol; g.fillText(`${ch.label} · ${ch.stat || `${ch.tris} tri · ${ch.bones} ossa · ${ch.materials} materiale`}`, 18, 120 + r * cellH + cellH - 16);
    });
    S.renderer.setScissorTest(false);
    g.font = '800 54px "Barlow Condensed"'; g.fillStyle = S.inkCol; g.fillText(`${S.name}`, 18, 62);
    g.font = '400 20px "IBM Plex Mono"'; g.fillText(S.tagline, 20, 96);
  };
}
