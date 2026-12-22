"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-key", "I gave my backend a wrong key"),
    ("brand-intro", "Lesson 3: the OpenAI and Claude APIs"),
    ("naive", "What the 5-line tutorial leaves out"),
    ("architecture", "Route, service, adapter, provider"),
    ("first-call", "The Responses API call, field by field"),
    ("field-store", "store: false, and what it really means"),
    ("claude-call", "The same call for Claude"),
    ("contract", "One contract and the finish field"),
    ("select", "Choosing the provider, and why not in the browser"),
    ("run-answer", "First real answer"),
    ("errors-many", "One vocabulary for errors"),
    ("why-not-401", "Never forward a 401"),
    ("retries-sdk", "Retries: what the SDK already does"),
    ("timeout-trap", "A 30-second timeout can take 91 seconds"),
    ("guard", "The empty-answer guard and a billing bug"),
    ("testing", "Testing the real SDK with a fake network"),
    ("claude-honest", "What we did not test"),
    ("angular", "The Angular side and common mistakes"),
    ("interview-1", "Interview questions and your challenge"),
    ("recap", "Recap and next: prompts and context"),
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
