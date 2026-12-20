def logbox(lid, rows, title="terminal", w=1500):
    return f'<div id="{lid}">{term_html(lid, rows, title=title, height=110 + 46 * max(1, len(rows)), width=w, prompt="")}</div>'


def esc(rows):
    return [(k, _html.escape(t)) for k, t in rows]


def chips(pfx, items):
    return "".join(f'<span class="chip" id="{pfx}-{i}" style="border-color:{c}">{t}</span>' for i, (t, c) in enumerate(items))


def box(pid, label, colour, w=300, sub=""):
    s = f'<div class="body" style="font-size:28px;margin-top:8px">{sub}</div>' if sub else ""
    return (f'<div class="panel" id="{pid}" style="padding:20px 18px;width:{w}px;text-align:center;border-color:{colour};border-width:2px">'
            f'<div class="h2" style="font-size:30px;color:{colour}">{label}</div>{s}</div>')


def pic(pid, files, w, url=PR):
    """A browser frame with REAL screenshots of the built app."""
    iw, ih = SIZES[files[0]]
    h = round(w * ih / iw)
    imgs = "".join(f'<img id="{pid}-{k}" src="assets/{f}.png" style="position:absolute;left:0;top:0;width:{w}px;height:{h}px{";opacity:0" if k else ""}" />'
                   for k, f in enumerate(files))
    top = (f'<div style="height:44px;background:rgba(255,255,255,.07);display:flex;align-items:center;padding:0 18px" class="mono muted"><span id="{pid}-url" data-layout-ignore style="font-size:24px;white-space:nowrap;overflow:hidden">{url}</span></div>')
    return (f'<div class="panel" id="{pid}" style="width:{w}px;flex-shrink:0;overflow:hidden;background:#ffffff;padding:0">'
            f'{top}<div style="position:relative;width:{w}px;height:{h}px">{imgs}</div></div>')


def row(*items, gap=28, top=0):
    return f'<div style="display:flex;gap:{gap}px;align-items:flex-start;justify-content:center;margin-top:{top}px">{"".join(items)}</div>'


def col(*items, gap=16):
    return f'<div style="display:flex;flex-direction:column;gap:{gap}px;flex:1;min-width:0">{"".join(items)}</div>'


_codebox = codebox


def codebox(cid, filename, lines, **kw):
    return f'<div id="{cid}">{_codebox(cid, filename, lines, **kw)}</div>'


def stamp_at(sid_, text, colour, top, right=120):
    return stamp_html(sid_, text, colour).replace("right:120px;top:110px", f"right:{right}px;top:{top}px")


def card_list(pfx, items, w=1300):
    return "".join(f'<div class="panel" id="{pfx}-{i}" style="padding:16px 28px;border-color:{c};border-width:2px;display:flex;gap:24px;align-items:center;width:{w}px">'
                   f'<div class="h1" style="font-size:48px;color:{c}">{n}</div><div><div class="h2" style="font-size:34px">{_html.escape(t)}</div><div class="body" style="font-size:28px">{_html.escape(s)}</div></div></div>'
                   for i, (n, t, s, c) in enumerate(items))


def boxes_row(pfx, items, w=400, gap=18, top=26):
    return f'<div style="display:flex;gap:{gap}px;margin-top:{top}px;justify-content:center">{"".join(box(f"{pfx}-{i}", t, c, w, s) for i, (t, c, s) in enumerate(items))}</div>'


def lines_show(pfx, bi, n, phrases, fb=1.0):
    """show line k of a log box at the phrase given for it (None = 0.35 s after the previous one)."""
    out, t = "", None
    for k in range(n):
        p = phrases[k] if k < len(phrases) else None
        t = anchor(bi, p, fallback=fb + k) if p else (t + 0.35 if t is not None else fb)
        out += show(f"#{pfx}-{k}", t)
    return out



def A(bi, p, fb):
    return anchor(bi, p, fallback=fb)


def trap(bi, d, sid, items, phrases):
    """items: (wrong, right) pairs."""
    rows = "".join(f'<div style="display:flex;gap:18px;align-items:stretch" id="tr-{i}">'
                   f'<div class="panel" style="width:680px;padding:16px 24px;border-color:{R};border-width:2px"><div class="h2" style="font-size:30px;color:{R}">✗ {_html.escape(w_)}</div></div>'
                   f'<div class="panel" style="width:780px;padding:16px 24px;border-color:{G};border-width:2px"><div class="h2" style="font-size:30px;color:{G}">✓ {_html.escape(r_)}</div></div></div>'
                   for i, (w_, r_) in enumerate(items))
    body = f"""<div class="kicker" style="color:{R}">The trap · the answer that sounds right</div>
      <div style="display:flex;flex-direction:column;gap:18px;margin-top:34px;align-items:center">{rows}</div>"""
    tw = "".join(rv(f"#tr-{i}", A(bi, p, 1 + 4 * i)) for i, p in enumerate(phrases))
    scenes.append((sid, bi, scene(sid, d, body, tw)))


def slide(bi, d, sid, kicker, items, phrases, title=None, colour=B, w=1400):
    """items: (n, head, sub, colour) cards; phrases: anchor per card."""
    t = f'<div class="h1" id="sl-h" style="font-size:64px;margin-top:16px">{title}</div>' if title else ""
    body = f"""<div class="kicker" style="color:{colour}">{kicker}</div>{t}
      <div style="display:flex;flex-direction:column;gap:14px;margin-top:26px;align-items:center">{card_list("sl", items, w=w)}</div>"""
    tw = (rv("#sl-h", 0.3) if title else "") + "".join(rv(f"#sl-{i}", A(bi, p, 1 + 3 * i)) for i, p in enumerate(phrases))
    scenes.append((sid, bi, scene(sid, d, body, tw)))


def code(bi, d, sid, kicker, fname, lines, first, marks=(), fs=30, width=1650, callouts=(), cos=()):
    """marks: (line, phrase, colour); cos: phrase per callout."""
    body = f"""<div class="kicker">{kicker}</div>{codebox("cb", fname, lines, fs=fs, width=width, callouts=callouts)}"""
    tw = rv("#cb", A(bi, first, 0.3))
    for li, p, c in marks:
        tw += mark(f"#cb-{li}", A(bi, p, 2 + li), c)
    for k, p in enumerate(cos):
        tw += callout("cb", k, A(bi, p, 3 + 2 * k) + 0.3)
    scenes.append((sid, bi, scene(sid, d, body, tw)))


def log(bi, d, sid, kicker, rows, phrases, colour=Y, title="terminal", stamp_text=None, stamp_phrase=None, scol=None, w=1700):
    body = f"""<div class="kicker" style="color:{colour}">{kicker}</div>{logbox("lg", rows, title=title, w=w)}"""
    if stamp_text:
        body += stamp_at("lg-s", stamp_text, scol or R, 150 + 46 * max(5, len(rows)) + 190)
    tw = rv("#lg", A(bi, phrases[0], 0.3)) + lines_show("lg", bi, len(rows), phrases)
    if stamp_text:
        tw += stamp("lg-s", A(bi, stamp_phrase, 5))
    scenes.append((sid, bi, scene(sid, d, body, tw)))


