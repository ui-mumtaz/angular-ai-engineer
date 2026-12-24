# Scenes for Lesson 9 "History, cancellation, retries, loading and error states".
# Runs: lab/runs/l09-* (2026-12-24, gpt-6-luna). Code: commit 907ab50 (trimmed). No real screen reader used. Illustrative visuals say so.
exec(open("scene_kit.py", encoding="utf-8").read())
MOTION = "mg4"

C, V, R, G, W = "#7c9dff", "#a78bfa", "#ff5c7a", "#4ade80", "#e5ecff"
AR = "#ff4766"
AM = "#fbbf24"
HC, HV, HR, HG = "rgba(124,157,255,0.18)", "rgba(167,139,250,0.20)", "rgba(255,92,122,0.20)", "rgba(74,222,128,0.18)"
TOK.extend([(r"/\*", '/<span>*</span>'), (r"\*/", '<span>*</span>/')])
Y = C; B = V
SIZES = {"01-triaged": (2000, 800)}
PR = "localhost:4300 · Support Console (course lab)"
exec(open("helpers_from_20_6.py", encoding="utf-8").read())
exec(open("fx.py", encoding="utf-8").read())
E = _html.escape
GB = "Git Bash · lab/server"


def X(rows):
    return [(k, t if k == "cmd" else E(t)) for k, t in rows]


_log = log


def log(bi, d, sid, kicker, rows, phrases, **kw):
    _log(bi, d, sid, kicker, X(rows), phrases, **kw)


def cmd(t):
    return ("cmd", '<span class="muted">$</span> ' + E(t))


def plain(bi, d, sid, body, tw, fade_in=True):
    scenes.append((sid, bi, scene(sid, d, body, tw, fade_in=fade_in)))


def kick(text, colour=C, kid=None):
    i = f' id="{kid}"' if kid else ""
    return f'<div class="kicker"{i} style="color:{colour}">{text}</div>'


def note(nid, text, colour=C, w=None, fs=32):
    ww = f"width:{w}px;" if w else ""
    return (f'<div class="panel" id="{nid}" style="{ww}padding:16px 26px;border-color:{colour};border-width:2px">'
            f'<div class="h2" style="font-size:{fs}px;color:{colour};line-height:1.25">{text}</div></div>')


def card(cid, head, sub, colour, w=520, icon=""):
    ic = (f'<span style="flex:none;width:58px;height:58px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:900;'
          f'background:linear-gradient(135deg,{colour},rgba(255,255,255,.06));color:#fff">{icon}</span>') if icon else ""
    return (f'<div class="panel" id="{cid}" style="width:{w}px;padding:20px 24px;display:flex;gap:18px;align-items:center;border-color:{colour}">{ic}'
            f'<div><div class="h2" style="font-size:34px;color:{colour}">{head}</div><div class="body" style="font-size:28px;line-height:1.35">{sub}</div></div></div>')


def trap2(bi, d, sid, kicker, kcol, items, phrases):
    """trap() with its own heading: (wrong, right) pairs."""
    rows = "".join(f'<div style="display:flex;gap:18px;align-items:stretch" id="{sid}-{i}">'
                   f'<div class="panel" style="width:700px;padding:16px 24px;border-color:{R};border-width:2px"><div class="h2" style="font-size:31px;color:{R}">✗ {E(w_)}</div></div>'
                   f'<div class="panel" style="width:800px;padding:16px 24px;border-color:{G};border-width:2px"><div class="h2" style="font-size:31px;color:{G}">✓ {E(r_)}</div></div></div>'
                   for i, (w_, r_) in enumerate(items))
    body = f'{kick(kicker, kcol)}<div style="display:flex;flex-direction:column;gap:18px;margin-top:34px;align-items:center">{rows}</div>'
    tw = "".join(rv(f"#{sid}-{i}", A(bi, p, 1 + 4 * i)) for i, p in enumerate(phrases))
    plain(bi, d, sid, body, tw)


def swing(sel, t):
    return rv(sel, t)


def beam(bid, x1, y1, x2, y2, colour=C):
    """A glowing dashed connector drawn on (SVG stroke-dashoffset)."""
    return (f'<svg data-layout-allow-overlap width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none">'
            f'<line id="{bid}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{colour}" stroke-width="4" stroke-linecap="round" '
            f'style="stroke-dasharray:12 14;filter:drop-shadow(0 0 8px {colour});opacity:0"/></svg>')


def beam_on(bid, t):
    return (f"tl.fromTo('#{bid}', {{opacity: 0, strokeDashoffset: 260}}, {{opacity: 1, strokeDashoffset: 0, duration: 0.8, ease: 'power2.out', immediateRender: true}}, {t:.2f});\n"
            f"tl.to('#{bid}', {{strokeDashoffset: -520, duration: 6, ease: 'none'}}, {t + 0.8:.2f});\n")


def glow(sel, t, colour=C):
    return f"tl.to('{sel}', {{boxShadow: '0 0 0 3px {colour}, 0 0 60px {colour}', duration: 0.35}}, {t:.2f});\n"


def unglow(sel, t):
    return f"tl.to('{sel}', {{boxShadow: '0 30px 70px rgba(5,3,22,.55)', duration: 0.35}}, {t:.2f});\n"


IDS = re.findall(r"\*\*\[SCREEN:\s*(.*?)\]\*\*", open("../01-voiceover-script.md", encoding="utf-8").read())
LOG = "Git Bash · lab/server"


def S(sid):
    bi = IDS.index(sid)
    return blk(bi)


def chip(cid, t, c, fs=30):
    return f'<span class="chip" id="{cid}" style="margin:0;border-color:{c};color:{c};font-size:{fs}px">{t}</span>'


def seq(bi, items, fb=1.0, step=2.0):
    """items: (selector, phrase) → swing each in on its phrase."""
    return "".join(rv(s, A(bi, p, fb + step * i)) for i, (s, p) in enumerate(items))


def flip(sel, t):
    return (f"tl.fromTo('{sel}', {{opacity: 0, rotationX: -90, y: 30, transformPerspective: 900}}, "
            f"{{opacity: 1, rotationX: 0, y: 0, duration: 0.45, ease: 'back.out(2)', immediateRender: true}}, {max(0.05, t):.2f});\n")


def grow(sel, t, dur=0.8):
    return (f"tl.fromTo('{sel}', {{scaleX: 0}}, {{scaleX: 1, duration: {dur}, ease: 'power3.out', transformOrigin: '0% 50%', immediateRender: true}}, {max(0.05, t):.2f});\n")


def bars(pid, rows, vmax, w=900, lab=300, unit=""):
    """rows: (label, value, colour, value text). Lengths share one zero-based scale."""
    h = '<div style="display:flex;flex-direction:column;gap:16px">'
    for i, (l, v, c, vt) in enumerate(rows):
        h += (f'<div id="{pid}-{i}" style="display:flex;align-items:center;gap:20px"><span class="h2" style="width:{lab}px;font-size:32px">{l}</span>'
              f'<div style="width:{w}px;height:46px;position:relative"><div id="{pid}-b{i}" style="width:{max(4, w * v / vmax):.0f}px;height:46px;border-radius:0 12px 12px 0;'
              f'background:linear-gradient(90deg,{c}88,{c});box-shadow:0 10px 30px rgba(5,3,22,.5)"></div></div>'
              f'<span class="h2" style="font-size:32px;color:#fff;white-space:nowrap">{vt}</span></div>')
    return h + '</div>'


def bars_on(pid, bi, phrases):
    return "".join(rv(f"#{pid}-{i}", A(bi, p, 1 + 1.5 * i)) + grow(f"#{pid}-b{i}", A(bi, p, 1 + 1.5 * i) + 0.3) for i, p in enumerate(phrases))


def big(sid, kicker, head, chips_, gold=(), kc=C, size=76, first=None, foot=None):
    """Kinetic headline + anchored chips. chips_: (text, colour, phrase)."""
    bi, d = S(sid)
    body = kick(kicker, kc) + kin_html(f"{sid}-h", head, size=size, gold=gold) + '<div style="display:flex;gap:18px;margin-top:42px;flex-wrap:wrap;width:1660px">'
    body += "".join(chip(f"{sid}-c{i}", t, c, 32) for i, (t, c, _) in enumerate(chips_)) + '</div>'
    tw = kin(f"{sid}-h", A(bi, first, 0.4) if first else 0.4, 0.07) + seq(bi, [(f"#{sid}-c{i}", p) for i, (_, _, p) in enumerate(chips_)], 3)
    if foot:
        body += f'<div id="{sid}-f" style="margin-top:36px">{note(sid + "-ff", foot[0], foot[1], fs=34)}</div>'
        tw += rv(f"#{sid}-f", A(bi, foot[2], 10))
    plain(bi, d, sid, body, tw)


def qa(bi, d, sid, items):
    body = kick("Interview questions", V) + '<div style="display:flex;flex-direction:column;gap:20px;margin-top:26px;width:1660px">'
    tw = ""
    for i, (q, a, qp, ap) in enumerate(items):
        body += (f'<div id="{sid}-q{i}" class="panel" style="padding:20px 28px;display:flex;gap:20px;align-items:center;border-color:{V}"><span style="flex:none;width:60px;height:60px;border-radius:18px;background:{V};color:#fff;font-weight:900;font-size:32px;display:flex;align-items:center;justify-content:center">Q</span><span class="h2" style="font-size:34px">{E(q)}</span></div>'
                 f'<div id="{sid}-a{i}" class="panel" style="padding:18px 28px;margin-left:80px;display:flex;gap:20px;align-items:center;border-color:{G}"><span style="flex:none;width:54px;height:54px;border-radius:16px;background:{G};color:#06210f;font-weight:900;font-size:30px;display:flex;align-items:center;justify-content:center">A</span><span class="body" style="font-size:31px;color:#e9e6ff">{E(a)}</span></div>')
        tw += rv(f"#{sid}-q{i}", A(bi, qp, 1 + 6 * i)) + flip(f"#{sid}-a{i}", A(bi, ap, 3 + 6 * i))
    plain(bi, d, sid, body + '</div>', tw)




SMALL = "907ab50"


def flow(pid, items, y=0, w=320, gap=46):
    """Boxes joined by arrows, left to right. items: (title, sub, colour)."""
    h = f'<div style="display:flex;align-items:center;margin-top:{y}px">'
    for i, (t, s, c) in enumerate(items):
        if i:
            h += f'<div id="{pid}-a{i}" class="h1" style="width:{gap}px;text-align:center;font-size:40px;color:#cbd5f5">→</div>'
        h += (f'<div id="{pid}-{i}" class="panel" style="width:{w}px;height:190px;padding:22px 16px;text-align:center;border-color:{c};display:flex;flex-direction:column;justify-content:center">'
              f'<div class="h2" style="font-size:36px;color:{c}">{t}</div><div class="body" style="font-size:28px;line-height:1.3;margin-top:8px">{s}</div></div>')
    return h + '</div>'


def flow_on(pid, bi, phrases, fb=1.0, step=2.0):
    return "".join((rv(f"#{pid}-a{i}", A(bi, p, fb + step * i)) if i else "") + rv(f"#{pid}-{i}", A(bi, p, fb + step * i) + (0.15 if i else 0)) for i, p in enumerate(phrases))


def table(pid, head, rows, ws, cols=(C, V), fs=31):
    """Comparison table: first column label, then one cell per provider."""
    h = '<div style="display:flex;flex-direction:column;gap:14px;margin-top:32px">'
    h += f'<div id="{pid}-h" style="display:flex;gap:14px">' + "".join(f'<div class="h2" style="width:{w}px;font-size:36px;color:{c};padding:0 22px">{t}</div>' for t, w, c in zip(head, ws, ("#cbd5f5",) + tuple(cols))) + '</div>'
    for i, r in enumerate(rows):
        h += f'<div id="{pid}-{i}" style="display:flex;gap:14px">' + "".join(
            f'<div class="panel" style="width:{w}px;padding:16px 22px;border-color:{("rgba(255,255,255,.25)",) [0] if j == 0 else cols[(j - 1) % len(cols)]}"><span class="{"h2" if j == 0 else "mono"}" style="font-size:{fs}px">{E(t)}</span></div>'
            for j, (t, w) in enumerate(zip(r, ws))) + '</div>'
    return h + '</div>'


def screen(pid, lines, w=1500):
    """The chat as our Angular app shows it (redrawn). lines: (kind, text)."""
    col = {"user": C, "bot": V, "note": AM, "bad": R, "ok": G}
    h = f'<div class="panel" style="width:{w}px;padding:34px 44px;align-self:center;margin-top:36px;border-color:rgba(255,255,255,.25)">'
    for i, (k, t) in enumerate(lines):
        c = col[k]
        if k in ("user", "bot"):
            h += f'<div id="{pid}-{i}" style="margin:14px 0;font-size:46px;line-height:1.35"><span class="h2" style="font-size:36px;color:{c}">{"customer" if k == "user" else "assistant"}</span><br><span class="body" style="font-size:48px;color:#fff">{t}</span></div>'
        else:
            h += f'<div id="{pid}-{i}" class="h2" style="font-size:36px;color:{c};margin-top:24px;padding:16px 24px;border:2px solid {c};border-radius:14px">{t}</div>'
    return h + '</div>'


CUR = f'<span style="color:{C}">▍</span>'

# ── cold open ─────────────────────────────────────────────────────────────────
bi, d = S("cold-eleven")
body = (kick("Real run · lab/runs/l09-run-before.txt · one normal conversation", R) + '<div style="display:flex;gap:14px;margin-top:60px">' + "".join(
        f'<div id="ce-{i}" class="panel" style="width:138px;height:138px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;border-color:{R if i == 10 else G}"><span class="h1" style="font-size:52px;color:{R if i == 10 else G}">{i + 1}</span><span class="h2" style="font-size:30px;color:{R if i == 10 else G}">{"400" if i == 10 else "✓"}</span></div>' for i in range(11)) + '</div>'
        f'<div id="ce-n" style="margin-top:64px">{note("ce-nn", "every later question fails too", R, fs=48)}</div>')
plain(bi, d, "cold-eleven", body, "".join(rv(f"#ce-{i}", A(bi, "I ask 10 questions", 2) + .14 * i) for i in range(10)) + rv("#ce-10", A(bi, "question 11", 7)) + glow("#ce-10", A(bi, "and it fails", 8), R) + rv("#ce-n", A(bi, "And it will never", 11)))

big("cold-demo", "What no demo shows", "Real users ask more than three questions.",
    [("they talk for a long time", C, "They talk for a"), ("they reload the page", V, "they reload the page"), ("they lose their connection", AM, "and they lose their")], gold=("Real", "users"), kc=C, first="Real users have more")

# standard intro and ending: Tools/brand-kit
import sys; sys.dont_write_bytecode = True; sys.path.insert(0, r"C:\AI\AI Video Editor\Tools\brand-kit")
import brand_kit
P = "angular-ai-engineer"
bi, d = S("brand-intro")
body, tw = brand_kit.intro_parts("brandin", {"preset": P, "seconds": d, "series": "MODULE 3 · LESSON 9", "title": "History, Retries and Errors",
    "cues": {"channel": A(bi, "AI Learning Stack", 1), "host": 1.5, "title": A(bi, "to lesson 9", 2.6) - 0.15}})
plain(bi, d, "brandin", body, tw, fade_in=False)

bi, d = S("title")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="ti-k" style="color:{V}">Lesson 9 · Module 3 · Production AI UX</div>'
        f'<div id="ti-h" class="h1" style="font-size:120px;margin-top:22px;background:linear-gradient(90deg,#ffffff,#c7d2fe 55%,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent">Around the Answer</div>'
        '<div style="display:flex;gap:20px;justify-content:center;margin-top:50px">' + chip("ti-n0", "history", C, 40) + chip("ti-n1", "waiting", V, 40) + chip("ti-n2", "errors", R, 40) + chip("ti-n3", "second try", G, 40) + '</div></div>')
tw = rv("#ti-k", 0.2) + "tl.fromTo('#ti-h', {opacity: 0, rotationX: -70, z: -300, transformPerspective: 1200}, {opacity: 1, rotationX: 0, z: 0, duration: 0.9, ease: 'expo.out', immediateRender: true}, 0.3);\n"
tw += seq(bi, [("#ti-n0", "The history"), ("#ti-n1", "the waiting"), ("#ti-n2", "the errors"), ("#ti-n3", "and the second try")], 3, 1)
plain(bi, d, "title", body, tw, fade_in=False)

bi, d = S("objectives")
slide(bi, d, "objectives", "By the end of this lesson you can", [
    ("1", "Keep a conversation alive", "however long it gets", C), ("2", "Bring it back after a reload", "without a lie on the screen", V),
    ("3", "Add a second try that helps", "and doesn't make things worse", AM), ("4", "Write errors that say what to do", "", G)],
    ["Keep a conversation alive", "Bring it back after", "Add a second try", "And write error messages"], colour=V)

bi, d = S("where-we-are")
body = (kick("From lesson 8: every answer has a state", G) + '<div style="margin-top:60px">' + flow("ww", [("waiting", "no text yet", AM), ("writing", "text is arriving", C), ("one ending", "complete … failed", G)], 0, 440, 130) + '</div>'
        '<div style="display:flex;gap:18px;margin-top:56px">' + chip("ww-c0", "+ one more event", V, 40) + chip("ww-c1", "+ one more field", V, 40) + '</div>')
plain(bi, d, "where-we-are", body, flow_on("ww", bi, ["Waiting, writing", "writing, and then", "and then one ending"], 4, 1) + seq(bi, [("#ww-c0", "one more event"), ("#ww-c1", "or one more field")], 9, 2))

# ── the conversation that dies ────────────────────────────────────────────────
bi, d = S("before-run")
log(bi, d, "before-run", "Real run · lab/runs/l09-run-before.txt (shortened) · real SDK, fake network", [
    cmd("npm run l09 -- long"), ("ok", "question  1    1 messages  HTTP 200"), ("out", "…"), ("err", "question 11   21 messages  HTTP 400"), ("err", '  "message": "Body must be { messages: [...] }"')],
    ["I ran a normal", "Questions 1 to 10", "Questions 1 to 10", "Then comes status 400", "And the message says"], title=GB, stamp_text="CHAT IS DEAD", stamp_phrase="No user can do")

bi, d = S("root-cause")
code(bi, d, "root-cause", "lab/server/src/http/app.ts · before this lesson, commit 446ea57 · trimmed", "app.ts", [
    "messages: z.array(z.object({ role, content }))", "  .min(1)", "  .max(20)", "", "// 10 questions + 10 answers + 1 new question = 21"],
    "What happened", marks=[(2, "20 messages for each", HR), (0, "every question sends the", HC), (4, "After 10 questions and", HR)], fs=46)

bi, d = S("second-limit")
body = (kick("The second limit: 4,000 characters for each message", R) + '<div style="margin-top:56px">' + bars("sl", [("a question", 11, G, "about 10"), ("the limit", 4000, AM, "4,000"), ("one long answer", 4100, R, "4,100 in my test")], 4100, w=900, lab=360) + '</div>'
        f'<div id="sl-n" style="margin-top:56px">{note("sl-nn", "our own answer broke our own chat", R, fs=46)}</div>')
plain(bi, d, "second-limit", body, rv("#sl-1", A(bi, "Each message could have", 3)) + grow("#sl-b1", A(bi, "Each message could have", 3) + .3) + rv("#sl-0", A(bi, "That's plenty for a", 6)) + rv("#sl-2", A(bi, "one long answer was", 11)) + grow("#sl-b2", A(bi, "one long answer was", 11) + .3) + rv("#sl-n", A(bi, "Our own answer broke", 15)))

bi, d = S("poisoned")
def msgs(pid, rows, w=1300):
    return '<div style="display:flex;flex-direction:column;gap:16px;margin-top:40px">' + "".join(
        f'<div id="{pid}-{i}" class="panel" style="width:{w}px;padding:20px 28px;display:flex;justify-content:space-between;border-color:{c}"><span class="mono" style="font-size:36px;color:{c}">{t}</span><span class="h2" style="font-size:36px;color:{c}">{s}</span></div>' for i, (t, s, c) in enumerate(rows)) + '</div>'
body = kick("A poisoned history · illustration", R) + msgs("po", [("question", "fine", G), ("answer: 4,100 characters", "can't be sent", R), ("question", "blocked by the one above", "#8ea0c9"), ("question", "blocked by the one above", "#8ea0c9")])
plain(bi, d, "poisoned", body, rv("#po-0", A(bi, "I call this a", .5)) + rv("#po-1", A(bi, "One message in the", 3)) + glow("#po-1", A(bi, "can't be sent", 4), R) + rv("#po-2", A(bi, "so nothing after it", 6)) + rv("#po-3", A(bi, "so nothing after it", 6) + .4))

bi, d = S("why-resend")
body = (kick("The model remembers nothing between two calls · illustration", C) + '<div style="margin-top:56px">' + bars("wr", [("call 1", 1, C, "1 message"), ("call 2", 3, C, "3 messages"), ("call 3", 5, C, "5 messages"), ("call 10", 19, AM, "19 messages")], 19, w=1000, lab=200) + '</div>'
        f'<div id="wr-n" style="margin-top:50px">{note("wr-nn", "every call pays for the whole conversation again", AM, fs=42)}</div>')
plain(bi, d, "why-resend", body, "".join(rv(f"#wr-{i}", A(bi, "that has to be", 8) + .5 * i) + grow(f"#wr-b{i}", A(bi, "that has to be", 8) + .5 * i + .2) for i in range(3)) + rv("#wr-3", A(bi, "So a longer conversation", 11)) + grow("#wr-b3", A(bi, "So a longer conversation", 11) + .2) + rv("#wr-n", A(bi, "and more input tokens", 13)))

bi, d = S("three-options")
slide(bi, d, "three-options", "A conversation gets too long", [("✗", "Refuse it", "what we had", R), ("✓", "Send only the newest part", "we start here", G), ("Σ", "Summarize the old part", "keeps more · one more call · can be wrong", AM)],
      ["Refuse it", "Send only the newest", "Or let a model"], colour=C)

bi, d = S("recent-code")
code(bi, d, "recent-code", "lab/server/src/chat/recent.ts · simplified", "recent.ts", [
    "function recent(messages, maxChars = 24_000) {", "  let start = messages.length - 1;   // the last question", "  let size = messages[start].content.length;", "  while (start > 0 && size + messages[start - 1].content.length <= maxChars)", "    size += messages[--start].content.length;", "  // … one more rule, next", "  return { messages: messages.slice(start), trimmed: start > 0 };", "}"],
    "The function is called", marks=[(1, "We start with the", HC), (3, "Then we go back", HV), (4, "and take one more", HG), (6, "Everything before that", HR)], fs=34)

bi, d = S("recent-detail")
body = kick("An answer without its question · illustration", AM) + msgs("rd", [("question 1", "too old", "#8ea0c9"), ("answer 1", "it would fit, but its question is gone", R), ("question 2", "the list starts here", G), ("answer 2", "", G), ("question 3", "", G)])
plain(bi, d, "recent-detail", body, rv("#rd-0", .4) + rv("#rd-1", A(bi, "If the first message", 1.5)) + rv("#rd-2", A(bi, "So the list always", 9)) + rv("#rd-3", A(bi, "So the list always", 9) + .3) + rv("#rd-4", A(bi, "So the list always", 9) + .6))

bi, d = S("chars-or-tokens")
trap2(bi, d, "chars-or-tokens", "Characters or tokens?", V, [("tokens: exact, but one more call per request", "characters: rough, and free"), ("the same number for every language", "English: about 4 per token, Hindi: often fewer"), ("a limit close to the edge", "a limit far below the real one")],
      ["But that needs a", "In English, a token", "So I stay far"])

bi, d = S("memory-run")
log(bi, d, "memory-run", "Real run · lab/runs/l09-run-memory.txt (shortened) · live, tiny test limit", [
    ("sel", "“Hi, our workspace is called Bluebird.” … “What is our workspace called?”"), ("out", ""), ("ok", "complete   5 of 5 messages"), ("ok", "           “Your workspace is called Bluebird.”"), ("out", ""), ("err", "trimmed    3 of 5 messages"), ("err", "           “I can’t see your workspace name. …”")],
    ["The user says that", None, "With the complete history", "the answer is Bluebird", None, "With a history that", "the model says that"], title=GB, w=1720)

bi, d = S("memory-tokens")
body = (kick("Real run · lab/runs/l09-run-memory.txt · input tokens", C) + '<div style="margin-top:60px">' + bars("mt", [("complete history", 92, C, "92"), ("trimmed", 56, G, "56")], 92, w=1000, lab=360) + '</div>'
        '<div style="display:flex;gap:18px;margin-top:64px">' + chip("mt-c0", "you save money", G, 44) + chip("mt-c1", "the model forgets", R, 44) + '</div>')
plain(bi, d, "memory-tokens", body, bars_on("mt", bi, ["92 input tokens", "and 56 for the"]) + seq(bi, [("#mt-c0", "You save money"), ("#mt-c1", "and the model forgets")], 14, 1))

bi, d = S("tell-user")
body = (kick("The server says it, the screen shows it · redrawn", G) + f'<div id="tu-j" class="panel mono" style="margin-top:36px;padding:24px 34px;font-size:38px;border-color:{C};width:1500px;align-self:center">{{ "type": "done", "finish": "complete", <span style="color:{G}">"trimmed": true</span> }}</div>'
        + screen("tu", [("bot", "I can’t see your workspace name."), ("note", "This conversation is long. The assistant no longer sees its oldest messages.")]))
plain(bi, d, "tell-user", body, rv("#tu-j", A(bi, "it adds one word", 3)) + rv("#tu-1", A(bi, "And the screen says", 6)) + rv("#tu-0", A(bi, "And the screen says", 6) - .4))

bi, d = S("limits-server")
code(bi, d, "limits-server", "lab/server/src/http/app.ts · simplified", "app.ts", [
    "messages: up to 40", "question: up to  4,000 characters", "answer:   up to 20,000 characters", "", "the last message must be a question"],
    "The server still has", marks=[(0, "The browser sends its", HC), (1, "A question can have", HG), (2, "and an answer 20,000", HV), (4, "The last message has", HG)], fs=48)

bi, d = S("too-long")
body = (kick("The question stays in the box · redrawn", AM) + f'<div class="panel" id="tl-0" style="margin-top:44px;width:1500px;align-self:center;padding:34px 40px;border-color:rgba(255,255,255,.3)"><div class="body" style="font-size:44px;color:#fff">Here is the complete log of our import: 2026-12-24 …</div></div>'
        f'<div id="tl-1" class="h2" style="font-size:42px;color:{AM};margin-top:26px;width:1500px;align-self:center">4120 characters. Please keep a question under 4000.</div>'
        f'<div id="tl-n" style="margin-top:54px;align-self:center">{note("tl-nn", "the best error never leaves the browser", G, fs=44)}</div>')
plain(bi, d, "too-long", body, seq(bi, [("#tl-0", "And if somebody pastes"), ("#tl-1", "and a line below"), ("#tl-n", "The best error is")], .4, 7))

bi, d = S("trust-history")
body = kick("The history comes from the browser · illustration", R) + msgs("th", [("user:      I want a refund", "typed", C), ("assistant: Your refund is approved!", "invented by the user", R)], 1500) + (
        '<div style="display:flex;gap:18px;margin-top:56px">' + chip("th-c0", "text of a chat: harmless", G, 40) + chip("th-c1", "a real action: check it on the server", AM, 40) + '</div>')
plain(bi, d, "trust-history", body, seq(bi, [("#th-0", "The history comes from"), ("#th-1", "They can even invent"), ("#th-c0", "For the text of"), ("#th-c1", "But never let a")], 2, 4))

bi, d = S("after-run")
log(bi, d, "after-run", "Real runs · l09-run-after.txt, l09-run1-tests.txt (shortened) · fake network", [
    cmd("npm run l09 -- long 20"), ("ok", "question 20   39 messages  HTTP 200"), ("ok", "after the long answer      HTTP 200"), ("out", ""), ("sel", "test: 39 messages of 4,000 characters"), ("ok", "the model gets     5 messages"), ("ok", '"trimmed": true')],
    ["Here's the same conversation", "20 questions, 39 messages", "The conversation with the", None, "And there's a test", "The model gets the", "and the browser learns"], title=GB)

# ── reload ────────────────────────────────────────────────────────────────────
big("reload-title", "The next problem", "One press on F5, and everything was gone.",
    [("the chat lived in the page's memory", R, "the conversation lived in"), ("where do we keep it?", C, "So where do we")], gold=("everything", "gone"), kc=R, first="One press on F5")

bi, d = S("where-store")
slide(bi, d, "where-store", "Where can a conversation live?", [("1", "localStorage", "on this computer, maybe for months", AM), ("2", "sessionStorage", "this tab, normally gone when it closes", G), ("3", "A database on our server", "needs a login and rules · later in the course", V)],
      ["Local storage can stay", "Session storage belongs to", "And a database on"], colour=C, w=1500)

bi, d = S("session-why")
body = (kick("Why sessionStorage? · illustration", G) + '<div style="display:flex;gap:30px;margin-top:50px">' + card("sw-0", "Customer data", "support questions are private", C, 780, "1") + card("sw-1", "Shared computers", "an office, a library", AM, 780, "2") + '</div>'
        '<div style="display:flex;gap:18px;margin-top:60px">' + chip("sw-c0", "reload: the chat is kept", G, 44) + chip("sw-c1", "tab closed: removed", G, 44) + '</div>')
plain(bi, d, "session-why", body, seq(bi, [("#sw-0", "Support questions are customer"), ("#sw-1", "and many computers are"), ("#sw-c0", "A reload keeps the"), ("#sw-c1", "and closing the tab")], 2, 3))

bi, d = S("save-code")
code(bi, d, "save-code", "lab/client/src/app/chat/chat.store.ts · history.ts · simplified", "chat.store.ts", [
    "effect(() => {", "  const all = this.list();", "  if (all.at(-1)?.state === 'writing') return;", "  saveHistory(all);   // try { … } catch { }", "});"],
    "Saving is an effect", marks=[(1, "When the messages change", HC), (2, "But not for every", HR), (3, "We save when an", HG)], fs=46)

bi, d = S("load-code")
code(bi, d, "load-code", "lab/client/src/app/chat/history.ts · simplified", "history.ts", [
    "function loadHistory(): Message[] {", "  try {", "    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');", "    if (!Array.isArray(saved) || !saved.every(isMessage)) return [];", "    return saved.map(…);", "  } catch { return []; }", "}"],
    "Loading is more interesting", marks=[(2, "because saved data isn't", HR), (3, "So we check every", HG), (5, "If anything looks wrong", HV)], fs=37)

bi, d = S("version-key")
body = (kick("lab/client/src/app/chat/history.ts · real code", V) + f'<div id="vk-0" class="panel mono" style="margin-top:50px;padding:36px 44px;font-size:58px;border-color:{V};width:1500px">const KEY = \'support-chat<span id="vk-v" style="color:{G}">.v1</span>\';</div>'
        '<div style="display:flex;gap:18px;margin-top:64px">' + chip("vk-c0", "new shape → .v2", G, 44) + chip("vk-c1", "old data is ignored", C, 44) + '</div>')
plain(bi, d, "version-key", body, rv("#vk-0", A(bi, "And look at the", .4)) + seq(bi, [("#vk-c0", "you change that number"), ("#vk-c1", "and old data is")], 7, 2))

bi, d = S("reload-lie")
body = kick("Reloaded in the middle, loaded without a check · illustration", R) + screen("rl", [("user", "How do I set up single sign-on?"), ("note", "Thinking…"), ("bad", "nobody is thinking: the request ended with the old page")])
plain(bi, d, "reload-lie", body, rv("#rl-0", A(bi, "What if the user", 1)) + rv("#rl-1", A(bi, "the screen says", 7)) + rv("#rl-2", A(bi, "Nobody is thinking", 11)))

bi, d = S("reload-fix")
code(bi, d, "reload-fix", "lab/client/src/app/chat/history.ts · real code, split over lines", "history.ts", [
    "const RELOADED = { type: 'error', code: 'reloaded',", "  message: 'The page was reloaded before this answer was complete.',", "  retryable: true };", "", "saved.map((m) => isOpen(m) ? applyEvent(m, RELOADED) : m)"],
    "So when we load", marks=[(4, "every open answer gets", HG), (1, "the page was reloaded", HC), (2, "and a button to", HV)], fs=38)

bi, d = S("reload-run")
log(bi, d, "reload-run", "Real run · lab/runs/l09-run-browser.txt (shortened) · live answer", [
    ("sel", "reload while the answer is being written"), ("ok", "messages on the page:  4"), ("ok", "note:                  The page was reloaded before"), ("ok", "                       this answer was complete."), ("ok", "stop button:           off"), ("out", ""), ("gold", "server log:  end=stopped_by_browser")],
    ["I tried it in", "all 4 messages were", "The note was there", "The note was there", "and the stop button", None, "And the server had"], title="browser")

# ── retries ───────────────────────────────────────────────────────────────────
big("retry-title", "Try again", "One button, three questions.",
    [("when does it help?", C, "When does it help"), ("who does it?", V, "Who does it"), ("how often?", AM, "And how often")], gold=("three",), kc=G, size=96, first="And that brings us")

bi, d = S("when-helps")
trap2(bi, d, "when-helps", "1 · When does it help? The server decides: retryable", C, [("wrong key", "the model is busy"), ("the request is refused", "it took too long"), ("the same call fails in the same way", "the connection broke")], ["If the model is", "if it took too", "or if the connection"])

bi, d = S("who-retries")
body = (kick("2 · Who does it? The SDK already does", V) + '<div style="margin-top:60px">' + flow("wh", [("call 1", "busy", R), ("call 2", "after a short wait", R), ("call 3", "after a short wait", G)], 0, 440, 130) + '</div>'
        f'<div id="wh-n" style="margin-top:60px">{note("wh-nn", "only before the first word: the user doesn’t notice", G, fs=42)}</div>')
plain(bi, d, "who-retries", body, flow_on("wh", bi, ["The SDK already tries", "that's two more times", "with a short wait"], 1, 2) + rv("#wh-n", A(bi, "It only does that", 8)))

bi, d = S("retries-run")
body = (kick("Real run · lab/runs/l09-run-retries.txt · calls to a busy model (fake 429)", R) + '<div style="margin-top:64px">' + bars("rr", [("only the SDK tries again", 3, G, "3 calls"), ("SDK and browser", 9, R, "9 calls")], 9, w=900, lab=460) + '</div>'
        f'<div id="rr-n" class="h1" style="font-size:88px;margin-top:64px;color:#fff">3 × 3 = <span style="color:{R}">9</span></div>')
plain(bi, d, "retries-run", body, bars_on("rr", bi, ["One request from the", "Three requests from the"]) + rv("#rr-n", A(bi, "The numbers don't add", 14)))

big("retry-storm", "A retry storm", "Exactly when the provider is too busy.",
    [("every user sends 9 times as many calls", R, "Now every one of"), ("the problem gets bigger", R, "You make the problem"), ("automatic tries in one layer only", G, "automatic tries in one")], gold=("too", "busy"), kc=R, first="Exactly when the provider")

bi, d = S("user-decides")
body = (kick("In our app", G) + '<div style="display:flex;gap:40px;margin-top:56px">' + card("ud-0", "Server: the SDK", "tries again by itself", V, 780, "") + card("ud-1", "Browser: a button", "nothing starts by itself", G, 780, "") + '</div>'
        f'<div id="ud-n" style="margin-top:64px">{note("ud-nn", "reading the message is the waiting time, and it’s free", C, fs=42)}</div>')
plain(bi, d, "user-decides", body, seq(bi, [("#ud-0", "that layer is the"), ("#ud-1", "In the browser, nothing"), ("#ud-n", "And while they read")], 1, 5))

bi, d = S("how-often")
body = kick("3 · How often? Three times in total · redrawn", AM) + msgs("ho", [("try 1  failed", "[ Try again ]", C), ("try 2  failed", "[ Try again ]", C), ("try 3  failed", "Please contact support.", AM)], 1500)
plain(bi, d, "how-often", body, rv("#ho-0", A(bi, "Three times in total", 1.5)) + rv("#ho-1", A(bi, "Three times in total", 1.5) + .5) + rv("#ho-2", A(bi, "If the third try", 4)))

bi, d = S("can-retry-code")
code(bi, d, "can-retry-code", "lab/client/src/app/chat/message.ts · real code, split over lines", "message.ts", [
    "const MAX_TRIES = 3;", "const canRetry = (m?: Message) =>", "  m?.role === 'assistant'", "  && m.state === 'failed'", "  && m.retryable", "  && m.tries < MAX_TRIES;"],
    "that's one function", marks=[(3, "Only if the answer", HR), (4, "if the server says", HG), (5, "and if there were", HV)], fs=44)

bi, d = S("retry-code")
code(bi, d, "retry-code", "lab/client/src/app/chat/chat.store.ts · real code, trimmed", "chat.store.ts", [
    "retry() {", "  const last = this.list().at(-1);", "  if (last?.role !== 'assistant' || !canRetry(last)) return;", "  this.list.update((all) => all.slice(0, -1));", "  this.answers.next(newAnswer(last.id, last.tries + 1));", "}"],
    "And this is the", marks=[(3, "We take the failed", HR), (4, "and start a new", HG)], fs=42)

bi, d = S("same-pipe")
body = (kick("One way to start an answer", G) + '<div style="display:flex;align-items:center;gap:30px;margin-top:60px"><div style="display:flex;flex-direction:column;gap:30px">' + card("sp-0", "a question", "send()", C, 460) + card("sp-1", "a new try", "retry()", V, 460) + '</div>'
        f'<div id="sp-a" class="h1" style="font-size:60px;color:#cbd5f5">→</div>' + card("sp-2", '<span class="mono">answers.next()</span>', "one subject", AM, 500) + f'<div id="sp-b" class="h1" style="font-size:60px;color:#cbd5f5">→</div>' + card("sp-3", '<span class="mono">exhaustMap</span>', "one at a time", G, 420) + '</div>')
plain(bi, d, "same-pipe", body, seq(bi, [("#sp-0", "A question and a"), ("#sp-1", "a new try go"), ("#sp-a", "through the same subject"), ("#sp-2", "through the same subject"), ("#sp-b", "and the same exhaust"), ("#sp-3", "and the same exhaust")], 4, 1))

bi, d = S("focus-again")
code(bi, d, "focus-again", "lab/client/src/app/chat/chat.ts · real code, trimmed", "chat.ts", [
    "retry() {", "  this.box().nativeElement.focus();   // first", "  this.store.retry();                 // then the button goes away", "}", "", "expect(document.activeElement).toBe(box());   // the test"],
    "And do you remember", marks=[(1, "So we move the", HG), (2, "and then we start", HC), (5, "And a test checks", HV)], fs=40)

bi, d = S("retry-danger")
trap2(bi, d, "retry-danger", "What may run twice?", R, [("a refund, an order, an email", "a text answer: a little money, that's all"), ("“did the first one work?” nobody knows", "an ID that the server recognizes (module 4)")], ["Asking for text twice", "you need an ID"])

# ── waiting ───────────────────────────────────────────────────────────────────
big("waiting-title", "Now the waiting", "30 seconds without any change feels broken.",
    [("fair to the model", G, "That's fair to the"), ("not to a person", R, "But for a person")], gold=("broken",), kc=AM, first="we gave the model")

bi, d = S("slow-event")
code(bi, d, "slow-event", "chat.store.ts · message.ts · real code, trimmed", "chat.store.ts · message.ts", [
    "const slow = timer(8_000).pipe(map(() => ({ type: 'slow' })));", "merge(stream, stopped, slow)", "", "case 'slow':", "  return answer.state === 'waiting'", "    ? { ...answer, note: 'This is taking longer than usual. …' }", "    : answer;"],
    "So after 8 seconds", marks=[(5, "this is taking longer", HC), (0, "it's a timer that", HV), (6, "If the answer is", HG)], fs=39)

bi, d = S("slow-why")
trap2(bi, d, "slow-why", "What the message says", AM, [("“Almost done!”", "“This is taking longer than usual.”"), ("no choice", "“You can wait, or stop.”"), ("an invented progress bar", "only what we really know")], ["It says that we", "and it gives the", "And please, no progress"])

bi, d = S("loading-stages")
body = (kick("One answer, up to four stages", C) + '<div style="margin-top:60px">' + flow("ls", [("Thinking…", "right after the click", AM), ("Longer than usual", "after 8 seconds", AM), ("Text", "as it arrives", C), ("The end", "complete, or a note", G)], 0, 385, 50) + '</div>'
        f'<div id="ls-n" style="margin-top:60px">{note("ls-nn", "at every moment: what’s going on, and a way to stop", G, fs=42)}</div>')
plain(bi, d, "loading-stages", body, flow_on("ls", bi, ["Thinking, right after", "Longer than usual", "Then the text", "And at the end"], 3, 2) + rv("#ls-n", A(bi, "At every moment", 13)))

# ── errors ────────────────────────────────────────────────────────────────────
bi, d = S("errors-title")
slide(bi, d, "errors-title", "A good error message answers", [("1", "What happened?", "", R), ("2", "Is my text safe?", "", AM), ("3", "What can I do now?", "", G)], ["What happened", "Is my text safe", "And what can I"], colour=R)

bi, d = S("unreachable")
body = (kick("The server was down · redrawn, text from the app", R) + '<div style="display:flex;flex-direction:column;gap:34px;margin-top:50px">'
        f'<div id="un-0">{note("un-n0", "✗ The connection was lost. This answer is not complete.", R, fs=44)}</div><div id="un-1">{note("un-n1", "which answer? nothing had arrived", "#8ea0c9", fs=38)}</div>'
        f'<div id="un-2">{note("un-n2", "✓ The assistant can’t be reached. Check your connection and try again.", G, fs=44)}</div></div>')
plain(bi, d, "unreachable", body, seq(bi, [("#un-0", "the connection was lost"), ("#un-1", "But there was no"), ("#un-2", "the assistant can't be")], 3, 4))

bi, d = S("html-error")
body = (kick("Something in front of the server answers instead · illustration", AM) + '<div style="margin-top:56px">' + flow("he", [("Browser", "expects JSON", C), ("Proxy", "&lt;h1&gt;502&lt;/h1&gt;", AM), ("Our server", "down", R)], 0, 440, 130) + '</div>'
        '<div style="display:flex;gap:18px;margin-top:60px">' + chip("he-c0", "the error handling breaks", R, 42) + chip("he-c1", "ours: “can't be reached”", G, 42) + '</div>')
plain(bi, d, "html-error", body, rv("#he-2", A(bi, "If your server is", 3)) + rv("#he-a2", A(bi, "something in front of", 5)) + rv("#he-1", A(bi, "something in front of", 5)) + rv("#he-a1", A(bi, "If your code expects", 10)) + rv("#he-0", A(bi, "If your code expects", 10)) + seq(bi, [("#he-c0", "it breaks inside of"), ("#he-c1", "Our code treats that")], 12, 4))

bi, d = S("error-table")
body = kick("What the user sees · lab/client and lab/server", G) + table("et", ("", "the message", "button"), [
    ("busy", "The assistant is busy.", "Try again"), ("too slow", "The assistant took too long.", "Try again"), ("not reached", "The assistant can't be reached.", "Try again"), ("lost", "This answer is not complete.", "Try again"), ("our mistake", "The assistant could not answer.", "none")], (340, 880, 380), cols=(C, G), fs=35)
plain(bi, d, "error-table", body, rv("#et-h", .4) + seq(bi, [("#et-0", "Busy"), ("#et-1", "Too slow"), ("#et-2", "Can't be reached"), ("#et-3", "Lost in the middle"), ("#et-4", "And a mistake on")], 2, 3))

bi, d = S("stopped-run")
log(bi, d, "stopped-run", "Real run · lab/runs/l09-run-browser.txt (shortened) · our server turned off", [
    ("sel", "one question, then two clicks on “Try again”"), ("err", "try 1:  can't be reached      [ Try again ]"), ("err", "try 2:  can't be reached      [ Try again ]"), ("gold", "try 3:  … Please contact support.   no button")],
    ["I turned the server", "The first two times", "The first two times", "The third time"], title="browser")

bi, d = S("new-chat")
code(bi, d, "new-chat", "lab/client/src/app/chat/chat.store.ts · real code", "chat.store.ts", [
    "clear() {", "  this.stop();        // first end the running answer", "  this.list.set([]);  // then forget everything", "}"],
    "And one more button", marks=[(1, "First, it stops the", HG), (2, "Then it clears the", HC)], fs=47)

bi, d = S("cancel-ways")
body = (kick("Four ways to cancel, one place where it happens", C) + '<div style="display:flex;gap:18px;margin-top:56px;flex-wrap:wrap;width:1660px">' + "".join(chip(f"cw-{i}", t, C, 44) for i, t in enumerate(["Stop button", "Escape", "New chat", "leave the page"])) + '</div>'
        '<div style="margin-top:60px">' + flow("cx", [("one subscription", "ends", V), ("the request", "is closed", AM), ("the model call", "stops", G)], 0, 440, 130) + '</div>')
plain(bi, d, "cancel-ways", body, seq(bi, [("#cw-0", "The stop button"), ("#cw-1", "the escape key"), ("#cw-2", "new chat, and leaving"), ("#cw-3", "and leaving the page")], 2, 1) + flow_on("cx", bi, ["All four end the", "and all four close", "the call to the"], 7, 1.5))

# ── tests ─────────────────────────────────────────────────────────────────────
bi, d = S("tests-run")
log(bi, d, "tests-run", "Real run · lab/runs/l09-run1-tests.txt (shortened)", [
    ("sel", "server"), ("ok", "# pass 81   # fail 0      4 new"), ("out", ""), ("sel", "browser"), ("ok", "Tests  19 passed (19)     10 new"), ("out", ""), ("gold", "no model, no network")],
    ["On the server", "there are 81", None, "In the browser", "there are 19", None, "and none of them"], title="npm test")

bi, d = S("test-code")
code(bi, d, "test-code", "lab/client/src/app/chat/chat.spec.ts · real code, trimmed", "chat.spec.ts", [
    "await ask('First');  /* … complete: 'One' */", "await ask('Second'); await receive({ type: 'delta', text: 'Tw' });", "fixture.destroy(); await open();   // the reload", "", "expect(el.textContent).toContain('One');", "expect(el.textContent).toContain('The page was reloaded');", "expect(button('Stop').getAttribute('aria-disabled')).toBe('true');", "", "button('Try again').click();", "// sent: ['First', 'One', 'Second']"],
    "This one is my", marks=[(1, "We ask two questions", HC), (2, "and we destroy the", HR), (4, "The first answer must", HG), (5, "the note must be", HG), (6, "and nothing may look", HG), (8, "Then we click try", HV), (9, "and check what's sent", HG)], fs=34)

bi, d = S("honest-limits")
trap2(bi, d, "honest-limits", "What we did not prove", AM, [("Every browser, a real screen reader", "one browser, checked by script"), ("24,000 characters is the best limit", "it's my choice, not a measured value"), ("A provider that's really busy", "a fake one")], ["I tested in one", "The limit of 24,000", "And the busy provider"])

bi, d = S("examples")
slide(bi, d, "examples", "Which way fits your app?", [("1", "Short support chats", "the newest part is enough", C), ("2", "A tutor or a coach", "add a summary: old facts matter", V), ("3", "The plan, the order", "not in the history: the server adds them every time", G)],
      ["For short support chats", "For a tutor or", "And important facts"], colour=G, w=1500)

bi, d = S("mistakes")
trap2(bi, d, "mistakes", "Common mistakes", AM, [("A limit that ends the conversation", "send the newest part, and say so"), ("Still “thinking” after a reload", "an open answer is a failed one"), ("Tries in two layers", "one layer: they multiply"), ("A button that can never help", "only if retryable, 3 tries"), ("One message for every error", "what happened, what now")],
      ["A limit that ends", "A saved answer that's", "Tries in two layers", "A button for an", "And one message for"])

bi, d = S("interview-1")
qa(bi, d, "interview-1", [("A chat gets longer and longer. What do you do?", "Send the newest part that fits, starting with a question. Keep important facts outside. Tell the user. If old details matter, add a summary.", "a chat gets longer", "Send the newest part")])
bi, d = S("interview-2")
qa(bi, d, "interview-2", [("Where do you put retries?", "In one layer, before the first word, with a limit and a wait. Two layers multiply.", "Question two", "In one layer only"),
                          ("What happens to a running answer after a reload?", "The request is closed, and the saved answer is marked as not complete.", "Question three", "The request is closed")])

bi, d = S("challenge")
body = (kick("Your challenge", AM) + f'<div id="ch-a" class="panel" style="margin-top:24px;padding:28px 34px;border-color:{AM};width:1600px"><div class="h2" style="font-size:42px">Save the half answer too</div></div>'
        f'<div id="ch-c" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{V};width:1600px"><div class="h2" style="font-size:36px">Not more than once per second</div></div>'
        f'<div id="ch-b" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{G};width:1600px"><div class="kicker" style="color:{G}">Done when</div><div class="h2" style="font-size:36px;margin-top:12px">a test shows the half text after a reload, together with the note</div></div>')
plain(bi, d, "challenge", body, rv("#ch-a", A(bi, "Save the half answer", 7)) + rv("#ch-c", A(bi, "but not more than", 9)) + rv("#ch-b", A(bi, "You're done when", 11)))

bi, d = S("checkpoint")
log(bi, d, "checkpoint", "Git checkpoint · github.com/ui-mumtaz/angular-ai-engineer", [
    cmd("git checkout " + SMALL), ("ok", "cd lab/server && npm install"), ("ok", "npm run l09 -- long       # no key"), ("ok", "npm run l09 -- retries    # no key"), ("sel", "npm run l09 -- memory     # your OpenAI key, 2 real calls")],
    ["You'll find the checkpoint", "You'll find the checkpoint", "Start with the command", "and then retries", "The command memory makes"], title="lab", w=1720)

bi, d = S("recap")
slide(bi, d, "recap", "Recap", [("1", "A long conversation is normal", "trim it, and say so", C), ("2", "Saved data can be wrong", "check it", V), ("3", "Open after a reload = failed", "", AM),
      ("4", "Automatic tries in one layer", "and a button that can give up", R), ("5", "Every error says what to do next", "", G)],
      ["A long conversation is", "Saved data can be", "An open answer after", "Automatic tries belong in", "And every error says"], colour=V)

bi, d = S("next")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="nx-k" style="color:{V}">Next · Lesson 10 · Module 4</div><div id="nx-h" class="h1" style="font-size:112px;margin-top:20px;line-height:1.1">Function Calling</div>'
        f'<div id="nx-s" class="body" style="font-size:38px;margin-top:22px">the model asks · our server decides</div></div>')
plain(bi, d, "next", body, rv("#nx-k", 0.3) + flip("#nx-h", A(bi, "function calling", 1.5)) + rv("#nx-s", A(bi, "it can ask our", 6)))

bi, d = S("brand-ending")
body, tw = brand_kit.ending_parts("brandout", {"preset": P, "seconds": d, "question": "Ask a question", "next_title": "Lesson 10: Function Calling", "signoff": "See you in Lesson 10",
    "cues": {"like": A(bi, "a like", 2), "subscribe": A(bi, "subscribe to", 3), "comment": A(bi, "ask your questions", 4.5), "next": A(bi, "I'll see you", 6.5) - 0.15, "signoff": A(bi, "in lesson", 7.5) - 0.15}})
plain(bi, d, "brandout", body, tw)
