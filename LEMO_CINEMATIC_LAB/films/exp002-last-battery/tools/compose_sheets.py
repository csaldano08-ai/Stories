#!/usr/bin/env python3
"""Tile the rendered model-sheet views (bible/views/*.jpg, made by tools/sheets.sh with the real scene code) into
model sheets: bible/sheet_robot.jpg, bible/sheet_dog.jpg. Labels in Inter."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageOps

H = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = os.path.join(H, 'bible', 'views')
F = lambda w, s: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', s)
W, HH = 3840, 2160
BG, INK, DIM, ACC = '#e9ebec', '#15181b', '#5b6166', '#c98a00'

def crop(name, box=None, size=None):
    p = os.path.join(V, name + '_0.jpg')
    if not os.path.exists(p): return None
    im = Image.open(p).convert('RGB')
    if box:
        w, h = im.size; im = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    if size: im = ImageOps.fit(im, size, Image.LANCZOS)
    return im

def sheet(out, title, sub, rows):
    S = Image.new('RGB', (W, HH), BG); d = ImageDraw.Draw(S)
    d.text((70, 50), title, font=F('Bold', 84), fill=INK); d.text((74, 160), sub, font=F('Regular', 38), fill=DIM)
    d.line((60, 230, W - 60, 230), fill=INK, width=4)
    y = 270
    for head, items, hgt in rows:
        d.text((70, y), head.upper(), font=F('SemiBold', 34), fill=ACC); y += 54
        n = len(items); gap = 24; w = (W - 140 - gap * (n - 1)) // n; x = 70
        for name, box, lab in items:
            im = crop(name, box, (w, hgt))
            if im: S.paste(im, (x, y))
            else: d.rectangle((x, y, x + w, y + hgt), outline=DIM, width=3); d.text((x + 20, y + 20), 'missing: ' + name, font=F('Regular', 28), fill=DIM)
            d.text((x + 6, y + hgt + 10), lab, font=F('Medium', 30), fill=INK); x += w + gap
        y += hgt + 70
    S.save(out, quality=92); print('wrote', out)

FULL = (.3, .03, .7, .97)
sheet(os.path.join(H, 'bible', 'sheet_robot.jpg'), 'THE ROBOT', 'Model sheet  ·  "The Last Battery"  ·  rigid bricks on joints  ·  screen face: glowing lenses + sliding, tilting lids  ·  claw: 2 fingers + 1 thumb  ·  chest hatch + battery bay  ·  side power port', [
    ('turnaround  ·  rig (red = IK joints, orange = end effectors, blue = spine / neck)', [('robot_y0', FULL, 'front'), ('robot_y35', FULL, 'three-quarter'), ('robot_y90', FULL, 'profile'), ('robot_y180', FULL, 'back'), ('robot_rig', FULL, 'rig')], 740),
    ('expressions (eyes, lids, head)', [(f'robot_e_{e}', (.22, .02, .78, .98), e) for e in ['neutral', 'curious', 'worried', 'hesitant', 'fading', 'off', 'waking', 'happy']], 340),
    ('mechanics', [('robot_p_bay', (.1, .02, .9, .98), 'hatch open · battery in its bay'), ('robot_p_grip', (.1, .02, .9, .98), 'claw grip on the battery'), ('robot_p_kneel', (.25, .02, .75, .98), 'kneel (IK, feet planted)'), ('robot_p_reach', (.25, .02, .75, .98), 'reach')], 420),
])
sheet(os.path.join(H, 'bible', 'sheet_dog.jpg'), 'THE ROBOT DOG', 'Model sheet  ·  four two-bone legs (IK, planted paws)  ·  hinged ears, jaw and a 4-link tail  ·  battery hatch on the back  ·  status LED on the chest (red = empty, green = powered)', [
    ('turnaround  ·  rig', [('dog_y0', (.25, .1, .75, .95), 'front'), ('dog_y35', (.2, .1, .8, .95), 'three-quarter'), ('dog_y90', (.15, .1, .85, .95), 'profile'), ('dog_y180', (.25, .1, .75, .95), 'back'), ('dog_rig', (.15, .1, .85, .95), 'rig')], 640),
    ('expressions (eyes, lids, ears, jaw, LED)', [(f'dog_e_{e}', (.15, .02, .85, .98), e) for e in ['off', 'waking', 'alert', 'happy', 'bite']], 420),
    ('mechanics  ·  scale', [('dog_p_lie', (.15, .15, .85, .95), 'powered off, lying (LED red)'), ('dog_p_hatch', (.1, .02, .9, .98), 'hatch open · battery seated'), ('dog_p_wag', (.15, .1, .85, .95), 'tail up, wag'), ('pair', (.15, .05, .85, .95), 'scale: robot and dog')], 480),
])
