// Motion QC (episode 4 brief §9-10, §17): measures the acting numerically over the whole film, for a given app and
// fluid setting. Per character, per frame (30 fps), world positions of the head, shoulders-to-hands chain and feet.
//   frozen   — % of frames where every upper-body point moves < 1.5 cm/s (a dead-still pose)
//   lockstep — % of gesture onsets where the wrist joint starts rotating with (or before) the shoulder (the "block" arm)
//   lag      — median delay from the shoulder's to the wrist's angular-speed peak in gestures (ms)
//   jerk     — 95th percentile of the hand's jerk (m/s^3), lower = smoother
//   slide    — horizontal speed of the support foot (cm/s) while the body stands (not travelling, not turning): p99, max (+ when)
// Run: cd ~/lemo-opuscar && EP=ep04 FLUID=1 node /home/user/Stories/Paco-Milo-Studio/tools/qa_motion.mjs
import path from 'path';
const LIB = process.env.LIB || path.join(process.env.HOME, 'lemo-opuscar');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const EP = process.env.EP || 'ep04', FL = process.env.FLUID ?? '1', T0 = +(process.env.T0 ?? 0), T1 = +(process.env.T1 ?? 60);
const { browser, page } = await openDemo('/home/user/Stories/Paco-Milo-Studio', { w: 108, h: 192, q: `app=episodes/${EP}&dry=1&fluid=${FL}` });
const out = await page.evaluate(({ T0, T1 }) => {
  const { CH, poseAt } = window.DBG, res = {};
  const V = () => new (window.DBG.camera.position.constructor)();
  const pts = { milo: [], paco: [] };
  const Q = () => new (window.DBG.camera.quaternion.constructor)();
  for (let f = Math.round(T0 * 30); f <= Math.round(T1 * 30); f++) {
    poseAt(f / 30);
    for (const w of ['milo', 'paco']) {
      const J = CH[w].J, g = k => J[k].getWorldPosition(V()), q = k => J[k].quaternion.clone();
      pts[w].push({ yaw: CH[w].root.parent.rotation.y, head: g('head'), elL: g('elL'), elR: g('elR'), wrL: g('wrL'), wrR: g('wrR'), anL: g('anL'), anR: g('anR'), root: g('pelvis'),
        q: { shL: q('shL'), shR: q('shR'), elL: q('elL'), elR: q('elR'), wrL: q('wrL'), wrR: q('wrR'), chest: q('chest'), pelvis: q('pelvis') } });
    }
  }
  for (const w of ['milo', 'paco']) {
    const P = pts[w], n = P.length, sp = (k, i) => P[i][k].distanceTo(P[i - 1][k]) * 30;
    const av = (k, i) => P[i].q[k].angleTo(P[i - 1].q[k]) * 30 * 180 / Math.PI;   // local angular speed, deg/s
    let frozen = 0, onsets = 0, lock = 0; const lags = [], jerks = [], slides = []; let slideMax = 0, slideAt = 0;
    for (let i = 1; i < n; i++) {
      const rootSp = sp('root', i);
      const mx = Math.max(...['head', 'elL', 'elR', 'wrL', 'wrR'].map(k => Math.max(0, sp(k, i) - rootSp)));
      if (mx < .015) frozen++;
      // the support foot (the lower one) should not slide while the body is not travelling
      const yawRate = Math.abs(P[i].yaw - P[i - 1].yaw) * 30 * 180 / Math.PI;
      if (rootSp < .05 && yawRate < 20) { const a = P[i].anL.y < P[i].anR.y ? 'anL' : 'anR'; const v = Math.hypot(P[i][a].x - P[i - 1][a].x, P[i][a].z - P[i - 1][a].z) * 30; slides.push(v); if (v > slideMax) { slideMax = v; slideAt = (T0 * 30 + i) / 30; } }
    }
    for (const S of ['L', 'R']) {
      const sh = [], el = [], wr = [];
      for (let i = 1; i < n; i++) { sh.push(av('sh' + S, i)); el.push(av('el' + S, i)); wr.push(av('wr' + S, i)); }
      // gesture onsets: the shoulder's angular speed crosses 40 deg/s upward
      for (let i = 2; i < sh.length - 15; i++) {
        if (sh[i - 1] < 40 && sh[i] >= 40) {
          onsets++;
          let iw = i - 2; while (iw < i + 15 && wr[iw] < 40) iw++;
          if (iw <= i) lock++;
          let ps = i, pw = i; for (let k = i; k < i + 15; k++) { if (sh[k] > sh[ps]) ps = k; if (wr[k] > wr[pw]) pw = k; }
          lags.push((pw - ps) / 30 * 1000);
        }
      }
      for (let i = 3; i < n; i++) { const a = (i2) => P[i2]['wr' + S].clone().sub(P[i2 - 1]['wr' + S]).multiplyScalar(30); const acc1 = a(i).sub(a(i - 1)).multiplyScalar(30), acc0 = a(i - 1).sub(a(i - 2)).multiplyScalar(30); jerks.push(acc1.sub(acc0).length() * 30); }
    }
    lags.sort((a, b) => a - b); jerks.sort((a, b) => a - b); slides.sort((a, b) => a - b);
    res[w] = { frozen: +(100 * frozen / (n - 1)).toFixed(1), gestures: onsets, lockstep: +(100 * lock / Math.max(1, onsets)).toFixed(1), lagMs: lags.length ? Math.round(lags[Math.floor(lags.length / 2)]) : null,
      jerkP95: Math.round(jerks[Math.floor(jerks.length * .95)]), slideP99: +(100 * slides[Math.floor(slides.length * .99)]).toFixed(1), slideMax: +(slideMax * 100).toFixed(1), slideAt: +slideAt.toFixed(2) };
  }
  return res;
}, { T0, T1 });
console.log(JSON.stringify({ app: EP, fluid: FL, range: [T0, T1], ...out }));
await browser.close(); closeServer(); process.exit(0);
