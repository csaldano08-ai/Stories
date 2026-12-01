// evidence.js — EVIDENCE TRANSITION demo (any style: ?style=A..E, default C = final art direction). The camera approaches an object of the reconstruction (the
// folder on the desk); the world loses colour and light while the object stays; then the object leaves the scene
// and lands, as the same 3D mesh, on the investigation desk of the dossier (Unsolved Archives dossier kit, reused
// read-only). Three render targets: reconstruction (object hidden), dossier (object hidden), hero object alone with
// alpha; the hero's transform is interpolated in CAMERA space between the two shots, so it never jumps.
import * as THREE from 'three';
import { makeStyle } from '../engine/styles.js';
import { makePerformer, makeTrajectory } from '../engine/anim.js';
import { buildWorld } from './demo_common.js';
import { makeDesk, makeCard, makeThread, makePin, cardText } from '../ua_engine/dossier.js';

const ss = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const DUR = 8;

export async function run(Q) {
  const W = innerWidth, H = innerHeight, S = await makeStyle(Q.get('style') || 'C', { W, H }), r = S.renderer;   // C = final art direction (chosen 2026-12-01)
  const { scene, parts } = buildWorld(S); const folder = parts.evidence;
  const ch = S.character('detective', 0); scene.add(ch.rig.root);
  const P = makePerformer(ch, { dur: DUR, traj: makeTrajectory([.72, 9.28], 0, []), look: () => folder.position.clone(), lookW: () => .9, layers: { lean: () => .18 } });
  // dossier world
  const dos = new THREE.Scene(); dos.background = new THREE.Color('#111517'); dos.add(makeDesk({ w: 2.4, h: 3.2 }));
  dos.add(new THREE.HemisphereLight('#c9d3d6', '#1a1e21', .7)); const lamp = new THREE.SpotLight('#ffe9c8', 9, 6, .7, .6, 1.2); lamp.position.set(-.4, 2.2, .6); lamp.target.position.set(0, 0, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); dos.add(lamp, lamp.target);
  // vertical (9:16) layout: two cards above the folder, the chronology note below it, all inside the frame
  const cards = [['PROVA 02', 'MANIGLIA', 'ill', ['contatto: mano sinistra', 'a 4.6 s della ricostruzione'], V(-.115, .004, -.41), .05], ['PROVA 03', 'IMPRONTE', 'ill', ['19 passi registrati', 'corridoio → scrivania'], V(.118, .005, -.40), -.04], ['NOTA', 'CRONOLOGIA', 'doc', ['00.0 s  ingresso corridoio', '05.4 s  apertura porta', '10.4 s  prelievo fascicolo'], V(.02, .006, .44), .03]];
  for (const [num, title, tag, lines, pos, rot] of cards) { const c = makeCard({ w: .2, h: .26, draw: (g, w, h) => cardText(g, w, h, { num, title, tag, lines }) }); c.position.copy(pos); c.rotation.y = rot; dos.add(c);
    const py = pos.z < 0 ? .1 : -.1, pin = makePin(); pin.position.copy(pos).add(V(0, .006, py)); dos.add(pin); const th = makeThread(V(0, .02, 0), pos.clone().add(V(0, .012, py))); dos.add(th); }
  const lab = makeCard({ w: .24, h: .062, draw: (g, w, h) => { g.fillStyle = '#16191b'; g.font = `800 ${w * .085}px "Barlow Condensed"`; g.fillText('PROVA 01 · FASCICOLO', w * .06, h * .5); g.fillStyle = '#6a6f72'; g.font = `600 ${w * .042}px "IBM Plex Mono"`; g.fillText('RICOSTRUZIONE ILLUSTRATIVA', w * .06, h * .84); } });
  lab.position.set(-.02, .007, .235); lab.rotation.y = -.03; dos.add(lab);
  const camB = new THREE.PerspectiveCamera(40, W / H, .01, 20); camB.position.set(0, 1.55, .42); camB.lookAt(0, 0, .03); camB.updateMatrixWorld();
  // hero: the same folder mesh, alone, in camera space
  const hero = new THREE.Scene(), heroObj = folder.clone(true), heroCam = new THREE.PerspectiveCamera(48, W / H, .01, 50); hero.add(heroObj); const HL = (Q.get('hl') || '1.8,2.7').split(',').map(Number); hero.add(new THREE.HemisphereLight('#d9e2e4', '#2b3136', HL[0])); const hk = new THREE.DirectionalLight('#fff2df', HL[1]); hk.position.set(...(Q.get('hk') || '-.6,1.2,1.5').split(',').map(Number)); hero.add(hk); heroCam.position.set(0, 0, 0);   // key light in camera space: lights the folder about equally seen obliquely (scene) and from above (dossier)
  const targetB = new THREE.Matrix4().compose(V(0, .016, .0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -.05, 0)), V(1.15, 1.15, 1.15));   // on the dossier, a bit larger
  const camA = new THREE.PerspectiveCamera(48, W / H, .05, 60);
  const camAt = t => { const k = ss(.2, 3.0, t); const p = V(-.85, 1.6, 10.6).lerp(V(.6, 1.22, 10.12), k), l = V(.55, 1.05, 9.45).lerp(folder.position, k); camA.position.copy(p); camA.lookAt(l); camA.updateMatrixWorld(); };
  const mk = () => { const t = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType }); return t; }, rtA = mk(), rtB = mk(), rtO = mk();
  const comp = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { A: { value: rtA.texture }, B: { value: rtB.texture }, O: { value: rtO.texture }, iso: { value: 0 }, k: { value: 0 }, fr: { value: 0 } }, depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D A, B, O; uniform float iso, k, fr; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + fr * .618) * 43758.5453); }
      void main(){ vec3 a = texture2D(A, vUv).rgb; float l = dot(a, vec3(.2126, .7152, .0722)); a = mix(a, vec3(l) * vec3(.93, 1., 1.05), iso * .9) * (1. - .45 * iso);
        vec2 q = vUv - .5; a *= 1. - .5 * iso * smoothstep(.15, .75, length(q));
        vec3 b = texture2D(B, vUv).rgb; vec4 o = texture2D(O, vUv); vec3 c = mix(a, b, k);
        // red halo around the isolated object (its alpha edge)
        float e = 0.; for (int i = 0; i < 8; i++) { float an = float(i) * .785; e = max(e, texture2D(O, vUv + vec2(cos(an), sin(an)) * .004).a); } e = clamp(e - o.a, 0., 1.);
        c = mix(c, vec3(.76, .23, .18), e * iso * (1. - k) * .9); c = mix(c, o.rgb, o.a); c += (h(gl_FragCoord.xy) - .5) * .02; gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); const compScene = new THREE.Scene(); compScene.add(comp); comp.frustumCulled = false; const compCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d'), K = W / 1080; let fr = 0;
  const camSpace = (cam, obj) => cam.matrixWorldInverse.clone().multiply(obj.matrixWorld);
  window.render = t => {
    P.pose(Math.min(t, 2.6)); camAt(Math.min(t, 3.4)); camA.updateMatrixWorld(); camA.matrixWorldInverse.copy(camA.matrixWorld).invert();
    const iso = ss(2.3, 3.3, t), fly = ss(3.4, 5.0, t), k = ss(3.7, 4.9, t);
    folder.updateMatrixWorld(true); const mA = camSpace(camA, folder); camB.matrixWorldInverse.copy(camB.matrixWorld).invert(); const mB = camB.matrixWorldInverse.clone().multiply(targetB);
    const pA = V(), qA = new THREE.Quaternion(), sA = V(), pB = V(), qB = new THREE.Quaternion(), sB = V(); mA.decompose(pA, qA, sA); mB.decompose(pB, qB, sB);
    const ar = Math.sin(Math.PI * fly) * .06; heroObj.position.copy(pA.lerp(pB, fly)).add(V(0, ar, 0)); heroObj.quaternion.copy(qA.slerp(qB, fly)); heroObj.scale.copy(sA.lerp(sB, fly)); heroCam.fov = camA.fov; heroCam.updateProjectionMatrix();
    folder.visible = false; r.setRenderTarget(rtA); r.render(scene, camA); r.setRenderTarget(rtB); r.render(dos, camB);
    r.setRenderTarget(rtO); r.setClearColor('#000', 0); r.clear(); r.render(hero, heroCam); r.setClearColor('#000', 1); folder.visible = true;
    r.setRenderTarget(null); Object.assign(comp.material.uniforms.iso, { value: iso }); comp.material.uniforms.k.value = k; comp.material.uniforms.fr.value = fr++; r.render(compScene, compCam);
    g.clearRect(0, 0, W, H); g.font = `600 ${22 * K}px "IBM Plex Mono"`; { const tw = g.measureText(`EVIDENCE TRANSITION · ${t.toFixed(2)} s`).width; g.fillStyle = 'rgba(16,20,22,.6)'; g.fillRect(32 * K, 46 * K, tw + 16 * K, 34 * K); } g.fillStyle = 'rgba(233,228,216,.9)'; g.fillText(`EVIDENCE TRANSITION · ${t.toFixed(2)} s`, 40 * K, 70 * K);
    if (iso > 0) { g.globalAlpha = iso * (1 - k * .0); g.font = `800 ${46 * K}px "Barlow Condensed"`; g.fillStyle = 'rgba(16,20,22,.72)'; g.fillRect(32 * K, 90 * K, g.measureText(k > .5 ? 'NEL FASCICOLO' : 'OGGETTO ISOLATO').width + 52 * K, 60 * K); g.fillStyle = '#c23b2e'; g.fillRect(40 * K, 98 * K, 8 * K, 44 * K); g.fillStyle = '#f1ede4'; g.fillText(k > .5 ? 'NEL FASCICOLO' : 'OGGETTO ISOLATO', 60 * K, 138 * K); g.globalAlpha = 1; }
  };
  window.DUR = DUR; window.render(0); window.READY = true;
}
