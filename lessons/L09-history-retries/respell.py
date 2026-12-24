"""Script -> audio/narration.txt: one paragraph per scene, spelled the way the voice should say it."""
import re
s = open('01-voiceover-script.md', encoding='utf-8').read().split('## Narration script')[1].rsplit('\n---', 1)[0]
P = [p.strip() for p in re.split(r'\*\*\[SCREEN:.*?\]\*\*', s) if p.strip()]
t = '\n\n'.join(P)
for a, b in [('OpenAI', 'Open A I'), ('JSON', 'Jason'), ('F5', 'F five'), ('version 1', 'version one')]: t = t.replace(a, b)
W = {'24,000': 'twenty-four thousand', '20,000': 'twenty thousand', '4,000': 'four thousand', '400': 'four hundred', '92': 'ninety-two', '81': 'eighty-one', '60': 'sixty', '56': 'fifty-six', '40': 'forty', '39': 'thirty-nine', '30': 'thirty', '21': 'twenty-one', '20': 'twenty', '19': 'nineteen', '11': 'eleven', '10': 'ten', '9': 'nine', '8': 'eight', '7': 'seven', '5': 'five', '4': 'four', '3': 'three', '2': 'two', '1': 'one'}
t = re.sub(r'\d[\d,]*\d|\d', lambda m: W[m[0]], t)
t = re.sub(r'\b(AI|API|ID|SDK)\b', lambda m: ' '.join(m[1]), t).replace('"', '')
open('audio/narration.txt', 'w', encoding='utf-8', newline='\n').write(t + '\n')
print(len(P), 'scenes', len(t.split()), 'words', set(re.findall(r'\b[A-Z]{2,}\w*\b|\d+', t)))
