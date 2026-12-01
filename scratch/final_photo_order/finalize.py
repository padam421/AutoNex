"""Add native XLSX hyperlinks and view settings not exposed by the authoring API."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from xml.etree import ElementTree as E

here=Path(__file__).resolve().parent
report=json.loads((here/'report.json').read_text(encoding='utf-8'))
p=Path(report['outputPath'])
links=json.loads((here/'links.json').read_text(encoding='utf-8'))
ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
rn='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
pn='http://schemas.openxmlformats.org/package/2006/relationships'
ct='http://schemas.openxmlformats.org/package/2006/content-types'
E.register_namespace('',ns);E.register_namespace('r',rn)
with ZipFile(p) as z:
    blobs={i.filename:z.read(i.filename) for i in z.infolist()}
for i in (1,2):
    sn=f'xl/worksheets/sheet{i}.xml';rp=f'xl/worksheets/_rels/sheet{i}.xml.rels'
    t=E.fromstring(blobs[sn]); old=t.find(f'{{{ns}}}hyperlinks')
    if old is not None:t.remove(old)
    rel=E.fromstring(blobs[rp]) if rp in blobs else E.Element(f'{{{pn}}}Relationships')
    for r in list(rel):
        if r.get('Type','').endswith('/hyperlink'):rel.remove(r)
    h=E.Element(f'{{{ns}}}hyperlinks')
    for j,d in enumerate(links[str(i)],1):
        rid=f'kavachLink{j}'
        E.SubElement(h,f'{{{ns}}}hyperlink',{'ref':d['address'],f'{{{rn}}}id':rid})
        E.SubElement(rel,f'{{{pn}}}Relationship',{'Id':rid,'Type':rn+'/hyperlink','Target':d['url'],'TargetMode':'External'})
    # OOXML element order: hyperlinks precede printOptions/pageMargins/pageSetup/drawing/tableParts.
    before={'printOptions','pageMargins','pageSetup','headerFooter','rowBreaks','colBreaks','customProperties','cellWatches','ignoredErrors','smartTags','drawing','legacyDrawing','legacyDrawingHF','picture','oleObjects','controls','webPublishItems','tableParts','extLst'}
    pos=next((j for j,x in enumerate(list(t)) if x.tag.split('}')[-1] in before),len(t))
    t.insert(pos,h)
    for sv in t.findall(f'{{{ns}}}sheetViews/{{{ns}}}sheetView'):
        sv.set('zoomScale','80');sv.set('zoomScaleNormal','80');sv.set('showGridLines','0')
    blobs[sn]=E.tostring(t,encoding='utf-8',xml_declaration=True)
    blobs[rp]=E.tostring(rel,encoding='utf-8',xml_declaration=True)
types=E.fromstring(blobs['[Content_Types].xml'])
if not any(x.get('Extension')=='rels' for x in types):
    E.SubElement(types,f'{{{ct}}}Default',{'Extension':'rels','ContentType':'application/vnd.openxmlformats-package.relationships+xml'})
blobs['[Content_Types].xml']=E.tostring(types,encoding='utf-8',xml_declaration=True)
tmp=p.with_suffix('.tmp.xlsx')
with ZipFile(tmp,'w',ZIP_DEFLATED) as z:
    for n,b in blobs.items():z.writestr(n,b)
tmp.replace(p)

# Independent saved-file validation. Read-only use of openpyxl, no authoring.
from openpyxl import load_workbook
values=load_workbook(p,data_only=True,read_only=False)
formulas=load_workbook(p,data_only=False,read_only=False)
order=values['Order List'];fOrder=formulas['Order List']
assert abs(order['G6'].value-report['expected'])<0.001
assert order['J6'].value==report['selectedLines']
rows=[]
for r in range(11,11+report['rows']):
    q=order.cell(r,7).value;rate=order.cell(r,8).value;total=order.cell(r,9).value
    assert total==round(q*(rate or 0),2)
    if q>0:assert fOrder.cell(r,13).hyperlink, f'Missing purchase hyperlink row {r}'
    if str(order.cell(r,2).value)=='Nahi mangwana':assert q==0
    rows.append((order.cell(r,1).value,q,total))
assert len({r[0] for r in rows})==len(rows)
for sheet in values:
    for row in sheet:
        for cell in row:assert cell.data_type!='e',(sheet.title,cell.coordinate,cell.value)
for idx,sheet in enumerate(formulas,1):
    assert len(sheet.tables)==(1 if idx==1 else 0)
    assert len([c for row in sheet for c in row if c.hyperlink])==len(links[str(idx)])
    assert sheet.sheet_view.showGridLines is False
assert fOrder.freeze_panes=='D11',fOrder.freeze_panes
assert formulas['Reuse aur Setup'].freeze_panes=='C6'
assert len(fOrder.data_validations.dataValidation)==1
assert len(formulas['Reuse aur Setup'].data_validations.dataValidation)==1
with ZipFile(p) as z:assert z.testzip() is None
before=json.loads((here/'catalog-before-removal.json').read_text(encoding='utf-8'))
expected_items=[x for x in before if x['qty']>0 and x['group']!='Nahi mangwana']
assert [x[0] for x in rows]==[x['id'] for x in expected_items]
assert all(x[1]>0 for x in rows)
for r,item in zip(range(11,11+len(rows)),expected_items):
    assert order.cell(r,7).value==item['qty']
    assert order.cell(r,8).value==item['rate']
    assert fOrder.cell(r,13).hyperlink.target==item['url']
assert not any(str(c.value).startswith(('I0','I1','I2','N0','N1')) for row in values['Reuse aur Setup'] for c in row if c.column==1 and c.value)
checks={'total':order['G6'].value,'newOrderLines':order['J6'].value,'hyperlinks':sum(map(len,links.values())),'sheets':formulas.sheetnames,'noFormulaErrors':True,'zipValid':True,'freezePanes':[s.freeze_panes for s in formulas],'onlyPurchaseRows':True,'retainedQuantitiesPricesLinks':True,'removedOrderRows':len(before)-len(rows)}
(here/'saved-validation.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),encoding='utf-8')
values.close();formulas.close()
print(json.dumps(checks,ensure_ascii=False))
