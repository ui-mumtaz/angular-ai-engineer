"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-coworker', 'The page was there, the search missed it'),
    ('brand-intro', 'Lesson 14: chunks and embeddings'),
    ('map-idea', 'A map of meaning'),
    ('pairs-good', 'Comparing sentences'),
    ('pairs-trap', 'The opposite is close, too'),
    ('embedder-code', 'The code'),
    ('recall-run', 'From 3 to 11 out of 12'),
    ('no-zero', 'It always finds something'),
    ('chunk-title', 'Cutting long documents'),
    ('our-cut', 'Headings, then sentences'),
    ('metadata', 'Metadata'),
    ('cut-test', 'Four ways to cut, measured'),
    ('surprise', 'What did not help'),
    ('cost', 'Cost and cache'),
    ('model-change', 'One model, one map'),
    ('words-still', 'What the word search still does'),
    ('whole-path', 'The whole path'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: PostgreSQL'),
]


def ts(sec):
    sec = int(round(sec)) if sec > 0 else 0
    return f"{sec // 60}:{sec % 60:02d}"


lines = [f"{ts(0 if i == 0 else t[sid])} {name}" for i, (sid, name) in enumerate(CHAPTERS)]
gaps = [t[CHAPTERS[i + 1][0]] - (0 if i == 0 else t[CHAPTERS[i][0]]) for i in range(len(CHAPTERS) - 1)]
assert min(gaps) >= 10, f"a chapter is shorter than 10 s: {gaps}"
out = "\n".join(lines)
print(out)
print("runtime", ts(total))
p = here / "05-packaging.md"
s = p.read_text(encoding="utf-8")
p.write_text(s.replace("{{CHAPTERS}}", out).replace("{{RUNTIME}}", ts(total)), encoding="utf-8")
