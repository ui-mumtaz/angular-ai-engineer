"""Fill 05-packaging.md chapters and runtime from video/project/timing.json (real scene starts after the real narration)."""
import json
from pathlib import Path

here = Path(__file__).parent
tj = json.load(open(here / "video/project/timing.json"))
t = {s["id"]: s["start"] for s in tj["scenes"]}
t["brand-intro"] = t.get("brandin", 0)  # the brand kit names its scene itself
total = tj["scenes"][-1]["end"]

CHAPTERS = [
    ("cold-half", "Half an answer, status 200"),
    ("brand-intro", "Lesson 7: streaming with SSE"),
    ("why-stream", "Why stream? 0.8 s against 5.1 s"),
    ("sse-what", "SSE in plain words"),
    ("websocket", "Why not WebSocket or EventSource"),
    ("three-hops", "Model → backend → Angular"),
    ("model-events", "Two events, one ending"),
    ("before-key", "Status 200 for a wrong key, and the fix"),
    ("headers", "Headers, buffering and empty lines"),
    ("stop-question", "A stop button that stops the model"),
    ("silence", "Silence: idle limits, heartbeats, slow readers"),
    ("chunk-not-event", "A network chunk is not an event"),
    ("observable", "The Angular service"),
    ("proxy-hang", "The break my browser never saw"),
    ("ui-result", "An ending for every case"),
    ("fallback-stream", "Backup provider, and when not to stream"),
    ("logs", "Logs, tests and limits"),
    ("mistakes", "Mistakes, interview questions, challenge"),
    ("recap", "Recap and next: the Angular chat"),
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
