const Q = new URLSearchParams(location.search);
for (const [f, w] of [['barlow-condensed-latin-800-normal', 800], ['barlow-condensed-latin-600-normal', 600]]) { const ff = new FontFace('Barlow', `url(engine/fonts/${f}.woff2)`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }
if (Q.get('test') === 'model') (await import('./test_model.js')).run(Q);
else await (await import('./film.js')).run(Q);
