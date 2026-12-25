"""Write atlead.txt: the moments when only the opening heading is visible. Usage: python lead_times.py <lesson>/video"""
import re, sys
V = sys.argv[1]
L = open(V + "/build.log", encoding="utf-8").read()
lead = {a: float(b) for a, b in re.findall(r"  lead (\S+)\s+([\d.]+) s", L)}
st = {m[1]: float(m[2]) for m in re.finditer(r"(?m)^\s*(\S+)\s+([\d.]+)\s*→", L)}
open(V + "/atlead.txt", "w").write(",".join(f"{st[n] + lead[n] * .6:.2f}" for n in lead if n in st))
print(len(lead), "opening headings"); [print(n, round(lead[n], 1), l) for n, l in re.findall(r"  lead (\S+)\s+[\d.]+ s\s+(.*)", L)]
