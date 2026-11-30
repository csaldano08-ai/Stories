// Lip-sync QC, line by line (episode brief QC step: lip-sync) — numeric, before looking at any pixels.
// For every line of lyrics_timeline.json it verifies, at 60 samples/s:
//   1. the SINGER's mouth override is active and opens on the line's vowels (max open per word > .12)
//   2. the OTHER character's mouth override stays null for the whole line — and his keyed face cannot leak an
//      open mouth, because every singing-face key in ep02 carries mouth.open 0 (checked separately on the data)
//   3. no word of one singer overlaps a word of the other (one voice at a time in this track)
// Run: cd ~/lemo-opuscar && LEMO_ANGLE=swiftshader node /home/user/Stories/Paco-Milo-Studio/tools/qa_lipsync.mjs (EP=ep03 for episode 3)
import path from 'path';
const LIB = process.env.LIB || path.join(process.env.HOME, 'lemo-opuscar');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const here = '/home/user/Stories/Paco-Milo-Studio';
const { browser, page } = await openDemo(here, { w: 108, h: 192, q: 'app=episodes/' + (process.env.EP || 'ep02') + '&dry=1' });
const rep = await page.evaluate(() => {
  const { mouth, lyrics } = window.DBG, out = [], bad = [];
  for (const L of lyrics.lines) {
    const other = L.who === 'milo' ? 'paco' : 'milo';
    let leak = 0, miss = [];
    for (const w of L.words) {
      let mx = 0;
      for (let t = w.t0; t <= w.t1 + 1e-6; t += 1 / 60) {
        const M = mouth(L.who, t); if (M) mx = Math.max(mx, M.open);
        if (mouth(other, t)) leak++;
      }
      if (mx < .12) miss.push(`${w.w}(${mx.toFixed(2)})`);
    }
    out.push(`${L.id} ${L.who} ok=${miss.length === 0 && leak === 0}${miss.length ? ' weak:' + miss.join(' ') : ''}${leak ? ' LEAK ' + leak : ''}`);
    if (miss.length || leak) bad.push(L.id);
  }
  // cross-talk: overlapping words by different singers
  const S = lyrics.sing;
  for (let i = 0; i < S.length - 1; i++) if (S[i + 1].t0 < S[i].t1 && S[i + 1].who !== S[i].who) bad.push(`overlap ${S[i].text}/${S[i + 1].text}`);
  return { out, bad };
});
console.log(rep.out.join('\n'));
console.log(rep.bad.length ? 'PROBLEMS: ' + rep.bad.join(', ') : 'all lines pass: singer opens, the other stays silent, no cross-talk');
await browser.close(); closeServer(); process.exit(rep.bad.length ? 1 : 0);
