import re, sys, subprocess, os, pathlib
md = pathlib.Path(r"C:\Users\vibho\Desktop\interview_study_app\content\ml-coding.md").read_text(encoding="utf-8")
lines = md.split("\n")
lessons = []; cur = None; infence = False; lang = ""; buf = []
for ln in lines:
    m = re.match(r"^\s*```\s*([\w-]*)", ln)
    if m:
        if not infence:
            infence = True; lang = m.group(1); buf = []
        else:
            infence = False
            if lang == "python" and cur is not None: cur["code"].append("\n".join(buf))
        continue
    if infence: buf.append(ln); continue
    if ln.startswith("# "):
        cur = {"title": ln[2:].strip(), "code": []}; lessons.append(cur)
only = sys.argv[1:]
out = pathlib.Path(__file__).parent
for i, l in enumerate(lessons, 1):
    if only and str(i) not in only: continue
    code = "\n\n".join(l["code"])
    if not code.strip(): print(f"[{i:2}] NO CODE    {l['title']}"); continue
    if "import torch" in code: print(f"[{i:2}] TORCH-SKIP {l['title']}"); continue
    f = out / f"lesson_{i:02}.py"; f.write_text(code, encoding="utf-8")
    r = subprocess.run([sys.executable, "-W", "error::RuntimeWarning", str(f)], capture_output=True, text=True, timeout=600)
    status = "PASS" if r.returncode == 0 else "FAIL"
    print(f"[{i:2}] {status}       {l['title']}")
    if r.returncode != 0 or os.environ.get("SHOW"): print(r.stdout[-3000:], r.stderr[-3000:])
