"""Build episodes/ep01/lyrics.json — the single source for lip-sync, karaoke, SRT and ASS.

Word timings: faster-whisper large-v3 on the isolated vocal stem. Transcribing the stem in short windows
(audio/analysis/transcript_vocals_windows.json) recovers the sung dialogue of 8–29 s that a whole-track pass missed;
the refrain keeps the whole-track timings (audio/analysis/transcript_vocals.json). Phrase ends come from the vocal
envelope (audio/analysis/vocal_env.json).

Speakers: every dialogue line is preceded by a sung tag, "Character 1" or "Character 2"; the user confirmed that the
mouse asks and the cat answers, so Character 1 = Paco and Character 2 = Milo. The tags move the mouth but are not
subtitled. In the refrain the Spanish words go to Paco and the Italian ones to Milo, the rest is shared.
Uncertain words carry "uncertain": true (ASS marks them) and are listed in audio/AUDIO_NOTES.md.
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'audio', 'analysis')
tv = json.load(open(os.path.join(A, 'transcript_vocals.json')))['es']
env = json.load(open(os.path.join(A, 'vocal_env.json')))
E, fps = env['env'], env['fps']
WV = [w for s in tv for w in s['words']]
def word(text, t0=None):
    """first whole-track word whose text starts with `text` (case/punctuation-insensitive), optionally after t0"""
    k = lambda s: ''.join(c for c in s.lower() if c.isalpha())
    for w in WV:
        if k(w['w']).startswith(k(text)) and (t0 is None or w['t0'] >= t0 - .05): return w
    raise SystemExit(f'word not found: {text}')
def env_end(t, limit):   # extend to where the voice actually stops (env < .2), at most `limit`
    i = int(t * fps)
    while i < len(E) and E[i] > .2 and i / fps < limit: i += 1
    return round(i / fps, 3)

def L(id_, who, lang, words, tr, uncertain=False, note=None):
    """a dialogue line from (text, t0, t1) word triples (times measured in the windowed pass)"""
    ws = [{'w': w, 't0': a, 't1': b, 'lang': lang, 'who': who} for (w, a, b) in words]
    o = {'id': id_, 't0': ws[0]['t0'], 't1': ws[-1]['t1'], 'kind': 'line', 'lang': lang, 'who': who, 'words': ws,
         'tr': {'lang': 'it' if lang == 'es' else 'es', 'text': tr}}
    if uncertain: o['uncertain'] = True
    if note: o['note'] = note
    return o

# —— intro: sung dialogue, Paco asks in Spanish, Milo answers (windowed pass, 8–29 s) ——
dialogue = [
    L('d1', 'paco', 'es', [('¿Ya', 9.24, 9.44), ('me', 9.44, 9.52), ('enseñas', 9.52, 9.84), ('italiano?', 9.84, 10.06)],
      'Mi insegni l\'italiano?', True, '"ya" is weak (0.79–0.94); the rest is clear'),
    L('d2', 'milo', 'es', [('¡Claro', 11.38, 11.7), ('que', 11.7, 11.92), ('sí!', 11.92, 12.18)], 'Certo che sì!'),
    L('d3', 'paco', 'es', [('¿Cómo', 17.3, 17.47), ('se', 17.47, 17.56), ('dice', 17.56, 17.84), ('gato?', 17.84, 18.42)], 'Come si dice «gato»?'),
    L('d4', 'milo', 'it', [('¡Gatto,', 19.3, 19.72), ('gatto,', 19.76, 20.08), ('gatto!', 20.12, 20.46)], '¡Gato, gato, gato!',
      True, 'heard as "gatto" ×3 (Italian pass) or "gato" ×2 (Spanish pass)'),
    L('d5', 'paco', 'es', [('¿Y', 21.22, 21.38), ('cómo', 21.38, 21.48), ('se', 21.48, 21.62), ('dice', 21.62, 21.86), ('ratón?', 21.86, 22.38)],
      'E come si dice «ratón»?'),
    L('d6', 'milo', 'it', [('¡Topo,', 23.3, 23.54), ('topo,', 23.66, 23.94), ('topo!', 24.0, 24.16)], '¡Ratón, ratón, ratón!'),
    L('d7', 'paco', 'es', [('¿Cómo', 25.36, 25.7), ('se', 25.7, 25.84), ('dice', 25.84, 26.06), ('queso?', 26.06, 26.48)], 'Come si dice «queso»?'),
    L('d8', 'milo', 'it', [('¡Formaggio,', 27.38, 28.02), ('formaggio!', 28.02, 28.66)], '¡Queso, queso!',
      True, 'heard as "por macho, por macho" (Spanish pass), as "formaggio" was elsewhere'),
]
# —— refrain (whole-track timings) ——
r1, topo, queso, form = word('rato'), word('topo'), word('queso'), word('formaggio')
apr, poco1, a_, poco2 = word('aprendemos'), word('poco'), word('a', 35.7), word('poco', 35.95)
una, pal, otra, mas = word('una'), word('palabra'), word('otra'), word('más')
en, ita, can = word('en', 42.0), word('italiano'), word('cantarás')
def V(text, t0, t1, lang): return {'w': text, 't0': t0, 't1': t1, 'lang': lang, 'who': 'paco' if lang == 'es' else 'milo'}
def W_(text, w0, w1=None, lang='es', who='both'): return {'w': text, 't0': w0['t0'], 't1': (w1 or w0)['t1'], 'lang': lang, 'who': who}
refrain = [
    # "Gato, gatto, ratón, topo, queso, formaggio": windowed pass (28.0–34.5 s); the first "gato" starts after Milo's
    # "formaggio" ends (28.66 s)
    {'id': 'v0', 't0': 28.72, 't1': 30.36, 'kind': 'vocab', 'words': [V('Gato', 28.72, 29.3, 'es'), V('gatto', 29.34, 30.36, 'it')],
     'uncertain': True, 'note': 'the first "gato" (28.7–29.3 s) is the weakest word of the refrain (0.55–0.66)'},
    {'id': 'v1', 't0': 30.38, 't1': topo['t1'], 'kind': 'vocab', 'words': [V('Ratón', 30.38, topo['t0'] - .02, 'es'), V('topo', topo['t0'] - .12, topo['t1'], 'it')]},
    {'id': 'v2', 't0': queso['t0'], 't1': form['t1'], 'kind': 'vocab', 'words': [V('queso', queso['t0'], queso['t1'], 'es'), V('formaggio', form['t0'], form['t1'], 'it')]},
    {'id': 'r1', 't0': apr['t0'], 't1': poco2['t1'], 'kind': 'line', 'lang': 'es', 'who': 'both',
     'words': [W_('Aprendemos', apr), W_('poco', poco1), W_('a', a_), W_('poco', poco2)], 'tr': {'lang': 'it', 'text': 'Impariamo poco a poco'}},
    {'id': 'r2', 't0': una['t0'], 't1': env_end(mas['t1'], 41.2), 'kind': 'line', 'lang': 'es', 'who': 'both',
     'words': [W_('Una', una), W_('palabra,', pal), W_('otra', otra), W_('más', mas)], 'tr': {'lang': 'it', 'text': "Una parola, un'altra ancora"}},
    {'id': 'r3', 't0': en['t0'], 't1': env_end(can['t1'], 44.4), 'kind': 'line', 'lang': 'es', 'who': 'both',
     'words': [W_('En', en), W_('italiano', ita), W_('cantarás', can)], 'tr': {'lang': 'it', 'text': 'In italiano canterai'}},
]
# —— after the instrumental break (52.7 s on): Q&A on "amigo" ——
outro = [
    L('q1', 'paco', 'es', [('¿Cómo', 53.54, 53.76), ('se', 53.76, 53.8), ('dice', 53.8, 54.0), ('amigo?', 54.0, 54.4)], 'Come si dice «amigo»?'),
    L('q2', 'milo', 'it', [('Amico!', 55.86, 56.32)], '¡Amigo!', True, 'the Italian pass hears "amico", the Spanish pass "amigo"'),
    L('q3', 'paco', 'it', [('Grazie,', 57.62, 57.92), ('amico!', 58.08, 58.32)], '¡Gracias, amigo!', True,
      'the Spanish pass hears "gracias, amigo", the Italian pass "grazie, amica": language not settled'),
]
lines = dialogue + refrain + outro
for l in lines:   # vocab-kind lines carry no translation line
    if l['kind'] == 'vocab': l.pop('tr', None)
# sung speaker tags "Character 1 / 2" (move the mouth, not subtitled)
tags = [('paco', 8.56, 9.2), ('milo', 10.48, 11.18), ('milo', 12.94, 13.7), ('paco', 16.5, 17.2), ('milo', 18.46, 19.2), ('paco', 20.42, 21.22),
        ('milo', 22.48, 23.26), ('paco', 24.42, 25.22), ('milo', 26.6, 27.26), ('paco', 52.7, 53.5), ('milo', 54.64, 55.54), ('paco', 56.74, 57.54)]
sing = [{'who': w, 't0': a, 't1': b, 'kind': 'tag', 'text': 'Character ' + ('uno' if w == 'paco' else 'dos')} for (w, a, b) in tags]
for l in lines:
    for w in l['words']:
        for p in (['paco', 'milo'] if w['who'] == 'both' else [w['who']]):
            sing.append({'who': p, 't0': w['t0'], 't1': w['t1'], 'kind': 'word', 'text': w['w'], 'lang': w['lang']})
sing.sort(key=lambda s: (s['t0'], s['who']))
vocab = [
    {'es': 'gato', 'it': 'gatto', 'obj': 'cat', 't_es': 17.84, 't_it': 19.3},
    {'es': 'ratón', 'it': 'topo', 'obj': 'mouse', 't_es': 21.86, 't_it': 23.3},
    {'es': 'queso', 'it': 'formaggio', 'obj': 'cheese', 't_es': 26.06, 't_it': 27.38},
    {'es': 'amigo', 'it': 'amico', 'obj': 'handshake', 't_es': 54.0, 't_it': 55.86},
]
out = {'source': 'transcript_vocals_windows.json + transcript_vocals.json (es) + vocal_env.json; speakers from the sung tags, confirmed by the user',
       'lines': lines, 'sing': sing, 'vocab': vocab}
json.dump(out, open(os.path.join(ROOT, 'episodes', 'ep01', 'lyrics.json'), 'w'), indent=1, ensure_ascii=False)
for l in lines: print(f"{l['t0']:6.2f}-{l['t1']:6.2f} {l['id']:3s} {'?' if l.get('uncertain') else ' '} " + ' '.join(f"{w['w']}[{w['who'][0]}:{w['t0']:.2f}]" for w in l['words']))
