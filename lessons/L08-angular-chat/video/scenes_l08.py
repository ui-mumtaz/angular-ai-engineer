# Scenes for Lesson 8 "Angular AI chat interface with Signals and RxJS".
# Runs: lab/runs/l08-* (2026-12-23, gpt-6-luna). Code: commit aa1eef3 (trimmed). No real screen reader used. Illustrative visuals say so.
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




SMALL = "aa1eef3"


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
bi, d = S("cold-stop")
body = kick("The old chat · redrawn from a real run · lab/runs/l08-run-browser.txt", R) + screen("cs", [("user", "How do I set up single sign-on?"), ("bot", "An organization admin can usually set this up under Settings → Security"), ("bad", "next request to the model: this half answer is in it, as a finished one")], 1560)
plain(bi, d, "cold-stop", body, seq(bi, [("#cs-0", "I ask my chat"), ("#cs-1", "The answer starts"), ("#cs-2", "And look at what")], 0.4, 3) + glow("#cs-2", A(bi, "as if the model", 14), R))

big("cold-three", "It looked fine in every demo", "Three bugs. I only found them because I measured.",
    [("stop: the keyboard was lost", R, "The stop button threw"), ("the note was gone", R, "And the note that"), ("half an answer in the history", R, "that was only the first")], gold=("measured.",), kc=R, first="And that was only")

# standard intro and ending: Tools/brand-kit
import sys; sys.dont_write_bytecode = True; sys.path.insert(0, r"C:\AI\AI Video Editor\Tools\brand-kit")
import brand_kit
P = "angular-ai-engineer"
bi, d = S("brand-intro")
body, tw = brand_kit.intro_parts("brandin", {"preset": P, "seconds": d, "series": "MODULE 3 · LESSON 8", "title": "The Angular Chat Interface",
    "cues": {"channel": A(bi, "AI Learning Stack", 1), "host": 1.5, "title": A(bi, "to lesson 8", 2.6) - 0.15}})
plain(bi, d, "brandin", body, tw, fade_in=False)

bi, d = S("title")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="ti-k" style="color:{V}">Lesson 8 · Module 3 · Production AI UX</div>'
        f'<div id="ti-h" class="h1" style="font-size:140px;margin-top:22px;background:linear-gradient(90deg,#ffffff,#c7d2fe 55%,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent">The Chat Interface</div>'
        f'<div id="ti-s" class="h2" style="font-size:42px;color:#cbd5f5;margin-top:34px">Angular signals + RxJS</div>'
        '<div style="display:flex;gap:20px;justify-content:center;margin-top:44px">' + chip("ti-n0", "mouse", C, 38) + chip("ti-n1", "keyboard", V, 38) + chip("ti-n2", "screen reader", G, 38) + '</div></div>')
tw = rv("#ti-k", 0.2) + "tl.fromTo('#ti-h', {opacity: 0, rotationX: -70, z: -300, transformPerspective: 1200}, {opacity: 1, rotationX: 0, z: 0, duration: 0.9, ease: 'expo.out', immediateRender: true}, 0.3);\n"
tw += rv("#ti-s", A(bi, "with Angular signals", 2)) + rv("#ti-n0", A(bi, "with a mouse", 5)) + rv("#ti-n1", A(bi, "with a keyboard", 6)) + rv("#ti-n2", A(bi, "with a screen reader", 7))
plain(bi, d, "title", body, tw, fade_in=False)

bi, d = S("objectives")
slide(bi, d, "objectives", "By the end of this lesson you can", [
    ("1", "Give every message its own state", "", C), ("2", "Signal or RxJS? Decide with one question", "", V),
    ("3", "Build a chat that works without a mouse", "and that a screen reader can follow", AM), ("4", "Test it without a model or a network", "", G)],
    ["Give every message", "Decide what belongs", "Build a chat that", "And test all of"], colour=V)

bi, d = S("where-we-are")
body = (kick("What we have, and what's missing", C) + '<div style="margin-top:60px">' + flow("ww", [("Stream", "lesson 7: finished", G), ("The chat", "state, keys, sound", AM), ("The reader", "a person", C)], 0, 440, 130) + '</div>'
        '<div style="display:flex;gap:18px;margin-top:56px">' + chip("ww-c0", "pieces of text", G, 38) + chip("ww-c1", "one ending: done or error", G, 38) + '</div>')
plain(bi, d, "where-we-are", body, rv("#ww-0", A(bi, "From lesson 7", 2)) + rv("#ww-c0", A(bi, "It gives us pieces", 4)) + rv("#ww-c1", A(bi, "exactly one ending", 6)) + rv("#ww-a1", A(bi, "What's missing is", 11)) + rv("#ww-1", A(bi, "everything between that", 12)) + rv("#ww-a2", A(bi, "and the person who", 14)) + rv("#ww-2", A(bi, "and the person who", 14) + .15))

# ── the old version ───────────────────────────────────────────────────────────
bi, d = S("old-code")
code(bi, d, "old-code", "app.ts before this lesson · real code, commit 1ca3abd", "app.ts", [
    "protected readonly messages = signal<ChatMessage[]>([]);", "protected readonly draft = signal('');", "protected readonly streaming = signal(false);", "protected readonly meta = signal('');   // the note"],
    "This was my old", marks=[(0, "A list of messages", HC), (1, "A draft for the", HV), (2, "A flag for streaming", HR), (3, "And one note for", HR)], fs=42)

bi, d = S("before-run")
log(bi, d, "before-run", "Real run · lab/runs/l08-run-browser.txt (shortened) · live answers", [
    ("sel", "BEFORE · stop with the keyboard"), ("ok", "focus before:  Stop button"), ("err", "focus after:   BODY"), ("out", ""), ("err", "next request:  the half answer is included"), ("err", "the note:      gone")],
    ["I pressed stop with", "the focus was on", "it was on the", None, "In the next request", "And the note was"], title="browser")

bi, d = S("root-cause")
body = (kick("Two bugs, one cause", R) + '<div style="display:flex;gap:30px;margin-top:44px">' + card("rc-0", "The half answer was sent", "", R, 780, "") + card("rc-1", "The note was lost", "", R, 780, "") + '</div>'
        + f'<div id="rc-m" class="panel mono" style="margin-top:44px;padding:28px 36px;font-size:44px;border-color:{AM};width:1590px">{{ role, content }}</div>'
        + f'<div id="rc-n" style="margin-top:36px">{note("rc-nn", "the message doesn’t know how it ended", AM, fs=44)}</div>')
plain(bi, d, "root-cause", body, seq(bi, [("#rc-0", "The half answer and"), ("#rc-1", "the missing note"), ("#rc-n", "the message didn't know"), ("#rc-m", "It was only a")], 4, 2))

# ── message state ─────────────────────────────────────────────────────────────
bi, d = S("state-list")
ST = [("complete", G, "complete, cut off"), ("length", AM, "cut off by the"), ("blocked", R, "blocked, unknown"), ("unknown", AM, "unknown, stopped"), ("stopped", V, "stopped by the"), ("failed", R, "or failed")]
body = (kick("Every answer has a state", G) + '<div style="margin-top:46px">' + flow("sl8", [("waiting", "no text yet", AM), ("writing", "text is arriving", C)], 0, 440, 110) + '</div>'
        f'<div id="sl8-e" class="h2" style="font-size:38px;color:#cbd5f5;margin-top:46px">then exactly one ending</div><div style="display:flex;gap:18px;margin-top:22px;flex-wrap:wrap;width:1660px">' + "".join(chip(f"sl8-c{i}", t, c, 42) for i, (t, c, _) in enumerate(ST)) + '</div>')
plain(bi, d, "state-list", body, flow_on("sl8", bi, ["It's waiting, when", "It's writing, while"], 3, 4) + rv("#sl8-e", A(bi, "And then it ends", 10)) + seq(bi, [(f"#sl8-c{i}", p) for i, (_, _, p) in enumerate(ST)], 12, 1))

bi, d = S("state-type")
code(bi, d, "state-type", "lab/client/src/app/chat/message.ts · real code, trimmed", "message.ts", [
    "interface Question { id; role: 'user'; text: string }", "interface Answer {", "  id; role: 'assistant'; text: string;", "  state: AnswerState;", "  note: string;", "}", "type Message = Question | Answer;"],
    "In TypeScript, it looks", marks=[(0, "A question has a", HC), (3, "a state, and a", HG), (6, "They're two different types", HV), (4, "And the note lives", HG)], fs=40)

bi, d = S("waiting-writing")
body = (kick("Two states, because the user sees two things · redrawn", C) + '<div style="display:flex;gap:40px;margin-top:44px">'
        f'<div id="wt-0" class="panel" style="width:800px;padding:32px 38px;border-color:{AM}"><div class="h2" style="font-size:38px;color:{AM}">waiting</div><div class="body" style="font-size:48px;margin-top:20px;color:{AM}">Thinking…</div></div>'
        f'<div id="wt-1" class="panel" style="width:800px;padding:32px 38px;border-color:{C}"><div class="h2" style="font-size:38px;color:{C}">writing</div><div class="body" style="font-size:48px;margin-top:20px;color:#fff">Open Settings{CUR}</div></div></div>')
plain(bi, d, "waiting-writing", body, seq(bi, [("#wt-0", "While we wait"), ("#wt-1", "When the first piece")], 5, 7))

bi, d = S("one-truth")
code(bi, d, "one-truth", "lab/client/src/app/chat/chat.store.ts · real code", "chat.store.ts", [
    "// streaming = signal(false)   removed", "// draft = signal('')          removed", "", "busy = computed(() => isOpen(this.list().at(-1)));"],
    "Notice what's missing", marks=[(0, "no streaming flag", HR), (1, "there's no draft", HR), (3, "If the last message", HG)], fs=44)

bi, d = S("apply-event")
code(bi, d, "apply-event", "lab/client/src/app/chat/message.ts · real code, trimmed", "message.ts", [
    "function applyEvent(answer: Answer, event: AnswerEvent): Answer {", "  switch (event.type) {", "    case 'delta':", "      return { ...answer, state: 'writing', text: answer.text + event.text };", "    case 'done':", "      return { ...answer, state: event.finish, note: NOTE[event.finish] };", "    case 'error':", "      return { ...answer, state: 'failed', note: event.message };", "  }", "}"],
    "With one small function", marks=[(0, "It takes the old", HC), (3, "A piece of text", HG), (5, "Done sets the", HV), (7, "An error sets the", HR)], fs=34)

bi, d = S("stop-event")
code(bi, d, "stop-event", "lab/client/src/app/chat/message.ts · real code, split over two lines", "message.ts", [
    "type AnswerEvent = StreamEvent | { type: 'stopped' };", "", "case 'stopped':", "  return { ...answer, state: 'stopped',", "           note: 'Stopped. This answer is not complete.' };"],
    "And here's my favorite", marks=[(0, "Stop is an event", HV), (2, "the answer gets a", HG)], fs=42)

bi, d = S("pure")
body = (kick("No Angular. No network.", G) + '<div style="margin-top:60px">' + flow("pu", [("old answer", "+ one event", C), ("applyEvent()", "the rules", V), ("new answer", "nothing else changes", G)], 0, 440, 130) + '</div>'
        f'<div id="pu-n" style="margin-top:60px">{note("pu-nn", "keep the rules of your chat outside the component", G, fs=44)}</div>')
plain(bi, d, "pure", body, flow_on("pu", bi, ["You give it two", "This function knows nothing", "and you get one"], 1, 3) + rv("#pu-n", A(bi, "keep the rules of", 13)))

bi, d = S("example-stop")
def ev(i, e, st, tx, c):
    return (f'<div id="ex-{i}" style="display:flex;gap:18px;align-items:stretch"><div class="panel mono" style="width:330px;padding:20px 24px;font-size:34px;border-color:{c};color:{c}">{e}</div>'
            f'<div class="panel" style="width:1300px;padding:18px 26px;border-color:{c};display:flex;gap:26px;align-items:center"><span class="h2" style="font-size:36px;color:{c};width:210px">{st}</span><span class="body" style="font-size:36px;color:#fff">{tx}</span></div></div>')
body = (kick("One example, step by step · illustration", C) + '<div style="display:flex;flex-direction:column;gap:20px;margin-top:40px">' + ev(0, "send", "waiting", "“”", AM) + ev(1, "delta", "writing", "“Open Settings”", C) + ev(2, "stopped", "stopped", "“Open Settings” + This answer is not complete.", V) + '</div>'
        f'<div id="ex-n" style="margin-top:40px">{note("ex-nn", "the old answers were never changed", G, fs=40)}</div>')
plain(bi, d, "example-stop", body, seq(bi, [("#ex-0", "The answer is waiting"), ("#ex-1", "A piece arrives"), ("#ex-2", "I press stop"), ("#ex-n", "and the old ones")], 3, 4))

# ── history ───────────────────────────────────────────────────────────────────
bi, d = S("history")
code(bi, d, "history", "lab/client/src/app/chat/message.ts · real code, trimmed", "message.ts", [
    "function toHistory(messages: Message[]): ChatMessage[] {", "  return messages", "    .filter((m) => m.role === 'user'", "      || m.state === 'complete'", "      || m.state === 'length')", "    .map((m) => ({ role: m.role, content: m.text }));", "}", "// stopped, failed: on the screen, not in here"],
    "One function decides that", marks=[(2, "All the questions go", HC), (3, "only the ones that", HG), (4, "or that reached the", HG), (7, "Stopped and failed answers", HR)], fs=37)

bi, d = S("history-why")
body = kick("Cut off by the limit: keep it · illustration", AM) + screen("hw", [("bot", "Step 1 … Step 2 … Step 3: open the"), ("note", "Cut off: the answer hit its length limit."), ("user", "Please continue")]) + f'<div id="hw-n" style="margin-top:32px">{note("hw-nn", "your product may decide differently: one place, one test", V, fs=36)}</div>'
plain(bi, d, "history-why", body, seq(bi, [("#hw-0", "Why do I keep"), ("#hw-1", "cut off by the"), ("#hw-2", "please continue"), ("#hw-n", "That's a product decision")], 0.4, 3))

bi, d = S("history-two-questions")
body = (kick("Two questions in a row", C) + '<div style="display:flex;flex-direction:column;gap:18px;margin-top:40px">' + card("tq-0", "user", "Explain SSO", C, 1100) + card("tq-1", "user", "And for Google?", C, 1100) + '</div>'
        '<div style="display:flex;gap:18px;margin-top:46px">' + chip("tq-c0", "OpenAI: normal answer in my run", G, 38) + chip("tq-c1", "live Claude: not tried yet", AM, 38) + '</div>')
plain(bi, d, "history-two-questions", body, rv("#tq-0", A(bi, "the model sees two", 1)) + rv("#tq-1", A(bi, "the model sees two", 1) + 0.6) + rv("#tq-c0", A(bi, "In my run with", 6)) + rv("#tq-c1", A(bi, "I haven't tried that", 11)))

# ── signals and RxJS ──────────────────────────────────────────────────────────
bi, d = S("signals-or-rx")
body = (kick("Signals or RxJS? Both.", V) + '<div style="display:flex;gap:40px;margin-top:60px">'
        f'<div id="sr-0" class="panel" style="width:800px;padding:44px;border-color:{C};text-align:center"><div class="h1" style="font-size:72px;color:{C}">Signal</div><div class="h2" style="font-size:46px;margin-top:22px">What is true now?</div></div>'
        f'<div id="sr-1" class="panel" style="width:800px;padding:44px;border-color:{V};text-align:center"><div class="h1" style="font-size:72px;color:{V}">RxJS</div><div class="h2" style="font-size:46px;margin-top:22px">What happens over time?</div></div></div>')
plain(bi, d, "signals-or-rx", body, seq(bi, [("#sr-0", "A signal answers"), ("#sr-1", "RxJS answers the question")], 7, 4))

bi, d = S("signals-side")
slide(bi, d, "signals-side", "True now → signals", [("S", "messages", "the list on the screen", C), ("S", "busy", "is an answer open?", C), ("S", "announcement", "the sentence for the screen reader", C)],
      ["The messages are true", "Whether we're busy", "The sentence for the"], colour=C)

bi, d = S("rx-side")
trap2_rows = [("a stream of pieces", "A stream of pieces"), ("a click on stop, in the middle", "So does a click"), ("the user leaves the page", "So does a user")]
body = (kick("Over time → RxJS", V) + '<div style="display:flex;gap:18px;margin-top:44px;flex-wrap:wrap;width:1660px">' + "".join(chip(f"rx-{i}", t, V, 38) for i, (t, _) in enumerate(trap2_rows)) + '</div>'
        '<div style="display:flex;gap:30px;margin-top:56px">' + card("rx-w0", '<span class="mono">exhaustMap</span>', "ignore this while something is running", G, 800) + card("rx-w1", '<span class="mono">takeWhile</span>', "end this when that happens", G, 800) + '</div>')
plain(bi, d, "rx-side", body, seq(bi, [(f"#rx-{i}", p) for i, (_, p) in enumerate(trap2_rows)] + [("#rx-w0", "ignore this while"), ("#rx-w1", "end this when")], 1, 3))

bi, d = S("store-signals")
code(bi, d, "store-signals", "lab/client/src/app/chat/chat.store.ts · real code, trimmed", "chat.store.ts", [
    "private readonly list = signal<Message[]>([]);", "", "readonly messages = this.list.asReadonly();", "readonly busy = computed(() => isOpen(this.list().at(-1)));", "readonly announcement =", "  computed(() => announce(this.list().at(-1)));"],
    "First, the signals", marks=[(0, "The list of messages", HR), (2, "and the outside only", HC), (3, "Busy is computed", HG), (5, "The announcement for", HG)], fs=41)

bi, d = S("store-pipe")
code(bi, d, "store-pipe", "lab/client/src/app/chat/chat.store.ts · real code, trimmed", "chat.store.ts", [
    "this.questions.pipe(", "  exhaustMap((text) => this.answer(text)),", "  takeUntilDestroyed(),", ").subscribe();", "", "// exhaustMap: one answer at a time", "// switchMap:  a new question cancels the answer"],
    "Then the pipe", marks=[(0, "Every question goes", HC), (1, "Exhaust map starts", HG), (5, "one answer at a", HG), (6, "With switch map", HR)], fs=42)

bi, d = S("store-answer")
code(bi, d, "store-answer", "lab/client/src/app/chat/chat.store.ts · real code, trimmed", "chat.store.ts", [
    "merge(this.api.stream(history), stopped).pipe(", "  // true: the ending itself is included", "  takeWhile((event) => event.type === 'delta', true),", "  tap((event) => …applyEvent(answer, event)…),", ")"],
    "And this is one", marks=[(0, "We merge two sources", HC), (2, "We take events while", HV), (1, "The first other event", HG)], fs=42)

bi, d = S("subscribe-once")
trap2(bi, d, "subscribe-once", "How often do we subscribe?", C, [("Before: sub?: Subscription, used by every method", "Now: one subscribe(), in the constructor")], ["once, in the constructor"])

bi, d = S("unsubscribe")
body = (kick("One operator, all the way to the provider", G) + '<div style="margin-top:60px">' + flow("us", [("takeWhile", "ends the subscription", V), ("Browser", "closes the request", C), ("Our server", "sees it", G), ("Model", "the call stops", AM)], 0, 385, 50) + '</div>')
plain(bi, d, "unsubscribe", body, flow_on("us", bi, ["The subscription to the", "So the browser closes", "our server sees it", "and the call to"], 2, 3))

bi, d = S("leave-page")
code(bi, d, "leave-page", "The store lives and dies with the component · real code, trimmed", "chat.ts · chat.store.ts", [
    "// chat.ts", "providers: [ChatStore],", "", "// chat.store.ts", "takeUntilDestroyed()   // page left: request aborted"],
    "There's one more way", marks=[(1, "The store belongs to", HC), (4, "And take until destroyed", HG)], fs=44)

# ── component ─────────────────────────────────────────────────────────────────
bi, d = S("template")
code(bi, d, "template", "lab/client/src/app/chat/chat.ts · real code, trimmed", "chat.ts", [
    "@for (m of store.messages(); track m.id) {", "  <app-chat-message [message]=\"m\" />", "}", "<form (submit)=\"$event.preventDefault(); send()\">", "  <textarea id=\"question\" …></textarea>", "  <button type=\"submit\" …>Send</button>", "  <button type=\"button\" … (click)=\"store.stop()\">Stop</button>", "</form>"],
    "the component is almost", marks=[(1, "It shows one message", HC), (4, "It has a box", HV), (5, "a send button", HG), (6, "and a stop button", HR)], fs=37)

bi, d = S("track")
body = (kick('track m.id · illustration', C) + '<div style="display:flex;flex-direction:column;gap:18px;margin-top:40px">' + "".join(
        f'<div id="tk-{i}" class="panel" style="width:1400px;padding:22px 30px;display:flex;justify-content:space-between;border-color:{c}"><span class="mono" style="font-size:36px">id {i + 1} · {t}</span><span id="tk-s{i}" class="h2" style="font-size:36px;color:{c}">{s}</span></div>'
        for i, (t, s, c) in enumerate([("question", "same object", "#8ea0c9"), ("answer", "same object", "#8ea0c9"), ("question", "same object", "#8ea0c9"), ("answer, writing …", "new object", G)])) + '</div>')
plain(bi, d, "track", body, "".join(rv(f"#tk-{i}", A(bi, "We track each message", 3) + .2 * i) for i in range(4)) + "".join(rv(f"#tk-s{i}", A(bi, "All the old messages", 11) + .15 * i) for i in range(3)) + rv("#tk-s3", A(bi, "only the last message", 8)) + glow("#tk-3", A(bi, "only the last message", 8), G))

big("batching-question", "Now a question about speed", "Do we need a buffer for the pieces?",
    [("many small pieces", C, "An answer arrives in"), ("draw the page for every one?", AM, "draw the page for"), ("first: measure", G, "But first, I measured")], gold=("buffer",), first="Do we have to")

bi, d = S("batching-run")
body = (kick("Real run · lab/runs/l08-run-browser.txt · first answer", G) + '<div style="margin-top:60px">' + bars("br", [("pieces from the server", 64, C, "64"), ("changes on the screen", 16, G, "16")], 64, w=1000, lab=430) + '</div>'
        f'<div id="br-n" style="margin-top:60px">{note("br-nn", "Angular waits a moment, then draws once", G, fs=42)}</div>')
plain(bi, d, "batching-run", body, bars_on("br", bi, ["The first answer came", "The conversation on the"]) + rv("#br-n", A(bi, "It waits a moment", 14)))

bi, d = S("batching-limit")
trap2(bi, d, "batching-limit", "When is that still true?", AM, [("formatted text with colored code: each update costs more", "plain text, short answers: no buffer needed"), ("a buffer, just in case", "measure your own app")], ["That's true for this", "Measure it again"])

bi, d = S("plain-text")
code(bi, d, "plain-text", "lab/client/src/app/chat/chat.spec.ts · real code, trimmed", "chat.spec.ts", [
    "// the model answers with HTML:", "'<img src=x onerror=alert(1)>'", "", "expect(el.querySelector('img')).toBeNull();", "// the user sees it as plain text"],
    "Text from a model", marks=[(1, "like a comment from", HR), (4, "Angular shows it as", HC), (3, "There's a test for", HG)], fs=44)

bi, d = S("markdown")
trap2(bi, d, "markdown", "Bold words and lists?", AM, [("bypassSecurityTrustHtml(answer)", "a Markdown library, cleaned by Angular")], ["use a Markdown library"])

bi, d = S("colour")
body = kick("Color is never the only sign · redrawn", AM) + screen("co", [("bot", "Open Settings"), ("note", "Stopped. This answer is not complete.")]) + '<div style="display:flex;gap:18px;margin-top:40px;justify-content:center">' + chip("co-a", "yellow", AM, 40) + chip("co-b", "+ words", G, 40) + '</div>'
plain(bi, d, "colour", body, rv("#co-0", 0.4) + seq(bi, [("#co-1", "My notes are yellow"), ("#co-a", "but the color is"), ("#co-b", "The words say it")], 3, 2))

# ── keyboard ──────────────────────────────────────────────────────────────────
big("keyboard-title", "Next: the keyboard", "Many people never use a mouse.",
    [("some can't", AM, "Some can't"), ("some are faster without it", G, "and some are simply"), ("the hands are already there", C, "so the hands are")], gold=("never",), first="Many people never")

bi, d = S("keys")
def keycap(i, k, t, c):
    return (f'<div id="ky-{i}" style="display:flex;align-items:center;gap:34px"><span class="mono" style="width:480px;text-align:center;padding:22px 10px;border-radius:18px;font-size:44px;font-weight:800;border:3px solid {c};color:{c};background:rgba(12,9,32,.8);box-shadow:0 10px 0 {c}55">{k}</span><span class="h2" style="font-size:46px">{t}</span></div>')
body = (kick("Three keys", C) + '<div style="display:flex;flex-direction:column;gap:34px;margin-top:40px">' + keycap(0, "Enter", "sends", G) + keycap(1, "Shift + Enter", "new line", C) + keycap(2, "Escape", "stops the answer", AM) + '</div>'
        f'<div id="ky-n" class="mono" style="margin-top:50px;font-size:32px;color:#cbd5f5">aria-describedby="keys" → “Enter sends, Shift+Enter makes a new line, Escape stops.”</div>')
plain(bi, d, "keys", body, seq(bi, [("#ky-0", "Enter sends"), ("#ky-1", "Shift and Enter"), ("#ky-2", "Escape stops"), ("#ky-n", "And we write that")], 0.4, 2))

bi, d = S("composing")
code(bi, d, "composing", "lab/client/src/app/chat/chat.ts · simplified", "chat.ts", [
    "onEnter(event: KeyboardEvent) {", "  // the Hindi or Japanese keyboard is still building a word", "  if (event.isComposing) return;", "  event.preventDefault();", "  this.send();", "}"],
    "And here's a detail", marks=[(1, "If you write Hindi", HV), (2, "So we check it", HG)], fs=42)

bi, d = S("keep-draft")
code(bi, d, "keep-draft", "lab/client/src/app/chat/chat.ts · real code, trimmed", "chat.ts", [
    "send() {", "  const text = this.draft().trim();", "  if (!text || this.store.busy()) return;  // the draft stays", "  this.draft.set('');", "  this.store.send(text);", "}"],
    "What if you press", marks=[(2, "Then nothing is sent", HG), (3, "But if the app", HR)], fs=42)

bi, d = S("focus-lost")
body = (kick("Before: stop with the keyboard", R) + '<div style="margin-top:60px">' + flow("fl", [("Stop", "has the focus", AM), ("removed", "the answer has ended", R), ("&lt;body&gt;", "focus is lost", R)], 0, 440, 130) + '</div>'
        f'<div id="fl-n" style="margin-top:60px">{note("fl-nn", "a keyboard user starts again from the top", R, fs=42)}</div>')
plain(bi, d, "focus-lost", body, rv("#fl-a1", A(bi, "the stop button was", 3)) + rv("#fl-1", A(bi, "the stop button was", 3) + .15) + rv("#fl-0", A(bi, "In the old version", 1.5)) + rv("#fl-a2", A(bi, "So it falls back", 12)) + rv("#fl-2", A(bi, "So it falls back", 12) + .15) + rv("#fl-n", A(bi, "and a keyboard user", 14)))

bi, d = S("focus-fix")
code(bi, d, "focus-fix", "lab/client/src/app/chat/chat.ts · real code, split over lines", "chat.ts", [
    "<button type=\"button\" class=\"stop\"", "  [attr.aria-disabled]=\"!store.busy()\"", "  (click)=\"store.stop()\">Stop</button>", "", "<!-- not [disabled]: it can lose the focus -->"],
    "both buttons stay", marks=[(1, "we mark it with", HG), (2, "and a click on", HC), (4, "We don't use the", HR)], fs=44)

bi, d = S("scroll")
code(bi, d, "scroll", "lab/client/src/app/chat/chat.ts · simplified", "chat.ts", [
    "// the reader scrolled", "onScroll() {", "  this.follow = distanceToBottom < 40;", "}", "", "// new text arrived", "if (this.follow) el.scrollTop = el.scrollHeight;"],
    "One more thing that", marks=[(0, "You scroll up to", HC), (6, "So we follow the", HG), (2, "If you've scrolled up", HV)], fs=42)

# ── screen reader ─────────────────────────────────────────────────────────────
big("sr-title", "The part that most chats forget", "What does a person hear who can't see the screen?",
    [("live region", V, "the web has live"), ("its text changes → it's spoken", C, "when its text changes"), ("the focus stays", G, "without moving the focus")], gold=("hear",), kc=V, first="What does a person")

bi, d = S("sr-old")
body = (kick("Real run · before · live region changed, per answer", R) + '<div style="margin-top:50px">' + bars("so8", [("answer 1", 16, R, "16 times"), ("answer 2", 13, R, "13 times"), ("answer 3", 17, R, "17 times")], 17, w=1000, lab=260) + '</div>'
        f'<div id="so8-n" class="mono" style="margin-top:50px;font-size:40px;color:#e6edf6">&lt;div class="log" <span style="color:{R}">aria-live="polite"</span>&gt;</div>')
plain(bi, d, "sr-old", body, rv("#so8-n", A(bi, "The whole conversation", 2)) + bars_on("so8", bi, ["that region changed 16", "then 13", "and then 17"]))

bi, d = S("sr-idea")
body = kick("How would you tell a friend? · illustration", G) + '<div style="display:flex;flex-direction:column;gap:30px;margin-top:50px">' + "".join(f'<div id="si-{i}">{note(f"si-n{i}", t, c, fs=52)}</div>' for i, (t, c) in enumerate([("“What's happening?”", C), ("“It's answering.”", AM), ("“Here's the answer: …”", G)])) + '</div>'
plain(bi, d, "sr-idea", body, seq(bi, [("#si-0", "and asks you what's"), ("#si-1", "it's answering"), ("#si-2", "And when it's done")], 3, 4))

bi, d = S("sr-status")
code(bi, d, "sr-status", "lab/client/src/app/chat/chat.ts · real code, trimmed", "chat.ts", [
    "<div class=\"log\" role=\"region\"", "     aria-label=\"Conversation\" tabindex=\"0\"> … </div>", "", "<p class=\"sr-only\" role=\"status\">", "  {{ store.announcement() }}", "</p>"],
    "So that's what we", marks=[(0, "The conversation isn't a", HC), (3, "there's one small line", HG), (4, "It's in the page", HV)], fs=42)

bi, d = S("announce")
code(bi, d, "announce", "lab/client/src/app/chat/message.ts · real code, trimmed", "message.ts", [
    "if (isOpen(last)) return 'The assistant is answering.';", "if (last.note) return last.note;", "return last.text.length <= 300", "  ? `Assistant: ${last.text}`", "  : `Answer ready, ${words} words.`;"],
    "What does it say", marks=[(0, "While we wait", HC), (3, "a short answer is", HG), (4, "For a long one", HV), (1, "And if something went", HR)], fs=42)

bi, d = S("sr-long")
trap2(bi, d, "sr-long", "A long answer", V, [("announced: no pause, no way back", "in the conversation: jump from heading to heading")], ["Because an announcement can't"])

bi, d = S("sr-focus")
trap2(bi, d, "sr-focus", "Move the focus to the answer?", V, [("takes the keyboard away in the middle of a word", "the status line says it's there, the user decides when")], ["Maybe the user is"])

bi, d = S("after-run")
log(bi, d, "after-run", "Real run · lab/runs/l08-run-browser.txt (shortened) · live answers", [
    ("sel", "AFTER        pieces   status changed"), ("ok", "answer 1       64          2"), ("ok", "answer 2       64          2"), ("ok", "answer 3       63          2"), ("out", ""), ("ok", "focus after stop:  Stop button"), ("ok", "next request:      both questions, no half answer"), ("ok", "the note:          still there")],
    ["Here's the same measurement", "Three answers with", "more than 60 pieces", "and the status line", None, "After stop, the focus", "The next request has", "And the note is"], title="browser")

bi, d = S("before-after")
body = kick("Before and after · lab/runs/l08-run-browser.txt", G) + table("ba", ("", "before", "after"), [
    ("live region, per answer", "up to 17 changes", "2 changes"), ("focus after stop", "lost (body)", "kept"), ("half answer", "sent to the model", "left out"), ("note", "gone", "part of the message")], (560, 530, 530), cols=(R, G), fs=36)
plain(bi, d, "before-after", body, rv("#ba-h", 0.4) + seq(bi, [("#ba-0", "The live region"), ("#ba-1", "The focus after stop"), ("#ba-2", "The half answer"), ("#ba-3", "The note")], 2, 4))

# ── tests ─────────────────────────────────────────────────────────────────────
bi, d = S("tests-setup")
body = (kick("The test controls the stream", V) + '<div style="margin-top:60px">' + flow("ts", [("Test", "decides when", V), ("Fake stream", "piece · end · break", AM), ("Real component", "real key events", G)], 0, 440, 130) + '</div>'
        f'<div id="ts-n" style="margin-top:60px">{note("ts-nn", "now we can test the moment in the middle", G, fs=42)}</div>')
plain(bi, d, "tests-setup", body, rv("#ts-a1", A(bi, "We give the component", 5)) + rv("#ts-1", A(bi, "a fake stream service", 6)) + rv("#ts-a2", A(bi, "We give the component", 5)) + rv("#ts-2", A(bi, "We give the component", 5)) + rv("#ts-0", A(bi, "The test decides when", 8)) + rv("#ts-n", A(bi, "So we can test", 14)))

bi, d = S("test-code")
code(bi, d, "test-code", "lab/client/src/app/chat/chat.spec.ts · real code, trimmed", "chat.spec.ts", [
    "await write('Explain SSO'); await press('Enter');", "await receive({ type: 'delta', text: 'Open Sett' });", "button('Stop').focus(); button('Stop').click();", "", "expect(calls[0].closed).toBe(true);", "expect(document.activeElement).toBe(button('Stop'));", "", "await write('And for Google?'); await press('Enter');", "expect(calls[1].history.map((m) => m.content))", "  .toEqual(['Explain SSO', 'And for Google?']);"],
    "This is the test", marks=[(0, "We write a question", HC), (1, "Half an answer arrives", HV), (2, "We put the focus", HR), (4, "the request is closed", HG), (5, "the focus is still", HG), (9, "and the next request", HG)], fs=34)

bi, d = S("tests-run")
log(bi, d, "tests-run", "Real run · lab/runs/l08-run1-tests.txt (names shortened)", [
    ("sel", "message state (no Angular)"), ("ok", "✓ endings and notes   ✓ history   ✓ one sentence"), ("out", ""), ("sel", "chat on the screen"), ("ok", "✓ Enter, Shift+Enter, composing   ✓ draft stays"), ("ok", "✓ stop: request, focus, note      ✓ status changes twice"), ("ok", "✓ text, never HTML                ✓ leaving the page"), ("gold", "Tests  9 passed (9)     Duration  3.59s")],
    ["Three are for the", "Three are for the", None, "Six are for the", "Six are for the", "for the real component", "with real key events", "And they need only"], title="ng test", w=1720)

bi, d = S("test-not")
trap2(bi, d, "test-not", "What do I test?", C, [("colors, the exact place of a button", "what's sent, what's stopped"), ("the words of the model", "what's announced, where the focus is")], ["I test the promises", "what's announced"])

bi, d = S("honest-limits")
trap2(bi, d, "honest-limits", "What we did not prove", AM, [("How it sounds", "I counted changes in the page"), ("Every screen reader", "none tested yet: you should"), ("Every browser, long answers", "one browser, short answers")], ["I counted changes in", "I haven't tested this", "And I tested in"])

bi, d = S("try-it")
slide(bi, d, "try-it", "A first test in 5 minutes", [("1", "Turn on Narrator (Windows) or VoiceOver (Mac)", "", C), ("2", "Close your eyes", "", V), ("3", "Ask your own chat a question", "", G)],
      ["Windows has Narrator", "close your eyes", "and ask your own"], colour=G, w=1500)

bi, d = S("mistakes")
trap2(bi, d, "mistakes", "Common mistakes", AM, [("A flag that repeats a fact", "computed from the messages"), ("One note for the whole chat", "a note in every answer"), ("A button that disappears with the focus", "aria-disabled: it stays"), ("A live region around growing text", "one status line"), ("Half an answer in the history", "one function decides")],
      ["A flag that repeats", "A note that belongs", "A button that disappears", "A live region around", "And half an answer"])

bi, d = S("interview-1")
qa(bi, d, "interview-1", [("When do you use signals, and when RxJS?", "Signals for the state that the template shows. RxJS for things that happen over time. In a chat, RxJS receives the events, and a signal holds the result.", "when do you use", "Signals for the state")])
bi, d = S("interview-2")
qa(bi, d, "interview-2", [("exhaustMap or switchMap, for sending a question?", "exhaustMap: a second question must not cancel the running answer.", "Question two", "Exhaust map, because"),
                          ("How do you make a streaming answer accessible?", "No live region around the text. One status line: it starts, and what came out.", "Question three", "Not with a live")])

bi, d = S("challenge")
body = (kick("Your challenge", AM) + f'<div id="ch-a" class="panel" style="margin-top:24px;padding:28px 34px;border-color:{AM};width:1600px"><div class="h2" style="font-size:42px">Add a copy button to every finished answer</div></div>'
        f'<div id="ch-c" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{V};width:1600px"><div class="h2" style="font-size:36px">Works with the keyboard · the status line says “copied” · hidden while writing</div></div>'
        f'<div id="ch-b" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{G};width:1600px"><div class="kicker" style="color:{G}">Done when</div><div class="h2" style="font-size:36px;margin-top:12px">a test proves all three</div></div>')
plain(bi, d, "challenge", body, rv("#ch-a", A(bi, "Add a copy button", 2)) + rv("#ch-c", A(bi, "It must work with", 5)) + rv("#ch-b", A(bi, "You're done when", 12)))

bi, d = S("checkpoint")
log(bi, d, "checkpoint", "Git checkpoint · github.com/ui-mumtaz/angular-ai-engineer", [
    cmd("git checkout " + SMALL), ("ok", "cd lab/client"), ("ok", "npm install"), ("ok", "npm test          # no key needed"), ("out", ""), ("sel", "cd ../server && npm install && npm start   # your OpenAI key"), ("sel", "cd ../client && npm start                  # second terminal")],
    ["You'll find the checkpoint", "Go to the client", "and run the tests", "They don't need a", None, "start the server with", "and then the client"], title="lab", w=1720)

bi, d = S("recap")
slide(bi, d, "recap", "Recap", [("1", "Every message knows its own state", "", C), ("2", "Signals: true now · RxJS: over time", "", V), ("3", "Stop is an event like the others", "", AM),
      ("4", "Nothing with the focus may disappear", "", R), ("5", "Two good sentences, not every word", "for the screen reader", G)],
      ["Every message knows", "Signals hold what's", "Stop is an event", "Nothing with the focus", "And a screen reader"], colour=V)

bi, d = S("next")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="nx-k" style="color:{V}">Next · Lesson 9</div><div id="nx-h" class="h1" style="font-size:104px;margin-top:20px;line-height:1.1">History, Retries, Errors</div>'
        f'<div id="nx-s" class="body" style="font-size:38px;margin-top:22px">reload the page · try again safely · very long conversations</div></div>')
plain(bi, d, "next", body, rv("#nx-k", 0.3) + flip("#nx-h", A(bi, "history, retries", 1.5)) + rv("#nx-s", A(bi, "What happens when you", 4)))

bi, d = S("brand-ending")
body, tw = brand_kit.ending_parts("brandout", {"preset": P, "seconds": d, "question": "Ask a question", "next_title": "Lesson 9: History, Retries and Errors", "signoff": "See you in Lesson 9",
    "cues": {"like": A(bi, "a like", 2), "subscribe": A(bi, "subscribe to", 3), "comment": A(bi, "ask your questions", 4.5), "next": A(bi, "I'll see you", 6.5) - 0.15, "signoff": A(bi, "in lesson", 7.5) - 0.15}})
plain(bi, d, "brandout", body, tw)
