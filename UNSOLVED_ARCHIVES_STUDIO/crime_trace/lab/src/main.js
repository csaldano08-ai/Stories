// main.js — CRIME TRACE lab entry: ?view=sheet|bench|evidence|archive|anims  &style=A|B|C|D|E
const Q = new URLSearchParams(location.search);
const faces = [['Barlow Condensed', 'barlow-condensed-latin-600-normal.woff2', '600'], ['Barlow Condensed', 'barlow-condensed-latin-800-normal.woff2', '800'], ['Inter', 'inter-latin-600-normal.woff2', '600'], ['IBM Plex Mono', 'ibm-plex-mono-latin-400-normal.woff2', '400'], ['IBM Plex Mono', 'ibm-plex-mono-latin-600-normal.woff2', '600']];
await Promise.all(faces.map(([f, file, w]) => new FontFace(f, `url(fonts/${file})`, { weight: w }).load().then(ff => document.fonts.add(ff))));
(await import(`./${Q.get('view') || 'bench'}.js`)).run(Q);
