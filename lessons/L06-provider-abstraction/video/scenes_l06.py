# Scenes for Lesson 6 "Provider abstraction: one interface, two providers".
# Runs: lab/runs/l06-* (2026-12-23). Code: commit 4d5149b (trimmed). Claude live API not called: real SDK, fake network. Illustrative visuals say so.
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




SMALL = "4d5149b"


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
WRONG = '→ billing · “duplicate charge” · refund requested   [200]'
bi, d = S("cold-switch")
log(bi, d, "cold-switch", "Real run · lab/runs/l06-run-before-mock.txt (shortened) · code ee9ccb4", [
    cmd("AI_PROVIDER=claude npm start"), ("sel", "The export button does nothing since this morning."), ("err", WRONG), ("sel", "Please delete my account."), ("err", WRONG), ("sel", "Do you have an API?"), ("err", WRONG)],
    ["I changed one word", "An export button", "this customer was charged", "A customer who wants", "this customer was charged", "And a simple question", "this customer was charged"], title=GB, stamp_text="3 OF 3 WRONG", stamp_phrase="and wants a refund", scol=R)

big("cold-why", "What the monitoring saw", "It was easy. It just wasn't safe.",
    [("no error", G, "No error"), ("no crash", G, "no crash"), ("status 200", G, "and a green status")], gold=("safe.",), kc=R, first="And it was easy", foot=("Today, we fix that", C, "Today, we fix"))

# standard intro and ending: Tools/brand-kit
import sys; sys.dont_write_bytecode = True; sys.path.insert(0, r"C:\AI\AI Video Editor\Tools\brand-kit")
import brand_kit
P = "angular-ai-engineer"
bi, d = S("brand-intro")
body, tw = brand_kit.intro_parts("brandin", {"preset": P, "seconds": d, "series": "MODULE 2 · LESSON 6", "title": "One Interface, Two Providers",
    "cues": {"channel": A(bi, "AI Learning Stack", 1), "host": 1.5, "title": A(bi, "to lesson 6", 2.6) - 0.15}})
plain(bi, d, "brandin", body, tw, fade_in=False)

bi, d = S("title")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="ti-k" style="color:{V}">Lesson 6 · Module 2 · Prompt Engineering and Structured AI</div>'
        f'<div id="ti-h" class="h1" style="font-size:120px;margin-top:22px;background:linear-gradient(90deg,#ffffff,#c7d2fe 55%,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent">Provider Abstraction</div>'
        f'<div id="ti-s" class="h2" style="font-size:42px;color:#cbd5f5;margin-top:16px">one interface · two providers</div>'
        '<div style="display:flex;gap:20px;justify-content:center;margin-top:44px">' + chip("ti-n0", "a decision", G, 34) + chip("ti-n1", "not a rewrite", C, 34) + chip("ti-n2", "not a surprise", AM, 34) + '</div></div>')
tw = rv("#ti-k", 0.2) + "tl.fromTo('#ti-h', {opacity: 0, rotationX: -70, z: -300, transformPerspective: 1200}, {opacity: 1, rotationX: 0, z: 0, duration: 0.9, ease: 'expo.out', immediateRender: true}, 0.5);\n"
tw += rv("#ti-s", A(bi, "one interface", 1.5)) + rv("#ti-n0", A(bi, "a decision", 6)) + rv("#ti-n1", A(bi, "and not a rewrite", 7)) + rv("#ti-n2", A(bi, "and not a surprise", 8))
plain(bi, d, "title", body, tw, fade_in=False)

bi, d = S("objectives")
slide(bi, d, "objectives", "By the end of this lesson you can", [
    ("1", "Hide two APIs behind one contract", "", C), ("2", "Translate what really differs", "", AM),
    ("3", "Prove it with one set of tests", "both keep the same promises", G), ("4", "Add a backup provider", "that stays quiet when it shouldn't help", V)],
    ["Hide two different", "Translate the places", "Prove with one", "And add a backup"], colour=V)

# ── the silent mock ───────────────────────────────────────────────────────────
bi, d = S("what-happened")
body = (kick("What my old rule did", R) + '<div style="margin-top:44px">' + flow("wh", [("no Claude key", "in server/.env", AM), ("use the mock", "a helpful rule", C), ("sample answer", "for every ticket", R)], 0, 460, 60) + '</div>'
        f'<div id="wh-n" style="margin-top:44px">{note("wh-nn", "missing key → made-up answers", R, fs=42)}</div>')
plain(bi, d, "what-happened", body, flow_on("wh", bi, ["I had no key", "if the key is missing", "always returns the same"], 2, 4) + rv("#wh-n", A(bi, "it means that a missing", 18)))

bi, d = S("mock-word")
log(bi, d, "mock-word", "Real run · lab/runs/l06-run-before-mock.txt · l06-before-server.log (shortened)", [
    ("gold", '"summary": "[mock] Customer reports a duplicate charge."'), ("gold", "provider=claude-mock  model=mock (no Anthropic key)"), ("out", ""), ("err", '"category": "billing"   ← what our code reads')],
    ["The summary started", "and one line in", None, "And the code that uses"], title="the hints", stamp_text="A HINT ISN'T A SAFEGUARD", stamp_phrase="A hint isn't", scol=AM)

bi, d = S("fix-mock")
log(bi, d, "fix-mock", "Real run · lab/runs/l06-run-config.txt", [
    ("gold", "# the mock, only by name: AI_PROVIDER=claude-mock"), ("out", ""), cmd("AI_PROVIDER=claude npm start"), ("err", "Invalid server configuration:"), ("err", "  - ANTHROPIC_API_KEY: required when AI_PROVIDER=claude (put it in server/.env)"), ("out", "exit 1")],
    ["The mock is now", None, "If you ask for the real", "the server doesn't start", "It tells you which", "Failing at the start"], title=GB, stamp_text="FAILS AT THE START", stamp_phrase="Failing quietly is", scol=G)

# ── why a contract ────────────────────────────────────────────────────────────
bi, d = S("why-abstract")
slide(bi, d, "why-abstract", "Why two providers?", [("1", "One of them can be down", "the support desk still has to work", R), ("2", "Models and prices change", "another one may suit you better", AM), ("3", "Some contracts name the provider", "", C)],
      ["One of them can", "Models and prices", "And some customers"], colour=V)

bi, d = S("without")
trap2(bi, d, "without", "Without a plan · an example, not our code", R, [("one SDK, imported in 12 files", "one adapter file"), ("vendor error classes in the routes", "our own error words"), ("vendor field names in the database", "our own field names"), ("vendor field names in Angular", "our own types")],
      ["The import of one", "Its error classes", "Its field names are", "and even in your"])

bi, d = S("contract")
code(bi, d, "contract", "lab/server/src/ai/contract.ts · real code, trimmed", "contract.ts", [
    "export interface AiProvider {", "  readonly name: ProviderName;", "  readonly model: string;", "  generateText(req, signal?): Promise<TextResult>;", "  generateStructured(req, signal?): Promise<StructuredResult<T>>;", "  streamText(instructions, messages, signal?): AsyncIterable<StreamEvent>;", "}"],
    "Our answer is one", marks=[(3, "generate text", HC), (4, "generate structured", HG), (5, "and stream text", HV)], fs=35)

bi, d = S("whose-words")
body = kick("Whose words are in the contract?", V) + table("ww", ("our word", "OpenAI", "Claude"), [
    ("finish", "status + incomplete_details", "stop_reason"), ("maxOutputTokens", "max_output_tokens", "max_tokens")], (440, 610, 560), fs=34) + f'<div id="ww-n" style="margin-top:40px">{note("ww-nn", "copied names = your first provider, with an extra file", AM, fs=38)}</div>'
plain(bi, d, "whose-words", body, rv("#ww-h", 0.4) + seq(bi, [("#ww-0", "We say finish"), ("#ww-1", "We say max output"), ("#ww-n", "If you simply copy")], 3, 4))

# ── the differences ───────────────────────────────────────────────────────────
bi, d = S("requests")
body = kick("Real run · lab/runs/l06-run-requests.txt · one call in our app", C) + table("rq", ("our app", "OpenAI Responses", "Claude Messages"), [
    ("address", "POST /v1/responses", "POST /v1/messages"), ("instructions", '"instructions": "Be brief."', '"system": "Be brief."'), ("input", '"input": "Hi"', '"messages": [{ role, content }]'), ("limit", '"max_output_tokens": 100', '"max_tokens": 100  (required)')], (330, 640, 640), fs=33)
plain(bi, d, "requests", body, rv("#rq-h", 0.4) + seq(bi, [("#rq-0", "This is one call"), ("#rq-1", "OpenAI gets instructions"), ("#rq-2", "and a list of messages"), ("#rq-3", "The limit is called")], 2, 4))

bi, d = S("store")
code(bi, d, "store", "lab/server/src/ai/openai.provider.ts · real code, trimmed", "openai.provider.ts", [
    "this.client.responses.create({", "  model, instructions, input,", "  max_output_tokens: req.maxOutputTokens,", "  store: false,   // the default is true", "})"],
    "There's one more line", marks=[(3, "If you leave it", HR), (3, "so we say no", HG)], fs=42)

bi, d = S("answers")
code(bi, d, "answers", "lab/server/src/ai · real code from both adapters, trimmed", "openai.provider.ts · claude.provider.ts", [
    "// OpenAI: one field", "text: r.output_text", "", "// Claude: a list of content blocks", "text: m.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')"],
    "Then the answer comes", marks=[(1, "called output text", HC), (4, "keeps the text blocks", HV)], fs=33)

bi, d = S("usage-trap")
body = (kick("“input_tokens” · from both SDKs’ own type comments · sizes are an example", AM) + '<div style="display:flex;flex-direction:column;gap:44px;margin-top:44px">'
        + "".join(f'<div id="ut-{k}" style="display:flex;align-items:center;gap:26px"><span class="h2" style="width:200px;font-size:42px;color:{c}">{n}</span>'
                  f'<div><div style="display:flex;gap:{g}px"><div class="mono" style="width:420px;padding:22px 0;text-align:center;font-size:30px;border-radius:14px;background:{c}66;border:2px solid {c}">new tokens</div>'
                  f'<div class="mono" id="ut-c{k}" style="width:640px;padding:22px 0;text-align:center;font-size:30px;border-radius:14px;background:{cb};border:2px {bs} {cc}">from the cache</div></div>'
                  f'<div class="h2" id="ut-l{k}" style="font-size:32px;margin-top:14px;color:{cc}">{l}</div></div></div>'
                  for k, (n, c, g, cb, bs, cc, l) in enumerate([("OpenAI", C, 0, C + "33", "solid", C, "input_tokens = both parts"), ("Claude", V, 36, "transparent", "dashed", AM, "input_tokens = only the first · the cache has its own fields")])) + '</div>')
plain(bi, d, "usage-trap", body, seq(bi, [("#ut-0", "With OpenAI"), ("#ut-l0", "are part of that"), ("#ut-1", "With Claude"), ("#ut-l1", "in separate fields")], 5, 3))

big("same-name", "The most dangerous kind of difference", "Same name. Different meaning. Nobody complains.",
    [("different names: the editor complains", G, "When two fields have"), ("types that fit aren't enough", R, "don't only check"), ("read what each field means", C, "Read what each")], gold=("Different", "meaning."), kc=R, first="When they have the same")

bi, d = S("stop-question")
body = (kick("Why did the model stop?", AM) + '<div style="display:flex;gap:26px;margin-top:44px">' + card("sq-0", "Finished?", "use it", G, 520, "1") + card("sq-1", "Cut off?", "half an answer", AM, 520, "2") + card("sq-2", "Refused?", "no answer", R, 520, "3") + '</div>'
        f'<div id="sq-n" style="margin-top:44px">{note("sq-nn", "the first check before we read anything (Lesson 5)", C, fs=38)}</div>')
plain(bi, d, "stop-question", body, seq(bi, [("#sq-0", "Did it finish"), ("#sq-1", "or was it cut"), ("#sq-2", "Did the provider refuse"), ("#sq-n", "this was the very")], 2, 2))

bi, d = S("before-stops")
log(bi, d, "before-stops", "Real run · lab/runs/l06-run-before-stops.txt (6 of 14 rows) · old code", [
    ("ok", "claude  end_turn        -> complete"), ("err", "claude  pause_turn      -> complete"), ("err", "claude  tool_use        -> complete"), ("err", "openai  cancelled       -> complete"), ("err", "claude  a_new_reason    -> complete"), ("err", "openai  a_new_status    -> complete")],
    ["I tested every reason", "Claude pauses its", "Claude wants to", "OpenAI cancels the", "A reason that doesn't", None], title=GB, stamp_text="5 OF 14 WRONG", stamp_phrase="In 5 out of", scol=R)

bi, d = S("why-default")
code(bi, d, "why-default", "The old idea, simplified", "optimistic default", [
    "stop === 'max_tokens' ? 'length'", "  : stop === 'refusal' ? 'blocked'", "  : 'complete';", "", "// never heard of it? must be fine"],
    "My code checked", marks=[(0, "for the bad reasons", HC), (2, "called everything else", HR), (4, "never heard of it", HR)], fs=44)

bi, d = S("unknown")
body = (kick("lab/server/src/ai/contract.ts · Finish", V) + '<div style="display:flex;gap:22px;margin-top:44px">' + "".join(chip(f"un-{i}", t, c, 46) for i, (t, c) in enumerate([("complete", G), ("length", AM), ("blocked", R), ("unknown", V)])) + '</div>'
        f'<div id="un-n" style="margin-top:52px">{note("un-nn", "unknown is never treated as a finished answer", R, fs=42)}</div>')
plain(bi, d, "unknown", body, seq(bi, [("#un-0", "We had complete"), ("#un-1", "length, and blocked"), ("#un-2", "and blocked"), ("#un-3", "Now there's also"), ("#un-n", "Unknown is never")], 2, 2) + glow("#un-3", A(bi, "It means: the provider", 8), V))

bi, d = S("record-type")
code(bi, d, "record-type", "lab/server/src/ai/claude.provider.ts · real code, trimmed", "claude.provider.ts", [
    "const FINISH: Record<Anthropic.StopReason, Finish> = {", "  end_turn: 'complete',", "  stop_sequence: 'complete',", "  max_tokens: 'length',", "  model_context_window_exceeded: 'length',", "  refusal: 'blocked',", "  pause_turn: 'unknown',", "  tool_use: 'unknown',", "};"],
    "This table lists", marks=[(0, "and the type says", HV), (0, "If a new version", HR)], fs=36)

bi, d = S("newer-api")
code(bi, d, "newer-api", "lab/server/src/ai/claude.provider.ts · real code, trimmed", "claude.provider.ts", [
    "// documented by Anthropic, not in @anthropic-ai/sdk 1.23.0 types:", "// schema_enforcement_failed", "", "const finishOf = (stop) =>", "  (stop && FINISH[stop]) ?? 'unknown';"],
    "Anthropic's documentation describes", marks=[(1, "a reason called schema", HR), (4, "the table for what", HC), (4, "and unknown for everything", HV)], fs=40)

bi, d = S("after-stops")
log(bi, d, "after-stops", "Real run · lab/runs/l06-run-stops.txt (7 of 13 rows)", [
    cmd("npm run l06 -- stops"), ("ok", "claude  end_turn                      -> complete"), ("gold", "claude  max_tokens                    -> length"), ("gold", "claude  refusal                       -> blocked"), ("sel", "claude  pause_turn                    -> unknown"), ("sel", "claude  schema_enforcement_failed     -> unknown"), ("sel", "openai  cancelled                     -> unknown")],
    ["And here's the same", "Finished means", "If the answer was cut", "Refused means", "And the strange ones", None, "or a cancelled response"], title=GB, stamp_text="NOTHING UNKNOWN IS “COMPLETE”", stamp_phrase="are now unknown", scol=G)

bi, d = S("errors")
body = kick("Tested in contract.test.ts", R) + table("er", ("from the provider", "our word"), [
    ("401", "auth"), ("429", "rate_limit"), ("400", "bad_request"), ("500 · 529", "unavailable")], (600, 600), cols=(G,), fs=42)
plain(bi, d, "errors", body, rv("#er-h", 0.4) + seq(bi, [("#er-3", "it can answer with"), ("#er-0", "like auth"), ("#er-1", "timeout, bad request"), ("#er-2", "bad request")], 3, 2) + glow("#er-3 .panel:last-child", A(bi, "Our app never sees", 11), G))

# ── contract tests ────────────────────────────────────────────────────────────
big("contract-tests", "How do we know that they follow it?", "The compiler checks the shape. Not the behaviour.",
    [("interface: the methods exist", G, "only checks the shape"), ("interface: can't check what they do", R, "It can't check"), ("cancelled → complete: it compiled", R, "My old code passed")], gold=("Not", "behaviour."), kc=V, first="A TypeScript interface")

bi, d = S("one-list")
body = (kick("One list of promises, every provider", G) + '<div style="display:flex;gap:60px;margin-top:36px;align-items:center"><div style="display:flex;flex-direction:column;gap:20px">'
        + "".join(f'<div id="ol-{i}">{note(f"ol-n{i}", t, c, w=820, fs=36)}</div>' for i, (t, c) in enumerate([("cut off → length", AM), ("broken object → error", R), ("wrong key → auth", C)])) + '</div><div style="display:flex;flex-direction:column;gap:20px">'
        + "".join(f'<div id="ol-p{i}">{note(f"ol-q{i}", t, c, w=520, fs=36)}</div>' for i, (t, c) in enumerate([("✓ openai", C), ("✓ claude", V), ("? the next one", AM)])) + '</div></div>')
plain(bi, d, "one-list", body, seq(bi, [("#ol-p0", "Then you run"), ("#ol-p1", "against every provider"), ("#ol-0", "A cut off answer"), ("#ol-1", "A broken object"), ("#ol-2", "A wrong key"), ("#ol-p2", "If a third provider")], 4, 3))

bi, d = S("loop-code")
code(bi, d, "loop-code", "lab/server/src/ai/contract.test.ts · real code, trimmed", "contract.test.ts", [
    "const providers = [openai, claude, claudeThenOpenai];", "", "for (const v of providers) {", "  test(`contract · ${v.name}: text, finish and usage…`, async () => {", "    const r = await v.make('Hello', stop).generateText(REQ);", "    assert.equal(r.finish, finish[stop]);", "  });", "}"],
    "In code, it's", marks=[(0, "Here's a list", HC), (3, "and here are the tests", HG), (4, "Nothing in the test", HV)], fs=36)

bi, d = S("fake-net")
body = (kick("Real SDK, fake network", C) + '<div style="margin-top:40px">' + flow("fn", [("our adapter", "real", G), ("vendor SDK", "real", G), ("fetch", "replaced", AM), ("the internet", "never called", R)], 0, 375, 56) + '</div>'
        '<div style="display:flex;gap:18px;margin-top:44px">' + chip("fn-c0", "an outage", AM, 36) + chip("fn-c1", "a refusal", R, 36) + chip("fn-c2", "a new stop reason", V, 36) + chip("fn-c3", "not: answer quality", "#cbd5f5", 36) + '</div>')
plain(bi, d, "fake-net", body, flow_on("fn", bi, ["And these tests don't", "We use the real", "and we replace only", "so we decide"], 0.5, 2) + seq(bi, [("#fn-c0", "test an outage"), ("#fn-c1", "a refusal, and"), ("#fn-c2", "a brand new stop"), ("#fn-c3", "What it can't tell")], 10, 1.5))

bi, d = S("switch-run")
log(bi, d, "switch-run", "Real run · lab/runs/l06-run-switch.txt · real SDKs, fake network", [
    cmd("npm run l06 -- switch"), ("ok", "openai  gpt-6-luna        category=billing needsHumanApproval=true"), ("ok", "claude  claude-haiku-5-5  category=billing needsHumanApproval=true"), ("out", ""), ("gold", "# the feature didn't change · says nothing about quality")],
    ["Let's try the switch", "Both lines say", "Both lines say", None, "To be clear"], title=GB)

# ── fallback ──────────────────────────────────────────────────────────────────
bi, d = S("backup")
body = (kick("Two providers that look like one", V) + '<div style="margin-top:40px">' + flow("bk", [("the app", "knows AiProvider", C), ("FallbackProvider", "is an AiProvider", G), ("first", "Claude", V), ("second", "OpenAI", AM)], 0, 385, 50) + '</div>'
        f'<div id="bk-n" style="margin-top:44px">{note("bk-nn", "same three methods, so nothing above it changes", G, fs=38)}</div>')
plain(bi, d, "backup", body, "".join(rv(f"#bk-{i}", A(bi, p, f)) for i, p, f in [(0, "And now that both", 0.5), (1, "That's called a fallback", 9), (2, "If the first one", 5), (3, "we ask the second", 7)]) + "".join(rv(f"#bk-a{i}", A(bi, p, f)) for i, p, f in [(1, "That's called a fallback", 9), (2, "That's called a fallback", 9), (3, "we ask the second", 7)]) + rv("#bk-n", A(bi, "has the same three", 11)))

bi, d = S("fallback-code")
code(bi, d, "fallback-code", "lab/server/src/ai/fallback.provider.ts · real code, trimmed", "fallback.provider.ts", [
    "try {", "  return await call(this.first);", "} catch (err) {", "  const e = toProviderError(err, this.first.name);", "  if (!canTryAnother(e) || signal?.aborted) throw e;", "  this.onSwitch(e, this.second);", "  return call(this.second); // once: there is no third try", "}"],
    "This is the heart", marks=[(1, "We call the first", HC), (3, "we translate the error", HV), (4, "can another provider help", HR), (5, "we write a line", HC), (6, "and call the second", HG)], fs=37)

bi, d = S("when-yes")
body = (kick("lab/server/src/ai/provider-error.ts · canTryAnother", G) + '<div style="display:flex;gap:26px;margin-top:48px">' + card("wy-0", "Busy", "rate_limit", AM, 520, "✓") + card("wy-1", "Too slow", "timeout", C, 520, "✓") + card("wy-2", "Not available", "unavailable", R, 520, "✓") + '</div>'
        f'<div id="wy-n" style="margin-top:44px">{note("wy-nn", "our request was fine: somebody else can answer it", G, fs=40)}</div>')
plain(bi, d, "when-yes", body, seq(bi, [("#wy-0", "The first one is busy"), ("#wy-1", "It's too slow"), ("#wy-2", "Or it's not available"), ("#wy-n", "our request was fine")], 3, 2))

bi, d = S("when-no")
slide(bi, d, "when-no", "No fallback", [("✗", "Wrong key", "our mistake: we have to hear about it", R), ("✗", "Bad request", "the second gets the same bad request", R), ("✗", "Answer doesn't match the schema", "we want to know", R), ("!", "Hidden errors look healthy", "while the second bill grows", AM)],
      ["If our key is wrong", "If our request is", "If the answer didn't", "A fallback that hides"], colour=R)

big("refusal-shopping", "A refusal is a special case", "A refusal is an answer, not a failure.",
    [("Anthropic: another Claude model is an option", C, "you can try such"), ("choose it on purpose", AM, "and you should make"), ("our support desk: no", R, "I decided against")], gold=("answer,",), kc=R, first="A refusal is an answer")

bi, d = S("fallback-run")
log(bi, d, "fallback-run", "Real run · lab/runs/l06-run-fallback.txt (shortened) · Claude faked, OpenAI live", [
    cmd("npm run l06 -- fallback"), ("err", "[fallback] from=claude kind=unavailable status=529 to=openai"), ("ok", "answered by openai (gpt-6-luna) in=247 out=102"), ("ok", '{"category":"billing", … "refundRequested":true,'), ("ok", ' "needsHumanApproval":true,"orderId":"PD-1042"}')],
    ["In this run", "The log shows", "And then we get", "billing, a refund", "a person has to"], title=GB, stamp_text="1 REAL CALL", stamp_phrase="and it's a real", scol=G)

bi, d = S("wrong-key")
log(bi, d, "wrong-key", "Real run · lab/runs/l06-run-fallback.txt · 401 faked", [
    ("err", "wrong key: kind=auth status=401, fallback not used"), ("out", ""), ("gold", "# a wrong key isn't an outage")],
    ["The result: kind", None, "A wrong key isn't"], title=GB, stamp_text="LOUD ON PURPOSE", stamp_phrase="and nobody would have", scol=G)

# ── time budget ───────────────────────────────────────────────────────────────
bi, d = S("deadline-bug")
body = (kick("My first version · calculated from the settings, if every try is slow", R) + '<div style="margin-top:44px">' + bars("db", [("our deadline", 45, G, "45 s"), ("first provider", 90, R, "3 × 30 s = 90 s"), ("time for the backup", 0, AM, "0 s")], 90, w=1000, lab=330) + '</div>'
        f'<div id="db-n" style="margin-top:44px">{note("db-nn", "tested, and never asked", R, fs=42)}</div>')
plain(bi, d, "deadline-bug", body, bars_on("db", bi, ["Every call in our", "The first provider was", "So when it was slow"]) + rv("#db-n", A(bi, "nobody would ever", 18)))

bi, d = S("deadline-run")
log(bi, d, "deadline-run", "Real run · lab/runs/l06-run-deadline.txt · fake network, real clock", [
    cmd("npm run l06 -- deadline"), ("sel", "deadline 3 s, first provider may take 30 s:"), ("err", "  failed kind=aborted after 3.0 s"), ("sel", "deadline 3 s, first provider may take 1 s:"), ("ok", "  answered by openai after 1.2 s")],
    ["Here's a small version", "In the first run", "so the request fails", "In the second run", "And we have an"], title=GB)

bi, d = S("budget")
code(bi, d, "budget", "lab/server/src/ai · real code, trimmed", "select-provider.ts · contract.test.ts", [
    "// 2 tries of 10 s, plus a short wait between them", "export const FIRST = { timeoutMs: 10_000, maxRetries: 1 };", "", "// the test that protects it", "assert.ok(FIRST.timeoutMs * (FIRST.maxRetries + 1) <= 45_000 / 2);"],
    "So a backup needs", marks=[(1, "Our first provider now", HC), (4, "And there's a test", HG)], fs=38)

bi, d = S("no-stream")
code(bi, d, "no-stream", "lab/server/src/ai/fallback.provider.ts · real code, trimmed", "fallback.provider.ts", [
    "/** No fallback here yet: once text is on the screen,", "    another model can't continue it. */", "streamText(instructions, messages, signal) {", "  return this.first.streamText(instructions, messages, signal);", "}"],
    "There's one place", marks=[(0, "When half of an", HR), (3, "So for now", HC)], fs=39)

bi, d = S("cost-of-backup")
slide(bi, d, "cost-of-backup", "A fallback isn't free", [("$", "Other prices, other limits", "", AM), ("~", "Answers sound a little different", "", C), ("!", "Customer text goes to a second company", "ask about privacy first", R), ("○", "In our lab: off until you set it", "", G)],
      ["The second provider has", "Its answers will", "And your customer's text", "In our lab"], colour=AM)

bi, d = S("config")
log(bi, d, "config", "lab/server/.env · names from the lab, no keys shown", [
    ("ok", "AI_PROVIDER=claude"), ("ok", "AI_FALLBACK=openai      # optional"), ("out", ""), ("gold", "checked at the start:"), ("out", "  each one has its key · they're different · never a mock"), ("err", "# the browser has no say in this")],
    ["AI provider is", "AI fallback is", None, "The server checks", "each one needs", "The browser has"], title="server/.env")

# ── what the contract can't hide ──────────────────────────────────────────────
bi, d = S("prompts-travel")
body = (kick("Before you really switch", AM) + '<div style="margin-top:44px">' + flow("pt", [("same questions", "Lesson 4", C), ("same checks", "Lesson 4", C), ("second provider", "live", V), ("own version?", "in the registry", G)], 0, 385, 50) + '</div>'
        f'<div id="pt-n" style="margin-top:44px">{note("pt-nn", "a prompt tuned for one model can do worse on another", AM, fs=38)}</div>')
plain(bi, d, "prompts-travel", body, rv("#pt-n", A(bi, "A prompt that you", 5)) + "".join((rv(f"#pt-a{i}", A(bi, p, f)) if i else "") + rv(f"#pt-{i}", A(bi, p, f)) for i, p, f in [(0, "same questions", 14), (1, "same checks", 15), (2, "And if it needs", 16), (3, "our registry has", 18)]))

big("leaks", "Don't hide everything", "Something special? Use it, in your own words.",
    [("add it as an option", C, "Add it to the contract"), ("say what happens without it", AM, "and say what happens"), ("only what everybody can do = worse product", R, "A contract that only")], gold=("Use", "it,"), kc=C, first="If one provider has")

bi, d = S("compat")
body = kick("OpenAI's SDK with Claude · Anthropic's documentation, December 2026", AM) + table("cp", ("our question", "what the documentation says"), [
    ("What is it for?", "testing and comparing models"), ("Long-term, for most use cases?", "no"), ("strict for function calls", "ignored"), ("Responses API", "not supported")], (640, 860), cols=(AM,), fs=38)
plain(bi, d, "compat", body, rv("#cp-h", 0.4) + seq(bi, [("#cp-0", "it's great for"), ("#cp-1", "it's not a long-term"), ("#cp-2", "For example, the strict"), ("#cp-3", "We use the Responses")], 4, 4))

bi, d = S("gateway")
slide(bi, d, "gateway", "Questions for a library or gateway", [("?", "What happens with an unknown stop reason?", "", V), ("?", "When exactly is the fallback used?", "", C), ("?", "Does it hide a wrong key?", "", R), ("✓", "No answer? Write a contract test", "", G)],
      ["What do you do", "When exactly do", "Does it hide", "If you can't find"], colour=V)

big("when-not", "Do you need a second provider on day one?", "On day one, you need the contract.",
    [("one small file", G, "because it costs one"), ("second adapter: when there's a reason", AM, "The second adapter can"), ("two sets of documentation open", C, "But write the contract")], gold=("contract.",), kc=V, first="What you need on")

# ── finish ────────────────────────────────────────────────────────────────────
bi, d = S("angular")
code(bi, d, "angular", "lab/client/src/app/app.ts · real code, trimmed", "app.ts", [
    "e.finish === 'length'  ? 'Cut off: the answer hit its length limit. '", ": e.finish === 'blocked' ? 'The provider blocked this answer. '", ": e.finish === 'unknown' ? 'The answer may be incomplete. '", ": ''"],
    "What changes in Angular", marks=[(2, "The chat now knows", HV)], fs=36)

bi, d = S("tests")
log(bi, d, "tests", "Real run · lab/runs/l06-run1-tests.txt (summarised)", [
    cmd("npm test"), ("ok", "✔ contract · openai                 3 promises"), ("ok", "✔ contract · claude                 3 promises"), ("ok", "✔ contract · claude, then openai    3 promises"), ("ok", "✔ fallback: 5 tests · config: 2 tests"), ("out", "… 48 more, all ✔"), ("gold", "ℹ tests 64 · pass 64 · fail 0")],
    ["There are 16", "against OpenAI", "against Claude", "and against the pair", "That last one", "Even two providers", "and 64 in total"], title=GB)

bi, d = S("honest-limits")
trap2(bi, d, "honest-limits", "What we did not prove", AM, [("Live Claude", "real SDK, fake network"), ("A real outage", "a fake 529"), ("Which model is better", "not compared")], ["Claude itself still", "The outage was", "And I didn't compare"])

bi, d = S("mistakes")
trap2(bi, d, "mistakes", "Common mistakes", AM, [("A mock that turns itself on", "A mock only by name"), ("New stop reason = finished", "New stop reason = unknown"), ("Fallback for every error", "Only busy, slow or down"), ("A backup without time", "A budget for the first provider")],
      ["A mock that turns", "A new stop reason", "A fallback for every", "And a backup that"])

bi, d = S("interview-1")
qa(bi, d, "interview-1", [("How do you support two model providers in one application?", "One small contract in your own words, one adapter for each provider, and one list of contract tests for all of them. The choice lives in the backend configuration.", "Question one", "One small contract")])
bi, d = S("interview-2")
qa(bi, d, "interview-2", [("When should a fallback not be used?", "Wrong key, bad request, bad answer or a refusal. And when there's no time left.", "Question two", "For a wrong key"),
                          ("What do you do with a stop reason you don't know?", "Never call it complete. Give it its own state, and log it.", "Question three", "Never call it")])

bi, d = S("challenge")
body = (kick("Your challenge", AM) + f'<div id="ch-a" class="panel" style="margin-top:24px;padding:28px 34px;border-color:{AM};width:1600px"><div class="h2" style="font-size:42px">After 3 failures in a row, skip the first provider for 30 seconds</div><div class="body" style="font-size:32px;margin-top:12px">change <span class="mono">fallback.provider.ts</span></div></div>'
        f'<div id="ch-c" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{V};width:1600px"><div class="h2" style="font-size:36px">Then try the first one again</div></div>'
        f'<div id="ch-b" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{G};width:1600px"><div class="kicker" style="color:{G}">Done when</div><div class="h2" style="font-size:36px;margin-top:12px">the contract tests are still green, and a new test proves both steps</div></div>')
plain(bi, d, "challenge", body, rv("#ch-a", A(bi, "Change the fallback", 6)) + rv("#ch-c", A(bi, "Then it tries", 14)) + rv("#ch-b", A(bi, "You're done when", 17)))

bi, d = S("checkpoint")
log(bi, d, "checkpoint", "Git checkpoint · github.com/ui-mumtaz/angular-ai-engineer", [
    cmd("git checkout " + SMALL), ("gold", "Lesson 6 lab: contract tests, unknown finish state, fallback"), ("ok", "npm run l06 -- requests    # no key, no model call"), ("ok", "npm run l06 -- stops       # no key, no model call"), ("sel", "npm run l06 -- fallback    # your OpenAI key, one real call")],
    ["You'll find the checkpoint", "with every run", "Start with the requests", "and then stops", "For the fallback run"], title="lab/server", w=1720)

bi, d = S("recap")
slide(bi, d, "recap", "Recap", [("1", "The contract uses your own words", "", C), ("2", "Same name, different meaning", "read what each field means", AM), ("3", "Unknown reason? Not finished", "", R),
      ("4", "One list of tests, every provider", "", G), ("5", "Backup: busy, slow or down", "with enough time left", V)],
      ["Write the contract in", "Look for fields", "If you don't know", "Run one list", "And use a backup"], colour=V)

bi, d = S("next")
body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="nx-k" style="color:{V}">Next · Lesson 7</div><div id="nx-h" class="h1" style="font-size:110px;margin-top:20px;line-height:1.1">Streaming</div>'
        f'<div id="nx-s" class="body" style="font-size:38px;margin-top:22px">model → backend → Angular, word by word</div></div>')
plain(bi, d, "next", body, rv("#nx-k", 0.3) + flip("#nx-h", A(bi, "streaming", 1.5)) + rv("#nx-s", A(bi, "The answer appears", 3)))

bi, d = S("brand-ending")
body, tw = brand_kit.ending_parts("brandout", {"preset": P, "seconds": d, "question": "Ask a question", "next_title": "Lesson 7: Streaming", "signoff": "See you in Lesson 7",
    "cues": {"like": A(bi, "a like", 2), "subscribe": A(bi, "subscribe to", 3), "comment": A(bi, "ask your questions", 4.5), "next": A(bi, "I'll see you", 6.5) - 0.15, "signoff": A(bi, "in lesson", 7.5) - 0.15}})
plain(bi, d, "brandout", body, tw)
