// main.js — page entry: loads fonts, then the film (src/film.js) or a test bench (?test=ship|map|dossier|figures)
const Q = new URLSearchParams(location.search);
const faces = [['Barlow Condensed', 'barlow-condensed-latin-600-normal.woff2', '600'], ['Barlow Condensed', 'barlow-condensed-latin-800-normal.woff2', '800'], ['Inter', 'inter-latin-600-normal.woff2', '600'], ['Inter', 'inter-latin-800-normal.woff2', '800'], ['IBM Plex Mono', 'ibm-plex-mono-latin-400-normal.woff2', '400'], ['IBM Plex Mono', 'ibm-plex-mono-latin-600-normal.woff2', '600']];
await Promise.all(faces.map(([f, file, w]) => new FontFace(f, `url(engine/fonts/${file})`, { weight: w }).load().then(ff => document.fonts.add(ff))));
const t = Q.get('test');
if (t) (await import(`./test_${t}.js`)).run(Q); else (await import('./film.js')).run(Q);
