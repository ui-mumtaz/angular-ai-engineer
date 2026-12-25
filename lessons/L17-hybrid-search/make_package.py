"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-code', 'The code is there, the search misses it'),
    ('brand-intro', 'Lesson 17: hybrid search'),
    ('why-code', 'Why meaning fails with codes'),
    ('words-title', 'The word search in PostgreSQL'),
    ('sentence', 'A whole sentence finds nothing'),
    ('fuse-title', 'Two lists, one result'),
    ('list-title', '38 questions, measured'),
    ('why-worse', 'Why both together were worse'),
    ('many-title', '400 more error codes'),
    ('rerank-title', 'Reranking: a second look'),
    ('rerank-price', 'What does it cost?'),
    ('filter-title', 'Filters, and rows without a value'),
    ('down', 'The provider is down'),
    ('ask-before', 'Before and after'),
    ('order-of-work', 'What I would do first'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: permissions'),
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
