"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-bundle", "An API key found in a production Angular bundle"),
    ("title", "Lesson 1: the complete application stack"),
    ("mindset", "From UI lead to AI engineer: what changes"),
    ("stack", "The five layers of an AI application"),
    ("placement", "Practice: where does each job belong?"),
    ("boundaries", "The three trust boundaries"),
    ("leak-code", "Real run: building and grepping a leaky bundle"),
    ("right-path", "The right path: one origin, backend for frontend"),
    ("layout", "Project layout and .env files"),
    ("config-secret", "Validated config and a Secret that never prints"),
    ("run-failfast", "Real run: failing fast on a missing key"),
    ("health-code", "Health endpoint and request IDs"),
    ("run-network", "Real proof: 0 requests to OpenAI from the browser"),
    ("lifecycle", "One request, end to end"),
    ("tests", "11 tests: hunting for the secret"),
    ("errors", "Common errors and the production checklist"),
    ("interview-1", "Interview questions and your challenge"),
    ("checkpoint", "Git checkpoint, recap and what's next"),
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
