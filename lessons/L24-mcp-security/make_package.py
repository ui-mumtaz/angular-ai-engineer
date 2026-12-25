"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-question', 'A harmless question'),
    ('brand-intro', 'Lesson 24: MCP security'),
    ('two-sides', 'Two sides, one boundary'),
    ('http-title', 'A token for our server'),
    ('tokens-run', 'Six knocks at the door'),
    ('scopes', 'Rights of the user and of the token'),
    ('browser-title', 'A web page at your door'),
    ('client-title', 'Tool poisoning, live'),
    ('prompt-no', 'Approve tools, compare fingerprints'),
    ('greedy', 'Two tools, one name'),
    ('adapter', 'A remote tool like our own'),
    ('results-title', 'The worst that can come back'),
    ('env-title', 'A local server sees your keys'),
    ('audit-title', 'One request, two logs'),
    ('live-run', 'All together, live'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: pictures'),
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
