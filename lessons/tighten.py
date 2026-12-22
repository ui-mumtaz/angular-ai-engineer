"""Cut dead air from a narration: voice starts at 0.2 s, no pause over 0.85 s (shortened to 0.7 s), 0.4 s tail.
Usage: <chatterbox venv python> tighten.py in.wav out.wav   (run it before the final Whisper pass)"""
import re, subprocess, sys
import torch, torchaudio
src, out = sys.argv[1:3]
a, sr = torchaudio.load(src); n = a.shape[-1] / sr
log = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', src, '-af', 'silencedetect=noise=-42dB:d=0.15', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', log)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
parts, pos, cut = [], 0.0, 0
for s, e in zip(st, en + [n] * (len(st) - len(en))):
    s = max(0.0, s); head, tail = s <= 0.05, e >= n - 0.05
    keep = 0.2 if head else 0.4 if tail else 0.7
    if e - s <= (keep if head or tail else 0.85): continue
    # keep the natural decay after the last word and the breath before the next one
    l = 0.0 if head else keep if tail else keep * 0.6
    parts.append(a[:, int(pos * sr):int((s + l) * sr)]); pos = n if tail else e - (keep - l); cut += 1
parts.append(a[:, int(pos * sr):]); r = torch.cat(parts, -1); torchaudio.save(out, r, sr)
print(f'{cut} pauses shortened: {n:.1f}s -> {r.shape[-1] / sr:.1f}s')
