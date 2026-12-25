"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-ask', 'A model reads a file'),
    ('brand-intro', 'Lesson 22: MCP architecture'),
    ('problem-tools', 'Which problem does it solve?'),
    ('three-roles', 'Host, client, server'),
    ('three-things', 'Tools, resources, prompts'),
    ('pick-server', 'A server and one small folder'),
    ('hello-out', 'The first messages'),
    ('list-title', 'The list of tools, and its price'),
    ('call', 'A tool call, and the full circle'),
    ('fence-title', 'Can it leave the folder?'),
    ('delete-title', 'Delete, but ask first'),
    ('stateless', 'No memory, versions, old clients'),
    ('resources', 'Resources and prompts'),
    ('when-yes', 'When to use MCP, and when not'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: our own server'),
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
