"""Script -> audio/narration.txt: one paragraph per scene, spelled the way the voice should say it."""
import re
s = open('01-voiceover-script.md', encoding='utf-8').read().split('## Narration script')[1].rsplit('\n---', 1)[0]
P = [p.strip() for p in re.split(r'\*\*\[SCREEN:.*?\]\*\*', s) if p.strip()]
t = '\n\n'.join(P)
for a, b in [('OpenAI', 'Open A I'), ('openai', 'Open A I'), ('Claude', 'Clawed'), ('claude', 'Clawed'), ('SDKs', "S D K's"), ('SDK', 'S D K'), ('HTTP', 'H T T P'), ('TypeScript', 'Type Script'),
             ('1.2', 'one point two')]: t = t.replace(a, b)
W = {'200': 'two hundred', '529': 'five twenty-nine', '401': 'four oh one', '64': 'sixty-four', '45': 'forty-five', '30': 'thirty', '20': 'twenty', '16': 'sixteen', '14': 'fourteen', '12': 'twelve', '10': 'ten',
     '7': 'seven', '6': 'six', '5': 'five', '4': 'four', '3': 'three', '1': 'one'}
t = re.sub(r'\d+', lambda m: W[m[0]], t)
t = re.sub(r'\b(AI|API|ID)\b', lambda m: ' '.join(m[1]), t)
t = t.replace('two different APIs', "two different A P I's")
open('audio/narration.txt', 'w', encoding='utf-8', newline='\n').write(t + '\n')
print(len(P), 'scenes', len(t.split()), 'words', set(re.findall(r'\b[A-Z]{2,}\w*\b|\d+', t)))
