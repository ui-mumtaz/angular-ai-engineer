"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-switch", "One word changed, three fake refunds"),
    ("brand-intro", "Lesson 6: one interface, two providers"),
    ("what-happened", "The mock that turned itself on"),
    ("why-abstract", "Why two providers, and what the contract is"),
    ("requests", "Two APIs, side by side"),
    ("usage-trap", "Same field name, different meaning"),
    ("stop-question", "Why did the model stop? 5 of 14 wrong"),
    ("unknown", "The missing word: unknown"),
    ("contract-tests", "Contract tests: one list for every provider"),
    ("backup", "Building the fallback"),
    ("when-yes", "When a fallback helps, and when it hides errors"),
    ("fallback-run", "Claude down, OpenAI answers"),
    ("deadline-bug", "My backup never had time to answer"),
    ("no-stream", "Streaming, privacy and configuration"),
    ("prompts-travel", "Prompts, compatibility layers and gateways"),
    ("angular", "The Angular side, tests and limits"),
    ("mistakes", "Mistakes, interview questions, challenge"),
    ("recap", "Recap and next: streaming"),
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
