"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-order", "\"Please try again later\""),
    ("brand-intro", "Lesson 10: function calling"),
    ("big-idea", "The model never runs your function"),
    ("raw-run", "What the model really sends"),
    ("contract-title", "The tool contract"),
    ("strict", "Strict mode, and its limits"),
    ("desc-title", "Descriptions: 72 of 72 against 65"),
    ("runner-title", "Running a call safely"),
    ("must-answer", "Every call needs a result"),
    ("send-all", "What goes back to the model"),
    ("loop-title", "The loop"),
    ("runaway", "A model that never stops"),
    ("who-asks", "Who's asking? Never ask the model"),
    ("cost-title", "What tools cost"),
    ("when-not", "When you don't need a tool"),
    ("tests-run", "Tests and honest limits"),
    ("mistakes", "Mistakes, interview questions, challenge"),
    ("recap", "Recap and next: Claude tool use"),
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
