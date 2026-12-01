import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const root=path.resolve('../..');
const target=path.join(root,'outputs/01a1b442-ca85-7541-b074-b3f2f328fe09/PROJECT-KAVACH_Final_Order_Balotra.xlsx');
const backup=path.resolve('before-train-update.zip');
try { await fs.access(backup); } catch { await fs.copyFile(target,backup); }
const requireBundled=createRequire('C:/Users/Padam Kishore/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@oai/artifact-tool/package.json');
const {FileBlob,SpreadsheetFile}=await import(pathToFileURL(requireBundled.resolve('@oai/artifact-tool')).href);
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(backup));
const shop=wb.worksheets.getItem('Order List');
const reuse=wb.worksheets.getItem('Reuse aur Setup');
const edits={1:{},2:{}};
function set(sheet,num,address,value){sheet.getRange(address).values=[[value]];edits[num][address]=value;}
const s=(a,v)=>set(shop,1,a,v);
const r=(a,v)=>set(reuse,2,a,v);

s('A2','PROJECT KAVACH | Order List - Train Received');
s('A3','Balotra 344022. Train update: 17 Nov 2026. Rates/delivery checks: 07 Nov 2026; checkout dobara verify karo.');
s('G5','Remaining parts');
s('A7','Train aur existing power plug ki qty 0 hai. Fallback sirf reuse test fail hone par. C3 qty 1 assumes MAIN trackside rahega.');
s('A8','Rates/ETA 07 Nov ke historical checks hain. Motor rating aur controller fit pending. Total mein delivery/fees extra; yeh final compatibility clearance nahi hai.');
s('J10','Delivery / status');
s('L10','Rate basis / date');

s('C11','Received train + track set');
s('D11','Classical Choochoo 19030 markings; exact brand/model unconfirmed');
s('E11','Engine, stock motor/wheels/gears aur supplied track reuse. Battery wagon mein 4 AA/R6 cells confirmed.');
s('F11','Already available');s('G11',0);s('J11','Already hai');
s('K11','7 photos + user confirmation');
s('L11','Rs399 old kit reference only');s('M11','Dobara order nahi');s('N11','');
s('O11','Received kit old KTRS listing se match assume nahi. Remote forward/reverse latch karta hai; release par train chalti rehti hai. Roof ON/OFF aur barrel power connector visible. Motor voltage/current aur internal wiring pending.');
s('O12','MAIN trackside rakhne par onboard C3 chahiye. MAIN ko train par shift karna ho to fit/power/GPIO plan verify karke qty 0 ho sakti hai. Existing two-board bench success se moving-train fit prove nahi hota.');
s('E13','Motor ke do isolated leads par PWM, STOP, forward/reverse. Existing receiver output ke saath parallel nahi.');
s('O13','Motor voltage/current aur actual breakout rating pehle measure karo. Battery socket poore receiver ko power deta ho sakta hai. Receiver se motor leads isolate karo. Direction change se pehle stop. Speed/STOP firmware pending.');
s('E14','User ne 4 AA/R6 slots confirm kiye. Fresh same-brand, same-type, same-age 4 cells ka set.');
s('O14','Photo mein Eveready aur Panasonic cells mixed hain. Matching fresh LR6 alkaline 4-pack planned. Har cell 1.5V ho aur series wiring confirmed ho to nominal pack 6V. Fresh/load voltage meter se check karo.');
s('O16','2A fuse provisional hai. Motor startup current aur wire rating ke baad selection verify karo. Master switch actual battery cutoff hona chahiye.');
s('C22','Battery disconnect connector');s('E22','Existing wagon barrel plug + engine socket reuse, contact/current/polarity check ke baad.');
s('G22',0);s('J22','Reuse check pending');s('K22','Existing connector visible');
s('L22','Rs39 fallback pair reference');s('M22','Existing plug test karo');s('N22','');
s('O22','Barrel plug pair already hai. All added circuits inlet ke baad ho aur unplug par fully off hon. Contact/current/polarity test fail ho to JST pair ki qty 1 karo. Barrel size guess karke naya connector mat order karo.');
s('E24','4-AA pack se C3 logic supply. Existing converter test pass kare to qty 0.');
s('O24','MP1584 step-down ka minimum input 4.5V hai. Motor start par input/output measure karo. C3 ke 5V-marked pad ke liye proposed output 4.00V; board docs match karo. Weak pack ya dropout par stop threshold pehle set hoga.');
s('O25','Free coach wheel ka accessible side pehle dekho; engine wheel par moving linkage aur blue traction tyre ko avoid karo. Reliable 3.3V pulses aur gap test. Single-channel sensor speed magnitude dega; actual reverse direction independently verify nahi karega.');
s('O26','Engine roof par ON/OFF switch visible hai. Woh battery positive physically cut karta hai aur DC current rating suitable hai tab qty 0. Sirf receiver logic switch ho to separate master cutoff retain.');
s('E30','Front obstacle sensing aur forward-run automatic STOP.');
s('O30','Nose par mount. Ek front sensor reverse direction ka path cover nahi karta. Auto-stop mode mein reverse lock rakho; reverse auto-stop ke liye rear sensing alag design chahiye. Threshold actual stopping-distance test se set hoga.');

r('A3','13 old hardware photos + checklist + 7 received-train photos. User confirmed 4 AA/R6 cells; remote release par train chalti rehti hai.');
r('E6','Existing MAIN V5 readings. Trackside rahe to C3 onboard. MAIN onboard shift ho to fit/power aur sensor placement redesign karo.');
r('E7','Existing CAM V3/QVGA. Latest repair record mein combined live video/readings confirmed. Working firmware retain karo.');
r('E14','Purple cell ki chemistry/protection unconfirmed. Received train ke AA holder ko retain karo.');
r('E16','R14: exact converter identify karo. C3 ke liye proposed 4.00V, input aur output ko motor startup load par verify karo.');
r('E18','R16: spare rocker ya train roof switch ka actual battery cutoff aur current rating verify karo.');
const received=['Mechanics','Received train + track','19030 exterior markings. 4 AA/R6 wagon. Barrel plug/socket.','Already hai','Engine/wheels/gears/track dobara order nahi. Remote forward/reverse latch karta hai. Motor internals aur exact model pending.','7 new photos + user'];
for(let i=0;i<received.length;i++)r(String.fromCharCode(65+i)+'32',received[i]);
reuse.getRange('A32:F32').copyFrom(reuse.getRange('A31:F31'),'all');
for(let i=0;i<received.length;i++)r(String.fromCharCode(65+i)+'32',received[i]);
r('E35','Existing matching 4-AA set aur supplied track par stock run check. Receiver release par running latch karta hai. Track joints, wheels aur curve clearances record karo.');
r('E36','Battery removed: engine ke screws kholkar receiver, motor wires, jack polarity aur switch path identify karo. Motor voltage/current aur controller space measure karo.');
r('E37','4-AA inlet ke baad fuse + verified master cutoff. Rated motor rail DRV8833 ko; measured regulated logic rail chosen controller ko. Old/new bridge outputs parallel nahi. Programming se pehle battery unplug.');
r('E38','Accessible free coach wheel par contrast marks. Moving rods aur traction tyre avoid karo. Ten turns count karo. Circumference aur pulses/rev se cm/s calibrate karo.');
r('E39','Actual command bridge aur train firmware pending. Target, measured cm/s, duty, command ACK aur data age alag dikhao. Existing latching remote bench par remove/disable while new driver owns motor.');
r('E40','Start disarmed. STOP latch, timeout, encoder fault, low voltage aur reset/no-auto-resume test. Direction change only after measured stop. Original receiver motor path electrically isolated rahe.');
r('E41','Front VL53L0X se forward auto-stop. Auto mode mein reverse locked unless rear sensing designed/tested. Threshold actual speed aur stopping tests se choose karo.');

const notes=[
 ['Confirmed','Supply','4 AA/R6 slots user-confirmed. 1.5V cells ki verified series wiring nominal 6V banayegi. Motor ki rated voltage isse assume mat karo.'],
 ['Confirmed','Remote','Button release par train chalti rehti hai. Us remote se reliable STOP/speed command assume nahi. Website control ke liye isolated motor driver path chahiye.'],
 ['Check','Motor + receiver','Battery removed rakhkar inside photo/labels dekho. Two-wire brushed motor, receiver output aur any light/sound/smoke branch identify karo.'],
 ['Check','Native power inlet','Existing barrel pair ko reuse karo. Size/polarity, contact reliability aur load capacity check. Extra connector sirf reuse fail hone par.'],
 ['Check','Controller + buck','MAIN trackside + C3 onboard default. Motor startup par pack/buck rail stable ho. MP1584 input 4.5V minimum; C3 external pad 3.7-6V documented.'],
 ['Scope','Obstacle direction','Current list ek front ToF rakhti hai. Forward automatic stop target hai. Reverse auto mode locked. Rear automatic coverage chahiye to design aur parts alag update honge.']
];
reuse.getRange('A54:F54').copyFrom(reuse.getRange('A33:F33'),'all');r('A54','Received train checks');
for(let i=0;i<notes.length;i++){
 const row=55+i;reuse.getRange('A'+row+':F'+row).copyFrom(reuse.getRange('A35:F35'),'all');
 const [state,label,detail]=notes[i];r('A'+row,state);r('B'+row,label);r('E'+row,detail);
}
const heights={1:{11:96,12:96,13:96,14:96,16:80,22:96,24:96,25:96,26:96,30:96},2:{3:24,6:60,7:60,14:60,16:60,18:60,32:72,35:84,36:84,37:96,38:84,39:96,40:96,41:84,54:26,55:96,56:96,57:96,58:96,59:96,60:84}};
for(const[n,rows]of Object.entries(heights)){const sh=n==='1'?shop:reuse;const last=n==='1'?'O':'F';for(const[row,h]of Object.entries(rows))sh.getRange('A'+row+':'+last+row).format.rowHeight=Number(h);}
reuse.getRange('A32:F32').format.wrapText=true;
shop.getRange('J11').format.fill='#E7F3EA';
for(const a of ['J22','O12','O13','O24','O26','O30'])shop.getRange(a).format.fill='#FFF4D5';

wb.recalculate();
const expected=1502;
if(shop.getRange('G6').values[0][0]!==expected)throw new Error('Remaining total mismatch');
const q=shop.getRange('G22').values[0][0];shop.getRange('G22').values=[[1]];
if(shop.getRange('G6').values[0][0]!==expected+39)throw new Error('Connector fallback recalc failed');
shop.getRange('G22').values=[[q]];wb.recalculate();
const error=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:20},maxChars:1200});
console.log(error.ndjson);
console.log(JSON.stringify({core:shop.getRange('A6').values,fallback:shop.getRange('C6').values,auto:shop.getRange('E6').values,total:shop.getRange('G6').values}));
const formulaCaches={};
for(const a of ['A6','C6','E6','G6','J6','L6',...Array.from({length:22},(_,i)=>'I'+(11+i))])formulaCaches[a]=shop.getRange(a).values[0][0];
await fs.writeFile('changes.json',JSON.stringify({edits,heights,formulaCaches,removeLinks:{1:['M11','N11','M22','N22']},expected}));
const output=await SpreadsheetFile.exportXlsx(wb);await output.save('artifact-edited.xlsx');
for(const[sheetName,range,name]of [['Order List','A2:K16','after-order.png'],['Order List','C22:O26','after-power.png'],['Reuse aur Setup','A32:F41','after-setup.png'],['Reuse aur Setup','A54:F60','after-checks.png']]){
 const blob=await wb.render({sheetName,range,scale:1,format:'png'});await fs.writeFile(name,new Uint8Array(await blob.arrayBuffer()));
}
console.log('ARTIFACT_EDIT_COMPLETE');
process.exit(0);
