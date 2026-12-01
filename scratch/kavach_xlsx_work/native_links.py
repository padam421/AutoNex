import json
from pathlib import Path
from xml.etree import ElementTree as ET
from xml.sax.saxutils import quoteattr
from zipfile import ZIP_DEFLATED, ZipFile

root = Path.cwd()
work = root / "scratch" / "kavach_xlsx_work"
target = root / "outputs" / "01a1b442-ca85-7541-b074-b3f2f328fe09" / "PROJECT-KAVACH_Final_Order_Balotra.xlsx"
links = json.loads((work / "links.json").read_text(encoding="utf-8"))
rel_ns = "http://schemas.openxmlformats.org/package/2006/relationships"
doc_rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
xl_ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
files = {}
with ZipFile(work / "kavach-base.xlsx") as source:
    for sheet, entries in links.items():
        ws = f"xl/worksheets/sheet{sheet}.xml"
        rs = f"xl/worksheets/_rels/sheet{sheet}.xml.rels"
        sheet_xml = source.read(ws).decode("utf-8")
        rel_xml = source.read(rs).decode("utf-8") if rs in source.namelist() else f'<Relationships xmlns="{rel_ns}"></Relationships>'
        ids = {node.get("Id") for node in ET.fromstring(rel_xml)}
        items = []
        refs = []
        for index, entry in enumerate(entries, 1):
            ident = f"rIdKavachLink{index}"
            assert ident not in ids and entry["url"].startswith("https://")
            items.append(f'<Relationship Id="{ident}" Type="{doc_rel}/hyperlink" Target={quoteattr(entry["url"])} TargetMode="External"/>')
            refs.append(f'<x:hyperlink ref="{entry["address"]}" xmlns:r="{doc_rel}" r:id="{ident}"/>')
        assert "</Relationships>" in rel_xml and "<x:hyperlinks" not in sheet_xml
        files[rs] = rel_xml.replace("</Relationships>", "".join(items) + "</Relationships>").encode()
        positions = [sheet_xml.find("<x:" + name) for name in ("printOptions", "pageMargins", "pageSetup", "headerFooter", "rowBreaks", "colBreaks", "drawing", "legacyDrawing", "picture", "tableParts", "extLst")]
        positions.append(sheet_xml.index("</x:worksheet>"))
        index = min(i for i in positions if i >= 0)
        files[ws] = (sheet_xml[:index] + "<x:hyperlinks>" + "".join(refs) + "</x:hyperlinks>" + sheet_xml[index:]).encode()
    with ZipFile(target,"w",ZIP_DEFLATED) as out:
        for name in source.namelist():
            out.writestr(name,files.pop(name) if name in files else source.read(name))
        for name,content in files.items():
            out.writestr(name,content)
with ZipFile(target) as checked:
    assert checked.testzip() is None
    for sheet, entries in links.items():
        ws = ET.fromstring(checked.read(f"xl/worksheets/sheet{sheet}.xml"))
        rs = ET.fromstring(checked.read(f"xl/worksheets/_rels/sheet{sheet}.xml.rels"))
        targets = {node.get("Id"): node.get("Target") for node in rs}
        found = {item.get("ref"): targets[item.get(f"{{{doc_rel}}}id")] for item in ws.findall(f".//{{{xl_ns}}}hyperlink")}
        assert found == {x["address"]: x["url"] for x in entries}
    first = ET.fromstring(checked.read("xl/worksheets/sheet1.xml"))
    cells = {c.get("r"): c for c in first.iter(f"{{{xl_ns}}}c")}
    for addr, expected in {"A6":1433,"C6":218,"E6":289,"G6":1940,"I16":10}.items():
        cell = cells[addr]
        assert cell.find(f"{{{xl_ns}}}f") is not None
        assert float(cell.findtext(f"{{{xl_ns}}}v")) == expected
    for file in checked.namelist():
        if file.startswith("xl/worksheets/sheet") and file.endswith(".xml"):
            sheet = ET.fromstring(checked.read(file))
            assert not any(c.get("t") == "e" for c in sheet.iter(f"{{{xl_ns}}}c"))
    print(f"Verified {sum(map(len,links.values()))} native Excel hyperlinks, subtotal formulas, and ZIP integrity.")

