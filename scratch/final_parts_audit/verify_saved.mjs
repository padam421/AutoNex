import fs from 'node:fs/promises';
import path from 'node:path';
import { FileBlob, SpreadsheetFile } from '@oai/artifact-tool';
const root=process.cwd();
const file=path.join(root,'outputs/01a1c8ce-550c-7ec2-a1be-fa171fec8ca9/PROJECT-KAVACH_Complete_Order_Audit_19Nov2026.xlsx');
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(file));
const sh=wb.worksheets.getItem('19 Nov Add-ons');
if(sh.getRange('A6').values[0][0]!=='Rates pending')throw Error('Pending rates missing after save/import');
if(sh.getRange('D6').values[0][0]!==1502)throw Error('Historical subtotal changed');
console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:10},maxChars:1000})).ndjson);
for(const [name,range,img] of [['Order List','A2:I8','saved-order.png'],['Reuse aur Setup','A14:F17','saved-reuse.png'],['19 Nov Add-ons','A1:J12','saved-audit.png']]){
 const b=await wb.render({sheetName:name,range,scale:1,format:'png'});
 await fs.writeFile(path.join(root,'scratch/final_parts_audit',img),new Uint8Array(await b.arrayBuffer()));
}
console.log('Saved workbook imported, cached values and rendered views verified.');
