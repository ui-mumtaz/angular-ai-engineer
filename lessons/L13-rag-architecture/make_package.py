"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-question', 'The model without our documents'),
    ('brand-intro', 'Lesson 13: RAG architecture'),
    ('exam', 'An open book exam'),
    ('two-halves', 'Two halves: prepare and answer'),
    ('documents', 'Documents and passages'),
    ('search-title', 'The word search'),
    ('prompt-title', 'The prompt and the schema'),
    ('check-title', 'Check the proof'),
    ('fake-run', 'A model that lies'),
    ('outcomes', 'Four outcomes'),
    ('change-title', 'One sentence changes'),
    ('recall-title', 'Test the search on its own'),
    ('recall-theirs', 'Real people: 3 out of 12'),
    ('debug-order', 'When an answer is bad'),
    ('rag-or-tool', 'RAG or a tool?'),
    ('tests-run', 'Tests and the whole path'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: embeddings'),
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
