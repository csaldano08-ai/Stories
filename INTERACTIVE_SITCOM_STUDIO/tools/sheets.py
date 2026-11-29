#!/usr/bin/env python3
# compose the sheets of the given concepts from character_lab/renders/<C>/ into delivery/
import json, subprocess, sys, os
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); M = json.load(open(f'{P}/character_lab/concepts.json'))
for c in sys.argv[1:]:
    m = M[c]; subprocess.run([sys.executable, f'{P}/tools/compose.py', f'{P}/character_lab/renders/{c}', c, m['title'], m['style'], m['palette'], f'{P}/delivery/_tmp'], check=True)
    for k, d in [('character_sheet', 'character_sheets'), ('expression_sheet', 'expression_sheets')]: os.replace(f'{P}/delivery/_tmp/{k}_{c}.jpg', f'{P}/delivery/{d}/{k}_{c}.jpg')
