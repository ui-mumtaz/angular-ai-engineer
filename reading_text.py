"""Script -> clean running text for a person to read aloud. Usage: python reading_text.py lessons/L09-history-retries
Writes RECORD-lesson-NN.txt into the lesson's audio folder: one paragraph per scene, no screen cues, no respellings."""
import re, sys
from pathlib import Path
L = Path(sys.argv[1]); n = re.search(r'L(\d+)', L.name)[1]
s = (L / '01-voiceover-script.md').read_text(encoding='utf-8').split('## Narration script')[1].rsplit('\n---', 1)[0]
P = [' '.join(p.split()) for p in re.split(r'\*\*\[SCREEN:.*?\]\*\*', s) if p.strip()]
t = '\n\n'.join(P)
assert '[SCREEN' not in t and '**' not in t and '`' not in t, 'markup left in the text'
out = L / 'audio' / f'RECORD-lesson-{n}.txt'
out.write_text(t + '\n', encoding='utf-8', newline='\n')
print(out, len(P), 'paragraphs', len(t.split()), 'words')
