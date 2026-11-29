// characters.js — EP001's two original characters (imaginary, representative; no real person, no real quotes).
// THE OFFICIAL: a confident, theatrical administrator of the boom years — broad pear silhouette, slicked hair with grey
//   temples, big brows, teal suit, mustard tie. THE ASSISTANT: cautious, curious, quick — tall and slim, hair in a bun
//   with a pencil, round glasses, coral blouse, navy skirt. Natural skin tones and ordinary features: the comedy comes
//   from decisions and reactions, never from how a people looks.
import { INK, makeCharacter } from '../engine/paperRig.js';
const TAU = Math.PI * 2;
function inked(ctx, fill, lw = 5) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
function crescent(ctx, col, alpha = .35) { ctx.save(); ctx.clip(); ctx.globalAlpha = alpha; ctx.fillStyle = col; ctx.translate(-26, 18); ctx.fill(); ctx.restore(); }

export const OFFICIAL = {
  name: 'official', w: 760, h: 1320, hipY: 900, card: '#f3ead6',
  skin: '#a86f4c', skinShade: '#7e4d33', torsoH: 320, shW: 250, shDrop: 34, hipW: 150,
  armL1: 150, armL2: 140, armW: 58, handS: 1.25, legL1: 190, legL2: 180, legW: 62, shoeL: 70,
  neckH: 40, neckW: 64, headR: 150,
  sleeve: '#1f5560', sleeveFar: '#17434c', sleeveShade: 'rgba(0,0,0,.18)', cuff: '#f6f1e4',
  leg: '#1c4b55', legFar: '#153a42', shoe: '#3b2a20', shoeFar: '#2c1f18',
  P: { eyeX: 54, eyeY: -14, eyeW: 31, eyeH: 36, browGap: 12, browW: 66, browT: 16, mouthW: 112, mouthY: 76, mouthH: 56 },
  C: { iris: '#5b3a22', lid: '#a86f4c', brow: '#1d1714' },
  drawTorso(ctx, p) {
    const H = this.torsoH;
    // jacket body: pear shape (wide belly, narrower shoulders)
    ctx.beginPath();
    ctx.moveTo(-118, -H + 30); ctx.quadraticCurveTo(0, -H - 12, 118, -H + 30);
    ctx.quadraticCurveTo(160, -H * .45, 150, -40); ctx.quadraticCurveTo(140, 22, 0, 26);
    ctx.quadraticCurveTo(-140, 22, -150, -40); ctx.quadraticCurveTo(-160, -H * .45, -118, -H + 30); ctx.closePath();
    inked(ctx, '#1f5560'); crescent(ctx, '#0d2d33', .45);
    // shirt V, tie, lapels, buttons
    ctx.beginPath(); ctx.moveTo(-40, -H + 6); ctx.lineTo(0, -H * .45); ctx.lineTo(40, -H + 6); ctx.closePath(); inked(ctx, '#f6f1e4', 4);
    ctx.beginPath(); ctx.moveTo(-12, -H + 12); ctx.lineTo(12, -H + 12); ctx.lineTo(18, -H * .5); ctx.lineTo(0, -H * .43); ctx.lineTo(-18, -H * .5); ctx.closePath(); inked(ctx, '#e0a92e', 4);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 40, -H + 6); ctx.lineTo(s * 70, -H + 40); ctx.lineTo(s * 30, -H * .5); ctx.lineTo(s * 4, -H * .42); ctx.closePath(); inked(ctx, '#2a6f7c', 4); }
    for (const y of [-H * .34, -H * .18]) { ctx.beginPath(); ctx.arc(14, y, 7, 0, TAU); inked(ctx, '#e3b84a', 3); }
    // pocket square
    ctx.beginPath(); ctx.moveTo(66, -H * .62); ctx.lineTo(96, -H * .64); ctx.lineTo(92, -H * .54); ctx.lineTo(70, -H * .53); ctx.closePath(); inked(ctx, '#e0a92e', 3);
  },
  drawHead(ctx, p, t, drawFace) {
    const e = p.expr || {}, turn = (p.head || {}).turn || 0;
    // ears
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 146 - turn * 10, 0, 22, 32, 0, 0, TAU); inked(ctx, this.skin); }
    // head: rounded square
    ctx.beginPath(); ctx.roundRect(-145, -150, 290, 290, [120, 120, 130, 130]); inked(ctx, this.skin, 6); crescent(ctx, this.skinShade, .35);
    // hair: slicked back with grey temples
    ctx.beginPath(); ctx.moveTo(-146, -30); ctx.quadraticCurveTo(-160, -170, 0, -168); ctx.quadraticCurveTo(150, -170, 146, -30);
    ctx.quadraticCurveTo(130, -100, 40 + turn * 10, -112); ctx.quadraticCurveTo(-40, -122, -110, -92); ctx.quadraticCurveTo(-132, -70, -146, -30); ctx.closePath();
    inked(ctx, '#1f1a18', 5);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 146, -30); ctx.quadraticCurveTo(s * 150, -70, s * 128, -92); ctx.lineTo(s * 136, -40); ctx.closePath(); ctx.fillStyle = '#9b958c'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-60, -140); ctx.quadraticCurveTo(10, -150, 90, -128); ctx.lineWidth = 4; ctx.strokeStyle = '#4a423d'; ctx.stroke();
    drawFace(ctx, this.P, { ...e, turn }, this.C);
    // nose: broad and round, drawn after the eyes so it sits on the face
    ctx.beginPath(); ctx.ellipse(turn * 14, 26, 26, 22, 0, 0, TAU); inked(ctx, '#b67b56', 5);
    ctx.beginPath(); ctx.ellipse(turn * 14 - 10, 34, 5, 4, 0, 0, TAU); ctx.fillStyle = '#5a3524'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(turn * 14 + 10, 34, 5, 4, 0, 0, TAU); ctx.fill();
    // cheeks
    ctx.globalAlpha = .25; ctx.fillStyle = '#d0533e'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 92 + turn * 10, 52, 22, 13, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  },
};

export const ASSISTANT = {
  name: 'assistant', w: 640, h: 1400, hipY: 900, card: '#f3ead6',
  skin: '#8c5a3d', skinShade: '#653e28', torsoH: 300, shW: 168, shDrop: 30, hipW: 96,
  armL1: 140, armL2: 132, armW: 44, handS: 1.0, legL1: 205, legL2: 195, legW: 44, shoeL: 54,
  neckH: 46, neckW: 44, headR: 140,
  sleeve: '#e0735a', sleeveFar: '#bf5c46', sleeveShade: 'rgba(0,0,0,.15)', cuff: null,
  leg: '#8c5a3d', legFar: '#744a31', shoe: '#26335a', shoeFar: '#1c274a',
  P: { eyeX: 46, eyeY: -2, eyeW: 28, eyeH: 34, browGap: 20, browW: 54, browT: 11, mouthW: 78, mouthY: 74, mouthH: 46 },
  C: { iris: '#3d2a1c', lid: '#8c5a3d', brow: '#1a1412' },
  drawTorso(ctx, p) {
    const H = this.torsoH;
    // skirt (below the hips, the legs come out under it)
    ctx.beginPath(); ctx.moveTo(-70, -10); ctx.lineTo(70, -10); ctx.lineTo(104, 210); ctx.quadraticCurveTo(0, 224, -104, 210); ctx.closePath(); inked(ctx, '#26335a'); crescent(ctx, '#141c38', .4);
    // blouse
    ctx.beginPath(); ctx.moveTo(-78, -H + 26); ctx.quadraticCurveTo(0, -H - 8, 78, -H + 26); ctx.quadraticCurveTo(92, -H * .5, 70, -6); ctx.lineTo(-70, -6); ctx.quadraticCurveTo(-92, -H * .5, -78, -H + 26); ctx.closePath();
    inked(ctx, '#e0735a'); crescent(ctx, '#a8432f', .4);
    ctx.beginPath(); ctx.moveTo(-30, -H + 4); ctx.quadraticCurveTo(0, -H + 46, 30, -H + 4); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // belt + lanyard badge
    ctx.beginPath(); ctx.rect(-72, -22, 144, 18); inked(ctx, '#3a2a20', 4);
    ctx.beginPath(); ctx.moveTo(-26, -H + 14); ctx.lineTo(0, -H * .48); ctx.lineTo(26, -H + 14); ctx.lineWidth = 4; ctx.strokeStyle = '#2a6f7c'; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-16, -H * .48, 32, 40, 4); inked(ctx, '#f6f1e4', 3);
  },
  drawHead(ctx, p, t, drawFace) {
    const e = p.expr || {}, turn = (p.head || {}).turn || 0;
    // bun + pencil behind the head
    ctx.beginPath(); ctx.arc(10 + turn * 8, -150, 58, 0, TAU); inked(ctx, '#1b1512');
    ctx.save(); ctx.translate(10 + turn * 8, -160); ctx.rotate(-.5);
    ctx.beginPath(); ctx.rect(-95, -9, 170, 18); inked(ctx, '#f0c23a', 4); ctx.beginPath(); ctx.moveTo(75, -9); ctx.lineTo(102, 0); ctx.lineTo(75, 9); ctx.closePath(); inked(ctx, '#e8d5b0', 4);
    ctx.beginPath(); ctx.rect(-95, -9, 18, 18); inked(ctx, '#e98fa0', 4); ctx.restore();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 132 - turn * 10, 10, 18, 27, 0, 0, TAU); inked(ctx, this.skin); }
    ctx.beginPath(); ctx.ellipse(0, 0, 134, 146, 0, 0, TAU); inked(ctx, this.skin, 6); crescent(ctx, this.skinShade, .3);
    // hair: swept into the bun, a side part
    ctx.beginPath(); ctx.moveTo(-136, 10); ctx.quadraticCurveTo(-150, -150, 10, -150); ctx.quadraticCurveTo(150, -150, 136, 10);
    ctx.quadraticCurveTo(120, -80, 30 + turn * 10, -96); ctx.quadraticCurveTo(-40, -70, -100, -80); ctx.quadraticCurveTo(-130, -40, -136, 10); ctx.closePath();
    inked(ctx, '#1b1512', 5);
    drawFace(ctx, this.P, { ...e, turn }, this.C);
    // nose
    ctx.beginPath(); ctx.moveTo(turn * 14 - 4, 6); ctx.quadraticCurveTo(turn * 14 + 18, 34, turn * 14 - 2, 40); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // round glasses (over the eyes)
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 46 + turn * 10, -2, 40, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = '#2b2b33'; ctx.stroke(); ctx.globalAlpha = .1; ctx.fillStyle = '#bfe3ff'; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.beginPath(); ctx.moveTo(-8 + turn * 10, -6); ctx.quadraticCurveTo(turn * 10, -14, 8 + turn * 10, -6); ctx.lineWidth = 5; ctx.stroke();
    ctx.globalAlpha = .22; ctx.fillStyle = '#d0533e'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 82 + turn * 10, 58, 18, 11, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  },
};
export const makeOfficial = () => makeCharacter(OFFICIAL);
export const makeAssistant = () => makeCharacter(ASSISTANT);
// expression library (shared names → poses for brows/eyes/mouth)
export const EXPR = {
  neutral: { brow: { a: 0, y: 0 }, mouth: { open: 0, smile: .2 } },
  confident: { browL: { a: .1, y: 6 }, browR: { a: -.25, y: 16 }, mouth: { open: .15, smile: 1 }, lid: .2 },
  curious: { browL: { a: -.1, y: 18 }, browR: { a: .05, y: 6 }, mouth: { open: .1, smile: .1, round: .5 } },
  worried: { brow: { a: -.35, y: 12 }, mouth: { open: .05, smile: -.6 } },
  surprised: { brow: { a: -.05, y: 26, arch: 1 }, mouth: { open: .5, smile: 0, round: 1 }, lid: 0 },
  delighted: { brow: { a: -.1, y: 18 }, mouth: { open: .35, smile: 1 }, lowLid: .25 },
  deadpan: { brow: { a: .05, y: -2 }, mouth: { open: 0, smile: -.15 }, lid: .42 },
  nervous: { brow: { a: -.4, y: 14 }, mouth: { open: .08, smile: -.3 }, lid: .1 },
};
