"""Build episodes/ep03/lyrics_timeline.json — single source for ep03 lip-sync, kinetic subtitles, SRT/ASS and the QC report.

Words: verified against the track (two Whisper passes, es + it, on the isolated vocal stem: the copione matches), then
TIMED by forced alignment (tools/forced_align.py -> audio/ep03/analysis/aligned.json), because Whisper's word times
drift up to 0.6 s in this rap. Uncertainties are flagged, never papered over:
  - 7.3 s  "¡Claro, escucha!"   both passes mis-hear it ("Gracias, mucho" / "Grazie, ucce"); alignment score 0.33
  - 43.2 s "¡Ah, ah!"           the laugh is two short vocal bursts (43.18 / 43.54 s) on the envelope; no lexical content
  - intro speakers              the speaker embeddings (ECAPA) separate the rap voices cleanly (questions = one voice,
                                answers = the other) but are inconclusive on the four short spoken intro lines; the
                                copione's assignment is used (the asker of the rap also asks in the intro)
Cast (series ids; the ep03 brief swaps the NAMES, the visuals and roles are exactly the brief's):
  paco = grey mouse, yellow sweater — asks in Spanish;  milo = orange cat, green jacket — answers in Italian
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = json.load(open(os.path.join(ROOT, 'audio', 'ep03', 'analysis', 'aligned.json')))
WORD_LANG = {('a2', '¡sin'): 'es', ('a2', 'complicaciones!'): 'es', ('a5', '¡qué'): 'es', ('a5', 'elegante!'): 'es'}
TR = {
    'a1': 'Camiseta, camiseta, una bonita camiseta.',
    'a2': 'Pantalones, pantalones, ¡sin complicaciones!',
    'a3': 'Zapatos, zapatos, zapatos nuevos.',
    'a4': 'Chaqueta, chaqueta, una bonita chaqueta.',
    'a5': 'Sombrero, sombrero, ¡qué elegante!',
    'a6': 'Gafas de sol, bajo el sol.',
    'a7': 'Estás elegante, pareces un italiano.',
    'a8': '¡Ja, ja! Mejor no saberlo.',
}
UNC = {'i4': 'both Whisper passes mis-hear this line ("Gracias, mucho" / "Grazie, ucce"); the copione says "¡Claro, escucha!"; alignment score 0.33',
       'a8': '"¡Ah, ah!" is a sung laugh (two bursts at 43.18 and 43.54 s); the rest "È meglio non saperlo" is clear',
       'i1': 'speaker: embeddings inconclusive on short spoken lines; copione assignment used',
       'i2': 'speaker: embeddings inconclusive on short spoken lines; copione assignment used',
       'i3': 'speaker: embeddings inconclusive on short spoken lines; copione assignment used'}
lines = []
for L in A['lines']:
    ws = [{'w': w['w'], 't0': w['t0'], 't1': w['t1'], 'lang': WORD_LANG.get((L['id'], w['w']), L['lang']), 'who': L['who'], 'score': w['score']} for w in L['words']]
    o = {'id': L['id'], 't0': ws[0]['t0'], 't1': ws[-1]['t1'], 'kind': 'line', 'lang': L['lang'], 'who': L['who'], 'words': ws}
    if L['id'] in TR: o['tr'] = {'lang': 'es', 'text': TR[L['id']]}
    if L['id'] in UNC: o['uncertain'] = True; o['note'] = UNC[L['id']]
    lines.append(o)
byid = {l['id']: l for l in lines}
def wt(lid, word, k=0):
    hits = [w for w in byid[lid]['words'] if w['w'].lower().strip('¿?¡!,.').startswith(word)]
    return hits[k]
VOC = [('q1', 'camiseta', 'a1', 'maglietta'), ('q2', 'pantalones', 'a2', 'pantaloni'), ('q3', 'zapatos', 'a3', 'scarpe'),
       ('q4', 'chaqueta', 'a4', 'giacca'), ('q5', 'sombrero', 'a5', 'cappello'), ('q6', 'gafas', 'a6', 'occhiali')]
vocab = []
for q, es, a, it in VOC:
    hits = [w for w in byid[a]['words'] if w['w'].lower().strip('¿?¡!,.').startswith(it)]
    vocab.append({'es': 'gafas de sol' if es == 'gafas' else es, 'it': 'occhiali da sole' if it == 'occhiali' else it, 'obj': it,
                  'q': q, 'a': a, 't_es': wt(q, es)['t0'], 't_it': hits[0]['t0'], 'hits': [h['t0'] for h in hits], 't1': byid[a]['t1']})
sing = sorted(({'who': w['who'], 't0': w['t0'], 't1': w['t1'], 'kind': 'word', 'text': w['w'], 'lang': w['lang']} for l in lines for w in l['words']), key=lambda s: s['t0'])
out = {'source': 'words verified with Whisper (es+it) on the vocal stem; timed by forced alignment (tools/forced_align.py)',
       'cast': {'paco': 'grey mouse, yellow sweater — asks in Spanish', 'milo': 'orange cat, green jacket — answers in Italian',
                'note': 'the ep03 brief swaps the two names; the series ids are kept, the visuals and roles are the brief\'s'},
       'duration': 62.592, 'vocals_end': lines[-1]['t1'], 'beat_drop': 9.195, 'music_end': None,
       'lines': lines, 'sing': sing, 'vocab': vocab}
json.dump(out, open(os.path.join(ROOT, 'episodes', 'ep03', 'lyrics_timeline.json'), 'w'), indent=1, ensure_ascii=False)
for l in lines: print(f"{l['t0']:6.2f}-{l['t1']:6.2f} {l['id']:3s} {l['who']:4s} {'?' if l.get('uncertain') else ' '} " + ' '.join(w['w'] for w in l['words']))
print('vocab', [(v['it'], v['hits']) for v in vocab])
