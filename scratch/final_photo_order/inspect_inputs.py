import json
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as E

ROOT=Path(__file__).resolve().parents[2]
ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main','r':'http://schemas.openxmlformats.org/package/2006/relationships'}
out={}
for p in (ROOT/'outputs/01a1b442-ca85-7541-b074-b3f2f328fe09').glob('*.xlsx'):
    book={}
    with ZipFile(p) as z:
        ss=[]
        if 'xl/sharedStrings.xml' in z.namelist(): ss=[''.join(t.itertext()) for t in E.fromstring(z.read('xl/sharedStrings.xml'))]
        for i,s in enumerate(E.fromstring(z.read('xl/workbook.xml')).find('s:sheets',ns),1):
            t=E.fromstring(z.read(f'xl/worksheets/sheet{i}.xml'))
            cells={}
            for c in t.findall('.//s:sheetData/s:row/s:c',ns):
                v=c.findtext('s:v','',ns)
                if c.get('t')=='s': v=ss[int(v)]
                if c.get('t')=='inlineStr': v=''.join(c.find('s:is',ns).itertext())
                if v or c.find('s:f',ns) is not None: cells[c.get('r')]={'v':v,'f':c.findtext('s:f',None,ns)}
            links={}
            rp=f'xl/worksheets/_rels/sheet{i}.xml.rels'
            rels={r.get('Id'):r.get('Target') for r in E.fromstring(z.read(rp))} if rp in z.namelist() else {}
            for h in t.findall('s:hyperlinks/s:hyperlink',ns): links[h.get('ref')]=rels.get(h.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'),h.get('location'))
            book[s.get('name')]={'cells':cells,'links':links,'merges':[m.get('ref') for m in t.findall('s:mergeCells/s:mergeCell',ns)]}
    out[p.name]=book
    print(p.name, [(k,len(v['cells'])) for k,v in book.items()])
    for name,d in book.items():
        if name=='Order List':
            for row in range(11,100):
                if f'A{row}' in d['cells']: print(row,' / '.join(d['cells'].get(f'{c}{row}',{}).get('v','') for c in ['A','B','C','G','H','I']))
        elif 'Audit' in name or 'Missing' in name or 'Final' in name:
            print(name,json.dumps(d['cells'],ensure_ascii=False))
(Path(__file__).parent/'inputs.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
