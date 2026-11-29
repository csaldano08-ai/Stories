"""Build episodes/ep01/lyrics.json — the single source for lip-sync, karaoke, SRT and ASS.

Word timings come from faster-whisper on the isolated vocal stem (audio/analysis/transcript_vocals.json, Spanish pass);
phrase ends from the vocal envelope (audio/analysis/vocal_env.json). Speakers: the user confirmed "the mouse asks, the cat
answers" (Paco = Character 1, Milo = Character 2); untagged lines follow the same logic (Spanish word → Paco, Italian
answer → Milo), refrains are shared. Uncertain items carry "uncertain": true and are listed in audio/AUDIO_NOTES.md.
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(ROOT, 'audio', 'analysis')
tv = json.load(open(os.path.join(A, 'transcript_vocals.json')))['es']
env = json.load(open(os.path.join(A, 'vocal_env.json')))
E, fps = env['env'], env['fps']
W = [w for s in tv for w in s['words']]
def word(text, t0=None, t1=None):
    """first transcript word whose text starts with `text` (case/punctuation-insensitive), optionally after t0"""
    k = lambda s: ''.join(c for c in s.lower() if c.isalpha())
    for w in W:
        if k(w['w']).startswith(k(text)) and (t0 is None or w['t0'] >= t0 - .05):
            return w
    raise SystemExit(f'word not found: {text}')
def env_end(t, limit):   # extend to where the voice actually stops (env < .2), at most `limit`
    i = int(t * fps)
    while i < len(E) and E[i] > .2 and i / fps < limit: i += 1
    return round(i / fps, 3)
def env_min(a, b):       # quietest frame between a and b (phrase split)
    i0, i1 = int(a * fps), int(b * fps); j = min(range(i0, i1), key=lambda i: E[i]); return round(j / fps, 3)

r1, r2 = word('rato'), word('rato', 30.4); topo = word('topo'); queso = word('queso'); form = word('formaggio')
apr, poco1, a_, poco2 = word('aprendemos'), word('poco'), word('a', 35.7), word('poco', 35.95)
una, pal, otra, mas = word('una'), word('palabra'), word('otra'), word('más')
en, ita, can = word('en', 42.0), word('italiano'), word('cantarás')
split = env_min(21.0, 24.0)

def W_(text, w0, w1=None, lang='es', who='both'):
    return {'w': text, 't0': w0['t0'], 't1': (w1 or w0)['t1'], 'lang': lang, 'who': who}

lines = [
    {'id': 'v1', 't0': r1['t0'], 't1': topo['t1'], 'kind': 'vocab', 'words': [
        W_('Ratón', r1, r2, 'es', 'paco') | {'t1': topo['t0'] - .02},
        W_('topo', topo, None, 'it', 'milo') | {'t0': topo['t0'] - .12}]},
    {'id': 'v2', 't0': queso['t0'], 't1': form['t1'], 'kind': 'vocab', 'words': [
        W_('queso', queso, None, 'es', 'paco'),
        W_('formaggio', form, None, 'it', 'milo')]},
    {'id': 'r1', 't0': apr['t0'], 't1': poco2['t1'], 'kind': 'line', 'lang': 'es', 'who': 'both',
     'words': [W_('Aprendemos', apr), W_('poco', poco1), W_('a', a_), W_('poco', poco2)], 'tr': {'lang': 'it', 'text': 'Impariamo poco a poco'}},
    {'id': 'r2', 't0': una['t0'], 't1': env_end(mas['t1'], 41.2), 'kind': 'line', 'lang': 'es', 'who': 'both',
     'words': [W_('Una', una), W_('palabra,', pal), W_('otra', otra), W_('más', mas)], 'tr': {'lang': 'it', 'text': "Una parola, un'altra ancora"}},
    {'id': 'r3', 't0': en['t0'], 't1': env_end(can['t1'], 44.4), 'kind': 'line', 'lang': 'es', 'who': 'both',
     'words': [W_('En', en), W_('italiano', ita), W_('cantarás', can)], 'tr': {'lang': 'it', 'text': 'In italiano canterai'}},
    # after the instrumental break (52.7 s on): Q&A on "amigo"
    {'id': 'q1', 't0': 53.54, 't1': 54.4, 'kind': 'line', 'lang': 'es', 'who': 'paco',
     'words': [{'w': '¿Cómo', 't0': 53.54, 't1': 53.76, 'lang': 'es', 'who': 'paco'}, {'w': 'se', 't0': 53.76, 't1': 53.8, 'lang': 'es', 'who': 'paco'},
               {'w': 'dice', 't0': 53.8, 't1': 54.0, 'lang': 'es', 'who': 'paco'}, {'w': 'amigo?', 't0': 54.0, 't1': 54.4, 'lang': 'es', 'who': 'paco'}],
     'tr': {'lang': 'it', 'text': 'Come si dice «amigo»?'}},
    {'id': 'q2', 't0': 55.86, 't1': 56.32, 'kind': 'line', 'lang': 'it', 'who': 'milo',
     'words': [{'w': 'Amico!', 't0': 55.86, 't1': 56.32, 'lang': 'it', 'who': 'milo'}], 'tr': {'lang': 'es', 'text': '¡Amigo!'}},
    {'id': 'q3', 't0': 57.62, 't1': 58.32, 'kind': 'line', 'lang': 'it', 'who': 'paco', 'uncertain': True,
     'words': [{'w': 'Grazie,', 't0': 57.62, 't1': 57.92, 'lang': 'it', 'who': 'paco'}, {'w': 'amico!', 't0': 58.08, 't1': 58.32, 'lang': 'it', 'who': 'paco'}],
     'tr': {'lang': 'es', 'text': '¡Gracias, amigo!'}},
]
# who sings when (drives the mouths): words above + vocalise and the sung speaker tags (not subtitled)
sing = [
    {'who': 'milo', 't0': 8.63, 't1': 14.3, 'kind': 'vocalise'},
    {'who': 'milo', 't0': 16.63, 't1': split, 'kind': 'vocalise'},
    {'who': 'paco', 't0': split, 't1': 28.4, 'kind': 'vocalise'},
    {'who': 'paco', 't0': 28.5, 't1': 29.98, 'kind': 'tag', 'text': 'Character uno'},
    {'who': 'paco', 't0': 52.7, 't1': 53.5, 'kind': 'tag', 'text': 'Character uno'},
    {'who': 'milo', 't0': 54.8, 't1': 55.54, 'kind': 'tag', 'text': 'Character dos'},
    {'who': 'paco', 't0': 56.74, 't1': 57.54, 'kind': 'tag', 'text': 'Character uno'},
]
for L in lines:
    for w in L['words']:
        who = w['who']
        for p in (['paco', 'milo'] if who == 'both' else [who]):
            sing.append({'who': p, 't0': w['t0'], 't1': w['t1'], 'kind': 'word', 'text': w['w'], 'lang': w['lang']})
sing.sort(key=lambda s: (s['t0'], s['who']))
vocab = [
    {'es': 'ratón', 'it': 'topo', 'obj': 'mouse', 't_es': lines[0]['words'][0]['t0'], 't_it': lines[0]['words'][1]['t0']},
    {'es': 'queso', 'it': 'formaggio', 'obj': 'cheese', 't_es': lines[1]['words'][0]['t0'], 't_it': lines[1]['words'][1]['t0']},
    {'es': 'amigo', 'it': 'amico', 'obj': 'handshake', 't_es': 54.0, 't_it': 55.86},
]
out = {'source': 'transcript_vocals.json (es) + vocal_env.json; speakers confirmed by the user', 'vocalise_split': split,
       'lines': lines, 'sing': sing, 'vocab': vocab}
json.dump(out, open(os.path.join(ROOT, 'episodes', 'ep01', 'lyrics.json'), 'w'), indent=1, ensure_ascii=False)
print('vocalise split at', split)
for L in lines: print(f"{L['t0']:6.2f}-{L['t1']:6.2f} {L['id']:3s} " + ' '.join(f"{w['w']}[{w['who'][0]}:{w['t0']:.2f}]" for w in L['words']))
