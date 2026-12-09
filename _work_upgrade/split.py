import sys, os, re
base = os.path.dirname(os.path.abspath(__file__))
def split(path):
    txt = open(path, encoding='utf-8').read().replace('\r\n', '\n')
    lessons, cur, infence = [], None, False
    for line in txt.split('\n'):
        if re.match(r'^\s*```', line): infence = not infence
        if not infence and line.startswith('# '):
            cur = [line]; lessons.append(cur)
        elif cur is not None: cur.append(line)
    return ['\n'.join(l).rstrip('\n') + '\n' for l in lessons]
if __name__ == '__main__':
    for trk in ['math', 'py']:
        ls = split(os.path.join(base, trk, 'original.md'))
        for i, l in enumerate(ls):
            open(os.path.join(base, trk, 'orig', f'{i+1:02d}.md'), 'w', encoding='utf-8', newline='\n').write(l)
        print(trk, len(ls))
