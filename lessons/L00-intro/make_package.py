"""Fill 05-packaging.md chapters from video/project/timing.json (real scene starts after the real narration)."""
import json, sys
from pathlib import Path

here = Path(__file__).parent
t = {s["id"]: s["start"] for s in json.load(open(here / "video/project/timing.json"))["scenes"]}

CHAPTERS = [
    ("cold-ticket", "A real AI support ticket, triaged and streamed"),
    ("title", "Angular AI Engineer: 36 lessons, 12 modules"),
    ("gap-demo", "Why most AI features break in production"),
    ("audience", "Who this course is for (and what you don't need)"),
    ("one-sentence", "The idea behind every lesson"),
    ("arch", "The architecture: Angular, backend, providers, data"),
    ("code-contract", "Real code: the provider contract and OpenAI adapter"),
    ("code-select", "Provider selection and the Claude mock"),
    ("run-triage", "Real runs: triage, mock Claude, tests, SSE stream"),
    ("run-nondeterminism", "Same ticket, two answers: why we evaluate"),
    ("roadmap", "The roadmap: 12 modules"),
    ("m12", "Capstone: PulseDesk AI"),
    ("rules", "How the course works and what you need"),
    ("outro", "Next: Lesson 1"),
]


def ts(sec):
    sec = int(round(sec)) if sec > 0 else 0
    return f"{sec // 60}:{sec % 60:02d}"


lines = [f"{ts(0 if i == 0 else t[sid])} {name}" for i, (sid, name) in enumerate(CHAPTERS)]
gaps = [t[CHAPTERS[i + 1][0]] - (0 if i == 0 else t[CHAPTERS[i][0]]) for i in range(len(CHAPTERS) - 1)]
assert min(gaps) >= 10, f"a chapter is shorter than 10 s: {gaps}"
out = "\n".join(lines)
print(out)
p = here / "05-packaging.md"
s = p.read_text(encoding="utf-8")
p.write_text(s.replace("{{CHAPTERS}}", out), encoding="utf-8")
