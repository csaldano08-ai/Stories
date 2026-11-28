// sheet.js — model sheets drawn with the real rig (?mode=sheet&page=magician|rabbit|magibunny|poses)
import * as T from './toon.js';
import { P, glove } from './kit.js';
import { drawToon, headOnly, MAGICIAN, RABBIT, MAGIBUNNY, mixSpec, wand, topHat, QA } from './rig.js';

const PAPER = '#E6E9E8';
function paper(g, CW, CH, title, sub) {
  const k = CW / 1920; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAPER; g.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 900; i++) { const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * CW, y = (Math.sin(i * 78.233) * 12345.678 % 1 + 1) % 1 * CH; g.fillStyle = i % 3 ? 'rgba(60,70,72,.05)' : 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(x, y, (2 + (i % 7) * 3) * k, 0, 6.283); g.fill(); }
  g.fillStyle = P.ink; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = `${44 * k}px Limelight`; g.fillText(title, 34 * k, 60 * k);
  g.font = `${21 * k}px "IM Fell English SC"`; g.fillStyle = P.dark; g.fillText(sub, 36 * k, 90 * k);
  g.strokeStyle = P.ink; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(30 * k, 102 * k); g.lineTo(CW - 30 * k, 102 * k); g.stroke();
  g.lineWidth = 1.2 * k; g.beginPath(); g.moveTo(30 * k, 108 * k); g.lineTo(CW - 30 * k, 108 * k); g.stroke();
}
function label(g, k, x, y, s, size = 18, align = 'center', col = P.dark) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.font = `${size * k}px "IM Fell English SC"`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(s, x * k, y * k); }
function box(g, k, x, y, w, h, title) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = P.mid; g.lineWidth = 1.5 * k; g.setLineDash([6 * k, 5 * k]); g.strokeRect(x * k, y * k, w * k, h * k); g.setLineDash([]);
  if (title) { g.font = `${18 * k}px "IM Fell English SC"`; const tw = g.measureText(title).width; g.fillStyle = PAPER; g.fillRect(x * k + 14 * k, y * k - 11 * k, tw + 16 * k, 21 * k); label(g, k, x + 22, y + 6, title, 18, 'left', P.ink); }
}
function guide(g, k, x0, x1, ys) { g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = 'rgba(80,95,98,.35)'; g.lineWidth = 1 * k; g.setLineDash([3 * k, 4 * k]); for (const y of ys) { g.beginPath(); g.moveTo(x0 * k, y * k); g.lineTo(x1 * k, y * k); g.stroke(); } g.setLineDash([]); }
// solid silhouette of any drawing fn (drawn off-screen, then filled with ink)
function silhouette(g, CW, CH, fn) {
  const off = document.createElement('canvas'); off.width = CW; off.height = CH;
  const prev = T.g; T.init(off); T.S.sid = 0; fn(); T.init(prev.canvas);
  const og = off.getContext('2d'); og.setTransform(1, 0, 0, 1, 0, 0); og.globalCompositeOperation = 'source-in'; og.fillStyle = P.ink; og.fillRect(0, 0, CW, CH);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(off, 0, 0);
}
// rig overlay: joints + bones, drawn in screen space from character-space points
function rigOverlay(g, k, x, y, kk, spec, yaw, pose) {
  const D = Math.PI / 180, c = Math.cos(yaw * D);
  const pt = (px, py) => [(x + px * kk) * k, (y + py * kk) * k];
  const sh = s => [s * spec.arm.x * c, spec.arm.y], hp = s => [s * spec.leg.x * c, spec.body.hipY + 4];
  const hand = s => [pose[s < 0 ? 'armL' : 'armR'].x, pose[s < 0 ? 'armL' : 'armR'].y], foot = s => [pose[s < 0 ? 'legL' : 'legR'].x, pose[s < 0 ? 'legL' : 'legR'].y - 10];
  const head = [0, spec.head.cy], neck = [0, spec.body.shY], pelvis = [0, spec.body.hipY];
  g.setTransform(1, 0, 0, 1, 0, 0); g.lineWidth = 2.2 * k; g.strokeStyle = 'rgba(200,40,40,.85)'; g.fillStyle = 'rgba(200,40,40,.95)';
  const line = (a, b) => { g.beginPath(); g.moveTo(...pt(...a)); g.lineTo(...pt(...b)); g.stroke(); };
  const dot = (a, r = 5) => { g.beginPath(); g.arc(...pt(...a), r * k, 0, 7); g.fill(); };
  line(head, neck); line(neck, pelvis);
  for (const s of [-1, 1]) { line(neck, sh(s)); line(sh(s), hand(s)); line(pelvis, hp(s)); line(hp(s), foot(s)); dot(sh(s)); dot(hand(s)); dot(hp(s)); dot(foot(s)); }
  dot(head, 7); dot(neck); dot(pelvis);
  g.fillStyle = 'rgba(160,30,30,1)'; g.font = `${13 * k}px "IM Fell English SC"`; g.textAlign = 'left';
  g.fillText(`arm hose ${spec.arm.len}`, ...pt(sh(1)[0] + 26, sh(1)[1] + 50)); g.fillText(`leg hose ${spec.leg.len}`, ...pt(hp(1)[0] + 26, hp(1)[1] + 70));
}

const NEUTRAL = (spec, yaw = 0) => {
  const c = Math.cos(yaw * Math.PI / 180), A = spec.arm, L = spec.leg;
  return { armL: { x: -A.x * c - A.len * .34, y: A.y + A.len * .86, hand: 'open', side: 1 }, armR: { x: A.x * c + A.len * .34, y: A.y + A.len * .86, hand: 'open', side: -1 },
    legL: { x: -(L.x + 10) * c - (yaw ? 10 : 0), y: 0 }, legR: { x: (L.x + 10) * c + (yaw ? 14 : 0), y: 0 } };
};

const PAGES = {
  magician: { spec: MAGICIAN, title: 'THE MAGICIAN', sub: 'Model sheet No. 1  ·  "The Unlucky Magician"  ·  1930s rubber hose  ·  head = ellipsoid, features projected per view  ·  hoses keep their length  ·  gloves: 3 fingers + thumb',
    scale: .58, faces: [
      ['confident', { eyes: { lx: .2 }, brows: 'up', mouth: { type: 'grin' } }],
      ['announcing', { eyes: { lx: 0, ly: -.4 }, brows: 'up', mouth: { type: 'open', open: .7 } }],
      ['smug', { eyes: { lid: .45, lx: .5 }, browL: 'flat', browR: 'up', mouth: { type: 'smile' } }],
      ['surprise', { eyes: { type: 'wide' }, brows: 'up', browY: .1, mouth: { type: 'o' } }],
      ['terror', { eyes: { type: 'wide', ly: -.2 }, brows: 'sad', browY: .14, mouth: { type: 'scream', open: .9 } }],
      ['disbelief', { eyes: { lid: .3, ly: .6 }, brows: 'sad', mouth: { type: 'flat' } }],
      ['indignant', { eyes: { lid: .35 }, brows: 'angry', mouth: { type: 'frown' } }],
      ['dazed', { eyes: { type: 'shut' }, brows: 'sad', mouth: { type: 'wavy', open: .4 } }],
    ] },
  rabbit: { spec: RABBIT, title: 'THE RABBIT', sub: 'Model sheet No. 2  ·  small, quick, cheeky  ·  ears carry the mood (follow-through on every move)  ·  buck teeth, white muzzle, cotton tail',
    scale: .88, faces: [
      ['mischief', { eyes: { lid: .42, lx: .6, lidTilt: -.2 }, browL: 'flat', browR: 'up', mouth: { type: 'grin' } }],
      ['peek', { eyes: { ly: -.5 }, brows: 'up', mouth: { type: 'smile', teeth: 0 } }],
      ['ducking!', { eyes: { type: 'squeeze', side: 1 }, eyesL: { type: 'squeeze', side: -1 }, brows: 'angry', mouth: { type: 'grin' } }],
      ['delight', { eyes: { type: 'happy' }, brows: 'up', mouth: { type: 'beam' } }],
      ['plotting', { eyes: { lid: .5, lx: -.6 }, brows: 'angry', mouth: { type: 'smile' } }],
      ['surprise', { eyes: { type: 'wide' }, brows: 'up', mouth: { type: 'o' } }],
      ['satisfied', { eyes: { type: 'happy' }, brows: 'flat', mouth: { type: 'smile' } }],
      ['bowing', { eyes: { lid: .55, ly: .4 }, brows: 'up', mouth: { type: 'smile' } }],
    ] },
  magibunny: { spec: MAGIBUNNY, title: 'THE MAGICIAN, TRANSFORMED', sub: 'Model sheet No. 3  ·  a rabbit body plan, but HIS nose, moustache, curl, brows, shirt front and bow tie  ·  morph = one continuous rig',
    scale: 1.1, faces: [
      ['looks at paws', { eyes: { ly: .7 }, brows: 'up', mouth: { type: 'o', open: .7 } }],
      ['disbelief', { eyes: { type: 'wide', ly: .3 }, brows: 'sad', mouth: { type: 'wavy', open: .5 } }],
      ['blink', { eyes: { lid: .9 }, brows: 'up', mouth: { type: 'flat' } }],
      ['indignant', { eyes: { lid: .38 }, brows: 'angry', mouth: { type: 'frown' } }],
      ['fuming', { eyes: { type: 'squeeze', side: 1 }, eyesL: { type: 'squeeze', side: -1 }, brows: 'angry', mouth: { type: 'open', open: .6 } }],
      ['sulk', { eyes: { lid: .5, lx: -.7 }, brows: 'angry', mouth: { type: 'frown' } }],
    ] },
};

export function sheet(page, g, CW, CH, t) {
  if (page === 'poses') return posesPage(g, CW, CH, t);
  const D = PAGES[page], spec = D.spec, k = CW / 1920;
  paper(g, CW, CH, D.title, D.sub);
  T.BASE.splice(0, 6, k, 0, 0, k, 0, 0); T.S.lwScale = k; T.frame(t, { amp: 1 }); T.S.lw = 5.5;
  // —— turnaround ——
  box(g, k, 30, 128, 1290, 470, 'turnaround  (front · three-quarter · profile · back three-quarter · back)');
  const gy = 560, sc = D.scale;
  guide(g, k, 40, 1310, [gy, gy + spec.head.cy * sc - spec.head.ry * sc, gy + spec.head.cy * sc, gy + spec.body.shY * sc, gy + spec.body.hipY * sc]);
  const views = [[0, 'front'], [38, 'three-quarter'], [90, 'profile'], [140, 'back 3/4'], [180, 'back']];
  views.forEach(([yaw, lab], i) => {
    const x = 160 + i * 250, pose = NEUTRAL(spec, yaw);
    drawToon({ x, y: gy, k: sc, yaw, ...pose, face: { eyes: {}, brows: 'flat', mouth: { type: 'smile' } }, ears: { L: -.12, R: .12 } }, spec);
    label(g, k, x, gy + 28, lab, 18);
  });
  // —— silhouette + rig ——
  box(g, k, 1340, 128, 550, 470, 'silhouette  ·  rig');
  const yaw2 = 38, pose2 = { ...NEUTRAL(spec, yaw2), armR: { x: 150, y: spec.arm.y - 20, hand: 'point', side: -1 }, armL: { x: -110, y: spec.arm.y + 60, hand: 'open', side: 1 } };
  const sx0 = 1470, sx1 = 1740;
  silhouette(g, CW, CH, () => { T.frame(t, { amp: 1 }); T.BASE.splice(0, 6, k, 0, 0, k, 0, 0); T.S.lwScale = k; drawToon({ x: sx0, y: gy, k: sc, yaw: yaw2, ...pose2, face: { eyes: {}, mouth: { type: 'smile' } } }, spec); });
  T.frame(t, { amp: 0 }); T.BASE.splice(0, 6, k, 0, 0, k, 0, 0); T.S.lwScale = k;
  g.globalAlpha = .45; drawToon({ x: sx1, y: gy, k: sc, yaw: yaw2, ...pose2, face: { eyes: {}, mouth: { type: 'smile' } } }, spec); g.globalAlpha = 1;
  rigOverlay(g, k, sx1, gy, sc, spec, yaw2, pose2);
  label(g, k, sx0, gy + 28, 'reads in solid black', 16); label(g, k, sx1, gy + 28, 'joints · hose rest lengths', 16);
  // —— expressions ——
  T.frame(t, { amp: 1 }); T.BASE.splice(0, 6, k, 0, 0, k, 0, 0); T.S.lwScale = k; T.S.lw = 5.5;
  box(g, k, 30, 626, 1290, 420, 'expressions  (pie eyes: lids, pupils, brows by inner / outer end)');
  const hk = spec === MAGICIAN ? .82 : spec === RABBIT ? 1.0 : 1.2;
  D.faces.forEach(([lab, face], i) => {
    const col = i % 4, row = Math.floor(i / 4), x = 150 + col * 312, y = 735 + row * 196;
    if (spec !== MAGICIAN) { const n = D.faces.length, x2 = 30 + 1290 / n * (i + .5); headOnly(x2, 905, hk * (n > 6 ? .9 : 1.05), spec, face, i % 2 ? -18 : 18, { ears: { L: -.15, R: .2, ...(face.ears || {}) } }); label(g, k, x2, 1010, lab, 16); return; }
    headOnly(x, y, hk * .9, spec, face, i % 2 ? -20 : 20, { ears: { L: -.2, R: .25, bendR: i === 2 ? .8 : 0 } });
    label(g, k, x, y + (spec === MAGICIAN ? 96 : 80), lab, 16);
  });
  // —— hands / props / morph ——
  box(g, k, 1340, 626, 550, 420, spec === MAGIBUNNY ? 'the morph  (one rig, continuous)' : 'gloves  (always 3 fingers + thumb)');
  if (spec === MAGIBUNNY) {
    [0, .2, .4, .6, .8, 1].forEach((u, i) => {
      const sp = mixSpec(MAGICIAN, MAGIBUNNY, u), x = 1400 + (i % 3) * 180, y = i < 3 ? 830 : 1010, kk = .34;
      drawToon({ x, y, k: kk, yaw: 20, ...NEUTRAL(sp, 20), earGrow: u, face: { eyes: { type: u > .3 && u < .9 ? 'wide' : 'open' }, brows: u > .3 ? 'sad' : 'up', mouth: { type: u > .3 && u < .9 ? 'o' : 'smile' } } }, sp);
      label(g, k, x, y + 22, `u = ${u.toFixed(1)}`, 14);
    });
  } else {
    const hands = ['open', 'point', 'grab', 'fist', 'thumb', 'wave'];
    hands.forEach((h, i) => { const x = 1420 + (i % 3) * 170, y = 730 + Math.floor(i / 3) * 150; glove(x - 30, y, -.5, h, 1.5, { flip: false }); label(g, k, x, y + 70, h, 16); });
    if (spec === MAGICIAN) { wand(1620, 1012, -.25, 118, 1); topHat(1820, 1000, .08, .72); label(g, k, 1620, 1040, 'wand', 15); label(g, k, 1820, 1040, 'top hat', 15); }
  }
  label(g, k, 1880, 1066, `hose check: ${QA.limbs.filter(l => !l.stretch && Math.abs(l.drawn - l.rest) > 1.5).length} limb(s) off length out of ${QA.limbs.length}`, 13, 'right', P.dmid);
}

function posesPage(g, CW, CH, t) {
  const k = CW / 1920; paper(g, CW, CH, 'KEY POSES', 'Model sheet No. 4  ·  anticipation → action → follow-through  ·  hoses stretch only where the gag asks for it (marked)');
  T.BASE.splice(0, 6, k, 0, 0, k, 0, 0); T.S.lwScale = k; T.frame(t, { amp: 1 }); T.S.lw = 5.5;
  const M = MAGICIAN, sc = .56, gy = 560;
  box(g, k, 30, 128, 1860, 470, 'the magician');
  const poses = [
    ['strut (contact)', { yaw: 40, lean: .1, sy: 1.02, armL: { x: -120, y: -230, hand: 'open', side: 1 }, armR: { x: 150, y: -300, hand: 'open', side: -1 }, legL: { x: -70, y: 0, dir: 1 }, legR: { x: 90, y: -36, ang: -.4, dir: 1 }, tails: .6, face: { eyes: { lx: .5 }, brows: 'up', mouth: { type: 'grin' } } }],
    ['anticipation', { yaw: 10, sy: .84, sx: 1.12, armL: { x: -150, y: -150, hand: 'open', side: 1 }, armR: { x: 150, y: -150, hand: 'open', side: -1 }, legL: { x: -60, y: 0 }, legR: { x: 60, y: 0 }, face: { eyes: { lid: .3 }, brows: 'up', mouth: { type: 'smile' } } }],
    ['the bow', { yaw: 35, bend: 1.0, sy: .97, head: { tilt: .15, dy: 0 }, armL: { x: 150, y: -110, hand: 'open', side: -1 }, armR: { x: -120, y: -300, hand: 'open', side: -1 }, legL: { x: -40, y: 0, dir: 1 }, legR: { x: 30, y: 0, dir: 1 }, tails: 1.2, face: { eyes: { type: 'shut' }, brows: 'up', mouth: { type: 'smile' } } }],
    ['"Ladies and gentlemen..."', { yaw: -15, sy: 1.06, armL: { x: -210, y: -500, hand: 'open', side: 1 }, armR: { x: 170, y: -260, hand: 'grab', side: -1 }, legL: { x: -60, y: 0 }, legR: { x: 50, y: 0 }, hold: { armR: (e, a) => wand(e[0] + 10, e[1] - 6, -1.1, 118) }, face: { eyes: { ly: -.4 }, brows: 'up', mouth: { type: 'open', open: .8 } } }],
    ['overbalance (stretch)', { yaw: 70, bend: 1.45, sy: 1.04, head: { tilt: .2 }, armL: { x: 330, y: -20, hand: 'open', side: 1, stretch: true }, armR: { x: 300, y: 10, hand: 'grab', side: -1, stretch: true }, legL: { x: -150, y: -110, ang: 1.1, dir: 1 }, legR: { x: -20, y: 0, dir: 1 }, tails: 1.4, face: { eyes: { type: 'wide' }, brows: 'sad', mouth: { type: 'wavy' } } }],
    ['"Wait! Don\'t touch that!"', { yaw: 30, lean: -.15, sy: 1.08, head: { sy: 1.08 }, armL: { x: -60, y: -470, hand: 'open', side: 1 }, armR: { x: 230, y: -380, hand: 'open', side: -1 }, legL: { x: -70, y: 0 }, legR: { x: 30, y: -20, ang: -.3 }, face: { eyes: { type: 'wide' }, brows: 'sad', browY: .12, mouth: { type: 'scream', open: 1 } } }],
  ];
  poses.forEach(([lab, p], i) => { const x = 180 + i * 310; drawToon({ x, y: gy, k: sc, ...p }, M); label(g, k, x, gy + 28, lab, 16); });
  box(g, k, 30, 626, 1860, 420, 'the rabbit  ·  the magician transformed');
  const R = RABBIT, MB = MAGIBUNNY;
  const rp = [
    ['ears rise (peek)', R, { yaw: 0, y: 960, armL: { x: -60, y: -60 }, armR: { x: 60, y: -60 }, face: { eyes: { ly: -.6, lid: .2 }, brows: 'up', mouth: { type: 'smile', teeth: 0 } }, ears: { L: -.05, R: .1 } }],
    ['wand like a baton', R, { yaw: 25, sy: 1.08, armL: { x: -70, y: -120, hand: 'open', side: 1 }, armR: { x: 90, y: -250, hand: 'grab', side: -1 }, hold: { armR: (e) => wand(e[0] + 4, e[1] - 4, -1.3, 118, .8) }, face: { eyes: { lid: .4, lx: .6 }, browL: 'flat', browR: 'up', mouth: { type: 'grin' } }, ears: { L: -.3, R: .4, bendR: .9 } }],
    ['bow: "Thank you!"', R, { yaw: 30, bend: .75, head: { tilt: .2, dy: 0 }, armL: { x: -20, y: -80, hand: 'open', side: 1 }, armR: { x: 100, y: -190, hand: 'open', side: -1 }, face: { eyes: { type: 'happy' }, brows: 'up', mouth: { type: 'smile' } }, ears: { L: -.6, R: .3, bendL: -.6 } }],
    ['looks at his paws', MB, { yaw: 10, head: { tilt: .3, dy: 8 }, armL: { x: -40, y: -140, hand: 'open', side: 1 }, armR: { x: 50, y: -150, hand: 'open', side: -1 }, face: { eyes: { ly: .8 }, brows: 'up', mouth: { type: 'o' } }, ears: { L: -.2, R: .2 } }],
    ['indignant stomp', MB, { yaw: -20, sy: .9, sx: 1.08, armL: { x: -70, y: -40, hand: 'fist', side: 1 }, armR: { x: 70, y: -40, hand: 'fist', side: -1 }, legR: { x: 36, y: -24, ang: -.3 }, face: { eyes: { lid: .38 }, brows: 'angry', mouth: { type: 'frown' } }, ears: { L: -.5, R: .5, bendL: -.5, bendR: .5 } }],
  ];
  rp.forEach(([lab, sp, p], i) => { const x = 200 + i * 370, y = p.y || 965; drawToon({ x, k: .9, ...p, y }, sp); label(g, k, x, 1000, lab, 16); });
}
