// tests.js — rig tests (?mode=test&id=walk|wand|hat|morph): the hardest moves, animated with the real rig, on twos
import * as T from './toon.js';
import { P } from './kit.js';
import { drawToon, MAGICIAN, RABBIT, MAGIBUNNY, mixSpec, wand, topHat } from './rig.js';
import { BEAT, twos, key, strut, springOut, E } from './anim.js';
import { clamp, lerp, TAU } from '/core/lib.js';

export const DURS = { walk: 6, wand: 3.2, hat: 5, morph: 4.4 };
const FLOOR = 900;
function stage(g, CW, CH, title, t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#8F9494'; g.fillRect(0, 0, CW, CH);
  g.fillStyle = '#727777'; g.fillRect(0, FLOOR, CW, CH - FLOOR);
  g.strokeStyle = '#2A2D2E'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, FLOOR); g.lineTo(CW, FLOOR); g.stroke();
  for (let x = 0; x < CW; x += 120) { g.strokeStyle = 'rgba(30,32,33,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, FLOOR); g.lineTo(x - 60, CH); g.stroke(); }
  g.fillStyle = '#EDEFEF'; g.font = '30px Limelight'; g.textAlign = 'left'; g.fillText(title, 40, 60);
  g.font = '22px "IM Fell English SC"'; g.fillText(`t = ${t.toFixed(2)} s   ·   beat ${Math.floor(t / BEAT) + 1}   ·   characters on twos (15 drawings/s), camera on ones`, 40, 96);
}
const loc = (wx, px, k) => (wx - px) / k;   // world x → character-local x

export function test(id, g, CW, CH, t) {
  const tc = twos(t);   // character time
  T.frame(tc, { amp: 1 }); T.S.lw = 6;
  if (id === 'walk') return walk(g, CW, CH, t, tc);
  if (id === 'wand') return wandTest(g, CW, CH, t, tc);
  if (id === 'hat') return hatTest(g, CW, CH, t, tc);
  if (id === 'morph') return morphTest(g, CW, CH, t, tc);
}

// —— strut in, anticipation, bow, bow-tie "boing" ——
function walk(g, CW, CH, t, tc) {
  stage(g, CW, CH, 'RIG TEST 1 — strut (foot lock), anticipation, bow, bow-tie spring', t);
  const k = .9, tStop = 2.4, st = strut(Math.min(tc, tStop), { x0: 260, v: 230, lift: 64, bob: 14 });
  const stopX = st.x, walking = tc < tStop;
  let p = { yaw: 40, face: { eyes: { lx: .4 }, brows: 'up', mouth: { type: 'grin' } } };
  const baseFeet = { A: st.A, B: st.B };
  if (walking) {
    const sw = st.swing;
    Object.assign(p, { x: st.x, y: FLOOR, hop: -st.bob * -1, sy: 1 - .06 * st.contact, sx: 1 + .04 * st.contact, bend: .12, lean: 0,
      legL: { x: loc(baseFeet.A.x, st.x, k), y: baseFeet.A.y, ang: baseFeet.A.ang, dir: 1 }, legR: { x: loc(baseFeet.B.x, st.x, k), y: baseFeet.B.y, ang: baseFeet.B.ang, dir: 1 },
      armL: { x: -70 + sw * 90, y: -220 - Math.abs(sw) * 20, hand: 'open', side: 1 }, armR: { x: 90 - sw * 90, y: -230 - Math.abs(sw) * 30, hand: 'open', side: -1 },
      tails: .5 + .25 * Math.abs(sw), head: { tilt: -.05 + sw * .04 } });
    p.hop = -st.bob;   // bob up at the passing position
  } else {
    const u = tc - tStop;
    // feet settle together at the stop, then stay planted (no sliding)
    const fA = baseFeet.A.planted ? baseFeet.A.x : stopX - 30, fB = baseFeet.B.planted ? baseFeet.B.x : stopX + 30;
    const feetL = loc(Math.min(fA, fB), stopX, k), feetR = loc(Math.max(fA, fB), stopX, k);
    const body = key(u, [[0, { sy: 1, sx: 1, bend: .12, yaw: 40 }], [.35, { sy: .84, sx: 1.12, bend: -.12, yaw: 20 }, 'o'], [.55, { sy: .84, sx: 1.12, bend: -.12, yaw: 20 }, 'hold'],
      [.75, { sy: 1.05, sx: .96, bend: 1.05, yaw: 25 }, 'snap'], [1.15, { sy: .98, sx: 1, bend: 1.0, yaw: 25 }], [1.5, { sy: 1.03, sx: .98, bend: -.08, yaw: 15 }, 'back'], [1.8, { sy: 1, sx: 1, bend: 0, yaw: 15 }]]);
    const tug = key(u, [[1.8, 0], [2.2, 1, 'io'], [2.32, 1], [2.36, 0, 'i']]), boing = Math.max(0, u - 2.36);
    const handR = key(u, [[0, [110, -250]], [.35, [170, -170]], [.75, [-60, -150]], [1.15, [-50, -150]], [1.5, [150, -300]], [1.9, [55, -330]], [2.2, [95, -330]], [2.36, [70, -320]], [2.8, [140, -230]]]);
    const handL = key(u, [[0, [-90, -220]], [.35, [-170, -170]], [.75, [200, -330]], [1.15, [210, -340]], [1.5, [-140, -220]], [2.6, [-120, -210]]]);
    Object.assign(p, body, { x: stopX, y: FLOOR, tails: key(u, [[.55, .2], [.8, 1.3, 'o'], [1.2, .8], [1.55, -.3, 'o'], [1.9, 0, 'io']]),
      legL: { x: feetL, y: 0, dir: 1 }, legR: { x: feetR, y: 0, dir: 1 },
      armL: { x: handL[0], y: handL[1], hand: 'open', side: 1 }, armR: { x: handR[0], y: handR[1], hand: u > 1.8 && u < 2.36 ? 'grab' : 'open', side: -1 },
      bowS: 1 + tug * .45 + (boing > 0 ? .25 * Math.exp(-boing * 5) * Math.cos(boing * 34) : 0), bowRot: boing > 0 ? .3 * Math.exp(-boing * 5) * Math.sin(boing * 30) : tug * .1,
      head: { tilt: key(u, [[.75, 0], [1.15, .2], [1.5, -.05]]), sy: 1 + (boing > 0 ? .05 * Math.exp(-boing * 6) * Math.sin(boing * 30) : 0) },
      face: u < .55 ? { eyes: { lid: .35 }, brows: 'up', mouth: { type: 'smile' } } : u < 1.4 ? { eyes: { type: 'shut' }, brows: 'up', mouth: { type: 'smile' } } : u < 2.36 ? { eyes: { lx: .5, ly: .2 }, brows: 'up', mouth: { type: 'grin' } } : { eyes: { type: boing < .4 ? 'wide' : 'open', lid: boing > .9 ? .45 : 0, lx: .3 }, browL: 'flat', browR: 'up', mouth: { type: boing < .4 ? 'o' : 'smile' } } });
  }
  drawToon(p, MAGICIAN);
  // foot-lock trace: the planted foot positions, so a slide would show as a smear of marks
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(200,40,40,.8)';
  for (let n = 0; n < Math.floor(tStop / BEAT); n++) { const x = 260 + 230 * (n + .5) * BEAT; g.fillRect(x - 2, FLOOR + 8, 4, 10); }
}

// —— wand twirl through the fingers, with smear frames ——
function wandTest(g, CW, CH, t, tc) {
  stage(g, CW, CH, 'RIG TEST 2 — wand twirl: anticipation, smear frames, follow-through, line delivery', t);
  const x = 900, k = 1.05;
  const spin = key(tc, [[0, 0], [.4, -.6, 'o'], [.55, -.6, 'hold'], [1.45, TAU * 3.2, 'io'], [1.75, TAU * 3.25, 'o']]);   // anticipation backswing, 3 turns, settle
  const spinPrev = key(Math.max(0, tc - 1 / 15), [[0, 0], [.4, -.6, 'o'], [.55, -.6, 'hold'], [1.45, TAU * 3.2, 'io'], [1.75, TAU * 3.25, 'o']]);
  const point = key(tc, [[1.75, 0], [2.05, 1, 'back']]);
  const hand = [lerp(150, 240, point), lerp(-300, -330, point)];
  const mouthT = tc > 1.9 ? ['open', 'o', 'grin', 'open'][Math.floor(tc * 7.5) % 4] : 'grin';
  drawToon({ x, y: FLOOR, k, yaw: 25, sy: 1 + .03 * Math.sin(tc * 8), bend: key(tc, [[0, 0], [.4, -.08], [1.4, .05], [2.05, .1, 'back']]),
    armL: { x: key(tc, [[0, -140], [2.05, -230, 'back']]), y: key(tc, [[0, -220], [2.05, -470, 'back']]), hand: 'open', side: 1 },
    armR: { x: hand[0], y: hand[1], hand: 'grab', side: -1 }, legL: { x: -60, y: 0, dir: 1 }, legR: { x: 50, y: 0, dir: 1 },
    hold: { armR: (e) => {
      const ang = -1.2 + spin, dv = Math.abs(spin - spinPrev);
      if (dv > .8) { // smear: ghost wands along the arc + speed arcs (only on fast drawings)
        for (let i = 1; i <= 3; i++) { g.globalAlpha = .28 / i; wand(e[0] + 8, e[1] - 4, ang - dv * i / 3.2, 118); g.globalAlpha = 1; }
        T.stroke(T.arc(e[0] + 8, e[1] - 4, 66, 66, ang - dv, ang, 14), 4, { line: P.ink }); T.stroke(T.arc(e[0] + 8, e[1] - 4, 40, 40, ang - dv * .8, ang, 10), 3, { line: P.ink });
      }
      wand(e[0] + 8, e[1] - 4, ang, 118);
    } },
    tails: .2, face: { eyes: { lx: tc < 1.6 ? .6 : 0, ly: tc < 1.6 ? -.3 : -.5 }, brows: 'up', mouth: { type: mouthT, open: .7 } } }, MAGICIAN);
}

// —— the hat gag: ears rise, the grab, the duck, the overbalance ——
function hatTest(g, CW, CH, t, tc) {
  stage(g, CW, CH, 'RIG TEST 3 — ears rise · grab · duck · overbalance (hose stretch marked) · pop out', t);
  const hx = 1120, hy = FLOOR - 150;   // hat opening (crown down on a table)
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#4A4E4F'; g.fillRect(hx - 160, hy + 118, 320, 26); g.fillRect(hx - 12, hy + 144, 24, FLOOR - hy - 144);
  const earsUp = key(tc, [[0, 0], [.4, 0], [1.6, 1, 'io'], [1.9, 1], [2.0, -.2, 'snap'], [2.3, -.2], [3.6, -.2], [3.9, .6, 'back'], [4.4, .55]]);
  const lean = key(tc, [[0, 0], [1.1, .35], [1.9, .45], [2.1, .85, 'snap'], [2.5, 1.45, 'o'], [3.2, 1.45], [3.55, .1, 'back'], [3.9, 0]]);
  const legKick = key(tc, [[2.2, 0], [2.5, 1, 'o'], [3.2, 1], [3.5, 0, 'io']]);
  const daze = tc > 3.5;
  // the hat's dark inside first
  topHat(hx, hy, 0, 1, { upside: true, inside: true });
  // rabbit, clipped to the hat opening and above (it lives inside the hat)
  if (earsUp > -.15) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(0, 0, CW, hy + 2); g.ellipse(hx, hy, 46, 10, 0, 0, Math.PI); g.clip();
    const ry = hy + 250 - earsUp * 140;
    drawToon({ x: hx, y: ry, k: .8, yaw: tc > 3.6 ? 20 : 0, armL: { x: -40, y: -60 }, armR: { x: 40, y: -60 }, ears: { L: -.08 + (earsUp < 0 ? -.4 : 0), R: .1, bendR: earsUp < .2 ? .7 : 0 },
      face: tc > 3.6 ? { eyes: { lid: .45, lx: -.7 }, browL: 'up', browR: 'flat', mouth: { type: 'grin' } } : { eyes: { ly: -.6 }, brows: 'up', mouth: { type: 'smile', teeth: 0 } } }, RABBIT);
    g.restore();
  }
  // magician: reaches in, grabs, overbalances (legs kick up, arms stretch into the hat)
  const mx = 760, k = .92, armIn = key(tc, [[0, 0], [.6, 1, 'io']]);
  const handTgt = [loc(hx - 8, mx, k), loc(hy + 10, FLOOR, k) - armIn * 10];
  drawToon({ x: mx, y: FLOOR, k, yaw: 60, bend: lean, sy: 1 + .04 * legKick,
    armR: { x: lerp(160, handTgt[0], armIn), y: lerp(-260, handTgt[1] + (tc > 2.1 && tc < 3.3 ? 120 : 0), armIn), hand: tc > 1.85 && tc < 2.1 ? 'grab' : 'open', side: -1, stretch: tc > 2.1 && tc < 3.4 },
    armL: { x: lerp(-90, handTgt[0] - 40, legKick), y: lerp(-230, handTgt[1] + 90, legKick), hand: 'open', side: 1, stretch: legKick > .1 },
    legL: { x: lerp(-40, -150, legKick), y: lerp(0, -130 - 40 * Math.sin(tc * 30), legKick), ang: legKick * 1.1, dir: 1 },
    legR: { x: lerp(40, -60, legKick), y: lerp(0, -90 - 40 * Math.cos(tc * 30), legKick * .8), ang: legKick * .8, dir: 1 },
    tails: lean * .9, head: { tilt: daze ? Math.sin(tc * 9) * .12 : 0 },
    face: tc < 1.6 ? { eyes: { lx: .6, ly: .3 }, brows: 'up', mouth: { type: 'grin' } } : tc < 2.0 ? { eyes: { type: 'wide', lx: .6 }, brows: 'up', mouth: { type: 'o' } } : tc < 3.5 ? { eyes: { type: 'wide' }, brows: 'sad', mouth: { type: 'scream' } } : { eyes: { type: 'shut' }, brows: 'sad', mouth: { type: 'wavy', open: .4 } } }, MAGICIAN);
  topHat(hx, hy, 0, 1, { upside: true, walls: true });
  if (daze) for (let i = 0; i < 3; i++) { const a = tc * 6 + i * TAU / 3; T.stroke(T.ell(760 + Math.cos(a) * 70, 380 + Math.sin(a) * 18, 9, 9), 4); }
}

// —— the transformation: one rig, continuous ——
function morphTest(g, CW, CH, t, tc) {
  stage(g, CW, CH, 'RIG TEST 4 — transformation: magician → rabbit, one continuous rig (no cut, no swap)', t);
  const u = key(tc, [[0, 0], [.5, 0], [.8, .12, 'o'], [1.0, .1], [2.4, 1, 'io'], [4.4, 1]]);
  const sp = mixSpec(MAGICIAN, MAGIBUNNY, u), x = 960, kk = 1.25;
  const squash = key(tc, [[.5, 1], [.7, .82, 'o'], [.85, 1.12, 'snap'], [1.0, 1]]);
  const look = tc > 2.6;
  drawToon({ x, y: FLOOR, k: kk, yaw: look ? 10 : 20, sy: squash * (1 + .04 * Math.sin(tc * 40) * (u > .05 && u < .95 ? 1 : 0)), sx: 1 / Math.sqrt(squash), earGrow: clamp(u * 1.4 - .2, 0, 1),
    armL: look ? { x: -40 * (1 - u * .4), y: sp.arm.y - 10, hand: 'open', side: 1 } : { x: -sp.arm.x - sp.arm.len * .3, y: sp.arm.y + sp.arm.len * .85, hand: 'open', side: 1 },
    armR: look ? { x: 50, y: sp.arm.y - 20, hand: 'open', side: -1 } : { x: sp.arm.x + sp.arm.len * .3, y: sp.arm.y + sp.arm.len * .85, hand: 'open', side: -1 },
    legL: { x: -sp.leg.x - 12, y: 0 }, legR: { x: sp.leg.x + 12, y: 0 }, head: { tilt: look ? .3 : 0, dy: look ? 6 : 0 },
    face: u < .1 ? { eyes: { type: 'wide' }, brows: 'sad', mouth: { type: 'scream' } } : u < .95 ? { eyes: { type: 'wide' }, brows: 'up', mouth: { type: 'o' } } : look ? { eyes: { ly: .9, lid: tc > 3.6 && tc < 3.75 ? 1 : 0 }, brows: 'up', mouth: { type: 'o', open: .6 } } : { eyes: {}, brows: 'up', mouth: { type: 'flat' } } }, sp);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#EDEFEF'; g.font = '22px "IM Fell English SC"'; g.fillText(`morph u = ${u.toFixed(2)}`, 40, 130);
}
