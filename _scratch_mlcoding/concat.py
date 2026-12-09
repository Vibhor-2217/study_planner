import pathlib
d = pathlib.Path(__file__).parent
parts = sorted(d.glob("part*.md"))
txt = "\n".join(p.read_text(encoding="utf-8").rstrip("\n") + "\n" for p in parts)
out = pathlib.Path(r"C:\Users\vibho\Desktop\interview_study_app\content\ml-coding.md")
out.write_bytes(txt.encode("utf-8"))
print("wrote", len(parts), "parts,", len(txt), "chars")
