"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-change', 'One line in a prompt'),
    ('brand-intro', 'Lesson 31: evals'),
    ('why-not-tests', 'Why our tests aren’t enough'),
    ('cases-title', 'Examples that tell you something'),
    ('exact-checks', 'Checks, and three tries'),
    ('read-failures', 'Read the failures'),
    ('baseline-title', 'Baseline and noise'),
    ('critical', 'What an average hides'),
    ('gate-title', 'The gate'),
    ('candidate-one', 'Idea 1: never miss a refund'),
    ('candidate-two', 'Idea 2: a very short prompt'),
    ('candidate-three', 'Idea 3: say what urgent means'),
    ('judge-title', 'A model as the judge'),
    ('judge-v2', 'A better judge'),
    ('when-to-run', 'When to run it'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: cost'),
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
