# Scenes for Lesson 1 "From Angular UI Lead to AI Engineer: the complete application stack".
# Every terminal line, number and screenshot is a real capture from 2026-12-21 (lab/runs/l01-*.txt, lab/runs/l01-server.log,
# lessons/L01-application-stack/capture/shots/01-triaged.png). Code panels quote lab/server/src at commit a660ba5 (trimmed).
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


# ── 0-1 · cold open: the key in the bundle ─────────────────────────────────────
bi, d = blk(0)
leak = ('L({token:e,factory:e.\\u0275fac,providedIn:"root"})};var og="'
        '<span id="cb-key" style="color:#fff;background:rgba(255,92,122,.35);border-radius:6px;padding:0 6px">sk-FAKE-DEMO-KEY-NOT-REAL-0000</span>'
        '",xr=class e{ask(t){return fetch("https:')
rows = [("cmd", '<span class="muted">$</span> npx ng build --output-path ../experiments/l01-key-leak/dist'),
        ("out", E("main-G6T5IM43.js    | main          | 120.29 kB |                36.47 kB")),
        ("cmd", '<span class="muted">$</span> grep -o "sk-FAKE[A-Z0-9-]*" dist/browser/*.js'),
        ("err", "sk-FAKE-DEMO-KEY-NOT-REAL-0000"),
        ("out", f'<span style="font-size:24px">{leak}</span>')]
body = (kick("Real run · lab/runs/l01-run4-key-leak.txt", R) + '<div style="margin-top:22px">' + logbox("cb", rows, title="Git Bash · lab/client", w=1700) + '</div>'
        + stamp_at("cb-s", "FAKE KEY · FOUND", R, 560, 140))
tw = rv("#cb", 0.3) + show("#cb-0", 0.6) + show("#cb-1", A(bi, "Minified, bundled", 1.5)) + show("#cb-2", A(bi, "And this line", 4))
tw += show("#cb-3", A(bi, "is an API key", 5)) + show("#cb-4", A(bi, "between a provider URL", 6))
tw += pop("#cb-key", A(bi, "sitting in plain text", 6) + 0.3) + stamp("cb-s", A(bi, "One grep", 10))
plain(bi, d, "cold-bundle", body, tw)

bi, d = blk(1)
body = (kick("The rule behind this whole course", R) + kin_html("cw-h", "If your Angular app can read a key, so can everyone.", size=78, gold=("everyone.",)) +
        '<div style="display:flex;gap:18px;margin-top:44px;flex-wrap:wrap">' +
        "".join(f'<span class="chip" id="cw-{i}" style="border-color:{c};color:{c}">{t}</span>' for i, (t, c) in enumerate(
            [("minified ≠ hidden", R), ("bundled ≠ hidden", R), ("DevTools → Sources → search", AM), ("one fact → the shape of every AI app", V)])) + '</div>')
tw = kin("cw-h", A(bi, "If your Angular app", 2), 0.08) + rv("#cw-0", A(bi, "Minifying does not", 0.5)) + rv("#cw-1", A(bi, "Bundling does not", 1))
tw += rv("#cw-2", A(bi, "developer tools", 4)) + rv("#cw-3", A(bi, "That single fact", 6))
plain(bi, d, "cold-why", body, tw)

# ── 2 · title ─────────────────────────────────────────────────────────────────
bi, d = blk(2)
body = (f'<div style="text-align:center;align-self:center">'
        f'<div class="kicker" id="ti-k" style="color:{V}">Lesson 1 · Module 1 · AI Engineering Foundations</div>'
        f'<div id="ti-h" class="h1" style="font-size:104px;margin-top:22px;background:linear-gradient(90deg,#ffffff,#c7d2fe 55%,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent">The Complete Application Stack</div>'
        f'<div id="ti-s" class="h2" style="font-size:44px;color:#cbd5f5;margin-top:16px">From Angular UI Lead to AI Engineer</div>'
        f'<div style="display:flex;gap:20px;justify-content:center;margin-top:44px">'
        + "".join(f'<span class="chip" id="ti-n{i}" style="border-color:{c};font-size:32px">{t}</span>' for i, (t, c) in enumerate([("5 layers", C), ("3 trust boundaries", V), ("0 keys in the browser", G)]))
        + '</div></div>')
tw = rv("#ti-k", 0.2) + f"tl.fromTo('#ti-h', {{opacity: 0, rotationX: -70, z: -300, transformPerspective: 1200}}, {{opacity: 1, rotationX: 0, z: 0, duration: 0.9, ease: 'expo.out', immediateRender: true}}, 0.5);\n"
tw += rv("#ti-s", A(bi, "Today", 3)) + "".join(rv(f"#ti-n{i}", A(bi, "the complete application stack", 5) + 0.3 * i) for i in range(3))
plain(bi, d, "title", body, tw, fade_in=False)

# ── 3-5 · objectives, starting point, mindset ─────────────────────────────────
bi, d = blk(3)
slide(bi, d, "objectives", "By the end of this lesson you can", [
    ("1", "Draw the full stack", "and say which layer owns which job", C),
    ("2", "Name the trust boundaries", "and what must never cross them", V),
    ("3", "Load config and secrets safely", "fail fast at startup, never leak", G),
    ("4", "Prove the browser never calls a model", "with a real network trace", AM)],
    ["Draw the full stack", "Name the trust boundaries", "Load configuration", "And prove"], colour=V)

bi, d = blk(4)
body = (kick("Where we start · the lab from the intro") +
        '<div style="display:flex;gap:30px;align-items:center;margin-top:34px">' +
        card("sp-a", "Angular 22 client", "support console · triage · streaming chat", AR, 470, "A") +
        f'<div class="h1" id="sp-x1" style="font-size:60px;color:{C}">→</div>' +
        card("sp-b", "Node + TypeScript backend", "provider contract · /api/triage · /api/chat", C, 520, "N") +
        f'<div class="h1" id="sp-x2" style="font-size:60px;color:{C}">→</div>' +
        '<div style="display:flex;flex-direction:column;gap:14px">' + card("sp-c", "OpenAI", "live · gpt-6-luna", G, 380, "O") + card("sp-d", "Claude", "labelled mock", V, 380, "C") + '</div></div>' +
        '<div style="display:flex;gap:16px;margin-top:40px">' + "".join(
            f'<span class="chip" id="sp-t{i}" style="border-color:{AM};color:{AM}">{t}</span>' for i, t in enumerate(["today: layout", "trust boundaries", "configuration", "health endpoint"])) + '</div>')
tw = rv("#sp-a", A(bi, "an Angular", 1)) + rv("#sp-x1", A(bi, "a Node and TypeScript", 1.5)) + rv("#sp-b", A(bi, "a Node and TypeScript", 1.6))
tw += rv("#sp-x2", A(bi, "with an OpenAI provider", 2)) + rv("#sp-c", A(bi, "with an OpenAI provider", 2.1)) + rv("#sp-d", A(bi, "a mocked Claude", 2.5))
tw += "".join(rv(f"#sp-t{i}", A(bi, p, 5 + i)) for i, p in enumerate(["the layout", "the trust boundaries", "the configuration", "a health endpoint"]))
plain(bi, d, "starting-point", body, tw)

bi, d = blk(5)
body = ('<div style="display:flex;gap:60px;align-items:center">'
        f'<div id="mi-l" class="panel" style="width:560px;padding:30px 34px;border-color:{AR}"><div class="kicker" style="color:{AR}">Angular lead owns</div>'
        + "".join(f'<div class="h2" style="font-size:36px;margin-top:16px">{t}</div>' for t in ["components", "state", "accessibility", "performance"]) + '</div>'
        '<div style="flex:1">' + kick("An AI dependency is", V) +
        "".join(f'<div class="h1" id="mi-{i}" style="font-size:96px;color:{c};margin-top:10px">{t}</div>' for i, (t, c) in enumerate([("untrusted", R), ("probabilistic", AM), ("metered", G)])) +
        f'<div id="mi-n" class="h2" style="font-size:40px;margin-top:26px">→ the AI engineer owns <span style="color:{V}">the system around it</span></div></div></div>')
tw = rv("#mi-l", A(bi, "your job is the experience", 1)) + rv("#mi-0", A(bi, "It's untrusted", 4)) + rv("#mi-1", A(bi, "It's probabilistic", 6)) + rv("#mi-2", A(bi, "And it's metered", 8))
tw += rv("#mi-n", A(bi, "The AI engineer's job", 10))
plain(bi, d, "mindset", body, tw)

# ── 6-11 · the stack as five 2.5D slabs ───────────────────────────────────────
LAYERS = [("Angular client", AR, "experience", ["chat · streaming text", "loading · error · cancel", "accessibility", "no keys · no model choice · no privileged actions"]),
          ("Backend API", C, "trust", ["authN / authZ · validation", "rate limits · tenant isolation", "prompt & context assembly", "tool execution · usage accounting"]),
          ("AI provider layer", G, "adapters", ["OpenAI adapter (primary)", "Claude adapter (secondary, mock for now)", "one application contract", "the only code that reads a key"]),
          ("Data & knowledge", V, "permissions", ["documents · embeddings · history", "PostgreSQL + pgvector (module 5+)", "the model sees only what the user may see"]),
          ("Quality & operations", AM, "evidence", ["structured logs · request IDs", "traces · eval datasets", "cost reports", "does it work? what does it cost?"])]


def stack_body(sid, hi):
    slabs = ""
    for i, (name, col_, tag, _) in enumerate(LAYERS):
        on = hi < 0 or hi == i
        y = 150 + i * 132
        slabs += (f'<div id="{sid}-sl{i}" data-layout-allow-overlap style="position:absolute;left:130px;top:{y}px;width:760px;height:150px;opacity:{1 if on else 0.35}">'
                  f'<div style="position:absolute;inset:0;border-radius:26px;transform:perspective(1100px) rotateX(58deg) rotateZ(-8deg);'
                  f'background:linear-gradient(135deg,{col_}55,rgba(255,255,255,.05));border:2px solid {col_};box-shadow:0 40px 60px rgba(5,3,22,.6){", 0 0 60px " + col_ if hi == i else ""}"></div>'
                  f'<div class="h2" style="position:absolute;left:150px;top:46px;font-size:40px;color:#fff;text-shadow:0 4px 18px rgba(0,0,0,.6)">{name}</div>'
                  f'<span class="chip" style="position:absolute;right:40px;top:46px;margin:0;font-size:24px;padding:6px 16px;border-color:{col_};color:{col_}">{tag}</span></div>')
    detail = ""
    if hi >= 0:
        name, col_, tag, items = LAYERS[hi]
        detail = (f'<div id="{sid}-dt" class="panel" data-layout-allow-overlap style="position:absolute;left:1000px;top:230px;width:780px;padding:30px 36px;border-color:{col_}">'
                  f'<div class="kicker" style="color:{col_}">Layer {hi + 1} of 5 · owns {tag}</div><div class="h2" style="font-size:52px;margin-top:14px">{name}</div>'
                  + "".join(f'<div id="{sid}-i{k}" class="h2" style="font-size:32px;margin-top:16px;color:{"#ffb3c1" if it.startswith("no ") else "#e9e6ff"}">'
                            f'<span style="color:{col_}">▸</span> {E(it)}</div>' for k, it in enumerate(items)) + '</div>')
    return f'<div style="position:absolute;inset:0">{slabs}{detail}</div>'


bi, d = blk(6)
body = stack_body("sk", -1) + f'<div style="position:absolute;left:1000px;top:330px;width:760px">{kin_html("sk-h", "Five layers. Every job has exactly one home.", size=64, gold=("Five", "one"))}</div>'
tw = "".join(f"tl.fromTo('#sk-sl{i}', {{opacity: 0, y: -260, rotationX: 40, transformPerspective: 1200}}, {{opacity: 1, y: 0, rotationX: 0, duration: 0.8, ease: 'bounce.out', immediateRender: true}}, {A(bi, p, 1 + i):.2f});\n"
             for i, p in enumerate(["the Angular client", "the backend API", "the AI provider layer", "data and knowledge", "quality and operations"]))
tw += kin("sk-h", A(bi, "Let's take them", 8), 0.08)
plain(bi, d, "stack", body, tw)

for k, (sid, phrases) in enumerate([("layer-client", ["owns the experience", "The chat", "accessibility", "It holds no provider keys"]),
                                    ("layer-backend", ["owns trust", "Authentication", "Rate limits", "Tool execution"]),
                                    ("layer-provider", ["is where OpenAI", "Each adapter", "only knows the contract", "only place"]),
                                    ("layer-data", ["holds documents", "PostgreSQL", "permission-aware access"]),
                                    ("layer-quality", ["wrap all of it", "request IDs", "cost reports", "does it work"])]):
    bi, d = blk(7 + k)
    body = stack_body(sid, k)
    tw = (f"tl.fromTo('#{sid}-sl{k}', {{x: 0}}, {{x: 40, duration: 0.6, ease: 'power3.out'}}, 0.4);\n" + rv(f"#{sid}-dt", 0.5)
          + "".join(rv(f"#{sid}-i{j}", A(bi, p, 1.2 + 1.6 * j)) for j, p in enumerate(phrases[:len(LAYERS[k][3])])))
    plain(bi, d, sid, body, tw)

# ── 12 · placing jobs ─────────────────────────────────────────────────────────
bi, d = blk(12)
jobs = [("Typing indicator while the answer streams", "client", AR), ("Choosing which model handles a request", "backend config", C),
        ("Removing an email from text before the prompt", "backend", C), ("Checking a user may read a document", "data layer · in the query", V),
        ("Counting tokens per customer", "quality & ops", AM)]
body = (kick("Practice · where does this job belong?", AM) + '<div style="display:flex;flex-direction:column;gap:14px;margin-top:26px">' +
        "".join(f'<div id="pl-{i}" style="display:flex;gap:22px;align-items:center"><div class="panel" style="width:1040px;padding:16px 26px"><span class="h2" style="font-size:34px">{E(j)}</span></div>'
                f'<span class="h1" style="font-size:44px;color:{c}">→</span><span id="pl-a{i}" class="chip" style="margin:0;font-size:32px;border-color:{c};color:{c}">{E(a)}</span></div>'
                for i, (j, a, c) in enumerate(jobs)) + '</div>' +
        f'<div id="pl-q" style="margin-top:28px">{note("pl-qq", "Test: what happens if the browser lies about this?", R, fs=34)}</div>')
for i, (p, pa) in enumerate([("Showing a typing indicator", "that's the client"), ("Choosing which model", "the backend, from configuration"), ("Removing an email", "the backend, before"),
                             ("Checking that a user", "the data layer"), ("And counting tokens", "quality and operations, fed")]):
    tw = (tw if i else "") + rv(f"#pl-{i}", A(bi, p, 1 + 3 * i))
    tw += f"tl.fromTo('#pl-a{i}', {{opacity: 0, rotationY: 90, transformPerspective: 800}}, {{opacity: 1, rotationY: 0, duration: 0.5, ease: 'back.out(2)', immediateRender: true}}, {A(bi, pa, 2 + 3 * i):.2f});\n"
tw += rv("#pl-q", A(bi, "what happens if the browser lies", 16))
plain(bi, d, "placement", body, tw)

# ── 13 · trust boundaries ─────────────────────────────────────────────────────
bi, d = blk(13)
zones = [("Browser", AR, 120, 300), ("Backend", C, 720, 300), ("Provider", G, 1340, 300)]
body = f'<div style="position:absolute;left:120px;top:96px">{kick("Three trust boundaries · three rules", V)}</div>'
for i, (n, c, x, y) in enumerate(zones):
    body += (f'<div id="tb-z{i}" class="panel" data-layout-allow-overlap style="position:absolute;left:{x}px;top:{y}px;width:440px;height:170px;display:flex;align-items:center;justify-content:center;border-color:{c}">'
             f'<span class="h1" style="font-size:54px;color:{c}">{n}</span></div>')
body += (f'<div id="tb-z3" class="panel" data-layout-allow-overlap style="position:absolute;left:720px;top:640px;width:440px;height:130px;display:flex;align-items:center;justify-content:center;border-color:{V}">'
         f'<span class="h1" style="font-size:48px;color:{V}">Data</span></div>')
lines_ = [("tb-b0", 640, 230, 640, 560, "user input is untrusted", 300, 190, R), ("tb-b1", 1250, 230, 1250, 560, "model output is untrusted · metered", 1010, 190, AM),
          ("tb-b2", 700, 580, 1180, 580, "every read respects permissions", 760, 800, V)]
for bid, x1, y1, x2, y2, lab, lx, ly, c in lines_:
    body += beam(bid, x1, y1, x2, y2, c)
    body += f'<div id="{bid}-l" class="chip" data-layout-allow-overlap style="position:absolute;left:{lx}px;top:{ly}px;margin:0;font-size:26px;border-color:{c};color:{c}">{lab}</div>'
body += (f'<div id="tb-k" class="panel" data-layout-allow-overlap style="position:absolute;left:820px;top:500px;padding:10px 20px;border-color:{AM}">'
         f'<span class="h2" style="font-size:30px;color:{AM}">🔑 stays here</span></div>')
tw = "".join(rv(f"#tb-z{i}", 0.4 + 0.2 * i) for i in range(4))
for k, p in enumerate(["Between the browser and the backend", "Between the backend and the provider", "Between the backend and the data"]):
    t = A(bi, p, 2 + 3 * k)
    tw += beam_on(f"tb-b{k}", t) + rv(f"#tb-b{k}-l", t + 0.4)
tw += f"tl.fromTo('#tb-k', {{opacity: 0, scale: 0.3, rotation: -30}}, {{opacity: 1, scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(2.4)', immediateRender: true}}, {A(bi, 'Secrets cross none', 12):.2f});\n"
plain(bi, d, "boundaries", body, tw)

# ── 14-17 · the leak ──────────────────────────────────────────────────────────
bi, d = blk(14)
code(bi, d, "leak-code", "lab/experiments/l01-key-leak/leaky-direct-ai.service.ts · anti-pattern", "leaky-direct-ai.service.ts", [
    "// ANTI-PATTERN — kept only to prove a point in Lesson 1. Never ship this.",
    "import { Injectable } from '@angular/core';",
    "",
    "const OPENAI_KEY = 'sk-FAKE-DEMO-KEY-NOT-REAL-0000'; // what people put in environment.ts",
    "",
    "@Injectable({ providedIn: 'root' })",
    "export class LeakyDirectAiService {",
    "  ask(question: string) {",
    "    return fetch('https://api.openai.com/v1/responses', {",
    "      method: 'POST',",
    "      headers: { Authorization: `Bearer ${OPENAI_KEY}`, 'Content-Type': 'application/json' },",
    "      body: JSON.stringify({ model: 'gpt-6-luna', input: question }),",
    "    });",
    "  }",
    "}"], "Here's the anti-pattern", marks=[(3, "a key in a constant", HR), (8, "calling the provider's endpoint", HR)], fs=27,
    callouts=[(4, "fake marker, real pattern", R)], cos=["The key is a fake marker"])

bi, d = blk(15)
log(bi, d, "leak-build", "Real run · production build with the leaky service injected", [
    cmd("npx ng build --output-path ../experiments/l01-key-leak/dist"),
    ("ok", "✔ Building..."),
    ("out", "Initial chunk files | Names         |  Raw size | Estimated transfer size"),
    ("gold", "main-G6T5IM43.js    | main          | 120.29 kB |                36.47 kB"),
    ("out", "Application bundle generation complete. [1.666 seconds]"),
    ("out", "Output location: C:\\AI\\ANGULAR AI ENGINEER\\lab\\experiments\\l01-key-leak\\dist")],
    ["I injected it", None, "One initial chunk", "One initial chunk", "about 1.7 seconds", None], title="Git Bash · lab/client")

bi, d = blk(16)
rows = [("cmd", '<span class="muted">$</span> grep -o "sk-FAKE[A-Z0-9-]*" ../experiments/l01-key-leak/dist/browser/*.js'),
        ("err", "sk-FAKE-DEMO-KEY-NOT-REAL-0000"),
        ("cmd", '<span class="muted">$</span> grep -o ".\\{60\\}sk-FAKE-DEMO-KEY-NOT-REAL-0000.\\{40\\}" dist/browser/main-*.js'),
        ("out", f'<span style="font-size:25px">{leak.replace("cb-key", "lg2-key")}</span>')]
body = (kick("Real run · searching the shipped JavaScript", R) + '<div style="margin-top:22px">' + logbox("lg2", rows, title="Git Bash · lab/client", w=1720) + '</div>' +
        '<div style="display:flex;gap:20px;margin-top:30px">' + note("lg2-a", 'var og = "sk-FAKE…" → the key', R, fs=30) + note("lg2-b", 'fetch("https:… → the provider, right after', AM, fs=30) + '</div>'
        + stamp_at("lg2-s", "1 COMMAND", R, 120, 140))
tw = rv("#lg2", 0.3) + show("#lg2-0", A(bi, "Then I searched", 0.5)) + show("#lg2-1", A(bi, "came back on the first try", 2)) + show("#lg2-2", A(bi, "with a little context", 3))
tw += show("#lg2-3", A(bi, "you can read the minified", 4)) + rv("#lg2-a", A(bi, "a variable holding the key", 5)) + rv("#lg2-b", A(bi, "a fetch to the provider", 6))
tw += stamp("lg2-s", A(bi, "It took one command", 8))
plain(bi, d, "leak-grep", body, tw)

bi, d = blk(17)
cons = [("$$", "Your bill, their workload", "anyone with the key spends your quota"), ("⛔", "Your rate limits vanish", "they only existed in your UI"),
        ("🧱", "Prompts, validation, tenant rules: bypassed", "they talk to the provider directly"), ("↻", "Rotation can't keep up", "the next build ships the new key too")]
body = (kick("What happens next · not theoretical", R) + '<div style="display:grid;grid-template-columns:repeat(2,820px);gap:18px;margin-top:26px">' +
        "".join(card(f"lc-{i}", E(h), E(s), R, 820, ic) for i, (ic, h, s) in enumerate(cons)) + '</div>' +
        f'<div id="lc-n" style="margin-top:30px">{note("lc-nn", "environment.ts is compiled into the bundle: configuration, not a secret store", AM, fs=32)}</div>')
tw = "".join(rv(f"#lc-{i}", A(bi, p, 1 + 3 * i)) for i, p in enumerate(["Someone copies the key", "They skip your rate limits", "They bypass your prompts", "And you can't rotate"]))
tw += rv("#lc-n", A(bi, "Environment files in Angular", 12))
plain(bi, d, "leak-consequences", body, tw)

# ── 18-21 · the right path ────────────────────────────────────────────────────
bi, d = blk(18)
steps = [("Browser", "localhost:4300", AR), ("/api", "same origin", AM), ("Backend", "checks · builds prompt · 🔑", C), ("Provider", "OpenAI · Claude", G)]
body = kick("The path we use instead", G) + '<div style="display:flex;align-items:center;gap:0;margin-top:60px;justify-content:center">'
for i, (n, s, c) in enumerate(steps):
    body += card(f"rp-{i}", n, s, c, 360)
    if i < 3:
        body += f'<div id="rp-x{i}" style="width:70px;height:6px;margin:0 6px;background:linear-gradient(90deg,{c},{steps[i + 1][2]});box-shadow:0 0 14px {c};border-radius:3px;transform-origin:left center"></div>'
body += ('</div><div style="display:flex;gap:20px;margin-top:56px;justify-content:center">' + note("rp-n1", "One origin for the browser", AR, fs=34) + note("rp-n2", "One place for secrets", C, fs=34) + '</div>')
tw = ""
for i, p in enumerate(["The browser calls its own origin", "slash API", "The backend receives it", "calls the provider"]):
    t = A(bi, p, 1 + 2 * i)
    tw += rv(f"#rp-{i}", t)
    if i:
        tw += f"tl.fromTo('#rp-x{i - 1}', {{scaleX: 0}}, {{scaleX: 1, duration: 0.4, ease: 'power2.out', immediateRender: true}}, {t - 0.2:.2f});\n"
tw += rv("#rp-n1", A(bi, "One origin for the browser", 9)) + rv("#rp-n2", A(bi, "one place for secrets", 10))
plain(bi, d, "right-path", body, tw)

bi, d = blk(19)
trap2(bi, d, "bff", "Backend for frontend · not a generic proxy", C, [("Generic proxy: the browser sends a raw prompt and model", "Application operations: POST /api/triage { text }"),
                    ("The browser picks parameters", "The backend decides instructions, model, limits, format"),
                    ("Security bolted on later", "A whole class of attacks closed by design")],
     ["It isn't a generic proxy", "it decides the instructions", "That one decision closes"])

bi, d = blk(20)
_pxc = code_html("pxc", "proxy.conf.json", ["{", "  \"/api\": {", "    \"target\": \"http://localhost:3100\",", "    \"secure\": false", "  }", "}"], width=900, height=440, fs=34)
body = (kick("lab/client/proxy.conf.json · real file") + '<div style="display:flex;gap:40px;align-items:center;margin-top:26px">' +
        f'<div id="px-c" style="width:900px">{_pxc}</div>'
        '<div style="display:flex;flex-direction:column;gap:18px">' + card("px-a", ":4300 Angular dev server", "the only origin the browser sees", AR, 700) +
        card("px-b", "/api/* → :3100 backend", "forwarded by the dev server", C, 700) + card("px-d", "production", "reverse proxy or one deployment", G, 700) + '</div></div>')
tw = rv("#px-c", A(bi, "This small proxy file", 1.5)) + mark("#pxc-1", A(bi, "every request that starts", 2), HC) + mark("#pxc-2", A(bi, "on port 3100", 3), HC)
tw += rv("#px-a", A(bi, "on port 4300", 4)) + rv("#px-b", A(bi, "never learns where", 6)) + rv("#px-d", A(bi, "In production", 8))
plain(bi, d, "proxy", body, tw)

bi, d = blk(21)
tree = [("client/", "Angular app + proxy.conf.json", AR, "Client holds"), ("server/src/ai/", "contract · adapters · selection", G, "an AI folder"),
        ("server/src/http/", "routes · request-log middleware", C, "HTTP for routes"), ("server/src/triage/", "the first feature", C, "triage for the first"),
        ("server/src/config.ts", "validated config · Secret", AM, "a config file"), ("experiments/", "the leak demo", R, "Experiments holds"), ("runs/", "every real output in these videos", V, "And runs keeps")]
body = (kick("Real run · lab/runs/l01-run6-layout.txt (summarised)") + '<div style="display:flex;flex-direction:column;gap:12px;margin-top:24px">' +
        "".join(f'<div id="ly-{i}" style="display:flex;gap:24px;align-items:center"><span class="panel mono" style="width:620px;padding:12px 22px;font-size:32px;color:{c};border-color:{c}">lab/{p}</span>'
                f'<span class="h2" style="font-size:32px">{E(s)}</span></div>' for i, (p, s, c, _) in enumerate(tree)) + '</div>')
tw = "".join(rv(f"#ly-{i}", A(bi, ph, 1 + 1.6 * i)) for i, (_, _, _, ph) in enumerate(tree))
plain(bi, d, "layout", body, tw)

# ── 22-27 · configuration ─────────────────────────────────────────────────────
bi, d = blk(22)
_blk1 = code_html("efc", "server/package.json", ["\"start\": \"node --env-file-if-exists=.env --import tsx src/main.ts\""], width=1610, height=140, fs=28)
body = (kick("Two files · one rule") + '<div style="display:flex;gap:34px;margin-top:26px">' +
        f'<div id="ef-a" style="width:820px">{code_html("efa", ".env.example  ✓ committed", ["AI_PROVIDER=openai            # openai | claude", "OPENAI_API_KEY=sk-...your-key...", "OPENAI_MODEL=gpt-6-luna", "ANTHROPIC_API_KEY=            # empty = mock", "ANTHROPIC_MODEL=claude-haiku-5-5", "PORT=3100"], width=820, height=400, fs=26)}</div>'
        f'<div id="ef-b" style="width:760px">{code_html("efb", ".env  🔒 in .gitignore", ["AI_PROVIDER=openai", "OPENAI_API_KEY=•••••••••••• (yours)", "OPENAI_MODEL=gpt-6-luna", "PORT=3100"], width=760, height=300, fs=26)}</div></div>' +
        f'<div id="ef-c" style="margin-top:26px">{_blk1}</div>')
tw = rv("#ef-a", A(bi, "The .env.example file", 1)) + rv("#ef-b", A(bi, "The .env file holds", 4)) + rv("#ef-c", A(bi, "The server starts", 7))
plain(bi, d, "env-files", body, tw)

bi, d = blk(23)
slide(bi, d, "env-prod", "Production · same variables, different source", [
    ("1", "Platform secret store", "injected into the server process at start", C),
    ("2", "Separate keys: dev · staging · prod", "a leaked dev key can't touch production", V),
    ("3", "Short access list", "few people can read production secrets", AM),
    ("4", "Rotation without a code change", "plan it before the worst day of the year", G),
    ("5", "A spending limit per key", "where your provider supports it", R)],
    ["hosting platform's secret store", "Use separate keys", "Keep the list", "plan rotation", "where your provider supports"], colour=C)

CFG_SECRET = ["export class Secret {", "  readonly #value: string;", "  constructor(value: string) { this.#value = value; }", "  reveal(): string { return this.#value; }",
              "  toString() { return '[redacted]'; }", "  toJSON() { return '[redacted]'; }", "  [inspect.custom]() { return 'Secret([redacted])'; }", "}"]
bi, d = blk(24)
code(bi, d, "config-secret", "lab/server/src/config.ts · real code", "config.ts", CFG_SECRET, "This is the new config file",
     marks=[(1, "private field", HV), (4, "in a string", HG), (5, "in JSON", HG), (6, "console.log it", HG), (3, "Only one method", HR)], fs=32,
     callouts=[(3, "adapters call it once", R)], cos=["only the provider adapters"])

bi, d = blk(25)
code(bi, d, "config-schema", "lab/server/src/config.ts · the environment schema", "config.ts", [
    "const optionalSecret = z.string().trim().optional().transform((v) => (v ? new Secret(v) : undefined));",
    "",
    "const EnvSchema = z.object({",
    "  AI_PROVIDER: z.enum(['openai', 'claude']).default('openai'),",
    "  OPENAI_API_KEY: optionalSecret,",
    "  OPENAI_MODEL: z.string().min(1).default('gpt-6-luna'),",
    "  ANTHROPIC_API_KEY: optionalSecret,",
    "  PORT: z.coerce.number().int().min(1).max(65535).default(3100),",
    "}).superRefine((env, ctx) => {",
    "  if (env.AI_PROVIDER === 'openai' && !env.OPENAI_API_KEY) {",
    "    ctx.addIssue({ code: 'custom', path: ['OPENAI_API_KEY'],",
    "      message: 'required when AI_PROVIDER=openai (put it in server/.env)' });",
    "  }",
    "});"], "a Zod schema", marks=[(3, "must be OpenAI or Claude", HC), (0, "Keys are trimmed", HV), (5, "Model names have defaults", HC),
                                   (7, "The port number is coerced", HC), (9, "And one rule", HR)], fs=26)

bi, d = blk(26)
code(bi, d, "config-load", "lab/server/src/config.ts · fail fast", "config.ts", [
    "export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {",
    "  const parsed = EnvSchema.safeParse(env);",
    "  if (!parsed.success) {",
    "    // Name the variable and the rule. Never echo the value.",
    "    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);",
    "    throw new ConfigError(`Invalid server configuration:\\n${lines.join('\\n')}`);",
    "  }",
    "  return parsed.data;",
    "}"], "loadConfig parses", marks=[(1, "once, at startup", HC), (4, "lists every problem", HV), (3, "never the value", HR)], fs=30,
     callouts=[(6, "every problem, no values", AM)], cos=["That's the difference"])

bi, d = blk(27)
log(bi, d, "run-failfast", "Real run · lab/runs/l01-run2-failfast.txt", [
    cmd("OPENAI_API_KEY= npm start"),
    ("out", "> node --env-file-if-exists=.env --import tsx src/main.ts"),
    ("err", "Invalid server configuration:"),
    ("err", "  - OPENAI_API_KEY: required when AI_PROVIDER=openai (put it in server/.env)"),
    ("warn", "exit code: 1")],
    ["I started the server", "Node doesn't overwrite", "one clear line", "one clear line", "Exit code one"], title=GB,
    stamp_text="FAILS FAST", stamp_phrase="No stack trace", scol=G)

# ── 28-30 · health and request IDs ────────────────────────────────────────────
bi, d = blk(28)
code(bi, d, "health-code", "lab/server/src/config.ts + http/app.ts · real code", "config.ts · app.ts", [
    "export function describeConfig(c: AppConfig) {",
    "  return {",
    "    provider: c.AI_PROVIDER,",
    "    openai: { key: c.OPENAI_API_KEY ? 'set' : 'missing', model: c.OPENAI_MODEL },",
    "    anthropic: { key: c.ANTHROPIC_API_KEY ? 'set' : 'missing (Claude runs as a labelled mock)', ... },",
    "    port: c.PORT,",
    "  };",
    "}",
    "",
    "app.get('/api/health', (_req, res) => {",
    "  // Presence of configuration, never values: this endpoint is reachable from the browser.",
    "  res.json({ ok: true, provider: provider.name, model: provider.model, uptimeS, config });",
    "});"], "describeConfig turns", marks=[(3, "presence only", HG), (9, "The health endpoint returns", HC), (10, "reachable from outside", HR)], fs=26)

bi, d = blk(29)
_hhb = code_html("hhb", "response body", ["{", "  \"ok\": true,", "  \"provider\": \"openai\",", "  \"model\": \"gpt-6-luna\",", "  \"uptimeS\": 6,", "  \"config\": {", "    \"openai\": { \"key\": \"set\", ... },", "    \"anthropic\": { \"key\": \"missing (Claude", "        runs as a labelled mock)\" },", "    \"port\": 3100 } }"], width=900, height=520, fs=24)
body = (kick("Real run · lab/runs/l01-run3-health.txt (JSON pretty-printed)", G) + '<div style="display:flex;gap:26px;margin-top:22px">' +
        f'<div id="hh-a">{term_html("hha", X([cmd("curl -s -i localhost:3100/api/health"), ("ok", "HTTP/1.1 200 OK"), ("gold", "x-request-id: 04c63414"), ("out", "Content-Type: application/json"), ("out", "(no x-powered-by header)"), ("out", ""), cmd("curl … /api/nope"), ("warn", "404")]), title=GB, height=520, width=760, prompt="")}</div>'
        f'<div id="hh-b">{_hhb}</div></div>')
tw = rv("#hh-a", 0.3) + show("#hha-0", 0.5) + show("#hha-1", A(bi, "Status 200", 0.8)) + rv("#hh-b", A(bi, "Provider OpenAI", 1.5))
tw += mark("#hhb-4", A(bi, "uptime 6 seconds", 3), HC) + mark("#hhb-6", A(bi, "OpenAI key: set", 4), HG) + mark("#hhb-7", A(bi, "Anthropic key: missing", 5), HV)
tw += show("#hha-2", A(bi, "x-request-id is there", 7)) + show("#hha-3", A(bi, "x-request-id is there", 7) + 0.2) + show("#hha-4", A(bi, "x-powered-by is gone", 8))
tw += show("#hha-5", A(bi, "A request to an unknown", 10)) + show("#hha-6", A(bi, "A request to an unknown", 10) + 0.2) + show("#hha-7", A(bi, "returned 404", 11))
plain(bi, d, "run-health", body, tw)

bi, d = blk(30)
code(bi, d, "request-log", "lab/server/src/http/request-log.ts · real code", "request-log.ts", [
    "export function requestLog(log: (line: string) => void = console.log): RequestHandler {",
    "  return (req, res, next) => {",
    "    const id = randomUUID().slice(0, 8);",
    "    const started = performance.now();",
    "    res.setHeader('x-request-id', id);",
    "    res.on('finish', () => {",
    "      log(`[http] id=${id} ${req.method} ${req.path} status=${res.statusCode} ms=${...}`);",
    "    });",
    "    next();",
    "  };",
    "}"], "comes from a small middleware", marks=[(2, "short random ID", HC), (4, "response header", HV), (6, "one log line", HG)], fs=29,
     callouts=[(7, "metadata only", G), (9, "logs get copied into tickets and chat", AM)], cos=["Metadata only", "Logs get copied"])

# ── 31-34 · the proof ─────────────────────────────────────────────────────────
bi, d = blk(31)
stats = [("13", "requests from the page", C, "13 requests in total"), ("1", "host: localhost:4300", AR, "One host contacted"),
         ("0", "to api.openai.com", G, "Requests to the OpenAI API"), ("0", "to api.anthropic.com", G, "Requests to the Anthropic API")]
body = (kick("Real run · lab/runs/l01-run5-browser-network.txt", G) + '<div style="display:flex;gap:22px;margin-top:34px">' +
        "".join(f'<div id="nw-{i}" class="panel" style="width:405px;padding:30px 26px;text-align:center;border-color:{c}"><div class="h1" style="font-size:150px;line-height:1;color:{c};text-shadow:0 0 40px {c}">{n}</div>'
                f'<div class="h2" style="font-size:30px;margin-top:12px">{E(s)}</div></div>' for i, (n, s, c, _) in enumerate(stats)) + '</div>' +
        f'<div id="nw-n" style="margin-top:34px">{note("nw-nn", "Headless Chrome · real Angular app · real triage click", C, fs=30)}</div>')
tw = rv("#nw-n", A(bi, "I opened the real Angular app", 1))
tw += "".join(f"tl.fromTo('#nw-{i}', {{opacity: 0, rotationY: -80, z: -300, transformPerspective: 1200}}, {{opacity: 1, rotationY: 0, z: 0, duration: 0.8, ease: 'back.out(1.6)', immediateRender: true}}, {A(bi, p, 4 + 2 * i):.2f});\n"
              for i, (_, _, _, p) in enumerate(stats))
plain(bi, d, "run-network", body, tw)

bi, d = blk(32)
body = (f'<div style="position:absolute;left:120px;top:110px">{kick("Real run · one request ID, two sides", V)}</div>' +
        f'<div id="co-a" class="panel" data-layout-allow-overlap style="position:absolute;left:120px;top:240px;width:760px;padding:24px 28px;border-color:{AR}">'
        f'<div class="kicker" style="color:{AR}">Browser · l01-run5</div><div class="mono" style="font-size:30px;margin-top:16px;line-height:1.6">POST /api/triage<br>status=200<br>x-request-id=<span style="color:{AM};font-weight:800">557be869</span></div></div>'
        f'<div id="co-b" class="panel" data-layout-allow-overlap style="position:absolute;left:1000px;top:420px;width:800px;padding:24px 28px;border-color:{C}">'
        f'<div class="kicker" style="color:{C}">Server · l01-server.log</div><div class="mono" style="font-size:28px;margin-top:16px;line-height:1.6">[http] id=<span style="color:{AM};font-weight:800">557be869</span><br>POST /api/triage status=200<br>ms=<span style="color:{AM};font-weight:800">5840</span></div></div>'
        + beam("co-l", 880, 400, 1000, 520, AM) +
        f'<div id="co-n" data-layout-allow-overlap style="position:absolute;left:120px;top:720px">{note("co-nn", "“It was slow” → find the line → see why", AM, fs=34)}</div>' +
        f'<div id="co-e" data-layout-allow-overlap style="position:absolute;left:1000px;top:720px">{note("co-ee", "Angular error screen: “Reference 557be869”", AR, fs=34)}</div>')
tw = rv("#co-a", A(bi, "The one API call", 0.5)) + rv("#co-b", A(bi, "here's the server log line", 4)) + beam_on("co-l", A(bi, "with the same ID", 5))
tw += glow("#co-a", A(bi, "joined by one ID", 8), AM) + glow("#co-b", A(bi, "joined by one ID", 8), AM) + rv("#co-n", A(bi, "When a user says", 9)) + rv("#co-e", A(bi, "You can even show", 12))
plain(bi, d, "run-correlate", body, tw)

bi, d = blk(33)
body = (kick("Real run · the page after the click", G) + '<div style="display:flex;gap:30px;align-items:center;margin-top:22px">' + pic("rr", ["01-triaged"], 1150) +
        '<div style="display:flex;flex-direction:column;gap:16px;width:500px">' + note("rr-a", "billing · high · frustrated · refund requested", C, fs=30) +
        note("rr-b", "model call on the server", G, fs=30) + note("rr-c", "key never in the browser", AM, fs=30) + '</div></div>')
tw = rv("#rr", 0.3) + fx_tilt("#rr", 0.4) + rv("#rr-a", A(bi, "billing", 2)) + rv("#rr-b", A(bi, "happened on the server", 4)) + rv("#rr-c", A(bi, "the browser never saw", 5))
plain(bi, d, "run-result", body, tw)

# ── 34 · lifecycle ────────────────────────────────────────────────────────────
bi, d = blk(34)
life = [("click", "Angular", AR, "The click becomes"), ("proxy", ":4300 → :3100", AM, "The proxy forwards"), ("request ID", "middleware", C, "assigns an ID"),
        ("validate body", "route", C, "validates the body"), ("size check", "service", C, "checks the ticket's size"), ("model call", "provider adapter", G, "calls the model"),
        ("re-validate", "own schema", V, "validated again"), ("log + reply", "one line", AM, "Then one log line")]
body = kick("One request, end to end · the path every feature follows") + '<div style="display:flex;gap:12px;margin-top:40px">'
for i, (n, s, c, _) in enumerate(life):
    body += (f'<div id="lf-{i}" class="panel" style="width:196px;height:170px;padding:16px 14px;border-color:{c};display:flex;flex-direction:column;justify-content:space-between">'
             f'<div class="mono" style="font-size:28px;color:{c}">{i + 1:02d}</div><div><div class="h2" style="font-size:28px">{n}</div><div class="body" style="font-size:24px">{s}</div></div></div>')
body += ('</div><div style="margin-top:44px"><div class="body" style="font-size:28px">server time for this request: 5,840 ms (l01-server.log)</div>'
         '<div style="display:flex;height:46px;margin-top:12px;border-radius:14px;overflow:hidden;width:1660px">'
         f'<div id="lf-own" style="width:3%;background:{C};transform-origin:left center"></div><div id="lf-mod" style="width:97%;background:linear-gradient(90deg,{G},#22c55e);transform-origin:left center;'
         f'display:flex;align-items:center;padding-left:24px" class="h2"><span style="font-size:28px;color:#06210f">model call ≈ almost all of it</span></div></div>'
         f'<div id="lf-n" class="h2" style="font-size:30px;margin-top:14px;color:{C}">everything we own: milliseconds (illustrative split, not measured per step)</div></div>')
tw = "".join(rv(f"#lf-{i}", A(bi, p, 1 + 1.4 * i)) for i, (_, _, _, p) in enumerate(life))
tw += f"tl.fromTo('#lf-own', {{scaleX: 0}}, {{scaleX: 1, duration: 0.4, immediateRender: true}}, {A(bi, 'Almost all of those', 13):.2f});\n"
tw += f"tl.fromTo('#lf-mod', {{scaleX: 0}}, {{scaleX: 1, duration: 1.2, ease: 'power2.out', immediateRender: true}}, {A(bi, 'Almost all of those', 13) + 0.3:.2f});\n"
tw += rv("#lf-n", A(bi, "Everything we own", 15))
plain(bi, d, "lifecycle", body, tw)

# ── 35-36 · tests ─────────────────────────────────────────────────────────────
bi, d = blk(35)
T = ["a missing key fails fast at startup and names the variable", "every config problem is reported at once, without echoing values",
     "a Secret never prints its value: string, JSON or console", "describeConfig reports presence, never values",
     "POST /api/chat streams normalized SSE events", "POST /api/triage rejects a malformed body with 400",
     "GET /api/health reports configuration without leaking the key, and tags the request",
     "a valid structured result passes runtime validation", "model output that breaks the schema is rejected, not trusted",
     "empty and oversized tickets never reach the provider", "provider selection is backend config; Claude without a key is a labelled mock"]
NEW = {0, 1, 2, 3, 6}
rows = [cmd('npx tsx --test --test-reporter=spec "src/**/*.test.ts"')] + [("ok" if i in NEW else "out", "✔ " + t) for i, t in enumerate(T)] + [("gold", "ℹ tests 11 · pass 11 · fail 0")]
ph = ["All of this is tested", "a missing key fails fast", "every config problem", "That a secret never prints", "That describeConfig reports", None, None,
      "And that the health endpoint", None, None, None, None, "11 tests pass"]
body = (kick("Real run · lab/runs/l01-run1-tests.txt (log lines omitted) · green = new today", G) + '<div style="margin-top:18px">'
        + logbox("ts", X(rows), title=GB, w=1720).replace("font-size:30px;line-height:1.5", "font-size:24px;line-height:1.42").replace("src/**/*", "src/<span>**</span>/*") + '</div>' + stamp_at("ts-s", "NO NETWORK · NO KEYS", G, 700, 150))
tw = rv("#ts", 0.3) + show("#ts-0", 0.5)
for k in range(1, len(rows)):
    p = ph[k] if k < len(ph) else None
    tw += show(f"#ts-{k}", A(bi, p, 1 + 0.4 * k) if p else 1.2 + 0.35 * k)
tw += stamp("ts-s", A(bi, "with no network and no keys", 3))
plain(bi, d, "tests", body, tw)

bi, d = blk(36)
code(bi, d, "test-detail", "lab/server/src/http/app.test.ts · the leak test", "app.test.ts", [
    "const FAKE = 'test-key-DO-NOT-USE-456';",
    "const server = createApp(new MockClaudeProvider(MOCK_TRIAGE),",
    "  describeConfig(loadConfig({ OPENAI_API_KEY: FAKE })), (l) => lines.push(l)).listen(0);",
    "const res = await fetch(`${base}/api/health`);",
    "const text = await res.text();",
    "assert.ok(!text.includes(FAKE), 'health must never contain a key');",
    "assert.equal(JSON.parse(text).config.openai.key, 'set');",
    "assert.equal(res.headers.get('x-powered-by'), null);"],
    "Look at the health test", marks=[(0, "a recognisable fake key", HV), (3, "calls the real endpoint", HC), (5, "appears nowhere", HG)], fs=29,
    callouts=[(5, "try to find the secret", G)], cos=["You prove it by trying"])

# ── 37-38 · errors, checklist ─────────────────────────────────────────────────
bi, d = blk(37)
trap2(bi, d, "errors", "Common errors · symptom → cause", AM, [("“Key missing” but .env has it", "Started from the wrong folder: .env not found"),
                       ("New key ignored", "An old one is set in your shell, and the shell wins"),
                       ("Cross-origin error in the browser", "Something bypasses /api and calls a host directly"),
                       (".env got committed", "Rotate the key first, then clean the history"),
                       ("“We cleaned the history, so we're safe”", "Old clones still hold the key: only rotation makes it useless")],
     ["The server says the key is missing", "Your new key is ignored", "The browser shows a cross-origin", "And the most expensive one", "Why that order"])

bi, d = blk(38)
checks = ["Keys only in server env or a secret manager", "Server refuses to start with invalid config", "Health and logs: presence, never values",
          "Every request has an ID that reaches the client", "The browser talks to one origin", "A test hunts for the secret in every response"]
ph = ["Keys live only", "The server refuses", "Health and logs show", "Every request has an ID", "The browser talks to one origin", "And a test tries"]
body = (kick("Production checklist · this layer", G) + '<div style="display:grid;grid-template-columns:repeat(2,820px);gap:16px;margin-top:26px">' +
        "".join(f'<div id="ck-{i}" class="panel" style="padding:18px 24px;display:flex;gap:18px;align-items:center;border-color:{G}">'
                f'<span id="ck-m{i}" style="flex:none;width:52px;height:52px;border-radius:50%;background:{G};color:#06210f;font-weight:900;font-size:32px;display:flex;align-items:center;justify-content:center">✓</span>'
                f'<span class="h2" style="font-size:31px">{E(c)}</span></div>' for i, c in enumerate(checks)) + '</div>')
tw = ""
for i, p in enumerate(ph):
    t = A(bi, p, 1 + 2 * i)
    tw += rv(f"#ck-{i}", t) + f"tl.fromTo('#ck-m{i}', {{scale: 0, rotation: -90}}, {{scale: 1, rotation: 0, duration: 0.4, ease: 'back.out(3)', immediateRender: true}}, {t + 0.4:.2f});\n"
plain(bi, d, "checklist", body, tw)

# ── 39-41 · interview, challenge ──────────────────────────────────────────────
def qa(bi, d, sid, items):
    """items: (question, answer, q_phrase, a_phrase)."""
    body = kick("Interview questions", V) + '<div style="display:flex;flex-direction:column;gap:22px;margin-top:26px">'
    for i, (q, a, _, _) in enumerate(items):
        body += (f'<div id="{sid}-q{i}" class="panel" style="padding:20px 28px;display:flex;gap:20px;align-items:center;border-color:{V}">'
                 f'<span style="flex:none;width:60px;height:60px;border-radius:18px;background:{V};color:#fff;font-weight:900;font-size:32px;display:flex;align-items:center;justify-content:center">Q</span>'
                 f'<span class="h2" style="font-size:34px">{E(q)}</span></div>'
                 f'<div id="{sid}-a{i}" class="panel" style="padding:18px 28px;margin-left:80px;display:flex;gap:20px;align-items:center;border-color:{G}">'
                 f'<span style="flex:none;width:54px;height:54px;border-radius:16px;background:{G};color:#06210f;font-weight:900;font-size:30px;display:flex;align-items:center;justify-content:center">A</span>'
                 f'<span class="body" style="font-size:31px;color:#e9e6ff">{E(a)}</span></div>')
    body += '</div>'
    tw = ""
    for i, (_, _, qp, ap) in enumerate(items):
        tw += rv(f"#{sid}-q{i}", A(bi, qp, 1 + 6 * i))
        tw += (f"tl.fromTo('#{sid}-a{i}', {{opacity: 0, rotationX: -90, transformPerspective: 1000, transformOrigin: '50% 0%'}}, "
               f"{{opacity: 1, rotationX: 0, duration: 0.6, ease: 'back.out(1.6)', immediateRender: true}}, {A(bi, ap, 3 + 6 * i):.2f});\n")
    plain(bi, d, sid, body, tw)


bi, d = blk(39)
qa(bi, d, "interview-1", [("Why can't Angular call a provider directly, even with a restricted key?",
                           "The restriction protects the provider, not you: anyone with the key spends your quota, skips your validation and tenant rules, and looks like your users.",
                           "Question one", "Because the restriction")])
bi, d = blk(40)
qa(bi, d, "interview-2", [("What should a health endpoint return?", "Status, version or uptime, and which dependencies are configured: presence, not values.", "Question two", "Enough to tell"),
                          ("Why validate configuration at startup?", "A bad deploy should fail immediately and loudly, not on the first customer request at 2 a.m.", "And question three", "Because a bad deploy")])

bi, d = blk(41)
body = (kick("Your challenge", AM) + f'<div id="ch-a" class="panel" style="margin-top:24px;padding:28px 34px;border-color:{AM}"><div class="h2" style="font-size:40px">1 · Add <span class="mono" style="color:{AM}">version</span> to /api/health, read from package.json</div>'
        f'<div class="h2" style="font-size:40px;margin-top:18px">2 · A test that starts the app with a fake key and searches <span style="color:{AM}">every response from every route</span></div></div>'
        f'<div id="ch-b" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{G}"><div class="kicker" style="color:{G}">Done when</div>'
        f'<div class="h2" style="font-size:36px;margin-top:12px">the test fails if you put the key into any response, and passes once you take it out</div></div>')
tw = rv("#ch-a", A(bi, "Add a version field", 1)) + rv("#ch-b", A(bi, "You're done when", 6))
plain(bi, d, "challenge", body, tw)

# ── 42-44 · checkpoint, recap, next ───────────────────────────────────────────
bi, d = blk(42)
log(bi, d, "checkpoint", "Git checkpoint · github.com/ui-mumtaz/angular-ai-engineer", [
    cmd("git log --oneline -1"),
    ("gold", "a660ba5 Lesson 1 lab: validated config with redacted secrets, request ids,"), ("gold", "health endpoint, key-leak experiment"),
    ("out", "  lab/server/src/config.ts · config.test.ts · http/request-log.ts · http/app.ts"),
    ("out", "  lab/experiments/l01-key-leak/ · lab/runs/l01-run1..6 · l01-server.log")],
    ["The checkpoint", "validated config", "request IDs", "health endpoint", "key-leak experiment"], title="Git Bash · ANGULAR AI ENGINEER", w=1720)

bi, d = blk(43)
slide(bi, d, "recap", "Recap", [
    ("5", "layers · the backend owns trust", "client · backend · provider · data · quality & ops", C),
    ("3", "trust boundaries", "secrets cross none of them", V),
    ("🔑", "A key in Angular is a key in public", "minified ≠ hidden", R),
    ("✓", "Config validated at startup", "never printed", G),
    ("ID", "One request ID", "joins what the user saw to what the server did", AM)],
    ["An AI application is five layers", "There are three trust boundaries", "A key in Angular", "Configuration is validated", "And one request ID"], colour=V)

bi, d = blk(44)
body = (f'<div style="text-align:center;align-self:center">'
        f'<div class="kicker" id="ou-k" style="color:{V}">Next · Lesson 2</div>'
        f'<div class="h1" id="ou-h" style="font-size:78px;margin-top:18px">LLM fundamentals:<br>tokens, context windows, inference, limits</div>'
        f'<div class="body" id="ou-s" style="margin-top:22px;font-size:36px">real token counts · real costs</div>'
        f'<div id="ou-c" class="chip" style="margin-top:44px;font-size:36px;border-color:{AR};align-self:center">Subscribe · AI Learning Stack</div></div>')
tw = rv("#ou-k", 0.3) + kin("ou-h", 0.6, 0.06) + rv("#ou-s", A(bi, "We'll count real tokens", 4)) + rv("#ou-c", A(bi, "Subscribe", 6))
plain(bi, d, "next", body, tw)
