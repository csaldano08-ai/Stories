// common.js — shared pieces for the three parts: line timing from the real takes, pose presets, the playground's
// tested stand-up/turn/despair choreography (re-timed), and the sampler that turns channels into a frame state.
import { PG_KEYS, PG_FACE, PG_GAZE } from '../shared/animation/playground.js';
import { poseAt, trk, exprAt, mixFace } from '../shared/animation/timeline.js';
import { face as exprFace } from '../shared/animation/face.js';
import { BODY } from '../shared/animation/rig.js';

export const TEXT = {
  P1_01: 'Questo è Matteo. Ventidue anni, campione del mondo di stare seduto.', P1_02: 'Dorme poco, si lava ancora meno, e perde a qualsiasi gioco online da tre anni.',
  P1_03: "Ma da un mese, nella sua vita, c'è Sofia.", P1_04: 'Si scrivono ogni sera. E Sofia gli chiede sempre la stessa cosa: una foto.',
  P1_05: 'Il problema? Le foto che Matteo le manda sono di quattro anni fa.', P1_06: 'Diciamo che, da allora, sono cambiate un paio di cose.',
  P1_07: 'Poi, stasera, arriva questo messaggio.', P1_08: 'Quindici giorni. Quindici giorni per diventare il ragazzo delle foto.',
  P2_01: 'Giorno uno. Matteo decide di guardare in faccia la realtà.', P2_02: 'Prova a tirare in dentro la pancia.', P2_03: 'La realtà, però, non collabora.',
  P2_04: 'Controllo olfattivo: la felpa è al quarto giorno consecutivo.', P2_05: 'Prova a toccarsi la punta dei piedi. Ci arriva. Alle ginocchia. Quasi.',
  P2_06: "Il piano, quindi, c'è. Manca solo tutto il resto.", P2_07: 'E poi, Sofia scrive di nuovo.',
  P3_01: 'Videochiamata. Stasera. Con la telecamera accesa.', P3_02: 'Matteo ha tre possibilità, e non gliene piace nessuna.', P3_03: "Uno: accettare, e farsi vedere così com'è.",
  P3_04: 'Due: inventare una scusa. La webcam, guarda caso, si è rotta.', P3_05: 'Tre: dirle la verità sulle foto.', P3_06: 'Questa volta non decide lui. Decidete voi.',
};
// place lines one after another: start = previous end + gap (gaps[i] before line i)
export function placeLines(D, ids, t0, gaps = {}) { let t = t0; const out = []; for (const id of ids) { t += gaps[id] || 0; const d = D[id] || 3.5; out.push({ id, t, d, text: TEXT[id] }); t += d + .45; } return out; }
export const at = (lines, id) => lines.find(l => l.id === id);

export const SEAT = [0, 5.15, -.5], UP = [0, 8.45, 1.3];
export const FEET_SEAT = { L: [1.45, BODY.ankleY, 3.25], R: [-1.45, BODY.ankleY, 3.25] };
export const FEET_UP = { L: [1.4, BODY.ankleY, 1.6], R: [-1.4, BODY.ankleY, 1.6] };
export const NONE = [0, 0, 0];

// the playground segment (notification → stand up → hair → turn → despair → buckle), re-timed so its τ = 3.05 lands at t = n0
export function pgSegment(C, n0, from = 3.0) {
  // (the playground keys include intermediate waypoints so hands never fold through the shoulder)
  const sh = keys => keys.filter(k => k[0] >= from).map(([t, v]) => [t - 3.05 + n0, v]);
  for (const k of ['hips', 'spineP', 'spineY', 'spineR', 'headP', 'headY', 'headR', 'rootYaw', 'handL', 'handR', 'gripL', 'gripR', 'footL', 'footR', 'chairZ', 'camP', 'camT'])
    C[k] = [...(C[k] || []).filter(x => x[0] < n0 - 3.05 + from), ...sh(PG_KEYS[k])];
  const T = x => x - 3.05 + n0;
  C.palmL = [...(C.palmL || []).filter(x => x[0] < T(from)), [T(from), 'back'], [T(13.4), 'up']];
  C.dirL = [...(C.dirL || []).filter(x => x[0] < T(from)), [T(from), [-.12, .72, .68]], [T(6.3), [-.15, .92, .35]], [T(12.2), [-.15, .92, .35]], [T(12.4), [-.2, .6, -.5]], [T(13.35), [-.2, .6, -.5]], [T(13.45), NONE]];
  C.poleL = [...(C.poleL || []).filter(x => x[0] < T(from)), [T(from), [4.8, 8.5, -1.5]], [T(12.1), [4.8, 8.5, -1.5]], [T(12.3), [6, 15, -1]]];
  C.palmR = [...(C.palmR || []).filter(x => x[0] < T(from)), [T(from), 'back'], [T(6.3), 'down'], [T(9.1), 'out'], [T(12.2), 'down'], [T(13.4), 'up']];
  C.dirR = [...(C.dirR || []).filter(x => x[0] < T(from)), [T(from), [.2, .72, .66]], [T(6.3), NONE], [T(7.8), NONE], [T(7.9), [.4, .1, -.9]], [T(9.1), [.4, .1, -.9]], [T(9.2), NONE], [T(9.6), [-.1, .95, .3]], [T(12.1), [-.1, .95, .3]], [T(12.2), NONE]];
  C.poleR = [...(C.poleR || []).filter(x => x[0] < T(from)), [T(from), [-4.8, 8.5, -1.5]], [T(6.3), [-5, 8, -1.5]], [T(7.8), [-6, 15, 1]], [T(9.2), [-5, 8, -1.5]], [T(12.2), [-6, 15, -1]], [T(13.4), [-5, 8, -1.5]]];
  const FK = PG_FACE.filter(k => k[0] >= from).map(([t, e, w]) => [T(t), e, w]);
  const GZ = PG_GAZE.filter(k => k[0] >= from).map(([t, v]) => [T(t), v]);
  return { FK, GZ, end: T(14.3) };
}

// frame state from channels
export function sampleFrom(S, t) {
  const C = S.C, P = poseAt(C, t); if (S.poseFx) S.poseFx(P, t);
  let F = exprAt(S.FK, t); F.gaze = trk(S.GZ, t) || [0, 0];
  for (const b of S.BLINKS || []) { const u = (t - b) / .16; if (u > 0 && u < 1) { const k = Math.sin(Math.PI * u); F.lidL.up += (1 - F.lidL.up) * k; F.lidR.up += (1 - F.lidR.up) * k; } }
  if (S.faceFx) S.faceFx(F, t);
  P.face = F;
  const out = { P, chairZ: trk(C.chairZ, t) ?? 0, cam: { p: trk(C.camP, t), t: trk(C.camT, t), fov: trk(C.fov, t) || 30 }, belly: trk(C.belly, t) ?? 1,
    phone: { where: trk(C.phoneWhere, t) || 'L', state: trk(C.phoneState, t) || 'base' }, chip: (trk(C.chip, t) || 0) > .5, monitorFlash: (trk(C.flash, t) || 0) > .5 };
  if (S.extra) S.extra(out, t);
  return out;
}
export const evOf = (lines, extra) => [...lines.map(l => ({ t: l.t, s: 'voice', id: l.id })), ...extra].sort((a, b) => a.t - b.t);
export const textsOf = lines => t => { const L = lines.find(l => t >= l.t && t < l.t + l.d + .25); return L ? [L.text] : []; };
