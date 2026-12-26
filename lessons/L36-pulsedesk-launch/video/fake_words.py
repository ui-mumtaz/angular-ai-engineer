"""Placeholder timings from the narration text, so scenes can be reviewed before the voice exists."""
import json
t = 1.0; segs = []
for p in open('../audio/RECORD-lesson-36.txt', encoding='utf-8').read().strip().split('\n\n'):
    ws = []
    for w in p.split():
        ws.append({'word': ' ' + w, 'start': round(t, 2), 'end': round(t + .32, 2)}); t += .385
    segs.append({'words': ws}); t += 1.1
json.dump({'segments': segs}, open('fake_words.json', 'w')); print(int(t) + 1)
