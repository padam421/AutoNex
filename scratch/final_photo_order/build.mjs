import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const pkg='C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1118-904-0_26.1118.904.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/@oai/artifact-tool/package.json';
const req=createRequire(pkg);
const {FileBlob,SpreadsheetFile,Workbook}=await import(pathToFileURL(req.resolve('@oai/artifact-tool')).href);
const root=process.cwd();
const work=path.join(root,'scratch/final_photo_order');
const source=path.join(root,'outputs/01a1b442-ca85-7541-b074-b3f2f328fe09/PROJECT-KAVACH_Final_Order_Balotra_Train_Received.xlsx');
if(process.argv.includes('--inspect')){
 const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(source));
 console.log((await wb.inspect({kind:'workbook,sheet,table',maxChars:2500,tableMaxRows:2,tableMaxCols:5})).ndjson);
 for(const [sheetName,range,file] of [['Order List','A1:I17','before-order.png'],['Reuse aur Setup','A1:F10','before-reuse.png']]){
  const b=await wb.render({sheetName,range,scale:1,format:'png'});await fs.writeFile(path.join(work,file),new Uint8Array(await b.arrayBuffer()));
 }
 console.log(wb.help('range.hyperlink',{include:'index,examples,notes',maxChars:2500}).ndjson);
 process.exit(0);
}

const inputs=JSON.parse(await fs.readFile(path.join(work,'inputs.json'),'utf8'));
const src=inputs['PROJECT-KAVACH_Final_Order_Balotra_Train_Received.xlsx'];
const cells=src['Order List'].cells, oldLinks=src['Order List'].links;
const get=(a)=>cells[a]?.v??'';
const records=[];
for(let n=11;n<=32;n++)records.push({id:get('A'+n),group:'Mangwana',item:get('C'+n),spec:get('D'+n),use:get('E'+n),seller:get('F'+n),qty:Number(get('G'+n)),rate:Number(get('H'+n)),status:'Page checked',availability:'PIN 344022 checkout pending',basis:'19 Nov listing. Shipping extra.',url:oldLinks['M'+n],alt:'',altUrl:'',note:get('O'+n)});
const change=(id,patch)=>Object.assign(records.find(r=>r.id===id),patch);
const prob='https://probots.co.in/';
change('R01',{group:'Nahi mangwana',item:'Received train + matching track',qty:0,rate:null,seller:'Already available',status:'Photo / user confirmed',availability:'New photos 1–13; track earlier confirmed',basis:'No new purchase',url:'',spec:'Train King box No.138-4; engine marking 19030',use:'Engine, tender, supplied track aur stock mechanics reuse.',note:'Box layout about 130 x 78 cm printed hai. Real track footprint measure karo. Generic extra train/rails order nahi.'});
change('R02',{spec:'Waveshare ESP32-C3-Zero 25452, without headers',use:'1 controller onboard. Existing MAIN + CAM trackside rahenge.',note:'Native receiver Wi-Fi/API controller nahi maana. Direct solder possible, extra header kit required nahi. Antenna aur shell fit check. Existing MAIN ko replace nahi karta.'});
change('R03',{status:'Motor check BEFORE BUY',use:'Motor ke isolated 2 leads par PWM, STOP aur direction control.',note:'Exact motor voltage/start current absent. Actual breakout current/thermal rating match karne ke baad buy. TI package limits differ; 2A peak continuous rating nahi. Native bridge outputs parallel nahi jodne.'});
change('R04',{status:'Rate estimate',availability:'Local / Apollo checkout confirm',basis:'Rs210 old sheet reference; current offer unverified',use:'4 matching NEW alkaline AA cells. Photo mein mixed-brand used cells.',note:'1 pack = 4 cells. Same type/brand/age use. Non-rechargeable AA ko box ke charge drawing ya TP4056 se charge nahi. Ongoing battery replacements possible.'});
change('R05',{note:'1 holder, battery positive ke paas. Existing perfboard par solder aur exposed metal insulate. Breadboard par motor supply mat chalao.'});
change('R06',{status:'Fuse rating check',use:'2 fuses: 1 install + 1 replacement.',note:'2A is a proposed value. Startup current, smallest wire/contact rating aur fuse time characteristic se select. Blowing fuse ko blindly larger mat karo.'});
change('R07',{qty:6,use:'6 pcs: motor, ADC, wheel sensor, front/rear ToF decoupling + 1 spare.',note:'Old 3 pcs se total 6. Existing PCB ke capacitors desolder karke reuse mat karo. Each 100nF/104, through-hole, voltage rating at least 25V.'});
change('R08',{qty:2,use:'2 pcs: driver motor rail + 1 repair / supply reserve.',note:'Old 1 se total 2. 470uF 16V. Negative stripe GND. Motor supply wiring/contact fault capacitor se fix nahi hota.'});
change('R09',{qty:2,use:'2 pcs: regulated controller rail + stationary logic rail if needed.',note:'Old 1 se total 2. 100uF 25V. Existing native-board capacitors ko count nahi kiya. Polarity verify; leads short.'});
change('R10',{use:'Battery positive aur motor leads; 1 metre red.',note:'22 AWG stranded silicone. Short, soldered, strain-relieved runs. Current limit weakest wire/connector se decide hoga.'});
change('R11',{use:'Battery/common return aur motor lead; 1 metre black.',note:'24 AWG stranded silicone. Low-current toy build allowance; motor current verify. Red/black length 1m each, not 1m combined.'});
change('R12',{group:'Add-on',qty:1,item:'Motor service connector',spec:'JST-SM 2-pin pair, both halves, 15cm pigtails',url:prob+'jst-sm-2-pin-connector-pair-15cm-wire.html',use:'1 removable motor connection between isolated motor and new driver.',note:'Battery ka native barrel connector already hai. Yeh motor disconnect ke liye hai, duplicate battery plug nahi. Pigtail current/polarity verify.'});
change('R13',{seller:'Rytronics',rate:189,spec:'DT830D, RY-DT830D, probes; 9V battery R22',url:'https://www.rytronics.in/product/dt830d-digital-multimeter/',alt:'Old Probots: out of stock',altUrl:prob+'digital-multimeter-dt830d-low-cost.html',use:'Voltage, polarity, continuity, resistor aur low-voltage current checks.',note:'Old Rs235 Probots option out of stock; Rs189 Rytronics selected. Battery inclusion unclear, R22 included. Meter current mode battery ke across nahi; current in series. Motor startup peak may need technician.'});
change('R14',{group:'Mangwana',spec:'MP1584 adjustable step-down, PRO1348',use:'4-AA motor pack se separate regulated C3 logic rail.',note:'Existing XL6009 boost buck ka replacement nahi. MP1584 input min 4.5V. Proposed output 4.00V, C3 5V pad accepts 3.7–6V. Motor-start sag test; weak pack par stop, continue running nahi.'});
change('R15',{group:'Mangwana',spec:'TCRT5000 3.3–5V single-channel module RY-TCRT5000S',use:'1 optical pickup for measured wheel speed.',note:'No spare optical board counted. Free tender/coach wheel par black/white marks. Engine rods / blue traction tyre avoid. Single channel speed magnitude deta hai; direction independent measurement nahi.'});
change('R16',{group:'Check / reserve',rate:59,status:'Reuse check',basis:'19 Nov listing, tax included',use:'1 pack = 2 DC cutoff switches, if existing switch unsuitable.',note:'Roof switch visible, but full battery cutoff/current rating unknown. One pack reserved to avoid second order. Existing suitable spare switch verified ho to G=0. COM plus one throw; unused contact insulate.'});
change('R17',{seller:'Electroncomponents',rate:2.50,spec:'10k ohm 1/4W axial CFR, 10-pack RQ-10K, 5%',url:'https://www.electroncomponents.com/10K-Ohm-Resistors',alt:'Quartz 1%: out of stock',altUrl:oldLinks.M27,basis:'19 Nov listing Rs2.50 BEFORE GST',use:'Motor inputs/sleep pull-downs; remaining resistors spare.',note:'5% fine for pull-down use. Existing exact-value loose stock verify ho to qty 0. Do not remove resistors from working relay/LED circuit. Local shop equivalent avoids one separate shipment.'});
change('R18',{use:'100k upper battery ADC divider resistor; 1 ten-pack.',note:'Switched battery+ to ADC tap. Use with R19 lower resistor and 100nF filter. Existing matching loose stock verified ho to qty 0.'});
change('R19',{use:'33k lower battery ADC divider resistor; 1 ten-pack.',note:'ADC tap to GND. Actual resistor values and maximum pack voltage verify; choose ADC-capable C3 pin in firmware.'});
change('R20',{group:'Mangwana',use:'1 front VL53L0X for local forward obstacle STOP.',note:'Front nose mount; use 3.3V-compatible breakout, XSHUT accessible. Rear A04 is separately listed. Threshold = measured stopping distance + margin. Dark/angled targets, curves and invalid readings must be tested.'});
change('R21',{group:'Nahi mangwana',qty:0,item:'Old 4-pin ToF connector',status:'Replaced by A02',availability:'Use 6-pin harness',basis:'No new purchase',url:'',alt:'',use:'A02 mein 6-pin harness selected for SDA/SCL/power/XSHUT.',note:'4-pin pair separately mat lo. 6-pin harness covers two ToF sensors; direct solder also possible.'});
change('R22',{group:'Mangwana',qty:1,rate:23.60,item:'9V meter battery',spec:'6F22 HYW/HIW carbon zinc, 1 battery, BT-21',seller:'Rajiv Electronics / local',url:'https://rajivelectronics.com/product/9v-battery-hyw-hiw',status:'Page checked',availability:'Listing price; stock/PIN checkout',basis:'19 Nov listing, GST included',use:'Selected Rytronics meter ki battery included confirm nahi, isliye 1.',note:'Meter mein included mil jaye to spare rakho / qty 0 before payment. Yeh motor, ESP32 ya camera supply nahi.'});
records.push(
{id:'A01',group:'Add-on',item:'Stationary 5V power adapter',spec:'Pro-range regulated 5V 3A, Micro-USB plug',use:'MAIN + existing CAM / sensors ko laptop ke bina demo power.',seller:'Robu',qty:1,rate:449,status:'Category price checked',availability:'Exact stock/PIN checkout',basis:'19 Nov category listing Rs449',url:'https://robu.in/product/orange-5v-3a-power-adapter-with-micro-usb-plug-bis-approved/',alt:'Price source',altUrl:'https://robu.in/product-category/power-supply-adapter/',note:'Only MAIN Micro-USB inlet. Existing direct CAM-GND route retain; new adapter par load test. Laptop USB + external positive simultaneously nahi. Motor ko is adapter se directly supply nahi.'},
{id:'A02',group:'Add-on',item:'Detachable sensor harnesses',spec:'6-pin JST-XH 2.54mm, male header + female wires, PRO5401',use:'2 assemblies: one front ToF, one rear ToF. 5 signals + 1 spare.',seller:'Probots',qty:2,rate:45,status:'Page checked',availability:'In stock; PIN checkout',basis:'19 Nov listing, GST included',url:prob+'6-pin-jst-xh-polarised-connector-254mm-wire-harness.html',note:'Each assembly includes both mating halves and about 20cm wires. Male header mounts on perfboard. Label VCC/GND/SDA/SCL/XSHUT. Not native train socket.'},
{id:'A03',group:'Add-on',item:'Flexible signal wire',spec:'12-core rainbow ribbon, 1m, 28AWG typical, PRO5846',use:'Cut short 5-wire ToF and 3-wire wheel-sensor runs.',seller:'Probots',qty:1,rate:89,status:'Page checked',availability:'In stock; PIN checkout',basis:'19 Nov listing, GST included',url:prob+'12-core-multicolour-rainbow-ribbon-wire-1-meter.html',note:'1m is purchase length, not recommended I2C run. Keep sensor bus short, start 100kHz and test real harness. Motor current uses R10/R11, not ribbon.'},
{id:'A04',group:'Add-on',item:'Rear obstacle sensor',spec:'Second VL53L0X breakout, PRO698, XSHUT accessible',use:'Rear coverage hardware now, for reverse auto-stop integration.',seller:'Probots',qty:1,rate:289,status:'Firmware / fit pending',availability:'In stock; PIN checkout',basis:'19 Nov listing, GST included',url:prob+'laser-range-finder-distance-sensor-time-of-flight-vl53l0x.html',note:'Total ToF = 2 (R20+A04). One at front, one at rear of final coach. Unique addresses via separate XSHUT. Reverse remains locked until sensing and stopping tests pass; no extra I2C multiplexer by default.'},
{id:'A05',group:'Add-on',item:'Local STOP / ARM buttons',spec:'6x6x10mm 2-pin momentary NO tactile, pack of 5',use:'1 STOP + 1 ARM / RESET input; 3 pack spares.',seller:'RoboticsDNA / local',qty:1,rate:10,status:'Category price checked',availability:'In stock listing; PIN checkout',basis:'19 Nov category listing incl GST',url:'https://roboticsdna.in/product/6x6x10mm-tact-switch-dip-2pin-pack-of-5/',note:'GPIO input only, not motor-power cutoff. R16/native master switch handles physical cutoff. Add input pull-up/debounce and explicit re-arm logic. Local equivalent avoids separate shipping.'},
{id:'A06',group:'Check / reserve',item:'Header / socket strips',spec:'2.54mm male + female strips, if removable mounting wanted',use:'Direct solder plan mein mandatory nahi. Existing toolkit check.',seller:'Reuse first',qty:0,rate:null,status:'Check stock',availability:'Unknown individual stock',basis:'Qty 0, price not quoted',url:'https://quartzcomponents.com/collections/header-pins',note:'No-header C3 already selected. Direct solder to pads avoids extra headers. If fitting socket mount, actual spacing aur needed strip count first measure.'},
{id:'A07',group:'Check / reserve',item:'Test clips / iron stand / ruler',spec:'Toolkit check: insulated clips, stand, wick, ruler, tweezers',use:'Borrow/reuse missing support tools before assembly.',seller:'Existing toolkit',qty:0,rate:null,status:'Check stock',availability:'Toolkit available; each part unconfirmed',basis:'Qty 0, not automatically missing',url:'',note:'Old inventory already confirms soldering and hand tools. Only individually absent item buy locally. No full toolkit repurchase.'},
{id:'A08',group:'Check / reserve',item:'USB data cables',spec:'Existing MAIN Micro-USB + C3 USB-C DATA cable',use:'Reuse available cables, verify C3 enumerates on USB.',seller:'Existing stock',qty:0,rate:null,status:'Reuse / data test',availability:'Old checklist + MAIN connector confirmed',basis:'No duplicate cable',url:'',note:'C3 USB-C cable old checklist mein ticked. Charge-only nikle to replace with data cable. Camera uses working programmer route; extra camera programmer not required.'}
);
const native=[
['N01','Brushed DC motor','1 visible can motor, exact rating unreadable','Photos 6–7','Reuse existing motor. 130-size/model/6V rating photo se final nahi. No replacement motor buy until a fault is established.'],
['N02','Gear train and shafts','White reduction gears, worm/shaft arrangement','Photos 6–7','Reuse. Speed reduction already built in. Extra geared motor, gearbox or servo brake not needed by this plan.'],
['N03','Wheels, rods and tyres','Red wheels, gold coupling rods, blue traction bands','Photos 4–7','Reuse. Blue band is traction material, not encoder. No new wheels/axles/link rods.'],
['N04','Speaker / toy sound','Round speaker and original sound circuitry','Photos 1–2','Keep original. Speaker ohms/watts unknown; do not connect directly to ESP32 GPIO. No extra DFPlayer, amp, SD card for existing sounds.'],
['N05','Original receiver / effects PCB','Populated PCB, epoxy IC, components and wiring','Photos 3–5','Preserve effects only after tracing. Its motor output must be isolated before new H-bridge owns motor. Board is not proof of ESP32 compatibility.'],
['N06','Spray / mist assembly','White reservoir/assembly, box SPRAY label','Photos 3–5 and 12–13','Existing assembly present; internal working method/voltage unverified. Keep dry/off during electrical work. No separate mist maker/pump buy.'],
['N07','Native lights / headlamp','Front light arrangement; box lists LIGHT','Photos 3–5 and 12–13','Reuse original lamp circuit after functional test. Exact lamp ratings not readable. No duplicate decorative lighting kit.'],
['N08','Battery tender and holder','Wagon with AA holders, existing 4-slot count user-confirmed','Photos 8–9 and 11','Reuse holder/body/coupler. Fresh cells are R04. No new AA holder or separate battery wagon.'],
['N09','Native barrel plug / socket','Existing tender plug and engine jack','Photos 8–11','Reuse after polarity/contact test. Diameter cannot be measured from photo. No guessed 5.5x2.1mm connector purchase.'],
['N10','Native roof ON/OFF switch','Existing switch visible; full cutoff unverified','Photos 8–11; previous photos','Reuse if it cuts all added power and DC rating fits. Separate reserve R16 already accounted, not two mandatory switches.'],
['N11','Body, weights, couplers and screws','Red/black shell, metal ballast and chassis hardware','Photos 1–11','Retain balance and screw lengths. Do not remove metal weights as presumed electronic modules. Existing mounting supplies reused.'],
['N12','Track, coach and scenery set','Box shows oval, coach, arch, fencing and figures','Photos 12–13; user says set available','Matching track earlier confirmed. Accessory counts only illustrated on box, not all photographed loose. Lay out actual supplied parts; no generic rail order.'],
['N13','Extra MCU / camera / sensor kit','Existing MAIN, CAM, HC-SR04, IR, MPU and sound module','Old workbook + working project','Reuse those modules. C3 R02 adds onboard control. Do not buy duplicate ESP32 DevKit, camera, Arduino or full sensor kit.'],
['N14','Extra soldering / assembly kit','Existing tools, PCB, tape, ties, glue and brackets','Old workbook inventory','Reuse tools and mounting consumables. Their detailed inventory remains on Reuse aur Setup.'],
['N15','Li-ion pack / TP4056 / XL6009 add-on','Existing loose lithium parts are not used in AA plan','Previous project records','No new Li-ion charger/holder/boost for this plan. TP4056 is not an AA charger. XL6009 does not replace MP1584 step-down.'],
['N16','GPS / GSM / LoRa / RFID / servo gate','No required role in present one-train demonstration','Current agreed toy-train scope','No extra purchase. Indoor wheel speed and ToF are covered. Real railway signalling, second moving train and gate automation are separate scope.']
];
for(const [id,item,spec,evidence,note] of native)records.push({id,group:'Nahi mangwana',item,spec,use:'Already available / current scope mein required nahi.',seller:'Reuse / no order',qty:0,rate:null,status:'No new purchase',availability:evidence,basis:'No new purchase',url:'',note});
// User requested a purchase-only workbook. Keep the existing positive order quantities.
records.splice(0,records.length,...records.filter(r=>r.qty>0 && r.group!=='Nahi mangwana'));

const wb=Workbook.create();const shop=wb.worksheets.add('Order List');const reuse=wb.worksheets.add('Reuse aur Setup');
const palette={navy:'#17314A',ink:'#23364A',muted:'#536678',line:'#D5E1EA',band:'#EEF4F8',pale:'#F6F9FB',link:'#145A94',amber:'#FFF4D5',green:'#E7F3EA',red:'#FBE9E9'};
const font={name:'Arial',size:10,color:palette.ink};
const money='"₹"#,##0.00'; const links={1:[],2:[]};
const set=(s,a,v)=>s.getRange(a).values=[[v]];
const formula=(s,a,f)=>s.getRange(a).formulas=[[f]];
function base(s,widths,end){s.showGridLines=false;s.getRangeByIndexes(0,0,end,widths.length).format={font,verticalAlignment:'center'};widths.forEach((w,i)=>s.getRangeByIndexes(0,i,end,1).format.columnWidthPx=w);}
function title(s,a,text,last){set(s,a,text);const rr=s.getRange(a+':'+last+a.match(/\d+/)[0]);rr.format.font={...font,size:16,bold:true,color:palette.navy};rr.format.rowHeight=30;rr.format.borders={bottom:{style:'thin',color:palette.line}};}
function header(s,a){s.getRange(a).format={fill:palette.navy,font:{...font,bold:true,color:'#FFFFFF'},horizontalAlignment:'center',verticalAlignment:'center',wrapText:true,rowHeight:30};}
function link(s,num,a,url,label){if(!url)return;set(s,a,label);s.getRange(a).format.font={...font,color:palette.link,underline:'single'};links[num].push({address:a,url});}
const first=11,last=first+records.length-1;
base(shop,[66,118,182,235,260,140,88,90,104,175,190,200,112,190,360],last+16);
shop.tabColor=palette.navy;
title(shop,'A2','PROJECT KAVACH | Final Purchase List','O');
set(shop,'A3','19 Nov 2026. Balotra 344022. Current user confirmation: old electronics order abhi pending. Photos reviewed: 13.');
shop.getRange('A3:O3').format.font={...font,italic:true,color:palette.muted};
const labels={A5:'Required parts',C5:'Useful add-ons',E5:'Switch reserve',G5:'Item subtotal',J5:'New order lines',L5:'Delivery / extra GST'};
for(const [a,v] of Object.entries(labels))set(shop,a,v);
for(const r of ['A5:B6','C5:D6','E5:F6','G5:I6','J5:K6','L5:O6'])shop.getRange(r).format.fill=palette.band;
shop.getRange('A5:O6').format.rowHeight=23;
shop.getRange('A5:O5').format.font={...font,bold:true,color:palette.navy};
formula(shop,'A6',`=SUMIFS(I${first}:I${last},B${first}:B${last},"Mangwana")`);
formula(shop,'C6',`=SUMIFS(I${first}:I${last},B${first}:B${last},"Add-on")`);
formula(shop,'E6',`=SUMIFS(I${first}:I${last},B${first}:B${last},"Check / reserve")`);
formula(shop,'G6',`=IF(COUNTIFS(I${first}:I${last},"RATE PENDING")>0,"RATE PENDING",SUM(I${first}:I${last}))`);
formula(shop,'J6',`=COUNTIFS(G${first}:G${last},">0")`);
set(shop,'L6','Checkout pending');
for(const a of ['A6','C6','E6','G6']){shop.getRange(a).setNumberFormat(money);shop.getRange(a).format.font={...font,size:13,bold:true,color:palette.navy};}
for(const a of ['A5:B5','C5:D5','E5:F5','G5:I5','J5:K5','L5:O5','A6:B6','C6:D6','E6:F6','G6:I6','J6:K6','L6:O6'])shop.mergeCells(a);
shop.getRange('A5:O6').format.horizontalAlignment='left';
set(shop,'A7','Only purchase entries shown. G column = NEW order quantity. Yellow cells editable. R03 motor check ke baad order.');
set(shop,'A8','Subtotal includes rear sensor + small reserves; shipping/extra GST excluded. R04 Rs210 is an old-rate estimate, not a current quote.');
shop.getRange('A7:O8').format.font={...font,italic:true,color:palette.muted};shop.getRange('A7:O8').format.rowHeight=20;
shop.getRange('A10:O10').values=[['ID','Decision','Item name','Exact model / pack','Use / placement','Seller','NEW qty','Rate / unit','Line total','Check / status','Stock / delivery evidence','Rate basis','Buy / source','Alternate / reference','Why / fit / do not duplicate']];
shop.getRange(`A${first}:O${last}`).values=records.map(r=>[r.id,r.group,r.item,r.spec,r.use,r.seller,r.qty,r.rate,null,r.status,r.availability,r.basis,'','',r.note]);
for(let i=0;i<records.length;i++){
 const r=first+i,d=records[i];
 formula(shop,`I${r}`,`=IF(G${r}=0,0,IF(ISNUMBER(H${r}),ROUND(G${r}*H${r},2),"RATE PENDING"))`);
 if(i%2===1)shop.getRange(`A${r}:O${r}`).format.fill=palette.pale;
 shop.getRange(`A${r}:O${r}`).format.rowHeight=90;
 link(shop,1,`M${r}`,d.url,'Product / source');link(shop,1,`N${r}`,d.altUrl,d.alt||'Reference');
}
shop.getRange(`A${first}:O${last}`).format.wrapText=true;
shop.getRange(`G${first}:H${last}`).format.fill=palette.amber;
shop.getRange(`G${first}:I${last}`).format.horizontalAlignment='right';
shop.getRange(`H${first}:I${last}`).setNumberFormat(money);
shop.getRange(`B${first}:B${last}`).format.font={...font,bold:true};
shop.tables.add(`A10:O${last}`,true,'FinalOrder').style='TableStyleLight1';header(shop,'A10:O10');
shop.freezePanes.freezeRows(10);shop.freezePanes.freezeColumns(3);
shop.getRange(`G${first}:G${last}`).dataValidation={rule:{type:'whole',operator:'between',formula1:0,formula2:100}};
shop.getRange(`B${first}:B${last}`).conditionalFormats.add('containsText',{text:'Nahi',format:{fill:palette.green}});
shop.getRange(`J${first}:J${last}`).conditionalFormats.add('containsText',{text:'BEFORE BUY',format:{fill:palette.amber,font:{bold:true,color:'#875500'}}});
shop.getRange(`I${first}:I${last}`).conditionalFormats.add('containsText',{text:'RATE PENDING',format:{fill:palette.red}});

const vStart=last+3;
set(shop,`C${vStart}`,'Seller-wise item subtotal');shop.getRange(`C${vStart}:I${vStart}`).format.font={...font,bold:true,size:13,color:palette.navy};
shop.getRange(`C${vStart+1}:F${vStart+1}`).values=[['Seller','Item subtotal','Shipping / extra tax','Before payment']];header(shop,`C${vStart+1}:F${vStart+1}`);
const vendors=[...new Set(records.filter(r=>r.qty>0).map(r=>r.seller))];
for(let i=0;i<vendors.length;i++){const r=vStart+2+i;set(shop,`C${r}`,vendors[i]);formula(shop,`D${r}`,`=SUMIFS(I${first}:I${last},F${first}:F${last},C${r})`);set(shop,`E${r}`,'Extra. Local passives/buttons/battery may reduce shipping.');set(shop,`F${r}`,'PIN + delivered price check');shop.getRange(`C${r}:F${r}`).format.rowHeight=44;shop.getRange(`C${r}:F${r}`).format.wrapText=true;shop.getRange(`D${r}`).setNumberFormat(money);}

const inventory=[];
const rc=src['Reuse aur Setup'].cells;
for(let r=6;r<=30;r++){inventory.push(['I'+String(r-5).padStart(2,'0'),rc['B'+r]?.v??'',rc['C'+r]?.v??'','Reuse',rc['E'+r]?.v??'',`Old supplied workbook, row ${r}`]);}
function inv(item,patch){const rr=inventory.find(r=>r[1]===item);if(rr)for(const [key,v] of Object.entries(patch))rr[Number(key)]=v;}
inv('Blue adjustable board',{1:'XL6009 boost board',2:'Existing step-up board per project photo record',3:'Not used for C3 buck',4:'R14 MP1584 remains needed. XL6009 is not the 4-AA step-down regulator.',5:'Project record, 19 Nov'});
inv('Small USB board',{1:'4056-type USB-C charge board',2:'Single-cell lithium charge board; exact variant unverified',3:'Not used in AA build',4:'Do not connect to alkaline AA pack. Keep existing unknown purple cell separate.',5:'Project record, 19 Nov'});
inv('Loose blue 4-pin board',{3:'Not available as spare',4:'No extra unused optical board counted. Keep installed IR in its working trackside location. Buy R15 for wheel pickup.',5:'Later project inventory correction'});
inv('MAIN ESP32 DevKit',{4:'Existing working MAIN V5 stays trackside. C3 R02 is the onboard controller. Do not buy a second MAIN.'});
inv('ESP32-CAM',{4:'Working V3/QVGA camera, stationary. Retain direct CAM GND to MAIN GND. No replacement camera or HD upgrade purchase.'});
inv('Rocker switches',{3:'Reuse after rating check',4:'Stock roof/spare switch may replace R16 after full cutoff/current check. R16 is a reserve allowance, not automatic double installation.'});
inv('USB-C and existing USB cable',{2:'MAIN Micro-USB; C3 USB-C data cable',4:'Existing cables reuse. C3 data enumeration confirm. Battery unplug before onboard USB flashing.'});
inv('Digital multimeter',{3:'Order R13 + R22',4:'Not previously ticked. New purchase remains in Order List.'});
for(const [id,item,spec,ev,note] of native.slice(0,12))inventory.push([id,item,spec,'Reuse, qty 0',note,ev]);
inventory.length=0;
base(reuse,[78,195,250,165,520,235],110);reuse.tabColor='#466782';
title(reuse,'A2','PROJECT KAVACH | Setup and Completion Checks','F');
set(reuse,'A3','Pending measurements, software work and setup checks for the selected purchases.');
reuse.getRange('A3:F3').format.font={...font,italic:true,color:palette.muted};
if(inventory.length){
reuse.getRange('A5:F5').values=[['ID','Item','Model / description','Decision','Use / next check','Evidence']];
reuse.getRange(`A6:F${5+inventory.length}`).values=inventory;
for(let i=0;i<inventory.length;i++){let r=6+i;if(i%2===1)reuse.getRange(`A${r}:F${r}`).format.fill=palette.pale;reuse.getRange(`A${r}:F${r}`).format.rowHeight=70;}
reuse.getRange(`A6:F${5+inventory.length}`).format.wrapText=true;
reuse.tables.add(`A5:F${5+inventory.length}`,true,'ReuseInventory').style='TableStyleLight1';header(reuse,'A5:F5');reuse.freezePanes.freezeRows(5);reuse.freezePanes.freezeColumns(2);
}
reuse.freezePanes.freezeRows(5);reuse.freezePanes.freezeColumns(2);
let row=inventory.length?inventory.length+8:5;
function section(text){set(reuse,'A'+row,text);reuse.getRange(`A${row}:F${row}`).format={fill:palette.navy,font:{...font,bold:true,color:'#FFFFFF'},rowHeight:27};row++;}
section('Build scope and what remains');
const scope=[
['S01','One train model','MAIN + CAM trackside; C3 onboard','Scope selected','Website target speed/STOP, measured wheel speed, forward/rear obstacle hardware, existing trackside sensor dashboard and QVGA camera.','Existing project + this order'],
['S02','Native effects','Speaker, lights, spray unit','Reuse, test separately','Keep native effects PCB if practical, with its motor output fully isolated. Controlling sounds/spray from the website is not included; disable spray during integration if it disturbs power.','Photos 1–5'],
['S03','Two ToF sensors','R20 front + A04 rear','Integration pending','Separate XSHUT GPIOs initialize unique addresses at every boot. Use short harness; route away from motor wires. Reverse disabled until rear test passes.','ST AN4846'],
['S04','Wireless capacity','MAIN + C3 + one viewer','Firmware change pending','Current camera AP allows 2 clients. New topology needs at least 3 clients or an existing 2.4GHz network. Plan firmware/network update; no new router mandatory.','Current camera / dashboard notes'],
['S05','Software and stopping','Command bridge + onboard firmware','Work still required','Local timeout STOP, start disarmed, no auto-resume after reset, invalid-sensor STOP, low-voltage STOP, encoder fault and STOP/ARM buttons. Existing firmware alone does not implement train control.','Project code / implementation plan'],
['S06','Long-term purchases','One current build plus small reserves','No lifetime guarantee','Current parts are planned comprehensively. Battery consumption, breakage, failed tests and new project features can still require replacement parts. No speculative duplicate boards ordered.','Procurement assumption'],
];
reuse.getRange(`A${row}:F${row+scope.length-1}`).values=scope;reuse.getRange(`A${row}:F${row+scope.length-1}`).format={wrapText:true,rowHeight:76};row+=scope.length+2;
section('Measurements and tests that close the remaining gaps');
const checkHeader=row;reuse.getRange(`A${row}:F${row}`).values=[['ID','Check','Required result','Status (edit)','How to close it','Measured value / notes']];header(reuse,`A${row}:F${row}`);row++;
const checks=[
['T01','Motor compatibility before R03 payment','Actual voltage + running/start current fit exact breakout','Pending','Photos confirm DC motor, not ratings. Measure on stock supply; technician/current-limited test for startup/stall, not prolonged locked-rotor trial. Compare exact module/package thermal rating.',''],
['T02','Battery / jack / master switch','Polarity, 4-cell series path, reliable cutoff','Pending','Unpowered continuity first. Verify barrel polarity and all added branches OFF when master switch opens. Existing connector load/heat check.',''],
['T03','Controller / sensor physical fit','Closed shell, clear rods/couplers and lenses','Pending','Measure internal space and mount on insulated perfboard. Battery tender may be full. Use existing coach/mounting sheet if needed; maintain balance and antenna clearance.',''],
['T04','4-AA and MP1584 power under load','C3 rail stable, motor startup no reset','Pending','Set proposed 4.00V unloaded first; verify in operation and at low battery. MP1584 input >=4.5V. Stop before regulator dropout; fresh cells as R04.',''],
['T05','Motor output isolation','Only new driver connected to motor leads','Pending','Identify both motor wires end-to-end. Native receiver H-bridge outputs disconnected/insulated. Never PWM whole original PCB inlet as if it were just the motor.',''],
['T06','Wheel sensor','Reliable pulses through 10 wheel turns','Pending','Use unobstructed free-wheel side, short optical gap, contrasting marks. Measure rolling circumference and pulses/turn. Check at slowest speed and through curves.',''],
['T07','Front and rear ranging','Correct end reacts, invalid reading stops','Pending','Verify both addresses after reboot, XSHUT compatibility, target direction and harness stability. Measure stopping distance at intended speed; set margin. No guaranteed object detection from datasheet range.',''],
['T08','Physical STOP + firmware failsafe','STOP/timeout/reset do not auto-restart','Pending','Wheels lifted first. Test manual STOP, master cutoff, lost Wi-Fi, stale command, sensor fault, low battery, wheel jam. Direction reversal only after stop.',''],
['T09','Stationary adapter / camera load','Video + sensors stable together','Pending','Power MAIN by one USB source only. Retain verified direct camera ground. Check both boards during relay switching and stream; adapter rating alone does not prove board power-path capacity.',''],
['T10','Tools / checkout completeness','All selected parts, small consumables and shipping checked','Pending','Use existing tools. Individually check iron stand, wick, clips, USB-C data, mounting sheet and insulation. Verify pack counts/GST/PIN344022/returns before payment.','']
];
const checkFirst=row,checkLast=row+checks.length-1;
reuse.getRange(`A${row}:F${checkLast}`).values=checks;reuse.getRange(`A${row}:F${checkLast}`).format={wrapText:true,rowHeight:92};reuse.getRange(`D${row}:D${checkLast}`).format.fill=palette.amber;reuse.getRange(`F${row}:F${checkLast}`).format.fill=palette.amber;
reuse.getRange(`D${row}:D${checkLast}`).dataValidation={rule:{type:'list',values:['Pending','Pass','Needs change']}};
reuse.getRange(`D${row}:D${checkLast}`).conditionalFormats.add('containsText',{text:'Needs change',format:{fill:palette.red}});
row=checkLast+2;set(reuse,'B'+row,'Pending checks');formula(reuse,'D'+row,`=COUNTIFS(D${checkFirst}:D${checkLast},"Pending")+COUNTIFS(D${checkFirst}:D${checkLast},"Needs change")`);reuse.getRange(`B${row}:D${row}`).format.font={...font,bold:true};row+=2;
section('Technical sources and purchasing basis');
const sources=[
['REF1','Waveshare C3-Zero','External pad / GPIO ratings','Manufacturer','5V pad accepts 3.7–6V; GPIO 3.3V. Proposed 4V logic supply must be measured under load.','https://docs.waveshare.com/ESP32-C3-Zero'],
['REF2','TI DRV8833','Package-specific current ratings','Manufacturer','PWP/RTY 1.5A RMS vs PW 0.5A RMS at stated conditions. Actual breakout thermal performance matters.','https://www.ti.com/lit/ds/symlink/drv8833.pdf'],
['REF3','MP1584','Input range and step-down design','Manufacturer','Minimum specified input 4.5V. This is a buck, not a buck-boost.','https://www.monolithicpower.com/en/products/mp1584.html'],
['REF4','ST AN4846','Two VL53L0X devices','Manufacturer','Use separate XSHUT sequencing to assign unique addresses; reset loses address assignment.','https://www.st.com/resource/en/application_note/dm00280486.pdf'],
['REF5','VL53L0X','Ranging characteristics','Manufacturer','Test real targets, timing, covers and mounting. Range alone does not define stopping safety.','https://www.st.com/resource/en/datasheet/vl53l0x.pdf'],
['REF6','Vishay TCRT5000','Reflective optical sensor','Manufacturer','Module seller lists 3.3–5V. Test actual module DO level and marker pulses before ESP32 use.','https://www.vishay.com/docs/83760/tcrt5000.pdf'],
['REF7','Prices / delivery','Product links in Order List M/N','19 Nov 2026 review','Page stock is not Balotra delivery confirmation. Old Nov13/14 ETA removed. R04 uses historical estimate. R17 quoted before GST. Shipping is additional.',''],
['REF8','Photo evidence map','13 photos provided in this request','User evidence','1–2 speaker; 3–5 PCB/reservoir; 6–7 drive mechanism; 8–9 holder; 10 jack; 11 tender; 12–13 box. Packaging illustrations do not prove exact loose accessory counts.',''],
['REF9','Inventory precedence','User confirmation in this chat','Current 19 Nov answer','Old electronics order has NOT yet been placed. Positive NEW quantities are not treated as already bought. Old existing hardware/tool inventory retained.','']
];
reuse.getRange(`A${row}:F${row+sources.length-1}`).values=sources.map(s=>[...s.slice(0,5),s[5]?'Open source':'']);reuse.getRange(`A${row}:F${row+sources.length-1}`).format={wrapText:true,rowHeight:70};
sources.forEach((s,i)=>link(reuse,2,'F'+(row+i),s[5],'Open source'));
const reuseEnd=row+sources.length-1;

wb.recalculate();
const expected=Number(records.reduce((sum,r)=>sum+r.qty*(r.rate??0),0).toFixed(2));
const total=shop.getRange('G6').values[0][0];
if(Math.abs(total-expected)>0.001)throw Error(`Subtotal mismatch ${total} vs ${expected}`);
if(records.filter(r=>r.qty>0).some(r=>!r.url||r.rate===null))throw Error('Selected purchase missing price/source');
if(records.filter(r=>r.group==='Nahi mangwana').some(r=>r.qty!==0))throw Error('Duplicate purchase flagged');
if(records.filter(r=>r.id==='R20'||r.id==='A04').reduce((s,r)=>s+r.qty,0)!==2)throw Error('ToF count');
// Perturb an input to verify totals update and restore it before export.
const testRow=first+records.findIndex(r=>r.id==='R02');
const original=shop.getRange('G'+testRow).values[0][0];shop.getRange('G'+testRow).values=[[0]];wb.recalculate();
if(Math.abs(shop.getRange('G6').values[0][0]-(expected-386))>0.001)throw Error('Quantity recalculation failed');
shop.getRange('G'+testRow).values=[[original]];
// Missing selected rate must remain visibly unavailable, not become a zero cost.
const rSave=shop.getRange('H'+testRow).values[0][0];shop.getRange('H'+testRow).values=[[null]];wb.recalculate();
if(shop.getRange('I'+testRow).values[0][0]!=='RATE PENDING'||shop.getRange('G6').values[0][0]!=='RATE PENDING')throw Error('Missing rate guard failed');
shop.getRange('H'+testRow).values=[[rSave]];wb.recalculate();
const errors=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:100},maxChars:2500});
console.log(errors.ndjson);
console.log((await wb.inspect({kind:'table',range:'Order List!A5:O6',include:'values,formulas',tableMaxRows:2,tableMaxCols:15,maxChars:3000})).ndjson);
for(const [sheetName,range,file] of [['Order List','A1:I17','final-order-top.png'],['Order List',`A${last-5}:I${last}`,'final-addons.png'],['Order List',`C${vStart}:F${vStart+1+vendors.length}`,'final-vendors.png'],['Reuse aur Setup','A1:F12','final-reuse.png']]){
 const b=await wb.render({sheetName,range,scale:1,format:'png'});await fs.writeFile(path.join(work,file),new Uint8Array(await b.arrayBuffer()));
}
const out=path.join(root,'outputs/01a1f276-e9fb-7831-bbfa-c7a0144c009b');await fs.mkdir(out,{recursive:true});
const outputPath=path.join(out,'PROJECT-KAVACH_Final_Buy_Only_19Nov2026.xlsx');
await(await SpreadsheetFile.exportXlsx(wb)).save(outputPath);
await fs.writeFile(path.join(work,'links.json'),JSON.stringify(links,null,2));
await fs.writeFile(path.join(work,'catalog.json'),JSON.stringify(records,null,2));
await fs.writeFile(path.join(work,'report.json'),JSON.stringify({outputPath,expected,total:shop.getRange('G6').values[0][0],selectedLines:records.filter(r=>r.qty>0).length,noBuyLines:records.filter(r=>r.group==='Nahi mangwana').length,rows:records.length,orderEnd:vStart+1+vendors.length,reuseEnd,checkFirst,checkLast,errorScan:errors.ndjson},null,2));
console.log(JSON.stringify({outputPath,total:expected,selectedLines:records.filter(r=>r.qty>0).length,rows:records.length}));
