# Scenes for Lesson 7 "Streaming with SSE: model, backend, Angular".
# Runs: lab/runs/l07-* (2026-12-23, gpt-6-luna). Code: commit 4144faf (trimmed). Claude live API not called: real SDK, fake network. Illustrative visuals say so.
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




SMALL = "4144faf"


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
bi, d = S("cold-half")
body = kick("The old chat, with a broken connection · redrawn from the app", R) + screen("ch0", [("user", "Is my refund approved?"), ("bot", "Your refund is not")]) + '<div style="display:flex;gap:18px;justify-content:center;margin-top:36px">' + chip("ch0-a", "approved?", R, 40) + chip("ch0-b", "possible?", AM, 40) + chip("ch0-c", "ready until Friday?", V, 40) + '</div>'
plain(bi, d, "cold-half", body, seq(bi, [("#ch0-0", "A customer asks"), ("#ch0-1", "Your refund is not"), ("#ch0-a", "Is it not approved"), ("#ch0-b", "Not possible"), ("#ch0-c", "Not ready until")], 0.4, 3))

big("cold-why", "The connection broke in the middle", "Starting is easy. Ending honestly is the work.",
    [("server: success", R, "My server called it"), ("screen: a whole answer", R, "and my screen showed")], gold=("honestly",), kc=R, first="Streaming is easy", foot=("Today, we do both", C, "Today, we do"))

# standard intro and ending: Tools/brand-kit
import sys; sys.dont_write_bytecode = True; sys.path.insert(0, r"C:\AI\AI Video Editor\Tools\brand-kit")
import brand_kit
P = "angular-ai-engineer"
bi, d = S("brand-intro")
body, tw = brand_kit.intro_parts("brandin", {"preset": P, "seconds": d, "series": "MODULE 3 · LESSON 7", "title": "Streaming with SSE",
    "cues": {"channel": A(bi, "AI Learning Stack", 1), "host": 1.5, "title": A(bi, "to lesson 7", 2.6) - 0.15}})
plain(bi, d, "brandin", body, tw, fade_in=False)

bi, d = S("title")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="ti-k" style="color:{V}">Lesson 7 · Module 3 · Production AI UX</div>'
        f'<div id="ti-h" class="h1" style="font-size:150px;margin-top:22px;background:linear-gradient(90deg,#ffffff,#c7d2fe 55%,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent">Streaming</div>'
        '<div style="display:flex;gap:20px;justify-content:center;margin-top:44px">' + chip("ti-n0", "model", C, 38) + chip("ti-n1", "→ backend", V, 38) + chip("ti-n2", "→ Angular", G, 38) + '</div>'
        f'<div id="ti-s" class="h2" style="font-size:42px;color:#cbd5f5;margin-top:40px">and honest when it doesn\'t finish</div></div>')
tw = rv("#ti-k", 0.2) + "tl.fromTo('#ti-h', {opacity: 0, rotationX: -70, z: -300, transformPerspective: 1200}, {opacity: 1, rotationX: 0, z: 0, duration: 0.9, ease: 'expo.out', immediateRender: true}, 0.3);\n"
tw += rv("#ti-n0", A(bi, "from the model", 1)) + rv("#ti-n1", A(bi, "through our backend", 2)) + rv("#ti-n2", A(bi, "and into Angular", 3)) + rv("#ti-s", A(bi, "and how to be honest", 8))
plain(bi, d, "title", body, tw, fade_in=False)

bi, d = S("objectives")
slide(bi, d, "objectives", "By the end of this lesson you can", [
    ("1", "Send an answer piece by piece", "from the model to the browser", C), ("2", "Build a real stop button", "one that stops the model too", R),
    ("3", "Notice every broken connection", "even a silent one", AM), ("4", "Never show half an answer as a whole one", "", G)],
    ["Send an answer", "Give the user a stop", "Notice every broken", "And make sure"], colour=V)

# ── why ───────────────────────────────────────────────────────────────────────
bi, d = S("why-stream")
body = (kick("Same model, same answer · illustration", C) + '<div style="display:flex;flex-direction:column;gap:50px;margin-top:50px">'
        f'<div id="ws-a"><div class="h2" style="font-size:38px;color:{AM}">without streaming</div><div style="width:1500px;height:64px;margin-top:14px;border-radius:14px;border:2px dashed {AM};display:flex;align-items:center;justify-content:center"><span class="h2" style="font-size:32px;color:{AM}">spinner … until the last piece is there</span></div></div>'
        f'<div id="ws-b"><div class="h2" style="font-size:38px;color:{G}">with streaming</div><div style="display:flex;gap:10px;margin-top:14px">'
        + "".join(f'<div id="ws-p{i}" class="mono" style="width:178px;height:64px;border-radius:14px;background:{G}33;border:2px solid {G};display:flex;align-items:center;justify-content:center;font-size:28px">{t}</div>' for i, t in enumerate(["Please", "check", "both", "charges", "in", "your", "account", "first"])) + '</div></div></div>')
t1 = A(bi, "the user starts to read", 12)
plain(bi, d, "why-stream", body, rv("#ws-a", A(bi, "Without streaming", 5)) + rv("#ws-b", A(bi, "With streaming", 11)) + "".join(rv(f"#ws-p{i}", t1 + 0.25 * i) for i in range(8)))

bi, d = S("speed-long")
body = (kick("Real run · lab/runs/l07-run-speed-long.txt · median of 5 · about 500 words", G) + '<div style="margin-top:56px">' + bars("sl", [("without: full answer", 5.1, AM, "5.1 s"), ("streaming: first words", 0.8, G, "0.8 s")], 5.1, w=1000, lab=400) + '</div>'
        '<div style="display:flex;gap:20px;margin-top:60px">' + chip("sl-c0", "“it\'s working”", G, 42) + chip("sl-c1", "“is it broken?”", AM, 42) + '</div>')
plain(bi, d, "speed-long", body, bars_on("sl", bi, ["Without streaming, the typical", "With streaming, the first words"]) + rv("#sl-c0", A(bi, "it's working", 14)) + rv("#sl-c1", A(bi, "is it broken", 15)))

bi, d = S("speed-short")
body = (kick("Real run · lab/runs/l07-run-speed.txt · median of 5 · short answer", C) + '<div style="margin-top:50px">' + bars("ss", [("streaming: first words", 1.4, G, "1.4 s"), ("without: full answer", 2.2, AM, "2.2 s"), ("run 1: first words", 3.4, R, "3.4 s   (without: 1.8 s)")], 5.1, w=1000, lab=400) + '</div>'
        f'<div id="ss-n" style="margin-top:50px">{note("ss-nn", "not a faster model, a shorter wait", C, fs=42)}</div>')
plain(bi, d, "speed-short", body, bars_on("ss", bi, ["First words after", "seconds for the full", "And in one of"]) + rv("#ss-n", A(bi, "So streaming doesn't", 13)))

# ── SSE ───────────────────────────────────────────────────────────────────────
bi, d = S("sse-what")
body = (kick("Server-sent events (SSE)", V) + kin_html("sw-h", "One normal HTTP response that stays open.", size=74, gold=("stays", "open."))
        + '<div style="display:flex;gap:18px;margin-top:50px;align-items:center">' + "".join(f'<div id="sw-{i}">{note(f"sw-n{i}", t, c, fs=36)}</div>' for i, (t, c) in enumerate([("some text", G), ("… wait …", AM), ("some more", G), ("empty line = end of a message", C)])) + '</div>')
plain(bi, d, "sse-what", body, kin("sw-h", A(bi, "It's one normal", 7), 0.07) + seq(bi, [("#sw-0", "The server writes"), ("#sw-1", "waits, and writes"), ("#sw-2", "writes some more"), ("#sw-3", "Every message ends")], 10, 1.2))

bi, d = S("sse-frame")
code(bi, d, "sse-frame", "One message from our server", "text/event-stream", ["event: delta", 'data: {"type":"delta","text":"Your refund"}', "·"], "This is one message",
     marks=[(0, "The first line", HV), (1, "The second line", HC), (2, "Then an empty line", HG)], fs=50)

bi, d = S("websocket")
body = (kick("Which one for a chat answer?", C) + '<div style="display:flex;gap:40px;margin-top:44px">' + card("wk-0", "WebSocket ⇄", "both directions: a game, a shared document", AM, 800, "") + card("wk-1", "SSE →", "one way: server to browser, like our answer", G, 800, "") + '</div>'
        '<div style="display:flex;gap:18px;margin-top:50px">' + chip("wk-c0", "status codes", G, 38) + chip("wk-c1", "sign in", G, 38) + chip("wk-c2", "logs", G, 38) + '</div>')
plain(bi, d, "websocket", body, seq(bi, [("#wk-0", "A WebSocket is a connection"), ("#wk-1", "But a chat answer"), ("#wk-c0", "status codes, sign"), ("#wk-c1", "sign in, and"), ("#wk-c2", "and logs")], 2, 4))

bi, d = S("eventsource")
trap2(bi, d, "eventsource", "The browser's own reader: EventSource", AM, [("EventSource: only GET", "fetch: our question in a POST body"), ("EventSource: connects again by itself", "fetch: we decide")], ["It can only send", "And when the connection"])

bi, d = S("three-hops")
body = (kick("3 programs, 2 connections", C) + '<div style="margin-top:60px">' + flow("th", [("Model", "sends pieces", V), ("Backend", "translates, passes on", C), ("Angular", "shows them", G)], 0, 440, 130) + '</div>'
        f'<div id="th-n" style="margin-top:60px">{note("th-nn", "each connection can break by itself", R, fs=44)}</div>')
plain(bi, d, "three-hops", body, flow_on("th", bi, ["The model sends", "The backend translates", "Angular puts them"], 2, 3) + rv("#th-n", A(bi, "and each of those", 13)))

# ── model side ────────────────────────────────────────────────────────────────
bi, d = S("vendor-events")
body = kick("Event names from both APIs", V) + table("ve", ("", "OpenAI Responses", "Claude Messages"), [
    ("start", "response.created", "message_start"), ("text", "response.output_text.delta", "content_block_delta"), ("why it stopped", "inside the last event", "message_delta"), ("end", "response.completed", "message_stop")], (330, 660, 600), fs=34)
plain(bi, d, "vendor-events", body, rv("#ve-h", 0.4) + seq(bi, [("#ve-1", "OpenAI sends a text"), ("#ve-0", "Claude starts a message"), ("#ve-2", "then the reason why"), ("#ve-3", "and then message stop")], 3, 3))

bi, d = S("model-events")
code(bi, d, "model-events", "lab/server/src/ai/contract.ts · real code, trimmed", "contract.ts", [
    "export type ModelEvent =", "  | { type: 'delta'; text: string }", "  | { type: 'done'; finish: Finish; model; usage? };", "", "// exactly one done, at the end", "// anything else is a thrown ProviderError"],
    "So our contract has", marks=[(1, "Delta means", HC), (2, "Done means", HG), (4, "every stream has exactly", HV), (5, "If something goes wrong", HR)], fs=42)

bi, d = S("sdk-quiet")
code(bi, d, "sdk-quiet", "What a dropped connection looks like · simplified", "the old loop", [
    "for await (const event of stream) {", "  // Your refund … is not …", "}", "// the connection is gone. no error.", "// your code simply goes on"],
    "And that rule matters", marks=[(0, "both SDKs finish the loop", HC), (3, "No error", HR), (4, "Your code simply", HR)], fs=46)

bi, d = S("throw-code")
code(bi, d, "throw-code", "lab/server/src/ai/openai.provider.ts · real code, trimmed", "openai.provider.ts", [
    "for await (const event of stream) {", "  if (event.type === 'response.output_text.delta') yield { … };", "  else if (event.type === 'response.completed') { yield done; return; }", "}", "// no final event", "throw new ProviderError(signal?.aborted ? 'aborted' : 'unavailable');"],
    "The fix is one line", marks=[(2, "When the final event", HG), (5, "and we throw", HR)], fs=37)

# ── backend ───────────────────────────────────────────────────────────────────
bi, d = S("before-key")
log(bi, d, "before-key", "Real run · lab/runs/l07-run-before.txt · 401 faked", [
    ("sel", "wrong key"), ("ok", "HTTP 200"), ("err", "event: error"), ("err", 'data: {"type":"error","message":"AI provider unavailable. …"}')],
    ["With a wrong key", "the browser got status", "and an error message", None], title="the old server", stamp_text="200 IS A LIE", stamp_phrase="Every dashboard would", scol=R)

bi, d = S("status-once")
body = (kick("The status is sent once, at the beginning", AM) + '<div style="margin-top:50px">' + flow("so", [("request", "from the browser", C), ("wait", "for the first event", AM), ("status", "200, or a real error", G), ("pieces", "and one ending", V)], 0, 385, 50) + '</div>')
plain(bi, d, "status-once", body, flow_on("so", bi, ["An HTTP status is", "So the trick is", "We don't send anything", "If there's an error"], 0.5, 4))

bi, d = S("send-code")
code(bi, d, "send-code", "lab/server/src/http/sse.ts · real code, trimmed", "sse.ts", [
    "try {", "  for await (const e of events) {", "    if (!res.headersSent) res.writeHead(200, { … });", "    res.write(frame(e));", "  }", "} catch (err) {", "  const http = toHttp(toProviderError(err));", "  if (!res.headersSent) res.status(http.status).json(http.body);", "  else res.write(frame({ type: 'error', ...http.body }));", "}"],
    "In the code, it", marks=[(1, "We go through", HC), (2, "When the first one", HG), (3, "Then we write", HC), (7, "If not, a normal", HR), (8, "If they are, one", HR)], fs=35)

bi, d = S("after-key")
log(bi, d, "after-key", "Real run · lab/runs/l07-run-failures.txt (shortened) · failures faked", [
    cmd("npm run l07 -- failures"), ("ok", 'wrong key:  HTTP 502  {"code":"failed", … "retryable":false}'), ("out", ""), ("sel", "broken in the middle:  HTTP 200"), ("out", "event: delta   Your refund"), ("out", "event: delta    is not"), ("ok", 'event: error   {"code":"unavailable", … "retryable":true}')],
    ["And the result", "the wrong key is", None, "The broken connection is", "because some text", None, "But now it ends"], title=GB)

bi, d = S("wait-price")
body = (kick("The price of waiting for the first event", AM) + '<div style="display:flex;gap:30px;margin-top:50px">' + card("wp-0", "Server", "sends nothing until the model starts", AM, 780, "") + card("wp-1", "Angular", "shows its own hint after “send”", G, 780, "") + '</div>')
plain(bi, d, "wait-price", body, seq(bi, [("#wp-0", "Until the model starts"), ("#wp-1", "So the screen shows")], 4, 6))

bi, d = S("one-end")
slide(bi, d, "one-end", "Every stream has one ending", [("✓", "done", "with the reason why the model stopped", G), ("!", "error", "with a safe message", R), ("?", "neither", "the connection itself broke", AM)],
      ["exactly one ending", "or error", "And if neither"], colour=V)

bi, d = S("headers")
code(bi, d, "headers", "lab/server/src/http/sse.ts · real code", "sse.ts", [
    "res.writeHead(200, {", "  'Content-Type': 'text/event-stream',", "  'Cache-Control': 'no-cache, no-transform',", "  'X-Accel-Buffering': 'no',", "});"],
    "There are 3 headers", marks=[(1, "The content type", HC), (2, "Cache control", HV), (3, "And X Accel", HG)], fs=46)

bi, d = S("json-lines")
trap2(bi, d, "json-lines", "An empty line inside the answer", R, [("raw text: the message is cut in two", "JSON: the line break becomes \\n")], ["If you send raw"])

# ── stop ──────────────────────────────────────────────────────────────────────
bi, d = S("stop-question")
body = (kick("The user presses stop", R) + '<div style="display:flex;gap:30px;margin-top:50px">' + card("sq-0", "The screen", "the text stops", G, 780, "") + card("sq-1", "The model", "keeps writing", R, 780, "") + '</div>' + f'<div id="sq-n" style="margin-top:50px">{note("sq-nn", "you pay for words that nobody will read", R, fs=42)}</div>')
plain(bi, d, "stop-question", body, seq(bi, [("#sq-0", "The easy version"), ("#sq-1", "the model keeps writing"), ("#sq-n", "and you keep paying")], 5, 4))

bi, d = S("stop-chain")
body = (kick("A real stop travels all the way back", G) + '<div style="margin-top:60px">' + flow("sc", [("Angular", "ends the request", G), ("Backend", "sees it, sends a signal", C), ("SDK", "closes the connection", V), ("Model", "no longer needed", AM)], 0, 385, 50) + '</div>')
plain(bi, d, "stop-chain", body, flow_on("sc", bi, ["Angular ends its", "The backend sees", "The SDK closes", "the connection to the model"], 2, 3))

bi, d = S("stop-code")
code(bi, d, "stop-code", "lab/server/src/http/app.ts · real code, trimmed", "app.ts", [
    "const left = new AbortController();", "res.on('close', () => left.abort());", "", "streamChat(provider, messages, left.signal)", "  // → provider.streamText(…, signal)"],
    "On the server, that's", marks=[(0, "an abort controller", HC), (1, "When the response closes", HR), (3, "And we pass that", HG), (4, "into the adapter", HV)], fs=44)

bi, d = S("stop-run")
log(bi, d, "stop-run", "Real run · lab/runs/l07-server.log (shortened) · live model", [
    ("sel", "“Write a guide of 400 words about refunds.”  → stop"), ("out", ""), ("ok", "[chat] provider=openai first_text_ms=1204 deltas=40"), ("ok", "       total_ms=1470 end=stopped_by_browser"), ("out", ""), ("gold", "✔ when the browser leaves, the model call is closed  (openai · claude)")],
    ["I asked for a guide", None, "40 pieces", "stopped by browser", None, "It checks that"], title="server log")

bi, d = S("stop-bill")
slide(bi, d, "stop-bill", "What does a stopped answer cost?", [("?", "The exact number: I don't know", "after a stop, the last event with the usage never comes", AM), ("$", "Not free", "the input was read, some words were written", R), ("✎", "Log stopped answers", "and compare with your bill", G)],
      ["I don't know the exact", "so don't call it", "Write stopped answers"], colour=AM)

# ── silence ───────────────────────────────────────────────────────────────────
big("silence", "The connection is open, but nothing arrives", "Don't limit the answer. Limit the silence.",
    [("20 s in total: cuts healthy long answers", R, "If you allow 20"), ("a clock that starts again with every event", G, "We limit the silence")], gold=("silence.",), kc=AM, first="So we don't limit")

bi, d = S("idle-code")
code(bi, d, "idle-code", "lab/server/src/chat/chat.service.ts · real code, trimmed", "chat.service.ts", [
    "let timer = setTimeout(() => silent.abort(), 30_000);", "for await (const event of provider.streamText(…)) {", "  clearTimeout(timer);", "  yield event;", "  timer = setTimeout(() => silent.abort(), 15_000);", "}"],
    "Our chat service has", marks=[(0, "The model has 30", HC), (4, "After that, it has", HV), (2, "Every event starts", HG)], fs=42)

bi, d = S("heartbeat")
code(bi, d, "heartbeat", "lab/server/src/http/sse.ts · the line, and what it sends", "sse.ts", [
    "setInterval(() => res.write(': still here\\n\\n'), 15_000);", "", "// on the wire:", ": still here"],
    "Then there's the space", marks=[(0, "So every 15 seconds", HC), (3, "a line that starts", HG)], fs=44)

bi, d = S("backpressure")
code(bi, d, "backpressure", "lab/server/src/http/sse.ts · real code, trimmed", "sse.ts", [
    "const ready = res.write(frame(e));", "", "// false: the reader is slower than the model", "if (!ready) await once(res, 'drain', { signal: left });"],
    "And the opposite problem", marks=[(0, "Node tells you", HC), (2, "because write returns", HR), (3, "So we wait until", HG)], fs=44)

# ── browser ───────────────────────────────────────────────────────────────────
bi, d = S("chunk-not-event")
body = (kick("A network chunk is not an event", R) + '<div style="display:flex;flex-direction:column;gap:44px;margin-top:44px">'
        f'<div id="cn-a"><div class="h2" style="font-size:36px;color:{C}">1 chunk · real run, l07-run-stop.txt</div><div style="display:flex;gap:8px;margin-top:14px;padding:18px;border:3px solid {C};border-radius:18px;width:1580px">'
        + "".join(f'<div style="flex:1;height:64px;border-radius:10px;background:{G}55;border:2px solid {G}"></div>' for _ in range(19)) + f'</div><div class="h2" style="font-size:36px;color:{G};margin-top:14px">19 events</div></div>'
        f'<div id="cn-b"><div class="h2" style="font-size:36px;color:{AM}">another day (illustration)</div><div style="display:flex;gap:60px;margin-top:14px"><div class="mono" style="padding:18px 24px;border:3px solid {AM};border-radius:18px;font-size:32px">data: {{"type":"del</div><div class="mono" style="padding:18px 24px;border:3px solid {AM};border-radius:18px;font-size:32px">ta","text":"Your refund"}}</div></div></div></div>')
plain(bi, d, "chunk-not-event", body, rv("#cn-a", A(bi, "In one of my real", 10)) + rv("#cn-b", A(bi, "And on another day", 14)))

bi, d = S("emoji")
log(bi, d, "emoji", "Real run · lab/runs/l07-run-chunks.txt (shortened)", [
    cmd("npm run l07 -- chunks"), ("err", 'naive    "Done ���"'), ("ok", 'stream   "Done 👍"'), ("err", "JSON.parse on the first chunk: SyntaxError")],
    ["It can even be", "you get these little", "The text decoder has", "and waits for the rest"], title=GB)

bi, d = S("parser-code")
code(bi, d, "parser-code", "lab/client/src/app/sse.ts · real code, trimmed", "sse.ts", [
    "buffer += decoder.decode(value, { stream: true });", "const frames = buffer.split('\\n\\n');", "buffer = frames.pop()!;  // may be incomplete", "for (const frame of frames) {", "  const data = frame.split('\\n').find((l) => l.startsWith('data: '));", "  if (data) yield JSON.parse(data.slice(6));", "}"],
    "So the reader does", marks=[(0, "It decodes with", HC), (1, "and cuts it at", HV), (2, "And it puts the last", HR), (5, "Then it reads every", HG)], fs=38)

bi, d = S("parser-test")
code(bi, d, "parser-test", "lab/client/src/app/sse.spec.ts · real code, trimmed", "sse.spec.ts", [
    "for (let n = 1; n <= bytes.length; n++) {", "  const out = [];", "  for await (const e of readEvents(inChunksOf(n))) out.push(e);", "  assert.deepEqual(out, [", "    { type: 'delta', text: 'Done 👍 ' },", "    { type: 'delta', text: 'नमस्ते' },", "    { type: 'done', finish: 'complete' }]);", "}"],
    "How do you test", marks=[(0, "Cut the same stream", HC), (3, "The same events must", HG), (4, "And it includes an", HV), (5, "words in Hindi", HV)], fs=36)

bi, d = S("observable")
code(bi, d, "observable", "lab/client/src/app · real code, trimmed", "chat-stream.service.ts · app.ts", [
    "// the service", "return () => { clearTimeout(timer); abort.abort(); };", "", "// the stop button", "stop() { this.sub?.unsubscribe(); … }"],
    "In Angular, a service", marks=[(1, "When the component unsubscribes", HC), (4, "So the stop button", HG)], fs=44)

bi, d = S("lost-line")
code(bi, d, "lost-line", "lab/client/src/app/chat-stream.service.ts · real code, trimmed", "chat-stream.service.ts", [
    "for await (const event of readEvents(res.body, alive)) {", "  subscriber.next(event);", "  if (event.type !== 'delta') return;", "}", "subscriber.next(LOST); // nobody said \"done\""],
    "And look at the end", marks=[(2, "If the stream ends", HC), (4, "the service adds", HR)], fs=42)

# ── the proxy surprise ────────────────────────────────────────────────────────
bi, d = S("proxy-hang")
body = kick("What the browser showed · redrawn · my first version", R) + screen("ph", [("user", "Is my refund approved?"), ("bot", "Your refund is not" + CUR)], 1300) + '<div style="display:flex;gap:18px;justify-content:center;margin-top:40px">' + chip("ph-a", "5 s", AM, 44) + chip("ph-b", "10 s", AM, 44) + chip("ph-c", "15 s", R, 44) + chip("ph-d", "the server is gone", R, 44) + '</div>'
plain(bi, d, "proxy-hang", body, rv("#ph-0", A(bi, "Then I tried it", 1.5)) + rv("#ph-1", A(bi, "and cut the connection", 3)) + seq(bi, [("#ph-a", "Five seconds"), ("#ph-b", "ten seconds"), ("#ph-c", "15 seconds"), ("#ph-d", "But the server was")], 6, 1))

bi, d = S("proxy-why")
log(bi, d, "proxy-why", "Real run · lab/runs/l07-run-dropped-proxy.txt (shortened)", [
    ("sel", "backend, asked directly"), ("ok", "  break visible after 0.5 s"), ("out", ""), ("sel", "through ng serve (proxy)"), ("err", "  still waiting after 8 s, when I gave up")],
    ["I asked the backend", "and the break was", None, "Through the proxy", "it never arrived"], title="the same broken connection")

bi, d = S("browser-limit")
code(bi, d, "browser-limit", "lab/client/src/app/chat-stream.service.ts · real code, trimmed", "chat-stream.service.ts", [
    "const SILENCE_MS = 40_000;", "", "const alive = () => {", "  clearTimeout(timer);", "  timer = setTimeout(() => abort.abort(), SILENCE_MS);", "};", "// called for every chunk, heartbeats too"],
    "So the browser needs", marks=[(3, "Every chunk that arrives", HC), (6, "includes the heartbeats", HG), (0, "But after 40 seconds", HR)], fs=42)

bi, d = S("numbers-fit")
body = (kick("Three numbers that belong together", V) + '<div style="margin-top:56px">' + bars("nf", [("heartbeat", 15, G, "every 15 s"), ("model may start", 30, C, "30 s"), ("browser waits", 40, AM, "40 s")], 40, w=1000, lab=330) + '</div>'
        f'<div id="nf-n" style="margin-top:56px">{note("nf-nn", "the browser always waits longer than the server", AM, fs=42)}</div>')
plain(bi, d, "numbers-fit", body, bars_on("nf", bi, ["The heartbeat comes", "The model gets 30", "And the browser waits"]) + rv("#nf-n", A(bi, "so it always waits", 11)))

bi, d = S("ui-result")
body = kick("The same broken connection now · redrawn, text from the app", G) + screen("ur", [("user", "Is my refund approved?"), ("bot", "Your refund is not"), ("note", "The connection was lost. This answer is not complete.")])
plain(bi, d, "ui-result", body, seq(bi, [("#ur-0", "And this is the screen"), ("#ur-1", "Your refund is not"), ("#ur-2", "the connection was lost")], 0.5, 3))

bi, d = S("endings-table")
body = kick("What the user sees · lab/client/src/app/app.ts", G) + table("et", ("how it ended", "the note"), [
    ("complete", "nothing"), ("length limit", "Cut off: the answer hit its length limit."), ("blocked", "The provider blocked this answer."), ("stopped", "Stopped. This answer is not complete."), ("lost", "The connection was lost. This answer is not complete.")], (420, 1180), cols=(G,), fs=34)
plain(bi, d, "endings-table", body, rv("#et-h", 0.4) + seq(bi, [("#et-0", "we say nothing"), ("#et-1", "Cut off by the"), ("#et-2", "Blocked by the"), ("#et-3", "Stopped by the user"), ("#et-4", "Lost connection")], 3, 2.5))

# ── when and when not ─────────────────────────────────────────────────────────
bi, d = S("fallback-stream")
code(bi, d, "fallback-stream", "lab/server/src/ai/fallback.provider.ts · real code, trimmed", "fallback.provider.ts", [
    "let started = false;", "try {", "  for await (const e of first.streamText(req)) {", "    started = true;", "    yield e;", "  }", "} catch (err) {", "  if (started || !canTryAnother(err)) throw err;", "  yield* second.streamText(req);", "}"],
    "In lesson 6, I", marks=[(8, "Before the first word", HG), (7, "After the first word", HR)], fs=36)

bi, d = S("fallback-test")
log(bi, d, "fallback-test", "What the test checks · stream.test.ts · real SDKs, fake network", [
    ("sel", "Claude is down before the first word"), ("ok", "  screen: “Backup”  → done"), ("out", ""), ("sel", "Claude breaks after one word"), ("gold", "  screen: “Half”    → error"), ("out", ""), ("ok", "✔ another provider can start the answer, but never continue it")],
    ["First, Claude is down", "The backup answers", None, "Then, Claude breaks", "The backup stays out", None, "That's less comfortable"], title="npm test")

big("no-auto-retry", "The answer broke in the middle", "Don't start again by yourself. Offer a button.",
    [("the text would jump", R, "The text would jump"), ("a second answer may differ", R, "and the second answer"), ("show it, say it's not complete", G, "Show what you have")], gold=("button.",), kc=AM, first="And please don't start")

bi, d = S("structured-stream")
body = (kick("Who reads the answer?", V) + '<div style="display:flex;gap:30px;margin-top:50px">' + card("st-0", "Code reads it", "don't stream: half an object can't be checked", R, 800, "✗") + card("st-1", "It starts an action", "don't stream: check first, then act", R, 800, "✗") + '</div>'
        f'<div id="st-n" style="margin-top:50px">{note("st-nn", "ticket triage: one complete response, as before", G, fs=40)}</div>')
plain(bi, d, "structured-stream", body, seq(bi, [("#st-0", "When code reads"), ("#st-n", "So triage stays"), ("#st-1", "The same goes for")], 2, 5))

big("unsafe-early", "One more price", "The user reads it before you can check it.",
    [("blocked halfway: the first half was visible", R, "If the provider blocks"), ("must be checked first? don't stream", AM, "So if your text")], gold=("before",), kc=R, first="the user sees words")

bi, d = S("where-used")
trap2(bi, d, "where-used", "Examples: don't stream · stream", C, [("a category for the ticket list", "a chat with a customer"), ("a report that runs at night", "a long summary for a colleague"), ("send button on too early", "a draft: send only when complete")], ["A chat with a", "A long summary", "A draft reply"])

bi, d = S("logs")
log(bi, d, "logs", "Real log line · lab/runs/l07-server.log (split into lines)", [
    ("ok", "[chat] provider=openai"), ("gold", "  first_text_ms=1206"), ("out", "  deltas=30"), ("out", "  total_ms=1412"), ("ok", "  end=complete"), ("out", ""), ("err", "# no question, no answer text")],
    ["One line for each", "The time to the first", "the number of pieces", "the total time", "and how it ended", None, "no question and no"], title="server log")

bi, d = S("tests")
log(bi, d, "tests", "Real run · lab/runs/l07-run1-tests.txt (names shortened)", [
    ("ok", "✔ text in order, then exactly one done        openai · claude"), ("ok", "✔ a dropped connection is an error            openai · claude"), ("ok", "✔ a silent model is stopped                   openai · claude"), ("ok", "✔ the browser leaves: the call is closed      openai · claude"), ("ok", "✔ 5 more: status, errors, blank lines, fallback, heartbeats"), ("gold", "77 pass · 0 fail")],
    ["they check the text", "the dropped connection", "the silent model", "and the user who leaves", "Real SDKs, and a", "77 in total"], title="npm test", w=1720)

bi, d = S("honest-limits")
trap2(bi, d, "honest-limits", "What we did not prove", AM, [("Speed for your users", "5 runs for each case, one place"), ("Live Claude", "real SDK, fake network"), ("Every proxy", "one proxy, on my machine")], ["5 runs for each", "I still haven't called", "And I tested one"])

bi, d = S("mistakes")
trap2(bi, d, "mistakes", "Common mistakes", AM, [("A stream that just ends", "done or error, always"), ("Status 200 for a failed call", "Wait for the first event"), ("Stop only hides the text", "Stop closes the model call"), ("Chunk = event", "Buffer and split"), ("No limit for silence in the browser", "Heartbeat + a longer limit")],
      ["A stream that can", "Status 200 for", "A stop button that", "A network chunk that's", "And no limit for"])

bi, d = S("interview-1")
qa(bi, d, "interview-1", [("Why server-sent events, and not a WebSocket?", "The answer goes in one direction, over a normal HTTP response. Status codes, sign in and logging keep working. A WebSocket is worth it when both sides send at any time.", "Question one", "Because the answer goes")])
bi, d = S("interview-2")
qa(bi, d, "interview-2", [("The user presses stop. How does the model stop too?", "The browser aborts, the server sees the closed connection and passes an abort signal to the SDK. A test proves it.", "Question two", "The browser aborts the"),
                          ("How do you find a stream that broke?", "No done and no error, or silent for too long: it's broken.", "Question three", "Every stream must end")])

bi, d = S("challenge")
body = (kick("Your challenge", AM) + f'<div id="ch-a" class="panel" style="margin-top:24px;padding:28px 34px;border-color:{AM};width:1600px"><div class="h2" style="font-size:42px">Add a “Try again” button, only when <span class="mono">retryable</span> is true</div></div>'
        f'<div id="ch-c" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{V};width:1600px"><div class="h2" style="font-size:36px">Same question again, without the broken answer in the history</div></div>'
        f'<div id="ch-b" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{G};width:1600px"><div class="kicker" style="color:{G}">Done when</div><div class="h2" style="font-size:36px;margin-top:12px">you cut the connection, press the button, and get one complete answer</div></div>')
plain(bi, d, "challenge", body, rv("#ch-a", A(bi, "Add a try again", 2)) + rv("#ch-c", A(bi, "It sends the same", 8)) + rv("#ch-b", A(bi, "You're done when", 14)))

bi, d = S("checkpoint")
log(bi, d, "checkpoint", "Git checkpoint · github.com/ui-mumtaz/angular-ai-engineer", [
    cmd("git checkout " + SMALL), ("gold", "Lesson 7 lab: streaming with SSE, stop, silence limits"), ("ok", "npm run l07 -- failures    # no key, no model call"), ("ok", "npm run l07 -- chunks      # no key, no model call"), ("sel", "npm run l07 -- speed 5     # your OpenAI key, real calls"), ("sel", "npm run l07 -- stop        # your OpenAI key, real call")],
    ["The checkpoint is", "with every run", "Start with the failures", "and then chunks", "For speed and stop", None], title="lab/server", w=1720)

bi, d = S("recap")
slide(bi, d, "recap", "Recap", [("1", "A shorter wait, not a faster model", "", C), ("2", "First event, then the status", "", AM), ("3", "Stop has to reach the model", "", R),
      ("4", "Limit the silence", "on the server and in the browser", V), ("5", "Every stream ends with a reason", "that the user can see", G)],
      ["Streaming makes the", "Wait for the first", "A stop has to", "Limit the silence", "And every stream ends"], colour=V)

bi, d = S("next")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="nx-k" style="color:{V}">Next · Lesson 8</div><div id="nx-h" class="h1" style="font-size:104px;margin-top:20px;line-height:1.1">The Angular Chat Interface</div>'
        f'<div id="nx-s" class="body" style="font-size:38px;margin-top:22px">signals · a clean state for every message · keyboard and screen reader</div></div>')
plain(bi, d, "next", body, rv("#nx-k", 0.3) + flip("#nx-h", A(bi, "the Angular chat", 1.5)) + rv("#nx-s", A(bi, "with signals", 6)))

bi, d = S("brand-ending")
body, tw = brand_kit.ending_parts("brandout", {"preset": P, "seconds": d, "question": "Ask a question", "next_title": "Lesson 8: The Angular Chat Interface", "signoff": "See you in Lesson 8",
    "cues": {"like": A(bi, "a like", 2), "subscribe": A(bi, "subscribe to", 3), "comment": A(bi, "ask your questions", 4.5), "next": A(bi, "I'll see you", 6.5) - 0.15, "signoff": A(bi, "in lesson", 7.5) - 0.15}})
plain(bi, d, "brandout", body, tw)
