import json, re
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as E

root=Path(__file__).resolve().parents[2]
work=Path(__file__).parent
ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
old=root/'outputs/01a1b442-ca85-7541-b074-b3f2f328fe09/PROJECT-KAVACH_Final_Order_Balotra_Train_Received.xlsx'
new=work/'artifact-edited.xlsx'
changes=json.loads((work/'changes.json').read_text())
def cells(z,member):
    shared=[]
    if 'xl/sharedStrings.xml' in z.namelist():
        shared=[''.join(x.itertext()) for x in E.fromstring(z.read('xl/sharedStrings.xml'))]
    result={}
    for c in E.fromstring(z.read(member)).findall('.//s:sheetData/s:row/s:c',ns):
        v=c.findtext('s:v',default='',namespaces=ns)
        if c.get('t')=='s':v=shared[int(v)]
        elif c.get('t')=='inlineStr':v=''.join(c.find('s:is',ns).itertext())
        result[c.get('r')]=(v,c.findtext('s:f',namespaces=ns),c.get('s','0'))
    return result
report={}
with ZipFile(old) as a,ZipFile(new) as b:
    assert b.testzip() is None
    for n in [1,2]:
        member=f'xl/worksheets/sheet{n}.xml'
        ca,cb=cells(a,member),cells(b,member)
        expected=set(changes['edits'][str(n)])
        if n==1:expected.update(['A6','C6','J6','L6'])
        unexpected=[]
        for addr,record in ca.items():
            if addr not in expected and record!=cb.get(addr):unexpected.append([addr,record,cb.get(addr)])
        ta,tb=E.fromstring(a.read(member)),E.fromstring(b.read(member))
        native={}
        for tag in ['mergeCells','dataValidations','conditionalFormatting','sheetViews','tableParts','hyperlinks']:
            aa=ta.findall('s:'+tag,ns);bb=tb.findall('s:'+tag,ns)
            native[tag]=[len(aa),len(bb),len(list(aa[0])) if aa else 0,len(list(bb[0])) if bb else 0]
        report[str(n)]={'unexpectedCells':unexpected[:15],'unexpectedCount':len(unexpected),'native':native}
    report['styleFirst50Equal']=E.tostring(E.fromstring(a.read('xl/styles.xml')).find('s:cellXfs',ns))==E.tostring(E.fromstring(b.read('xl/styles.xml')).find('s:cellXfs',ns))
    c=cells(b,'xl/worksheets/sheet3.xml')
    assert c['A6'][0]=='Rates pending'
    assert c['D6'][0]=='1502'
    assert all(float(c[f'D{i}'][0])>0 for i in list(range(13,26))+list(range(30,39))+list(range(72,97)))
    assert not any(cel.get('t')=='e' for member in b.namelist() if re.fullmatch(r'xl/worksheets/sheet\d+\.xml',member) for cel in E.fromstring(b.read(member)).findall('.//s:c',ns))
(work/'preservation-report.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report))
