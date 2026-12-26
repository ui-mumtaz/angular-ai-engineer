"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ('cold-voice', 'It answered instead of reading'),
    ('brand-intro', 'Lesson 26: voice'),
    ('two-doors', 'Speech to speech, or text in between'),
    ('ending-title', 'Models that end soon'),
    ('listen-title', 'From speech to text'),
    ('names-problem', 'Names and codes'),
    ('noise-title', 'A noisy room'),
    ('check-first', 'The person checks first'),
    ('speak-title', 'Reading an answer aloud'),
    ('transcript-check', 'Check the words before you play'),
    ('ear-title', 'A version for the ear'),
    ('connection', 'The connection and the sound'),
    ('whole-run', 'One round: time and price'),
    ('record-title', 'The microphone in Angular'),
    ('privacy-voice', 'Privacy, tests, limits'),
    ('common-mistakes', 'Mistakes, interview questions, challenge'),
    ('recap', 'Recap and next: documents'),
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
