"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-empty", "I paid for an empty answer"),
    ("brand-intro", "Lesson 2: LLM fundamentals"),
    ("next-token", "What a language model actually does"),
    ("what-is-token", "Tokens, measured: English, code, JSON, UUIDs, Hindi"),
    ("context-window", "Context windows are not memory"),
    ("big-window", "Why you shouldn't send everything"),
    ("budget-idea", "Building a context budget: fitToBudget"),
    ("run-budget", "Real run: 41 messages into 1,000 tokens"),
    ("inference", "Inference and the usage report"),
    ("mystery-solved", "Why the answer was empty: reasoning tokens"),
    ("effort", "Reasoning effort: 11x the output, same answer"),
    ("cost-code", "Turning tokens into money"),
    ("caching", "Prompt caching"),
    ("varies", "Same prompt, different answer: how to test"),
    ("limits", "Limits, prompt injection and trade-offs"),
    ("angular-side", "What it means in Angular, tests and mistakes"),
    ("interview-1", "Interview questions and your challenge"),
    ("recap", "Recap and next: the OpenAI and Claude APIs"),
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
