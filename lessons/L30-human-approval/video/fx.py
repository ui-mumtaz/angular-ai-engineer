# Reference-style motion effects (video/STYLE-REFERENCE.md). Exec'd by a scenes file after scene_kit.py.
# Every function returns (html, tweens). Tweens use local scene time t (seconds). All seek-safe (no random at render time).
import math as _m

GLASS = ("background:linear-gradient(145deg,rgba(255,255,255,.16),rgba(255,255,255,.05));border:1.5px solid rgba(255,255,255,.28);"
         "box-shadow:0 30px 80px rgba(0,0,30,.45),inset 0 1px 0 rgba(255,255,255,.35);border-radius:28px;backdrop-filter:blur(14px)")


def fx_bubbles(pid, dur, items, seed=1):
    """1 · floating glass bubbles with icons at three depths. items: list of icon/text strings."""
    html, tw = "", ""
    for i, ic in enumerate(items):
        k = (i * 7919 + seed * 104729) % 1000 / 1000          # deterministic pseudo-random
        depth = i % 3                                            # 0 near · 1 mid · 2 far
        size = [190, 130, 90][depth]
        x = int(80 + ((i * 0.618 + k) % 1) * 1680)
        y = int(60 + ((i * 0.382 + k * 0.7) % 1) * 760)
        blur = [0, 1.5, 4][depth]
        op = [0.95, 0.75, 0.5][depth]
        html += (f'<div id="{pid}-b{i}" data-layout-allow-overlap style="position:absolute;left:{x}px;top:{y}px;width:{size}px;height:{size}px;border-radius:50%;'
                 f'display:flex;align-items:center;justify-content:center;font-size:{int(size * 0.42)}px;filter:blur({blur}px);opacity:0;'
                 f'background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.55),rgba(255,255,255,.08) 45%,rgba(120,170,255,.12) 100%);'
                 f'border:1.5px solid rgba(255,255,255,.4);box-shadow:0 20px 60px rgba(0,0,40,.35),inset 0 0 30px rgba(255,255,255,.15);color:#fff">{ic}</div>')
        dy = -60 - 50 * (2 - depth)
        tw += (f"tl.fromTo('#{pid}-b{i}', {{opacity: 0, scale: 0.6}}, {{opacity: {op}, scale: 1, duration: 0.8, ease: 'back.out(1.6)'}}, {0.2 + 0.12 * i:.2f});\n"
               f"tl.fromTo('#{pid}-b{i}', {{y: 0, x: 0}}, {{y: {dy}, x: {int((k - 0.5) * 80)}, duration: {max(1, dur):.2f}, ease: 'sine.inOut'}}, 0);\n")
    return html, tw


def fx_giant(gid, text, t, size=420, sub=""):
    """3 · one giant word that fills the frame, gradient fill, hits on the beat."""
    s = f'<div class="h2" id="{gid}-s" style="font-size:54px;margin-top:10px;color:#cfe0ff;text-align:center">{sub}</div>' if sub else ""
    html = (f'<div id="{gid}" style="text-align:center;line-height:.9"><div id="{gid}-w" style="font-family:Inter,sans-serif;font-weight:900;font-size:{size}px;letter-spacing:-.04em;'
            f'background:linear-gradient(180deg,#ffffff 0%,#c7d2fe 50%,#a78bfa 100%);-webkit-background-clip:text;background-clip:text;color:transparent;'
            f'filter:drop-shadow(0 20px 60px rgba(139,92,246,.45))">{text}</div>{s}</div>')
    tw = (f"tl.fromTo('#{gid}-w', {{opacity: 0, scale: 1.35, filter: 'blur(18px)'}}, {{opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.45, ease: 'expo.out', immediateRender: true}}, {t:.2f});\n"
          f"tl.to('#{gid}-w', {{scale: 1.06, duration: 3, ease: 'none'}}, {t + 0.45:.2f});\n")
    if sub:
        tw += rv(f"#{gid}-s", t + 0.5)
    return html, tw


def fx_stat(sid_, big, label, points, t, w=900, h=420, colour="#9db4ff"):
    """4 · glass stat card: big number + a line chart that draws itself. points: y values 0..1."""
    cw, ch = w - 120, 150
    xs = [i * cw / (len(points) - 1) for i in range(len(points))]
    ys = [ch - p * ch for p in points]
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in zip(xs, ys))
    length = sum(_m.hypot(xs[i + 1] - xs[i], ys[i + 1] - ys[i]) for i in range(len(xs) - 1)) + 2
    html = (f'<div id="{sid_}" style="{GLASS};width:{w}px;height:{h}px;padding:40px 60px;position:relative">'
            f'<div id="{sid_}-n" class="h1" style="font-size:150px;line-height:1;letter-spacing:-.04em">{big}</div>'
            f'<div class="h2" style="font-size:40px;color:#cfe0ff;margin-top:6px">{label}</div>'
            f'<svg width="{cw}" height="{ch + 20}" style="position:absolute;left:60px;bottom:30px;overflow:visible">'
            f'<path id="{sid_}-p" d="{d}" fill="none" stroke="{colour}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" style="stroke-dasharray:{length:.0f};stroke-dashoffset:{length:.0f};filter:drop-shadow(0 0 10px {colour})"/>'
            f'<circle id="{sid_}-dot" cx="{xs[-1]:.1f}" cy="{ys[-1]:.1f}" r="11" fill="#fff" stroke="{colour}" stroke-width="5" style="opacity:0"/></svg></div>')
    tw = (rv(f"#{sid_}", t) + f"tl.fromTo('#{sid_}-p', {{strokeDashoffset: {length:.0f}}}, {{strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut'}}, {t + 0.4:.2f});\n"
          f"tl.fromTo('#{sid_}-dot', {{opacity: 0, scale: 0}}, {{opacity: 1, scale: 1, duration: 0.3, transformOrigin: '50% 50%'}}, {t + 1.9:.2f});\n")
    return html, tw


def fx_button_click(bid, label, t_click, x=760, y=430):
    """2 · glossy hero button; a cursor glides in and clicks it; a ripple spreads."""
    html = (f'<div id="{bid}" data-layout-allow-overlap style="position:absolute;left:{x}px;top:{y}px;padding:34px 90px;border-radius:999px;font-weight:800;font-size:58px;color:#fff;'
            f'background:linear-gradient(180deg,#7c9dff 0%,#0ea5c6 55%,#0b7fa0 100%);box-shadow:0 0 0 2px rgba(255,255,255,.35) inset,0 25px 70px rgba(40,90,255,.6),0 0 120px rgba(80,140,255,.45)">{label}</div>'
            f'<div id="{bid}-rip" data-layout-allow-overlap style="position:absolute;left:{x + 150}px;top:{y + 20}px;width:120px;height:120px;border-radius:50%;border:4px solid rgba(255,255,255,.8);opacity:0"></div>'
            f'<svg id="{bid}-cur" data-layout-allow-overlap width="70" height="90" viewBox="0 0 24 30" style="position:absolute;left:{x + 230}px;top:{y + 70}px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))">'
            f'<path d="M2 2 L2 24 L8 18 L12 28 L16 26 L12 17 L20 17 Z" fill="#fff" stroke="#0a0f22" stroke-width="1.6" stroke-linejoin="round"/></svg>')
    tw = (f"tl.fromTo('#{bid}', {{opacity: 0, scale: 0.8, y: 30}}, {{opacity: 1, scale: 1, y: 0, duration: 0.6, ease: 'back.out(1.7)', immediateRender: true}}, {max(0.1, t_click - 1.6):.2f});\n"
          f"tl.fromTo('#{bid}-cur', {{x: 420, y: 260, opacity: 0}}, {{x: 0, y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', immediateRender: true}}, {max(0.1, t_click - 1.0):.2f});\n"
          f"tl.to('#{bid}', {{scale: 0.94, duration: 0.09, yoyo: true, repeat: 1}}, {t_click:.2f});\n"
          f"tl.to('#{bid}-cur', {{scale: 0.85, duration: 0.09, yoyo: true, repeat: 1}}, {t_click:.2f});\n"
          f"tl.fromTo('#{bid}-rip', {{opacity: 0.9, scale: 0.3}}, {{opacity: 0, scale: 4, duration: 0.8, ease: 'power2.out', immediateRender: false}}, {t_click:.2f});\n")
    return html, tw


def fx_hub(hid, center, sats, t, r=330, cx=960, cy=470):
    """5 · central glass hub with a rotating orbit ring and labelled satellite nodes."""
    html = (f'<div id="{hid}-ring" data-layout-allow-overlap style="position:absolute;left:{cx - r}px;top:{cy - r}px;width:{2 * r}px;height:{2 * r}px;border-radius:50%;'
            f'border:2px dashed rgba(160,200,255,.45);opacity:0"></div>'
            f'<div id="{hid}-ring2" data-layout-allow-overlap style="position:absolute;left:{cx - r - 60}px;top:{cy - r - 60}px;width:{2 * r + 120}px;height:{2 * r + 120}px;border-radius:50%;'
            f'border:1px solid rgba(160,200,255,.18);opacity:0"></div>'
            f'<div id="{hid}-c" data-layout-allow-overlap style="position:absolute;left:{cx - 150}px;top:{cy - 150}px;width:300px;height:300px;border-radius:50%;display:flex;align-items:center;justify-content:center;'
            f'font-weight:900;font-size:58px;color:#fff;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.35),rgba(80,130,255,.25) 60%,rgba(20,50,160,.4));'
            f'border:2px solid rgba(255,255,255,.5);box-shadow:0 0 120px rgba(80,140,255,.6),inset 0 0 40px rgba(255,255,255,.2)">{center}</div>')
    tw = (f"tl.fromTo('#{hid}-c', {{opacity: 0, scale: 0.4}}, {{opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.8)', immediateRender: true}}, {t:.2f});\n"
          f"tl.fromTo('#{hid}-ring', {{opacity: 0, rotation: 0}}, {{opacity: 1, rotation: 90, duration: 8, ease: 'none'}}, {t:.2f});\n"
          f"tl.fromTo('#{hid}-ring2', {{opacity: 0, rotation: 0}}, {{opacity: 1, rotation: -40, duration: 8, ease: 'none'}}, {t:.2f});\n")
    for i, (label, colour, ts) in enumerate(sats):
        a = -_m.pi / 2 + i * 2 * _m.pi / len(sats)
        x, y = cx + r * _m.cos(a), cy + r * _m.sin(a)
        html += (f'<div id="{hid}-s{i}" data-layout-allow-overlap style="position:absolute;left:{x - 110:.0f}px;top:{y - 38:.0f}px;width:220px;padding:16px 10px;text-align:center;border-radius:20px;'
                 f'font-weight:800;font-size:30px;color:#fff;{GLASS.replace("border-radius:28px", "border-radius:20px")};border-color:{colour};opacity:0">{label}</div>')
        tw += f"tl.fromTo('#{hid}-s{i}', {{opacity: 0, scale: 0.5}}, {{opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)', immediateRender: true}}, {ts:.2f});\n"
    return html, tw


def fx_beams(bid, pills, target_html, t, x0=150, x1=1180, y0=180, gap=120):
    """6 · pills on the left, glowing beams converge into a card on the right."""
    ty = y0 + gap * (len(pills) - 1) / 2 + 40
    html = f'<svg data-layout-allow-overlap width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible">'
    tw = ""
    for i, p in enumerate(pills):
        y = y0 + gap * i + 40
        d = f"M{x0 + 440},{y} C{x0 + 720},{y} {x1 - 300},{ty} {x1},{ty}"
        html += (f'<path id="{bid}-l{i}" d="{d}" fill="none" stroke="rgba(140,190,255,.9)" stroke-width="3" style="stroke-dasharray:14 22;filter:drop-shadow(0 0 8px #9db4ff);opacity:0"/>')
        tw += (f"tl.fromTo('#{bid}-l{i}', {{opacity: 0}}, {{opacity: 1, duration: 0.4}}, {t + 0.3 + 0.15 * i:.2f});\n"
               f"tl.fromTo('#{bid}-l{i}', {{strokeDashoffset: 0}}, {{strokeDashoffset: -360, duration: 6, ease: 'none'}}, {t:.2f});\n")
    html += "</svg>"
    for i, p in enumerate(pills):
        y = y0 + gap * i
        html += (f'<div id="{bid}-p{i}" data-layout-allow-overlap class="mono" style="position:absolute;left:{x0}px;top:{y}px;width:440px;padding:20px 24px;font-size:28px;font-weight:700;color:#fff;white-space:nowrap;'
                 f'{GLASS.replace("border-radius:28px", "border-radius:18px")};opacity:0">{p}</div>')
        tw += f"tl.fromTo('#{bid}-p{i}', {{opacity: 0, x: -60}}, {{opacity: 1, x: 0, duration: 0.5, ease: 'power3.out', immediateRender: true}}, {t + 0.15 * i:.2f});\n"
    html += f'<div id="{bid}-t" data-layout-allow-overlap style="position:absolute;left:{x1}px;top:{ty - 170:.0f}px;width:620px">{target_html}</div>'
    tw += f"tl.fromTo('#{bid}-t', {{opacity: 0, scale: 0.9}}, {{opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.6)', immediateRender: true}}, {t + 0.6:.2f});\n"
    return html, tw


def fx_float_grid(gid, items, dur, t=0.2):
    """7 · floating cards scattered at different depths (depth-of-field blur), drifting."""
    html, tw = "", ""
    for i, txt in enumerate(items):
        depth = [0, 2, 1, 2, 0, 1, 2, 1, 0][i % 9]
        sc = [1.0, 0.75, 0.55][depth]
        x = int(60 + (i % 4) * 460 + (i // 4) * 120) % 1700
        y = int(70 + (i * 233) % 700)
        html += (f'<div id="{gid}-c{i}" data-layout-allow-overlap class="mono" style="position:absolute;left:{x}px;top:{y}px;padding:20px 28px;font-size:30px;font-weight:700;color:#e8f0ff;white-space:nowrap;'
                 f'{GLASS.replace("border-radius:28px", "border-radius:18px")};transform:scale({sc});filter:blur({[0, 3, 1.5][depth]}px);opacity:0">{txt}</div>')
        tw += (f"tl.fromTo('#{gid}-c{i}', {{opacity: 0}}, {{opacity: {[1, .55, .8][depth]}, duration: 0.6}}, {t + 0.1 * i:.2f});\n"
               f"tl.fromTo('#{gid}-c{i}', {{y: 30}}, {{y: {-70 - 40 * depth}, duration: {max(1, dur):.2f}, ease: 'none'}}, 0);\n")
    return html, tw


def fx_tilt(sel, t):
    """8 · a panel slides in with a 3D tilt, then settles flat."""
    return (f"tl.fromTo('{sel}', {{opacity: 0, rotationY: -28, rotationX: 10, x: 260, z: -200, transformPerspective: 1600}}, "
            f"{{opacity: 1, rotationY: -6, rotationX: 3, x: 0, z: 0, duration: 1.0, ease: 'power3.out', immediateRender: true}}, {t:.2f});\n"
            f"tl.to('{sel}', {{rotationY: 0, rotationX: 0, duration: 2.2, ease: 'sine.out'}}, {t + 1.0:.2f});\n")


def push_in(sid, dur, amount=1.08):
    """camera: a stronger slow push-in for hook scenes"""
    return f"tl.fromTo('#{sid}-wrap', {{scale: 1}}, {{scale: {amount}, duration: {dur:.2f}, ease: 'none'}}, 0);\n"
