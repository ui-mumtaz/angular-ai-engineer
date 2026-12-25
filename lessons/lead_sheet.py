"""One picture with all opening headings. Usage: python lead_sheet.py <lesson>/video"""
import glob, re, sys
from PIL import Image
V = sys.argv[1]
f = sorted(glob.glob(V + "/snapsLead/frame*.png"), key=lambda p: int(re.search(r"frame-(\d+)", p)[1]))
im = Image.new("RGB", (2400, 270 * -(-len(f) // 5)))
for i, p in enumerate(f): im.paste(Image.open(p).convert("RGB").resize((480, 270)), (i % 5 * 480, i // 5 * 270))
im.save(V + "/snapsLead_sheet.png"); print(V, len(f))
