#!/usr/bin/env python3
"""tile.py out.jpg w img1 img2 ... — tile vertical frames side by side at width w each (with the file stem as caption)."""
import sys, os
from PIL import Image, ImageDraw
out, w, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f) for f in files]; h = int(ims[0].height * w / ims[0].width)
T = Image.new('RGB', (w * len(ims), h + 24), (20, 20, 20)); d = ImageDraw.Draw(T)
for i, (f, im) in enumerate(zip(files, ims)): T.paste(im.resize((w, h)), (i * w, 24)); d.text((i * w + 6, 4), os.path.basename(f), fill=(255, 255, 255))
T.save(out, quality=88)
