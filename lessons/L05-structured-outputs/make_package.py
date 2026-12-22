"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-valid", "10 valid answers, all of them wrong"),
    ("brand-intro", "Lesson 5: structured outputs"),
    ("why-data", "Why text isn't enough"),
    ("ask-json", "“Reply in JSON”: 1 usable answer in 30"),
    ("run-b", "Careful prompt or schema?"),
    ("json-schema", "JSON Schema and Zod: one definition, three uses"),
    ("strict-rules", "Strict mode: required, nullable, sending it"),
    ("schema-cost", "What the schema costs"),
    ("two-vendors", "Same schema, two different guarantees"),
    ("one-place", "One function that checks every answer"),
    ("run-cutoff", "Cut-off answers, refusals and safe logs"),
    ("back-to-zero", "Why the model wrote $0"),
    ("meaning", "Business rules belong in code"),
    ("prompt-meaning", "The full request, end to end"),
    ("on-failure", "When the check fails"),
    ("angular", "The Angular side, tests and limits"),
    ("json-mode", "JSON mode, when not to use it, mistakes"),
    ("interview-1", "Interview questions and your challenge"),
    ("recap", "Recap and next: one interface, two providers"),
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
