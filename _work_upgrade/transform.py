import os, re, sys
base = os.path.dirname(os.path.abspath(__file__))
def to_callout(tag, lines):
    out = [f'> [!{tag}]']
    for l in lines:
        out.append('>' if not l.strip() else '> ' + l)
    while out and out[-1] == '>': out.pop()
    return out
def transform(txt):
    lines = txt.split('\n'); out = []; i = 0; infence = False
    while i < len(lines):
        ln = lines[i]
        if re.match(r'^\s*```', ln): infence = not infence
        if not infence and ln.strip() in ('## Try it', '### Interview angle'):
            tag = 'TRY' if 'Try' in ln else 'INTERVIEW'
            j = i + 1; f2 = False; body = []
            while j < len(lines):
                l2 = lines[j]
                if re.match(r'^\s*```', l2): f2 = not f2
                if not f2 and re.match(r'^#{1,3} ', l2): break
                body.append(l2); j += 1
            while body and not body[0].strip(): body.pop(0)
            while body and not body[-1].strip(): body.pop()
            out += to_callout(tag, body) + ['']
            i = j; continue
        out.append(ln); i += 1
    return '\n'.join(out)
trk = sys.argv[1]
src = os.path.join(base, trk, 'orig'); dst = os.path.join(base, trk, 'new')
for fn in sorted(os.listdir(src)):
    t = open(os.path.join(src, fn), encoding='utf-8').read()
    open(os.path.join(dst, fn), 'w', encoding='utf-8', newline='\n').write(transform(t))
print('ok')
