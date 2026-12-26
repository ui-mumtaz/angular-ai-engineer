"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-tom', 'A friendly message from Tom'),
    ('brand-intro', 'Lesson 28: prompt injection'),
    ('note-idea', 'What prompt injection is'),
    ('three-parts', 'Three things that are dangerous together'),
    ('attack-rude', 'Six attacks'),
    ('open-run', 'What really worked'),
    ('filter-idea', 'Why a word filter isn’t enough'),
    ('worst-model', 'Test with the worst model'),
    ('layer-one-title', 'Layer 1: the lock'),
    ('layer-two-title', 'Layer 2: links'),
    ('layer-three-title', 'Layer 3: who wrote the page?'),
    ('private-title', 'Private numbers stay here'),
    ('instructions-secret', 'Instructions aren’t a secret'),
    ('tests-title', 'Attacks as tests'),
    ('whole-path', 'The whole path'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: sign-in'),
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
