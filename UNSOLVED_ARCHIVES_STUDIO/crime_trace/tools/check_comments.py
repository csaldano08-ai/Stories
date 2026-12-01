"""check_comments.py — finds code swallowed by a // comment placed in the middle of a one-line statement list
(e.g. `a(); // note b();` — b() never runs). It happened four times in this lab (props.add, the footstep
alternation, a light, a camera aspect). Run before committing; exit code 1 if anything is found.
usage: python3 tools/check_comments.py [files...]   (default: engine/*.js lab/src/*.js)"""
import re, sys, glob, os
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
files = sys.argv[1:] or sorted(glob.glob('engine/*.js') + glob.glob('lab/src/*.js'))
CODE = re.compile(r'[;)]\s*$|\b(const|let|var|return|if|for)\b\s*[\w({\[]|\w+\.\w+\(.*\)\s*;|\b\w+\s*=\s*[^=]')
bad = 0
for p in files:
    for n, line in enumerate(open(p, encoding='utf-8').read().split('\n'), 1):
        for m in re.finditer(r'(?<![:\'"`/])//', line):
            pre = line[:m.start()]
            if pre.count("'") % 2 or pre.count('"') % 2 or pre.count('`') % 2 or not pre.strip(): break
            tail = line[m.end():]
            if '//' in tail: tail = tail.split('//')[0]
            if re.search(r';\s*\w[\w.]*\s*(\(|=)', tail) or re.search(r'\w\.\w+\([^)]*\);', tail) or re.search(r'\b[A-Za-z_]\w*\s*=(?![=>])[^;]*;\s*$', tail):
                print(f'{p}:{n}: code after // ? → {tail.strip()[:110]}'); bad += 1
            break
print('ok' if not bad else f'{bad} suspicious line(s)'); sys.exit(1 if bad else 0)
