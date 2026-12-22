"""Script -> audio/narration.txt: one paragraph per scene, spelled the way the voice should say it."""
import re
s = open('01-voiceover-script.md', encoding='utf-8').read().split('## Narration script')[1].rsplit('\n---', 1)[0]
P = [p.strip() for p in re.split(r'\*\*\[SCREEN:.*?\]\*\*', s) if p.strip()]
t = '\n\n'.join(P)
for a, b in [('JSON.parse', 'Jason dot parse'), ('JSON', 'Jason'), ('zodTextFormat', 'Zodd text format'), ('zodOutputFormat', 'Zodd output format'), ('Zod', 'Zodd'),
             ('OpenAI', 'Open A I'), ('Claude', 'Clawed'), ('SDKs', "S D K's"), ('SDK', 'S D K'), ('PD-1042', 'P D ten forty-two'), ('TypeScript', 'Type Script'),
             ('lesson 3', 'lesson three'), ('lesson 5', 'lesson five'), ('lesson 6', 'lesson six')]: t = t.replace(a, b)
W = {'247': 'two hundred and forty-seven', '213': 'two hundred and thirteen', '200': 'two hundred', '100,000': 'a hundred thousand', '1,000': 'a thousand', '30,000': 'thirty thousand',
     '99': 'ninety-nine', '40': 'forty', '48': 'forty-eight', '30': 'thirty', '10': 'ten', '6': 'six'}
t = re.sub(r'(^|[.?!] )(\d[\d,]*\d|\d)', lambda m: m[1] + W[m[2]].capitalize(), t, flags=re.M)
t = re.sub(r'\d[\d,]*\d|\d', lambda m: W[m[0]], t)
t = re.sub(r'\b(AI|API|ID)\b', lambda m: ' '.join(m[1]), t)
open('audio/narration.txt', 'w', encoding='utf-8', newline='\n').write(t + '\n')
print(len(P), 'scenes', len(t.split()), 'words', set(re.findall(r'\b[A-Z]{2,}\b|\d+', t)))
