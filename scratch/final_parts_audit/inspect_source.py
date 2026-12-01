import json
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as E

root = Path(__file__).resolve().parents[2]
source = root / 'outputs/01a1b442-ca85-7541-b074-b3f2f328fe09/PROJECT-KAVACH_Final_Order_Balotra_Train_Received.xlsx'
ns = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
result = {}
with ZipFile(source) as z:
    strings = []
    if 'xl/sharedStrings.xml' in z.namelist():
        strings = [''.join(x.itertext()) for x in E.fromstring(z.read('xl/sharedStrings.xml'))]
    wb = E.fromstring(z.read('xl/workbook.xml'))
    for index, sh in enumerate(wb.find('s:sheets', ns), 1):
        tree = E.fromstring(z.read(f'xl/worksheets/sheet{index}.xml'))
        rows = []
        for row in tree.findall('.//s:sheetData/s:row', ns):
            values = {}
            for c in row.findall('s:c', ns):
                value = c.findtext('s:v', default='', namespaces=ns)
                if c.get('t') == 's':
                    value = strings[int(value)]
                elif c.get('t') == 'inlineStr':
                    value = ''.join(c.find('s:is', ns).itertext())
                formula = c.findtext('s:f', namespaces=ns)
                if value or formula:
                    values[c.get('r')] = {'v': value, 'f': formula} if formula else value
            if values:
                rows.append(values)
        result[sh.get('name')] = rows
out = Path(__file__).parent / 'source.json'
out.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding='utf-8')
print(json.dumps(result, ensure_ascii=True))
