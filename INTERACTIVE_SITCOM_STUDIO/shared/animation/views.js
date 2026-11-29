// views.js — the list of renders that make the sheets. render(t) on the lab page draws view number round(t).
export const SHEET_VIEWS = [
  { id: 'front', label: 'FRONTE', cam: 'full', yaw: 0, pose: 'stand', face: 'neutro' },
  { id: 'q34', label: '3/4', cam: 'full', yaw: 38, pose: 'stand', face: 'neutro' },
  { id: 'side', label: 'PROFILO', cam: 'full', yaw: 90, pose: 'stand', face: 'neutro' },
  { id: 'back', label: 'RETRO', cam: 'full', yaw: 180, pose: 'stand', face: 'neutro' },
  { id: 'face', label: 'VOLTO', cam: 'face', yaw: 22, pose: 'stand', face: 'neutro' },
  { id: 'hands', label: 'MANI · PRESA TELEFONO', cam: 'hands', yaw: 48, pose: 'phone', face: 'felice', phone: true },
  { id: 'action', label: 'POSA', cam: 'full', yaw: 28, pose: 'despair', face: 'terrorizzato' },
  { id: 'wire', label: 'WIREFRAME + RIG', cam: 'full', yaw: 38, pose: 'stand', face: 'neutro', wire: true, rig: true },
];
export const CAMS = {   // target (character space), distance, elevation (rad) — vertical frame 1080×1920 unless the sheet asks otherwise
  full: { t: [0, 8.9, 0], d: 39, el: .06 },
  face: { t: [0, 15.45, .4], d: 11.5, el: .04 },
  hands: { t: [0, 12.2, 2.6], d: 12.5, el: .1 },
  sofia: { t: [0, 8.6, 0], d: 39, el: .06 },
};
