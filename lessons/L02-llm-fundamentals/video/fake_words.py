"""Placeholder timings from the narration text, so scenes can be reviewed before the voice exists."""
T=(lambda s:'\n\n'.join(p.strip() for p in s[s.index('## Narration script')+19:s.rindex('---')].split('\n\n') if p.strip() and not p.strip().startswith('**[')))(open('../01-voiceover-script.md',encoding='utf-8').read())
import json
t = 1.0; segs = []
for p in T.split('\n\n'):
    ws = []
    for w in p.split():
        ws.append({'word': ' ' + w, 'start': round(t, 2), 'end': round(t + .32, 2)}); t += .385
    segs.append({'words': ws}); t += 1.1
json.dump({'segments': segs}, open('fake_words.json', 'w')); print(int(t) + 1)
