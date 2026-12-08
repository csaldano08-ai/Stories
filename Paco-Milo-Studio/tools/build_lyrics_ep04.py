"""Build episodes/ep04/lyrics_timeline.json — single source for ep04 lip-sync, kinetic subtitles, SRT/ASS and the QC report.

Words verified with Whisper (es + it) on the isolated vocal stem, then timed by forced alignment (tools/forced_align.py ->
audio/ep04/analysis/aligned_noel.json). Voices checked line by line (ECAPA speaker embeddings, pitch, a wav2vec2 voice
classifier with a pitch-shift control): two male voices, the questions from one, the answers from the other; no voice
outside the aligned words (no choir, no backing, no audience). Flags, never papered over:
  - 33.3 s "¿Y cómo se dice ritmo?"  both Whisper passes hear "el ritmo"; the aligner finds no sound for "el" (score 0.00)
                                      and the other words keep the same times without it: the copione is used
  - 15.8 s "Cuffie, cuffie, per ascoltare"  heard "me l'ascoltare"; alignment 0.64-0.98: copione used
  - 12.6 s "no es un teléfono"        the Italian pass hears "non è un telefono" (near-identical sounds): copione used
  - 41.3 s "¡Ya soy un rapero italiano!"  sung higher (260 Hz) and less similar to the question voice than the other
                                      questions (0.44 vs 0.61-0.75); the voice classifier calls it male once lowered by
                                      2 semitones, like every other question raised by 2: an excited high line, assigned
                                      to the mouse as in the copione
  - 43.1 s "¡Ah, ah!"                  the laugh is in the audio (two bursts); no lexical content
Cast (series ids; the brief's names are animation labels only, never on screen):
  paco = grey mouse, yellow sweater — asks in Spanish;  milo = orange cat, green jacket — answers in Italian
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = json.load(open(os.path.join(ROOT, 'audio', 'ep04', 'analysis', 'aligned_noel.json')))
env = json.load(open(os.path.join(ROOT, 'audio', 'ep04', 'analysis', 'vocal_env.json'))); E, fps = env['env'], env['fps']
WORD_LANG = {('a1', 'no'): 'es', ('a1', 'es'): 'es', ('a1', 'un'): 'es', ('a1', 'teléfono.'): 'es',
             ('a4', '¡ya'): 'es', ('a4', 'estás'): 'es', ('a4', 'preparado!'): 'es'}
TR = {'a1': 'Micrófono, no es un teléfono.', 'a2': 'Auriculares, auriculares, para escuchar.', 'a3': 'Guitarra, guitarra, toca la guitarra.',
      'a4': 'Teclado, teclado, ¡ya estás preparado!', 'a5': 'Batería, batería, llena de energía.', 'a6': 'Ritmo, ritmo, sigue el ritmo.',
      'a7': 'Rima, rima, la palabra es la misma.', 'a8': '¡Ja, ja! Despacio, despacio.'}
UNC = {'q6': 'both Whisper passes hear "el ritmo"; the aligner finds no sound for "el": the copione "¿Y cómo se dice ritmo?" is used',
       'a2': 'heard "me l\'ascoltare"; the copione says "per ascoltare"',
       'a1': 'the Italian pass hears "non è un telefono"; the Spanish pass and the copione say "no es un teléfono"',
       'q8': 'sung higher than the other questions; voice identity less clear-cut (see QC report); assigned as in the copione',
       'a8': '"¡Ah, ah!" is a sung laugh (two bursts); "Piano, piano" is clear'}
def env_end(t, limit):
    i = int(t * fps)
    while i < len(E) and E[i] > .15 and i / fps < limit: i += 1
    return round(i / fps, 3)
lines = []
for k, L in enumerate(A['lines']):
    ws = [{'w': w['w'], 't0': w['t0'], 't1': w['t1'], 'lang': WORD_LANG.get((L['id'], w['w']), L['lang']), 'who': L['who'], 'score': w['score']} for w in L['words']]
    nxt = A['lines'][k + 1]['words'][0]['t0'] - .06 if k + 1 < len(A['lines']) else 46.0
    ws[-1]['t1'] = max(ws[-1]['t1'], min(env_end(ws[-1]['t1'] - .05, nxt), nxt))   # held last vowel
    o = {'id': L['id'], 't0': ws[0]['t0'], 't1': ws[-1]['t1'], 'kind': 'line', 'lang': L['lang'], 'who': L['who'], 'words': ws}
    if L['id'] in TR: o['tr'] = {'lang': 'es', 'text': TR[L['id']]}
    if L['id'] in UNC: o['uncertain'] = True; o['note'] = UNC[L['id']]
    lines.append(o)
# words the aligner squeezes below 70 ms (sung elisions such as "parola-è") get 80 ms, borrowed from their neighbours,
# so the mouth can still shape them; the neighbours keep at least 30 ms
for l in lines:
    ws = l['words']
    for i, w in enumerate(ws):
        if w['t1'] - w['t0'] >= .07: continue
        c = (w['t0'] + w['t1']) / 2; a, b = c - .04, c + .04
        if i > 0: a = max(a, ws[i - 1]['t0'] + .03); ws[i - 1]['t1'] = min(ws[i - 1]['t1'], a)
        if i + 1 < len(ws): b = min(b, ws[i + 1]['t1'] - .03); ws[i + 1]['t0'] = max(ws[i + 1]['t0'], b)
        w['t0'], w['t1'] = round(a, 3), round(b, 3)
    l['t0'], l['t1'] = ws[0]['t0'], ws[-1]['t1']
byid = {l['id']: l for l in lines}
norm = lambda w: w.lower().strip('¿?¡!,.')
VOC = [('q1', 'micrófono', 'a1', 'microfono'), ('q2', 'auriculares', 'a2', 'cuffie'), ('q3', 'guitarra', 'a3', 'chitarra'), ('q4', 'teclado', 'a4', 'tastiera'),
       ('q5', 'batería', 'a5', 'batteria'), ('q6', 'ritmo', 'a6', 'ritmo'), ('q7', 'rima', 'a7', 'rima')]
vocab = []
for q, es, a, it in VOC:
    hits = [w['t0'] for w in byid[a]['words'] if norm(w['w']) == it]
    qw = [w for w in byid[q]['words'] if norm(w['w']) == es][0]
    vocab.append({'es': es, 'it': it, 'q': q, 'a': a, 't_es': qw['t0'], 't_it': hits[0], 'hits': hits, 't1': byid[a]['t1']})
tel = [w for w in byid['a1']['words'] if norm(w['w']) == 'teléfono'][0]
sing = sorted(({'who': w['who'], 't0': w['t0'], 't1': w['t1'], 'kind': 'word', 'text': w['w'], 'lang': w['lang']} for l in lines for w in l['words']), key=lambda s: s['t0'])
out = {'source': 'words verified with Whisper (es+it) on the vocal stem; timed by forced alignment (tools/forced_align.py)',
       'cast': {'paco': 'grey mouse, yellow sweater — asks in Spanish', 'milo': 'orange cat, green jacket — answers in Italian',
                'note': 'the ep04 brief swaps the two names; the series ids are kept, the visuals and roles are the brief\'s'},
       'duration': 62.232, 'vocals_end': lines[-1]['t1'], 'beat_drop': 8.459, 'music_end': 60.66,
       'telefono': {'t0': tel['t0'], 't1': tel['t1']},
       'lines': lines, 'sing': sing, 'vocab': vocab}
json.dump(out, open(os.path.join(ROOT, 'episodes', 'ep04', 'lyrics_timeline.json'), 'w'), indent=1, ensure_ascii=False)
for l in lines: print(f"{l['t0']:6.2f}-{l['t1']:6.2f} {l['id']:3s} {l['who']:4s} {'?' if l.get('uncertain') else ' '} " + ' '.join(w['w'] for w in l['words']))
print('vocab', [(v['it'], v['hits']) for v in vocab], 'telefono', out['telefono'])
