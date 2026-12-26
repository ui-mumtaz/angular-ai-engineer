"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-hole', 'Two good parts, one hole'),
    ('brand-intro', 'Lesson 35: integration'),
    ('walk-title', 'One question, step by step'),
    ('walk-tools', 'Tools, search, and the answer'),
    ('walk-follow-up', '“Please ask for the refund”'),
    ('gaps-title', 'Five gaps'),
    ('gap-pattern', 'The pattern behind them'),
    ('switch-title', 'OpenAI is down'),
    ('switch-middle', 'And in the middle of a run?'),
    ('crash-title', 'Our own server dies'),
    ('lock-title', 'The hole in the lock'),
    ('audit-ok', 'A log that sounded too good'),
    ('people-title', 'The other side of the desk'),
    ('mcp-title', 'MCP: programs as guests'),
    ('bounded', 'Limits, order of work, tests'),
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
