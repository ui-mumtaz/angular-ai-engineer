# Scenes for Lesson 3 "The OpenAI and Claude APIs: secure backend architecture and first integration".
# Runs: lab/runs/l03-* (2026-12-22, gpt-6-luna). Code: commit a471bfe (trimmed). Claude live API not called. Calculated or illustrative visuals say so.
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




SMALL = "a471bfe"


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


# ── cold open ─────────────────────────────────────────────────────────────────
bi, d = S("cold-key")
log(bi, d, "cold-key", "Real run · lab/runs/l03-run-badkey.txt · what the browser sees", [
    cmd("curl -s -i -X POST localhost:3112/api/answer -d {\"question\":\"…\"}"),
    ("err", "HTTP/1.1 502 Bad Gateway"),
    ("out", "x-request-id: 7afb3ec8"),
    ("out", "Content-Type: application/json; charset=utf-8"),
    ("out", ""),
    ("gold", '{"code":"failed","message":"The assistant could not answer.","retryable":false}')],
    ["I gave my backend", "A 502", None, None, None, "a short message"], title=LOG, stamp_text="NO KEY · NO VENDOR", stamp_phrase="No key, no provider", scol=G)

bi, d = S("cold-log")
body = (kick("One failure, two audiences", V) + '<div style="display:flex;flex-direction:column;gap:26px;margin-top:36px">'
        f'<div id="cl-a" class="panel" style="width:1640px;padding:26px 32px;border-color:{C}"><div class="h2" style="font-size:36px;color:{C}">Browser</div><div class="mono" style="font-size:32px;margin-top:12px">502 · "The assistant could not answer." · retryable: false</div></div>'
        f'<div id="cl-b" class="panel" style="width:1640px;padding:26px 32px;border-color:{AM}"><div class="h2" style="font-size:36px;color:{AM}">Server log</div><div style="display:flex;gap:18px;margin-top:16px">' +
        chip("cl-0", "kind=auth", R, 32) + chip("cl-1", "status=401", R, 32) + chip("cl-2", "provider_request_id=req_78ac…", AM, 32) + '</div></div></div>'
        '<div class="body" style="font-size:28px;margin-top:22px">real run · lab/runs/l03-server-badkey.log · ID shortened</div>')
plain(bi, d, "cold-log", body, rv("#cl-b", 0.4) + seq(bi, [("#cl-0", "Kind:"), ("#cl-1", "Status:"), ("#cl-2", "request ID"), ("#cl-a", "The same failure")], 2, 1.5))

# standard intro and ending: Tools/brand-kit
import sys; sys.dont_write_bytecode = True; sys.path.insert(0, r"C:\AI\AI Video Editor\Tools\brand-kit")
import brand_kit
P = "angular-ai-engineer"
bi, d = S("brand-intro")
body, tw = brand_kit.intro_parts("brandin", {"preset": P, "seconds": d, "series": "MODULE 1 · LESSON 3", "title": "The OpenAI and Claude APIs",
    "cues": {"channel": A(bi, "AI Learning Stack", 1), "host": 1.5, "title": A(bi, "to lesson 3", 2.6) - 0.15}})
plain(bi, d, "brandin", body, tw, fade_in=False)

bi, d = S("title")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="ti-k" style="color:{V}">Lesson 3 · Module 1 · AI Engineering Foundations</div>'
        f'<div id="ti-h" class="h1" style="font-size:112px;margin-top:22px;background:linear-gradient(90deg,#ffffff,#c7d2fe 55%,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent">The OpenAI and Claude APIs</div>'
        f'<div id="ti-s" class="h2" style="font-size:42px;color:#cbd5f5;margin-top:16px">secure backend architecture · first integration</div>'
        '<div style="display:flex;gap:20px;justify-content:center;margin-top:44px">' + chip("ti-n0", "two providers", C, 34) + chip("ti-n1", "one contract", G, 34) + '</div></div>')
tw = rv("#ti-k", 0.2) + "tl.fromTo('#ti-h', {opacity: 0, rotationX: -70, z: -300, transformPerspective: 1200}, {opacity: 1, rotationX: 0, z: 0, duration: 0.9, ease: 'expo.out', immediateRender: true}, 0.5);\n"
tw += rv("#ti-s", A(bi, "a secure backend", 5)) + seq(bi, [("#ti-n0", "both providers"), ("#ti-n1", "one contract")], 9, 1)
plain(bi, d, "title", body, tw, fade_in=False)

bi, d = S("objectives")
slide(bi, d, "objectives", "By the end of this lesson you can", [
    ("1", "Call the Responses API", "and read everything that comes back", C), ("2", "Hide two providers behind one interface", "", V),
    ("3", "Turn failures into something your app can act on", "", R), ("4", "Test it all", "no network, no key, no bill", G)],
    ["Make a first call", "Hide two different", "Turn every failure", "And test all"], colour=V)

# ── architecture ──────────────────────────────────────────────────────────────
bi, d = S("naive")
code(bi, d, "naive", "The tutorial version · a sketch, not our code", "naive.ts", [
    "const client = new OpenAI({ apiKey });",
    "const r = await client.responses.create({",
    "  model: 'gpt-6-luna', input: question,",
    "});",
    "return r.output_text;",
    "// cut off? slow? busy? key expired?"], "Create a client", marks=[(4, "return the text", HC), (5, "What if the answer", HR)], fs=38)

ARCH = [("Angular", "one endpoint", AR), ("Route", "checks input", C), ("Service", "what · how often", V), ("Adapter", "one vendor's language", G), ("Provider", "OpenAI or Claude", AM)]
bi, d = S("architecture")
body = kick("Every request takes the same path", C) + flow("ar", ARCH, 60, 296, 40) + (
    f'<div style="position:relative;height:150px;margin-top:40px;width:1640px"><div id="ar-k" style="position:absolute;left:960px;top:0;width:680px">{note("ar-kk", "🔑 the key lives here, and only here", AM, fs=32)}</div>'
    f'<div id="ar-w" style="position:absolute;left:0;top:0;width:700px">{note("ar-ww", "the browser never gets past the route", AR, fs=32)}</div></div>')
tw = flow_on("ar", bi, ["Angular talks", "A route checks", "A service decides", "An adapter speaks", "one provider's language"], 1, 2) + rv("#ar-w", A(bi, "only to your backend", 3)) + rv("#ar-k", A(bi, "And the key lives", 12))
plain(bi, d, "architecture", body, tw)

bi, d = S("layers-why")
body = kick("One reason to change each", V) + table("lw", ("what changed", "what you edit"), [
    ("a new endpoint", "the route"), ("a new product rule", "the service"), ("SDK version, renamed field", "the adapter"), ("Angular", "nothing: it never finds out")], (760, 860), cols=(G,), fs=34)
plain(bi, d, "layers-why", body, rv("#lw-h", 0.3) + seq(bi, [("#lw-0", "New endpoint?"), ("#lw-1", "New product rule?"), ("#lw-2", "New SDK version?"), ("#lw-3", "and your Angular app")], 2, 2))

# ── the call ──────────────────────────────────────────────────────────────────
CALL = ["const r = await this.client.responses.create({", "  model: this.model,", "  instructions: req.instructions,", "  input: req.input,", "  max_output_tokens: req.maxOutputTokens,", "  store: STORE, // false", "}, { signal });"]
KP = "lab/server/src/ai/openai.provider.ts · real code"
bi, d = S("first-call")
code(bi, d, "first-call", KP, "openai.provider.ts", CALL, "Let's start at the bottom",
     marks=[(1, "a model,", HC), (2, "some instructions", HV), (3, "the user's input", HV), (4, "a limit on the output", HG), (5, "a setting called store", HR)], fs=38)

big("field-model", "Field 1 · model", "A new model is a config change, not a code search.",
    [("from configuration", G, "comes from configuration"), ("never from the browser", R, "never from the browser"), ("never typed into the code", AM, "never typed into"), ("log which model answered", C, "log the name")], gold=("config", "change,"), first="Models change often")

bi, d = S("field-instructions")
body = (kick("Fields 2 and 3 · keep them apart", V) + '<div style="display:flex;gap:28px;margin-top:40px">'
        f'<div id="fi-a" class="panel" style="width:800px;padding:32px;border-color:{G}"><div class="mono" style="font-size:36px;color:{G}">instructions</div><div class="h2" style="font-size:38px;margin-top:16px">Yours</div><div class="body" style="font-size:32px;margin-top:8px">how the assistant should behave</div></div>'
        f'<div id="fi-b" class="panel" style="width:800px;padding:32px;border-color:{AM}"><div class="mono" style="font-size:36px;color:{AM}">input</div><div class="h2" style="font-size:38px;margin-top:16px">The customer\'s</div><div class="body" style="font-size:32px;margin-top:8px">untrusted text, never pasted into instructions</div></div></div>'
        f'<div id="fi-n" style="margin-top:36px">{note("fi-nn", "Not a perfect wall. The first one.", V, fs=36)}</div>')
plain(bi, d, "field-instructions", body, seq(bi, [("#fi-a", "Instructions are yours"), ("#fi-b", "Input is the customer's"), ("#fi-n", "It isn't a perfect")], 2, 3))

big("field-cap", "Field 4 · max_output_tokens", "A safety net, not a target.",
    [("covers hidden reasoning too", R, "including the reasoning"), ("1,000 tokens", C, "a thousand tokens"), ("for a 3-sentence answer", V, "three-sentence answer")], gold=("net,",), first="That's a safety net", kc=G)

bi, d = S("field-store")
trap2(bi, d, "field-store", "Field 5 · store", R, [("store left out: saved for later", "store: false"), ("Kept for at least 30 days (SDK docs)", "Not stored for later retrieval"), ("May contain customer details", "We never read the copies back anyway")],
      ["If you leave it out", "at least 30 days", "Our app never reads"])

big("store-honest", "Say exactly what you know", "store: false is not “nothing is kept”.",
    [("off: storage for retrieval", G, "It turns off storage"), ("separate: abuse-monitoring retention", AM, "abuse monitoring"), ("read the provider's data page", C, "read your provider's")], gold=("not",), kc=AM, first="It does not promise")

bi, d = S("response-anatomy")
body = (kick("What comes back", G) + '<div style="display:flex;flex-direction:column;gap:18px;margin-top:32px">' +
        "".join(f'<div id="ra-{i}" class="panel" style="width:1500px;padding:18px 28px;display:flex;gap:30px;align-items:center;border-color:{c}"><span class="mono" style="font-size:34px;color:{c};width:420px">{a}</span><span class="h2" style="font-size:34px">{b}</span></div>'
                for i, (a, b, c) in enumerate([("output_text", "the answer", "#cbd5f5"), ("status", "is it finished?", G), ("usage", "what you will pay for", AM), ("model", "who actually answered", C), ("_request_id", "what you quote to support", V)])) + '</div>')
plain(bi, d, "response-anatomy", body, seq(bi, [("#ra-0", "Not just text"), ("#ra-1", "You get a status"), ("#ra-2", "You get usage"), ("#ra-3", "You get the model"), ("#ra-4", "you get a request")], 1, 2))

bi, d = S("claude-call")
code(bi, d, "claude-call", "lab/server/src/ai/claude.provider.ts · real code · not run live", "claude.provider.ts", [
    "const m = await this.client.messages.create({", "  model: this.model,", "  system: req.instructions,", "  messages: [{ role: 'user', content: req.input }],", "  max_tokens: req.maxOutputTokens, // required", "}, { signal });"],
    "Here's the same call", marks=[(2, "a field called system", HV), (3, "a list of messages", HC), (4, "is called max_tokens", HR)], fs=38)

bi, d = S("differences")
body = kick("Same idea, different words", V) + table("df", ("", "OpenAI Responses", "Claude Messages"), [
    ("instructions", "instructions", "system"), ("answer", "output_text", "content[] → text blocks"), ("why it stopped", "status + reason", "stop_reason"), ("output limit", "max_output_tokens", "max_tokens (required)")], (380, 610, 640))
plain(bi, d, "differences", body, rv("#df-h", 0.3) + seq(bi, [("#df-0", "Put them side"), ("#df-1", "OpenAI gives you"), ("#df-2", "OpenAI reports"), ("#df-3", "Neither one")], 1, 3))

# ── contract ──────────────────────────────────────────────────────────────────
bi, d = S("contract")
code(bi, d, "contract", "lab/server/src/ai/contract.ts · real code, comments trimmed", "contract.ts", [
    "export interface TextRequest {", "  instructions: string;", "  input: string;", "  maxOutputTokens: number;", "}", "",
    "export interface TextResult {", "  text: string;", "  finish: Finish;", "  provider: ProviderName;", "  model: string;", "  usage?: Usage;", "  providerRequestId?: string;", "}"],
    "So we write down", marks=[(0, "A text request has", HC), (6, "A text result has", HV), (8, "one field called finish", HG)], fs=27)

bi, d = S("finish")
body = kick("type Finish", G) + '<div style="display:flex;gap:28px;margin-top:44px">'
for i, (n, s, c) in enumerate([("complete", "the model said everything it wanted to say", G), ("length", "it ran out of room", AM), ("blocked", "the provider refused or filtered it", R)]):
    body += f'<div id="fn-{i}" class="panel" style="width:530px;height:270px;padding:34px;border-color:{c}"><div class="mono" style="font-size:52px;font-weight:800;color:{c}">{n}</div><div class="h2" style="font-size:34px;margin-top:22px;line-height:1.3">{s}</div></div>'
body += f'</div><div id="fn-n" style="margin-top:40px">{note("fn-nn", "shared by backend, logs and Angular templates", V, fs=34)}</div>'
plain(bi, d, "finish", body, seq(bi, [("#fn-0", "Complete:"), ("#fn-1", "Length:"), ("#fn-2", "And blocked"), ("#fn-n", "Three words")], 2, 2))

bi, d = S("finish-map")
body = kick("Each adapter translates once", V) + table("fm", ("finish", "OpenAI", "Claude"), [
    ("length", "incomplete", "max_tokens · context exceeded"), ("blocked", "incomplete: content_filter", "refusal"), ("complete", "anything else", "anything else")], (300, 660, 680)) + f'<div id="fm-n" style="margin-top:34px">{note("fm-nn", "one place per provider", G, fs=34)}</div>'
plain(bi, d, "finish-map", body, rv("#fm-h", 0.3) + seq(bi, [("#fm-0", "For OpenAI"), ("#fm-1", "a content filter"), ("#fm-2", "For Claude"), ("#fm-n", "The translation is")], 2, 3))

big("small-contract", "Resist the third SDK", "Add a field when the product needs it.",
    [("not every vendor option", R, "every option"), ("small", G, "Keep that contract small"), ("one-provider features stay visible", AM, "make that visible")], gold=("needs",), kc=G, first="Add a field")

bi, d = S("select")
code(bi, d, "select", "lab/server/src/ai/select-provider.ts · real code", "select-provider.ts", [
    "export function selectProvider(config: AppConfig): AiProvider {", "  if (config.AI_PROVIDER === 'openai') {", "    return new OpenAiProvider(config.OPENAI_MODEL, config.OPENAI_API_KEY!.reveal());", "  }", "  return config.ANTHROPIC_API_KEY",
    "    ? new ClaudeProvider(config.ANTHROPIC_MODEL, config.ANTHROPIC_API_KEY.reveal())", "    : new MockClaudeProvider(MOCK_TRIAGE);", "}"],
    "One function decides", marks=[(1, "If the provider is OpenAI", HC), (4, "If it's Claude", HV), (2, "where a key is revealed", HR), (5, "where a key is revealed", HR)], fs=31)

big("config-check", "Missing key?", "Fail at startup, not at the first customer.",
    [("OpenAI, no key: won't start", R, "the server doesn't start"), ("names the variable, never the value", G, "names the missing variable"), ("Claude, no key: labelled mock", AM, "With Claude selected")], gold=("startup,",), kc=AM, first="It checks its configuration")

big("why-not-browser", "Who picks the model?", "The browser belongs to the user.",
    [("so does everything it sends", AM, "so does everything"), ("someone names the most expensive model", R, "someone will name"), ("on your bill", R, "on your bill")], gold=("user.",), kc=AR, first="But the browser belongs")

bi, d = S("sdk-browser")
log(bi, d, "sdk-browser", "From the installed SDK source · openai 7.80.0 (message shortened)", [
    ("err", "It looks like you're running in a browser-like environment."), ("out", "This is disabled by default, as it risks exposing your"), ("out", "secret API credentials to attackers."), ("out", ""), ("gold", "new OpenAI({ apiKey, dangerouslyAllowBrowser: true })")],
    ["it throws an error", None, None, None, "unless you set"], title="OpenAIError", stamp_text="DON'T", stamp_phrase="that's not a feature", scol=R)

bi, d = S("strict")
log(bi, d, "strict", "Real run · lab/runs/l03-run-http.txt + server log", [
    cmd('curl … -d {"question":"Hi","model":"gpt-6.3-astra"}'), ("err", '{"code":"invalid","message":"Body must be { question: string }",'), ("err", ' "retryable":false} [400]'), ("out", ""), ("gold", "[http] id=c4667f06 POST /api/answer status=400 ms=8")],
    ["I sent it a request", "It answered 400", None, None, "8 milliseconds"], title=LOG, stamp_text="PROVIDER NOT CALLED", stamp_phrase="the provider was never", scol=G)

# ── real run ──────────────────────────────────────────────────────────────────
bi, d = S("run-answer")
log(bi, d, "run-answer", "Real run · lab/runs/l03-run-answer.txt", [
    cmd("npm run l03 -- answer"), ("ok", "provider=openai model=gpt-6-luna finish=complete attempts=1"), ("warn", 'usage={"inputTokens":39,"outputTokens":119} providerRequestId=present'),
    ("out", "text: Open your account’s **Billing** or **Invoices** section, then find last"), ("out", "month’s invoice and select **Download** (often available as a PDF). If you"), ("out", "don’t see it, check that you’re signed in as an account owner or billing admin.")],
    ["Time for the real", "The answer came back", "39 tokens in", "A good, short", None, None], title=LOG)

big("run-answer-honest", "Correct integration, ungrounded content", "The model has never seen this product.",
    [("a settings page", C, "a settings page"), ("a billing page", C, "a billing page"), ("a download button", C, "a download button"), ("polite guesses", R, "It's guessing"), ("retrieval comes later", G, "retrieval comes later")], gold=("never",), kc=R, first="The model has never")

bi, d = S("http-view")
log(bi, d, "http-view", "Real run · lab/runs/l03-run-http.txt · text shortened", [
    ("ok", "HTTP/1.1 200 OK"), ("gold", "x-request-id: 84bf32d6"), ("out", ""), ("out", '{"text":"Go to **Settings → Billing → Invoices**, find last month’s'), ("out", ' invoice, and select **Download PDF**. …","finish":"complete"}'), ("out", ""), ("sel", "# server log only: model, token counts, provider request ID")],
    ["This is what the browser", "Our own request ID", None, "The text,", None, None, "stay in the server log"], title=LOG)

# ── errors ────────────────────────────────────────────────────────────────────
bi, d = S("errors-many")
names = ["AuthenticationError", "PermissionDeniedError", "RateLimitError", "BadRequestError", "NotFoundError", "ConflictError", "UnprocessableEntityError", "InternalServerError", "APIConnectionError", "APIConnectionTimeoutError", "APIUserAbortError"]
body = kick("Error classes in the SDKs (both export these)", R) + '<div style="display:flex;flex-wrap:wrap;gap:18px;margin-top:36px;width:1660px">' + "".join(f'<span class="panel mono" id="em-{i}" style="padding:16px 24px;font-size:32px;border-color:{R};color:#ffb3c0">{n}</span>' for i, n in enumerate(names)) + f'</div><div id="em-n" style="margin-top:40px">{note("em-nn", "none of them belongs in a route", AM, fs=36)}</div>'
t = A(bi, "Failure.", 3)
plain(bi, d, "errors-many", body, "".join(flip(f"#em-{i}", t + 0.9 * i) for i in range(len(names))) + rv("#em-n", A(bi, "and your routes", 15)))

KINDS = [("auth", R), ("rate_limit", AM), ("timeout", AM), ("bad_request", R), ("unavailable", C), ("aborted", V), ("bad_output", V)]
bi, d = S("error-vocab")
body = kick("ProviderErrorKind · our words", V) + '<div style="display:flex;flex-wrap:wrap;gap:24px;margin-top:44px;width:1640px">' + "".join(f'<div class="panel" id="ev-{i}" style="padding:28px 36px;border-color:{c}"><span class="mono" style="font-size:46px;font-weight:800;color:{c}">{n}</span></div>' for i, (n, c) in enumerate(KINDS)) + '</div>'
plain(bi, d, "error-vocab", body, "".join(flip(f"#ev-{i}", A(bi, p, 4 + i)) for i, p in enumerate(["Auth.", "Rate limit.", "Timeout.", "Bad request.", "Unavailable.", "Aborted.", "for output we can't"])))

bi, d = S("error-map")
code(bi, d, "error-map", "lab/server/src/ai/provider-error.ts · real code, trimmed", "provider-error.ts", [
    "if (name === 'APIUserAbortError') return make('aborted');", "if (name === 'APIConnectionTimeoutError' || status === 408)", "  return make('timeout');", "if (status === 401 || status === 403) return make('auth');", "if (status === 429) return make('rate_limit');",
    "if (status !== undefined && status >= 400 && status < 500)", "  return make('bad_request');", "return make('unavailable');"],
    "The mapping is short", marks=[(0, "the same names for timeouts", HV), (1, "the same names for timeouts", HV), (3, "401 and 403", HR), (4, "429 means", HC), (5, "Any other four hundred", HC), (7, "Everything else is", HG)], fs=34)

bi, d = S("error-no-message")
trap2(bi, d, "error-no-message", "A deliberate omission", R, [("Copy the vendor's message", "kind + status + request ID"), ("It can repeat part of your input", "Enough to find the problem"), ("…or part of your key", "None of them is a secret")],
      ["We don't copy", "repeat part of your input", "even part of your key"])

bi, d = S("error-http")
body = kick("What the browser hears · toHttp()", C) + table("eh", ("our kind", "HTTP", "message"), [
    ("rate_limit", "503 · retryable", "busy, try again shortly"), ("timeout", "504 · retryable", "took too long, try again"), ("unavailable", "502 · retryable", "unavailable, try again"), ("auth · bad_request", "502 · not retryable", "could not answer")], (420, 560, 640), cols=(C, V))
plain(bi, d, "error-http", body, rv("#eh-h", 0.3) + seq(bi, [("#eh-0", "Busy,"), ("#eh-1", "timed out"), ("#eh-2", "or unavailable"), ("#eh-3", "But a wrong key")], 2, 1.5))

bi, d = S("why-not-401")
body = (kick("Never forward a provider's status blindly", AR) + '<div style="margin-top:40px">' + flow("wn", [("Provider", "401: bad key", AM), ("Your API", "forwards 401", R), ("Interceptor", "“not signed in”", AR), ("Login page", "user kicked out", R)], 0, 350, 60) + '</div>' +
        f'<div id="wn-n" style="margin-top:44px">{note("wn-nn", "Send 502: the session is fine, the server’s key is not", G, fs=36)}</div>')
plain(bi, d, "why-not-401", body, flow_on("wn", bi, ["and not the original", "in your Angular app", "An interceptor", "the login page"], 1, 2) + rv("#wn-n", A(bi, "The user's session", 10)))

# ── retries and time ──────────────────────────────────────────────────────────
bi, d = S("retries-sdk")
body = (kick("Built into both SDKs · read from the source", G) + '<div style="display:flex;gap:24px;margin-top:40px">' + card("rs-0", "2 retries", "by default", G, 380) + card("rs-1", "≈ 0.5 s, then ≈ 1 s", "backoff with jitter", C, 560) + card("rs-2", "Retry-After", "the header is respected", V, 560) + '</div>'
        '<div style="display:flex;gap:18px;margin-top:34px">' + "".join(chip(f"rs-c{i}", t, AM, 32) for i, t in enumerate(["connection errors", "408 · 409 · 429", "5xx"])) + '</div>'
        f'<div id="rs-n" style="margin-top:38px">{note("rs-nn", "your loop × their loop: 3 × 3 = 9 calls", R, fs=36)}</div>')
plain(bi, d, "retries-sdk", body, seq(bi, [("#rs-0", "twice by default"), ("#rs-c0", "on connection problems"), ("#rs-c1", "rate limits and"), ("#rs-c2", "server errors"), ("#rs-1", "They wait about"), ("#rs-2", "they respect"), ("#rs-n", "You'd multiply")], 2, 1.5))

bi, d = S("retry-safe")
trap2(bi, d, "retry-safe", "Is it safe to retry?", G, [("Later: issue a refund", "Today: generate text"), ("A retry could refund twice", "Worst case: you pay twice"), ("Needs duplicate protection", "Nothing in your system changes")],
      ["Generating text changes", "the worst case is", "you'll need protection"])

big("timeout-trap", "The timeout trap", "The timeout applies to each attempt.",
    [("SDK default: 10 minutes", R, "ten minutes"), ("ours: 30 seconds", C, "We use 30 seconds"), ("“the user waits 30 s at most”", R, "And they believe")], gold=("each", "attempt."), kc=R, first="The timeout applies")

PX = 15  # px per second


def tl_row(pid, y, segs, label):
    h = f'<div class="h2" style="position:absolute;left:0;top:{y + 18}px;font-size:32px">{label}</div>'
    for i, (a, b, t, c) in enumerate(segs):
        h += f'<div id="{pid}-{i}" style="position:absolute;left:{240 + a * PX}px;top:{y}px;width:{(b - a) * PX - 6}px;height:74px;border-radius:14px;background:linear-gradient(160deg,{c}88,{c}33);border:2px solid {c};display:flex;align-items:center;justify-content:center;transform-origin:0% 50%"><span class="h2" style="font-size:30px;white-space:nowrap">{t}</span></div>'
    return h


def axis(y):
    return "".join(f'<div style="position:absolute;left:{240 + s * PX}px;top:{y}px;font-size:28px;color:#a9b4d8;transform:translateX(-50%)">{s} s</div>' for s in (0, 30, 60, 90))


bi, d = S("timeout-math")
body = (kick("Worst case with a 30-second timeout (calculated)", R) + '<div style="position:relative;width:1660px;height:170px;margin-top:44px">' +
        tl_row("tm", 0, [(0, 30, "attempt 1 · 30 s", C), (30.5, 60.5, "retry · 30 s", AM), (61.5, 91.5, "retry · 30 s", R)], "user waits") + axis(100) + '</div>'
        f'<div id="tm-n" style="margin-top:26px">{note("tm-nn", "30 + 0.5 + 30 + 1 + 30 ≈ 91 seconds of spinner", R, fs=38)}</div><div id="tm-t" class="panel" style="margin-top:28px;width:1500px;padding:22px 28px;border-color:{G}"><span class="mono" style="font-size:32px;color:{G}">✔ a timeout is per attempt: two retries mean three waits</span></div>')
plain(bi, d, "timeout-math", body, rv("#tm-0", A(bi, "30 seconds,", 1)) + grow("#tm-0", A(bi, "30 seconds,", 1)) + rv("#tm-1", A(bi, "then a retry", 3)) + grow("#tm-1", A(bi, "then a retry", 3)) + rv("#tm-2", A(bi, "then another", 4)) + grow("#tm-2", A(bi, "then another", 4)) + rv("#tm-n", A(bi, "More than 90", 7)) + rv("#tm-t", A(bi, "I tested it", 10)))

bi, d = S("deadline")
code(bi, d, "deadline", "lab/server/src/answer/answer.service.ts · real code, trimmed", "answer.service.ts", [
    "const deadline = AbortSignal.timeout(deadlineMs); // 45_000", "const ask = (cap: number) => provider.generateText(", "  { instructions, input, maxOutputTokens: cap }, deadline);", "try {", "  const first = await ask(maxOutputTokens);", "  // …maybe a second attempt, same deadline", "} catch (err) {",
    "  if (deadline.aborted) throw new ProviderError('timeout', provider.name);", "  throw err;", "}"],
    "The fix is one", marks=[(0, "We create an abort", HG), (2, "the same signal", HC), (5, "our own second attempt", HV), (7, "the caller gets a timeout", HR)], fs=32)

big("cancel", "One signal, two jobs", "The user left. Stop the call.",
    [("deadline passed", AM, "covers both a deadline"), ("user closed the chat", C, "If a user closes"), ("server aborts the provider call", R, "aborts its call"), ("every adapter accepts a signal", G, "So accept a signal")], gold=("Stop",), kc=C, first="aborts its call")

bi, d = S("run-timeout")
log(bi, d, "run-timeout", "Real run · lab/runs/l03-run-timeout.txt · timeout forced to 50 ms", [
    cmd("npm run l03 -- timeout"), ("err", "caught: openai: timeout kind=timeout"), ("out", 'browser sees: {"status":504,"body":{"code":"timeout",'), ("out", '  "message":"The assistant took too long. Please try again.",'), ("ok", '  "retryable":true}}')],
    ["Here's a real timeout", "The adapter reports", "And the browser would", None, "retryable set to true"], title=LOG)

# ── empty answer guard ────────────────────────────────────────────────────────
bi, d = S("guard")
code(bi, d, "guard", "lab/server/src/answer/answer.service.ts · real code", "answer.service.ts", [
    "const first = await ask(maxOutputTokens);", "if (first.finish !== 'length' || first.text.trim() !== '')", "  return { ...first, attempts: 1 };", "", "// Empty and truncated: the cap went on reasoning.", "// One retry with more room, never a loop.", "const second = await ask(maxOutputTokens * 4);"],
    "Now let's keep", marks=[(1, "If the finish is length", HC), (6, "four times the room", HG), (5, "Not in a loop", HR), (2, "If the text is only", HV)], fs=36)

bi, d = S("run-retry")
log(bi, d, "run-retry", "Real run · lab/runs/l03-run-retry.txt · first cap 24, second cap 96", [
    cmd("npm run l03 -- retry"), ("warn", "provider=openai model=gpt-6-luna finish=length attempts=2"), ("out", 'usage={"inputTokens":78,"outputTokens":120} providerRequestId=present'), ("out", "text: Go to **Settings → Billing (or Plan & billing) → Invoices**. Find last"), ("err", "month’s invoice and select **Download PDF**; if it isn’t listed"), ("out", ""), ("out", "")],
    ["I forced it", "two attempts", "The first attempt", "The second had 96", "stops in the middle", None, None], title=LOG, stamp_text="CUT OFF · AND SAYS SO", stamp_phrase="it still told the truth", scol=AM)

bi, d = S("usage-bug")
body = (kick("A bug this run caught in my code", R) + '<div style="margin-top:44px;display:flex;align-items:center;gap:20px">'
        f'<span class="h2" style="width:300px;font-size:34px">first version</span><div id="ub-0" style="width:960px;height:96px;border-radius:14px;background:linear-gradient(160deg,{R}88,{R}33);border:2px solid {R};display:flex;align-items:center;justify-content:center"><span class="h2" style="font-size:36px">96 reported</span></div></div>'
        '<div style="margin-top:28px;display:flex;align-items:center;gap:20px">'
        f'<span class="h2" style="width:300px;font-size:34px">really billed</span><div id="ub-1" style="width:240px;height:96px;border-radius:14px;background:linear-gradient(160deg,{AM}88,{AM}33);border:2px solid {AM};display:flex;align-items:center;justify-content:center"><span class="h2" style="font-size:32px">24 empty</span></div>'
        f'<div id="ub-2" style="width:960px;height:96px;border-radius:14px;background:linear-gradient(160deg,{G}88,{G}33);border:2px solid {G};display:flex;align-items:center;justify-content:center"><span class="h2" style="font-size:36px">96 · total 120</span></div></div>'
        f'<div id="ub-n" style="margin-top:44px">{note("ub-nn", "usage: add(first.usage, second.usage)", G, fs=38)}</div>')
plain(bi, d, "usage-bug", body, rv("#ub-0", A(bi, "My first version", 2)) + rv("#ub-2", A(bi, "But we paid", 5)) + rv("#ub-1", A(bi, "the empty attempt", 6)) + glow("#ub-1", A(bi, "was billed too", 7), AM) + rv("#ub-n", A(bi, "add up the usage", 9)))

bi, d = S("log-line")
log(bi, d, "log-line", "Real run · lab/runs/l03-server-ok.log · provider ID shortened", [
    ("ok", "[answer] provider=openai finish=complete in=38 out=117 attempts=1"), ("gold", "         provider_request_id=req_23fc…"), ("out", ""), ("err", "# never logged: the question, the answer, the key")],
    ["Provider, finish", "the provider's request ID", None, "It never contains"], title="server log")

# ── testing ───────────────────────────────────────────────────────────────────
bi, d = S("testing")
trap2(bi, d, "testing", "Where do you cut?", G, [("Mock your own adapter", "Keep the real adapter"), ("The riskiest code is never tested", "Keep the real SDK"), ("Green tests, broken app", "Replace only the network")],
      ["Many people mock", "is never tested", "replace only the network"])

bi, d = S("fake-fetch")
code(bi, d, "fake-fetch", "lab/server/src/ai/adapters.test.ts · real code, trimmed", "adapters.test.ts", [
    "const f = (async (url, init) => {", "  seen.push({ url: String(url), body: JSON.parse(init.body) });", "  return new Response(JSON.stringify(body), { status, headers });", "}) as typeof fetch;", "", "new OpenAiProvider('gpt-6-luna', FAKE, { fetch: f, maxRetries: 0 });", "new ClaudeProvider('claude-haiku-5-5', FAKE, { fetch: f, maxRetries: 0 });"],
    "Both SDKs accept", marks=[(1, "records the request", HC), (2, "returns a response", HG), (5, "Everything in between", HV), (6, "Everything in between", HV)], fs=33)

bi, d = S("contract-tests")
code(bi, d, "contract-tests", "lab/server/src/ai/adapters.test.ts · shape of the suite", "adapters.test.ts", [
    "for (const v of [openai, claude]) {", "  test('a finished answer has the same shape')", "  test('running out of output tokens is finish=length')", "  test('401 → auth, 429 → rate_limit, never carries the key')", "}"],
    "And because both", marks=[(0, "they share the same tests", HV), (1, "A finished answer has", HG), (2, "A cut-off answer", HC), (3, "A 401 becomes", HR)], fs=38)

bi, d = S("run-tests")
rows = [cmd("npx tsx --test --test-reporter=spec")] + [("ok", "✔ " + t) for t in ["openai: a finished answer has the same shape as every other provider", "claude: a finished answer has the same shape as every other provider", "openai: running out of output tokens is finish=length, not an exception", "claude: running out of output tokens is finish=length, not an exception",
        "one deadline covers every attempt, for both providers", "an empty truncated answer is retried once with a higher cap, and only once", "the browser never learns that our key is wrong"]] + [("out", "… 23 more, all ✔"), ("gold", "ℹ tests 30 · pass 30 · fail 0")]
log(bi, d, "run-tests", "Real run · lab/runs/l03-run1-tests.txt (summarised)", rows, ["30 tests", None, None, None, None, None, None, None, "12 of them", None], title=LOG, w=1720)

bi, d = S("claude-honest")
trap2(bi, d, "claude-honest", "What the Claude tests prove", AM, [("Live Claude behaviour: not tested here", "The adapter sends the right request"), ("No Anthropic key in this lab yet", "It reads a documented response correctly"), ("Mock output is not Claude output", "Without a key: a mock that says so")],
      ["Our adapter sends", "it reads a documented", "the app uses a mock"])

bi, d = S("run-mock")
log(bi, d, "run-mock", "Real run · lab/runs/l03-run-mock.txt", [
    cmd("AI_PROVIDER=claude npm run l03 -- answer"), ("warn", "provider=claude-mock model=mock (no Anthropic key) finish=complete attempts=1"), ("out", "usage=undefined providerRequestId=-"), ("out", "text: [mock Claude] Same contract, different adapter.")],
    ["One environment variable", "The provider says", "there's no usage", "A mock should never"], title=LOG, stamp_text="LABELLED MOCK", stamp_phrase="pass for the real", scol=AM, w=1720)

bi, d = S("angular")
code(bi, d, "angular", "lab/client/src/app/app.ts · real code, reformatted", "app.ts", [
    "else if (e.type === 'done') this.meta.set(", "  (e.finish === 'length'", "    ? 'Cut off: the answer hit its length limit. '", "    : e.finish === 'blocked'", "      ? 'The provider blocked this answer. '", "      : '') + …);"],
    "What changes in Angular", marks=[(0, "The done event", HC), (2, "the answer was cut off", HV), (4, "If it's blocked", HR)], fs=38)

bi, d = S("mistakes")
trap2(bi, d, "mistakes", "Common mistakes", AM, [("Raw provider error in the browser", "Map it, then send the safe part"), ("Your loop around the SDK's loop", "Let one layer retry"), ("A per-attempt timeout as a deadline", "One signal across all attempts"), ("HTTP 200 means finished", "Check finish")],
      ["Returning the provider's", "Wrapping your own", "Setting a timeout", "And treating every"])

bi, d = S("interview-1")
qa(bi, d, "interview-1", [("How would you support two model providers?", "A contract in the application's terms, one adapter each, selection from config, the same contract tests for both. The hard part is mapping finish reasons and errors.", "One: how would", "Define a contract")])
bi, d = S("interview-2")
qa(bi, d, "interview-2", [("The timeout is 30 seconds, but users wait much longer. Why?", "It applies per attempt, and the SDK retries. Add one deadline across all attempts.", "Two: your timeout", "The timeout is per"),
                          ("The provider returns 401. What does the browser get?", "A generic, non-retryable failure. It's our key, not the user's session.", "Three: the provider", "A generic failure")])

bi, d = S("challenge")
body = (kick("Your challenge", AM) + f'<div id="ch-a" class="panel" style="margin-top:24px;padding:28px 34px;border-color:{AM};width:1600px"><div class="h2" style="font-size:42px">Pass the provider\'s wait time through to the browser</div><div class="body" style="font-size:32px;margin-top:12px">an optional <span class="mono" style="color:{AM}">retryAfterS</span> on ProviderError → a Retry-After header</div></div>'
        f'<div id="ch-b" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{G};width:1600px"><div class="kicker" style="color:{G}">Done when</div><div class="h2" style="font-size:36px;margin-top:12px">a test shows it arriving for both providers, with no vendor type in the route</div></div>')
plain(bi, d, "challenge", body, rv("#ch-a", A(bi, "Pass that number", 4)) + rv("#ch-b", A(bi, "You're done when", 10)))

bi, d = S("checkpoint")
log(bi, d, "checkpoint", "Git checkpoint · github.com/ui-mumtaz/angular-ai-engineer", [
    cmd("git checkout " + SMALL), ("gold", "Lesson 3 lab: both providers behind one contract"), ("out", "src/ai/contract.ts · provider-error.ts · adapters.test.ts"), ("out", "src/answer/answer.service.ts"), ("ok", "npm run l03 -- answer | retry | timeout")],
    ["The checkpoint is", "together with every", None, None, "Try the answer"], title="lab/server", w=1720)

bi, d = S("recap")
slide(bi, d, "recap", "Recap", [("1", "Key and model choice stay on the server", "", AR), ("2", "One contract, one adapter per provider", "", C), ("3", "finish: is this really an answer?", "", G),
      ("4", "One error vocabulary", "the browser hears only the safe part", V), ("5", "One deadline, every attempt", "", AM), ("6", "Real SDK, fake network", "", G)],
      ["The key and the choice", "One contract", "Finish tells you", "Errors get one", "One deadline covers", "And you test"], colour=V)

bi, d = S("next")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="nx-k" style="color:{V}">Next · Lesson 4</div><div id="nx-h" class="h1" style="font-size:88px;margin-top:20px;line-height:1.1">Prompts and<br>context engineering</div>'
        f'<div id="nx-s" class="body" style="font-size:38px;margin-top:22px">prompts as code: versioned and tested</div></div>')
plain(bi, d, "next", body, rv("#nx-k", 0.3) + flip("#nx-h", A(bi, "system prompts", 2)) + rv("#nx-s", A(bi, "treating them as code", 6)))

bi, d = S("brand-ending")
body, tw = brand_kit.ending_parts("brandout", {"preset": P, "seconds": d, "question": "Ask a question", "next_title": "Lesson 4: Prompts and Context", "signoff": "See you in Lesson 4",
    "cues": {"like": A(bi, "a like", 2), "subscribe": A(bi, "subscribe to", 3), "comment": A(bi, "ask your questions", 4.5), "next": A(bi, "I'll see you", 6.5) - 0.15, "signoff": A(bi, "in lesson", 7.5) - 0.15}})
plain(bi, d, "brandout", body, tw)
