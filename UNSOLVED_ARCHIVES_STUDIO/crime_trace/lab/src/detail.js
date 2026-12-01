// detail.js — close-ups of the actual model (head front / 3/4 / profile, hand, shoe, shoulder) for modelling review
import * as THREE from 'three';
import { makeStyle } from '../engine/styles.js';

export async function run(Q) {
  const style = Q.get('style') || 'C', W = innerWidth, H = innerHeight, S = await makeStyle(style, { W, H, sheet: true });
  const ch = S.character(Q.get('outfit') || 'detective', 0); S.studio.add(ch.rig.root);
  const J = ch.rig.J, cam = new THREE.PerspectiveCamera(24, 1, .05, 50);
  const shots = [['TESTA', J.Head.clone().add(new THREE.Vector3(0, .06, 0)), new THREE.Vector3(0, .02, 1), .55], ['TESTA 3/4', J.Head.clone().add(new THREE.Vector3(0, .06, 0)), new THREE.Vector3(.75, .05, .75), .55],
    ['PROFILO', J.Head.clone().add(new THREE.Vector3(0, .06, 0)), new THREE.Vector3(1, .02, 0), .55], ['MANO', J.LeftHand.clone().add(new THREE.Vector3(.03, -.04, 0)), new THREE.Vector3(.5, .1, 1), .45],
    ['SPALLA', J.LeftArm.clone(), new THREE.Vector3(.4, .25, 1), .8], ['SCARPA', J.LeftFoot.clone().add(new THREE.Vector3(0, -.02, .04)), new THREE.Vector3(.8, .3, .8), .55]];
  const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
  window.DUR = 0; window.READY = true;
  window.render = () => { const cw = W / 3, chh = H / 2; S.renderer.setScissorTest(true); S.renderer.setClearColor(S.sheetBg, 1); S.renderer.clear(); g.clearRect(0, 0, W, H);
    shots.forEach(([n, tgt, dir, dist], k) => { const x = (k % 3) * cw, y = Math.floor(k / 3) * chh; cam.aspect = cw / chh; cam.updateProjectionMatrix();
      cam.position.copy(tgt).addScaledVector(dir.clone().normalize(), dist / Math.tan(12 * Math.PI / 180) * .5); cam.lookAt(tgt); cam.updateMatrixWorld();
      S.present(S.studio, cam, { x, y: H - y - chh, w: cw, h: chh }); g.font = '600 22px "IBM Plex Mono"'; g.fillStyle = S.inkCol; g.fillText(n, x + 14, y + 30); });
    S.renderer.setScissorTest(false); };
}
