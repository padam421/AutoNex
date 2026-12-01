import fitz
import os

svg_code = '''<svg width="140" height="100" viewBox="0 0 140 100" xmlns="http://www.w3.org/2000/svg">
  <rect x="2" y="2" width="136" height="96" rx="14" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
  <circle cx="58" cy="40" r="18" fill="#F89939" opacity="0.9"/>
  <circle cx="82" cy="40" r="18" fill="#387EB8" opacity="0.9"/>
  <text x="70" y="80" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#1E293B" text-anchor="middle">Scikit-Learn</text>
</svg>'''

doc = fitz.open("svg", svg_code.encode("utf-8"))
pix = doc[0].get_pixmap(dpi=300)
os.makedirs("scratch", exist_ok=True)
out_path = "scratch/test_scikit.png"
pix.save(out_path)
print("Rendered successfully:", out_path, "Size:", pix.width, "x", pix.height)
