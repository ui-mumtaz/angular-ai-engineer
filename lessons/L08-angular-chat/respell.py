"""Script -> audio/narration.txt: one paragraph per scene, spelled the way the voice should say it."""
import re
s = open('01-voiceover-script.md', encoding='utf-8').read().split('## Narration script')[1].rsplit('\n---', 1)[0]
P = [p.strip() for p in re.split(r'\*\*\[SCREEN:.*?\]\*\*', s) if p.strip()]
t = '\n\n'.join(P)
for a, b in [('OpenAI', 'Open A I'), ('RxJS', 'R X J S'), ('TypeScript', 'Type Script'), ('HTML', 'H T M L'), ('ARIA', 'aria'), ('VoiceOver', 'Voice Over')]: t = t.replace(a, b)
W = {'64': 'sixty-four', '60': 'sixty', '17': 'seventeen', '16': 'sixteen', '13': 'thirteen', '9': 'nine', '8': 'eight', '7': 'seven', '2': 'two'}
t = re.sub(r'\d+', lambda m: W[m[0]], t)
t = re.sub(r'\b(AI|API|ID)\b', lambda m: ' '.join(m[1]), t).replace('"', '')
open('audio/narration.txt', 'w', encoding='utf-8', newline='\n').write(t + '\n')
print(len(P), 'scenes', len(t.split()), 'words', set(re.findall(r'\b[A-Z]{2,}\w*\b|\d+', t)))
