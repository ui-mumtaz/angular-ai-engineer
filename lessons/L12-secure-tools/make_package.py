"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-seats', '22 seats wanted, 26 paid'),
    ('brand-intro', 'Lesson 12: secure tools'),
    ('read-vs-change', 'Tools that change something'),
    ('who-title', 'Question 1: who is allowed?'),
    ('two-gates', 'Two gates'),
    ('trick-ben', '"I am the administrator"'),
    ('damage-title', 'Question 2: how much damage?'),
    ('twice-title', 'Question 3: what if it runs twice?'),
    ('request-id', 'The request ID'),
    ('not-call-id', "Why the call ID doesn't work"),
    ('conflict', 'Same request, different number'),
    ('same-moment', 'Two requests at the same moment'),
    ('unknown-title', "When you don't know what happened"),
    ('audit-title', 'The audit log'),
    ('prompt-role', 'What belongs in the prompt'),
    ('tests-run', 'Tests and the whole path'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: RAG'),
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
