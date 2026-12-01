"""Keep original native workbook features while applying Artifact Tool edits."""
import json,re,sys
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from xml.etree import ElementTree as E
from xml.sax.saxutils import escape,quoteattr
sys.stdout.reconfigure(encoding='utf-8')
base=Path(__file__).resolve().parent
target=base.parents[1]/'outputs/01a1b442-ca85-7541-b074-b3f2f328fe09/PROJECT-KAVACH_Final_Order_Balotra_Train_Received.xlsx'
changes=json.loads((base/'changes.json').read_text())
ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
xl=ns['s']; rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
def getcells(xml,shared):
    result={}
    for c in E.fromstring(xml).findall('.//s:sheetData/s:row/s:c',ns):
        f=c.find('s:f',ns);v=c.findtext('s:v',default='',namespaces=ns)
        if c.get('t')=='s':v=shared[int(v)]
        elif c.get('t')=='inlineStr':v=''.join(t.text or '' for t in c.findall('.//s:t',ns))
        result[c.get('r')]=(f.text if f is not None else None,v,c.get('s'))
    return result
with ZipFile(base/'before-train-update.zip') as old:
    shared=[]
    if 'xl/sharedStrings.xml' in old.namelist():
        shared=[''.join(t.text or '' for t in s.iterfind('.//s:t',ns)) for s in E.fromstring(old.read('xl/sharedStrings.xml')).findall('s:si',ns)]
    updates={}
    for number,edits in changes['edits'].items():
        member=f'xl/worksheets/sheet{number}.xml'
        text=old.read(member).decode()
        prefix=re.search(r'<(\w+):worksheet',text).group(1)
        ctag=prefix+':c';rowtag=prefix+':row'
        before=getcells(text,shared)
        entries=dict(edits)
        if number=='1':
            for address,value in changes['formulaCaches'].items():entries.setdefault(address,{'cache':value})
        for address,value in entries.items():
            match=re.search(r'<'+ctag+r'\b[^>]*\br="'+address+r'"[^>]*?(?:/>|>.*?</'+ctag+r'>)',text)
            attrs=match.group(0).split('>',1)[0] if match else ''
            style=re.search(r'\bs="(\d+)"',attrs)
            if number=='2' and (style is None or int(re.search(r'\d+',address).group()) in (32,54)):
                rn=int(re.search(r'\d+',address).group())
                template=re.sub(r'\d+', '31' if rn==32 else '33' if rn==54 else '35',address)
                style_value=before.get(template,(None,None,'0'))[2] or '0'
            else:style_value=style.group(1) if style else '0'
            start=f'<{ctag} r="{address}" s="{style_value}"'
            if isinstance(value,dict):
                f=before[address][0]
                cell=start+f'><{prefix}:f>'+escape(f)+f'</{prefix}:f><{prefix}:v>'+str(value['cache'])+f'</{prefix}:v></{ctag}>'
            elif isinstance(value,(int,float)):
                cell=start+f'><{prefix}:v>'+str(value)+f'</{prefix}:v></{ctag}>'
            else:
                cell=start+f' t="inlineStr"><{prefix}:is><{prefix}:t xml:space="preserve">'+escape(str(value))+f'</{prefix}:t></{prefix}:is></{ctag}>'
            if match:text=text[:match.start()]+cell+text[match.end():]
            else:
                rowno=re.search(r'\d+',address).group()
                row=re.search(r'<'+rowtag+r'\b[^>]*\br="'+rowno+r'"[^>]*>(.*?)</'+rowtag+r'>',text)
                if row:
                    body=row.group(1)
                    col=lambda a:sum((ord(ch)-64)*26**i for i,ch in enumerate(re.sub(r'\d','',a)[::-1]))
                    insert=None
                    for cc in re.finditer(r'<'+ctag+r'\b[^>]*\br="([A-Z]+\d+)"',body):
                        if col(cc.group(1))>col(address):insert=cc.start();break
                    pos=row.start(1)+(insert if insert is not None else len(body))
                    text=text[:pos]+cell+text[pos:]
                else:
                    assert int(rowno)>52
                    text=text.replace(f'</{prefix}:sheetData>',f'<{rowtag} r="{rowno}">'+cell+f'</{rowtag}></{prefix}:sheetData>')
        for row,height in changes['heights'][number].items():
            p=r'<'+rowtag+r'\b(?=[^>]*\br="'+row+r'")[^>]*>'
            def heightfix(m):
                tag=re.sub(r'\s(?:ht|customHeight)="[^"]*"','',m.group(0))
                return tag[:-1]+f' ht="{height}" customHeight="1">'
            text,n=re.subn(p,heightfix,text,count=1)
            assert n==1,(number,row)
        for address in changes['removeLinks'].get(number,[]):
            text=re.sub(r'<'+prefix+r':hyperlink\b[^>]*\bref="'+address+r'"[^>]*/>','',text)
        if number=='2':text=re.sub(r'<'+prefix+r':dimension ref="[^"]*"',f'<{prefix}:dimension ref="A1:F60"',text)
        after=getcells(text,shared)
        for address,value in edits.items():assert after[address][1]==str(value),(number,address,after[address],value)
        for address,record in before.items():
            if address not in entries:assert after[address]==record,(number,'unrelated cell changed',address)
        assert all(v[0]==after[a][0] for a,v in before.items()),'Original formulas changed'
        updates[member]=text.encode()
    tmp=base/'native-preserved.xlsx'
    with ZipFile(tmp,'w',ZIP_DEFLATED) as out:
        for name in old.namelist():out.writestr(name,updates.get(name,old.read(name)))
    with ZipFile(tmp) as check:
        assert check.testzip() is None
        for name in old.namelist():
            if name not in updates:assert check.read(name)==old.read(name),name
        cells=getcells(check.read('xl/worksheets/sheet1.xml'),shared)
        assert float(cells['G6'][1])==changes['expected']
        for member in updates:
            sheet=E.fromstring(check.read(member))
            assert not any(c.get('t')=='e' for c in sheet.iter('{'+xl+'}c'))
    target.write_bytes(tmp.read_bytes())
print('Saved updated workbook. Total Rs1502. Original formulas/styles/tables/validation/panes preserved. Removed only 4 obsolete shopping links.')
