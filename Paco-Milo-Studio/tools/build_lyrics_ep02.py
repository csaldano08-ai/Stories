"""Build episodes/ep02/lyrics_timeline.json — the single source for ep02 lip-sync, karaoke, SRT and the QC report.

Word timings measured by tools/vocal_pipeline.py on the isolated vocal stem (audio/ep02/analysis/transcript_spans.json,
Spanish and Italian passes merged by hand below, line by line). The copione matches the track almost word for word;
the differences found are flagged with "uncertain" and listed in the note of each line:
  - 16.3 s  "¡Pues escucha!"      both passes mis-hear it ("Se escucha" / "Grazie a tutti"), timing is solid
  - 34.3 s  "fragola"             both passes hear "frangola"; the card and karaoke show the correct Italian
  - 40.9 s  "Vorrei"              heard "borré/borre"
  - 44.3 s  "¡Ja, ja!"            the laugh is sung; "Non ci pensare" heard "non ti pensare" (script: ci)
Cast (visuals are what matters; the episode-2 brief swaps the names, the series keeps its own):
  the GREY MOUSE in the yellow sweater asks in Spanish  -> internal id "paco"
  the ORANGE CAT in the green jacket answers in Italian -> internal id "milo"
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
env = json.load(open(os.path.join(ROOT, 'audio', 'ep02', 'analysis', 'vocal_env.json')))
E, fps = env['env'], env['fps']
def env_end(t, limit):   # extend a line's last word to where the voice stops (env < .2), at most `limit`
    i = int(t * fps)
    while i < len(E) and E[i] > .2 and i / fps < limit: i += 1
    return round(i / fps, 3)

def L(id_, who, lang, words, tr, uncertain=False, note=None, end_limit=None):
    ws = [{'w': w, 't0': a, 't1': b, 'lang': (lg or lang), 'who': who} for (w, a, b, *rest) in words for lg in [rest[0] if rest else None]]
    if end_limit: ws[-1]['t1'] = max(ws[-1]['t1'], env_end(ws[-1]['t0'] + .1, end_limit))
    o = {'id': id_, 't0': ws[0]['t0'], 't1': ws[-1]['t1'], 'kind': 'line', 'lang': lang, 'who': who, 'words': ws,
         'tr': {'lang': 'it' if lang == 'es' else 'es', 'text': tr}}
    if uncertain: o['uncertain'] = True
    if note: o['note'] = note
    return o

lines = [
    # —— intro: sung conversation (brief scene 01) ——
    L('i1', 'paco', 'es', [('¿Me', 9.78, 10.04), ('enseñas', 10.04, 10.40), ('italiano?', 10.40, 10.86)], "Mi insegni l'italiano?", end_limit=11.1),
    L('i2', 'milo', 'es', [('¡Claro!', 12.78, 13.22), ('¿Tienes', 13.22, 13.46), ('hambre?', 13.46, 13.90)], 'Certo! Hai fame?', end_limit=14.0),
    L('i3', 'paco', 'es', [('¡Muchísima!', 14.62, 15.38)], 'Moltissima!', end_limit=15.5),
    L('i4', 'milo', 'es', [('¡Pues', 16.28, 16.54), ('escucha!', 16.54, 17.00)], 'Allora ascolta!', True,
      'both passes mis-hear this line; the copione says "¡Pues escucha!" and the timing is solid'),
    # —— rap: questions in Spanish (mouse), answers in Italian (cat) ——
    L('q1', 'paco', 'es', [('¿Cómo', 17.58, 17.94), ('se', 17.94, 18.12), ('dice', 18.12, 18.34), ('pan?', 18.34, 18.62)], 'Come si dice «pan»?'),
    L('a1', 'milo', 'it', [('Pane,', 19.12, 19.56), ('pane,', 19.58, 19.74), ('un', 19.74, 19.90), ("po'", 19.90, 20.06), ('di', 20.06, 20.14), ('pane.', 20.14, 20.60)], 'Pan, pan, un poco de pan.', end_limit=20.9),
    L('q2', 'paco', 'es', [('¿Y', 21.28, 21.72), ('cómo', 21.72, 21.90), ('se', 21.90, 22.10), ('dice', 22.10, 22.34), ('leche?', 22.34, 22.70)], 'E come si dice «leche»?'),
    L('a2', 'milo', 'it', [('Latte,', 22.98, 23.48), ('latte,', 23.48, 23.78), ('un', 23.78, 24.04), ('bicchiere', 24.04, 24.56), ('di', 24.56, 24.68), ('latte.', 24.68, 25.10)], 'Leche, un vaso de leche.', end_limit=25.3),
    L('q3', 'paco', 'es', [('¿Y', 25.30, 25.74), ('si', 25.74, 25.78), ('quiero', 25.78, 26.02), ('una', 26.02, 26.24), ('manzana?', 26.24, 26.80)], 'E se voglio una mela?', end_limit=27.0),
    L('a3', 'milo', 'it', [('Mela,', 27.52, 27.96), ('mela,', 27.96, 28.42), ('una', 28.42, 28.62), ('bella', 28.62, 29.08), ('mela.', 29.08, 29.50)], 'Manzana, una bella manzana.'),   # no env extension: Paco starts at 29.58
    L('q4', 'paco', 'es', [('Tengo', 29.58, 29.78), ('sed,', 29.78, 30.08), ('¿cómo', 30.14, 30.40), ('se', 30.40, 30.50), ('dice', 30.50, 30.70), ('agua?', 30.70, 31.00)], 'Ho sete, come si dice «agua»?'),
    L('a4', 'milo', 'it', [('Acqua,', 31.04, 31.44), ('acqua,', 31.44, 31.88), ('acqua', 31.88, 32.18), ('fresca.', 32.18, 32.56)], 'Agua, agua fresca.'),   # no env extension: Paco starts at 32.64
    L('q5', 'paco', 'es', [('¿Y', 32.64, 32.90), ('cómo', 32.90, 33.06), ('se', 33.06, 33.24), ('dice', 33.24, 33.54), ('fresa?', 33.54, 34.00)], 'E come si dice «fresa»?'),
    L('a5', 'milo', 'it', [('Fragola,', 34.28, 34.78), ('fragola,', 34.82, 35.36), ('¡qué', 35.48, 35.62, 'es'), ('sorpresa!', 35.62, 36.32, 'es')], 'Fresa, fresa, ¡qué sorpresa!', True,
      'both passes hear "frangola"; the karaoke and the card show the correct Italian "fragola"'),
    L('q6', 'paco', 'es', [('¿Y', 36.44, 36.54), ('si', 36.54, 36.66), ('quiero', 36.66, 36.80), ('un', 36.80, 36.94), ('helado?', 36.94, 37.40)], 'E se voglio un gelato?'),
    L('a6', 'milo', 'it', [('Gelato,', 37.54, 38.00), ('gelato,', 38.00, 38.54), ('al', 38.54, 38.62), ('cioccolato.', 38.62, 39.20)], 'Helado, de chocolate.', end_limit=39.3),
    # —— comic ending (brief scene 09) ——
    L('f1', 'paco', 'es', [('¡Ya', 39.28, 39.42), ('sé', 39.42, 39.54), ('pedir', 39.54, 39.86), ('en', 39.86, 40.04), ('italiano!', 40.04, 40.50)], 'So già ordinare in italiano!'),
    L('f2', 'milo', 'it', [('Vorrei', 40.86, 41.28), ('un', 41.28, 41.38), ('gelato,', 41.38, 41.96), ('per', 41.96, 42.10), ('favore.', 42.10, 42.74)], 'Quisiera un helado, por favor.', True,
      'first word heard "borré/borre"; the copione says "Vorrei"'),
    L('f3', 'paco', 'es', [('¿Y', 42.96, 43.18), ('tú', 43.18, 43.28), ('me', 43.28, 43.36), ('lo', 43.36, 43.50), ('vas', 43.50, 43.72), ('a', 43.72, 43.84), ('pagar?', 43.84, 44.14)], 'E me lo paghi tu?'),
    L('f4', 'milo', 'it', [('¡Ja,', 44.30, 44.48), ('ja!', 44.48, 44.60), ('¡Non', 44.60, 44.80), ('ci', 44.80, 44.98), ('pensare!', 44.98, 45.52)], '¡Ja, ja! ¡Ni lo pienses!', True,
      'the laugh is sung (Spanish pass hears "Ja, ja"); "ci" heard "ti", the copione says "Non ci pensare"'),
]
# who sings when → drives the mouths; ONE singer per word, never 'both' (episode-2 brief §6)
sing = [{'who': w['who'], 't0': w['t0'], 't1': w['t1'], 'kind': 'word', 'text': w['w'], 'lang': w['lang']}
        for l in lines for w in l['words']]
sing.sort(key=lambda s: s['t0'])
vocab = [
    {'es': 'pan', 'it': 'pane', 'obj': 'pane', 't_es': 18.34, 't_it': 19.12, 't1': 21.1},
    {'es': 'leche', 'it': 'latte', 'obj': 'latte', 't_es': 22.34, 't_it': 22.98, 't1': 25.2},
    {'es': 'manzana', 'it': 'mela', 'obj': 'mela', 't_es': 26.24, 't_it': 27.52, 't1': 29.5},
    {'es': 'agua', 'it': 'acqua', 'obj': 'acqua', 't_es': 30.70, 't_it': 31.04, 't1': 32.6},
    {'es': 'fresa', 'it': 'fragola', 'obj': 'fragola', 't_es': 33.54, 't_it': 34.28, 't1': 36.4},
    {'es': 'helado', 'it': 'gelato', 'obj': 'gelato', 't_es': 36.94, 't_it': 37.54, 't1': 39.9},
]
out = {'source': 'tools/vocal_pipeline.py on the isolated vocal stem; es+it passes merged per line; copione verified against the track',
       'cast': {'paco': 'grey mouse, yellow sweater — asks in Spanish', 'milo': 'orange cat, green jacket — answers in Italian',
                'note': 'the episode-2 brief swaps the two names; the series cast (ep01, confirmed by the user) is kept'},
       'duration': 61.056, 'vocals_end': 45.52, 'music_fade': [52.0, 58.5],
       'lines': lines, 'sing': sing, 'vocab': vocab}
json.dump(out, open(os.path.join(ROOT, 'episodes', 'ep02', 'lyrics_timeline.json'), 'w'), indent=1, ensure_ascii=False)
for l in lines: print(f"{l['t0']:6.2f}-{l['t1']:6.2f} {l['id']:3s} {l['who']:4s} {'?' if l.get('uncertain') else ' '} " + ' '.join(w['w'] for w in l['words']))
