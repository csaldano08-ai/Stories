// anims.js — the animation library on the CRIME TRACE (E) character. ?mode=sheet: one cell per clip at its key
// time (contact sheet); ?mode=reel: the clips one after another (DUR = Σ clip durations), each with its own camera.
// window.QA_CLIPS(): per clip IK error, clamps, planted-foot drift, foot below its ground.
import * as THREE from 'three';
import { makeStyle } from '../engine/styles.js';
import { makePerformer, heelLocal } from '../engine/anim.js';
import { CLIPS, CLIP_LABELS } from '../engine/clips.js';

export async function run(Q) {
  const W = innerWidth, H = innerHeight, mode = Q.get('mode') || 'sheet', S = await makeStyle(Q.get('style') || 'C', { W, H }), r = S.renderer;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#252d31'); scene.add(new THREE.HemisphereLight('#c9d3d6', '#2b3136', .9)); const key = new THREE.DirectionalLight('#fff1de', 2.2); key.position.set(4, 8, 6); scene.add(key);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 60), new THREE.MeshStandardMaterial({ color: '#3a4448', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(100, 0, 0); scene.add(ground);
  const names = Object.keys(CLIPS), items = names.map((n, i) => { const O = new THREE.Vector3(i * 8, 0, 0), c = CLIPS[n](O), ch = S.character('detective', 0); scene.add(ch.rig.root); if (c.props) scene.add(c.props);
    const P = makePerformer(ch, { dur: c.dur, ...c.script }); return { n, c, ch, P }; });
  const cam = new THREE.PerspectiveCamera(40, 1, .05, 100), ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
  const at = (it, t) => { it.c.update && it.c.update(t); it.P.pose(t); };
  const starts = []; let acc = 0; for (const it of items) { starts.push(acc); acc += it.c.reel || Math.min(it.c.dur, 3); }
  window.DUR = mode === 'reel' ? acc : 0;
  window.render = T => {
    g.clearRect(0, 0, W, H);
    if (mode === 'sheet') { const cols = 5, rows = 3, cw = W / cols, chh = (H - 90) / rows; r.setScissorTest(false); r.setClearColor('#1a2226', 1); r.clear(); r.setScissorTest(true);
      items.forEach((it, i) => { const t = +(Q.get('t') || it.c.key); at(it, t); let [p, l] = it.c.cam(t); if (Q.get('side')) { const o = it.ch.rig.bones.Hips.getWorldPosition(new THREE.Vector3()); p = new THREE.Vector3(o.x + 2.6, .85, o.z + .3); l = new THREE.Vector3(o.x, .7, o.z + .3); }   // ?side=1: QA profile view (contacts, knees vs props)
        cam.position.copy(p); cam.lookAt(l); cam.aspect = cw / chh; cam.updateProjectionMatrix();
        const x = (i % cols) * cw, y = 90 + Math.floor(i / cols) * chh; r.setViewport(x, H - y - chh, cw, chh); r.setScissor(x, H - y - chh, cw, chh); r.render(scene, cam);
        g.font = '800 26px "Barlow Condensed"'; g.fillStyle = '#f1ede4'; g.fillText(`${String(i + 1).padStart(2, '0')} · ${CLIP_LABELS[it.n]}`, x + 12, y + 30); g.font = '400 15px "IBM Plex Mono"'; g.fillStyle = '#b9c0c2'; g.fillText(`${it.n} · ${it.c.dur}s · t=${t}`, x + 12, y + 50); });
      r.setScissorTest(false); g.font = '800 44px "Barlow Condensed"'; g.fillStyle = '#f1ede4'; g.fillText('CRIME TRACE · LIBRERIA ANIMAZIONI (14 clip, un solo motore)', 14, 56); return; }
    let i = starts.findIndex((s, k) => T >= s && (k === starts.length - 1 || T < starts[k + 1])); if (i < 0) i = 0; const it = items[i], t = T - starts[i];
    at(it, t); const [p, l] = it.c.cam(t); cam.position.copy(p); cam.lookAt(l); cam.aspect = W / H; cam.updateProjectionMatrix(); r.setViewport(0, 0, W, H); r.render(scene, cam);
    g.font = `800 ${W / 22}px "Barlow Condensed"`; g.fillStyle = '#f1ede4'; g.fillText(`${String(i + 1).padStart(2, '0')} · ${CLIP_LABELS[it.n]}`, W * .05, H * .07);
  };
  window.QA_CLIPS = () => { const out = {}; const wp = (ch, n) => ch.rig.bones[n].getWorldPosition(new THREE.Vector3());
    for (const it of items) { const o = { frames: 0, ikMaxErr_m: 0, worst_t: 0, clampFrames: 0, plantedDriftMax_m: 0 }, ref = {};
      for (let f = 0; f <= Math.round(it.c.dur * 30); f++) { const t = f / 30; it.c.update && it.c.update(t); const q = it.P.pose(t); o.frames++; if (q.err > o.ikMaxErr_m) { o.worst_t = t; o.worstLimb = q.errBy; } o.ikMaxErr_m = Math.max(o.ikMaxErr_m, q.err); o.clampFrames += q.clamps ? 1 : 0;
        if (!it.c.script.feetOverride) for (const [k, s] of [['L', 'Left'], ['R', 'Right']]) { const ft = q.feet[k];   // contact-aware: heel while rolling onto the sole, metatarsals otherwise
          if (ft.swing < 0) { const heel = ft.contact === 'heel', p = heel ? it.ch.rig.bones[`${s}Foot`].localToWorld(heelLocal(it.ch.rig)) : wp(it.ch, `${s}ToeBase`), kind = heel ? 'heel' : 'ball';
            if (!ref[k] || ref[k].kind !== kind) ref[k] = { kind, p: p.clone() }; else o.plantedDriftMax_m = Math.max(o.plantedDriftMax_m, p.distanceTo(ref[k].p)); } else ref[k] = null; } }
      for (const k in o) if (typeof o[k] === 'number') o[k] = +o[k].toFixed(4); out[it.n] = o; } return out; };
  window.ITEMS = items;   // debugging hook (QA scripts)
  window.render(0); window.READY = true;
}
