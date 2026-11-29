#!/usr/bin/env python3
"""compose.py — tile the lab renders of ONE concept into its character sheet and expression sheet.
usage: compose.py <renders dir> <concept id> <title> <style line> <palette hex,...> <out dir>
expects <dir>/sheet_0..7.jpg (views of views.js) and <dir>/expr_0..9.jpg"""
import sys, os
from PIL import Image, ImageDraw, ImageFont
d, cid, title, style, pal, out = sys.argv[1:7]
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../shared/fonts/')
def font(n, s):
    for f in [n]:
        p = F + f
        if os.path.exists(p): return ImageFont.truetype(p, s)
    return ImageFont.load_default()
f_t, f_s, f_l = font('barlow-condensed-latin-800-normal.woff2', 76), font('inter-latin-600-normal.woff2', 24), font('barlow-condensed-latin-600-normal.woff2', 30)
LAB = ['FRONTE', '3/4', 'PROFILO', 'RETRO', 'VOLTO', 'MANI · PRESA TELEFONO', 'POSA', 'WIREFRAME REALE + RIG']
EXP = ['NEUTRO', 'FELICE', 'INNAMORATO', 'IMBARAZZATO', 'PREOCCUPATO', 'ARRABBIATO', 'SORPRESO', 'CONFUSO', 'TERRORIZZATO', 'DETERMINATO']
def header(W, h, sub):
    im = Image.new('RGB', (W, h), '#0b0b0d'); g = ImageDraw.Draw(im)
    g.text((40, 22), f'CONCEPT {cid} — {title}', font=f_t, fill='#f4f1ea'); g.text((44, 112), sub, font=f_s, fill='#9a978f'); return im
os.makedirs(out, exist_ok=True)
# character sheet: 4×2 views + palette strip
V = [Image.open(f'{d}/sheet_{i}.jpg') for i in range(8)]
w, h = V[0].size; W = w * 4; H0 = 170; PH = 130
sheet = Image.new('RGB', (W, H0 + h * 2 + PH), '#0b0b0d'); sheet.paste(header(W, H0, style), (0, 0))
g = ImageDraw.Draw(sheet)
for i, v in enumerate(V):
    x, y = (i % 4) * w, H0 + (i // 4) * h; sheet.paste(v, (x, y))
    g.rectangle([x, y, x + w - 1, y + h - 1], outline='#0b0b0d', width=3)
    tw = g.textlength(LAB[i], font=f_l); g.rectangle([x + 14, y + 14, x + 34 + tw, y + 56], fill='#0b0b0dcc'); g.text((x + 24, y + 18), LAB[i], font=f_l, fill='#f4f1ea')
cols = pal.split(','); sw = (W - 80) // len(cols); y = H0 + h * 2 + 18
for i, c in enumerate(cols):
    g.rectangle([40 + i * sw, y, 40 + (i + 1) * sw - 12, y + 62], fill=c); g.text((40 + i * sw, y + 68), c.upper(), font=f_s, fill='#9a978f')
sheet.save(f'{out}/character_sheet_{cid}.jpg', quality=92)
# expression sheet: 5×2 close-ups
E = [Image.open(f'{d}/expr_{i}.jpg') for i in range(10)]
ew, eh = E[0].size; ES = Image.new('RGB', (ew * 5, H0 + eh * 2), '#0b0b0d'); ES.paste(header(ew * 5, H0, 'Dieci espressioni dallo stesso volto: controlli facciali condivisi (sopracciglia, palpebre, sguardo, bocca, guance, effetti)'), (0, 0))
g = ImageDraw.Draw(ES)
for i, e in enumerate(E):
    x, y = (i % 5) * ew, H0 + (i // 5) * eh; ES.paste(e, (x, y)); g.rectangle([x, y, x + ew - 1, y + eh - 1], outline='#0b0b0d', width=3)
    tw = g.textlength(f'{i+1}. {EXP[i]}', font=f_l); g.rectangle([x + 12, y + eh - 58, x + 32 + tw, y + eh - 14], fill='#0b0b0d'); g.text((x + 22, y + eh - 55), f'{i+1}. {EXP[i]}', font=f_l, fill='#f4f1ea')
ES.save(f'{out}/expression_sheet_{cid}.jpg', quality=92)
print('ok', cid)
