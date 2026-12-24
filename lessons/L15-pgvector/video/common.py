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

import sys; sys.dont_write_bytecode = True; sys.path.insert(0, r"C:\AI\AI Video Editor\Tools\brand-kit")
import brand_kit
P = "angular-ai-engineer"


# ── short forms (from Lesson 11 on): one call per scene, every item carries its spoken phrase ──
def T2(sid, kicker, col, items):
    """items: (wrong, right, phrase)"""
    bi, d = S(sid); trap2(bi, d, sid, kicker, col, [(a, b) for a, b, _ in items], [p for *_, p in items])


def LG(sid, kicker, rows, w=1700, title="lab/server", colour=C):
    """rows: (kind, text, phrase or None)"""
    bi, d = S(sid); log(bi, d, sid, kicker, [cmd(t) if k == "cmd" else (k, t) for k, t, _ in rows], [p for *_, p in rows], w=w, title=title, colour=colour)


def SL(sid, kicker, items, colour=C, w=1500):
    """items: (head, sub, colour, phrase)"""
    bi, d = S(sid); slide(bi, d, sid, kicker, [(str(i + 1), h, s, c) for i, (h, s, c, _) in enumerate(items)], [p for *_, p in items], colour=colour, w=w)


def CD(sid, kicker, fname, lines, first, marks, fs=40):
    bi, d = S(sid); assert max(map(len, lines)) * fs <= 2480, (sid, max(map(len, lines)) * fs)
    code(bi, d, sid, kicker, fname, lines, first, marks=marks, fs=fs)


def FL(sid, kicker, col, items, w=470, gap=90, foot=None):
    """items: (title, sub, colour, phrase); foot: (text, colour, phrase)"""
    bi, d = S(sid); pid = sid + "-f"
    body = kick(kicker, col) + '<div style="margin-top:60px">' + flow(pid, [i[:3] for i in items], 0, w, gap) + '</div>'
    tw = flow_on(pid, bi, [i[3] for i in items], 1, 3)
    if foot:
        body += f'<div id="{pid}-n" style="margin-top:60px">{note(pid + "-nn", foot[0], foot[1], fs=44)}</div>'; tw += rv(f"#{pid}-n", A(bi, foot[2], 10))
    plain(bi, d, sid, body, tw)


def SC(sid, kicker, col, lines):
    """chat screen; lines: (kind, text, phrase)"""
    bi, d = S(sid); plain(bi, d, sid, kick(kicker, col) + screen(sid + "-s", [l[:2] for l in lines]), "".join(rv(f"#{sid}-s-{i}", A(bi, p, 1 + 3 * i) if p else .4) for i, (*_, p) in enumerate(lines)))


def BR(sid, kicker, col, rows, vmax, foot=None, w=1000, lab=330):
    """rows: (label, value, colour, text, phrase)"""
    bi, d = S(sid); pid = sid + "-b"
    body = kick(kicker, col) + '<div style="margin-top:64px">' + bars(pid, [r[:4] for r in rows], vmax, w=w, lab=lab) + '</div>'
    tw = bars_on(pid, bi, [r[4] for r in rows])
    if foot:
        body += f'<div id="{pid}-n" style="margin-top:60px">{note(pid + "-nn", foot[0], foot[1], fs=44)}</div>'; tw += rv(f"#{pid}-n", A(bi, foot[2], 10))
    plain(bi, d, sid, body, tw)


def BX(sid, kicker, col, panels, chips_=(), fs=42, w=1560):
    """big mono panels under each other, then chips. panels: (html, colour, phrase); chips_: (text, colour, phrase)"""
    bi, d = S(sid); body = kick(kicker, col) + '<div style="display:flex;flex-direction:column;gap:26px;margin-top:44px">'
    body += "".join(f'<div id="{sid}-p{i}" class="panel mono" style="width:{w}px;padding:28px 38px;font-size:{fs}px;line-height:1.4;border-color:{c}">{h}</div>' for i, (h, c, _) in enumerate(panels)) + '</div>'
    if chips_: body += '<div style="display:flex;gap:18px;margin-top:52px;flex-wrap:wrap">' + "".join(chip(f"{sid}-c{i}", t, c, 42) for i, (t, c, _) in enumerate(chips_)) + '</div>'
    plain(bi, d, sid, body, seq(bi, [(f"#{sid}-p{i}", p) for i, (*_, p) in enumerate(panels)] + [(f"#{sid}-c{i}", p) for i, (*_, p) in enumerate(chips_)], 1, 3))


def CR(sid, kicker, col, items, w=1500):
    """stacked cards: (head, sub, colour, icon, phrase)"""
    bi, d = S(sid); body = kick(kicker, col) + '<div style="display:flex;flex-direction:column;gap:26px;margin-top:44px">' + "".join(card(f"{sid}-{i}", h, s, c, w, ic) for i, (h, s, c, ic, _) in enumerate(items)) + '</div>'
    plain(bi, d, sid, body, seq(bi, [(f"#{sid}-{i}", p) for i, (*_, p) in enumerate(items)], 1, 3))


def INTRO(n, module, title):
    bi, d = S("brand-intro")
    body, tw = brand_kit.intro_parts("brandin", {"preset": P, "seconds": d, "series": f"MODULE {module} · LESSON {n}", "title": title,
        "cues": {"channel": A(bi, "AI Learning Stack", 1), "host": 1.5, "title": A(bi, f"to lesson {n}", 2.6) - 0.15}})
    plain(bi, d, "brandin", body, tw, fade_in=False)


def TITLE(kicker, head, chips_, size=120):
    bi, d = S("title")
    body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="ti-k" style="color:{V}">{kicker}</div>'
            f'<div id="ti-h" class="h1" style="font-size:{size}px;margin-top:22px;background:linear-gradient(90deg,#ffffff,#c7d2fe 55%,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent">{head}</div>'
            '<div style="display:flex;gap:20px;justify-content:center;margin-top:50px">' + "".join(chip(f"ti-n{i}", t, c, 40) for i, (t, c, _) in enumerate(chips_)) + '</div></div>')
    tw = rv("#ti-k", 0.2) + "tl.fromTo('#ti-h', {opacity: 0, rotationX: -70, z: -300, transformPerspective: 1200}, {opacity: 1, rotationX: 0, z: 0, duration: 0.9, ease: 'expo.out', immediateRender: true}, 0.3);\n"
    plain(bi, d, "title", body, tw + seq(bi, [(f"#ti-n{i}", p) for i, (*_, p) in enumerate(chips_)], 3, 2), fade_in=False)


def NEXT(n, module, title, sub, tp, sp, size=104):
    bi, d = S("next")
    body = (f'<div style="text-align:center;align-self:center"><div class="kicker" id="nx-k" style="color:{V}">Next · Lesson {n} · Module {module}</div><div id="nx-h" class="h1" style="font-size:{size}px;margin-top:20px;line-height:1.1">{title}</div>'
            f'<div id="nx-s" class="body" style="font-size:38px;margin-top:22px">{sub}</div></div>')
    plain(bi, d, "next", body, rv("#nx-k", 0.3) + flip("#nx-h", A(bi, tp, 1.5)) + rv("#nx-s", A(bi, sp, 4)))


def ENDING(n, title):
    bi, d = S("brand-ending")
    body, tw = brand_kit.ending_parts("brandout", {"preset": P, "seconds": d, "question": "Ask a question", "next_title": f"Lesson {n}: {title}", "signoff": f"See you in Lesson {n}",
        "cues": {"like": A(bi, "a like", 2), "subscribe": A(bi, "subscribe to", 3), "comment": A(bi, "ask your questions", 4.5), "next": A(bi, "I'll see you", 6.5) - 0.15, "signoff": A(bi, "in lesson", 7.5) - 0.15}})
    plain(bi, d, "brandout", body, tw)


def CHALLENGE(task, extra, done, tp, ep, dp):
    bi, d = S("challenge")
    body = (kick("Your challenge", AM) + f'<div id="ch-a" class="panel" style="margin-top:24px;padding:28px 34px;border-color:{AM};width:1600px"><div class="h2" style="font-size:42px">{task}</div></div>'
            f'<div id="ch-c" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{V};width:1600px"><div class="h2" style="font-size:36px">{extra}</div></div>'
            f'<div id="ch-b" class="panel" style="margin-top:22px;padding:24px 34px;border-color:{G};width:1600px"><div class="kicker" style="color:{G}">Done when</div><div class="h2" style="font-size:36px;margin-top:12px">{done}</div></div>')
    plain(bi, d, "challenge", body, rv("#ch-a", A(bi, tp, 1.5)) + rv("#ch-c", A(bi, ep, 5)) + rv("#ch-b", A(bi, dp, 12)))


def QA(sid, items):
    """(question, answer, question phrase, answer phrase)"""
    bi, d = S(sid); qa(bi, d, sid, items)
