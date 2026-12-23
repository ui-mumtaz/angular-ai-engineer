"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-stop", "Stop, and a half answer goes back to the model"),
    ("brand-intro", "Lesson 8: the Angular chat interface"),
    ("old-code", "The old version, measured"),
    ("state-list", "A state for every message"),
    ("apply-event", "One function: answer + event"),
    ("history", "What may the model see?"),
    ("signals-or-rx", "Signals or RxJS?"),
    ("store-signals", "The chat store: exhaustMap, takeWhile, stop"),
    ("template", "The component, and track by ID"),
    ("batching-question", "64 pieces, 16 updates: no buffer needed"),
    ("plain-text", "Model text, Markdown and safety"),
    ("keyboard-title", "Keyboard: Enter, Escape, Hindi and Japanese"),
    ("focus-lost", "The lost focus, and the fix"),
    ("sr-title", "Screen readers: 2 announcements, not 17"),
    ("after-run", "Before and after"),
    ("tests-setup", "Tests without a model"),
    ("honest-limits", "What we did not prove"),
    ("mistakes", "Mistakes, interview questions, challenge"),
    ("recap", "Recap and next: history and retries"),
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
