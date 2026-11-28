// story.js — the single source of truth: tempo grid, shots, lines, subtitle cards, key moments, music stops
export const BPM = 150, BEAT = 60 / BPM, BAR = 4 * BEAT;   // 0.4 s / 1.6 s; a beat = 12 frames at 30 fps
export const DUR = 30;
export const SHOTS = [   // [t0, t1, id]
  [0.0, 4.0, 'S1'], [4.0, 9.2, 'S2'], [9.2, 14.4, 'S3'], [14.4, 16.0, 'S4a'], [16.0, 18.0, 'S4b'], [18.0, 20.0, 'S4c'],
  [20.0, 25.2, 'S5'], [25.2, 30.0, 'S6'],
];
export const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];
// voice lines: when each starts (the take's length comes from voices/dur.json)
export const LINES = [
  { id: 'mag_L1', who: 'MAGICIAN', t: 5.85, text: 'Ladies and gentlemen... prepare to be amazed!' },
  { id: 'mag_L2', who: 'MAGICIAN', t: 16.4, text: "Wait! Don't touch that!" },
  { id: 'rab_L3', who: 'RABBIT', t: 26.5, text: 'Thank you!' },
];
// key moments (seconds) — the picture, the score and the foley all read these
export const K = {
  curtain: [0.0, 1.6], walkIn: [0.4, 2.4], crouch: 2.4, bow: 2.8, up: 3.2, tie: 3.3, applause1: [3.0, 4.2],
  hatOff: 4.4, showHat: [4.8, 5.4], taps: [5.0, 5.2], hatDown: 5.6, twirl: [6.2, 8.2], point: 8.8,
  handIn: 9.6, earsUp: [9.8, 10.9], stop1: 11.0, grab: 11.2, duck: 11.2, dive: [11.4, 12.0], windmill: [12.0, 13.4], popOut: 13.6,
  rabbitUp: 14.5, snatch: 14.9, baton: [15.2, 16.0], scare: 16.0, zap: 18.4, smoke: [18.5, 20.4],
  morph: [19.4, 21.9], stop2: 22.0, paws: [22.4, 25.0], hop: 25.6, hatOn: 26.1, bow3: 26.4, applause2: [27.2, 29.6], stomp: [27.6, 28.4, 29.6],
  iris: [29.0, 30.0],
};
// music stops (hard silence, tails included)
export const STOPS = [[11.0, 11.2], [22.0, 22.8]];
// subtitle cards [t0, t1, text] — held ≥ max(1.8 s, speech + 0.6 s)
export const SUBS = [
  [5.8, 9.8, 'Ladies and gentlemen... prepare to be amazed!'],
  [16.35, 18.85, "Wait! Don't touch that!"],
  [26.4, 28.4, 'Thank you!'],
];
