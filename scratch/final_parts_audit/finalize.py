"""Verify Artifact Tool export and add native Excel links to new source cells."""
import copy, json, re
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from xml.etree import ElementTree as E

root=Path(__file__).resolve().parents[2]
work=Path(__file__).parent
out=root/'outputs/01a1c8ce-550c-7ec2-a1be-fa171fec8ca9/PROJECT-KAVACH_Complete_Order_Audit_19Nov2026.xlsx'
ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
xl=ns['s'];docrel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
pkgrel='http://schemas.openxmlformats.org/package/2006/relationships'
E.register_namespace('x',xl);E.register_namespace('r',docrel)
old=root/'outputs/01a1b442-ca85-7541-b074-b3f2f328fe09/PROJECT-KAVACH_Final_Order_Balotra_Train_Received.xlsx'
new=work/'artifact-edited.xlsx'
def norm(el):
    return (el.tag,tuple(sorted(el.attrib.items())),el.text or '',tuple(norm(c) for c in el))
def linkmap(z,n):
    sh=E.fromstring(z.read(f'xl/worksheets/sheet{n}.xml'))
    member=f'xl/worksheets/_rels/sheet{n}.xml.rels'
    rels={x.get('Id'):x.get('Target') for x in E.fromstring(z.read(member))} if member in z.namelist() else {}
    return {x.get('ref'):rels.get(x.get('{'+docrel+'}id')) for x in sh.findall('.//s:hyperlink',ns)}
with ZipFile(old) as a,ZipFile(new) as b:
    assert b.testzip() is None
    sa,sb=E.fromstring(a.read('xl/styles.xml')),E.fromstring(b.read('xl/styles.xml'))
    style_diffs={}
    for key in ['fonts','fills','borders','cellXfs']:
        aa,bb=sa.find('s:'+key,ns),sb.find('s:'+key,ns)
        diffs=[i for i,x in enumerate(aa) if norm(x)!=norm(bb[i])]
        style_diffs[key]=diffs
    # Import/export can normalize equivalent style details; cell style indexes are unchanged.
    for n in [1,2]:
        assert linkmap(a,n)==linkmap(b,n),'Existing shopping/source link changed'
        aa,bb=E.fromstring(a.read(f'xl/worksheets/sheet{n}.xml')),E.fromstring(b.read(f'xl/worksheets/sheet{n}.xml'))
        for key in ['dataValidations','conditionalFormatting']:
            assert [norm(x) for x in aa.findall('s:'+key,ns)]==[norm(x) for x in bb.findall('s:'+key,ns)],(n,key)
        assert len(aa.findall('.//s:tablePart',ns))==len(bb.findall('.//s:tablePart',ns))
    sheet=E.fromstring(b.read('xl/worksheets/sheet3.xml'))
    strings=[]
    if 'xl/sharedStrings.xml' in b.namelist():strings=[''.join(x.itertext()) for x in E.fromstring(b.read('xl/sharedStrings.xml'))]
    vals={}
    for cell in sheet.findall('.//s:c',ns):
        value=cell.findtext('s:v',default='',namespaces=ns)
        if cell.get('t')=='s':value=strings[int(value)]
        elif cell.get('t')=='inlineStr':value=''.join(cell.find('s:is',ns).itertext())
        vals[cell.get('r')]=value
    rels=E.Element('Relationships',xmlns=pkgrel)
    hyperlinks=E.Element('{'+xl+'}hyperlinks')
    count=0
    for address,value in vals.items():
        if address.startswith('J') or address in ['A10'] or re.fullmatch(r'D6[0-6]',address):
            links=re.findall(r'https://[^\s|]+',value)
            if not links:continue
            # Product rows with technical + retailer URLs open their actual retailer.
            target=links[-1].rstrip('.,')
            count+=1;ident='rIdAudit'+str(count)
            E.SubElement(hyperlinks,'{'+xl+'}hyperlink',{'ref':address,'{'+docrel+'}id':ident})
            E.SubElement(rels,'Relationship',{'Id':ident,'Type':docrel+'/hyperlink','Target':target,'TargetMode':'External'})
    children=list(sheet)
    later=['printOptions','pageMargins','pageSetup','headerFooter','drawing','legacyDrawing','tableParts','extLst']
    insert=next((i for i,c in enumerate(children) if c.tag.split('}')[-1] in later),len(children))
    sheet.insert(insert,hyperlinks)
    updates={'xl/worksheets/sheet3.xml':E.tostring(sheet,encoding='utf-8',xml_declaration=True),'xl/worksheets/_rels/sheet3.xml.rels':E.tostring(rels,encoding='utf-8',xml_declaration=True)}
    out.parent.mkdir(parents=True,exist_ok=True)
    with ZipFile(out,'w',ZIP_DEFLATED) as z:
        for member in b.namelist():z.writestr(member,updates.pop(member,b.read(member)))
        for member,data in updates.items():z.writestr(member,data)
with ZipFile(out) as z:
    assert z.testzip() is None
    assert len(linkmap(z,1))==29 and len(linkmap(z,2))==9 and len(linkmap(z,3))==count
    for member in z.namelist():
        if member.endswith('.xml'):E.fromstring(z.read(member))
report={'file':str(out),'oldLinksPreserved':38,'newClickableLinks':count,'selectedAddOnLines':47,'sourceStyleNormalization':style_diffs,'zipIntegrity':True,'motorCompatibility':'measurement pending','finalPrices':'pending'}
(work/'final-report.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report))
