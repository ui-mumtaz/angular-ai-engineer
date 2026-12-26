"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-query', 'The orders of a stranger'),
    ('brand-intro', 'Lesson 29: sign-in and tenants'),
    ('why-now', 'Two words, and one tenant'),
    ('password-title', 'Saving a password'),
    ('timing-title', 'The secret in the speed'),
    ('guesses', 'Wrong guesses'),
    ('session-title', 'The session, and JWT'),
    ('cookie-title', 'The cookie, and other websites'),
    ('one-door', 'One door, closed by default'),
    ('tenant-title', 'Two customers apart'),
    ('second-net-idea', 'The second net'),
    ('owner-trap', 'A net that did nothing'),
    ('pool-trap', 'Many customers at the same moment'),
    ('tools-too', 'The assistant follows the same rules'),
    ('angular-title', 'The Angular side'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: approval'),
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
