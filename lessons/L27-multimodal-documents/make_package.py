"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-question', '30 days, and a coffee stain'),
    ('brand-intro', 'Lesson 27: multimodal documents'),
    ('three-pages', 'Which pages need a model?'),
    ('draw-page', 'One page, one call'),
    ('copy-not-summary', 'Copy, don’t summarize'),
    ('read-terms', 'The page with the stain'),
    ('check-title', 'Can we trust the reading?'),
    ('small-title', 'A picture that is too small'),
    ('passages', 'Ask the first question'),
    ('it-problem', '“And when is it?”'),
    ('rewrite-bad', 'A bad rewrite, and the fix'),
    ('stain-question', 'The stain question again'),
    ('whole-file', 'Or send the whole file?'),
    ('original-page', 'Show the original page'),
    ('document-attack', 'Attacks, HTTP, Claude, Word'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: attacks'),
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
