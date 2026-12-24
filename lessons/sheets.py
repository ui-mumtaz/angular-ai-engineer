"""Contact sheets for scene pictures. Usage: python sheets.py <video dir> <batch>  ->  snapsF<batch>/s1.png, s2.png"""
import sys
from pathlib import Path
from PIL import Image
d = Path(sys.argv[1]) / f'snapsF{sys.argv[2]}'
files = sorted(f for f in d.rglob('*.png') if f.name not in ('s1.png', 's2.png') and 'contact' not in f.name)
half = -(-len(files) // 2)
for k, part in enumerate((files[:half], files[half:]), 1):
    if not part: continue
    W, H, C = 640, 360, 3
    s = Image.new('RGB', (W * C, H * -(-len(part) // C)))
    for i, f in enumerate(part): s.paste(Image.open(f).convert('RGB').resize((W, H)), (W * (i % C), H * (i // C)))
    s.save(d / f's{k}.png'); print(d.name, k, len(part), 'pictures')
