"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-ticket', '“See the picture”'),
    ('brand-intro', 'Lesson 25: image understanding'),
    ('what-model-sees', 'How a model sees, and the price'),
    ('files-title', 'Check the file first'),
    ('read-not-decide', 'The model reads, it does not decide'),
    ('blur-pictures', 'Bad screenshots, invented codes'),
    ('my-bug', 'A mistake in my own code'),
    ('check-title', 'Is the reading true?'),
    ('order-check', 'Whose order is that?'),
    ('trick-title', 'Instructions inside of a picture'),
    ('private-title', 'Private data in a screenshot'),
    ('draft-title', 'A draft, not a ticket'),
    ('browser-title', 'One line made it unreadable'),
    ('size-run', 'Size, tokens, and detail'),
    ('limits-list', 'What pictures are bad for'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: voice'),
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
