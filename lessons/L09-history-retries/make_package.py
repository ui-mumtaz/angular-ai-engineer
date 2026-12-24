"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-eleven", "Question 11 kills the chat"),
    ("brand-intro", "Lesson 9: history, retries and errors"),
    ("before-run", "What went wrong: two hidden limits"),
    ("why-resend", "Why every call sends everything again"),
    ("recent-code", "Keep the newest part"),
    ("memory-run", "What the model forgets"),
    ("limits-server", "Limits that fit real people"),
    ("reload-title", "Reload: where does the chat live?"),
    ("save-code", "Save and load, safely"),
    ("reload-lie", "The answer that thinks forever"),
    ("retry-title", "Try again: when, who, how often"),
    ("retries-run", "One click, 9 calls"),
    ("can-retry-code", "The code for a safe second try"),
    ("waiting-title", "Waiting: after 8 seconds"),
    ("errors-title", "Errors that say what to do"),
    ("new-chat", "New chat, and four ways to cancel"),
    ("tests-run", "Tests and honest limits"),
    ("mistakes", "Mistakes, interview questions, challenge"),
    ("recap", "Recap and next: function calling"),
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
