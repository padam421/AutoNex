import json
from pathlib import Path
from openpyxl import load_workbook

base = Path(__file__).resolve().parent
report = json.loads((base / 'report.json').read_text(encoding='utf-8'))
catalog = json.loads((base / 'catalog.json').read_text(encoding='utf-8'))
book = load_workbook(report['outputPath'], data_only=True, read_only=False)
sheet = book['Order List']
rows = []
for row in sheet.iter_rows(min_row=11, max_row=35):
    rows.append(dict(id=row[0].value, item=row[2].value, qty=row[6].value,
                     rate=row[7].value, total=row[8].value, status=row[9].value,
                     url=row[12].hyperlink.target if row[12].hyperlink else None))
for saved, source in zip(rows, catalog):
    assert saved['id'] == source['id']
    assert saved['qty'] == source['qty'] and saved['qty'] > 0
    assert saved['rate'] == source['rate']
    assert saved['url'] == source['url']
assert len(rows) == len(catalog) == 25
assert round(sum(row['total'] for row in rows), 2) == sheet['G6'].value
print(json.dumps(dict(file=report['outputPath'], total=sheet['G6'].value,
                     rows=rows), ensure_ascii=False, indent=2))
book.close()
