import os, sys
base = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(base)
ORDERS = {
 'math': (['01','02','03','N1','04','05','06','N2','07','08','N3','09','N4','10','11','12','N5'], 'math-for-ml.md'),
 'py': ([f'{i:02d}' for i in range(1, 12)], 'python-for-ml.md'),
}
for trk in sys.argv[1:] or ORDERS:
    order, name = ORDERS[trk]
    parts = []
    for k in order:
        p_new = os.path.join(base, trk, 'new', k + '.md')
        p_old = os.path.join(base, trk, 'orig', k + '.md')
        p = p_new if os.path.exists(p_new) else (p_old if os.path.exists(p_old) else None)
        if p is None: continue
        t = open(p, encoding='utf-8-sig').read().replace('\r\n', '\n').strip('\n') + '\n'
        parts.append(t)
    out = '\n'.join(parts).replace('\n', '\r\n')
    with open(os.path.join(root, 'content', name), 'w', encoding='utf-8', newline='') as f:
        f.write(out)
    print(trk, 'assembled', len(parts), 'lessons')
