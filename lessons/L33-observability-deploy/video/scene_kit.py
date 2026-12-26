# Shared scene helpers for lesson videos (exec'd by a scenes_X_Y.py file; uses rv/scene/anchor/... from build_lesson.py)
import html as _html

PROMPT = '<span class="muted">PS C:\\Users\\you\\projects&gt;</span> '


def blk(bi):
    return bi, ends[bi] - starts[bi]


def term_html(tid, rows, title="Windows PowerShell", height=560, width=1500, prompt=None):
    """rows: list of (kind, html). kind: cmd | out | ok | warn | err | gold | sel"""
    p = PROMPT if prompt is None else prompt
    colour = {"cmd": "#f5f7fa", "out": "#c9d4e3", "ok": "#4ade80", "warn": "#7c9dff", "err": "#ff6b81", "gold": "#7c9dff", "sel": "#9db4ff"}
    lines = "".join(
        f'<div id="{tid}-{i}" class="mono" style="font-size:30px;line-height:1.5;white-space:pre;color:{colour[k]};'
        f'{"font-weight:700;" if k in ("gold", "sel") else ""}opacity:0">{(p if k == "cmd" else "") + h}</div>'
        for i, (k, h) in enumerate(rows))
    return f"""
      <div class="panel" style="width:{width}px;height:{height}px;overflow:hidden;background:rgba(12,9,32,.82)">
        <div style="height:56px;background:rgba(255,255,255,.07);display:flex;align-items:center;gap:12px;padding:0 24px">
          <span style="width:16px;height:16px;border-radius:50%;background:#ff5f57"></span>
          <span style="width:16px;height:16px;border-radius:50%;background:#febc2e"></span>
          <span style="width:16px;height:16px;border-radius:50%;background:#28c840"></span>
          <span class="mono muted" style="font-size:28px;margin-left:12px">{title}</span>
        </div>
        <div style="padding:24px 32px">{lines}</div>
      </div>"""


def browser_html(url, inner, width=1500, height=600, bid="br"):
    return f"""
      <div class="panel" id="{bid}" style="width:{width}px;height:{height}px;overflow:hidden;background:#ffffff">
        <div style="height:56px;background:rgba(255,255,255,.07);display:flex;align-items:center;padding:0 24px" class="mono muted"><span style="font-size:28px">{url}</span></div>
        <div style="padding:48px 64px;color:#0d1726">{inner}</div>
      </div>"""


TOK = [(r"('[^']*')", '<span style="color:#a5e075">\\1</span>'),
       (r"\b(import|from|export|class|protected|readonly|const)\b", '<span style="color:#c792ea">\\1</span>'),
       (r"(@\w+)", '<span style="color:#7c9dff">\\1</span>')]


def code_html(cid, filename, lines, width=1500, height=600, fs=30):
    """Code editor panel; each line gets id {cid}-{i} so it can be highlighted or replaced."""
    import re as _re
    def hl(l):
        s = _html.escape(l)
        for pat, rep in TOK:
            s = _re.sub(pat, rep, s)
        return s or "&nbsp;"
    rows = "".join(f'<div id="{cid}-{i}" class="mono" style="font-size:{fs}px;line-height:1.55;white-space:pre;color:#e6edf6;padding:0 12px;border-radius:6px">{hl(l)}</div>'
                   for i, l in enumerate(lines))
    return f"""
      <div class="panel" style="width:{width}px;height:{height}px;overflow:hidden;background:rgba(12,9,32,.82)">
        <div style="height:56px;background:rgba(255,255,255,.045);display:flex;align-items:center;padding:0 24px;border-bottom:2px solid rgba(255,255,255,.1)">
          <span class="mono" style="font-size:28px;color:#f5f7fa;padding:8px 18px;background:rgba(12,9,32,.82);border-radius:8px 8px 0 0">{filename}</span></div>
        <div style="padding:24px 20px">{rows}</div>
      </div>"""


def type_in(sel, t, chars):
    """Typewriter reveal for one line (deterministic: clip-path with stepped ease)."""
    dur = min(1.6, 0.05 * chars + 0.2)
    return (f"tl.set('{sel}', {{opacity: 1}}, {max(0.05, t):.2f});\n"
            f"tl.fromTo('{sel}', {{clipPath: 'inset(0 100% 0 0)'}}, {{clipPath: 'inset(0 0% 0 0)', duration: {dur:.2f}, ease: 'steps({max(4, chars)})'}}, {max(0.05, t):.2f});\n")


def show(sel, t):
    return f"tl.fromTo('{sel}', {{opacity: 0}}, {{opacity: 1, duration: 0.2}}, {max(0.05, t):.2f});\n"


def mark(sel, t, colour="rgba(124,157,255,0.16)"):
    """Highlight a code line."""
    return f"tl.fromTo('{sel}', {{backgroundColor: 'rgba(0,0,0,0)'}}, {{backgroundColor: '{colour}', duration: 0.3}}, {max(0.05, t):.2f});\n"


def swap(sel, t, new_html):
    """Replace a line's content at time t (with a quick flash so the change is visible)."""
    import json as _json
    return (f"tl.set('{sel}', {{innerHTML: {_json.dumps(new_html)}}}, {max(0.05, t):.2f});\n"
            f"tl.fromTo('{sel}', {{backgroundColor: 'rgba(74,222,128,0.35)'}}, {{backgroundColor: 'rgba(74,222,128,0)', duration: 0.8, immediateRender: false, clearProps: 'backgroundColor'}}, {max(0.05, t):.2f});\n")
    # immediateRender:false → no green tint before the swap; clearProps → the element's own background comes back


def pop(sel, t):
    """A small 'look here' pulse."""
    return f"tl.to('{sel}', {{scale: 1.06, duration: 0.18, yoyo: true, repeat: 1, ease: 'power1.inOut'}}, {max(0.05, t):.2f});\n"


# ── v3 motion helpers (from Lesson 11.1) ─────────────────────────────────────────
def kin_html(kid, text, size=72, gold=(), extra_style=""):
    """Kinetic headline: every word is its own span (class kw) so kin() can fly them in one by one.
    gold: words (exact) to colour gold."""
    words = text.split()
    spans = "".join(
        f'<span class="kw" style="display:inline-block;margin-right:0.28em;{"color:#7c9dff;" if w.strip(".,:;!?") in gold else ""}">{w}</span>'
        for w in words)
    return f'<div id="{kid}" class="h1" style="font-size:{size}px;line-height:1.12;{extra_style}">{spans}</div>'


def kin(kid, t, stagger=0.09):
    """Fly the words of a kin_html headline in, one after another (deterministic, seek-safe)."""
    return (f"tl.fromTo('#{kid} .kw', {{opacity: 0, y: 50, z: -120, rotationX: -95, transformPerspective: 900, transformOrigin: '50% 100%'}}, "
            f"{{opacity: 1, y: 0, z: 0, rotationX: 0, duration: 0.7, stagger: {stagger}, ease: 'back.out(1.5)', immediateRender: true}}, {max(0.05, t):.2f});\n")


def codebox(cid, filename, lines, fs=30, width=1500, height=None, callouts=()):
    """code_html + animated callouts. callouts: (line_index, text, colour). Each callout is a label with an arrow,
    pinned to the right edge of its code line; show it with callout(cid, k, t)."""
    height = height or int(len(lines) * fs * 1.55 + 120)
    row = fs * 1.55
    tags = []
    for k, (li, text, colour) in enumerate(callouts):
        top = int(56 + 24 + li * row + row / 2 - 24)
        tags.append(
            f'<div id="{cid}-co{k}" data-layout-allow-overlap style="position:absolute;right:28px;top:{top}px;display:flex;align-items:center;gap:10px;opacity:0">'
            f'<span style="font-size:34px;color:{colour};font-weight:900">◀</span>'
            f'<span style="background:{colour};color:#0a0f22;font-weight:800;font-size:28px;padding:8px 18px;border-radius:12px;white-space:nowrap;box-shadow:0 8px 24px rgba(0,0,0,.45)">{text}</span></div>')
    return f'<div style="position:relative;width:{width}px">{code_html(cid, filename, lines, width=width, height=height, fs=fs)}{"".join(tags)}</div>'


def callout(cid, k, t):
    """Pop a codebox callout in: slides from the right with a small bounce, then the arrow nudges twice."""
    sel = f"#{cid}-co{k}"
    return (f"tl.fromTo('{sel}', {{opacity: 0, x: 60, scale: 0.8}}, {{opacity: 1, x: 0, scale: 1, duration: 0.45, ease: 'back.out(2)', immediateRender: true}}, {max(0.05, t):.2f});\n"
            f"tl.to('{sel} span:first-child', {{x: -10, duration: 0.22, yoyo: true, repeat: 3, ease: 'sine.inOut'}}, {max(0.05, t) + 0.45:.2f});\n")


def stamp_html(sid_, text, colour="#4ade80"):
    """A rotated 'TESTED ✓'-style stamp for kinetic emphasis; show with stamp()."""
    return (f'<div id="{sid_}" data-layout-allow-overlap style="position:absolute;right:120px;top:110px;transform-origin:center;'
            f'border:5px solid {colour};color:{colour};font-weight:900;font-size:40px;letter-spacing:.08em;padding:8px 22px;border-radius:14px;opacity:0">{text}</div>')


def stamp(sel_id, t):
    return (f"tl.fromTo('#{sel_id}', {{opacity: 0, scale: 2.2, rotation: -18}}, {{opacity: 1, scale: 1, rotation: -8, duration: 0.35, ease: 'power4.in', immediateRender: true}}, {max(0.05, t):.2f});\n"
            f"tl.to('#{sel_id}', {{scale: 1.08, duration: 0.12, yoyo: true, repeat: 1}}, {max(0.05, t) + 0.36:.2f});\n")
