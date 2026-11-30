"""Forced alignment of a VERIFIED script onto the isolated vocal stem (reusable for every episode).

Whisper is good at WHAT is sung but its word times drift in rap (up to 0.6 s on episode 3). Once the words are verified,
this aligns them with the multilingual MMS forced-alignment model (wav2vec2 CTC, Hugging Face
MahmoudAshraf/mms-300m-1130-forced-aligner — the same MMS-FA weights torchaudio ships) and torchaudio.functional.forced_align,
on the vocal stem only.

Input  : a JSON script  {"lines": [{"id": "q1", "who": "paco", "lang": "es", "text": "¿Cómo se dice camiseta?", "win": [9.3, 11.4]}, ...]}
         "win" (optional) bounds where the line may sit (from the voiced spans); omit it to align the whole stem in one pass.
Output : the same lines with words [{"w", "t0", "t1", "score"}] -> --out file.
Run    : tools/sepvenv/bin/python tools/forced_align.py <stem.flac> <script.json> --out <aligned.json>
"""
import argparse, json, re, unicodedata
import torch, torchaudio

ap = argparse.ArgumentParser(); ap.add_argument('stem'); ap.add_argument('script'); ap.add_argument('--out', required=True)
a = ap.parse_args()
S = json.load(open(a.script))
from transformers import Wav2Vec2ForCTC, AutoTokenizer
import os
REPO = 'MahmoudAshraf/mms-300m-1130-forced-aligner'; CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models', 'hf')
model = Wav2Vec2ForCTC.from_pretrained(REPO, cache_dir=CACHE).eval(); vocab = AutoTokenizer.from_pretrained(REPO, cache_dir=CACHE).get_vocab()
BLANK = vocab.get('<blank>', vocab.get('<pad>', 0))
w, sr = torchaudio.load(a.stem); w = torchaudio.functional.resample(w.mean(0, keepdim=True), sr, 16000); sr = 16000

def norm(word):   # romanise for the MMS character set: lowercase a-z and apostrophe
    s = unicodedata.normalize('NFKD', word.lower()); s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z']", '', s)

def align(lines, A, B):
    words = [(li, ww) for li, L in enumerate(lines) for ww in L['text'].split()]
    toks = [norm(ww) for _, ww in words]
    keep = [i for i, t in enumerate(toks) if t]
    seg = w[:, int(A * sr):int(B * sr)]
    seg = (seg - seg.mean()) / (seg.std() + 1e-7)
    with torch.inference_mode():
        em = torch.log_softmax(model(seg).logits, dim=-1)
    ids, owner = [], []
    for k, i in enumerate(keep):
        for ch in toks[i]:
            if ch in vocab: ids.append(vocab[ch]); owner.append(k)
    ali, sc = torchaudio.functional.forced_align(em, torch.tensor([ids], dtype=torch.int32), blank=BLANK)
    ali, sc = ali[0], sc[0].exp()
    ratio = seg.shape[1] / em.shape[1] / sr
    # walk the frame path: each non-blank run that advances the target index belongs to target token j
    first = [None] * len(ids); last = [None] * len(ids); prob = [[] for _ in ids]; j = -1; prev = BLANK
    for f, (tk, p) in enumerate(zip(ali.tolist(), sc.tolist())):
        if tk != BLANK and (tk != prev or j < 0):
            j += 1
        if tk != BLANK and j < len(ids): first[j] = f if first[j] is None else first[j]; last[j] = f; prob[j].append(p)
        prev = tk
    res = [[] for _ in lines]
    for k, i in enumerate(keep):
        js = [q for q, o in enumerate(owner) if o == k and first[q] is not None]
        if not js: continue
        t0 = A + first[js[0]] * ratio; t1 = A + (last[js[-1]] + 1) * ratio
        ps = [p for q in js for p in prob[q]]
        res[words[i][0]].append({'w': words[i][1], 't0': round(t0, 3), 't1': round(t1, 3), 'score': round(sum(ps) / len(ps), 3)})
    return res

out = []
groups = {}
for L in S['lines']: groups.setdefault(tuple(L.get('win', [0, w.shape[1] / sr])), []).append(L)
for (A, B), Ls in groups.items():
    for L, ws in zip(Ls, align(Ls, A, B)): out.append({**L, 'words': ws})
out.sort(key=lambda L: L['words'][0]['t0'] if L['words'] else 0)
json.dump({'source': 'torchaudio MMS_FA forced alignment on the vocal stem', 'lines': out}, open(a.out, 'w'), ensure_ascii=False, indent=1)
for L in out: print(f"{L['id']:4s} {L['who']:5s} " + ' '.join(f"{x['w']}@{x['t0']:.2f}-{x['t1']:.2f}({x['score']:.2f})" for x in L['words']))
