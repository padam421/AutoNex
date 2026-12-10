# KAVACH toy train • wiring record aur final prototype banane ka plan

**3 December 2026 · Classical Choochoo 19030 · Padam ka actual bench aur track set**

## 6 December 2026 · Saare sensors chalti 19030 par lagana

Tumne sensor readings aur CAM stream live hone ki pushti ki hai. Agla kaam working circuits ko gaadi par mount karna hai. Neeche §4 ka pin map wahi hai. Is session mein MAIN, CAM aur C3 teeno gaadi par jayenge. Training run mein motor factory remote se chalegi. Purane station-mode aur automated-drive steps baad ke sections mein milenge.

### Pehle engine ko samjho

- Photo 2 aur 4 mein hara PCB train ka factory board hai. Safed taar ke paas ANT marking dikhti hai. V+ / V− ke actual voltage, current capacity aur baaki solder pads ka pinout photos se tay nahi hota. KAVACH sensor apne MAIN ya C3 par lagta hai. Factory board, antenna aur stock battery plug ko unke original connections par rakho.
- Photo 1–3 mein ek gol speaker aur ek safed band housing dikhte hain. Unke upar na board chipkao, na connector dabaao. Photos 5–6 mein silver motor, safed gear, axle, metal pieces aur bahar chalne wali sunehri rod ki jagah poori tarah khuli chahiye. Gaadi ki left ka matlab cab mein khade hokar chimney ki taraf dekhte waqt tumhari left.
- Remote aur engine OFF karo. Stock battery wagon ka plug, cells aur electronics ki USB/power hatao. Green PCB ke pehle se jude patle taar sambhaal kar shell ko support do. Bench connections ki dono ends ki photo lo. Ek waqt mein sirf ek sensor shift karo. Fit check mein board ke neeche insulating base rakho.

### Fitting ka order

| Order | Kahan aur kaise lagana hai | Working connection aur usi waqt ka check |
|---|---|---|
| 1. Purple VL53L0X distance | Nose par pehle kagaz ke board-size template se jagah dekho. Black sensing face front mein track ke parallel aur khuli hawa ki taraf ho. Photo 6 ka square cut-out sirf tab use karo jab shell band hone par usme se saamne ka card seedha dikhe aur latch free rahe. Warna front par removable insulated bracket try karo. | C3 3V3 → VIN, G → GND, GPIO6 → SDA, GPIO7 → SCL. Power lagakar usi card ki do pehle se naapi dooriyon par open aur closed shell readings compare karo. Shell band karte hi ek fixed near reading aaye to sensor lip ke peeche hai. |
| 2. Blue TCRT5000 wheel sensor | Fixed bracket se sensor ko wheel ki flat side dikhao. Sunehri rod ki poori chaal dekho. Dark surface par ek patla safed marker tyre aur rod ke path se bahar lagao. Engine wheel par rod raasta kaate to free wagon wheel aur usi wagon ka fixed bracket use karo. | C3 3V3 → VCC, G → GND, GPIO3 → DO, GPIO1 → AO. Lagbhag 2–3 mm se gap try karo. Motor ki power alag rakhkar ungli se wheel ko 5 chakkar dheere ghumao. Har baar ek white pass aur baaki chakkar par dark reading chahiye. Wheel rub ya rod contact ho to sensor hataakar jagah badlo. |
| 3. Blue MPU motion board | Engine ke fixed plastic chassis ki flat jagah par seedha aur mazboot mount karo. Ek arrow engine ke front ki taraf mark karo. Engine par clearance na mile to wagon par mount karo aur training log mein location wagon likho. | MAIN 3V3 / GND, SDA → D21, SCL → D22. Flat aur stationary boot karo. Nose halka uthao, reading badle. Board khud bracket par hilta ho to pehle mount theek karo. |
| 4. HC-SR04 aur original 3-pin IR | HC ke dono silver cylinders nose ke upar removable front plate par saamne khule hon. IR ko usi front par thoda side mein rakho. Shell ki lip, cowcatcher ya CAM bracket kisi ka view block na kare. | HC 5V/GND, TRIG → MAIN D27, ECHO → purana resistor divider → MAIN D26. Divider ko wiring ke saath shift karo. Original IR MAIN 3V3/GND, OUT → D32. Card se near/far response ek-ek karke aur phir sab on karke dekho. |
| 5. ESP32-CAM | Lens ko front ki taraf khule window/bracket par rakho. Final jagah live picture mein rail dikhkar tay karo. Board aur antenna ko metal weight se door rakho. | CAM printed 5V aur existing direct CAM GND → MAIN printed GND lead ko pair ki tarah route karo. Bench par 5V feed §4.3 mein hai. IO0, U0R, U0T normal stream mein free. Shell band karke stream dekho aur power reset par stream ki wapsi dekho. |
| 6. Red mic aur alerts | Mic ko cab/wagon ki khuli khidki ke paas, speaker, buzzer aur motor se mumkin doori par rakho. Warning buzzer, relay aur status LED ko insulated support do. Button aur mute switch bahar se pahunchne layak rakho. | Mic MAIN 3V3/GND, AO → D34, DO → D14. Relay aur BC547 ka existing D33 circuit aur 5V supply saath rakho. LED D25 + 220 Ω, mute D13, MAIN button D23 aur existing C3 button GPIO4. Pehle quiet sample, phir motor aur buzzer ke alag samples lo. |
| 7. MAIN aur C3 | Pehle AA holder lagaakar battery wagon ki bachi usable jagah cardboard templates se naap lo. Headers, plugs, wire bends aur shell clips ka space jodo. Controller ko uske sensors ke paas rakho, khaaskar C3 ke ToF leads chhote rakho. | Jahan board sach mein fit ho wahan insulated perfboard/support par lagao. Doosra coach maujood ho to bache modules usmein ja sakte hain. Full breadboard ko loose rakhkar train mat chalao. Engine ya wagon ka lid dabakar band karna pade to layout abhi fit nahi hai. |

### Taar bahar laane ka raasta

1. Sensor ka plug lagakar engine ki fixed red inner wall ke upar se cab ki taraf taar bithaao. Jahan fixed support mile, taar ki insulated jacket pakdo. Sensor face, solder pad, gear cover, factory antenna ya moving gold rod ko anchor mat banao.
2. Engine aur removable shell ke beech connector aisi jagah rakho jahan lid thoda uthte hi haath pahunch jaye. Itni dheel chhodo ki kholte waqt solder joint par zor na aaye. Lid ko bina screw ke dheere band karke dekho. Koi wire seam ya screw post mein dabe to route badlo.
3. Wagon tak jana ho to cab ke rear ki available khidki/passage se, coupling ke upar, flexible U-loop banao. Dono gaadiyon par cable jacket anchor karo. Stock DC plug aur mechanical coupling ko alag se khulne ki jagah do. Har plug ke dono ends par board aur pin ka naam likho. Plug ulta lagne ka raasta rokne ke liye keyed connector ya clear alignment mark use karo.
4. Bina power ke asli track ke sabse tight curve par dono taraf haath se dhakelkar dekho. Loop na taney, na axle tak jhule. Wheels, rods aur original switch free rahen. Existing passage fit na aaye to filhaal khuli cab window aur removable mount use karo. Drilling ki jagah in photos se verify nahi hui.

### Bench power se onboard training tak

- Motor, factory board aur remote original AA wagon/plug par rahenge. Is data-collection run mein DRV8833 ke motor outputs ko factory motor se alag rakho. Relay warning buzzer ke circuit mein rahega.
- Stationary mounting checks ke liye pehle wala working MAIN USB aur C3 USB-C setup use karo. CAM 5V → L50-H5, MAIN VIN → L50-H1 aur CAM GND → MAIN ke 3V3 ke paas printed GND. Alag USB sources ke +5V aapas mein mat jodo. MAIN aur C3 ke 3V3 rails ko bhi alag rakho. MPU/IR/mic apne MAIN se aur ToF/wheel apne C3 se supply aur ground lenge.
- Cable-free lap ke liye sabse aasaan candidate ghar mein pehle se maujood regulated portable USB 5 V supply hai. Board ke supported USB input aur load-rated cable use karo. Actual ports/current capacity, wagon fit aur CAM streaming + dono controllers + alerts ke load par stability check karo. USB aur external 5 V ek hi board par ek saath dene se backfeed ho sakta hai. AA ya loose 18650 ko seedha ESP supply pin par mat lagao.
- Agar sirf photographed cells aur converter modules available hain to pehle §11 mein input-range aur loaded-output check karo. LM2596 step-down hai. XL6009 board ko single 18650 se reliable 5 V source maan kar wiring mat karo. Actual battery label/cell count, converter IC aur measured input/output milne tak koi battery-to-pin connection final nahi hai. Tab tak USB par khadi train ka sensor recording aur power-off hand-roll fit check dono ho sakte hain.
- Order mein pass karo. Pehle lid band karke stationary readings aur camera. Phir stock motor ke saath supported wheels ka short run, finger aur wires door. Phir portable power par laptop USB unplug karke dashboard/recorder mein naye MAIN packets, CAM frames aur C3 distance/wheel changes check karo. C3 values agar sirf Serial Monitor mein aati hain to wireless logging jodna pending hai. Ek slow lap clear track par chalao; remote stop/switch accessible ho. Log mein idle, motor start, seedha run, curve aur stop ke waqt aur sensor location likho. Reset, frozen timestamps, rubbing ya kheenchta connector mile to us stage ko theek karke lap repeat karo.

[Engine dry fit ki photo](photos/Task-3-Train-Guide/04-engine-dry-fit.jpg) · [Wheel marker](photos/Task-3-Train-Guide/03-wheel-marker.jpg) · [Coupler ke taar](photos/Task-3-Train-Guide/14-coupler-harness.jpg) · [Coach placement option](photos/Task-3-Train-Guide/16-coach-option.jpg). Ye tasveeren placement samjhane ke liye hain. Apni 19030 mein final fit, connector orientation aur voltage upar diye tests se tay karo.

**3 December ka station test:** original train ko uske switch se roko. Laptop par purana MAIN dashboard kholo. Track ke ek straight hisse ke bahar HC-SR04 rakho, train khadi karke distance likho, phir original remote se ek slow pass karake badli hui distance aur waqt likho. Dono readings ki jagah §7 mein hai. Is test ke liye engine kholne, taar kaatne, driver mein battery lagane ya koi sketch upload karne ki zaroorat nahi hai.

| Is file mein kahan dekhein | Kaam |
|---|---|
| Hissa 1, §1–6 | Train ki asli haalat, 35 original photos, purana aur updated left/right layout, har board ke wires, readings aur ab tak ki progress |
| Hissa 2, §7–9 | Aaj ka test, dono naye sensors calibrate karna, actual engine mein jagah naapna |
| Hissa 2, §10–12 | Meter, battery polarity, motor isolation, supply chunna aur driver ka connection |
| Hissa 2, §13–15 | Teen boards ka software, laptop commands, wheel speed, fault handling aur braking distance |
| Hissa 2, §16–18 | Permanent mounting, final track tests, fault milne par wapas kaise jaana hai, completion record |

# Hissa 1 — Ab tak asal mein kya hua hai

## 1. Kaunsi cheez chal chuki hai

| Hissa | Aakhri evidence | Agla saboot jo chahiye |
|---|---|---|
| Factory engine + battery wagon | Tumne train chalne aur pehla chakkar poora hone ki pushti ki. Wagon ka original plug engine mein lagta hai. | Roof switch se rukne ka result aur train pass ke saath sensor reading likhna. Remote ka direction button chhodne ke baad bhi train chalti thi. |
| Bada MAIN ESP32 | Purane live test mein charger se powered MAIN ki Wi-Fi readings aayi. Ek check mein HC 76.3 cm, recorder mein 430 sensor packets aur refresh ke baad live video tha. | Aaj ke actual arrangement mein near/far readings, pass time aur alerts dobara lena. |
| Camera | Pehle init error 0x106 aaya tha. Baad ke test mein actual LIVE VIDEO mila. Camera ke 5V ke paas wale GND se MAIN tak direct wire ka fix documented hai. | Dono sensors, C3 aur laptop ek saath connected hon tab live frames aur packet age dekhna. |
| Chhota ESP32-C3 + purple VL53L0X | COM7 ke pichhle live check mein 8.1–9.2 cm. Pahle 5.06 V USB, 3.30 V board rail aur kareeb 3.32 V sensor supply report hui. | Final mounting, surface, roshni aur actual speed par usable range aur error naapna. |
| C3 + blue TCRT5000 | White surface paas laane ke ek test mein DO 1, AO lagbhag 3692–3719. Baad ke ek sample mein DO 1 aur AO 4095 tha. | Wheel par black/white ke do repeatable levels, phir har chakkar par sahi pulse count. |
| C3 + kaala DRV8833 | Headers solder hue. Tumhare meter par GPIO5–IN1, GPIO10–IN2 aur G–GND continuity mili. VCC–GND par lagataar beep nahi aayi. | Battery ki polarity, motor/driver current compatibility, driver wake state aur dono actual motor terminals verify karna. |
| Final automatic train | Alag-alag bench tests aur factory run ho chuke hain. | Onboard power par measured RPM, website se drive, measured stop gap, Wi-Fi loss par local stop aur combined run ka record banana. |

Is file mein **dekha** photo mein dikhne wali cheez hai, **recorded** pichhla observed result hai, **bataya** tumhara meter/track result hai aur **proposed** aage ka connection ya test hai. Saved sketch ki feature list se installed firmware version tay nahi hota. Factory PCB, bada MAIN, ESP32-CAM, C3 aur DRV8833 paanch alag cheezein hain.

## 2. Original photo register

November ki images mein toy ka andar aur battery wagon hai. December ki images mein tumhara actual bench hai. Har number par original file khulti hai. Ek hi cheez kai angles se dikh rahi hai, isliye repeat photo ko doosra sensor/spare count nahi kiya hai.

| Original | Photo mein kya hai | Build mein iska istemal |
|---|---|---|
| [Photo 1](<../WhatsApp Image 2026-11-19 at 11.49.06 AM (1).jpeg>) | Khuli laal cab, speaker, patli laal leads | Speaker ke dono existing joints alag tag karo. |
| [Photo 2](<../WhatsApp Image 2026-11-19 at 11.49.06 AM.jpeg>) | Shell aur kaale chassis ke beech harness | Shell uthate waqt harness ko khinchne se bachao. |
| [Photo 3](<../WhatsApp Image 2026-11-19 at 11.49.07 AM (1).jpeg>) | Green factory PCB aur white housing | Board ke dono sides aur solder pads ka reference. |
| [Photo 4](<../WhatsApp Image 2026-11-19 at 11.49.07 AM (2).jpeg>) | Factory PCB, wheel aur gold side rod | Rod ka poora sweep nayi wiring ke liye khula chahiye. |
| [Photo 5](<../WhatsApp Image 2026-11-19 at 11.49.07 AM.jpeg>) | Chassis ka doosra angle, capacitors aur wiring | PCB ke barabar kaali plastic wall aur screw posts fit mein gino. |
| [Photo 6](<../WhatsApp Image 2026-11-19 at 11.49.08 AM (1).jpeg>) | Khula gearbox, silver motor, white gear train | Do motor tabs tak pahunch assess karo. |
| [Photo 7](<../WhatsApp Image 2026-11-19 at 11.49.08 AM.jpeg>) | Gear mesh, axle, rubber-ring wheel aur rods | Wheel pickup ke liye non-rubbing jagah pehchano. |
| [Photo 8](<../WhatsApp Image 2026-11-19 at 11.49.09 AM (1).jpeg>) | Silver wagon ki body hati hui, battery holder aur barrel cable | Cells aur spring contacts ka orientation dekho. |
| [Photo 9](<../WhatsApp Image 2026-11-19 at 11.49.09 AM (2).jpeg>) | Holder ka doosra face aur coupler | Plug harness ko coupler movement se alag route karo. |
| [Photo 10](<../WhatsApp Image 2026-11-19 at 11.49.09 AM.jpeg>) | Engine cab rear, square opening ke neeche round inlet | Factory wagon ka mating socket. |
| [Photo 11](<../WhatsApp Image 2026-11-19 at 11.49.10 AM.jpeg>) | Band silver wagon aur uska barrel plug | Factory power aur mechanical coupling ki baseline. |
| [Photo 12](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.12 PM.jpeg>) | Meltek MT-60 60 W hot-melt glue gun | Final strain relief ke liye. Pehle removable dry-fit. |
| [Photo 13](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.13 PM (1).jpeg>) | DC-DC boards, USB-C charging-type board, fuse, piezo, switches | Har converter ke IC aur IN/OUT pads padho. Piezo discs spare. |
| [Photo 14](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.13 PM (2).jpeg>) | Wire harness, capacitors, glass fuses, toggle aur adapter label | Polarity, marked ratings aur connector halves verify karo. |
| [Photo 15](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.13 PM.jpeg>) | Pink cell holder, 4-pin wheel module aur chhota bench | Cell leads alag insulate karo. Wheel module par silk trace karo. |
| [Photo 16](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.14 PM (1).jpeg>) | Peela DT830D, probes, toggle, passives aur piezo discs | Meter ki sockets aur range dekhne ka reference. |
| [Photo 17](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.14 PM (2).jpeg>) | Chhota breadboard, jumper branches aur sensor ends | Shared 3V3/G groups trace karo. |
| [Photo 18](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.14 PM (3).jpeg>) | Purple ToF breakout aur blue reflective sensor ka side view | Front optics aur wheel-facing optical head alag identify karo. |
| [Photo 19](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.14 PM.jpeg>) | DVM Alpha SMPS box aur multi-pin harness | Adapter plug aur actual unit ki output rating verify karo. |
| [Photo 20](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.15 PM (1).jpeg>) | USB-C wala chhota C3 board, front | GPIO5 aur printed 5V alag points. Rear map §5. |
| [Photo 21](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.15 PM (2).jpeg>) | C3 wali breadboard ke jumper ends | Har cable dono siron se label karo, exact hidden hole trace karo. |
| [Photo 22](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.15 PM.jpeg>) | Kaala motor-driver board ka IC/solder face | Header bridges inspect karo. Pin positions printed face se lo. |
| [Photo 23](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.16 PM (1).jpeg>) | Badi brown perfboard aur chhota bench | Cut/size karne se pehle chassis ka cardboard footprint lo. |
| [Photo 24](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.16 PM (2).jpeg>) | Purane MAIN bench ka overview | Large breadboard, ultrasonic, mic, motion aur connected modules identify karo. |
| [Photo 25](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.16 PM (3).jpeg>) | HC-SR04 ka close-up | VCC/TRIG/ECHO/GND silk aur transducers ka face identify karo. |
| [Photo 26](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.16 PM.jpeg>) | Train, leads, USB cable aur bench | Moving run mein laptop se koi trailing cable nahi jaana chahiye. |
| [Photo 27](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.17 PM (1).jpeg>) | MPU ka label face, ultrasonic, mic aur chhota button | MPU header labels aur button harness dekho. |
| [Photo 28](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.17 PM (2).jpeg>) | CAM ka radio face, 3-pin IR, relay, wired MAIN underside | Camera aur MAIN ki alag PCB pehchano. |
| [Photo 29](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.17 PM.jpeg>) | Red microphone ka close-up | Mic ko wheel sensor samajhkar wire mat badlo. |
| [Photo 30](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.18 PM (1).jpeg>) | MPU breakout component face | Mounting orientation aur axis test ka reference. |
| [Photo 31](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.18 PM (2).jpeg>) | Clear/black LED pair wala IR, toggle, relay, black buzzer | Obstacle card, mute aur sound-output tests ke physical parts. |
| [Photo 32](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.18 PM.jpeg>) | ESP32-CAM ka lens face aur flash LED | Lens ka view aur antenna clearance plan karo. |
| [Photo 33](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.19 PM (1).jpeg>) | Bada MAIN ESP32 USB board, relay aur buzzer | MAIN ke serial port aur breadboard ki side identify karo. |
| [Photo 34](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.19 PM (2).jpeg>) | Old breadboard LED, resistors aur overlapping jumpers | Covered hole ko §4 aur continuity se confirm karo. |
| [Photo 35](<../../Documents/WhatsApp Image 2026-12-03 at 12.31.19 PM.jpeg>) | Relay, switch, buzzer aur MAIN connectors ka reverse angle | COM/NO/NC ka silkscreen actual module par seedha padho. |

**Inventory ko kaise use karna hai.** Track aur remote factory run mein, C3/ToF/wheel module/driver moving train mein, purana MAIN/CAM aur uske sensors station par. Multimeter, breadboard aur jumpers pehle bench ke liye hain. Perfboard, flexible harness, connectors aur insulation fit-test ke baad lagenge. 5V/3A adapter ka box mila hai, output label, plug aur polarity actual unit par padho. Rocker ka teesra pin lamp ya doosra contact ho sakta hai. Uska COM aur switched pair meter se pehchano. Fuses ki current rating end cap par aur electrolytic ki capacitance/voltage/negative stripe body par padho. Ek jaisi body se rating tay nahi hoti. Bare piezo discs aur black buzzer alag parts hain. Purane order mein likhe spare boards ya tools ko installed ya available tabhi gino jab woh tumhare haath mein hon.

## 3. Factory train ko pehchanna

1. Engine ka **front** chimney aur laal cowcatcher wala sira hai. **Rear** cab ki flat deewar hai jahan neeche gol socket hai. Train ki physical left/right hamesha cab se front ki taraf dekhkar bolo. Photo ko ghumane se reference nahi badalta.
2. Silver wagon mein 4 AA/R6 positions ka user record hai. Photo 8–9 ek-ek side dikhati hain. Cells aur dono wagon covers ko alag rakho. Same type aur same state ka available matching set use karo. Primary AA ko charging board par mat lagao. Nominal 6 V sirf chaar 1.5 V series cells ke liye hai. Actual pack aur motor readings §10 mein jayengi.
3. Wagon ka original barrel plug rear socket mein power bhejta hai. Roof switch aur factory remote toy ke original controller se jude hain. Shell mein speaker aur PCB dikhte hain. White plastic part aur kuch red/white leads ka exact kaam photo se tay nahi hota. Original sound/light chalti ho to baseline mein alag note karo.
4. Photo 6 aur 7 mein silver DC motor ke paas white reduction gears aur bahar gold side rods hain. Motor ke do electrical tabs gearbox ke axle se alag cheezein hain. Motor ke tab se factory PCB tak taar trace karne ke baad hi M1/M2 label do. Rear socket poore toy ki supply hai. Uspar driver ka OUT lagane se factory board bhi driver ke output par aa jayega.
5. Sabse pehle engine band, wagon unplug, shell closed rakhkar ek straight aur ek curve par wheel, rod aur coupler ka mechanical baseline dekho. Phir hi add-on ka fit compare hoga.

## 4. Purane MAIN ki wiring — pehla layout aur baad ka L/R layout

### 4.1 Sabse pehle use hua NAYI/PURANI reference

Purane record mein **NAYI** LED wali terminal half aur **PURANI** Echo divider wali half ka naam tha. Slash ke baad hole centre groove se count hota tha. Ye us build ko trace karne ke coordinates hain. December ke handwritten L/R board ko §4.2 se padho.

| Circuit | Pehle record hue endpoint |
|---|---|
| 3.3 V distribution | MAIN 3V3 → NAYI 5/1. MPU VCC → 5/2, IR VCC → 5/3, mic VCC → 5/4 isi half par. |
| 5 V distribution | MAIN VIN → PURANI 50/1. HC VCC → 50/2, relay VCC → 50/3, relay COM → 50/4, CAM 5V → 50/5. |
| Ground | MAIN VIN ke paas wala GND → PURANI 55/1. PURANI 55/4 → 40/2. PURANI 55/5 → NAYI 60/2. NAYI 60/5 → 10/1. |
| MPU, IR, sound | MPU GND direct MAIN ke 3V3 ke paas wale GND par tha. SDA21/SCL22. IR GND NAYI 60/4, OUT32. Sound GND NAYI 10/2, AO34 aur DO14. |
| LED | D25 → NAYI 50/2. 220 Ω NAYI 50/1 → 55/1. LED anode 55/2, cathode 60/1. |
| Ultrasonic | Trig D27, Echo PURANI 10/2. 2.2 kΩ 10/1→20/1, 2.2 kΩ 20/2→30/1, 1 kΩ 30/2→40/1. D26 tap 20/3. HC GND 40/4. |
| Relay transistor | BC547 C/B/E NAYI 20/1, 21/1, 22/1. Relay IN 20/2. E ground 22/2→60/3. 1 kΩ 21/2→25/1, D33→25/2. 10 kΩ 21/3→22/3. |
| Buzzer aur camera | Relay GND PURANI 55/2, buzzer − 55/3, relay NO→buzzer +. NC spare. Purane camera ground route mein NAYI 10/3 bhi milta hai. Latest camera return neeche §4.3 wala hai. |

### 4.2 Handwritten L/R breadboard ki sahi direction

L/R likha hua sira upar rakho. LEFT half par upar se **60 se 1**, RIGHT half par **1 se 60**. Dono taraf beech ki khaai ke paas ka hole H1, bahar ka H5. Ek half ki ek numbered row ke paanch holes electrically common hote hain. L34 aur R27 ek physical level par hote hue bhi alag nets hain. Side ke lambe power rails is design mein use nahi hue. Bada MAIN board bahar rakha tha. Breadboard ulta pada hai to pehle marks padho.

**L/R terminal register.** “·” ka matlab us jagah par is reference mein koi assignment nahi. Photo mein covered hole ya future mein kisi aur ke lagaye wire ko free samajhkar na bharo.

| Row | H1 | H2 | H3 | H4 | H5 |
|---|---|---|---|---|---|
| L60 | MAIN 3V3 | MPU VCC | 3-pin IR VCC | SOUND VCC | · |
| L55 | MAIN GND (VIN ke paas) | MPU GND | IR GND | jumper → L25-H1 | jumper → L45-H1 |
| L50 | MAIN VIN, USB-fed 5V | HC VCC | relay VCC | relay COM | CAM 5V |
| L45 | L55-H5 | relay GND | buzzer − | MAIN D23 button ka GND, latest sketch map | → R20-H2 |
| L35 | BC547 collector | relay IN | · | · | · |
| L34 | BC547 base | 1 kΩ → L30-H1 | 10 kΩ → R27-H4 | · | · |
| L33 | BC547 emitter | → R27-H3 | · | · | · |
| L30 | 1 kΩ se L34-H2 | MAIN D33 | · | · | · |
| L25 | L55-H4 | SOUND GND* | mute toggle COM* | · | · |
| R5 | 2.2 kΩ → R10-H1 | HC Echo | · | · | · |
| R10 | R5-H1 se 2.2 kΩ | 2.2 kΩ → R15-H1 | MAIN D26 | · | · |
| R15 | R10-H2 se 2.2 kΩ | 1 kΩ → R20-H1 | · | · | · |
| R20 | R15-H2 se 1 kΩ | L45-H5 | HC GND | → R27-H1 | · |
| R23 | 220 Ω → R26-H1 | MAIN D25 | · | · | · |
| R26 | R23-H1 se 220 Ω | LED anode + | · | · | · |
| R27 | R20-H4 | LED cathode − | L33-H2 | L34-H3 se 10 kΩ | · |

*Latest MAIN sketch ke wiring comment mein L25-H2 sound GND, L25-H3 toggle COM aur L45-H4 MAIN button ground likhe hain. December photo mein ye holes taaron ke neeche hain. Power hataakar meter se actual build match karo. Agar same connected row mein doosra hole istemal hua hai to usse actual record mein likho. Har hole mein ek lead. Resistor across rows lagta hai. Ek hi connected row mein dono legs dalne se resistor bypass ho jata hai.*

### 4.3 MAIN par module ke seedhe signal wires

| Printed part | Supply aur return | Signal ka doosra end | Kaam verify kaise hua ya hoga |
|---|---|---|---|
| Blue MPU, PCB par MPU-6050 | L60-H2 / L55-H2 | SDA→D21, SCL→D22. XDA, XCL, AD0, INT spare | Is unit ki identity check ke baad code MPU6500 handle karta hai. Boot par flat/still. Tilt par axis values badlein. Temperature chip ka hai. |
| HC-SR04, do silver cylinders | L50-H2 / R20-H3 | TRIG→D27, ECHO→R5-H2, divider ke baad R10-H3→D26 | 5V Echo ka divider tap nominal 2.96 V. Tap aur GND continuity power-off mein trace karo. Kitaab near/far par distance badle. |
| Original 3-pin obstacle IR | L60-H3 / L55-H3 | OUT→D32 | White card paas/door karne par raw HIGH/LOW dekho. Pehle yellow VCC, green ground aur red signal ka color reference bhi mila tha. Har end par silk label padho. |
| Red mic module | L60-H4 / L25 ground | AO→D34, DO→D14 | Quiet baseline ke baad clap event/LED dekho. AO raw samples aur DO digital threshold alag cheezein hain. |
| Bahar ka LED | D25 se R23 ke through 220 Ω, LED+ R26-H2, LED− R27-H2 | Board par photos 24, 34 | LED flat-edge se cathode pehchano. Test command par actual light dekho. |
| Blue single relay module + black buzzer | Relay L50-H3/L45-H2. COM L50-H4, NO→buzzer +, buzzer − L45-H3 | D33→1 kΩ→BC547 base. 10 kΩ base→ground. Collector→IN, emitter→ground. NC khaali. | Transistor ke apne part marking se C/B/E pehchano. Click aur actual awaaz alag note karo. Ye circuit warning buzzer chalata hai. |
| Mute toggle | COM→L25 GND | Ek outer contact→D13, doosra outer spare | INPUT_PULLUP. GND se close = MUTED. Obstacle LED/status mute par bhi chale. |
| MAIN ka red momentary button | Ek pair→common GND | Doosra→D23, INPUT_PULLUP | Press par LOW aur dashboard par event count ek badhe. Purana C3 wagon button doosre board ke GPIO4 par tha. |
| ESP32-CAM normal run | CAM printed 5V→L50-H5. 5V aur IO12 ke beech printed GND→MAIN ke 3V3 ke paas printed **GND** direct | Data Wi-Fi par. IO0, U0R, U0T normal run mein free | Brownout/stream ki purani dikkat mein direct GND se farq pada tha. Camera ko MAIN ke 3V3 pin se power dene wali koi line is map mein nahi hai. |

**Pehle jo badla tha.** Purana L55-H4 sound return ab L25 ka jumper hai. Camera ground ka purana L45-H4 return ab direct MAIN tak jata hai. Ek revision mein 4-pin reflective IR aur MAIN D35/AO try/propose hua tha. MAIN V5 original 3-pin OUT32 use karta hai. Naye C3 ka wheel sensor DO3/AO1 hai. Isi liye 4-pin sensor ke liye teen alag historical instructions ek hi waqt par apply nahi hoti. [Purana layout](../PROJECT-KAVACH/hardware/kavach_live_dashboard/WIRING_RESTORE_HINGLISH.md) · [L/R map](../PROJECT-KAVACH/outputs/wiring-lr/KAVACH_LR_WIRING_HINGLISH.md) · [Latest MAIN additions](../PROJECT-KAVACH/hardware/kavach_all_sensors_usb/README_HINGLISH.md)

**MAIN V5 ka bench behaviour.** 3-pin IR lagbhag 40 ms stable LOW ya ultrasonic ≤20 cm se obstacle alert. HC ka active alert distance 25 cm se upar jaane par release hota hai. No Echo ko UNKNOWN rakho. Sound ke 20 quiet windows learn hone do. Clap par kareeb 200 ms LED pulse, buzzer sirf obstacle branch par. Buzzer on rehne ke dauran aur switch-off ke baad 400 ms tak mic feedback suppress hota hai. Serial 115200 par C quiet calibration aur T kareeb 500 ms output test hai. Test pehle unmuted aur phir mute toggle ke saath karo. Ye MAIN ke warning thresholds hain. Moving train ki stop distance §15 mein alag se niklegi. [MAIN sketch](../PROJECT-KAVACH/hardware/kavach_all_sensors_usb/kavach_all_sensors_usb.ino)

## 5. Naya C3 bench aur motor-driver ki real wiring

**C3 ka board kaise pakdo.** HW-466AB / ESP32-C3 SuperMini ka USB-C socket upar aur **rear printed labels** tumhari taraf hon. Recorded board par baayi column upar se 5V, G, 3.3, 4, 3, 2, 1, 0 hai. Daayi column 5, 6, 7, 8, 9, 10, 20, 21 hai. Front chip/buttons wali side pe ye mirror ho jayega. Board ki actual printing se do endpoints milne par hi wire lagao. Purani order list mein Waveshare C3-Zero ka naam tha. Is bench par SuperMini ki printing apply hoti hai. MAIN ka D25 aur C3 ka GPIO5 do alag controllers par hain.

| Chhote bench par wire | C3 end | Module end | Status aur pehchaan |
|---|---|---|---|
| Shared sensor positive | Printed 3.3 / 3V3 | Purple ToF VIN aur TCRT VCC, do separate leads | Dono tested 3.3 V branch par. Rail ko sensor ke GND se naapna. |
| Shared sensor ground | G | VL53L0X GND, TCRT GND | Common sensor return. Ek purane bench example mein row 10 G aur 15 3V3 the. Photo 21 mein exact holes covered hain. |
| ToF data/clock | 6 / 7 | SDA / SCL respectively | I²C 100 kHz, sensor address 0x29. Extra interrupt/XSHUT lead baseline mein use nahi hui. |
| Wheel digital/analog | 3 / 1 | TCRT5000 HW-870 DO / AO | DO marker edges ke liye, AO calibration ke liye. Dono 3.3 V supply ke saath. Agar header ulta dikh raha hai, board par VCC/GND/DO/AO padho. |
| Wagon button | 4, input pull-up | Momentary button ka ek end, doosra G | Pichhle button sketch mein kaam kiya. Naye local sensor sketch mein button handler nahi hai. Final C3 mein dubara merge hoga. |
| Motor control A | Printed GPIO5 | DRV8833 IN1 | Continuity user-confirmed, ye **GPIO5** hai. 5V power pad doosri column mein hai. |
| Motor control B | GPIO10 | DRV8833 IN2 | Continuity user-confirmed. Ek motor channel ke dono control inputs chahiye. |
| Driver logic reference | G ya uska same breadboard ground group | Driver printed GND | Continuity user-confirmed. Future motor current ka return seedha battery par jayega. |
| Motor power aur outputs | Abhi C3 se koi positive wire nahi | DRV VCC/VM, OUT1, OUT2 | Pichhla verified step sirf control wires tha. Ye teen power connections §12 ke gates ke baad lagenge. |

**DRV ki direction.** Printed label face dekho, J1 upar aur DRV8833 text neeche. Baayi column top to bottom IN4, IN3, GND, VCC, IN2, IN1. Daayi column mein OUT1–OUT4 ke paas upar/neeche ke labels photo mein adhure hain. EEP/ULT jaise dikhne wale text ko poora padhkar board circuit se match karna hai. J1 par solder bridge banane ka koi confirmed instruction nahi hai. Photo 22 opposite IC face hai. OUT3/OUT4 aur unke inputs doosre motor channel ke liye hain. [Pichhla control-wire reference](output/DRV8833-02-control-wires.png) · [Pichhle meter checks](output/DRV8833-03-beep-tests.png)

**Chhoti breadboard ke pehle diye gaye exact holes.** Photos 17/21 mein har wire ka metal endpoint nazar nahi aata. Saved instructions mein A–E half par yeh distribution tha. Working wires ko nikaalne se pehle meter se is plan ke against actual hole likho.

| Group | A | B | C | D/E ka use |
|---|---|---|---|---|
| 10, common GND | A10 → C3 G | B10 → purple GND | C10 → wheel GND | Driver GND ko isi connected group ke free hole mein jagah mil sakti hai. Actual ___ |
| 15, sensor 3V3 | A15 → C3 3.3 | B15 → purple VIN | C15 → wheel VCC | Baaki spare. Driver ka motor VCC is group par nahi lagta. |

Front view se kaam kar rahe ho to **USB-C neeche, laal C3 upar, buttons tumhari taraf** rakho. Is orientation mein SDA6 right par neeche se doosri aur SCL7 teesri pin thi. Wheel DO3 left par upar se chauthi aur AO1 doosri pin thi. Bare board ko ghumane se pehle har pad ka printed number cross-check karo. [C3 wheel sensor ka pichhla guide](output/C3-TCRT5000-wiring.png)

**Code aur hardware ki alag history.**

| Software | Abhi kis baat ka reference hai |
|---|---|
| MAIN all-sensors V5 | GPIO map, 3-pin IR + HC warning, MPU, mic, buttons, camera health aur MAIN telemetry. Saved version mein 120 recent packets RAM mein hain. Reboot par RAM saaf hoti hai. Purane live run ke baad updated backfill build compile hua tha. Installed version ko boot output/API se verify karo. [MAIN](../PROJECT-KAVACH/hardware/kavach_all_sensors_usb/kavach_all_sensors_usb.ino) |
| CAM V3 / QVGA | Hotspot KAVACH-CAM-TEST, camera health aur video. Purana guide do Wi-Fi clients bolta tha. Saved camera source softAP mein four clients set karta hai. Final demo ko CAM ke alawa MAIN, C3 aur laptop teen concurrent stations chahiye. [Camera](../PROJECT-KAVACH/hardware/kavach_camera_test/kavach_camera_test.ino) |
| Purana wagon-button / ToF Wi-Fi bench | Button debounce/journal aur read-only /api/wagon-button. Purane combined Wi-Fi test mein /api/tof bhi hai aur alag VL53 library hai. In routes ko future merge mein reuse karo. [Button](../PROJECT-KAVACH/hardware/kavach_c3_wagon_button/kavach_c3_wagon_button.ino) · [Wi-Fi ToF bench](../PROJECT-KAVACH/hardware/kavach_c3_vl53l0x_test/kavach_c3_vl53l0x_test.ino) |
| Naya local C3 sensor bench | Adafruit_VL53L0X, Wire, bus recovery, retry 1500 ms, RangeStatus check, DO3/AO1 serial output aur loop ke aakhir mein 200 ms delay. Isse dono sensors ka COM7 record mila. PWM, website drive aur wheel counter future kaam hain. [Actual local sketch](VL53L0X_Distance/VL53L0X_Distance.ino) |
| Laptop recorder aur simulator | MAIN readings, wagon button aur camera ko existing software read karta hai. Simulator ka animated speed/stop demo available tha. Real train ko command pahunchane ke liye C3 receiver aur real-hardware page ka command path §13 mein banana hai. [Recorder](../PROJECT-KAVACH/scripts/hardware_recorder.py) · [Live page](../PROJECT-KAVACH/frontend/src/pages/hardware-live.html) |

## 6. Kitna complete hai aur kis cheez ko “final” manenge

Neeche 12 deliverables ka count hai. Har row ko ek baar gina hai. **4 milestones ka historical evidence hai, 2 adhoore hain, 6 ka final hardware pass baaki hai.** Ye count effort ya completion-time ka percentage nahi batata.

| # | Deliverable | 3 December ka status | Poora hone ki nishani |
|---|---|---|---|
| 1 | Original train, wagon aur track | User-confirmed | Original power se ek chakkar ho chuka hai. |
| 2 | MAIN sensor aur warning bench | Pichhla run recorded | Physical inputs ki readings aur output tests ka record. |
| 3 | CAM + MAIN + laptop recorder | Pichhla run recorded | Live camera aur badalti MAIN reading saath dekhi gayi. |
| 4 | C3 par ToF aur TCRT raw read | Pichhla run recorded | Dono readings ek serial session mein. |
| 5 | Wheel feedback | Adhoora | Marked wheel par ten rotations, known pulse count, loaded speed aur stale detection. |
| 6 | DRV8833 branch | Adhoora | 3 logic wires tested. VM, wake, motor tabs aur electrically isolated actual drive baaki. |
| 7 | Untethered C3 logic power | Pending | Onboard source, lowest usable charge aur motor starts par stable C3. |
| 8 | Forward obstacle decision | Pending | Final optic position par calibrated usable range aur measured stop reserve. |
| 9 | Wireless operator controls | Pending | ARM, START, speed +/−, STOP ka command ID, acknowledgement, timeout local stop. |
| 10 | Complete physical mounting | Pending | Closed shell, service access, free coupler, tightest curves par clearance. |
| 11 | Fault tests | Pending | Button, sensor failure, Wi-Fi/heartbeat loss, reset aur reconnect par safe state. |
| 12 | Demonstration record | Pending | §17 ki combined run sheet, live data, video aur obstacle ke pehle measured gap. |

# Hissa 2 — Aaj se final track demo tak

## 7. Abhi ka trackside test — original train aur purana dashboard

1. Track ko flat rakho. Engine OFF. Silver wagon mechanically couple karke uska original gol plug rear socket mein seat karo. Open chassis ke saath motor run mat karo. Original working train ke liye new driver VCC aur OUT wires disconnected rakho.
2. MAIN aur camera ki existing wiring §4 se match karo. MAIN ko uske known working USB cable se power do. CAM ko uski existing 5 V/ground pair se power mile. Ek board par USB aur external positive supply saath lagane se backfeed ho sakta hai. MPU ko boot waqt flat rakho.
3. Laptop ko KAVACH-CAM-TEST Wi-Fi se jodo, Windows “No internet” dikhaye to local connection rakho. [Start Live Hardware.cmd](<../PROJECT-KAVACH/outputs/KAVACH-3D/Start Live Hardware.cmd>) chalao. Browser mein [live hardware dashboard](http://127.0.0.1:8765/pages/hardware-live.html) kholo. 127.0.0.1 **isi laptop** ka recorder hai. Pichhla MAIN IP 192.168.4.2 tha. Actual MAIN IP serial output se lo. Camera [health](http://192.168.4.1/health) aur [stream](http://192.168.4.1:81/stream) ko alag check kar sakte ho.
4. HC-SR04 ko track ke bahar seedhi side view par rakho. Transducers rolling stock ke sweep se bahar, train ki body ki height par hon. Kitaab ko sensor face se 10 cm, phir 40 cm par rakho. Readout badle tab electronics baseline ready hai. Empty track mein echo missing ho sakta hai. UNKNOWN ko jaisa hai waisa likho.
5. Engine chalao. Pehle ek pass, fir teen passes. Empty/occupied distance, packet time, camera mein crossing aur LED likho. Tez pass recorder ke do samples ke beech chhoot sakta hai. Tab engine ko sensor ke saamne **khada** karke compare karo, phir slower pass lo. Trackside HC side clearance naapta hai. Uski reading engine ki aage wali stop distance ke barabar nahi hoti.
6. Engine ka OFF switch karke wheels dekho. Rukne ka result likho. Dobara chalu karne par remote kis state mein hai woh bhi alag likho. Original lap aur sensors ko ek hi run mein dikhane ka ye pehla repeatable demo hai.

| Run | Empty track cm/UNKNOWN | Engine saamne cm | Time/packet ID | Video mein pass? | Roof OFF se wheels ruke? |
|---|---|---|---|---|---|
| 1 | ___ | ___ | ___ | ___ | ___ |
| 2 | ___ | ___ | ___ | ___ | ___ |
| 3 | ___ | ___ | ___ | ___ | ___ |

**Baaki purane sensors ka quick check.** IR ke clear/black elements ke saamne card lao aur hatao. Dashboard raw state aur physical LED likho. MPU ko stationary bench par halka tilt karke wapas flat rakho. Mic ke paas ek clap karo. Toggle open aur closed dono mein obstacle repeat karo. MAIN button ko daba ke do second hold aur release karo, count ek hi badhna chahiye. Camera mein haath hilakar frame live confirm karo. Motor ke saath ye tests shuru karne se pehle inka ek stationary reference mil jayega.

## 8. C3 sensor bench ko calibrate karo

1. Battery wagon aur motor abhi alag rakho. C3 ko uske tested USB-C data cable se power do. Arduino Serial Monitor 115200. Purana COM7 ek reference hai, current port ko cable nikaal/lagakar identify karo. Agar existing serial output aata hai to upload ki zaroorat nahi.
2. Purple VL53L0X ko fixed height par, optical window sidhi aur khuli rakho. Ruler ka zero optical face par rakho. Matte wide card 5, 8, 10, 12, 15, 20 cm par lagao. Har distance par kam se kam 10 samples lo, valid count, min/max, aur RangeStatus likho. Dark target, room light aur final shell ke saath repeat karo. Optical opening mein clear tape/glue bhi false return bana sakte hain.
3. Pichhle tests mein lagbhag 12 cm ko usable bataya gaya, ek screen par ~12.9 cm tha. Ek earlier run mein actual 10 cm par 4.1–4.9 cm aur 20 cm par Signal Fail bhi mila tha. Ek recovered COM7 session mein 10.0, 9.8, 9.8, 9.7, 10.2 cm aaye. Dono sensors wale ek aur check mein 9.5 cm, wheel DO 1 aur AO kareeb 3700 the. Nayi calibration se pata chalega kaun si surface, mounting aur light par kitni door se bharosa kar sakte ho. I²C ACK at 0x29 milna aur valid distance milna alag checks hain. [ST sensor reference](https://www.st.com/en/imaging-and-photonics-solutions/vl53l0x.html)
4. Blue TCRT5000 ka optical face **wheel side** ki taraf. Pehle white aur matte dark surface ko ek hi gap, lagbhag 2–3 mm par rakho. Har surface ke 20 AO readings, DO state aur ambient light likho. Trim pot dheere ghumao jab tak DO dono surfaces par consistently alag ho. AO dono par 4095 rahe to supply, AO→1, surface, gap, angle aur ambient light check karo. Pot digital threshold badalta hai. AO response module circuit par depend karta hai. [Vishay TCRT5000](https://www.vishay.com/docs/83760/tcrt5000.pdf)
5. Wheel side par **ek** narrow high-contrast sector aur baaki circle opposite contrast rakho. Existing decorative white spokes ya glossy rim bhi pulses de sakte hain. Marker ki strip tyre ke running surface, axle, screw aur gold rod se door rakho. Sensor head chassis par reversibly pakdo. Manually roll the chassis, gears ko force mat karo. Wahi ek edge count karo jo har mark par ek baar aati hai.
6. Marker ko reference point par laao. 10 poore wheel turns ghumao. Single marker aur single selected edge par 10 counts milne chahiye. Do baar dono runs mein gino. Agar 20 counts aaye to firmware dono edges count kar raha ho sakta hai. Agar 8/12 aaye to marker, wobble, gaps aur electronics check karo. Hand-turn test ke liye ek temporary edge-count diagnostic §13 se use karo. 200 ms serial sampler tez pulse miss kar sakta hai.

| Calibration log | Position / gap | Surface / light | Valid / total | Min–max ya AO/DO | Decision |
|---|---|---|---|---|---|
| ToF | ___ cm | ___ | ___ / 10 | ___ mm, status ___ | usable / reject |
| Wheel | ___ mm | white | ___ / 20 | AO ___–___, DO ___ | ___ |
| Wheel | same gap | dark | ___ / 20 | AO ___–___, DO ___ | ___ |
| Wheel manual | 10 turns × 2 | marker count ___ | ___ / ___ edges | pulses/rev ___ | pass / adjust |

## 9. Pehle dry-fit — motor chalu kiye bina

| Kahan | Kya rakho | Sahi position ka physical test |
|---|---|---|
| Engine nose | Purple ToF, opening se seedha aage, track ke beech ki taraf | Straight ruler/vertical card rail centreline par rakho. Shell on/off mein same distance; cowcatcher, boiler ya track ka self-reflection clear karo. Sensor face se frontmost bumper tak offset mm likho. |
| Wheel side | TCRT on fixed chassis, marker wheel par | Ek full rotation aur axle side-play ki dono limits par minimum gap dekho. Wheel, tyre, linkage aur sensor ka contact zero. |
| Chassis/cab mein jagah mile to | DRV motor ke paas, insulated mounting surface par, board ke neeche bare metal se gap | Original screw bosses, cable exit, gear cover aur roof switch access khula. IC ke upar glue mat lagao. |
| Engine/cab ya available wagon space | C3 aur 3.3 V sensors ko paas rakho, antenna ke saamne metal battery/PCB ki deewar se distance | USB access mile, short I²C wiring ho, cover bina pressure band ho. Silver wagon battery holder aur connector pehle se jagah lete hain. Bottom/top cover ke andar L×W×H ruler se likho. |
| Track ke bahar | Bada MAIN, CAM, mic, MPU, HC, original IR, alarm LED/buzzer | Fixed station ko bench wali known supply do. Camera mein test zone aur stop line dono dikhein. Station MPU station ka motion batayega. |
| Agar MAIN/MPU/CAM ko chalti train par dikhana project ki demand ho | Electronics coach mein original MAIN block aur direct CAM ground ka alternate fit | Onboard supply ko **poore** MAIN+CAM+relay+C3 load par qualify karo. MPU rigid aur axis arrow forward rakho. Har sensor ki placement aur run tests repeat karo. Station mode mein measured motion ko train motion label mat karo. |

Card/paper se board footprints banao, ruler se minimum clearance note karo. Chassis ko haath se tightest curve aur joint par dono taraf roll karo. Do gaadiyon ke beech wires ki chhoti U-shaped service loop rakho, itni ki coupler poora swing kare aur loop rails tak na latke. Cable ke dono ends ko body par support do. Connector par pin number aur function ke tags lagao. Photo 19 wale connector ko mating faces se dekho, dono halves mirror hote hain. Pin pairs ko power-off continuity se map karo. Yahan tak temporary holding kaafi hai.


## 10. Motor power se pehle meter par kya naapna hai

**DT830D setup.** Black lead COM. Voltage/resistance ke liye red lead VΩmA. DC voltage ke liye V⎓ 20 range. Beep/Ω sirf completely unpowered circuit par, charged capacitors discharge hone ke baad. Meter current mode ko pack ke plus/minus ke across lagana short circuit banata hai. Pack ke cramped barrel ke andar ek saath dono bare probe tips na ghusao. Access kam ho to power-off mein matching socket/harness ke exposed insulated ends ko identify karo aur unhi accessible ends par voltage lo.

1. **Polarity.** Wagon unplug. Cells nikalkar plug outer aur centre ka kaunsa accessible wire se contact hai continuity se alag-alag trace karo. Tab cells daalo. Ek probe pakke insulated test point par rakhkar doosre point ko touch karo. Display positive ho to red probe wala point positive hai. Negative sign par labels ulte honge. “Centre +” tabhi likho jab measurement mile.
2. **Voltage.** Pack open-circuit V likho. Original circuit fully assembled aur secured ho to normal forward run ke waqt **accessible, fixed test points** par voltage droop note karo. Agar original motor ke across original drive voltage safely measure ho sakta hai to woh bhi likho. PWM par handheld meter average dikha sakta hai. Pack voltage se motor ka rated voltage svatah tay nahi hota.
3. **Motor pair.** Pack aur USB disconnect. Motor ki dono tabs se taar ko factory PCB ke exact connector/pad tak follow karo. M1/M2 aur original pad labels ke dono ends par tape tag lagao. Photo 3/4 mein red taar kai alag loads ke hain. Trace ka photo/notes banao. Reversible connector mile to wahi alag karo. Solder joints hi hon to pehle clear original mapping aur assembly restore karne ka tareeka likho. Untagged harness kaatkar pair dhoondhna avoid karo.
4. **Dono original outputs isolate karo.** Factory driver ke dono motor leads unplug/desolder karke individually insulate karo. Loose original ends ek doosre se aur motor tabs se alag rahen. Motor side aur factory side ko alag connector tags do. Printed motor marking ho to note karo. M1–M2 par winding ki finite resistance expected hai. Motor ki winding ke through indirect beep aa sakta hai, isliye physically separated conductors dekhna bhi zaroori hai.
5. **Driver ki capacity decide karo.** Motor datasheet/marking ya reliable rating mile to nominal, start aur stall current ko motor voltage par dekho. Agar marking missing hai to disconnected cold motor ko Ω range mein naapkar risk screen karo. Pehle probes short karke lead resistance likho. Several stationary rotor positions par M1/M2 resistance lo, gear ko force kiye bina. Sabse chhoti stable reading se lead resistance subtract karo. Rough cold-start estimate = highest intended motor V / corrected minimum Ω. Tiny resistance, brush contact, meter resolution aur source sag se error bada ho sakta hai. Inconclusive measurement ko motor approval mat banao. Energized wheel pakadkar stall test mat karo.
6. Board IC/package, board thermal design aur current-sense configuration identify karo. DRV8833 IC ka VM 2.7–10.8 V hai. TI ke 5 V example mein PW package 0.5 A RMS, PWP/RTY 1.5 A RMS aur 2 A peak hai. Actual breakout, copper aur cooling lower limit de sakte hain. Startup/short-duration limit aur loaded continuous current dono mein margin chahiye. IC ke shutdown ya fuse se unknown motor compatibility prove nahi hoti. Current ka reliable test chahiye to suitable rated/fused meter **series** mein, wheels supported, trained help ke saath karo. Meter rating/range uncertain ho to factory demo path use karo. [TI DRV8833 datasheet, sections 6–10](https://www.ti.com/lit/ds/symlink/drv8833.pdf)
7. **Fuse aur stop switch.** Available glass fuse par current/time marking aur holder rating padho. Fuse plus wire mein pack ke paas aayega, rated DC switch uske baad. Switch ki DC motor load rating, wire aur connector capacity verify karo. Fuse motor ke normal start ko tolerate kare aur circuit ki sabse chhoti safe wire/connector rating ko protect kare. Achhi reading na mile to random fuse ya foil se bypass karna sahi test nahi hoga.

| Measurement | Actual record | Kab aage badhein |
|---|---|---|
| Cell type/count, pack no-load, usable minimum under load | ___ / ___ / ___ V | Polarity aur rails known |
| Plug centre / outer aur harness mein wire IDs | centre ___, outer ___, pin 1 ___, pin 2 ___ | Dono ends par same tags |
| Original motor marking/drive, M1/M2 PCB pads | ___ | Motor pair physically isolated aur restorable |
| Leads Ω, min motor Ω, estimated startup/known stall aur running A | ___ | Meter uncertainty include karke documented driver margin |
| Driver IC/package, effective continuous/peak conditions | ___ | Board aur motor constraints overlap |
| Fuse, switch, wiring, cut-off reachability | ___ | New motor branch switch se sach mein disconnect hoti hai |

## 11. Existing kit se power ka faisla

**Station pehle.** MAIN/CAM ke liye wahi tested 5 V USB source aur cable rakho. Pictured enclosed 5V/3A SMPS ko tab use karo jab actual low-voltage output aur connector polarity/fit verify ho. SMPS ka mains enclosure kholne ki zaroorat nahi. Bench C3 ke liye alag USB-C data cable. Motor ki energy uske qualified AA pack se. Station aur moving train ke beech data Wi-Fi par jata hai, station se ground ya power ki trailing wire nahi chahiye.

| Candidate | Decide kaise karna hai |
|---|---|
| Pehle se available regulated portable USB 5 V source | Agar ghar mein sach mein hai aur wagon mein secure fit hai, C3 ke USB-C par test karo. Pehle load par sleep/restart aur motor starts check karo. Is item ko photos se confirmed stock nahi gina. |
| AA pack + pictured adjustable converter | IC marking aur actual board topology padho. Pura measured AA range, startup droop, dropout aur desired 5 V load us board ki operating range mein ho. Sirf boost topology fresh ~6 V pack ko regulate karke 5 V neeche nahi la sakti. Buck ki input minimum/dropout aur depleted pack bhi check karo. |
| Pink 18650 holder + suitable converter | Single Li-ion cell par sirf tab jab actual cell/pack protection, polarity, allowed discharge current aur **poore cell voltage range** ke liye 5 V regulated boost verified ho. Pictured XL6009 ki datasheet minimum input 5 V hai. Ek 1S cell se us board ko qualified 5 V supply mat gino. Doosre inductor board ka IC aur circuit read karo. [XL6009 manufacturer datasheet](https://www.mouser.com/catalog/specsheets/DFRobot_03312022_DF00123_DC_DC_Converter_XL60091_DataSheet.pdf) |
| USB-C charger-type blue board, B+/B− aur OUT+/OUT− ho sakte hain | Actual charger/protection IC, cell type aur charging current cell spec se match karo. OUT ka voltage cell voltage ho sakta hai. Ye C3 ki regulated USB supply ki jagah nahi leta. Lithium charging ko moving demo se alag rakho. Cell holder mein lagate waqt loose red/black leads individually insulate hon. |
| Pictured converters mein suitable onboard supply prove na ho | Original AA remote train + trackside MAIN/CAM live demo feasible hai. C3+ToF+wheel+driver logic ko USB-powered **stationary stand** par dikhao. Is configuration ko log mein “remote train + bench controller” likho. Moving train ko laptop/SMPS se leash karke lap mat chalao. |

**Converter qualify karne ki sequence, sirf shortlisted board ke liye.**

1. Power off. IC ID, IN+, IN−, OUT+, OUT−, switch aur fuse ka sketch notebook mein banao. IN aur OUT ulte lagane se board damage ho sakta hai. Available cell ke terminals par iron/heat mat lagao, holder use karo. USB disconnected rakho.
2. C3, sensors aur motor unplug. Rated source ko switched/fused input par do. Meter black OUT−, red OUT+. 5 V output wale route mein trimmer chhote increments mein set karo. Agar output input ko follow karta hai ya limit cross karta hai, ESP board abhi alag rahe.
3. Supply off karke actual rated resistor ho to chhota dummy load lagao. Udaharan 220 Ω, kam se kam ¼ W, 5 V par lagbhag 23 mA aur 0.11 W. Ye basic polarity/regulation test hai. Wi-Fi peak load ka test C3 ke saath alag hoga.
4. Qualified nominal 5.0 V ko board ke documented external **5V** input aur G par, ya verified USB power path par do. USB port aur 5V pin ki board-specific power-path wiring pehle identify karo. Sensor VCCs C3 ke regulated 3.3 V pin se aayengi. GPIO, 3.3 pin aur unverified VIN par raw AA/18650 voltage dena board damage kar sakta hai.
5. C3+ToF+TCRT chalao, Wi-Fi join aur telemetry on karo. 5 V input aur sensor 3.3 V ko actual board par measure karo. Test chosen supply ke usable high aur low endpoint par repeat karo. Phir motor starts aur final electronics load ke saath resets, bad data, rail sag aur hot wiring dekho. Multimeter fast spikes miss kar sakta hai. Boot ID change hona ya sensor reset hona bhi failure hai.
6. Onboard motor pack minus aur DRV GND seedha low-resistance return hon. C3 G ko driver G se ek logic reference do. Do independent supply ke positives aapas mein na jodo. USB par programming karte waqt onboard logic positive physically disconnect karo aur motor branch OFF rakho. Stock effects rakhne hain to unki original supply aur isolated motor outputs ko alag verify karo. Confirm na ho to effects PCB unpowered rakho.

## 12. DRV8833 ko motor se jodne ki exact order

**Ye proposed final wiring hai.** §10 ke motor/current/fuse gates aur §11 ki power checks pass hone chahiye. Pahle §13 ka firmware driver VM OFF aur motor disconnected ke saath test karo. Agar original PCB se isolated pair ya motor compatibility verify nahi hui to OUT1/OUT2 khaali rahenge.

| Wire ID | From | To | Kaise route aur check karo |
|---|---|---|---|
| P1 | Verified AA positive | Fuse holder → reachable DC switch → DRV VCC/VM | Pack ke paas fuse aur switch. Pack absent mein switch continuity on/off. VM par correct polarity with motor unplugged. |
| P2 | Verified AA negative | DRV GND | Motor load ka short direct return. Breadboard/Dupont ke through motor current na le jao. |
| G1 | C3 G | DRV GND, wahi reference | Existing user-tested connection. Isko motor ka akela return banane se C3 wiring mein current aayega. |
| A1, A2 | C3 GPIO5, GPIO10 | IN1, IN2 respectively | Existing continuity. Boot/reset default OFF ke liye har input se GND tak alag verified 10 kΩ pulldown if needed, outputs low aur no reset twitch test zaroor. |
| M1, M2 | DRV OUT1, OUT2 | Identified isolated motor tab M1, M2 respectively | Do flexible motor wires saath route karo. Dono motor wires factory board se electrically separate. Dono mein se koi motor output ground nahi hai. |
| Logic 5V/G | Qualified logic source | C3 documented 5V input/G **ya** regulated USB | Ek positive supply path per board. ToF aur TCRT ko §5 wali 3.3 V distribution se chalao. |
| Driver wake/fault | Board ke confirmed nSLEEP/nFAULT arrangement | Board-specific | Agar wake strapped hai to as-built record karo. Unstrapped confirmed nSLEEP ko sirf documented logic level/pull-up aur defined reset state se enable karo. nFAULT agar use ho to verified open-drain output, 3.3 V pull-up aur free input chahiye. Unknown pad ko battery + mat do. |
| Local bypass | Driver VM aur GND | Board ke paas carrier/datasheet ke mutabik | Onboard ceramic/bulk check karo. Extra suitable voltage-rated bulk lagao to + VM, striped − GND. Long leads/supply bounce ho to shorten and retest. Output pair par polar electrolytic mat lagao. |

**Bring-up ki order.** (1) Pack out, USB out, meter se power nets par accidental hard short aur adjacent solder bridges check karo. (2) C3 only boot karo, A1/A2 idle LOW aur STOP latch log confirm karo. (3) Driver VM on, motor unplugged. Wake arrangement confirm, idle par output pair drive nahin kare. (4) VM off aur ESP off. M1/M2 lagao. Engine ko stable stand par rakho jahan driven wheels free hon, ground contact na ho. (5) Logic boot, manual STOP, phir motor VM on. Wheel still rehna chahiye. (6) Test firmware mein explicitly armed **short, self-ending** low-duty pulse do. Wheel na chale to output OFF karo. Gear jam, sleep aur undervoltage check karo. Larazti/blocked motor ko continuously power dene se heating hogi. (7) Forward galat ho to power off karke M1/M2 swap aur label update. (8) Physical switch se motor power cut aur restart-after-reset verify karo. Iske baad hi track test.

**Driver truth table.** IN1/IN2 = 00 par coast, PWM/0 par forward torque, 0/PWM par opposite direction, 11 par short brake. Shuruat mein coast stop ko measure karo. Short brake tabhi enable karo jab actual current, heat aur stopping distance par alag qualification ho. Physical switch OFF ke baad train coast kar sakti hai. New supply branch engine roof switch ko bypass kar sakti hai, isliye new branch par reachable hard cut-off ka actual wheel test zaroor karo. [TI control table](https://www.ti.com/lit/ds/symlink/drv8833.pdf)


## 13. Firmware aur laptop software kis order mein banana hai

Software ke neeche wale naye endpoints aur state names **implementation design** hain. Is plan ki delivery mein board par firmware upload, motor movement ya file ke bahar software changes nahi kiye gaye hain.

### 13.1 Pehle working software ko reproduce karo

Is laptop ke Arduino15 packages mein ESP32 core **3.3.12** mila. MAIN source mein MPU9250_WE **1.2.17** (MPU6500_WE class) ka record hai. Actual IDE mein selected core/library aur physical target board check karke build record mein likho.

1. Teen alag labels rakho: MAIN ESP32 Dev Module, CAM ka installed model/profile, aur C3 ESP32C3 Dev Module. Ek-ek USB board connect karke board, COM, USB CDC setting, core version, libraries aur boot banner likho. C3 ke liye pichhle setup mein USB CDC On Boot enabled aur Serial 115200 tha. Sahi port ka check disconnect/reconnect se karo.
2. Original .ino aur saath ke .h files ko known-good baseline rakho. Future ka alag sketch folder, jaise kavach_train_c3, banao. Working C3 sensor sketch ko usme base ki tarah lo. Adafruit_VL53L0X aur uski dependencies wahi rakho jo baseline build mein hain. Purane Wi-Fi sketch ka button/journal code port karo. Do alag VL53 libraries ke setup aur range-status meanings mix karne se pehle ek driver select karo.
3. Installed Arduino ESP32 core version ke API se compile karo. C3 target aur MAIN target alag build hon. Pehle build/verify, phir sirf selected C3 par upload. Motor VM OFF aur MOTOR OUT disconnected rakho. CAM/MAIN ko tabhi update karna jab koi required feature installed test mein missing ho. CAM ko reflash karna pade to existing board-specific [upload guide](../PROJECT-KAVACH/hardware/kavach_camera_test/UPLOAD_V3_HINGLISH.md) use karo.
4. C3 sensor-only, button-only, Wi-Fi-only aur dono sensors + Wi-Fi integrated run ke boot ID aur sample log rakho. Har nayi feature ke baad pichhle sensor ko dobara check karo. Known-good local sensor sketch par rollback se raw readings phir aani chahiye.

### 13.2 C3 ki input, output aur local control ki zimmedari

| Kaam | Likhne ki detail | Driver disconnected rakhkar pass test |
|---|---|---|
| Pin init | GPIO5 aur 10 LOW output sabse pehle. GPIO4 INPUT_PULLUP. Wheel DO3 input, AO1 ADC 12-bit. I²C 6/7, 100 kHz. Boot state DISARMED. | Cold boot, software reset aur USB reconnect par koi drive request nahi. |
| ToF | Fresh measurement ke saath mm, status, valid flag, sample time aur consecutive error count rakho. Valid sample par hi last-good time advance karo. I²C transfer aur library calls ka maximum wait bound karo. | Target hatao/cover karo. RangeStatus, stale aur disconnected alag dikhte hon. Ek failure par purana clear reading refresh na ho. |
| Wheel | DO ki **ek selected edge** par interrupt count. ISR sirf count/timestamp. Shared data atomic snapshot lo. Serial/HTTP/float ISR ke bahar. Glitch interval actual narrowest valid gap se chhota choose karo. AO diagnostic rakho. | 10 manual turns × 2. Stationary wheel par phantom increments zero. |
| Button | 4→G, debounce. Local press immediately STOP/latch karaye. Button release ke baad explicit clear/arm/start. Purana /api/wagon-button schema aur event count preserve karo. | Daba ke hold karne par ek event, output zero, release par stationary. MAIN D23 event apni jagah. |
| PWM aur motor | Pehle ek channel forward, IN2 LOW, IN1 par PWM. Installed core ke mutabik init aur write errors check karo. Duty zero on boot, STOP, expiry, resets, faults. Bench-calibrated speed steps aur maximum use karo. | Logic probe/meter mean voltage with motor off aur status compare. Kisi failure par VM off karne ka physical path available. |
| Network | CAM hotspot par station mode. Wi-Fi reconnect nonblocking. Operator lease/heartbeat fresh hona chahiye. Camera stream network path se independent local decision C3 par. | Hotspot ya operator band karo. Deadline ke andar local reason aur zero duty. Reconnect par DISARMED/latched. |
| Telemetry | boot_id, seq, uptime_ms, state, fault_reason, ToF raw/valid/age, wheel count/PPR/RPM, requested/applied duty, button, last command ID, heartbeat age. | Laptop unplug/rejoin par stale label lage. Reboot se naya boot_id aur naya arm session. |

**Motor-control code ka ek chhota example.** Ye forward-only output block Arduino-ESP32 3.x LEDC interface dikhata hai. Is block ka kaam gate se mili allowed duty apply karna hai. Duty cap actual bench test se aayega. Init ya write fail ho to software drive ko fault maane, physical motor branch OFF karo. Production sketch mein wake inhibit ka confirmed board circuit ho to fault par usko bhi disable karo. [Espressif LEDC API](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/ledc.html)

~~~cpp
constexpr int motorIn1 = 5;
constexpr int motorIn2 = 10;

bool initForwardDrive() {
  digitalWrite(motorIn1, LOW);
  digitalWrite(motorIn2, LOW);
  pinMode(motorIn1, OUTPUT);
  pinMode(motorIn2, OUTPUT);
  if (!ledcAttach(motorIn1, 1000, 8)) return false;
  return ledcWrite(motorIn1, 0);
}

bool applyForward(uint8_t requested, uint8_t testedCap, bool runAllowed) {
  uint8_t applied = 0;
  if (runAllowed) applied = min(requested, testedCap);
  digitalWrite(motorIn2, LOW);
  return ledcWrite(motorIn1, applied);
}
~~~

1 kHz aur 8-bit yahan bench ki starting configuration hain. Decide ki hui actual duty, frequency, thermal behaviour aur noise test log mein likho. Original serial sketch ke delay(200) aur rangingTest ko seedha moving-control loop mein lagane se local STOP delay ho sakta hai. Sensor task ko bounded continuous/asynchronous read do ya alag task/queue mein rakho. Safety tick ko HTTP clients, logger, stream aur I²C retry se independent rakho. Timing ko physical wheel test se measure karo.

**State-machine ka execution order.** Neeche pseudocode hai. “Fresh” ka matlab monotonic clock se age limit ke andar. Time compare mein unsigned elapsed subtraction use karo, taaki millis rollover sambhale. Fault reason aur timestamp pehli occurrence par latch karo.

~~~text
boot -> set output zero -> DISARMED -> start sensors and networking
every control tick:
    read button, freshest range, fault status, speed and command lease
    if stop button, operator STOP or active driver fault:
        set output zero; latch reason
    else if armed/running and heartbeat lost, sensor stale/invalid or unsafe distance:
        set output zero; latch reason
    else if running and pulse timeout after measured start-up grace:
        set output zero; latch WHEEL_FEEDBACK_LOST
    else if latched/disarmed:
        hold zero; process deliberate clear/arm only when healthy and stationary
    else if READY and new valid START for this boot/session:
        enter RUN at lowest qualified duty
    else if RUN:
        cap speed, slow at validated warning threshold, apply allowed duty
    publish applied output and fault state after decision
~~~

Initial limits ko bench par configure karo. Example commissioning values: control tick target 10 ms, operator heartbeat every 100 ms, expiry 300 ms. Ye software starting settings hain. ToF sample freshness ko measured update interval aur stopping budget dono ke andar select karo. Repeated invalid samples ke liye itni waiting na rakho ki remaining stopping distance khatam ho jaye. Wheel timeout ko lowest usable speed par longest measured pulse interval + margin se choose karo. Standstill se pehle pulse tak measured start-up grace alag rakho. **Required target visible hona arming ki condition hai** jab aage clearance ka eklauta onboard source yahi ToF ho.

### 13.3 Real dashboard se C3 ko command pahunchana

1. CAM hotspot up → MAIN + C3 + laptop connect → camera health, MAIN /api/readings aur C3 identity verify. Laptop par current recorder ko chalu rakho. Duplicate tabs/clients aur simulator commands ka real hardware target se accidental link avoid karne ke liye operator ka ek explicit “Real train” session rakho.
2. Existing [hardware_recorder.py](../PROJECT-KAVACH/scripts/hardware_recorder.py) ka MAIN polling, DHCP discovery aur wagon compatibility preserve karo. Existing recorder wagon endpoint par “KAVACH wagon C3”, packets list, boot_id, sequence, age_ms aur pressed expect karta hai. Naye motor fields ke liye separate GET /api/train-state on C3, aur laptop par local route GET /api/hardware/train-state rakho. Host identify karke recorded target wahi C3 ho. Board IP permanently .3 assume mat karo.
3. Proposed control route: local browser POST /api/hardware/train-command → local recorder → verified C3 POST /api/train-command. Fields action, session_id, boot_id, cmd_id aur requested speed step. Valid actions ARM, START, SPEED_UP, SPEED_DOWN, STOP aur CLEAR. Ek hi allowed operator, active session/token aur local origin check rakho. Private credential ko screenshot, Git ya log mein na likho. LAN par sirf sensor page kholne se motor command issue na ho.
4. C3 par STOP ko priority, duplicate command ID ko same acknowledgement; stale/reordered START reject. Command doosre boot ka ho to reject. Missing ack mein UI “unconfirmed” dikhaye. Timeout par START ko automatic retry karke motor na chalao. STOP repeat ho sakta hai. Reset/reconnect/kitaab hatne par fresh ARM aur START dono chahiye.
5. Operator heartbeat ka alag route rakho aur usko active operator page/session se tie karo. Recorder background mein chalte rehne se expired operator alive na maana jaye. Browser close, laptop sleep, Wi-Fi disconnect aur network slow hone par onboard expiry test karo. MAIN/CAM dashboards sirf dekhne wale clients ho sakte hain.
6. [Live hardware page](../PROJECT-KAVACH/frontend/src/pages/hardware-live.html) mein controls ke paas actual state, last accepted command, applied duty, RPM, ToF validity/age, stop reason aur physical test mode dikhao. GPIO output command ko “motor moving” tabhi label karo jab wheel feedback aaye. Unknown ko blank/UNKNOWN, valid stationary ko 0 RPM. Test replay/simulation par source clearly dikhao.
7. Recorder mein separate train event row: computer receive time, boot ID, seq, command ID, input, applied state, reason. Old MAIN readings aur wagon history views khulte rahen. [Recorder tests](../PROJECT-KAVACH/scripts/test_hardware_recorder.py) ke pattern mein duplicate, reboot, stale link, invalid range, STOP priority aur old-format packet cases add karke run karo. Project folder se existing recorder suite ka example command: python -m unittest discover -s scripts -p test_hardware_recorder.py. Phir motor unplugged rakhkar real browser test karo.

Proposed exchange ka ek **example**, actual run ki reading nahi:

~~~json
{"action":"STOP","session_id":"demo-1","boot_id":42,"cmd_id":18}
~~~

~~~json
{"accepted":true,"cmd_id":18,"boot_id":42,"state":"STOP_LATCHED","applied_duty":0,"reason":"OPERATOR_STOP"}
~~~

## 14. Wheels-up se actual wheel speed tak

1. Driven wheel par marker ka ek chakkar aur encoder counts compare karo. PPR = counted selected edges / actual wheel turns. Diameter ka andaza lagane se achha: engine par final weight rakhkar track par 5–10 wheel turns slowly roll karo. Puri travel mm / turns = effective circumference C in mm. Track loss/slip ka asar alag se compare hoga.
2. RPM = 60 × pulse difference / (PPR × elapsed seconds). Linear speed mm/s = RPM × C / 60. Example samajhne ke liye: agar C = 90 mm, PPR = 1 aur 2 s mein 4 pulses hon to 120 RPM aur 180 mm/s. Ye tumhari train ka measured result nahi hai. Low speed par inter-pulse period use karo; aged sample ko stale mark karo. Ek sensor se direction independent measure nahi hoti.
3. Stand par wheels free. Test cap zero se shuru karo. Self-ending short pulse, phir tested lowest moving duty. Teen repeatable starts aur stops lo. Output zero par wheels rukne mein kitna waqt lagta hai video/marker se dekho. Load loss, click, gears slip, C3 reset ya heating par power cut karo.
4. Stand se hata kar final mass ke saath level straight test karo. Operator hard cut-off ki reach mein ho. Lowest reliable rolling step record karo. Agla speed step tabhi jab us speed par §15 distance test pass ho. Slipping wheel ki calculated speed ko ruler par actual displacement/time se compare karo.
5. Start-up aur run current ko driver suitability record mein jodo. Wagon leads aur switch warm hon, motor rukkar buzz kare ya speed par C3 reset ho to current/return/supply/mounting dubara check karo. Track par jaane se pehle component ko cool hone do.

| Speed step | PWM/frequency | PPR | C mm | Wheel RPM | Ruler mm/s | Start reliable? | Reset/fault? |
|---|---|---|---|---|---|---|---|
| Lowest | ___ | ___ | ___ | ___ | ___ | ___ | ___ |
| Next, pass ke baad | ___ | ___ | ___ | ___ | ___ | ___ | ___ |

## 15. Obstacle ke pehle train kitni door par rukegi

1. Ruler se ToF optical plane se frontmost bumper tak projection O mm naapo. Sensor agar bumper se 12 mm peeche hai to optical reading mein bumper gap se 12 mm zyada dikh sakta hai. Final shell laga ke perpendicular matte target aur representative dark target ke saath calibration repeat karo.
2. Soft, broad vertical card ko straight track ke end se pehle stable stand par rakho. Shuruat mein stand par simulated crossing karo. Phir level track par **pehle manual command se stop ka free-roll distance** measure karo, obstacle se kaafi door. Drive zero apply hone ke baad se bumper ke rukne tak longest distance B mm note karo. Final wagon, load, battery state aur har allowed speed par kam se kam paanch repeats.
3. Worst-case sensing-to-output latency L seconds log/video se naapna hai. Isme sampling, filtering, loop delay aur output update shamil hon. Wi-Fi loss test ke liye expiry aur loop jitter ka alag L lo. Max measured speed V mm/s par reaction travel = V × L. Unreliable range, sensor bias, mounting uncertainty aur physical variation ke liye positive margin M rakho. M ko repeated readings aur desired bumper gap se bada chuno.
4. Optical stop threshold kam se kam **O + V×L + B + M** mm. Isko tumhari confirmed, repeatable usable detection range se compare karo. Example ke liye O=10, V=100 mm/s, L=0.15 s, B=25, M=20 se 70 mm minimum banta hai. Apne run mein ye example values copy mat karo. Threshold ko field-measured worst case se upar set karo aur repeat tests lo. Slow-down boundary stop boundary se door ho aur dono target detection range ke andar hon.
5. Short-range ToF jab open track par valid clear reading nahi de paata, system ko “rasta saaf” nahi pata. Aise mein auto mode stationary rahe. Pehle aisa **short straight target corridor** choose karo jahan starting distance valid, stop threshold se zyada aur poora approach measurable ho. Agar usable range mein itni jagah nahi banti to speed kam karo, sensor placement sudharo ya standalone obstacle alert + manual demonstration rakho. Single forward ToF ke saath automatic reverse lock rakho.
6. Card hataa kar, tircha karke aur field of view cover karke test karo. Invalid/stale range par STOP latch. Target wapas ya Wi-Fi wapas aane par train khud start na ho. Behtar card se mila pass dark, thin ya curved-track obstruction detect hone ka proof nahi hai. Demo record mein tested target aur route likho.
7. Full oval ko automatic tabhi declare karo jab **poore claimed route aur har claimed speed** par monitoring policy aur stopping reserve valid mile. Ek poora remote-operated chakkar, ek sensor-equipped manual pass aur controlled corridor auto-stop teen separately reportable results hain.

| Speed / load | O mm | V mm/s | L s | Worst B mm | M mm | Selected stop / slow mm | Usable range / target | Worst final bumper gap |
|---|---|---|---|---|---|---|---|---|
| ___ | ___ | ___ | ___ | ___ | ___ | ___ / ___ | ___ | ___ |


## 16. Perfboard, connectors aur body ke andar final assembly

1. **Service photo aur tags.** Motor/logic supply hatao. Assembly ko front upar aur cab rear neeche rakhkar left/right aur wheel marker side mark karo. Har jumper ke dono ends par same tag. Photograph mein tag aur printed pad ek saath dikhein. Factory PCB ke M1/M2 original pads record karo taaki restoration ho sake.
2. **Perfboard pehle kagaz par.** Photo 23 ki brown board ko ruler se naapo. Chhote region ka outline model banao, solder side/components side aur pin-1 corner mark karo. Individual copper pads hain ya kisi direction mein linked strips, meter se verify karo. Breadboard ke common row ko perfboard par alag copper-pad wires se reproduce karna hota hai. Copper side mirrored hoti hai.
3. **Placement order.** Pehle screw posts/lid/holder, phir ToF aur TCRT ki mechanical line, phir driver aur power connector, phir C3 aur service connector. ToF aur TCRT cables ko short rakho. Agar C3 ko wagon mein rakhna pade to final cable length par ToF aur DO test repeat karo. Bus errors aaye to C3 aur sensors paas shift karo. Stationary MAIN ki poori breadboard ko cut karne ki zaroorat nahi.
4. **Connector schedule banakar pin karo.** Neeche 6-pin connector ek proposed removable sensor harness hai, dono sensors engine side aur C3 doosri side hone par. Actual colors tum apne pack ke likho. Motor connector alag 2-pin rated pair ho. Driver motor ke paas ho aur controller alag cover mein ho to IN1/IN2/G ke liye alag actual conductors map karo. Connector count kam hai to co-locate boards aur soldered short interconnect rakho, signals ko motor ke do wires par share na karo.
   
   | Proposed connector | Pin mapping, mating face pe apna pin 1 mark karo | Bench check |
   |---|---|---|
   | Sensor 6-pin | 1 = 3V3, 2 = GND, 3 = SDA6, 4 = SCL7, 5 = wheel DO3, 6 = wheel AO1 | Har pin ka far end beep. Adjacent unrelated nets par hard short nahi. Supply off karke hi connect/unplug. |
   | Motor 2-pin | 1 = OUT1/M1, 2 = OUT2/M2 | Battery connector se physically distinguish karo aur “MOTOR” label do. Reverse mating se direction badal sakti hai. |
   | AA input pair | PACK+ via fuse/switch, PACK− return | “AA INPUT” label, keyed/insulated pair, VM polarity meter par positive. |
   | Optional logic supply pair | Qualified 5V, logic GND | “5V LOGIC” label. Motor connector se different key ya routing rakho. |

5. **Wires prepare karo.** Service slack ke saath length dry-fit karke mark karo. Ek time par ek unpowered wire strip/tin/solder karo. Pehle insulation sleeve chadha lo. Exposed copper minimum, connection ke dono taraf support aur gentle tug test. Motor pair ko saath le jao, I²C/sensor loom ko doosri side. Foil, gears, speaker terminals, metal weights aur screw tips se clearance rakho. Brownouts/false wheel counts ko ek-ek routing change se isolate karo.
6. **Har 3–4 joints ke baad** continuity aur neighboring pads ka test. Polarized capacitor ki stripe GND aur LED ki polarity inspect karo. Bare pads ke neeche insulating spacer/sheet use karo. Screw ke neeche PCB track crush na ho. Solder blobs ko conductive chassis parts se door rakho. Bench headers aur loose Dupont jumpers motor current ya final strain-bearing joints ke liye suitable proof nahi dete.
7. **Service loop aur sensor fixation.** Wheel sensor aur ToF ko pehle reversible support. Jiggle test aur cover-closed calibration pass hone par hi glue gun se chhoti strain-relief bead insulated wire/body bracket par do. Cell wrapper, optics, gear teeth, motor vents, switch movement, connector mating side ya hot driver IC par glue mat lagao. Thin red plastic shell deforme ho sakta hai, bracket piece par pehle test karo.
8. **Closing order.** Controller boot check → sensor view/count → open-body wheels-up test → power off → lid softly seat → unpowered curve roll → closed-body wheels-up repeat → track test. Lid ko screw se zor dekar khinchna usually wire pinch ka sign hai. Battery ko cover kholkar disconnect kar sakein aur hard cut-off bahar se turant milna chahiye.

## 17. Final track demo aur sign-off sheet

**Agar saare purane sensors bhi moving train par lagane hain.** Is variant ka pass §9 ke fit aur §11 ke combined-load test par depend karta hai. Neeche installation order isi variant ke liye hai.

| Order | Physical jagah aur lead | Lid band karne ke baad test |
|---|---|---|
| 1 | Available electronics coach mein insulated base par MAIN, relay aur 5V/GND distribution lagao. Battery badalne, USB service aur hard switch tak ungli pahunch sake. | Combined idle, motor start, buzzer on aur video streaming par 5 V/3.3 V aur boot IDs record karo. |
| 2 | MPU ko moving rigid chassis par flat lagao. X/Y/Z aur front direction mark karo. MAIN D21/D22 tak short wires rakho. | Still calibration ke baad haath se roll/tilt karo. Curve ke jhatke ko labelled sample ke roop mein rakho. |
| 3 | HC ko front par jagah mile to dono silver faces khule aur horizontal rakho, 3-pin IR ko uske paas clear field do. MAIN signal map §4 ka rakho. Echo divider MAIN input ke paas ho. Purple ToF ka apna optical opening aur C3 wiring rahe. | Same card ko alag positions par rakhkar HC/IR/ToF kaun respond karta hai likho. Main HC aur C3 ToF mein alag timestamps/thresholds hain. |
| 4 | CAM lens ko khule aperture ki taraf aur antenna ko metal weight se hata kar fit karo. MAIN se direct CAM GND aur short CAM 5V maintain karo. Mic ko buzzer aur gears se jitni jagah mile door rakho. | Frame mein shell/rod block na kare. Motor on/off ke mic baseline compare karo. Quiet learning ke waqt motor aur buzzer off hon. |
| 5 | Visible LED ki leads insulated. Mute aur MAIN alert button accessible. C3 ka local STOP button aur motor hard switch alag label karo. | Har control ko ek baar chalao. Mute par warning status dikhe. MAIN manual alert aur C3 local STOP alag events dikhne chahiye. |
| 6 | Har crossing cable ki coupler loop check karo. Coach/engine ka fit, balance ya battery space fail ho to tested station layout par lautkar kaunsa sensor moving hai run sheet mein likho. | Closed-shell unpowered rolling, phir supported powered test, phir lowest speed. Poori assembly ki stop-distance calibration dobara lo. |

**Proposed pass criteria.** Neeche blank boxes actual physical demonstration ke liye hain. Kisi row mein fail ho to us row mein observed fault likho aur usse dependent higher-speed run hold karo. “NA” mein reason aur limited configuration likho.

| ID | Test, setup aur action | Pass hone ki nishani | Actual result / waqt |
|---|---|---|---|
| F01 | Original train + station sensors, teen passes | Badalti HC/IR reading aur corresponding video/time. Original switch behaviour recorded. | ___ |
| F02 | CAM AP par MAIN + C3 + laptop, video bhi on | Teen concurrent clients, MAIN packet aur C3 packet fresh, camera image actually badle. | ___ |
| F03 | New electronics power-up/reset, wheels supported | Cold boot ke 3 trials mein wheel twitch zero. Koi saved START ya applied duty restore na ho. | ___ |
| F04 | Final cover mein ToF, tracks ke selected targets | §8 ki calibrated range aur status repeat. Cover lagane se near false-positive na aaye. | ___ |
| F05 | Marker ten turns × 2, phir loaded rolling speed | PPR same, no phantom pulse at rest, ruler speed aur measured discrepancy log. | ___ |
| F06 | ARM, START aur speed +/− at qualified steps | Ack mein matching command ID. Commanded step aur measured RPM dono record. Stand se track par lowest step pehle. | ___ |
| F07 | Operator STOP aur onboard button alag trials | C3 locally zero duty, measured run-out, physical stop, reason aur fresh re-arm required. | ___ |
| F08 | Representative barrier, har speed par kam se kam 5 approaches | Har baar bumper barrier se pehle ruke. Worst gap §15 margin satisfy kare. | ___ |
| F09 | ToF invalid/stale, operator page close, network loss alag trials | Pehle stand par test. Har case mein measured deadline par local stop. Restore par no auto restart. | ___ |
| F10 | Wheel pulse intentionally missing, stand par optical marker cover | Start grace/low-speed timeout expected, fault reason. Wheel ko mechanically jam na karo. | ___ |
| F11 | Motor switch OFF, C3 reset/reconnect, repeated commands | Physical branch off effective. Duplicated speed command ka double effect zero. Purana START reject. | ___ |
| F12 | Shell closed, wagon coupled, declared route aur speed | Mechanical rub/derail zero. Manual or supervised mode ki clearly named laps. Auto corridor separately record. | ___ |
| F13 | Final mass par at least 5 starts/stops aur 5 min combined demo | Supply readings/log stable, C3 boot ID same, wheel counts plausible, connectors/cell/driver mein abnormal heat ya smell nahi. | ___ |
| F14 | Fresh power cycle aur evidence export | Wiring rev, code versions, readings, stage, timestamp, video/screenshot aur stop-gap table se kisi doosre person ko test repeat ho. | ___ |

**Demo bolne aur chalane ka sequence.**

1. Audience ko original train, silver wagon aur hard switch dikhao. Batao moving controller kahan hai aur station sensors kahan hain. Wheels supported rakhkar initial DISARMED state aur boot ID dikhao.
2. MAIN mic/clap, mute, LED, IR card, MPU tilt, HC kitaab distance aur camera view dikhakar station functions check karo. Camera aur sensor card ke timestamps dikhao.
3. C3 wale wheel ko haath se ghumakar pulse aur RPM dikhao. Front card ko move karke valid/invalid range aur distance dikhao. Motor abhi disabled reh sakta hai.
4. Track clear, physical cut-off reachable, session live. Valid clearance wale qualified start position par low speed ARM → START. Applied duty aur real RPM dikhao. Ek speed step sirf tab badhao jab uski measured stopping row pass hai.
5. Soft barrier test mein card aur stopped bumper ke beech ruler gap dikhakar STOP reason padho. Barrier hatao; train stationary rahe. Operator deliberate CLEAR → ARM → START de. Network loss test pehle stand par kar chuke hon, phir hi controlled track section mein repeat karo.
6. Demo ke end mein STOP, motor supply OFF, body stationary, phir logic power OFF. Notebook/recorder mein configuration, last packet time, minimum gap aur koi failed test preserve karo.

**Available parts ke saath completion ka faisla.**

| Tumhare paas kaun sa evidence hai | Tum kya demo aur claim kar sakte ho |
|---|---|
| Factory lap + §7 ke current timed readings | Original remote-operated train, live trackside sensor station aur camera. |
| Upar ke saath C3 optical tests aur command logic, driver power qualification pending | Wheel sensing/front distance aur controller behaviour ka bench demo. Train ki propulsion original remote par. |
| §10–12 verified, motor under C3, wireless commands, actual wheel feedback, §17 fault checks pass | Real dashboard-controlled moving prototype. Range jitni test hui hai utna hi route aur speed claim karo. |
| Upar ke saath qualified obstacle corridor/route, measured margin, closed-shell combined test aur repeatable sign-off | Chune hue operating conditions mein **final integrated prototype complete**. Automatic full oval ko tab add karo jab poore oval ka §15 evidence ho. |

## 18. Agar result expected se alag aaye

| Nishani | Pehle kahan dekho | Kaunsi condition par aage badhna hai |
|---|---|---|
| Original remote run hi band | Matched AA direction, spring contact, barrel fully seated, roof switch aur coupler | Stock mode ka ek normal lap restore. |
| MAIN COM gaayab ya camera lagate hi reboot | USB remove, latest complete module branch isolate, L50 5V aur direct CAM GND trace. CAM branch ke supply/return dono remove karke MAIN retest | Last working stage ka COM aur actual new sensor packets. |
| HC UNKNOWN ya constant zero | Broad book seedhi, HC 5V/GND, TRIG27, R5→R10→R15→R20 ladder aur R10 tap D26 | Near/far badle. Echo ko direct GPIO par ground/5V force karke test mat karo. |
| Mute hamesha on ya buzzer kabhi band nahi | D13 toggle ground/outer pair, BC547 C/B/E, relay COM/NO aur NO→buzzer+ | Mute state badle, obstacle LED rahe aur actual awaaz switch follow kare. |
| C3 USB port dikhe par reading nahi | Correct C3 board/port, data cable, USB CDC, baud 115200. Baseline sketch aur serial banner | Raw wheel aur valid ToF lines. |
| ToF repeatedly 0x29 absent / Signal Fail | Pehle 3V3/G, phir SDA6/SCL7. I²C ack ho lekin range fail ho to optics, ruler, angle, status aur supply | Known target par repeatable valid set. |
| Wheel raw stuck ya motor start par fake pulses | DO3/AO1 trace, contrast, trimmer, gap aur visibility. Motor OFF aur ON ke counts compare, motor pair sensor leads se door | Ten turns × 2 aur stationary test pass. |
| VM sahi phir bhi wheel nahi chalta | Physical cutoff/fuse, nSLEEP board state, IN1/IN2 after ARM, OUT pair, disconnected stock leads, gear freedom | Supported wheels par self-ending pulse se smooth response. |
| Motor chalte C3 reset / Wi-Fi drop | Common ground reference, direct motor return, rail sag, decoupling, logic source load, low cells, AC adapter ka trailing lead | Repeat starts aur camera-on Wi-Fi load mein same boot ID. |
| Camera ready par recorder mein C3 missing | AP client capacity, C3 IP/identity, active firmware, discovery schema aur same network. USB-only local sketch web route publish nahi karta. | GET route fresh valid packet aur UI source “real”. |
| STOP command accepted lekin train aage nikalti hai | Actual applied duty aur motor leads check, phir coast time, speed, total latency, sensor offset aur threshold | Barrier se pehle repeatable positive gap. Fatal test ko sirf dashboard status se pass mat karo. |
| Body band karte hi derail/sensor error | Pinched loom, marker/rod rubbing, wheel gap, external loop aur lid optics | Tight curves manually clear aur closed-body bench rerun. |

**Rollback.** Power off, dono supplies remove. New driver ke **dono** outputs motor se alag karo, outgoing ends insulate karo. Original recorded pad mapping se hi factory M1/M2 restore karo. Existing barrel, compartment aur factory switch check karke wheels-up original remote run lo. Firmware rollback ke liye §5 ka sensor sketch C3 par, clearly identified MAIN sketch MAIN par. Factory motor restore karte waqt saath mein driver outputs lage rehna dono bridges ko damage kar sakta hai.

**Ek line mein final build record bharna:** Date ___ · train orientation/marker side ___ · mode (station/coach) ___ · motor/logic sources ___ · firmware/core versions ___ · PPR ___ · qualified speed ___ mm/s · stop threshold ___ mm · worst bumper gap ___ mm · faults tested ___ · recorder session ___ · pending limitation ___.

**Project evidence dobara kholne ke liye:** [Received train notes](../PROJECT-KAVACH/hardware/kavach_model_railway_order/RECEIVED_TRAIN_HINGLISH.md) · [Recorded sensor data](../PROJECT-KAVACH/outputs/wiring-lr/combined_readings_verified.txt) · [Live hardware ki purani verified screen](<../PROJECT-KAVACH/outputs/KAVACH-3D/Live hardware preview.jpg>) · [Pichhla first-lap guide](output/Train-pehla-chakkar.png). §2 ki saari links original photos par jaati hain. Agli generated step-by-step photo series ke liye tumhari alag permission chahiye.

