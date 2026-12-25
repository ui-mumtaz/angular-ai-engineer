"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-two-paths', 'One question, two paths'),
    ('brand-intro', 'Lesson 19: agent fundamentals'),
    ('what-is-agent', 'What is an agent?'),
    ('when-title', 'When you need one, and when not'),
    ('example-title', 'Four tools and a loop'),
    ('atlas-run', 'Two live runs'),
    ('state-title', 'The run as a state machine'),
    ('run-agent', 'The code, and the trust boundary'),
    ('plan-title', 'Does a plan help? 10 runs each'),
    ('blind-title', 'What the agent does not see'),
    ('limits-title', 'Four limits'),
    ('events-ui', 'Events for the screen, and tests'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: a support agent'),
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
