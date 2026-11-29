// sheet.js — character sheets (index.html?mode=sheet&who=official|assistant): poses, hands, expressions, rig joints
import { makeOfficial, makeAssistant, EXPR } from './characters.js';
import { drawHand } from '../engine/paperRig.js';
export async function sheet(cv, who) {
  await document.fonts.load('600 40px "Barlow Condensed"'); await document.fonts.load('400 40px "Lilita One"');
  const g = cv.getContext('2d'); g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 1080, 1920);
  const ch = who === 'assistant' ? makeAssistant() : makeOfficial(); const S = ch.spec;
  g.fillStyle = '#2a211b'; g.font = '400 64px "Lilita One"'; g.fillText(who === 'assistant' ? 'THE ASSISTANT' : 'THE OFFICIAL', 50, 90);
  g.font = '600 28px "Barlow Condensed"'; g.fillStyle = '#5a4a3c';
  g.fillText('EP001 · original · code-drawn cut paper (no image generator here) · rig + 2-bone IK', 50, 130);
  const poses = [
    { label: 'rest', pose: { expr: EXPR.neutral } },
    { label: 'reach + grip', pose: { lean: .08, expr: EXPR.curious, arms: { near: { hand: [S.shW * .5 + 200, -S.torsoH + 120], pose: 'grip' } } } },
    { label: 'point', pose: { expr: EXPR.confident, head: { rot: -.08, turn: .3 }, arms: { near: { hand: [S.shW * .5 + 250, -S.torsoH - 10], pose: 'point' }, far: { hand: [-S.shW * .5 - 10, -60], pose: 'fist' } } } },
    { label: 'walk', pose: { lean: .05, legs: { far: { foot: [-70, S.legL1 + S.legL2 - 20] }, near: { foot: [90, S.legL1 + S.legL2 - 30] } }, arms: { far: { hand: [-S.shW / 2 + 60, -S.torsoH + 260] }, near: { hand: [S.shW / 2 - 50, -S.torsoH + 255] } }, expr: EXPR.neutral } },
  ];
  const sc = .36;
  poses.forEach((q, i) => {
    const c = ch.draw(q.pose); const x = 20 + i * 262, y = 170;
    g.drawImage(ch.shadow, x + 10, y + 12, S.w * sc, S.h * sc); g.drawImage(c, x, y, S.w * sc, S.h * sc);
    g.fillStyle = '#2a211b'; g.font = '600 26px "Barlow Condensed"'; g.fillText(q.label.toUpperCase(), x + 30, y + S.h * sc + 8);
  });
  // expressions: head crops
  const names = Object.keys(EXPR); g.font = '600 24px "Barlow Condensed"';
  names.forEach((n, i) => {
    const c = ch.draw({ expr: EXPR[n], head: { turn: (i % 3 - 1) * .3 } }); const J = ch.joints(); const [hx, hy] = J.toC(J.J.head);
    const x = 40 + (i % 4) * 255, y = 760 + Math.floor(i / 4) * 330, s = .62, cw = 380;
    g.save(); g.beginPath(); g.roundRect(x, y, 235, 290, 14); g.fillStyle = '#f7f0e0'; g.fill(); g.clip();
    g.drawImage(c, hx - cw / 2, hy - cw * .55, cw, cw * 1.05, x + 2, y + 6, cw * s, cw * 1.05 * s); g.restore();
    g.fillStyle = '#2a211b'; g.fillText(n.toUpperCase(), x + 12, y + 284);
  });
  // blink + mouth chart
  ['blink', 'open .3', 'open .7', 'round'].forEach((n, i) => {
    const ex = n === 'blink' ? { ...EXPR.neutral, blink: 1 } : n === 'round' ? { mouth: { open: .6, round: 1 } } : { mouth: { open: +n.split(' ')[1], smile: .2 } };
    const c = ch.draw({ expr: ex }); const J = ch.joints(); const [hx, hy] = J.toC(J.J.head); const x = 40 + i * 255, y = 1440, cw = 380, s = .5;
    g.save(); g.beginPath(); g.roundRect(x, y, 235, 210, 14); g.fillStyle = '#f7f0e0'; g.fill(); g.clip();
    g.drawImage(c, hx - cw / 2, hy - cw * .3, cw, cw * .8, x + 22, y + 4, cw * s, cw * .8 * s); g.restore();
    g.fillStyle = '#2a211b'; g.fillText(n.toUpperCase(), x + 12, y + 204);
  });
  // hands: the one hand, 5 poses
  ['open', 'grip', 'point', 'flat', 'fist'].forEach((n, i) => {
    const x = 90 + i * 200, y = 1760; drawHand(g, x, y, -Math.PI / 2, 1.5, n, S.skin, S.skinShade); g.fillText(n.toUpperCase(), x - 30, y + 80);
  });
  g.font = '600 22px "Barlow Condensed"'; g.fillStyle = '#7a6a5a';
  g.fillText(`IK clamps logged while drawing this sheet: ${ch.QA.clamps.length}`, 640, 1890);
}
