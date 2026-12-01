import fs from 'node:fs/promises';
import path from 'node:path';
import { FileBlob, SpreadsheetFile } from '@oai/artifact-tool';

const root = process.cwd();
const work = path.join(root, 'scratch/final_parts_audit');
const source = path.join(root, 'outputs/01a1b442-ca85-7541-b074-b3f2f328fe09/PROJECT-KAVACH_Final_Order_Balotra_Train_Received.xlsx');
const wb = await SpreadsheetFile.importXlsx(await FileBlob.load(source));
if(process.argv.includes('--dedupe')) {
  const corrections=JSON.parse(await fs.readFile(path.join(work,'changes.json'),'utf8'));
  for(const [index,edits] of Object.entries(corrections.edits)) {
    const s=wb.worksheets.getItemAt(Number(index)-1);
    for(const [address,value] of Object.entries(edits))s.getRange(address).values=[[value]];
  }
  const order=wb.worksheets.getItem('Order List');
  order.getRange('A2').values=[['PROJECT KAVACH | Corrected order - no duplicate purchases']];
  order.getRange('A3').values=[['19 Nov correction: existing hardware/tools reuse; original selected parts already ordered. Previous 47-line add-on list withdrawn.']];
  order.getRange('A7').values=[['Existing samaan aur already-ordered items dobara nahi. Sirf 19 Nov Add-ons tab ka confirmed-missing / pending-stock distinction dekho.']];
  order.getRange('A8').values=[['Rs1502 original historical subtotal only. Motor compatibility and physical fit pending; additional sensors/drivers/spares blanket-order nahi.']];
  order.getRange('J6').formulas=[['=COUNTIFS(J11:J32,"Ordered: user 19 Nov",G11:G32,">0")']];
  const reuse=wb.worksheets.getItem('Reuse aur Setup');
  reuse.getRange('A3').values=[['Existing hardware/tools available per old photos/checklist. Latest user correction: do not rebuy them. Uncertain stock stays unconfirmed.']];
  reuse.getRange('E29').values=[['Existing MAIN Micro-USB cable reuse. USB-C was ticked on old list; check data support when C3 arrives. No duplicate cable order now.']];
  const s=wb.worksheets.add('19 Nov Add-ons');
  s.showGridLines=false;
  s.getRange('A1:F28').format={font:{name:'Arial',size:11,color:'#19344D'},verticalAlignment:'center',wrapText:true};
  for(const [i,w] of [34,48,12,15,60,48].entries())s.getRangeByIndexes(0,i,28,1).format.columnWidth=w;
  function line(r,title,text){s.mergeCells(`A${r}:B${r}`);s.getRange(`A${r}`).values=[[title]];s.mergeCells(`C${r}:F${r}`);s.getRange(`C${r}`).values=[[text]];s.getRange(`A${r}:F${r}`).format.rowHeight=42;}
  s.mergeCells('A2:F2');s.getRange('A2').values=[['PROJECT KAVACH | Corrected extra-order check | 19 Nov 2026']];s.getRange('A2:F2').format.font={name:'Arial',size:16,bold:true,color:'#19344D'};s.getRange('A2:F2').format.rowHeight=32;
  s.mergeCells('A3:F3');s.getRange('A3').values=[['Previous 47-line add-on shopping list WITHDRAWN. Existing supplies and already-ordered parts are not new purchases.']];s.getRange('A3:F3').format.rowHeight=32;
  s.getRange('A5:F5').values=[['Status','Item / specification','New qty','Unit','Reason / evidence','Decision']];s.getRange('A5:F5').format={fill:'#254B68',font:{name:'Arial',size:11,bold:true,color:'#FFFFFF'},rowHeight:30,wrapText:true};
  const rows=[
    ['Previously unavailable','Regulated 5V 3A enclosed adapter, Micro-USB plug',1,'piece','User earlier reported no 5V USB charger / power bank. Existing power is computer USB.','Recommended for independent stationary demo power; if now available, reuse it.'],
    ['Stock not confirmed','2.54 mm male 40-pin header strips',0,'strip','Original R02 C3 is No Header. Headers not separately confirmed in inventory.','If absent, 2 strips. Direct solder is an alternative. Do not assume missing.'],
    ['Stock not confirmed','2.54 mm female 40-pin socket strips',0,'strip','Removable mounting option. Quantity on hand unknown.','If desired and absent, 2 strips. Not required for direct solder mounting.'],
    ['Stock not confirmed','Flexible 4-core signal cable, 26-28 AWG',0,'metre','Optional tidy sensor harness. Existing jumpers and ordered power wire already recorded.','If suitable existing cable unavailable, 1 metre. No blanket repurchase.'],
    ['Reuse first','JST-SM 2-pin connector pair, both halves',0,'pair','R12 was qty 0 because native barrel connector exists.','Only if native connector / chosen motor disconnect cannot be reused: 1 pair.'],
  ];
  s.getRange('A6:F10').values=rows;s.getRange('A6:F10').format.rowHeight=80;s.getRange('C6:C10').format.horizontalAlignment='right';
  for(const r of [7,9])s.getRange(`A${r}:F${r}`).format.fill='#F3F6F8';
  line(12,'No duplicate tools','Soldering iron, solder/flux, cutter/stripper, screwdrivers, glue gun/sticks, breadboard/perfboard, tape/heat-shrink/ties and mounting materials reuse from recorded stock.');
  line(13,'No duplicate components','Working MAIN/CAM, HC-SR04, installed IR, MPU, sound module, relay/buzzer/LED/BC547 remain. New original-order components remain ordered.');
  line(14,'Removed reserves','No extra C3, HC-SR04/IR, TCRT5000, VL53L0X, MP6550 or Pololu regulator purchase by default. No mandatory extra camera programmer.');
  line(15,'Removed extra quantities','Extra capacitors, fuse assortment, 9V meter battery, resistor/LED kits and extra AA pack withdrawn. Original order already covers the planned components / meter battery.');
  line(17,'Assembly stock check','Iron stand, wick, clips and ruler were not all individually confirmed. Unknown means check toolkit, not automatically buy.');
  line(18,'Remaining uncertainty','Actual motor current/rating and board mounting fit still need physical verification. Current order is not a guarantee that every unmeasured motor fits the driver.');
  line(20,'Sources','Original Order List + Reuse aur Setup sheets, user photos/checklist and latest instruction to exclude existing stock.');
  line(21,'Power example','https://robu.in/product/orange-5v-3a-power-adapter-with-micro-usb-plug-bis-approved/');
  line(22,'Price / shipping','Not quoted in this correction. Check actual delivered price before payment. Current working wiring and firmware unchanged.');
  wb.recalculate();
  if(order.getRange('G6').values[0][0]!==1502)throw Error('Original subtotal changed');
  if(rows.filter(r=>r[2]>0).length!==1)throw Error('Duplicate items still selected');
  console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A',options:{useRegex:true,maxResults:10},maxChars:1000})).ndjson);
  for(const [range,name] of [['A1:F10','corrected-missing.png'],['A12:F22','corrected-reuse.png']]){const b=await wb.render({sheetName:s.name,range,scale:1,format:'png'});await fs.writeFile(path.join(work,name),new Uint8Array(await b.arrayBuffer()));}
  const target=path.join(root,'outputs/01a1c8ce-550c-7ec2-a1be-fa171fec8ca9/PROJECT-KAVACH_Corrected_No_Duplicates_19Nov2026.xlsx');
  await(await SpreadsheetFile.exportXlsx(wb)).save(target);
  console.log('CORRECTED: new corrected workbook saved because previous file is open/locked; 47-line extras withdrawn; uncertain stock qty 0.');
  process.exit(0);
}
console.log((await wb.inspect({kind:'workbook,sheet,table', maxChars:2600, tableMaxRows:3,tableMaxCols:5})).ndjson);
if (process.argv.includes('--inspect-only')) for (const [name,range,file] of [['Order List','A10:I16','before-order.png'],['Reuse aur Setup','A14:F19','before-reuse.png']]) {
  const blob = await wb.render({sheetName:name,range,scale:1.2,format:'png'});
  await fs.writeFile(path.join(work,file),new Uint8Array(await blob.arrayBuffer()));
}
if (!process.argv.includes('--inspect-only')) {
const out = path.join(root,'outputs/01a1c8ce-550c-7ec2-a1be-fa171fec8ca9');
await fs.mkdir(out,{recursive:true});
const urls = {
 adapter:'https://robu.in/product/orange-5v-3a-power-adapter-with-micro-usb-plug-bis-approved/',
 micro:'https://probots.co.in/usb-to-micro-usb-cable-wire-1m-for-nodemcu-raspberry-pi.html',
 male:'https://quartzcomponents.com/collections/header-pins',
 female:'https://quartzcomponents.com/collections/header-pins/products/40-pin-straight-female-berg-strips',
 c3:'https://www.waveshare.com/wiki/ESP32-C3-Zero',
 drv:'https://www.ti.com/product/DRV8833',
 buck:'https://www.monolithicpower.com/en/products/mp1584.html',
 tof:'https://www.st.com/resource/en/application_note/dm00280486-using-multiple-vl53l0x-in-a-single-design-stmicroelectronics.pdf',
 boost:'https://www.mouser.com/catalog/specsheets/DFRobot_03312022_DF00123_DC_DC_Converter_XL60091_DataSheet.pdf',
 charger:'https://www.toppwr.com/eproduct/view.php?id=478',
 encoder:'https://www.vishay.com/docs/83760/tcrt5000.pdf',
};
const set=(s,a,v)=>s.getRange(a).values=[[v]];
const order=wb.worksheets.getItem('Order List');
const reuse=wb.worksheets.getItem('Reuse aur Setup');
const edits={'1':{},'2':{}};
function edit(s,n,a,v){set(s,a,v);edits[n][a]=v;}
edit(order,'1','A2','PROJECT KAVACH | Original Order + 19 Nov Audit');
edit(order,'1','A3','Original rates: 07 Nov 2026. Train received: 17 Nov. User says selected items ordered, not received. Add-ons third tab mein hain.');
edit(order,'1','G5','Old order subtotal');
edit(order,'1','J5','Ordered lines');
order.getRange('J6').formulas=[['=COUNTIFS(J11:J32,"Ordered: user 19 Nov",G11:G32,">0")']];
edit(order,'1','A7','Original selected items ko dobara order mat karo. Extra quantities aur stock checks: 19 Nov Add-ons tab.');
edit(order,'1','A8','Rs1502 purane selected items ka historical subtotal hai. Add-ons, current checkout, GST/delivery aur motor compatibility ismein include nahi hain.');
const src=JSON.parse(await fs.readFile(path.join(work,'source.json'),'utf8'));
for (const row of src['Order List']) for(const [addr,val] of Object.entries(row)) if(/^G(?:1[1-9]|2\d|3[0-2])$/.test(addr) && Number(val)>0) edit(order,'1','J'+addr.slice(1),'Ordered: user 19 Nov');
edit(order,'1','B24','Core');
edit(order,'1','E24','C3 ke liye 4-AA pack se regulated supply. Photo ka XL6009 boost is MP1584 buck ka replacement nahi.');
edit(order,'1','O24','MP1584 input minimum 4.5V. C3 pad accepts 3.7-6V; proposed 4.00V ko meter aur motor-start load par verify karo. Low pack par stop. R14 ordered rehna chahiye.');
edit(order,'1','B25','Core');
edit(order,'1','O25','User ke paas unused optical IR ab available nahi. R15 wheel pickup chahiye. 3.3V-compatible pulses, actual gap aur 10 wheel turns verify. One channel gives speed magnitude, independent direction nahi.');
// Reclassifying these two lines changes their category subtotal, not the old order total.
order.getRange('A6').formulas=[['=SUMIF(B11:B32,"Core",I11:I32)']];
order.getRange('C6').formulas=[['=SUMIF(B11:B32,"Fallback",I11:I32)']];
edit(reuse,'2','A3','19 Nov audit: user ne selected new items order kiye, abhi received nahi. Latest photo identifies XL6009 and 4056-type boards. Extra spare IR available nahi.');
edit(reuse,'2','B15','4056-type USB-C charge board');
edit(reuse,'2','C15','Single-cell lithium charger type; exact IC variant photo se unconfirmed');
edit(reuse,'2','D15','Current plan mein use nahi');
edit(reuse,'2','E15','Compatible 1S Li-ion charging only. AA pack ka charger ya regulated 5V rail nahi. Purple cell chemistry verify hue bina connect nahi.');
edit(reuse,'2','F15','User photo 19 Nov');
edit(reuse,'2','B16','XL6009 adjustable boost');
edit(reuse,'2','C16','XL6009E1 marking visible; step-up board');
edit(reuse,'2','D16','Buck replacement nahi');
edit(reuse,'2','E16','4-AA pack ko neeche regulate karne ke liye R14 MP1584 retain. XL6009 ko output meter se verify kiye bina ESP32/CAM par nahi lagana.');
edit(reuse,'2','F16','User photo 19 Nov');
edit(reuse,'2','D17','Extra board unavailable');
edit(reuse,'2','E17','19 Nov user correction: unused IR available nahi. Installed working 3-pin IR ko wahi rakho. Ordered R15 wheel sensor retain.');
edit(reuse,'2','F17','User confirmation 19 Nov');
edit(reuse,'2','C29','MAIN uses Micro-USB (user confirmed); C3 uses USB-C');
edit(reuse,'2','D29','MAIN cable available');
edit(reuse,'2','E29','MAIN spare data cable A02 add. Existing USB-C cable data enumeration confirm; absent ho to C01 qty 1. Battery unplug before USB programming.');
edit(reuse,'2','F29','User + C3 docs, 19 Nov');
// Categories and affected caches are verified after calculation.
const audit=wb.worksheets.add('19 Nov Add-ons');
audit.showGridLines=false;audit.tabColor='#C77D18';
const font={name:'Arial',size:11,color:'#19344D'};
audit.getRange('A1:J110').format.font=font;
const widths=[8,18,45,9,12,13,18,38,48,58];
for(let i=0;i<widths.length;i++)audit.getRangeByIndexes(0,i,110,1).format.columnWidth=widths[i];
audit.getRange('A1:J110').format.verticalAlignment='center';
audit.getRange('A1:J110').format.wrapText=true;
function band(r,text){audit.mergeCells(`A${r}:J${r}`);set(audit,`A${r}`,text);audit.getRange(`A${r}:J${r}`).format={fill:'#18344C',font:{name:'Arial',size:12,bold:true,color:'#FFFFFF'},rowHeight:30,wrapText:true};}
audit.mergeCells('A2:J2');set(audit,'A2','PROJECT KAVACH | Last-order parts audit | 19 November 2026');audit.getRange('A2:J2').format.font={name:'Arial',size:16,bold:true,color:'#18344C'};audit.getRange('A2:J2').format.rowHeight=32;
audit.mergeCells('A3:J3');set(audit,'A3','Scope: one toy train, website speed/STOP, measured wheel speed, front obstacle stop, existing sensor dashboard + QVGA camera. MAIN/CAM trackside, C3 onboard.');audit.getRange('A3:J3').format.rowHeight=34;
audit.mergeCells('A5:C5');set(audit,'A5','EXTRA SHOPPING TOTAL');
audit.mergeCells('A6:C6');audit.getRange('A6').formulas=[['=IF(COUNTIFS(G13:G25,"Rate pending")+COUNTIFS(G30:G38,"Rate pending")+COUNTIFS(G72:G96,"Rate pending")>0,"Rates pending",SUM(G13:G25,G30:G38,G72:G96))']];
audit.mergeCells('D5:F5');set(audit,'D5','ALREADY ORDERED: HISTORICAL SUBTOTAL');
audit.mergeCells('D6:F6');audit.getRange('D6').formulas=[["='Order List'!G6"]];audit.getRange('D6').setNumberFormat('"Rs "#,##0.00');
audit.getRange('D6:F6').format.horizontalAlignment='left';
audit.mergeCells('G5:J5');set(audit,'G5','MOTOR FIT / CURRENT');
audit.mergeCells('G6:J6');set(audit,'G6','Pending. Driver compatibility final nahi.');
audit.getRange('A5:J6').format.rowHeight=26;audit.getRange('A5:J5').format.font={...font,bold:true,size:10};audit.getRange('A6:J6').format.font={...font,bold:true,size:14};
audit.mergeCells('A8:J8');set(audit,'A8','Latest user instruction: doubtful tools/consumables available NAHI maane. Sections A, B, E ki positive quantities extra order list hain. Already-paid cart ke duplicate mat lo. Prices/shipping pending.');audit.getRange('A8:J8').format.rowHeight=32;
audit.mergeCells('A9:J9');set(audit,'A9','Sensor count current forward-stop plan ke liye covered hai. Reverse obstacle stop, long battery runtime aur onboard camera current scope mein final nahi. Software integration aur real stopping tests abhi baaki hain.');audit.getRange('A9:J9').format.rowHeight=32;
audit.mergeCells('A10:J10');set(audit,'A10','Returns guaranteed nahi: https://probots.co.in/return-policy general returns allow nahi karti. Spare items reserve hain, sab install nahi honge. Checkout par each seller ki exact return policy dekho.');audit.getRange('A10:J10').format.rowHeight=32;
band(11,'A. Add now: assembly aur power support. Pehle se paid cart mein ho to duplicate quantity mat lo.');
const header=['ID','Decision','Exact item / specification','Extra qty','Unit','Rate / unit Rs','Extra amount Rs','Kyun chahiye','Buy / fit note','Source / evidence'];
const rows=[
['A01','Add now','Regulated 5V 3A enclosed adapter, Micro-USB output',1,'piece',null,null,'MAIN + camera ke stationary demo ko independent USB power.','Only MAIN Micro-USB socket se power. Computer aur adapter ko ek saath Y-cable se mat jodo. Not train motor supply.',urls.adapter],
['A02','Add now','USB-A to Micro-USB DATA cable, 0.3-1 m',1,'piece',99,null,'Existing cable ka backup aur USB detection/power fault isolate.','Data sync + power dono. Charge-only cable nahi. MAIN connector user-confirmed.',urls.micro],
['A03','Add now','2.54 mm 1x40 male breakaway header strips',2,'strip',null,null,'No-header C3 aur naye breakout/perfboard assembly.','Same 2.54 mm pitch. Direct solder bhi possible; strips wiring aur reuse aasaan banayengi.',urls.male],
['A04','Add now','2.54 mm 1x40 female socket header strips',2,'strip',null,null,'Controller/modules ko removable mounting aur test access.','Board ke exposed pad spacing se match. Female strip cut karte waqt ek socket sacrifice ho sakta hai.',urls.female],
['A05','Add now','JST-SM 2-pin connector pairs, BOTH halves with pigtails',2,'pair',null,null,'R12 qty 0 tha. One motor disconnect + one battery connector fallback.','Native barrel reuse ho sakta hai. Pair means male + female. Current rating measured motor se match; colours se polarity assume nahi.','R12 old list qty 0. Buy 2 pairs as final-order allowance.'],
['A06','Add now','Flexible 6-core stranded signal cable, 26-28 AWG',1,'metre',null,null,'ToF I2C, optional XSHUT aur wheel pickup tak secure signal wiring.','Short harness banega. Motor current ke liye ordered R10/R11 power wire use.','Engineering assembly allowance; connector pinout later verify.'],
['A07','Add now','Momentary normally-open tactile pushbuttons, 6x6 mm',2,'piece',null,null,'One local STOP button + one spare on train controller.','Software STOP input only. Existing master cutoff alag rahega. Pull-up and firmware baad mein add honge.','Engineering addition. No extra relay required.'],
['A08','Add now','100 nF / 0.1 uF / 104 ceramic capacitors, >=25V',7,'piece',null,null,'R07 ke 3 + extra 7 = total 10. Motor, logic, sensor, ADC decoupling + spares.','Non-polar. Actual placement build par. Pehle se 10-pack ordered ho to extra 0.','R07 ordered qty 3. Additional 7 pieces only.'],
['A09','Add now','470 uF 16V radial electrolytic capacitor',1,'piece',null,null,'R08 ke 1 + extra 1 = total 2. Rail buffer / spare.','Polarity verify. Capacitor wiring/contact fault ka replacement nahi.','R08 ordered qty 1. Add 1 piece.'],
['A10','Add now','100 uF 16-25V radial electrolytic capacitors',2,'piece',null,null,'R09 ke 1 + extra 2 = total 3. Controller/sensor supply and spare.','Polarity verify; pack contents check.','R09 ordered qty 1. Add 2 pieces.'],
['A11','Add now','Short jumper bundle: 20 female-female + 20 male-female',1,'40-wire kit',null,null,'Fresh ground/test leads aur naye boards ki bench checks.','10-20 cm. Moving train ke final power path par Dupont jumpers nahi. Existing equivalent spare bundle ho to skip.','Existing wires mostly in working setup; spare count not confirmed.'],
['A12','Add now','5x20 mm slow-blow fuse set: 1A, 1.5A, 2A; 2 each',1,'6-fuse set',null,null,'R06 ke 2A pair ke alawa lower ratings + replacements.','Final fuse current measured startup, wiring aur holder rating se choose. Repeated blowing par larger fuse blindly nahi.','Motor current pending. Fuse selection is not a motor-driver rating.'],
['A13','Reserve','9V 6F22 battery for multimeter',1,'piece',null,null,'R22 default 0 tha. Ordered meter battery ke liye cheap spare.','Meter includes installed battery according to old list. Yeh train / ESP32 ki supply nahi.','R13 meter already ordered. R22 old default 0.'],
];
function writeTable(start,data){audit.getRangeByIndexes(start-1,0,1,10).values=[header];audit.getRange(`A${start}:J${start}`).format={fill:'#254B68',font:{...font,bold:true,color:'#FFFFFF'},rowHeight:30,horizontalAlignment:'center',wrapText:true};for(let i=0;i<data.length;i++){const r=start+1+i;audit.getRange(`A${r}:J${r}`).values=[data[i]];audit.getRange(`G${r}`).formulas=[[`=IF(D${r}=0,0,IF(ISNUMBER(F${r}),ROUND(D${r}*F${r},2),"Rate pending"))`]];audit.getRange(`A${r}:J${r}`).format.rowHeight=96;if(i%2===1)audit.getRange(`A${r}:J${r}`).format.fill='#F3F6F8';}audit.getRange(`D${start+1}:D${start+data.length}`).format.fill='#FFF2CF';audit.getRange(`F${start+1}:F${start+data.length}`).format.fill='#FFF2CF';audit.getRange(`F${start+1}:G${start+data.length}`).setNumberFormat('#,##0.00');audit.getRange(`D${start+1}:G${start+data.length}`).format.horizontalAlignment='right';}
writeTable(12,rows);
band(28,'B. Buy now under latest instruction: assume uncertain stock absent. Backup parts are included; installation follows actual measurements.');
const conditional=[
['C01','Add now','USB-A to USB-C DATA cable',1,'piece',null,null,'New C3 USB programming. Assume no suitable cable spare.','Needed total 1. Must support PC data; charge-only cable nahi.',urls.c3],
['C02','Add now','JST-SM 6-pin connector pairs, both halves + pigtails',2,'pair',null,null,'Detachable front sensor; second spare / rear sensor harness.','6 pins give room for XSHUT. Old R21 4-pin qty 0 ko duplicate order nahi. Signal connection, not motor power.','R21 default 0. Upgrade to 6-pin for XSHUT allowance.'],
['C03','Add now','Desoldering braid, 2 mm x approx 1.5 m',1,'roll',null,null,'Train motor/receiver rewiring and solder repair.','Assume no wick. Electronics flux/solder in section E.','Latest user: uncertain tools absent.'],
['C04','Add now','Stable soldering iron stand with tip cleaner',1,'set',null,null,'Iron rest and tip cleaning.','If the selected iron KIT includes stand + cleaner, reduce this separate line to 0.','Latest user: uncertain tools absent.'],
['C05','Add now','Small insulated crocodile test leads, one red/black pair',1,'pair',null,null,'Meter continuity and fixed low-voltage measurements.','Meter should include probes. Clips supplement probes. Never clip current range across battery.','Latest user: uncertain tools absent.'],
['C06','Reserve','Matching LR6 alkaline AA 1.5V pack of 4',1,'4-cell pack',null,null,'Spare demo pack. Original R04 covers first set.','Use full matching sets. No AA alkaline charging with 4056 module.','R04 ordered 1 pack + extra 1 pack = 8 matching-type cells.'],
['C07','Reserve','TCRT5000 3.3V-compatible reflective module',1,'piece',null,null,'Backup wheel pickup / mounting experiment.','R15 already ordered 1. One channel gives speed magnitude.','R15 total 2 including this spare.'],
['C08','Reserve / rear','VL53L0X breakout, 3.3V-host compatible, accessible XSHUT',1,'piece',null,null,'Spare front sensor; can support rear coverage after separate firmware change.','One front sensor already ordered. Two installed sensors need address/XSHUT wiring; automatic reverse remains locked until tested.',urls.tof],
['C09','Backup driver','Pololu 4733 MP6550 single brushed DC motor driver carrier',1,'piece',null,null,'Documented backup to generic DRV8833. Manufacturer carrier: 1.8-22V, about 1.7A continuous / 2.5A peak.','3.3V logic supported. Use ONE driver at a time. Actual motor still must fit current/thermal limits; this does not prove unknown motor compatibility.','https://www.pololu.com/product/4733 | India example: https://www.fabtolab.com/pololu-4733-mp6550-single-brushed-dc-motor-driver-carrier'],
];
writeTable(29,conditional);
band(41,'C. Coverage of the saved build. Parts available does not mean integration software has been completed.');
const coverage=[
['Website speed / STOP','R02 C3 + R03 driver','Ordered; receiver-to-motor isolation and controller fit pending. New train firmware and command ACK/timeout tests still needed.'],
['Measured train speed','R15 wheel sensor','Ordered. Extra unused IR unavailable. Marker tape and mounting material existing. Verify counts per wheel revolution.'],
['Forward obstacle stop','R20 VL53L0X','Ordered one front sensor. Stopping distance must be measured. Reverse automatic mode remains locked.'],
['Battery + control power','R04, R05/06/14, R16-19','Ordered. XL6009 is a boost and does not replace the buck. Fresh/load voltage and motor-start rail stability remain to be measured.'],
['Existing readings + camera','MAIN V5 + CAM V3/QVGA','User reports working. Camera direct GND stays. No upload or wiring change done during this audit.'],
['Bench tools / assembly','R13 meter + old tools','Meter ordered. Perfboard, breadboard, power wires, solder/flux, cutters, glue, tape/ties and mounting hardware already listed. Stock checks above cover uncertain consumables.'],
['Train mechanics','Received train + supplied track','Reuse motor/gears/wheels/couplers and track. Board space, wheel sensor gap, curve clearance and final mount still require physical check.'],
];
for(let i=0;i<coverage.length;i++){const r=42+i;audit.mergeCells(`A${r}:C${r}`);set(audit,`A${r}`,coverage[i][0]);audit.mergeCells(`D${r}:F${r}`);set(audit,`D${r}`,coverage[i][1]);audit.mergeCells(`G${r}:J${r}`);set(audit,`G${r}`,coverage[i][2]);audit.getRange(`A${r}:J${r}`).format.rowHeight=46;if(i%2===1)audit.getRange(`A${r}:J${r}`).format.fill='#F3F6F8';}
band(51,'D. Before final order closure: unresolved motor compatibility and actual cart contents');
const gates=[
['Motor','Unknown, user 19 Nov','Motor voltage/model, running/startup current and the actual DRV8833 board must be checked. TI ratings vary by package: PW 0.5A RMS/channel; PWP/RTY 1.5A at specified conditions. Carrier cooling also matters.'],
['Power','Load test pending','MP1584 needs >=4.5V input. Proposed 4.00V C3 rail must stay within board requirements during motor starts. Low battery threshold/runtime test needed. Long runtime not guaranteed by capacitor additions.'],
['Paid cart','User says ordered','Original default-0 lines were not selected. A/B/E now add those gaps and full assembly tools under latest user instruction. Deduct actual paid-cart duplicates. Prices, pack size and shipping need checkout.'],
['Physical fit','Not measured','Check actual motor, C3/driver space, wheel marker access and supplied track curves. Extra brackets/hardware already listed as existing; no guessed replacement motor/wheels ordered.'],
['Scope','Forward auto-stop','This audit covers the saved one-train demo. Additional directions/sensors, onboard camera relocation or full rail-safety capability require separate design.'],
];
for(let i=0;i<gates.length;i++){const r=52+i;audit.mergeCells(`A${r}:B${r}`);set(audit,`A${r}`,gates[i][0]);audit.mergeCells(`C${r}:D${r}`);set(audit,`C${r}`,gates[i][1]);audit.mergeCells(`E${r}:J${r}`);set(audit,`E${r}`,gates[i][2]);audit.getRange(`A${r}:J${r}`).format.rowHeight=52;}
band(59,'Technical sources. Checked 19 Nov 2026. Seller checkout / delivery is not confirmed by these links.');
const sources=[['Waveshare C3-Zero',urls.c3,'USB-C, no USB-UART bridge; external 5V-marked pad 3.7-6V.'],['TI DRV8833',urls.drv,'Package-dependent current and voltage range; verify actual carrier.'],['MPS MP1584',urls.buck,'Step-down converter; 4.5V minimum input.'],['XLSEMI XL6009 datasheet',urls.boost,'Chip marking in latest user photo. Photo board identified as step-up type.'],['Top Power TP4056',urls.charger,'Single-cell lithium charger family; exact chip variant on photo unconfirmed.'],['Vishay TCRT5000',urls.encoder,'Reflective wheel marker, mounting gap dependent.'],['ST multiple VL53L0X',urls.tof,'Extra reverse sensor would require separate addressing and XSHUT.'],['Existing plan','hardware/kavach_model_railway_order/RECEIVED_TRAIN_HINGLISH.md','One train, MAIN trackside, C3 onboard, forward-only automatic obstacle coverage.'],['Source order','PROJECT-KAVACH_Final_Order_Balotra_Train_Received.xlsx','Original selected subtotal Rs1502 at historical rates. No invoice or current cart supplied.']];
for(let i=0;i<sources.length;i++){const r=60+i;audit.mergeCells(`A${r}:C${r}`);set(audit,`A${r}`,sources[i][0]);audit.mergeCells(`D${r}:G${r}`);set(audit,`D${r}`,sources[i][1]);audit.mergeCells(`H${r}:J${r}`);set(audit,`H${r}`,sources[i][2]);audit.getRange(`A${r}:J${r}`).format.rowHeight=40;}
audit.freezePanes.freezeRows(12);audit.freezePanes.freezeColumns(3);
band(70,'E. Assembly kit + power backup: user says assume absent. These are supplies / reserves, not additional project features.');
const fullKit=[
['D01','Add now','Temperature-controlled soldering iron, fine tip, Indian mains plug',1,'kit',null,null,'PCB, headers, wire joints and train integration.','60W-class fine-tip kit is sufficient. C04 covers separate stand; if included in kit, do not duplicate.','Old inventory assumed one existed. Latest instruction overrides that assumption.'],
['D02','Add now','Electronics rosin-core solder wire, 0.6-0.8 mm',1,'50g spool',null,null,'Solder headers, perfboard and harness.','Electronics grade, not plumbing solder.','Assembly consumable allowance.'],
['D03','Add now','Non-corrosive electronics soldering flux',1,'10-20g tub',null,null,'Reliable wetting during solder assembly / repairs.','Electronics-safe rosin/no-clean type.','Assembly consumable allowance.'],
['D04','Add now','Flush side cutter',1,'piece',null,null,'Trim leads and small signal wires.','Use appropriate cutter for wire size.','Tools assumed absent by latest instruction.'],
['D05','Add now','Wire stripper suitable for 22-30 AWG',1,'piece',null,null,'Power/signal harness ends.','Must cover the ordered wire sizes.','Tools assumed absent by latest instruction.'],
['D06','Add now','Small precision screwdriver set, Phillips and slotted',1,'set',null,null,'Open toy, tighten brackets and adjust trimmers.','Select proper bit; toy screw dimensions not measured.','Tools assumed absent by latest instruction.'],
['D07','Add now','Fine tweezers + small long-nose pliers',1,'2-tool set',null,null,'Hold headers, bend leads and handle small parts.','Insulated handle preferred.','Tools assumed absent by latest instruction.'],
['D08','Add now','Heat-shrink tubing assortment, 2/3/4/6 mm sizes',1,'assortment',null,null,'Insulate joints and connector pigtails.','At least 0.5m each size, or equivalent mixed kit.','Consumables assumed absent.'],
['D09','Add now','PVC electrical insulation tape',1,'roll',null,null,'Supplementary joint/board insulation.','Do not use tape alone as a structural mounting method.','Consumables assumed absent.'],
['D10','Add now','Nylon cable ties, about 100 mm',1,'50-pack',null,null,'Strain relief away from wheels/couplers.','Trim tails; allow full curve articulation.','Consumables assumed absent.'],
['D11','Add now','Double-sided foam mounting tape',1,'roll',null,null,'Sensor brackets and board mounting.','Keep camera antenna/lens and regulator cooling clear.','Mounting supplies assumed absent.'],
['D12','Add now','Matte black + matte white tape for wheel markers',1,'2-roll set',null,null,'Reflective wheel encoder targets.','Narrow/light marker segments; verify contrast at real sensor gap.','R15 wheel feedback requires a marker surface.'],
['D13','Add now','Small hot-glue gun + 10 matching glue sticks',1,'kit',null,null,'Non-electrical brackets and harness anchoring.','Do not glue trimmer screws, lens, contacts or hot power ICs.','Mounting supplies assumed absent.'],
['D14','Add now','2.54 mm solder perfboard, approx 5x7 cm',3,'board',null,null,'Compact train controller and test/power distribution.','Trim only after fit check. Power traces rated for measured current.','Existing board sizes not measured.'],
['D15','Add now','830-point solderless breadboard',1,'piece',null,null,'New controller bench checks while current wiring stays intact.','Final moving train motor/power path soldered, not breadboard.','Additional build surface, not replacement for current working setup.'],
['D16','Add now','Nylon M2/M2.5/M3 screws, nuts and 6-10mm standoff assortment',1,'kit',null,null,'Insulated board mounts and brackets.','Minimum 8 matching sets of each size if buying mixed kit. Hole/height fit verified on arrival.','Actual toy mounting points not measured.'],
['D17','Add now','3 mm non-conductive PVC/foam mounting sheet, approx 30x20 cm',1,'sheet',null,null,'Cut small electronics bases / sensor brackets.','Not a guessed full track base size. Use received track footprint for any large display base.','Mounting sheet allowance.'],
['D18','Add now','Reusable hook-and-loop straps, 10-15 cm',4,'strap',null,null,'Secure boards/battery harness without permanent toy alteration.','Check roof switch and coupler movement stay accessible.','Mounting allowance.'],
['D19','Add now','30 cm ruler + scissors + permanent marker',1,'3-item set',null,null,'Measure wheel circumference, mark tape and label wires.','Basic local stationery tools acceptable.','Tools assumed absent.'],
['D20','Reserve','Axial resistor assortment: 220R, 1k, 2.2k, 4.7k, 10k, 33k, 100k',1,'10 each kit',null,null,'Divider/pulldown/LED resistors and replacements.','1/4W, 1% where available. R17-19 already cover some values; this is a small reserve kit.','Exact values specified. No unspecified random resistor bag.'],
['D21','Reserve','5mm red + green LEDs, 220R resistors, BC547 transistors',1,'5 each kit',null,null,'Output indicator / relay-driver repair parts.','BC547 pin order must follow actual part datasheet; LEDs need series resistor. Existing working circuit stays.','Small low-cost output spare kit.'],
['D22','Camera tool','ESP32-CAM-MB USB programmer base, AI-Thinker 2x8 pin compatible',1,'piece',null,null,'Future camera upload without holding MAIN EN low and rewiring UART.','Choose Micro-USB version for A02 cable. Confirm pinout against actual CAM. Never power from two sources together.','Existing CAM can already upload through MAIN; this is dedicated tool/backup.'],
['D23','Power backup','Pololu 2836 S9V11F5 fixed 5V buck-boost regulator',1,'piece',null,null,'Backup logic rail when 4-AA pack sags below buck-only operating region.','2-16V input (>=3V startup), 5V out; startup limit about 700mA. Logic only, not motor. Separate from MP1584; do not parallel outputs.','https://www.pololu.com/product/2836 | India: https://www.fabtolab.com/5v-stepup-down-S9V11F5'],
['D24','Reserve','Waveshare ESP32-C3-Zero, same board as original R02',1,'piece',null,null,'One onboard controller spare if assembly damages first.','R02 already ordered one; total two. Same variant avoids changed pin mapping.',urls.c3],
['D25','Reserve','HC-SR04 + 3-pin 3.3V-compatible adjustable obstacle IR',1,'1 each set',null,null,'Low-cost replacements for existing working sensors.','HC-SR04 Echo still requires resistor divider. Exact pin labels, voltage and IR polarity must match firmware. No direct 5V GPIO.','Latest user permits reserve parts; installed sensors remain unchanged.'],
];
writeTable(71,fullKit);
const pricedRanges=['F13:F25','F30:F38','F72:F96'];
const snapshots=pricedRanges.map(range=>audit.getRange(range).values);
wb.recalculate();
// Exercise missing-price, fully-priced, and conditional-purchase behavior, then restore.
if(audit.getRange('A6').values[0][0]!=='Rates pending')throw new Error('Missing prices were counted as zero');
for(const range of pricedRanges)audit.getRange(range).values=[[1]];
wb.recalculate();
const expected=[...rows,...conditional,...fullKit].reduce((sum,row)=>sum+row[3],0);
if(audit.getRange('A6').values[0][0]!==expected)throw new Error('Fully priced total mismatch');
set(audit,'F30',null);wb.recalculate();
if(audit.getRange('A6').values[0][0]!=='Rates pending')throw new Error('Enabled conditional item ignored missing price');
set(audit,'F30',10);wb.recalculate();
if(audit.getRange('A6').values[0][0]!==expected+9)throw new Error('Conditional amount omitted');
for(let i=0;i<pricedRanges.length;i++)audit.getRange(pricedRanges[i]).values=snapshots[i];
wb.recalculate();
await fs.writeFile(path.join(work,'formula-checks.json'),JSON.stringify({missingPrice:'Rates pending',fullyPricedTestTotal:expected,changedPriceTestTotal:expected+9,restored:true},null,2));
console.log((await wb.inspect({kind:'table',range:"'Order List'!A5:L6",include:'values,formulas',maxChars:2500,tableMaxRows:2,tableMaxCols:12})).ndjson);
console.log((await wb.inspect({kind:'table',range:"'19 Nov Add-ons'!A5:J6",include:'values,formulas',maxChars:2000,tableMaxRows:2,tableMaxCols:10})).ndjson);
const errors=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:30},summary:'Audit formula errors',maxChars:2000});console.log(errors.ndjson);
await fs.writeFile(path.join(work,'changes.json'),JSON.stringify({edits,rows,conditional,fullKit},null,2));
for(const [range,name] of [['A1:J16','audit-top.png'],['A28:J38','audit-stock.png'],['A70:J83','audit-kit-1.png'],['A84:J96','audit-kit-2.png']]){const blob=await wb.render({sheetName:audit.name,range,scale:1,format:'png'});await fs.writeFile(path.join(work,name),new Uint8Array(await blob.arrayBuffer()));}
const exported=await SpreadsheetFile.exportXlsx(wb);await exported.save(path.join(work,'artifact-edited.xlsx'));
console.log('ARTIFACT EXPORT SAVED');
}
