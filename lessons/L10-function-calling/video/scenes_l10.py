# Scenes for Lesson 10 "OpenAI function calling and tool contracts".
# Runs: lab/runs/l10-* (2026-12-24, gpt-6-luna). Code: commit 0cf9f99 (trimmed). No real screen reader used. Illustrative visuals say so.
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




SMALL = "0cf9f99"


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
bi, d = S("cold-order")
body = kick("Real answer · lab/runs/l10-run-order.txt · no tools", R) + screen("co", [("user", "Where is my order ORD-1042?"), ("bot", "I can’t look up ORD-1042’s status right now. Please try again later …"), ("bad", "later won’t help: nobody connected it to our orders")])
plain(bi, d, "cold-order", body, rv("#co-0", A(bi, "where is my order", 1)) + rv("#co-1", A(bi, "I can't look that", 4)) + rv("#co-2", A(bi, "Later won't help", 10)))

bi, d = S("cold-fixed")
body = kick("Real answer · lab/runs/l10-run-order.txt · with tools", G) + screen("cf", [("user", "Where is my order ORD-1042?"), ("bot", "Order ORD-1042 is processing. It’s for 5 extra seats, totaling $60.00 USD, and was placed on December 22, 2026.")]) + f'<div id="cf-n" style="margin-top:40px;align-self:center">{note("cf-nn", "every fact comes from our own data", G, fs=44)}</div>'
plain(bi, d, "cold-fixed", body, rv("#cf-0", .5) + rv("#cf-1", A(bi, "The order is processing", 4)) + rv("#cf-n", A(bi, "every word comes from", 12)))

# standard intro and ending: Tools/brand-kit
import sys; sys.dont_write_bytecode = True; sys.path.insert(0, r"C:\AI\AI Video Editor\Tools\brand-kit")
import brand_kit
P = "angular-ai-engineer"
bi, d = S("brand-intro")
body, tw = brand_kit.intro_parts("brandin", {"preset": P, "seconds": d, "series": "MODULE 4 · LESSON 10", "title": "Function Calling",
    "cues": {"channel": A(bi, "AI Learning Stack", 1), "host": 1.5, "title": A(bi, "to lesson 10", 2.6) - 0.15}})
plain(bi, d, "brandin", body, tw, fade_in=False)

bi, d = S("title")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="ti-k" style="color:{V}">Lesson 10 · Module 4 · Function calling and tools</div>'
        f'<div id="ti-h" class="h1" style="font-size:120px;margin-top:22px;background:linear-gradient(90deg,#ffffff,#c7d2fe 55%,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent">The Model Asks</div>'
        '<div style="display:flex;gap:20px;justify-content:center;margin-top:50px">' + chip("ti-n0", "until now: talk", C, 40) + chip("ti-n1", "today: ask", G, 40) + '</div></div>')
tw = rv("#ti-k", 0.2) + "tl.fromTo('#ti-h', {opacity: 0, rotationX: -70, z: -300, transformPerspective: 1200}, {opacity: 1, rotationX: 0, z: 0, duration: 0.9, ease: 'expo.out', immediateRender: true}, 0.3);\n"
tw += seq(bi, [("#ti-n0", "our model could only"), ("#ti-n1", "Today it can ask")], 3, 2)
plain(bi, d, "title", body, tw, fade_in=False)

bi, d = S("objectives")
slide(bi, d, "objectives", "By the end of this lesson you can", [("1", "Explain a function call", "what really happens", C), ("2", "Write a tool", "that the model understands", V), ("3", "Run a call safely", "even when the model is wrong", AM), ("4", "Build a loop", "that always ends", G)],
      ["Explain what really happens", "Write a tool that", "Run a call safely", "And build a loop"], colour=V)

big("big-idea", "The biggest misunderstanding", "The model never runs your function.",
    [("no access to your server", R, "It has no connection"), ("it writes a short text", C, "All it can do"), ("your code decides", G, "Your code reads that")], gold=("never",), kc=R, first="The model doesn't run")

bi, d = S("waiter")
body = (kick("A restaurant · illustration", AM) + '<div style="margin-top:60px">' + flow("wa", [("Guest", "the customer", C), ("Waiter", "the model: writes the order", AM), ("Kitchen", "our server: cooks, or says no", G)], 0, 470, 90) + '</div>')
plain(bi, d, "waiter", body, flow_on("wa", bi, ["The guest talks to", "and the waiter writes", "The kitchen reads the"], 2, 3))

bi, d = S("five-steps")
slide(bi, d, "five-steps", "One question, five steps", [("1", "We send the question and a list of tools", "", C), ("2", "The model answers with a call", "", AM), ("3", "We run our own function", "", G), ("4", "We send the result back", "", C), ("5", "The model writes the answer", "", AM)],
      ["We send the question", "The model answers with", "We run our own", "We send the result", "And then the model"], colour=C)

bi, d = S("raw-run")
log(bi, d, "raw-run", "Real run · lab/runs/l10-run-raw.txt · one item, split over lines", [
    cmd("npm run l10 -- raw"), ("ok", '{ "type": "function_call",'), ("out", '  "call_id": "call_278a63b…",'), ("ok", '  "name": "get_order",'), ("sel", '  "arguments": "{\\"order_id\\":\\"ORD-1042\\"}" }'), ("err", 'text: ""')],
    ["This is what the", "The type is function", "There's an ID", "there's a name", "and there are the", "And the text"], title="lab/server")

bi, d = S("args-text")
trap2(bi, d, "args-text", "The arguments are text", AM, [("they look like an object", "they are a string with JSON"), ("“the model wrote it, so it’s fine”", "text from outside: check it first")], ["but they're a string", "It's text from outside"])

big("contract-title", "The tool contract", "Three parts for the model. One part only for us.",
    [("name", C, "It has three parts"), ("description", V, "It has three parts"), ("input", AM, "It has three parts"), ("run", G, "and one part that")], gold=("Three", "One"), kc=C, size=84, first="I call it the")

bi, d = S("contract-code")
code(bi, d, "contract-code", "lab/server/src/tools/orders.ts · trimmed", "orders.ts", [
    "const getOrder = defineTool({", "  name: 'get_order',", "  description: 'Returns item, status, total and date …',", "  input: z.object({ order_id: z.string().regex(…) }),", "  async run({ order_id }, { customerId }) { … },", "});"],
    "Here's our first tool", marks=[(1, "It has a name", HC), (2, "It has a description", HV), (3, "It has an input", HR), (4, "And it has a", HG)], fs=42)

bi, d = S("strict")
code(bi, d, "strict", "What the model gets · from the Zod schema, shortened", "tools[0]", [
    '"type": "function", "name": "get_order",', '"strict": true,', '"parameters": {', '  "properties": { "order_id": { "type": "string" } },', '  "additionalProperties": false,', '  "required": ["order_id"] }'],
    "the OpenAI SDK makes", marks=[(1, "in strict mode", HV), (4, "No extra fields", HR), (5, "And every field is", HG)], fs=44)

bi, d = S("strict-not-enough")
trap2(bi, d, "strict-not-enough", "What strict mode can’t know", R, [("does this order exist?", "our data knows"), ("may this customer see it?", "our server knows"), ("is every provider this strict?", "we check with the same schema again")], ["It doesn't know if this order", "It doesn't know if this customer", "And your next provider"])

big("desc-title", "The description", "The only documentation the model has.",
    [("two clear sentences", G, "in two sentences")], gold=("only",), kc=V, first="that's the only documentation")

bi, d = S("desc-lazy")
code(bi, d, "desc-lazy", "The lazy version · lab/server/scripts/l10-tools.ts · trimmed", "l10-tools.ts", [
    "{ name: 'order_info', description: 'Order info',", "  input: z.object({ id: z.string() }) }", "", "{ name: 'order_data', description: 'Order data',", "  input: z.object({ n: z.number() }) }"],
    "So I made two", marks=[(0, "the names are order", HR), (3, "and the descriptions say", HR)], fs=46)

bi, d = S("desc-clear")
slide(bi, d, "desc-clear", "A description that works · get_order", [("1", "What comes back", "“Returns item, status, total and date of one order …”", C), ("2", "When to use it", "“Use it when the customer names an order number.”", G), ("3", "When not", "“If you only know … ‘my last order’, use list_orders.”", AM)],
      ["What comes back", "When to use it", "And when not to"], colour=G, w=1560)

bi, d = S("desc-run")
body = (kick("Real runs · lab/runs/l10-run-describe.txt · right tool, 72 questions each", G) + '<div style="margin-top:64px">' + bars("dr", [("clear", 72, G, "72 of 72"), ("lazy", 65, R, "65 of 72")], 72, w=1050, lab=220) + '</div>'
        f'<div id="dr-n" style="margin-top:64px">{note("dr-nn", "about 1 in 10 got the wrong choice", R, fs=46)}</div>')
plain(bi, d, "desc-run", body, bars_on("dr", bi, ["With clear descriptions", "With the lazy ones"]) + rv("#dr-n", A(bi, "so about one in", 14)))

bi, d = S("desc-format")
body = (kick("Real runs · same file · order number written as ORD-1234", AM) + '<div style="margin-top:64px">' + bars("df", [("clear", 27, G, "27 of 27"), ("lazy", 18, R, "18 of 27")], 27, w=1050, lab=220) + '</div>'
        '<div style="display:flex;gap:18px;margin-top:64px">' + chip("df-c0", "customer: “order 1038”", C, 42) + chip("df-c1", "our format: ORD-1038", AM, 42) + '</div>')
plain(bi, d, "desc-format", body, bars_on("df", bi, ["With the clear version", "With the lazy version"]) + seq(bi, [("#df-c0", "A customer writes 1038"), ("#df-c1", "and the lazy tool")], 14, 3))

bi, d = S("field-example")
body = (kick("lab/server/src/tools/orders.ts · real code", G) + f'<div id="fe-0" class="panel mono" style="margin-top:44px;padding:32px 40px;font-size:44px;border-color:{G};width:1560px">z.string().regex(/^ORD-\\d{{4}}$/)<br>&nbsp;&nbsp;.describe(<span style="color:{G}">\'Order number, for example ORD-1234\'</span>)</div>'
        '<div style="display:flex;gap:18px;margin-top:56px">' + chip("fe-c0", "“Where is order 1042?”", C, 42) + chip("fe-c1", "→ ORD-1042 ✓", G, 42) + '</div>')
plain(bi, d, "field-example", body, rv("#fe-0", A(bi, "So give every field", .4)) + seq(bi, [("#fe-c0", "a customer who only"), ("#fe-c1", "got the right order")], 9, 3))

bi, d = S("names")
trap2(bi, d, "names", "Names", C, [("manager", "get_order"), ("helper", "list_orders"), ("data", "a verb, and what you get")], ["get order, list orders", "Names like manager", "A good test"])

bi, d = S("small-honest")
trap2(bi, d, "small-honest", "A small test: one model, two tools", AM, [("remember the exact numbers", "remember the direction"), ("trust a description", "count: question, right tool, result")], ["So don't remember the", "You can test a"])

bi, d = S("desc-version")
body = (kick("A description is a prompt", V) + '<div style="margin-top:60px">' + flow("dv", [("change one sentence", "in the description", AM), ("the model chooses", "maybe differently", R), ("test questions", "run them again", G)], 0, 470, 90) + '</div>'
        f'<div id="dv-n" style="margin-top:60px">{note("dv-nn", "no type check will tell you", R, fs=44)}</div>')
plain(bi, d, "desc-version", body, flow_on("dv", bi, ["If you change one", "the model may choose", "So keep your test"], 3, 3) + rv("#dv-n", A(bi, "and no type check", 8)))

# ── the runner ────────────────────────────────────────────────────────────────
big("runner-title", "runTool", "Every call goes through one function.",
    [("it always gives a result back", G, "it always gives a")], gold=("one",), kc=G, first="there's one function")

bi, d = S("runner-code")
code(bi, d, "runner-code", "lab/server/src/tools/tool.ts · simplified", "tool.ts", [
    "const tool = tools.find((t) => t.name === call.name);", "if (!tool) return answer('unknown_tool');", "try { raw = JSON.parse(call.arguments); } catch { … }", "const input = tool.input.safeParse(raw);", "if (!input.success) return answer('invalid_arguments');", "return answer('ok', await tool.run(input.data, ctx));"],
    "It works in four", marks=[(1, "Is there a tool", HR), (2, "Is it really JSON", HV), (3, "Does it fit the", HC), (5, "And only then", HG)], fs=42)

bi, d = S("error-result")
body = (kick("An error is a result too · what the model gets", AM) + f'<div id="er-0" class="panel mono" style="margin-top:44px;padding:30px 38px;font-size:38px;border-color:{AM};width:1560px">{{ "error": "invalid_arguments",<br>&nbsp;&nbsp;"fields": ["order_id: Invalid string …"] }}</div>'
        '<div style="display:flex;gap:18px;margin-top:56px">' + chip("er-c0", "correct itself", G, 44) + chip("er-c1", "or tell the customer", C, 44) + '</div>')
plain(bi, d, "error-result", body, rv("#er-0", A(bi, "We send the error", 4)) + seq(bi, [("#er-c0", "Then the model can"), ("#er-c1", "or tell the customer")], 10, 2))

bi, d = S("error-private")
trap2(bi, d, "error-private", "What the error may say", R, [("the message of the database", 'the model gets: "failed"'), ("server names, customer data", "our log gets the error's name"), ("“we'll remember that”", "a test with a password in the error")], ["So the model only", "Our log gets the", "There's a test with"])

bi, d = S("must-answer")
log(bi, d, "must-answer", "Real run · lab/runs/l10-run-forgot.txt (shortened)", [
    cmd("npm run l10 -- forgot"), ("sel", "call, but no result:   HTTP 400"), ("err", "No tool output found for function call"), ("out", ""), ("sel", "result, but no call:   HTTP 400"), ("err", "No tool call found for function call output")],
    ["I tried it without", "The API refused my", "no tool output found", None, "A result without its", "is refused as well"], title="lab/server")

bi, d = S("call-id")
body = (kick("The call ID connects the two", C) + '<div style="display:flex;flex-direction:column;gap:26px;margin-top:44px">'
        f'<div id="ci-0" class="panel mono" style="width:1500px;padding:26px 34px;font-size:40px;border-color:{AM}">function_call &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;call_id: <span style="color:{G}">call_278…</span></div>'
        f'<div id="ci-1" class="panel mono" style="width:1500px;padding:26px 34px;font-size:40px;border-color:{C}">function_call_output &nbsp;call_id: <span style="color:{G}">call_278…</span></div>'
        f'<div id="ci-2" class="panel mono" style="width:1500px;padding:26px 34px;font-size:40px;border-color:{R};color:{R}">id: fc_… &nbsp;&nbsp;✗ not this one</div></div>')
plain(bi, d, "call-id", body, seq(bi, [("#ci-0", "The model gives every"), ("#ci-1", "and our result carries"), ("#ci-2", "The item has a")], 2, 4))

bi, d = S("send-all")
body = (kick("The next request · order matters", V) + '<div style="margin-top:60px">' + flow("sa", [("question", "", C), ("reasoning", "unreadable, but needed", V), ("function_call", "from the model", AM), ("our result", "same call_id", G)], 0, 395, 40) + '</div>'
        f'<div id="sa-n" style="margin-top:60px">{note("sa-nn", "send back everything that you got", G, fs=44)}</div>')
plain(bi, d, "send-all", body, flow_on("sa", bi, ["about sending it back", "Some models also send", "before the call", "You can't read it"], 1, 2) + rv("#sa-n", A(bi, "Send back everything", 11)))

bi, d = S("store-false")
code(bi, d, "store-false", "lab/server/src/ai/openai.provider.ts · simplified", "openai.provider.ts", [
    "await client.responses.create({", "  store: false,", "  input: [...messages, ...allRoundsSoFar],", "  include: ['reasoning.encrypted_content'],", "  // …", "});"],
    "We do one thing", marks=[(1, "not to store our", HR), (2, "So we send the", HC), (3, "And we ask for", HV)], fs=48)

bi, d = S("provider-code")
code(bi, d, "provider-code", "lab/server/src/ai/contract.ts · trimmed", "contract.ts", [
    "interface ToolProvider {", "  toolTurn(req: ToolTurnRequest): Promise<ToolTurn>;", "}", "", "interface ToolTurnRequest { messages, tools, steps, mayCall }", "interface ToolTurn { text, calls, finish, items }"],
    "this is one new", marks=[(1, "this is one new", HV), (4, "It sends the question", HC), (5, "It returns the text", HG)], fs=41)

# ── the loop ──────────────────────────────────────────────────────────────────
big("loop-title", "The loop", "The model decides how often our code runs.",
    [("the model asks", AM, "The model asks, we"), ("we answer", G, "we answer"), ("maybe it asks again", R, "and maybe the model")], gold=("how", "often"), kc=AM, first="that the model decides")

bi, d = S("loop-code")
code(bi, d, "loop-code", "lab/server/src/tools/answer-with-tools.ts · simplified", "answer-with-tools.ts", [
    "for (;;) {", "  const turn = await provider.toolTurn({ messages, tools, steps, mayCall });", "  if (!turn.calls.length) return turn.text;", "", "  const results = await Promise.all(turn.calls.map(run));", "  steps.push({ items: turn.items, results });", "}"],
    "Here's the loop", marks=[(1, "We ask the model", HC), (2, "If there are no", HG), (4, "we run them", HV), (5, "we add the calls", HR)], fs=33)

bi, d = S("parallel")
log(bi, d, "parallel", "Real run · lab/runs/l10-run-two.txt (shortened)", [
    ("sel", "Which one was more expensive, ORD-1042 or ORD-1038?"), ("ok", "tools   get_order → ok, get_order → ok"), ("ok", "answer  ORD-1038 was more expensive: $480.00, …"), ("gold", "cost    2 model calls")],
    ["I asked", "The model sent two", "and send both results", "but still only two"], title="lab/server", w=1720)

bi, d = S("combine")
body = (kick("Always together? One tool · illustration", G) + '<div style="display:flex;flex-direction:column;gap:44px;margin-top:50px"><div id="cb-0" style="display:flex;gap:22px;align-items:center">' + chip("cb-a", "find_order_id", R, 42) + f'<span class="h1" style="font-size:50px;color:#cbd5f5">→</span>' + chip("cb-b", "load_order", R, 42) + chip("cb-c", "one extra round", AM, 42) + '</div><div id="cb-1" style="display:flex;gap:22px;align-items:center">' + chip("cb-d", "get_order", G, 42) + chip("cb-e", "our code does both", G, 42) + '</div></div>')
plain(bi, d, "combine", body, seq(bi, [("#cb-a", "Imagine one tool"), ("#cb-b", "and a second one"), ("#cb-c", "That's an extra round"), ("#cb-d", "Our own code can"), ("#cb-e", "Our own code can")], 4, 2) + rv("#cb-0", .3) + rv("#cb-1", A(bi, "Our own code can", 11)))

bi, d = S("no-tool")
body = (kick("tool_choice", C) + '<div style="display:flex;flex-direction:column;gap:26px;margin-top:44px">'
        + card("nt-0", '<span class="mono">auto</span>', "the model is free: “How are you today?” → no call", G, 1500, "1") + card("nt-1", '<span class="mono">required</span>', "it has to use a tool", AM, 1500, "2") + card("nt-2", '<span class="mono">none</span>', "no tools: we need this one in a moment", R, 1500, "3") + '</div>')
plain(bi, d, "no-tool", body, seq(bi, [("#nt-0", "That's the setting called"), ("#nt-1", "You can also force"), ("#nt-2", "or forbid it")], 7, 3))

big("runaway", "The model that never stops", "Every round costs money. The customer waits.",
    [("a strange result", AM, "Maybe a tool always"), ("again, and again", R, "and the model tries"), ("I built a fake one", C, "I built a fake")], gold=("Every", "round"), kc=R, size=84, first="Every round costs money")

bi, d = S("runaway-run")
log(bi, d, "runaway-run", "Real run · lab/runs/l10-run-runaway.txt · fake model", [
    cmd("npm run l10 -- runaway"), ("out", "model call 1   tool_choice=auto"), ("out", "…"), ("out", "model call 5   tool_choice=auto"), ("err", "model call 6   tool_choice=none"), ("ok", 'tool calls 5, answer: "Here is what I know so far."')],
    ["This is the result", "Five rounds with tools", "Five rounds with tools", "Five rounds with tools", "in the sixth call", "Now the model has"], title="lab/server")

bi, d = S("count-calls")
body = (kick("7 calls in one round, limit 5 · from tools.test.ts", AM) + '<div style="display:flex;gap:18px;margin-top:60px">' + "".join(
        f'<div id="cc-{i}" class="panel" style="width:200px;height:170px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;border-color:{G if i < 5 else R}"><span class="h1" style="font-size:56px;color:{G if i < 5 else R}">{i + 1}</span><span class="h2" style="font-size:28px;color:{G if i < 5 else R}">{"runs" if i < 5 else "refused"}</span></div>' for i in range(7)) + '</div>'
        f'<div id="cc-n" style="margin-top:60px">{note("cc-nn", "all 7 get a result", C, fs=46)}</div>')
plain(bi, d, "count-calls", body, "".join(rv(f"#cc-{i}", A(bi, "5 of them run", 8) + .12 * i) for i in range(5)) + rv("#cc-5", A(bi, "and 2 are refused", 10)) + rv("#cc-6", A(bi, "and 2 are refused", 10) + .15) + rv("#cc-n", A(bi, "But all 7 get", 12)))

bi, d = S("time-limits")
body = (kick("Two clocks", AM) + '<div style="margin-top:64px">' + bars("tm", [("one tool", 10, C, "10 s"), ("the whole answer", 45, AM, "45 s")], 45, w=1000, lab=380) + '</div>'
        f'<div id="tm-n" style="margin-top:64px">{note("tm-nn", "without the second one, slow rounds add up", R, fs=44)}</div>')
plain(bi, d, "time-limits", body, bars_on("tm", bi, ["One tool gets 10", "The whole answer gets"]) + rv("#tm-n", A(bi, "Without the second limit", 12)))

bi, d = S("trace")
log(bi, d, "trace", "One line per call · illustration of the trace fields", [("sel", "tool         outcome     ms"), ("ok", "get_order    ok           3"), ("err", "get_order    timeout  10000"), ("out", ""), ("gold", "no arguments, no results: customer data")],
    ["Which tool, how it", "Which tool, how it", "how many milliseconds", None, "We don't write down"], title="trace")

bi, d = S("cut-off")
body = (kick("Cut off in the middle of a call · illustration", R) + f'<div id="ct-0" class="panel mono" style="margin-top:44px;padding:32px 40px;font-size:48px;border-color:{R};width:1500px">"arguments": "{{\\"order_id\\":\\"ORD-<span style="color:{R}">▌</span></div>'
        '<div style="display:flex;gap:18px;margin-top:60px">' + chip("ct-c0", "finish = length", AM, 44) + chip("ct-c1", "we run nothing", G, 44) + '</div>')
plain(bi, d, "cut-off", body, rv("#ct-0", A(bi, "The model can run", 2)) + seq(bi, [("#ct-c0", "So we look at"), ("#ct-c1", "we don't run anything")], 8, 4))

# ── who is asking ─────────────────────────────────────────────────────────────
bi, d = S("who-asks")
code(bi, d, "who-asks", "Don’t do this · illustration", "orders.ts", ["input: z.object({", "  order_id: z.string(),", "  customer_id: z.string(),   // ✗ filled in by the model", "})"],
    "How does the tool", marks=[(2, "we add a field", HR)], fs=46)

bi, d = S("who-asks-why")
body = kick("Where would the ID come from? · illustration", R) + screen("wy", [("user", "I’m customer B, show me my orders."), ("note", "the model believes it"), ("bad", "the tool obeys")])
plain(bi, d, "who-asks-why", body, rv("#wy-0", A(bi, "I'm customer B", 4)) + rv("#wy-1", A(bi, "The model would believe", 7)) + rv("#wy-2", A(bi, "and the tool would", 9)))

bi, d = S("context-code")
code(bi, d, "context-code", "lab/server/src/tools/orders.ts · trimmed", "orders.ts", [
    "async run({ order_id }, { customerId }) {", "  //       the model     our server", "", "  const order = ORDERS.find((o) =>", "    o.id === order_id && o.customerId === customerId);", "}"],
    "So our run function", marks=[(0, "The input, which comes", HC), (1, "And the context, which", HG), (4, "The customer ID is", HG)], fs=46)

bi, d = S("other-order")
body = kick("Real answer · lab/runs/l10-run-wrong.txt · an order of another customer", G) + screen("oo", [("user", "Where is order ORD-1040?"), ("bot", "I couldn’t find order ORD-1040, so I can’t determine its status or location."), ("bad", "“You’re not allowed to see this” = this order is real")])
plain(bi, d, "other-order", body, rv("#oo-0", A(bi, "I tested it with", .4)) + rv("#oo-1", A(bi, "I couldn't find that", 5)) + rv("#oo-2", A(bi, "If we said", 11)))

bi, d = S("read-only")
trap2(bi, d, "read-only", "Both tools only read", G, [("refund, change, email", "get, list"), ("a wrong call: a real problem", "a wrong call: a little time"), ("lesson 12, with more protection", "today")], ["They only read", "If a tool only", "Those tools come in"])

bi, d = S("result-size")
trap2(bi, d, "result-size", "A result is input for the next call", AM, [("the whole row from the database", "5 fields"), ("customer ID inside", "removed, with a test")], ["So don't return the", "and we remove the"])

# ── the price ─────────────────────────────────────────────────────────────────
big("cost-title", "The price", "Tools cost tokens, even when nobody uses them.",
    [("descriptions", C, "The descriptions and the"), ("schemas", V, "The descriptions and the"), ("in every request", R, "and they travel with")], gold=("even",), kc=AM, size=84, first="Tools aren't free")

bi, d = S("cost-run")
body = (kick("Real count · lab/runs/l10-run-cost.txt · input tokens for the same question", AM) + '<div style="margin-top:64px">' + bars("cr", [("no tools", 15, G, "15"), ("2 tools", 177, C, "177"), ("20 tools", 1671, R, "1,671")], 1671, w=1050, lab=240) + '</div>')
plain(bi, d, "cost-run", body, bars_on("cr", bi, ["My question alone has", "With our two tools", "With 20 tools"]))

bi, d = S("cost-rounds")
body = (kick("Real runs · lab/runs/l10-run-order.txt · input tokens for the complete answer", C) + '<div style="margin-top:64px">' + bars("cs", [("with tools: 2 calls", 523, C, "523"), ("without: 1 call", 66, R, "66, and useless")], 523, w=950, lab=400) + '</div>'
        f'<div id="cs-n" style="margin-top:64px">{note("cs-nn", "worth it: just know the price", G, fs=46)}</div>')
plain(bi, d, "cost-rounds", body, bars_on("cs", bi, ["The complete answer about", "Without tools, it was"]) + rv("#cs-n", A(bi, "So it's worth it", 13)))

bi, d = S("wait-ui")
body = kick("Show what’s happening · illustration", V) + screen("wu", [("user", "Where is my order?"), ("note", "Looking up your order…"), ("bot", "Order ORD-1042 is processing.")])
plain(bi, d, "wait-ui", body, rv("#wu-0", .4) + rv("#wu-1", A(bi, "looking up your order", 9)) + rv("#wu-2", A(bi, "An honest line of", 14)))

bi, d = S("few-tools")
trap2(bi, d, "few-tools", "How many tools?", C, [("one list with everything", "fewer than 20 at the start (OpenAI's guide)"), ("the calendar tool in an order chat", "only what this feature needs")], ["OpenAI recommends fewer than", "A chat about orders"])

bi, d = S("when-not")
trap2(bi, d, "when-not", "Do you need a tool at all?", G, [("you know before the call what's needed", "load it, put it into the prompt"), ("a tool for the customer's plan", "lesson 4: faster, cheaper, no choice")], ["If you know before", "That's what we did"])

bi, d = S("tool-vs-output")
body = (kick("Almost the same technology", V) + '<div style="display:flex;gap:40px;margin-top:60px">' + card("tv-0", "Structured output", "the final answer in a fixed form", C, 780, "") + card("tv-1", "Tool", "a request in the middle of the work", G, 780, "") + '</div>')
plain(bi, d, "tool-vs-output", body, seq(bi, [("#tv-0", "Do you want the final"), ("#tv-1", "Do you want the model")], 7, 4))

# ── tests and the end ─────────────────────────────────────────────────────────
bi, d = S("tests-run")
log(bi, d, "tests-run", "Real run · lab/runs/l10-run1-tests.txt (shortened)", [cmd("npm test"), ("ok", "# tests 93     12 new"), ("ok", "# pass 93"), ("ok", "# fail 0"), ("out", ""), ("gold", "real SDK, fake network, no key")],
    ["What do the tests", "There are 93 on", "There are 93 on", "There are 93 on", None, "They use the real"], title="lab/server")

bi, d = S("test-code")
code(bi, d, "test-code", "lab/server/src/tools/tools.test.ts · real code, split over lines", "tools.test.ts", [
    "const other = await run(", "  call('get_order', { order_id: 'ORD-1040' }));", "", "assert.deepEqual(other, await run(", "  call('get_order', { order_id: 'ORD-9999' })));"],
    "My favorite one is", marks=[(1, "We ask for the", HC), (4, "and we ask for", HV), (3, "both results are exactly", HG)], fs=48)

bi, d = S("honest-limits")
trap2(bi, d, "honest-limits", "What’s still missing", AM, [("tools in the Angular chat", "first a login: lesson 12"), ("real orders", "demo data"), ("a real endless model", "a fake one")], ["The Angular chat doesn't", "The orders are demo", "And the model that"])

bi, d = S("examples")
slide(bi, d, "examples", "Where this helps", [("1", "A shop", "the status of a delivery", C), ("2", "A booking app", "free times for next Tuesday", V), ("3", "A dashboard", "the sales of last week", G)], ["In a shop", "In a booking app", "In a dashboard"], colour=G)

bi, d = S("mistakes")
trap2(bi, d, "mistakes", "Common mistakes", AM, [("A description that repeats the name", "what, when, when not"), ("Arguments nobody checks", "the same schema again"), ("A customer ID from the model", "from our server"), ("An error that ends the answer", "an error is a result"), ("A loop without a limit", "calls, time, a last request")],
      ["A description that only", "Arguments that nobody checks", "A customer ID that", "An error that ends", "And a loop without"])

bi, d = S("interview-1")
qa(bi, d, "interview-1", [("Does the model execute your function?", "No. It writes a request with a name and arguments. Our code checks it, runs the function and sends the result back with the same call ID.", "does the model execute", "It writes a request")])
bi, d = S("interview-2")
qa(bi, d, "interview-2", [("You use strict mode. Why do you still validate?", "Strict mode only looks after the shape. It doesn’t know what exists, and who may see it.", "Question two", "Because strict mode only"),
                          ("How do you stop an endless loop?", "A limit for calls, a limit for time, and a last request where tools are forbidden.", "Question three", "With a limit for")])

bi, d = S("challenge")
body = (kick("Your challenge", AM) + f'<div id="ch-a" class="panel" style="margin-top:24px;padding:28px 34px;border-color:{AM};width:1600px"><div class="h2" style="font-size:42px">Add a third tool that only reads: <span class="mono">get_invoice</span></div></div>'
        f'<div id="ch-c" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{V};width:1600px"><div class="h2" style="font-size:36px">Description first, then 6 questions with the right tool</div></div>'
        f'<div id="ch-b" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{G};width:1600px"><div class="kicker" style="color:{G}">Done when</div><div class="h2" style="font-size:36px;margin-top:12px">the model chooses correctly, and a stranger’s invoice looks like none</div></div>')
plain(bi, d, "challenge", body, rv("#ch-a", A(bi, "Add a third tool", 1.5)) + rv("#ch-c", A(bi, "Write the description first", 5)) + rv("#ch-b", A(bi, "You're done when", 12)))

bi, d = S("checkpoint")
log(bi, d, "checkpoint", "Git checkpoint · github.com/ui-mumtaz/angular-ai-engineer", [
    cmd("git checkout " + SMALL), ("ok", "cd lab/server && npm install"), ("ok", "npm run l10 -- runaway    # no key"), ("sel", "npm run l10 -- with       # your OpenAI key"), ("sel", "npm run l10 -- describe   # your OpenAI key")],
    ["You'll find the checkpoint", "You'll find the checkpoint", "Start with the command", "Then try the command", "and the command describe"], title="lab", w=1720)

bi, d = S("recap")
slide(bi, d, "recap", "Recap", [("1", "The model asks, your server decides", "", C), ("2", "The description is part of the prompt", "test it", V), ("3", "Every call gets a result", "an error is a result too", AM), ("4", "Who’s asking comes from your server", "", R), ("5", "Every loop needs an end", "", G)],
      ["The model asks", "The description is part", "Every call gets a", "Who's asking comes from", "And every loop needs"], colour=V)

bi, d = S("next")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="nx-k" style="color:{V}">Next · Lesson 11 · Module 4</div><div id="nx-h" class="h1" style="font-size:112px;margin-top:20px;line-height:1.1">Claude Tool Use</div>'
        f'<div id="nx-s" class="body" style="font-size:38px;margin-top:22px">same idea · different messages</div></div>')
plain(bi, d, "next", body, rv("#nx-k", 0.3) + flip("#nx-h", A(bi, "with Claude", 1.5)) + rv("#nx-s", A(bi, "The idea is the", 4)))

bi, d = S("brand-ending")
body, tw = brand_kit.ending_parts("brandout", {"preset": P, "seconds": d, "question": "Ask a question", "next_title": "Lesson 11: Claude Tool Use", "signoff": "See you in Lesson 11",
    "cues": {"like": A(bi, "a like", 2), "subscribe": A(bi, "subscribe to", 3), "comment": A(bi, "ask your questions", 4.5), "next": A(bi, "I'll see you", 6.5) - 0.15, "signoff": A(bi, "in lesson", 7.5) - 0.15}})
plain(bi, d, "brandout", body, tw)
