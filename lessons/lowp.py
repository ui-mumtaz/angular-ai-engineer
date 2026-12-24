"""List words that Whisper wasn't sure about, and long gaps. Usage: python -X utf8 lowp.py transcript.json"""
import json, sys
w = [x for s in json.load(open(sys.argv[1], encoding='utf-8'))['segments'] for x in s['words']]
for i, x in enumerate(w):
    if x['probability'] < 0.3:
        print(f"{x['start']:.2f} p={x['probability']:.2f} [{x['word'].strip()}] ", ''.join(y['word'] for y in w[max(0, i - 6):i + 6]))
for a, b in zip(w, w[1:]):
    if b['start'] - a['end'] > 1.3: print('gap', a['end'], b['start'], a['word'], b['word'])
