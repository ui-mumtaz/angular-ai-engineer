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
#root { position: absolute; inset: 0; font-family: Inter, sans-serif; color: #f6f4ff; }
.scene { position: absolute; inset: 0; padding: 96px 120px 220px; display: flex; flex-direction: column; justify-content: center; }
.kicker { align-self: flex-start; display: inline-flex; align-items: center; gap: 14px; padding: 10px 24px 10px 18px; border-radius: 999px;
          background: rgba(255,255,255,.055); border: 1.5px solid rgba(255,255,255,.14); box-shadow: inset 0 1px 0 rgba(255,255,255,.08);
          font-size: 28px; font-weight: 700; letter-spacing: 0.13em; text-transform: uppercase; color: #a78bfa; }
.kicker::before { content: ""; width: 12px; height: 12px; border-radius: 50%; background: currentColor; box-shadow: 0 0 14px currentColor; flex: none; }
.h1 { font-size: 88px; font-weight: 800; letter-spacing: -0.035em; line-height: 1.05; }
.h2 { font-size: 64px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.1; }
.body { font-size: 36px; color: #aaa6cc; line-height: 1.45; }
.panel { background: linear-gradient(180deg, rgba(255,255,255,.075), rgba(255,255,255,.025)); border: 1.5px solid rgba(255,255,255,.13); border-radius: 26px;
         box-shadow: 0 30px 70px rgba(5,3,22,.55), inset 0 1px 0 rgba(255,255,255,.10); }
.chip { align-self: flex-start; display: inline-block; padding: 12px 26px; border-radius: 999px; background: rgba(255,255,255,.06); border: 1.5px solid rgba(255,255,255,.16);
        box-shadow: inset 0 1px 0 rgba(255,255,255,.08); font-size: 30px; font-weight: 700; margin: 0 12px 12px 0; }
.gold { color: #a78bfa; } .red { color: #ff5c7a; } .green { color: #4ade80; } .muted { color: #9d99c2; }
.mono { font-family: 'JetBrains Mono', monospace; font-variant-ligatures: none; }
"""

MOTION = "mg"   # "mg" = motion-graphics move in / move out (from Lesson 1.3); a scenes file may set MOTION = "classic"


def lead_text(k):
    """The heading without its technical parts: 'Live · lab/runs/x.txt · shortened' → 'Live'."""
    parts = [p.strip() for p in k.split("·")]
    keep = [p for p in parts if not re.search(r"lab/|\.txt|shortened|trimmed|simplified|illustration|split over lines|comments added|not measured|no model|calculated", p, re.I)]
    t = keep[0] if keep else re.split(r"[/ ]", parts[0])[-1]
    return t[:1].upper() + t[1:] if not re.search(r"\.(ts|sql|html)$", t) else t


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
    <div class="mg-orb" id="{sid}-o1" data-layout-allow-overlap style="position:absolute;width:900px;height:900px;left:-300px;top:-350px;border-radius:50%;background:radial-gradient(circle,rgba(99,102,241,0.16),rgba(99,102,241,0) 65%)"></div>
    <div class="mg-orb" id="{sid}-o2" data-layout-allow-overlap style="position:absolute;width:800px;height:800px;right:-260px;bottom:-320px;border-radius:50%;background:radial-gradient(circle,rgba(139,92,246,0.20),rgba(139,92,246,0) 65%)"></div>
    <div id="{sid}-wipe" data-layout-allow-overlap style="position:absolute;inset:0;z-index:50;pointer-events:none;background:linear-gradient(100deg,rgba(139,92,246,0) 20%,rgba(167,139,250,.55) 48%,rgba(96,165,250,.45) 54%,rgba(96,165,250,0) 80%);opacity:0"></div>"""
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
    if MOTION == "mg4" and not sid.startswith("brand"):
        # the last item of a slide stays readable for 1.3 s before the slide leaves (leaving starts at dur - 0.85)
        latest = dur - 2.15
        tweens = re.sub(r"(?m)^(tl\.fromTo\('#[\w-]+', .*(?:rotationY: -42|scaleX: 0\}).*, )([\d.]+)(\);)$",
                        lambda m: m[1] + f"{min(float(m[2]), latest + (0.3 if 'scaleX: 0}' in m[1] else 0)):.2f}" + m[3], tweens)
    if MOTION == "mg4":
        # v4 "2.5D": everything is 2D, staged in perspective so it reads as 3D
        own = sorted(set(re.findall(r"#([\w-]+)", tweens)))
        k = sum(map(ord, sid)) % 4
        sh = [("cube", "right:-70px;top:-60px", 260), ("ring", "left:-170px;top:380px", 200), ("orb", "right:60px;bottom:170px", 120)]
        if k == 1: sh = [("ring", "right:-80px;top:-70px", 280), ("cube", "left:-150px;top:560px", 180), ("orb", "right:90px;bottom:190px", 110)]
        if k == 2: sh = [("orb", "right:-40px;top:-30px", 230), ("cube", "left:-140px;top:300px", 170), ("ring", "right:40px;bottom:160px", 130)]
        if k == 3: sh = [("cube", "left:-60px;top:-50px", 220), ("orb", "right:-130px;top:420px", 180), ("ring", "right:70px;bottom:170px", 120)]
        def shape(n, kind, pos, size):
            if kind == "cube":
                inner = ('<svg viewBox="0 0 100 100" width="100%" height="100%"><defs>'
                         '<linearGradient id="ct" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c4b5fd"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient>'
                         '<linearGradient id="cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d28d9"/><stop offset="1" stop-color="#3b1d8f"/></linearGradient>'
                         '<linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#1e1b6b"/></linearGradient></defs>'
                         '<polygon points="50,6 92,28 50,50 8,28" fill="url(#ct)"/><polygon points="8,28 50,50 50,96 8,72" fill="url(#cl)"/>'
                         '<polygon points="92,28 50,50 50,96 92,72" fill="url(#cr)"/><polyline points="8,28 50,50 92,28" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.2"/>'
                         '<line x1="50" y1="50" x2="50" y2="96" stroke="rgba(255,255,255,.35)" stroke-width="1.2"/></svg>')
                style = "filter:drop-shadow(0 30px 40px rgba(20,8,60,.7))"
            elif kind == "ring":
                inner = ""
                style = ("border-radius:50%;border:" + str(max(14, size // 9)) + "px solid transparent;"
                         "background:linear-gradient(#0d0a24,#0d0a24) padding-box,conic-gradient(from 200deg,#a78bfa,#60a5fa,#f0abfc,#a78bfa) border-box;"
                         "box-shadow:0 0 50px rgba(139,92,246,.45),inset 0 0 30px rgba(96,165,250,.35);transform:rotateX(62deg)")
            else:
                inner = ""
                style = ("border-radius:50%;background:radial-gradient(circle at 32% 28%,#ffffff 0%,#c4b5fd 14%,#7c3aed 48%,#1e1b4b 100%);"
                         "box-shadow:0 0 60px rgba(139,92,246,.55),0 40px 60px rgba(0,0,0,.45)")
            return (f'<div id="{sid}-s{n}" data-layout-allow-overlap style="position:absolute;{pos};width:{size}px;height:{size}px;opacity:.75">'
                    f'<div style="width:100%;height:100%;{style}">{inner}</div></div>')
        decor = (f"""
    <div id="{sid}-floor" data-layout-allow-overlap style="position:absolute;left:-600px;right:-600px;bottom:-160px;height:640px;transform:perspective(720px) rotateX(70deg);transform-origin:50% 100%;
      background-image:linear-gradient(rgba(139,92,246,.55) 2px,rgba(0,0,0,0) 2px),linear-gradient(90deg,rgba(96,165,250,.45) 2px,rgba(0,0,0,0) 2px);background-size:130px 130px;
      -webkit-mask-image:linear-gradient(to top,rgba(0,0,0,.85),rgba(0,0,0,0) 80%);mask-image:linear-gradient(to top,rgba(0,0,0,.85),rgba(0,0,0,0) 80%);opacity:.45"></div>
    <div id="{sid}-horizon" data-layout-allow-overlap style="position:absolute;left:0;right:0;bottom:395px;height:2px;background:linear-gradient(90deg,rgba(139,92,246,0),rgba(167,139,250,.6),rgba(96,165,250,0));opacity:.5"></div>"""
                 + "".join(shape(n, *x) for n, x in enumerate(sh)) + f"""
    <div id="{sid}-wipe" data-layout-allow-overlap style="position:absolute;inset:-200px;z-index:50;pointer-events:none;background:linear-gradient(110deg,rgba(139,92,246,0) 30%,rgba(196,181,253,.55) 48%,rgba(147,197,253,.5) 52%,rgba(96,165,250,0) 70%);opacity:0"></div>
    <div id="{sid}-prog" data-layout-allow-overlap style="position:absolute;left:0;bottom:0;height:4px;width:100%;transform-origin:left center;background:linear-gradient(90deg,#8b5cf6,#60a5fa);box-shadow:0 0 12px rgba(139,92,246,.8)"></div>""")
        P = "transformPerspective: 1600"
        # nothing to see until a late first cue? Then the heading fills the screen, and leaves when the first item is spoken
        cue = [float(x) for x in re.findall(r"^tl\.fromTo\(.*, ([\d.]+)\);", tweens, re.M)]
        km = re.search(r'<div class="kicker"[^>]*?color:([^;"]+)[^>]*>(.*?)</div>', body, re.S)
        first_cue = min(cue) if cue else 0
        lead = globals().get("LEAD", {}).get(sid) or (lead_text(km[2]) if km else "")
        lead_on = bool(fade_in and km and lead and first_cue > 3.2)
        enter = first_cue - 0.35 if lead_on else 0.3
        if lead_on:
            print(f"  lead {sid:18} {first_cue:5.1f} s  {lead}")
            decor += (f'\n    <div id="{sid}-lead" data-layout-allow-overlap style="position:absolute;left:0;right:0;top:300px;display:flex;flex-direction:column;align-items:center;gap:34px;text-align:center">'
                      f'<div class="h1" style="font-size:{104 if len(lead) < 34 else 84}px;line-height:1.12;max-width:1500px;color:#fff;text-wrap:balance">{lead}</div>'
                      f'<div id="{sid}-leadbar" style="width:220px;height:8px;border-radius:8px;background:{km[1]};box-shadow:0 0 26px {km[1]}"></div></div>')
        fade = (f"tl.fromTo('#{sid}-floor', {{backgroundPosition: '0px 0px'}}, {{backgroundPosition: '0px {int(dur * 40)}px', duration: {dur:.2f}, ease: 'none'}}, 0);\n"
                f"tl.fromTo('#{sid}-wrap', {{rotationY: -3.5, rotationX: 2.5, scale: 0.99, {P}}}, {{rotationY: 3.5, rotationX: -1.5, scale: 1.035, duration: {dur:.2f}, ease: 'sine.inOut'}}, 0);\n"
                f"tl.fromTo('#{sid}-prog', {{scaleX: 0}}, {{scaleX: 1, duration: {dur:.2f}, ease: 'none'}}, 0);\n")
        for n in range(3):
            sgn = 1 if n % 2 == 0 else -1
            fade += (f"tl.fromTo('#{sid}-s{n}', {{y: {-30 * sgn}, x: {20 * sgn}, rotation: {-12 * sgn}, scale: 0.9}}, "
                     f"{{y: {40 * sgn}, x: {-60 * sgn}, rotation: {14 * sgn}, scale: 1.08, duration: {dur:.2f}, ease: 'sine.inOut'}}, 0);\n")
        if lead_on:
            fade += (f"tl.fromTo('#{sid}-lead', {{opacity: 0, rotationX: -50, y: 90, z: -260, {P}}}, {{opacity: 1, rotationX: 0, y: 0, z: 0, duration: 0.8, ease: 'expo.out'}}, 0.3);\n"
                     f"tl.fromTo('#{sid}-leadbar', {{scaleX: 0}}, {{scaleX: 1, duration: {max(0.8, first_cue - 1.4):.2f}, ease: 'none'}}, 0.6);\n"
                     f"tl.to('#{sid}-lead', {{opacity: 0, y: -110, scale: 0.7, duration: 0.35, ease: 'power2.in'}}, {first_cue - 0.55:.2f});\n")
        shp = json.dumps([f"#{sid}-s{n}" for n in range(3)])
        if fade_in:
            fade += (f"tl.fromTo('#{sid}-wipe', {{xPercent: -70, opacity: 1}}, {{xPercent: 70, opacity: 1, duration: 0.8, ease: 'power2.inOut'}}, 0);\n"
                     f"tl.set('#{sid}-wipe', {{opacity: 0}}, 0.82);\n"
                     f"tl.fromTo('#{sid}-wrap', {{opacity: 0}}, {{opacity: 1, duration: 0.01}}, 0.2);\n"
                     f"tl.fromTo({shp}, {{opacity: 0}}, {{opacity: 0.75, duration: 0.8}}, 0);\n"
                     f"tl.fromTo(gsap.utils.toArray('#{sid}-wrap > *').filter(e => !{json.dumps(own)}.includes(e.id)), "
                     f"{{opacity: 0, rotationX: -50, y: 90, z: -260, {P}, transformOrigin: '50% 100%'}}, "
                     f"{{opacity: 1, rotationX: 0, y: 0, z: 0, duration: 0.9, stagger: 0.13, ease: 'expo.out'}}, {enter:.2f});\n")
        fade += (f"tl.to('#{sid}-wrap > *', {{opacity: 0, rotationY: 38, x: -240, z: -320, {P}, transformOrigin: '0% 50%', duration: 0.45, stagger: 0.05, ease: 'power3.in'}}, {max(0.5, dur - 0.85):.2f});\n"
                 f"tl.to('#{sid}-wrap', {{opacity: 0, duration: 0.15}}, {max(0.6, dur - 0.18):.2f});\n")
    if MOTION == "mg3":
        # v3 (from Lesson 11.1): slow camera drift on the whole scene + a progress line along the bottom
        decor += f"""
    <div id="{sid}-prog" data-layout-allow-overlap style="position:absolute;left:0;bottom:0;height:4px;width:100%;transform-origin:left center;background:linear-gradient(90deg,#8b5cf6,#60a5fa);opacity:0.9;box-shadow:0 0 12px rgba(139,92,246,.8)"></div>"""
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
    if MOTION == "mg4":
        # 3D swing-in: the element turns toward the camera out of depth
        return (f"tl.fromTo('{sel}', {{opacity: 0, x: 140, y: {y}, z: -220, rotationY: -42, rotationX: 6, transformPerspective: 1400, transformOrigin: '0% 50%'}}, "
                f"{{opacity: 1, x: 0, y: 0, z: 0, rotationY: 0, rotationX: 0, duration: 0.8, ease: 'expo.out'}}, {max(0.05, t):.2f});\n")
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

KEY = {"openai", "claude", "anthropic", "angular", "rag", "mcp", "zod", "pgvector", "postgresql", "backend", "schema", "untrusted", "probabilistic",
       "metered", "streaming", "streamed", "tokens", "evaluation", "agents", "agentic", "pulsedesk", "signals", "rxjs", "contract", "aborted", "mock",
       "measurable", "safe", "useful", "security", "capstone", "real", "stop", "refund", "approval", "injection", "multimodal", "sse"}
cap_html, cap_tw = [], []
for g, idxs in enumerate(groups):
    s_ = max(0.15, times[idxs[0]][0] - 0.05)
    e = times[idxs[-1]][1] + 0.25
    if g + 1 < len(groups):
        e = min(e, times[groups[g + 1][0]][0] - 0.06)
    e = max(e, s_ + 0.3)
    spans = "".join(f'<span id="w{i}" class="w{" key" if norm(disp[i]) in KEY else ""}">{html.escape(disp[i])}</span>' for i in idxs)
    cap_html.append(f'<div id="cg{g}" class="clip cap" data-start="{s_:.2f}" data-duration="{e - s_:.2f}"><span class="cap-in" id="ci{g}">{spans}</span></div>')
    cap_tw.append(f"tl.fromTo('#ci{g}', {{opacity: 0, rotationX: -75, y: 40, scale: 0.92, transformPerspective: 900, transformOrigin: '50% 100%'}}, "
                  f"{{opacity: 1, rotationX: 0, y: 0, scale: 1, duration: 0.32, ease: 'back.out(1.7)', immediateRender: true}}, {s_:.2f});")
    for i in idxs:
        a, b = times[i]
        rest = "#c4b5fd" if norm(disp[i]) in KEY else "#f4f2ff"
        cap_tw.append(f"tl.to('#w{i}', {{backgroundColor: 'rgba(139,92,246,0.95)', boxShadow: '0 6px 22px rgba(139,92,246,0.65)', scale: 1.06, y: -3, zIndex: 3, color: '#ffffff', duration: 0.07}}, {a:.2f}); "
                      f"tl.to('#w{i}', {{backgroundColor: 'rgba(139,92,246,0)', boxShadow: '0 0 0 rgba(139,92,246,0)', scale: 1, y: 0, zIndex: 1, color: '{rest}', duration: 0.1}}, {max(a + 0.08, b):.2f});")

captions = f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; font-family: Inter, sans-serif; }}
    .cap {{ position: absolute; left: 0; right: 0; bottom: 96px; text-align: center; overflow: visible; }}
    .cap-in {{ display: inline-block; max-width: 1600px; padding: 12px 22px; border-radius: 22px;
              background: linear-gradient(rgba(16,11,38,.86),rgba(16,11,38,.86)) padding-box, linear-gradient(90deg,rgba(167,139,250,.75),rgba(96,165,250,.55),rgba(240,171,252,.6)) border-box;
              border: 2px solid transparent; box-shadow: 0 18px 50px rgba(6,3,24,.6), 0 0 30px rgba(139,92,246,.25);
              color: #f4f2ff; font-size: 44px; font-weight: 800; line-height: 1.3; letter-spacing: -0.01em; }}
    .w {{ display: inline-block; position: relative; z-index: 1; padding: 0 9px; margin: 0 2px; border-radius: 12px; }}
    .key {{ color: #c4b5fd; text-shadow: 0 0 18px rgba(167,139,250,.75); }}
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
      html, body {{ margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: #0b0920; }}
      #root {{ width: 100%; height: 100%; position: relative; }}
      #bg {{ position: absolute; inset: 0; background: repeating-linear-gradient(90deg, rgba(255,255,255,.022) 0 2px, rgba(255,255,255,0) 2px 46px), radial-gradient(1100px 760px at 80% 8%, rgba(124,92,246,.38) 0%, rgba(124,92,246,0) 62%), radial-gradient(900px 640px at 8% 100%, rgba(59,130,246,.22) 0%, rgba(59,130,246,0) 60%), linear-gradient(180deg, #120d2c 0%, #0a0820 100%); }}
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
