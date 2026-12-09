import re, sys, subprocess, os
base = os.path.dirname(os.path.abspath(__file__))
env = dict(os.environ, PYTHONPATH=os.path.join(base, 'stubs'), PYTHONIOENCODING='utf-8')
for f in sys.argv[1:]:
    lines = open(f, encoding='utf-8').read().replace('\r\n', '\n').split('\n')
    lesson, in_try, blocks, cur = '', False, [], None
    fence = False
    for ln in lines:
        if re.match(r'^\s*```', ln): fence = not fence
        if ln.startswith('# ') and not fence: lesson = ln[2:]
        if re.match(r'^>\s*\[!TRY\]', ln): in_try = True; continue
        if in_try and not ln.startswith('>'): in_try = False
        if in_try:
            body = ln[1:]; body = body[1:] if body.startswith(' ') else body
            if cur is None and re.match(r'^```python', body): cur = []; continue
            if cur is not None and body.startswith('```'): blocks.append((lesson, '\n'.join(cur))); cur = None; continue
            if cur is not None: cur.append(body)
    print(f, len(blocks), 'TRY python blocks')
    for lesson, code in blocks:
        if re.search(r'^\s*(import torch|from torch|from google)', code, re.M) or 'torch.' in code:
            print('  SKIP (torch/colab):', lesson[:60]); continue
        r = subprocess.run([sys.executable, '-c', code], capture_output=True, text=True, timeout=120, env=env, cwd=base, encoding='utf-8')
        status = 'OK ' if r.returncode == 0 else 'FAIL'
        print(f'  {status} {lesson[:60]}')
        if r.returncode != 0: print(r.stderr[-1500:])
        elif '-v' in os.environ.get('RUNV', ''): print(r.stdout)

