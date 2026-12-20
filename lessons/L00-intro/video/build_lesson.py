"""Generate a HyperFrames lesson video from a lesson script, a scenes file and Whisper word timings.

Usage: python build_lesson.py <scenes.py> <lesson.md> <whisper.json> <project_dir> <audio_seconds>
Writes index.html, compositions/*.html and timing.json into project_dir.
"""
import difflib, html, json, re, sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
SCENES = sys.argv[1]
md_path, wjson, proj, audio_len = sys.argv[2], sys.argv[3], Path(sys.argv[4]), float(sys.argv[5])

# ── 1. script → blocks of display tokens, one block per [SCREEN] cue ──────────────
md = open(md_path, encoding="utf-8").read()
narr = re.search(r"## Narration script\s*(.*?)\n---", md, re.S).group(1)
blocks = []                                     # [{cue, tokens:[display words]}]
for line in narr.splitlines():
    line = line.strip()
    if not line or line.startswith(">"):
        continue
    m = re.match(r"\*\*\[SCREEN:\s*(.*?)\]\*\*", line)
    if m:
        blocks.append({"cue": m.group(1), "tokens": []})
        continue
    clean = line.replace("**", "").replace("`", "")
    blocks[-1]["tokens"] += clean.split()

norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
disp, block_of = [], []
for bi, b in enumerate(blocks):
    for t in b["tokens"]:
        disp.append(t)
        block_of.append(bi)

# ── 2. align script tokens to whisper words (by position) ─────────────────────────
words = [w for s in json.load(open(wjson, encoding="utf-8"))["segments"] for w in s.get("words", [])]
wn = [norm(w["word"]) for w in words]
sn = [norm(t) for t in disp]
times = [None] * len(disp)
sm = difflib.SequenceMatcher(a=sn, b=wn, autojunk=False)
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        times[a + k] = (words[b + k]["start"], words[b + k]["end"])
# interpolate gaps
known = [i for i, t in enumerate(times) if t]
for i in range(len(times)):
    if times[i] is None:
        prev = max([k for k in known if k < i], default=None)
        nxt = min([k for k in known if k > i], default=None)
        if prev is None:
            times[i] = (0.0, 0.2)
        elif nxt is None:
            times[i] = (times[prev][1], times[prev][1] + 0.3)
        else:
            frac = (i - prev) / (nxt - prev)
            s = times[prev][1] + (times[nxt][0] - times[prev][1]) * frac
            times[i] = (s, s + 0.2)
matched = sum(n for _, _, n in sm.get_matching_blocks())
print(f"aligned {matched}/{len(disp)} script tokens to {len(words)} whisper words")

# ── 3. scene windows ──────────────────────────────────────────────────────────────
first_idx = [block_of.index(bi) for bi in range(len(blocks))]
starts = [0.0] + [max(0.0, times[first_idx[bi]][0] - 0.35) for bi in range(1, len(blocks))]
total = round(audio_len + 1.0, 2)
ends = starts[1:] + [total]

def anchor(bi, phrase, nth=0, fallback=0.5):
    """Local time (in scene bi) of the nth occurrence of phrase inside that block."""
    p = [norm(x) for x in phrase.split()]
    idx = [i for i in range(len(disp)) if block_of[i] == bi]
    hits = [i for i in idx if [sn[j] for j in range(i, min(i + len(p), len(sn)))] == p]
    if len(hits) <= nth:
        print(f"  ⚠ anchor not found in scene {bi}: '{phrase}' (using {fallback}s)")
        return fallback
    return round(times[hits[nth]][0] - starts[bi], 2)

def words_of(bi, word):
    """All local times of a given word inside a block (e.g. each 'click')."""
    return [round(times[i][0] - starts[bi], 2) for i in range(len(disp)) if block_of[i] == bi and sn[i] == norm(word)]

# ── 4. shared scene CSS + helpers ─────────────────────────────────────────────────
CSS = """
#root { position: absolute; inset: 0; font-family: Inter, sans-serif; color: #f5f7fa; }
.scene { position: absolute; inset: 0; padding: 96px 120px 220px; display: flex; flex-direction: column; justify-content: center; }
.kicker { font-size: 28px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #22d3ee; }
.h1 { font-size: 88px; font-weight: 900; letter-spacing: -0.03em; line-height: 1.05; }
.h2 { font-size: 64px; font-weight: 900; letter-spacing: -0.02em; line-height: 1.1; }
.body { font-size: 36px; color: #9aa8cc; line-height: 1.45; }
.panel { background: #111a33; border: 2px solid #1e2a4a; border-radius: 20px; }
.chip { align-self: flex-start; display: inline-block; padding: 12px 24px; border-radius: 999px; background: #111a33; border: 2px solid #1e2a4a; font-size: 30px; font-weight: 700; margin: 0 12px 12px 0; }
.gold { color: #22d3ee; } .red { color: #e23d5b; } .green { color: #4ade80; } .muted { color: #9aa8cc; }
.mono { font-family: 'JetBrains Mono', monospace; }
"""

MOTION = "mg"   # "mg" = motion-graphics move in / move out (from Lesson 1.3); a scenes file may set MOTION = "classic"


def scene(sid, dur, body, tweens, fade_in=True):
    if MOTION == "classic":
        fade = ((f"tl.fromTo('#{sid}-wrap', {{opacity: 0}}, {{opacity: 1, duration: 0.3, ease: 'power1.out'}}, 0);\n" if fade_in else "") +
                f"tl.to('#{sid}-wrap', {{opacity: 0, duration: 0.3, ease: 'power1.in'}}, {max(0.4, dur - 0.32):.2f});\n")
    else:
        # move in: the whole scene glides in from the right; move out: each block slides off to the left, one after another
        fade = ((f"tl.fromTo('#{sid}-wrap', {{opacity: 0, x: 80}}, {{opacity: 1, x: 0, duration: 0.5, ease: 'power3.out'}}, 0);\n" if fade_in else "") +
                f"tl.to('#{sid}-wrap > *', {{opacity: 0, x: -140, duration: 0.4, stagger: 0.06, ease: 'power2.in'}}, {max(0.5, dur - 0.85):.2f});\n"
                f"tl.to('#{sid}-wrap', {{opacity: 0, duration: 0.15}}, {max(0.6, dur - 0.18):.2f});\n")
    decor = ""
    if MOTION in ("mg2", "mg3"):
        # stronger motion graphics (from Lesson 7.1): colour wipe in, drifting background shapes,
        # staggered entrance of every block that has no tween of its own, staggered exit (above)
        own = sorted(set(re.findall(r"#([\w-]+)", tweens)))
        decor = f"""
    <div class="mg-orb" id="{sid}-o1" data-layout-allow-overlap style="position:absolute;width:900px;height:900px;left:-300px;top:-350px;border-radius:50%;background:radial-gradient(circle,rgba(34,211,238,0.10),rgba(124,196,255,0) 65%)"></div>
    <div class="mg-orb" id="{sid}-o2" data-layout-allow-overlap style="position:absolute;width:800px;height:800px;right:-260px;bottom:-320px;border-radius:50%;background:radial-gradient(circle,rgba(139,92,246,0.14),rgba(255,209,102,0) 65%)"></div>
    <div id="{sid}-wipe" data-layout-allow-overlap style="position:absolute;inset:0;z-index:50;pointer-events:none;background:linear-gradient(100deg,#22d3ee 0%,#8b5cf6 55%,#22d3ee 100%);opacity:0"></div>"""
        fade = (f"tl.fromTo('#{sid}-o1', {{x: 0, y: 0}}, {{x: 260, y: 140, duration: {dur:.2f}, ease: 'none'}}, 0);\n"
                f"tl.fromTo('#{sid}-o2', {{x: 0, y: 0}}, {{x: -220, y: -120, duration: {dur:.2f}, ease: 'none'}}, 0);\n" +
                (f"tl.fromTo('#{sid}-wipe', {{xPercent: -101, opacity: 1}}, {{xPercent: 101, opacity: 1, duration: 0.7, ease: 'power2.inOut'}}, 0);\n"
                 f"tl.set('#{sid}-wipe', {{opacity: 0}}, 0.72);\n"
                 f"tl.fromTo('#{sid}-wrap', {{opacity: 0}}, {{opacity: 1, duration: 0.01}}, 0.3);\n" if fade_in else "") +
                (f"tl.fromTo(gsap.utils.toArray('#{sid}-wrap > *').filter(e => !{json.dumps(own)}.includes(e.id)), {{opacity: 0, y: 60, scale: 0.97}}, "
                 f"{{opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.12, ease: 'power3.out'}}, 0.35);\n" if fade_in else "") +   # title scene: on screen from frame 0
                f""
                f"tl.to('#{sid}-wrap > *', {{opacity: 0, x: -160, duration: 0.4, stagger: 0.06, ease: 'power2.in'}}, {max(0.5, dur - 0.85):.2f});\n"
                f"tl.to('#{sid}-wrap', {{opacity: 0, duration: 0.15}}, {max(0.6, dur - 0.18):.2f});\n")
    if MOTION == "mg3":
        # v3 (from Lesson 11.1): slow camera drift on the whole scene + a progress line along the bottom
        decor += f"""
    <div id="{sid}-prog" data-layout-allow-overlap style="position:absolute;left:0;bottom:0;height:6px;width:100%;transform-origin:left center;background:linear-gradient(90deg,#8b5cf6,#22d3ee);opacity:0.85"></div>"""
        fade += (f"tl.fromTo('#{sid}-wrap', {{scale: 1}}, {{scale: 1.035, duration: {dur:.2f}, ease: 'none'}}, 0);\n"
                 f"tl.fromTo('#{sid}-prog', {{scaleX: 0}}, {{scaleX: 1, duration: {dur:.2f}, ease: 'none'}}, 0);\n")
    return f"""<template>
  <style>{CSS}</style>
  <div id="root" data-composition-id="{sid}" data-width="1920" data-height="1080">{decor}
    <div id="{sid}-wrap" class="scene">
{body}
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{fade}{tweens}
    window.__timelines["{sid}"] = tl;
  </script>
</template>
"""

def rv(sel, t, y=24, dur=0.35):
    if MOTION == "classic":
        return f"tl.fromTo('{sel}', {{opacity: 0, y: {y}}}, {{opacity: 1, y: 0, duration: {dur}, ease: 'power3.out'}}, {max(0.05, t):.2f});\n"
    # move in from the right with a small overshoot (y only for elements that asked to drop/rise)
    return (f"tl.fromTo('{sel}', {{opacity: 0, x: 90, y: {y // 2}, scale: 0.96}}, "
            f"{{opacity: 1, x: 0, y: 0, scale: 1, duration: 0.55, ease: 'back.out(1.6)'}}, {max(0.05, t):.2f});\n")

def dim(sel, t):
    return f"tl.to('{sel}', {{opacity: 0.35, duration: 0.3}}, {max(0.05, t):.2f});\n"

scenes = []   # (id, html)
exec(open(SCENES, encoding="utf-8").read())

# ── 5. captions: groups of script words with Whisper timings ──────────────────────
groups, cur = [], []
for i, t in enumerate(disp):
    cur.append(i)
    nxt_gap = times[i + 1][0] - times[i][1] if i + 1 < len(disp) else 9
    if (len(cur) >= 6 or re.search(r"[.!?:]$", t) or (len(cur) >= 3 and t.endswith(",")) or nxt_gap > 0.35
            or (i + 1 < len(disp) and block_of[i + 1] != block_of[i])):
        groups.append(cur)
        cur = []
if cur:
    groups.append(cur)

cap_html, cap_tw = [], []
for g, idxs in enumerate(groups):
    s = max(0.15, times[idxs[0]][0] - 0.05)
    e = times[idxs[-1]][1] + 0.25
    if g + 1 < len(groups):
        e = min(e, times[groups[g + 1][0]][0] - 0.06)
    e = max(e, s + 0.3)
    spans = "".join(f'<span id="w{i}">{html.escape(disp[i])}</span> ' for i in idxs)
    cap_html.append(f'<div id="cg{g}" class="clip cap" data-start="{s:.2f}" data-duration="{e - s:.2f}"><span class="cap-in">{spans.strip()}</span></div>')
    for i in idxs:
        cap_tw.append(f"tl.set('#w{i}', {{color: '#22d3ee'}}, {times[i][0]:.2f}); tl.set('#w{i}', {{color: '#ffffff'}}, {times[i][1]:.2f});")

captions = f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; font-family: Inter, sans-serif; }}
    .cap {{ position: absolute; left: 0; right: 0; bottom: 96px; text-align: center; overflow: visible; }}
    .cap-in {{ display: inline-block; max-width: 1600px; padding: 10px 26px; border-radius: 12px; background: rgba(0,0,0,0.55);
              color: #ffffff; font-size: 44px; font-weight: 700; line-height: 1.3; }}
  </style>
  <div id="root" data-composition-id="captions" data-width="1920" data-height="1080">
    {chr(10).join(cap_html)}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    {chr(10).join(cap_tw)}
    window.__timelines["captions"] = tl;
  </script>
</template>
"""

# ── 6. write project ──────────────────────────────────────────────────────────────
comp = proj / "compositions"
comp.mkdir(parents=True, exist_ok=True)
for old in comp.glob("*.html"):
    old.unlink()
hosts = []
for sid, bi, h in scenes:
    (comp / f"{sid}.html").write_text(h, encoding="utf-8")
    hosts.append(f'      <div id="{sid}" data-composition-id="{sid}" data-composition-src="compositions/{sid}.html" '
                 f'data-start="{starts[bi]:.2f}" data-duration="{ends[bi] - starts[bi]:.2f}" data-track-index="1" '
                 f'data-track-kind="graphics" data-width="1920" data-height="1080"></div>')
(comp / "captions.html").write_text(captions, encoding="utf-8")

index = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #070b1c; }}
      #root {{ width: 100%; height: 100%; position: relative; }}
      #bg {{ position: absolute; inset: 0; background: radial-gradient(1200px 760px at 75% 12%, rgba(139,92,246,.28) 0%, rgba(139,92,246,0) 60%), radial-gradient(1000px 700px at 10% 95%, rgba(34,211,238,.16) 0%, rgba(34,211,238,0) 60%), linear-gradient(180deg, #0a1030 0%, #060a1f 100%); }}
      #vig {{ position: absolute; inset: 0; background: radial-gradient(1400px 900px at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,10,.55) 100%); }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total:.2f}" data-width="1920" data-height="1080">
      <div id="bg"></div><div id="vig"></div>
{chr(10).join(hosts)}
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{total:.2f}" data-track-index="2" data-track-kind="captions" data-width="1920" data-height="1080" style="z-index: 10"></div>
      <audio id="narration" class="clip" src="assets/narration.wav" data-start="0" data-track-index="3" data-volume="1"></audio>
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
"""
(proj / "index.html").write_text(index, encoding="utf-8")
json.dump({"scenes": [{"id": sid, "start": starts[bi], "end": ends[bi]} for sid, bi, _ in scenes], "total": total,
           "caption_groups": len(groups)}, open(proj / "timing.json", "w"), indent=2)
print(f"wrote {len(scenes)} scenes, {len(groups)} caption groups, total {total}s")
for sid, bi, _ in scenes:
    print(f"  {sid:12} {starts[bi]:7.2f} → {ends[bi]:7.2f}")
