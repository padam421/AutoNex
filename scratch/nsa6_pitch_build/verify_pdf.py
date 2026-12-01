from pathlib import Path
from PIL import Image
from pypdf import PdfReader
import pypdfium2 as pdfium

root = Path.cwd()
source = root / "outputs/NSA6_AutoNex/AutoNex_NSA6_Student_Pitch.pdf"
pdf = PdfReader(source)
assert len(pdf.pages) == 8
assert source.stat().st_size < 5_000_000
phrases = ["AutoNex", "Delay and maintenance triage", "prototype workflow", "operations dashboard",
           "bench prototype", "route to adoption", "will measure", "Siddharth Soni"]
for n, (page, phrase) in enumerate(zip(pdf.pages, phrases), 1):
    text = page.extract_text()
    if text.strip():
        assert phrase in text, (n, text[:100])
        if n == 8:
            for item in ["Padam Kishore", "Jay Joshi", "Ahmed", "Sir Padampat Singhania University"]:
                assert item in text, item
out = root / "scratch/nsa6_pitch_build/pdf_render"
out.mkdir(exist_ok=True)
render = pdfium.PdfDocument(source)
preview = Image.new("RGB", (1280, 1464), "#DDE5E5")
for i in range(len(render)):
    img = render[i].render(scale=1.6).to_pil().convert("RGB")
    img.save(out / f"page-{i+1:02}.png")
    img.thumbnail((624, 351), Image.Resampling.LANCZOS)
    preview.paste(img, (8+(i%2)*640, 8+(i//2)*364))
preview.save(out/"contact.jpg",quality=93)
print(f"{len(pdf.pages)} pages, {source.stat().st_size:,} bytes, text selectable: {bool(pdf.pages[0].extract_text().strip())}")
