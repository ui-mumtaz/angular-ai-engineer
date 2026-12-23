"""Script -> audio/narration.txt: one paragraph per scene, spelled the way the voice should say it."""
import re
s = open('01-voiceover-script.md', encoding='utf-8').read().split('## Narration script')[1].rsplit('\n---', 1)[0]
P = [p.strip() for p in re.split(r'\*\*\[SCREEN:.*?\]\*\*', s) if p.strip()]
t = '\n\n'.join(P)
for a, b in [('OpenAI', 'Open A I'), ('Claude', 'Clawed'), ('SDKs', "S D K's"), ('SDK', 'S D K'), ('SSE', 'S S E'), ('HTTP', 'H T T P'), ('JSON', 'Jason'), ('EventSource', 'Event Source'), ('WebSocket', 'Web Socket'), ('nginx', 'engine X'),
             ('X Accel', 'X Ack-sell'), ('5.1 seconds', 'five point one seconds'), ('0.8 seconds', 'zero point eight seconds'), ('1.4 seconds', 'one point four seconds'), ('2.2 seconds', 'two point two seconds')]: t = t.replace(a, b)
W = {'500': 'five hundred', '400': 'four hundred', '200': 'two hundred', '502': 'five oh two', '77': 'seventy-seven', '40': 'forty', '30': 'thirty', '20': 'twenty', '19': 'nineteen', '15': 'fifteen', '13': 'thirteen',
     '8': 'eight', '7': 'seven', '6': 'six', '5': 'five', '4': 'four', '3': 'three', '2': 'two', '1': 'one'}
t = re.sub(r'\d+', lambda m: W[m[0]], t)
t = re.sub(r'\b(AI|API|ID)\b', lambda m: ' '.join(m[1]), t).replace('"', '')
open('audio/narration.txt', 'w', encoding='utf-8', newline='\n').write(t + '\n')
print(len(P), 'scenes', len(t.split()), 'words', set(re.findall(r'\b[A-Z]{2,}\w*\b|\d+', t)))
