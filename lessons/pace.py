"""Bring a person's recording to the right length without re-recording: first the pauses, then (only if needed) a tiny slowdown.
Usage: <chatterbox venv python> pace.py in.wav whisper.json RECORD-lesson-NN.txt out.wav [target_seconds=1081.5] [paragraph_pause=0.7]
Also writes out.json: the Whisper words with their new times. Voice starts at 0.2 s, 0.4 s tail. Pauses between paragraphs become exactly paragraph_pause, longer pauses inside one are cut to 0.7 s."""
import difflib, json, re, subprocess, sys
import torch, torchaudio
src, js, txt, out = sys.argv[1:5]
target = float(sys.argv[5]) if len(sys.argv) > 5 else 1081.5
para = float(sys.argv[6]) if len(sys.argv) > 6 else 0.7
norm = lambda s: re.findall(r"[a-z0-9]+", s.lower().replace("'", ''))
W = [(x, w['start'], w['end']) for s in json.load(open(js, encoding='utf-8'))['segments'] for w in s['words'] for x in norm(w['word'])]
paras = [norm(p) for p in open(txt, encoding='utf-8').read().split('\n\n') if p.strip()]
flat = [w for p in paras for w in p]
at = {}
for a, b, n in difflib.SequenceMatcher(None, flat, [w[0] for w in W], autojunk=False).get_matching_blocks():
    for k in range(n): at[a + k] = b + k
a, sr = torchaudio.load(src); total = a.shape[-1] / sr
log = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', src, '-af', 'silencedetect=noise=-42dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [max(0.0, float(x)) for x in re.findall(r'silence_start: (-?[\d.]+)', log)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
sil = list(zip(st, en + [total] * (len(st) - len(en))))
want, pos, missing = {}, 0, []
for i, p in enumerate(paras[:-1]):
    pos += len(p)
    lo = next((at[k] for k in range(pos - 1, pos - 6, -1) if k in at), None); hi = next((at[k] for k in range(pos, pos + 5) if k in at), None)
    if lo is None or hi is None: missing.append(i + 1); continue
    c = [(e - s, s, e) for s, e in sil if s > W[lo][1] - 0.1 and e < W[hi][2] + 0.1]
    if not c: missing.append(i + 1); continue
    _, s, e = max(c); want[(s, e)] = para
parts, cur, cut, kept, at_out = [], 0.0, 0, [], 0.0
for s, e in sil:
    head, tail = s <= 0.05, e >= total - 0.05
    keep = 0.2 if head else 0.4 if tail else want.get((s, e)) or (0.7 if e - s > 0.85 else None)
    if keep is None: continue
    l = 0.0 if head else min(keep, e - s) if tail else min(keep, e - s) * 0.6   # natural decay after the last word
    r = 0.0 if tail else min(keep, e - s) - l                                    # and the breath before the next one
    kept.append((cur, s + l, at_out)); at_out += s + l - cur + max(0.0, keep - l - r)
    parts += [a[:, int(cur * sr):int((s + l) * sr)], torch.zeros(a.shape[0], int(max(0.0, keep - l - r) * sr))]; cur = total if tail else e - r; cut += 1
kept.append((cur, total, at_out)); parts.append(a[:, int(cur * sr):]); x = torch.cat(parts, -1); n = x.shape[-1] / sr
tempo = min(1.0, n / target)
torchaudio.save(out if tempo > 0.998 else out + '.tmp.wav', x, sr)
if tempo <= 0.998:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out + '.tmp.wav', '-af', f'atempo={tempo:.5f}', '-ar', str(sr), out], check=True, stdin=subprocess.DEVNULL)
    __import__('os').remove(out + '.tmp.wav')
f = torchaudio.load(out)[0].shape[-1] / sr
print(f'{len(want)} of {len(paras) - 1} paragraph pauses set, {cut} pauses changed: {total:.1f}s -> {n:.1f}s, tempo {tempo:.3f} -> {f:.1f}s')
if missing: print('no pause found after paragraph', missing)


def moved(t):
    """Where a moment of the recording is in the new file."""
    for lo, hi, o in kept:
        if t <= hi: return round((o + max(0.0, t - lo)) / tempo, 3)
    return round(f, 3)


d = json.load(open(js, encoding='utf-8'))   # word times for the video, no second transcript needed
for seg in d['segments']:
    seg['start'], seg['end'] = moved(seg['start']), moved(seg['end'])
    for w in seg['words']: w['start'], w['end'] = moved(w['start']), moved(w['end'])
json.dump(d, open(re.sub(r'\.wav$', '.json', out), 'w', encoding='utf-8'), ensure_ascii=False)
