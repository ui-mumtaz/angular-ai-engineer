"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-wrong", "A polite answer, completely made up"),
    ("brand-intro", "Lesson 4: prompts and context engineering"),
    ("today-string", "The problem with a prompt string"),
    ("two-roles", "System prompt and user prompt"),
    ("context-def", "What context engineering means"),
    ("context-build", "Building context on the backend"),
    ("order", "Order, caching and escaping"),
    ("versions-idea", "A prompt registry in one file"),
    ("measure-idea", "Measuring: 6 questions, 90 calls"),
    ("run-v1", "The results: 0, 28 and 29 out of 30"),
    ("checks-wrong", "When my own test was wrong"),
    ("cost-compare", "7x the input, 11% more cost"),
    ("snapshot-idea", "Snapshots: published prompts never change"),
    ("config-version", "Release and roll back by configuration"),
    ("where-store", "Git or a database?"),
    ("angular", "The Angular side, examples and mistakes"),
    ("interview-1", "Interview questions and your challenge"),
    ("recap", "Recap and next: structured outputs"),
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
