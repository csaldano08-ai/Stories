"""Export subtitles from episodes/ep01/lyrics.json (the same timings as the burned-in karaoke).

  python3 tools/make_subs.py [--end 44.6] [--name ep01_preview]
writes subtitles/<name>_es-it.srt   two lines per cue: the sung line, then its translation
       subtitles/<name>_es-it.ass   karaoke (\\k per word), Spanish gold, Italian green, blue box, 1080×1920
Vocalise and the sung speaker tags ("Character uno/dos") are not subtitled (see audio/AUDIO_NOTES.md).
"""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
END = float(args[args.index('--end') + 1]) if '--end' in args else 1e9
NAME = args[args.index('--name') + 1] if '--name' in args else 'ep01'
LYR = args[args.index('--lyrics') + 1] if '--lyrics' in args else os.path.join('episodes', 'ep01', 'lyrics.json')
L = json.load(open(os.path.join(ROOT, LYR)))['lines']
L = [l for l in L if l['t0'] < END]

def span(i):   # same rule as the burned-in karaoke: in 0.35 s early, hold ≥ 1.8 s and the line + 0.6 s,
    l = L[i]; b = max(l['t1'] + .6, l['t0'] + 1.8)   # out 0.3 s before the next line; the next cue starts where this one ends
    if i + 1 < len(L): b = min(b, L[i + 1]['t0'] - .3)
    a = max(0, l['t0'] - .35)
    if i > 0: a = max(a, span(i - 1)[1])
    return a, min(b, END)

def srt_t(t): h, r = divmod(t, 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)) % 1000:03d}'
def ass_t(t): h, r = divmod(t, 3600); m, s = divmod(r, 60); return f'{int(h)}:{int(m):02d}:{s:05.2f}'

os.makedirs(os.path.join(ROOT, 'subtitles'), exist_ok=True)
sep = lambda l: ' · ' if l['kind'] == 'vocab' else ' '
with open(os.path.join(ROOT, 'subtitles', f'{NAME}_es-it.srt'), 'w', encoding='utf-8') as f:
    for i, l in enumerate(L):
        a, b = span(i)
        text = sep(l).join(w['w'] for w in l['words'])
        tr = l.get('tr', {}).get('text')
        f.write(f"{i + 1}\n{srt_t(a)} --> {srt_t(b)}\n{text}\n" + (f"{tr}\n" if tr else '') + "\n")

GOLD, GREEN, CREAM = '&H004EC1F2', '&H006FC28D', '&H50E0EFF6'
BOX = '&H24634C35'   # Mediterranean blue #354C63 with ~14 % transparency (AABBGGRR)
head = f"""[Script Info]
Title: Paco & Milo — Italiano Cantando · {NAME}
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ES,Quicksand,66,{GOLD},{CREAM},{BOX},{BOX},-1,0,0,0,100,100,0,0,3,14,0,2,60,60,380,1
Style: IT,Quicksand,66,{GREEN},{CREAM},{BOX},{BOX},-1,0,0,0,100,100,0,0,3,14,0,2,60,60,380,1
Style: TR_ES,Quicksand,42,{GOLD},{GOLD},{BOX},{BOX},-1,0,0,0,100,100,0,0,3,10,0,2,60,60,312,1
Style: TR_IT,Quicksand,42,{GREEN},{GREEN},{BOX},{BOX},-1,0,0,0,100,100,0,0,3,10,0,2,60,60,312,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
with open(os.path.join(ROOT, 'subtitles', f'{NAME}_es-it.ass'), 'w', encoding='utf-8') as f:
    f.write(head)
    for i, l in enumerate(L):
        a, b = span(i)
        style = 'ES' if l.get('lang', l['words'][0]['lang']) == 'es' else 'IT'
        parts, cur = [], a
        for k, w in enumerate(l['words']):
            if w['t0'] > cur + .005: parts.append(f"{{\\k{round((w['t0'] - cur) * 100)}}}")   # silent gap before the word
            nxt = l['words'][k + 1]['t0'] if k + 1 < len(l['words']) else w['t1']
            col = GOLD if w['lang'] == 'es' else GREEN
            parts.append(f"{{\\1c{col}\\kf{max(1, round((nxt - w['t0']) * 100))}}}{w['w']}" + (sep(l) if k + 1 < len(l['words']) else ''))
            cur = nxt
        who = '/'.join(sorted({w['who'] for w in l['words']}))
        note = ' (uncertain)' if l.get('uncertain') else ''
        f.write(f"Dialogue: 1,{ass_t(a)},{ass_t(b)},{style},{who}{note},0,0,0,,{''.join(parts)}\n")
        if l.get('tr'):
            f.write(f"Dialogue: 0,{ass_t(a)},{ass_t(b)},TR_{l['tr']['lang'].upper()},,0,0,0,,{l['tr']['text']}\n")
print(f'subtitles/{NAME}_es-it.srt + .ass: {len(L)} cues (end {END if END < 1e9 else "full"})')
