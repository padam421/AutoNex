import fs from "node:fs/promises";
import path from "node:path";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";

const runtime = "C:/Users/Padam Kishore/.cache/codex-runtimes/codex-primary-runtime/dependencies/node";
const resolveBundled = createRequire(path.join(runtime,"node_modules","@oai","artifact-tool","package.json"));
const {Workbook,SpreadsheetFile} = await import(pathToFileURL(resolveBundled.resolve("@oai/artifact-tool")).href);
const wb=Workbook.create();
const shop=wb.worksheets.add("Order List");
const inv=wb.worksheets.add("Reuse aur Setup");
const out=path.resolve("outputs/01a1b442-ca85-7541-b074-b3f2f328fe09");
const qa=path.resolve("scratch/kavach_xlsx_work");
const colors={navy:"#17314A",ink:"#23364A",muted:"#536678",line:"#D5E1EA",band:"#EEF4F8",pale:"#F6F9FB",link:"#145A94",amber:"#FFF4D5",green:"#E7F3EA",red:"#FBE9E9"};
const q="https://quartzcomponents.com/products/";
const p="https://probots.co.in/";
const ry="https://www.rytronics.in/product/";
const ec="https://www.electroncomponents.com/";
const z="https://zbotic.in/product/drv8833-2-channel-dc-motor-driver/";
const rc="https://robocraze.com/products/drv8833-2-channel-dc-motor-driver";
const train="https://www.mystore.in/en/product/ktrs-enterprise-battery-operated-toy-train-track-with-cartoon-toy-train-set-with-track-for-kids-or-11-piece-or-battery-operated-combination-track-train-engine-toy";
const trades="https://tradesala.com/kids-cartoon-train-track-toy-set-battery-operated-train-toy-oval-railway-track-playset-11-piece-train-set-for-kids";
const fab="https://www.fabtolab.com/mcs/ESP32-Boards/waveshare-25452-25532-esp32-c3-mini-development-board-based-esp32-c3fh4-single-core-processor";
const ap="https://www.apollopharmacy.in/otc/duracell-aa-4-s";
const verified="✓ Confirmed", pending="Checkout pending", local="Local stock shown";
const date13="13 Nov Express / 14 Nov Standard";
const listed="Listed rate; tax breakup checkout";
const records=[
["R01","Core","Train + matching oval","KTRS 11-piece, 4×AA, 240 cm listed oval; 1 powered engine","Stock motor, gears, wheels, axles aur 8 matching rails. Ek engine + supplied tender/coach.","Mystore",1,399,verified,"20 Nov · free shipping","GST-inclusive listing",train,"Tradesala ₹799 · PIN accepted, free shipping",trades,"Mystore listing non-cancellable / non-returnable. Cart mein ₹399 KTRS offer select karo. Coach space aur motor rating delivery par measure karo."],
["R02","Core","Onboard Wi-Fi controller","Waveshare ESP32-C3-Zero 25452, No Header","Train par website commands aur wheel pulses handle karega. Existing MAIN trackside rahega.","Fab.to.Lab",1,386,pending,"Seller checkout","Listed rate; shipping extra",fab,"Hubtronics ₹399 · checkout pending","https://hubtronics.in/esp32-c3-zero","25452 unsoldered select karo. USB-C data cable aur soldering tools already hain. Exact board variant stock checkout par confirm."],
["R03","Core","Motor speed driver","DRV8833 2-channel H-bridge, Robocraze TIFMC0199","Original brushed motor ko PWM speed aur STOP. One channel use.","Robocraze",1,72,verified,"13 Nov · fee checkout","GST included",rc,"Zbotic ₹63.72 · checkout pending",z,"Measured motor current aur exact breakout rating match karo. Website speed control firmware abhi banana hai."],
["R04","Core","Train AA batteries","Duracell Ultra alkaline LR6 1.5 V, blister of 4","Toy ke stock AA holder ke liye 4 matching cells.","Apollo Pharmacy",1,210,local,"ETA next checkout step","Balotra product-page rate",ap,"Zepto ₹90 · location/stock pending","https://www.zepto.com/pn/duracell-aa-alkaline-battery-pack-of-4/pvid/db12f402-36f0-4aba-b47f-352e0e28c67f","Balotra 344022 set karne par 4-pack in stock dikhaya. Final delivery fee/ETA next step. Use LR6 alkaline."],
["R05","Core","Battery fuse holder","5×20 mm PCB holder, Quartz CMP-QC0286","Battery + ke paas fuse secure karo. Terminals insulate karo.","QuartzComponents",1,14,pending,"India shipping policy","Listed rate",q+"fuse-holder-5x20mm","","","Existing perfboard par solder karke mount. No loose power path on breadboard."],
["R06","Core","Battery fuse","2 A glass cartridge, 5×20 mm","Battery wiring short protection. 1 install + 1 spare.","QuartzComponents",2,5,pending,"India shipping policy","Per fuse",q+"2a-glass-fuse-5x20mm","","","2 A is the proposed fuse. Verify start current and wire rating. Fuse does not establish driver current rating."],
["R07","Core","Ceramic capacitor","100 nF / 0.1 µF / 104, through-hole, Probots PRO231","1 motor terminals ke across, 1 wheel sensor rail, 1 battery ADC filter.","Probots",3,3,verified,date13,"Per piece · GST included",p+"0-1-uf-ceramic-capacitor.html","Electroncomponents ₹6 + GST · 10-pack, checkout pending",ec+"0.1uf-Ceramic-Capacitor","Non-polar. 104 marking verify. Same Probots order as meter."],
["R08","Core","Motor rail capacitor","470 µF 16 V radial electrolytic, through-hole","Driver VM–GND ke paas motor surge buffer.","QuartzComponents",1,11,pending,"India shipping policy","Per piece",q+"16v-470uf-electrolytic-capacitor","Electroncomponents ₹15 + GST · 5-pack",ec+"470uf-16v-radial-electrolytic-capacitor-470mf","Negative stripe GND. Keep leads short."],
["R09","Core","Logic rail capacitor","100 µF 25 V radial electrolytic, through-hole","Buck OUT ke paas logic supply buffer. 25 V is suitable for this rail.","Probots",1,6,pending,"Exact SKU checkout","Per piece · GST included",p+"100uf-25v-electrolytic-capacitor.html","Electroncomponents ₹5 + GST · 16 V, 5-pack",ec+"100uf-16v-Electrolytic-Capacitor","Negative stripe GND. Combine with meter order if available."],
["R10","Core","Red power wire","22 AWG stranded silicone, red, 1 m","Battery + / fused supply. Trim to fit.","QuartzComponents",1,25,pending,"India shipping policy","Per 1 m",q+"22awg-silicone-wire-red-1-meter-high-quality-ultra-flexible-wires","","","24 AWG red listing out of stock. 22 AWG red is an acceptable substitute. Existing Dupont jumpers logic bench ke liye."],
["R11","Core","Black power wire","24 AWG stranded silicone, black, 1 m","Battery return and short motor wires.","QuartzComponents",1,17,pending,"India shipping policy","Per 1 m",q+"24awg-silicone-wire-black-1-meter-high-quality-ultra-flexible-for-battery-packs","","","Secure away from axle and coupler. Verify measured current."],
["R12","Core","Locking battery connector","JST-SM 2-pin pair, 15 cm pigtails, both halves","Battery disconnect for USB flashing and servicing.","Probots",1,39,verified,date13,"Per pair · GST included",p+"jst-sm-2-pin-connector-pair-15cm-wire.html","Quartz male ₹8 · female ₹9 separately",q+"2-pin-jst-sm-male-connector-with-wires","Live battery end par recessed contacts. Meter se polarity, load ke liye pigtail rating verify."],
["R13","Core","Digital multimeter","DT830D, Probots PRO009, 9 V battery installed","Buck voltage, resistance, continuity aur running-current checks.","Probots",1,235,verified,date13,"GST included",p+"digital-multimeter-dt830d-low-cost.html","Rytronics ₹189 · battery inclusion check",ry+"dt830d-digital-multimeter/","Photo checklist mein meter unticked. Borrow if possible and set packs to 0. Low-voltage work only. Current in series."],
["R14","Fallback","Compact buck converter","Mini MP1584 adjustable 4.5–28 V input","AA pack se regulated logic power. Meter se 4.00 V set karo.","Probots",1,79,verified,date13,"GST included",p+"mp1584-dc-dc-step-down-3a-adjustable-buck-module.html","Rytronics ₹39 · checkout pending",ry+"mini-mp1584-dc-dc-3a-adjustable-buck-module/","Existing blue board exact model unclear. Quantity 0 if confirmed buck fits and keeps C3 supply stable above 3.7 V under load."],
["R15","Fallback","Wheel speed sensor","TCRT5000 single channel, 3.3 V capable, RY-TCRT5000S","Wheel-side black/white marker se measured cm/s.","Rytronics",1,69,pending,"Exact SKU checkout","GST included",ry+"tcrt5000-single-channel-line-tracking-sensor-module/","","","Loose 4-pin board can replace it only if head identity and reliable 3.3 V DO pulses verified. Wired 3-pin IR stays trackside."],
["R16","Fallback","Physical master switch","R13-9, 12 V DC 10 A, pack of 2","Fuse ke baad battery positive ka physical cutoff.","Electronic Spices",1,49,pending,"Exact SKU checkout","2-pack · GST included","https://electronicspices.com/product/r13-9-10a-12v-dc-heavy-duty-hard-plastic-body-spco-toggle-switch-pack-of-2pcs","","","Existing rocker ka DC rating and ON/OFF continuity pass ho to qty 0. Use COM + one throw, insulate spare terminal."],
["R17","Fallback","10 kΩ resistors","10 kΩ ¼ W 1% axial, pack of 10","AIN1 aur AIN2 pull-downs. Minimum 2 spares.","QuartzComponents",1,8,pending,"India shipping policy","Per 10-pack",q+"10k-ohm-1-4-watt-resistor-with-1-tolerance-pack-of-10","","","Meter se loose stock verify ho to qty 0. Existing BC547 relay resistor wahi rakho."],
["R18","Fallback","100 kΩ resistors","100 kΩ ¼ W axial, pack of 10","Battery ADC divider ka upper resistor. Use 1.","QuartzComponents",1,6,pending,"India shipping policy","Per 10-pack",q+"100k-ohm-1-4-watt-resistor","","","Switched battery + se ADC tap. Spare confirmed ho to qty 0."],
["R19","Fallback","33 kΩ resistors","33 kΩ ¼ W axial, pack of 10","Battery ADC divider ka lower resistor. Use 1.","QuartzComponents",1,7,pending,"India shipping policy","Per 10-pack",q+"33k-ohm-1-4-watt-resistor","","","ADC tap se ground. Spare confirmed ho to qty 0."],
["R20","Auto-stop","Front ToF distance sensor","VL53L0X I²C breakout, Probots PRO698","Nose par local obstacle sensing aur automatic STOP.","Probots",1,289,verified,date13,"GST included",p+"laser-range-finder-distance-sensor-time-of-flight-vl53l0x.html","Rytronics GY-530 ₹199 · checkout pending",ry+"gy-530-vl53l0x-laser-range-finder-distance-measurement-sensor-module/","Tick photo mein sensor unticked. This is required for onboard auto-stop. Power 3.3 V and confirm I²C breakout labels."],
["R21","Optional","Detachable ToF plug","JST-SM 4-pin male + female, 15 cm pigtails","Front sensor removable banana ho toh use.","TechTOnions",0,24,pending,"Exact SKU checkout","Per pair · GST included","https://techtonions.com/product/4-pin-jst-sm-set-of-male-and-female-15cm-wires-to-wires-connector","","","Default 0. Direct solder with short 4-wire cable and strain relief."],
["R22","Optional","9 V meter battery","6F22, Rytronics RY-9VB02","Only if choosing meter variant without battery.","Rytronics",0,22,pending,"Exact SKU checkout","Per piece · GST included",ry+"9v-battery-high-quality-2/","","","Default 0 with Probots meter, which includes its own battery."]
];
const reuse=[
["Electronics","MAIN ESP32 DevKit","ESP32-WROOM-style DevKit","Already hai","Trackside existing sensor dashboard. Spare MAIN board assume mat karo.","Photos 9–13"],
["Electronics","ESP32-CAM","ESP32-CAM with ribbon camera","Already hai","Oval side par stationary camera. Existing 5 V setup test karo.","Photo 12"],
["Sensor","Ultrasonic","HC-SR04 + existing Echo divider","Already hai","Trackside obstacle demo. Trig D27, divided Echo D26.","Photo 2 + wiring notes"],
["Sensor","Wired obstacle IR","3-pin adjustable IR module","Already hai","Trackside fixed zone, GPIO32. Wheel encoder ke liye separate optical pickup.","Photo 11 + wiring notes"],
["Sensor","Motion sensor","Existing MPU breakout, repo MPU6500 family","Already hai","Existing I²C 21/22. Onboard vibration later if securely moved.","Photo 10 + repo"],
["Sensor","Microphone","Red sound sensor module","Already hai","Existing AO34 / DO14 raw sound. Motor-on baseline alag.","Photos 1, 9, 10"],
["Alarm","Relay + buzzer + LED","Relay module, BC547 + resistors, LED + 220 Ω","Already hai","Trackside alarm. BC547 collector to relay IN, emitter GND, base via 1 kΩ from D33. Existing 10 kΩ base pulldown.","Photos + wiring notes"],
["Sensor","Piezo discs","2 brass piezo discs","Already hai","Optional separate vibration experiment. ADC protection required before connecting.","Photos 3, 4, 8"],
["Power","Cylindrical cell + holder","Purple cell; exact spec photo se clear nahi","Already hai","Is build mein stock 4×AA use karo. Cell/USB board ko separate rakho.","Photos 3–8"],
["Power","Small USB board","Marking unclear","Check identity","Function confirm hone tak onboard use skip.","Photos 3, 4, 8"],
["Power","Blue adjustable board","Chip and IN/OUT verify","Reuse if test passes","R14. 4.00 V set, load startup and fit verify.","Photos 3, 4, 8"],
["Sensor","Loose blue 4-pin board","Optical head, 3.3 V DO confirm","Reuse if test passes","R15. 2–3 mm gap par black/white pulse test, then full wheel rotations.","Photos 3, 4, 8"],
["Power","Rocker switches","DC current rating and pinout verify","Reuse if test passes","R16. Continuity test with battery disconnected.","Photos 3, 4, 8"],
["Passives","Loose resistor strips","10 kΩ ×2, 100 kΩ ×1, 33 kΩ ×1 needed","Reuse if test passes","R17–R19. Meter se value verify.","Photos 1, 11"],
["Assembly","Perfboard + breadboard","Existing zero PCB; GL No.12 and existing bench","Already hai","Zero PCB trim and mount in tender. Breadboard for bench.","Photos 3, 5, 8"],
["Assembly","Dupont jumper wires","Existing multicolour M/F sets","Already hai","Logic bench connections. Motor/pack use stranded power wire.","Photos 3–8"],
["Assembly","Heat-shrink + cable ties","Sizes marked on checklist","Already hai","Insulate splices and anchor harness away from wheels.","Photo 14 ticks"],
["Assembly","Mounting + marker tape","Double-side foam tape, black/off-white tape","Already hai","Hold boards, foam base and create wheel contrast.","Photo 14 ticks"],
["Assembly","Base + bracket + spacers","Foam board, L bracket, nylon hardware","Already hai","Fit actual track footprint. Keep rail joints flat.","Photo 14 ticks"],
["Tool","Soldering iron and tips","Existing iron and extra tips","Already hai","Tinned joints. Confirm iron rest before use.","Photos 3–7 + tick"],
["Tool","Solder and flux supplies","Tripp wire, Oswal flux, toolkit marked","Already hai","Solder wire, flux, tip cleaning, wick/tweezers as available.","Photos 3–7 + tick"],
["Tool","Glue gun and sticks","Meltek hot melt gun + sticks","Already hai","Mount bracket and route wires, away from lens/hot IC.","Photos 5–7"],
["Tool","Cutter/stripper and screwdriver","Existing cutter + marked hand tools","Already hai","Strip 22–24 AWG and open toy with fitting bit.","Photos 3–8 + tick"],
["Tool","USB-C and existing USB cable","USB-C data cable checked on list","Already hai","Flash C3. Confirm actual data enumeration. Unplug battery before programming.","Photo 14 tick"],
["Tool","Ruler, scissors, marker","Basic measuring/cutting supplies","Arrange before build","Wheel circumference, tape markers and labels. Existing scissors/cutter and tape can serve where suitable.","Tool checklist"],
["Tool","Digital multimeter","DT830D low-voltage checks","Order or borrow","R13. Meter unticked. Buy only standalone meter.","Photo 14"]
];
const steps=[
["1","Stock train chalao","4 AA lagao, stock locomotive and one coach oval par test karo. Box label, motor lead count and shell screws photograph karo."],
["2","Motor rating aur fit verify","Motor voltage and running current measure karo. Stall estimate from disconnected winding resistance, ya current-limited bench check. Motor and coach dimensions seller ne verify nahi kiye."],
["3","Power wiring","AA+ → fuse → switch → DRV8833 VM + buck input. Buck measured 4.00 V → Waveshare 5V pad. Common return. USB se pehle battery disconnect."],
["4","Wheel speed calibrate","Wheel side par two contrast marks. Sensor 2–3 mm se start. Pulses/rev check karo. Speed = pulses/sec × rolling circumference ÷ pulses/rev."],
["5","Website commands connect karo","Current bench dashboard read-only hai. C3 firmware + website bridge add karo. Show actual cm/s, target, PWM and stale/connected state."],
["6","STOP and fail-safe test","Wheels lifted first. Start disarmed. STOP, Wi-Fi loss, stale encoder and low battery stop locally. Power recovery par explicit re-arm."],
["7","Front sensor test","GY-530/VL53L0X local auto-stop. Threshold measure ki hui brake distance se set karo. Test angled targets and curves at low speed."]
];
const col={id:"A",group:"B",part:"C",model:"D",use:"E",seller:"F",qty:"G",price:"H",total:"I",status:"J",eta:"K",basis:"L",link:"M",alt:"N",note:"O"};
const first=11,last=first+records.length-1;
const money='"₹"#,##0.00';
const font={name:"Arial",size:10,color:colors.ink};
function format(sheet,cols,end){
  sheet.showGridLines=false;
  const all=sheet.getRange("A1:"+String.fromCharCode(64+cols.length)+end);
  all.format.font=font;
  all.format.verticalAlignment="center";
  cols.forEach((w,i)=>{const l=String.fromCharCode(65+i);sheet.getRange(l+"1:"+l+end).format.columnWidthPx=w;});
}
function set(sheet,addr,value){sheet.getRange(addr).values=[[value]];}
function formula(sheet,addr,value){sheet.getRange(addr).formulas=[[value]];}
function line(sheet,range,size=16){
  const r=sheet.getRange(range);
  r.format.font={...font,size,bold:true,color:colors.navy};
  r.format.rowHeight=26;
  r.format.borders={bottom:{style:"thin",color:colors.line}};
}
function band(sheet,range){
  const r=sheet.getRange(range);
  r.format.fill=colors.navy;
  r.format.font={...font,bold:true,color:"#FFFFFF"};
  r.format.horizontalAlignment="center";
  r.format.rowHeight=28;
  r.format.wrapText=true;
}
const links={1:[],2:[]};
function addLink(sheet,sheetNumber,address,url,label){
  set(sheet,address,label);
  links[sheetNumber].push({address,url,label});
}

format(shop,[52,86,156,222,244,130,77,87,94,140,163,169,94,203,285],last);
shop.tabColor=colors.navy;
set(shop,"A2","PROJECT KAVACH  |  Final Order List");
line(shop,"A2:O2");
set(shop,"A3","Balotra, Rajasthan 344022  |  Rate aur delivery checks: 07 Nov 2026  |  Ek powered train + matching track");
shop.getRange("A3:O3").format.font={...font,italic:true,color:colors.muted};
set(shop,"A5","Core parts");
set(shop,"C5","Fallback parts");
set(shop,"E5","Auto-stop");
set(shop,"G5","Selected total");
set(shop,"J5","Checkout pending");
set(shop,"L5","Local stock shown");
for(const a of ["A5:B6","C5:D6","E5:F6","G5:I6","J5:K6","L5:M6"]){
  const r=shop.getRange(a);r.format.fill=colors.band;r.format.rowHeight=22;
}
shop.getRange("A5:O5").format.font={...font,bold:true,color:colors.navy};
formula(shop,"A6",'=SUMIF(B'+first+':B'+last+',"Core",I'+first+':I'+last+')');
formula(shop,"C6",'=SUMIF(B'+first+':B'+last+',"Fallback",I'+first+':I'+last+')');
formula(shop,"E6",'=SUMIF(B'+first+':B'+last+',"Auto-stop",I'+first+':I'+last+')');
formula(shop,"G6",'=SUM(I'+first+':I'+last+')');
formula(shop,"J6",'=COUNTIFS(J'+first+':J'+last+',"Checkout pending",G'+first+':G'+last+',">0")');
formula(shop,"L6",'=COUNTIFS(J'+first+':J'+last+',"Local stock shown",G'+first+':G'+last+',">0")');
for(const a of ["A6","C6","E6","G6"]){
  shop.getRange(a).setNumberFormat(money);
  shop.getRange(a).format.font={...font,bold:true,color:colors.navy,size:12};
}
shop.getRange("A:A").format.columnWidthPx=88;
shop.getRange("G:G").format.columnWidthPx=108;
set(shop,"A7","Packs / pcs column editable hai. Fallback checks pass hon ya meter borrow ho toh qty 0 karo. Optional rows default 0.");
set(shop,"A8","Total product-page rates ka hai. Shipping aur seller ka checkout tax/fees ismein extra ho sakte hain. ✓ = seller ne is SKU ke liye PIN accept karke delivery dikhayi.");
shop.getRange("A7:O8").format.font={...font,italic:true,color:colors.muted};
shop.getRange("A7:O8").format.rowHeight=17;
shop.getRange("A10:O10").values=[["ID","Priority","Item name","Exact model / pack","Use / placement","Seller","Packs / pcs","Rate / pack","Line total","Delivery 344022","ETA / evidence","Rate basis","Order / photo","Alternate seller","Check / fit note"]];
const values=records.map(r=>[...r.slice(0,8),null,r[8],r[9],r[10],null,null,r[14]]);
shop.getRange("A"+first+":O"+last).values=values;
for(let i=0;i<records.length;i++){
  const row=first+i, r=records[i];
  formula(shop,"I"+row,"=ROUND(G"+row+"*H"+row+",2)");
  addLink(shop,1,"M"+row,r[11],"Product ↗");
  if(r[13])addLink(shop,1,"N"+row,r[13],r[12]);
  shop.getRange("A"+row+":O"+row).format.fill=i%2===1?colors.pale:"#FFFFFF";
  if([0,13,19,20].includes(i))shop.getRange("A"+row+":O"+row).format.borders={top:{style:"thin",color:colors.line}};
}
shop.getRange("C"+first+":O"+last).format.wrapText=true;
shop.getRange("A"+first+":O"+last).format.rowHeight=56;
shop.getRange("B"+first+":B"+last).format.font={...font,bold:true,color:colors.navy};
shop.getRange("G"+first+":G"+last).format.fill=colors.amber;
shop.getRange("G"+first+":I"+last).format.horizontalAlignment="right";
shop.getRange("H"+first+":I"+last).setNumberFormat(money);
shop.getRange("G"+first+":G"+last).setNumberFormat("0");
shop.getRange("M"+first+":N"+last).format.font={...font,color:colors.link,underline:"single"};
shop.getRange("J"+first+":J"+last).dataValidation={rule:{type:"list",values:[verified,pending,local,"✗ Unavailable"]}};
shop.dataValidations.add({range:"G"+first+":G"+last,rule:{type:"whole",operator:"between",formula1:0,formula2:99}});
const status=shop.getRange("J"+first+":J"+last);
status.conditionalFormats.addCustom('$J11="✓ Confirmed"',{fill:colors.green,font:{bold:true,color:"#275337"}});
status.conditionalFormats.addCustom('OR($J11="Checkout pending",$J11="Local stock shown")',{fill:colors.amber,font:{color:"#714500"}});
status.conditionalFormats.addCustom('$J11="✗ Unavailable"',{fill:colors.red,font:{bold:true,color:"#8A2424"}});
const table=shop.tables.add("A10:O"+last,true,"KavachPurchaseList");
table.style="TableStyleLight1";
band(shop,"A10:O10");
shop.freezePanes.freezeRows(10);

const invStart=6,invLast=invStart+reuse.length-1;
const stepTitle=invLast+2,stepHeader=stepTitle+1,stepStart=stepHeader+1,stepLast=stepStart+steps.length-1;
const srcTitle=stepLast+2,srcStart=srcTitle+1;
const sources=[
["India Post · Balotra PIN 344022","https://www.indiapost.gov.in/Financial/DOP_PDFFiles/PostOfficesOnline.pdf","Postal identity. Per-item confirmation comes from seller result."],
["Waveshare C3 Zero docs","https://docs.waveshare.com/ESP32-C3-Zero","5V-marked pad accepts 3.7–6 V. 3.3 V GPIO."],
["TI DRV8833","https://www.ti.com/product/DRV8833","H-bridge ratings and input truth table."],
["Vishay TCRT5000","https://www.vishay.com/docs/83760/tcrt5000.pdf","Reflective wheel-marker sensor."],
["ST VL53L0X","https://www.st.com/resource/datasheet/vl53l0x.pdf","Front Time-of-Flight distance sensor."],
["Quartz shipping policy","https://quartzcomponents.com/policies/shipping-policy","India policy only. ₹50 prepaid below ₹500 as listed. Check exact order and PIN at checkout."],
["Fab.to.Lab shipping","https://www.fabtolab.com/fabtolab-shipping-and-delivery-info","Shipping calculated separately. Product page showed no public PIN result."],
["Rytronics shipping","https://www.rytronics.in/shipping-policy/","Courier ETA depends on PIN; exact SKU delivery remains pending."],
["Robocraze shipping","https://robocraze.com/pages/shipping-policy","Product checker returned Delivery Available Balotra for R03."],
];
format(inv,[110,178,238,151,376,174],srcStart+sources.length);
inv.tabColor="#4C6D87";
set(inv,"A2","PROJECT KAVACH  |  Existing Hardware aur Setup");
line(inv,"A2:F2");
set(inv,"A3","Photo audit: 13 hardware photos + red-tick checklist. Exact ratings tabhi assume karo jab part marking ya bench test confirm kare.");
inv.getRange("A3:F3").format.font={...font,italic:true,color:colors.muted};
inv.getRange("A5:F5").values=[["Category","Item","Model / description","Status","Use / next check","Evidence"]];
inv.getRange("A"+invStart+":F"+invLast).values=reuse;
inv.getRange("A"+invStart+":F"+invLast).format.wrapText=true;
inv.getRange("A"+invStart+":F"+invLast).format.rowHeight=36;
for(let i=0;i<reuse.length;i++){
  const row=invStart+i;
  if(i%2===1)inv.getRange("A"+row+":F"+row).format.fill=colors.pale;
  if(reuse[i][3]!=="Already hai")inv.getRange("D"+row).format.fill=colors.amber;
}
band(inv,"A5:F5");
set(inv,"A"+stepTitle,"Build sequence");
line(inv,"A"+stepTitle+":F"+stepTitle,13);
inv.getRange("A"+stepHeader+":F"+stepHeader).values=[["Step","Kaam",null,null,"Kya verify karna hai",null]];
band(inv,"A"+stepHeader+":F"+stepHeader);
for(let i=0;i<steps.length;i++){
  const r=stepStart+i,[n,t,d]=steps[i];
  set(inv,"A"+r,n);set(inv,"B"+r,t);set(inv,"E"+r,d);
  const range=inv.getRange("A"+r+":F"+r);
  range.format.wrapText=true;range.format.rowHeight=48;
  if(i%2)range.format.fill=colors.pale;
}
set(inv,"A"+srcTitle,"Technical aur delivery sources");
line(inv,"A"+srcTitle+":F"+srcTitle,13);
for(let i=0;i<sources.length;i++){
  const r=srcStart+i,[label,url,desc]=sources[i];
  addLink(inv,2,"B"+r,url,label);set(inv,"E"+r,desc);
  inv.getRange("B"+r).format.font={...font,color:colors.link,underline:"single"};
  inv.getRange("A"+r+":F"+r).format.wrapText=true;
  inv.getRange("A"+r+":F"+r).format.rowHeight=32;
}
inv.freezePanes.freezeRows(5);

wb.recalculate();
const expected=records.reduce((sum,r)=>sum+r[6]*r[7],0);
const actual=shop.getRange("G6").values[0][0];
if(Math.abs(actual-expected)>.001)throw new Error("Totals mismatch "+actual+" vs "+expected);
if(shop.getRange("I16").values[0][0]!==10)throw new Error("Two-fuse line did not multiply");
const startQty=shop.getRange("G11").values[0][0];
set(shop,"G11",0);
if(Math.abs(shop.getRange("G6").values[0][0]-(expected-399))>.001)throw new Error("Quantity update did not recalculate");
set(shop,"G11",startQty);
wb.recalculate();
console.log(JSON.stringify({total:shop.getRange("G6").values,core:shop.getRange("A6").values,fallback:shop.getRange("C6").values,auto:shop.getRange("E6").values,pending:shop.getRange("J6").values,local:shop.getRange("L6").values,links:[shop.getRange("M11").values,shop.getRange("N11").values]}));
const check=await wb.inspect({kind:"match",searchTerm:"#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NULL!|#SPILL!|#CALC!",options:{useRegex:true,maxResults:30},summary:"Formula error scan"});
console.log(check.ndjson);
await fs.mkdir(out,{recursive:true});
const x=await SpreadsheetFile.exportXlsx(wb);
await x.save(path.join(qa,"kavach-base.xlsx"));
await fs.writeFile(path.join(qa,"links.json"),JSON.stringify(links));
for(const [sheetName,range,filename] of [
  ["Order List","A2:K16","preview-order.png"],
  ["Order List","J10:O21","preview-links.png"],
  ["Order List","J22:O32","preview-fallback.png"],
  ["Reuse aur Setup","A2:F19","preview-reuse.png"],
  ["Reuse aur Setup","A"+stepTitle+":F"+stepLast,"preview-setup.png"]
]){
  const preview=await wb.render({sheetName,range,scale:1,format:"png"});
  await fs.writeFile(path.join(qa,filename),new Uint8Array(await preview.arrayBuffer()));
}

