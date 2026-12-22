"""Put recorded retakes and new passages into a narration without re-generating anything.
Usage: <chatterbox venv python> assemble.py main.wav edits.json out.wav
edits.json: [{"start": s, "end": e, "from": "retakes.wav", "slice": n, "tail": 0.7}]
 replace: start/end = first and last word of the old sentence; insert: start == end = first word of the next sentence.
 slice = paragraph n (0-based) of a file made by narrate.py with --para-pause 2.5."""
import json, re, subprocess, sys
import torch, torchaudio


def silences(f, d):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', f'silencedetect=noise=-40dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [max(0.0, float(x)) for x in re.findall(r'silence_start: (-?[\d.]+)', log)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    return list(zip(st, en + [1e9] * (len(st) - len(en))))


src, ed, out = sys.argv[1:4]
a, sr = torchaudio.load(src); total = a.shape[-1] / sr
sil = silences(src, 0.1); files = {}


def paras(f):
    if f not in files:
        w, r = torchaudio.load(f); assert r == sr; n = w.shape[-1] / sr
        gaps = [(s, min(e, n)) for s, e in silences(f, 1.6)]
        pts = [0.0] + [x for s, e in gaps for x in (s, e)]
        if n - pts[-1] > 0.3: pts.append(n)
        files[f] = (w, [(pts[i], pts[i + 1]) for i in range(0, len(pts) - 1, 2)])
    return files[f]


def edge(t, side):
    """End of the pause before a word (side=-1) or start of the pause after one (side=1)."""
    c = [(e - s, s, e) for s, e in sil if abs((e if side < 0 else s) - t) < 0.55]
    assert c, f'no pause near {t}'
    _, s, e = max(c)
    return max(0, e - 0.04) if side < 0 else s + 0.06


for o in sorted(json.load(open(ed, encoding='utf-8')), key=lambda o: -o['start']):
    w, ps = paras(o['from']); s, e = ps[o['slice']]
    new = w[:, int(max(0, s - 0.03) * sr):int((e + 0.06 if e < w.shape[-1] / sr else e) * sr)]
    insert = o['start'] == o['end']
    p = edge(o['start'], -1); q = p if insert else total if o['end'] >= total - 1.5 else edge(o['end'], 1)
    parts = [a[:, :int(p * sr)], new] + ([torch.zeros(1, int(o.get('tail', 0.7) * sr))] if insert else []) + [a[:, int(q * sr):]]
    a = torch.cat(parts, -1)
    print(f"{'insert' if insert else 'replace'} {p:.2f}-{q:.2f} with {new.shape[-1] / sr:.2f}s ({o['from']}#{o['slice']})")
torchaudio.save(out, a, sr); print(f'{total:.1f}s -> {a.shape[-1] / sr:.1f}s')
