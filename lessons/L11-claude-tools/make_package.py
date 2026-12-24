"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-same', 'How much do you write again?'),
    ('brand-intro', 'Lesson 11: Claude tool use'),
    ('contract-recap', 'Our contract, and the translator'),
    ('blocks', 'What Claude sends'),
    ('result-title', 'How results go back'),
    ('adapter-title', 'The adapter code'),
    ('thinking', 'Why thinking blocks go back'),
    ('stop-title', 'Stop reasons: when a call may run'),
    ('schema-title', 'One schema, two answers'),
    ('error-title', 'Errors: the is_error field'),
    ('parallel-title', 'Several calls, and quiet mistakes'),
    ('choice', 'tool_choice and the last round'),
    ('swap-title', 'Can you switch in the middle?'),
    ('tokens', 'Costs, limits and descriptions'),
    ('fake-title', 'Testing without a key'),
    ('compare-table', 'All differences in one table'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: secure tools'),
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
