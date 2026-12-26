"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-leave', 'I closed the page'),
    ('brand-intro', 'Lesson 34: PulseDesk AI'),
    ('what-is-it', 'Four people, and what the AI may do'),
    ('six-rules', 'Six rules on one page'),
    ('one-or-many', 'One server, or eight?'),
    ('tables-title', '17 tables'),
    ('message-table', 'A question that arrives twice'),
    ('ticket-table', 'Save the ticket first'),
    ('door-title', '29 addresses in one list'),
    ('one-door-title', 'One door to the models'),
    ('together-title', 'One file builds everything'),
    ('angular-title', 'The Angular part'),
    ('leave-page', 'You can close the page'),
    ('base-bug', 'The bug that no test found'),
    ('build-order', 'What to build first, and the numbers'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next'),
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
