# KAVACH MAIN sensors aur simulator dashboard

Upload file: `kavach_all_sensors_usb.ino`. Board: MAIN ESP32 Dev Module.
Arduino IDE mein poora sketch folder rakho. Isi folder ka `dashboard_page.h`
simulator dashboard ka laptop link rakhta hai aur firmware ke saath compile hota hai.

## Train mein lagi remote wiring (V6)

Original remote motor chalata hai. MAIN GPIO33 par relay ko permission deta hai. COM par factory motor lead aur NO par usi motor ki patti ka lead hai. GPIO18 alag transistor se **active buzzer** chalane ke liye hai. GPIO13 MUTE sirf buzzer ko control karta hai.

Boot, invalid echo, saamne obstacle ya serial T test par motor contact khulta hai. IR clear aur 25 cm se zyada valid echo 600 ms tak rehne par relay dobara permit deta hai. Chalte waqt 20 cm ya kam par contact khulta hai. Train ka actual stop distance speed aur coasting par depend karta hai. Pehle motor AA pack alag rakhkar COM/NO test karo. GPIO32 saamne ka IR hai.

C3 par [wagon Wi-Fi firmware](../kavach_c3_live/kavach_c3_live.ino) lagta hai. CAM ka KAVACH-CAM-TEST hotspot, MAIN aur C3 ko power do. Laptop ko usi Wi-Fi par jodkar Live Hardware page kholo. C3 distance, wheel DO/AO aur button alag packets mein dikhte hain. USB CDC on boot enabled rakho. Local Wi-Fi header dono boards par ek hi network ke credentials use karta hai.

<details><summary>Purane V5 bench ki wiring, tests aur recordings</summary>

## Laal button se dashboard par manual alert

Chhota laal, do pair wala momentary push-button aur do jumper chahiye.
USB aur battery hatao. Purane MAIN ESP32 ke printed D23/GPIO23 ko button
ke ek pair se aur doosre pair ko common GND se jodo. Breadboard ke purane
L/R layout mein L45-H4 ground ka khaali hole hai. Button ke pair do alag,
khaali numbered rows mein lagao. Har jumper ka breadboard end usi half
aur usi numbered row mein apne button ke pair ke bagal mein lagega.
Internal pull-up kaam karta hai. Button ko koi supply wire nahi chahiye.

Is sketch ko MAIN par upload karne ke baad simulator mein Live hardware kholo.
“Manual alert button” par “Ready” aur reboot ke baad count 0 milega. Do
second dabaye rakho, “PRESSED” dekho, phir chhodo. “Ready” ke saath
count 1 rahega. Yeh manual event website par record hota hai.

## Toggle switch se buzzer mute

USB/battery disconnect karke switch lagao. MAIN ESP32 GPIO13/D13 ko switch
ke ek outer terminal se jodo; switch COM ko L25 ki usi 5-hole row mein
lagao jahan SOUND GND hai. Current wiring mein L55-H4 se L25-H1 ka jumper
L25 ko common GND banata hai. L55-H4 pehle sound GND tha; ab woh jumper
ke liye hai. Doosra outer terminal khaali rahe. Switch ki koi position
GPIO13 ko GND se jodti hai to buzzer muted hota hai. D13 par INPUT_PULLUP
hai, isliye resistor nahi chahiye. L55 ke existing GND wires aur camera
GND wire ko mat hatao.

Mute par LED/sensor alert chalta rahega, sirf relay/buzzer output band hoga.
Dashboard mein buzzer mute switch ka status dikhega. Naya sketch MAIN ESP32
par upload hona chahiye; camera firmware alag hai.

## Current V5: automatic combined behaviour

MPU temperature ab har report mein ek alag chhoti USB line par bhi aata
hai: `MPU TEMPERATURE: 33.4 C (chip)`. Purani combined MPU line aur web/API
temperature field bhi rehte hain. Is display change se sensor pins, IR,
ultrasonic, sound aur LED/relay/buzzer rules nahi badle. Upload/restart
ke waqt MPU chip-side-up flat/still rakho taaki startup calibration sahi ho.

| Input | LED | Relay/buzzer |
|---|---|---|
| Original IR OUT stable LOW for ~40ms | ON | ON |
| Valid ultrasonic distance <=20cm | ON | ON |
| Ultrasonic already active, target 20-25cm | ON | ON; releases above 25cm |
| Sound event above learned quiet baseline | 200ms pulse | OFF unless IR/HC obstacle |
| GPIO13 mute switch LOW | unchanged | Muted / OFF |
| USB T command | 500ms test | 500ms test |

IR and HC are independent OR triggers. Missing HC Echo does not disable
IR. No Echo remains UNKNOWN; it is not zero distance or confirmation of
a clear track. Output commands are not electrical feedback measurements.

The microphone learns 20 quiet detector windows (nominal ~50ms each).
Remove obstacles and keep quiet initially so the buzzer is OFF. Sound
detection is suppressed while the buzzer is ON and for 400ms after it
turns OFF, avoiding a self-trigger loop. C + Enter restarts quiet baseline
calibration. P2P is raw ADC counts; event count is not a certified clap
count or sound level. Actual detector timing varies around other loop work.

MPU startup/recovery checks both 0x68 and 0x69 using the previously
identified MPU6500 WHO_AM_I. Recovered readings are marked uncalibrated
until a flat/still restart. Current firmware does not add another sensor.

Camera needs its separate firmware. Current camera upload procedure:
[Camera V3 / MAIN USB bridge](../kavach_camera_test/UPLOAD_V3_HINGLISH.md).
New camera /health reports camera init/server errors; MAIN shows this
separately from sensor telemetry. Video starts when camera health is ready.

## Camera ka kaun sa GND?

User ki latest photo mein camera ki neeche wali header line par **5V ke
bilkul bagal, 5V aur IO12 ke beech printed GND** use karo:

- Camera 5V -> L50-H5.
- Camera ka uske bagal wala GND -> MAIN ka printed GND, 3V3 ke paas,
  direct female-to-female jumper se. 12 November ke camera-stability fix
  mein purani camera GND -> L45-H4 wire poori hataayi; L45-H4 ab khaali hai.
- MAIN ka VIN-ke-paas GND -> L55-H1 backbone wahi rahega.
- Ek GND wire kaafi hai. Camera ke VCC pin ko 5V pin ki jagah use mat karo.
- Wiring badalne se pehle USB aur battery disconnect karo.

Poora current physical layout:
[L/R wiring reference](../../outputs/wiring-lr/KAVACH_LR_WIRING_HINGLISH.md).
H1 dono halves par centre trench ke sabse paas ka hole hai.

## Current IR: original three-pin obstacle module

User ne original 3-pin obstacle IR par wapas aane ko kaha hai. V5 mein
sirf uska digital OUT read hota hai; replacement module ka AO35 aur analog
card/API field remove kar diya gaya hai. Current connections:

| Printed module pin | Connection |
|---|---|
| VCC | L60-H3, shared 3V3 |
| GND | L55-H3, shared GND |
| OUT / DO | MAIN GPIO32 / D32 |

USB aur battery disconnect karke original module lagao. Replacement 4-pin
module aur uski extra AO35 wire alag rakho. Printed VCC/GND/OUT labels use
karo; wire colour se pin role assume mat karo. IR ko shared 3V3 se hi power
do while its output connects directly to MAIN. Baaki GPIO assignments same.

White card kuch centimetres saamne laao/hataao aur IR OUT HIGH/LOW aur
observed-changes counter compare karo. Agar signal LED hamesha ON ho toh
saamne ki nearby objects hataakar threshold ko gently us point tak set
karo jahan LED OFF ho, phir card se repeat test. End-stop par force mat karo.
Raw HIGH/LOW sensor-health ya calibrated distance reading nahi hai.

IR stable LOW relay/buzzer trigger karta hai, HC alert ke saath OR rule
mein. USB T command se separate 500 ms output test
available hai. Firmware change ke baad already-open browser page refresh karo.

## Kya dobara upload karna hai?

Sirf wires khulne se installed program erase nahi hota. Yeh nayi file MAIN
par **ek baar** upload karne se readable USB output milta hai. Har sensor
ka alag sketch upload nahi hota. Dobara USB lagaane par saved sketch
automatically boot hota hai; har baar upload nahi karna.

Working camera firmware rehne do. Camera ka reflash sirf uske installed
program ki separate diagnosis mein zaroori ho sakta hai. Is MAIN upload
mein camera IO0/U0R/U0T aur MAIN EN/RX0/TX0 ke temporary jumpers free
hone chahiye. No sensor GPIO assignments changed.

## USB se saare readings

1. Wiring check ke baad data USB MAIN ESP32 mein lagao.
2. Arduino IDE mein yeh .ino kholo.
3. Board **ESP32 Dev Module**, actual port select karo (latest detection COM6).
4. Serial Monitor band karke Upload karo.
5. Serial Monitor **115200 baud** par kholo. MPU flat/still rakho.
6. Startup banner: `KAVACH MAIN V5 INTEGRATED ALERTS`.
7. Har lagbhag 1 second ek group mein HC-SR04 distance, IR OUT raw, MPU
   acceleration XYZ, gyro XYZ, chip temperature, sound AO last/min/max/P2P,
   sound DO/edges/sample count aur LED/relay/buzzer command print hoga.

USB sensor readings camera/Wi-Fi absent hone par bhi continue hoti hain.
`UNKNOWN` distance aur `UNAVAILABLE` MPU ko zero/success mat samjho.
IR/sound raw values unconnected input par bhi aa sakti hain: card/clap
response test zaroori hai. LED/relay/buzzer line output command hai,
physical feedback reading nahi. Sound P2P dB nahi; edges clap count nahi.
MPU temperature chip ki hai, room temperature nahi.

## Current diagnostic checks

- MPU absent/lost ho toh firmware every 3 seconds I2C par retry karta hai.
  Connection recover hone ke baad readings ko **RAW / NOT CALIBRATED** mark
  karta hai. Flat/still startup calibration ke liye MAIN ko restart karo.
  Wiring hamesha USB/battery disconnected karke hi badlo.
- HC Echo line ab idle GPIO26 level aur measured pulse duration dikhati
  hai. Zero pulse means no pulse measured, not zero distance.
- IR line total observed HIGH/LOW changes dikhati hai. Counter zero hone
  se module faulty prove nahi hota; card near/far comparison zaroori hai.
- Serial Monitor 115200 par sirf `T` bhejne se GPIO25 LED aur GPIO33 relay
  driver 500 ms ON hote hain, phir automatic IR/ultrasonic control resume
  hota hai. V5 ka test nonblocking hai. Yeh bench test hai, obstacle
  detection nahi. Click/beep/LED ko physically observe karo; firmware
  command output confirmation nahi hai.
- Buzzer test ke dauraan mic values ko independent sound test mat samjho.

### Latest physical evidence: original IR adjustment

User confirmed that D32 connected to a known MAIN GND made both LED and
buzzer turn ON through V5 automatic input logic. This verifies that tested
input-to-output path. After moving the same jumper's GND end to IR OUT,
the 13:30 capture (`v5_ir_after_known_wire.txt`) showed raw HIGH, stable
INACTIVE, changes=14, and output commands OFF. The counter alone does not
establish optical hand detection. User reports difficulty adjusting the
trimmer and both module LEDs remaining ON; stop forcing the screw and
verify the module labels/connections before treating it as repaired.
MPU readings remained live and startup calibrated in that capture.
Ultrasonic still had zero measured Echo pulse; sound stimulus response
and camera video remain unverified.

Earlier 3-pin IR photo ke actual header labels: **yellow = VCC**, **green = GND**,
**red = OUT**. In wires ke doosre ends respectively **L60-H3**, **L55-H3**,
aur **MAIN D32** hone chahiye. Colour convention assume mat karo; yeh
mapping us photo ki visible printing par based thi. Current wiring mein
printed VCC/GND/OUT names ko upar wali three-pin table se match karo.

## Simulator mein live hardware

Laptop par KAVACH-CAM-TEST Wi-Fi se judo aur simulator mein **Live hardware**
kholo. Standalone edition ke saath **Start Live Hardware.cmd** recorder aur
dashboard kholta hai. Recorder packets, camera health aur JPEG history laptop
par save karta hai. Camera video milte waqt ek second mein ek image archive hoti hai.
MAIN ka /api/readings endpoint purane laptop tools ke saath bhi kaam karta hai.
Is firmware mein pichhle 120 packets RAM mein rehte hain. Wi-Fi wapas aane par
recorder unhe le sakta hai, jab tak MAIN powered rahe. Pehle ka firmware har
request par sirf latest packet deta hai. C3 wagon button ka alag sketch hai.

## Hardware check

- HC-SR04: book 10cm -> LED/relay/buzzer command ON; 40cm -> OFF.
- IR: card present/absent raw state compare.
- MPU: startup calibration ke baad tilt/movement se axes compare.
- Sound: buzzer quiet rakhkar quiet/clap readings compare.
- Camera: image mein actual movement verify.

Pichhle shared-power/USB fault ko dhyaan mein rakhkar camera aakhir mein
add karo. COM gaayab/reset/brownout par USB nikaalo aur latest branch
hataakar previous working stage retest karo. Second positive supply ko
USB-connected VIN ke saath parallel mat karo. USB power capacity aur
physical correctness ko software compile se confirm nahi kiya ja sakta.

## Validation status

### Current V5 integrated alerts

Host C++ tests of the exact embedded policy source passed: independent
IR/HC triggers, missing Echo, distance hysteresis, IR debounce/timer wrap,
sound baseline/cooldown, and buzzer-noise exclusion. Browser tests passed
IR alarm with no Echo, sound-only LED pulse, stale/frozen data and separate
camera health failure. Compile PASS: 988708 bytes program (75%), 49880
bytes static RAM (15%). MAIN COM6 upload completed and flash hash verified.

Actual post-upload capture confirmed V5 source/command/sound fields and
MPU acceleration around Z=1g, chip temperature around 33C. IR remained HIGH,
HC Echo pulse zero, sound baseline around zero, camera Wi-Fi disconnected
in the initial capture. The user then explicitly confirmed **both LED and
buzzer ON** in a temporary MAIN D32-to-GND input test. This verifies the
automatic IR input-to-output path, not the optical module's object response.
User is reconnecting that known-working jumper to IR OUT. Camera V3 compile
passed (1102673 bytes program, 71544 bytes RAM); camera upload is pending
temporary USB-UART wiring and target identity verification.

### Earlier V4 original three-pin IR

V4 restores the original digital IR OUT32 input and removes the reflective
AO35 sampling, serial line, JSON field and browser card. MPU retry,
ultrasonic diagnostics, sound sampling and bounded T output test remain.
Page checks passed and regenerated L/R map passed GPIO/connectivity checks.
V4 compile PASS on 11 November 2026: 983128 bytes program (75%), 49704
bytes static RAM (15%). MAIN COM6 upload completed and flash hash verified.
Actual post-upload capture shows the new IR OUT GPIO32 line, increasing
packets and no IR AO35 line. IR stayed HIGH with zero changes in that short
capture; controlled card response is still pending. HC pulse remained zero,
MPU unavailable and camera network disconnected. This verifies upload and
reporting, not successful operation of those unresolved hardware branches.

### Earlier V3 four-pin IR replacement

V3 compile PASS on 11 November 2026: 983724 bytes program (75%), 49712
bytes static RAM (15%). Embedded page checks passed, including reflective
AO rendering, missing/out-of-range values and clearing stale AO readings.
The shared L/R connection map was regenerated and passed hole uniqueness,
power isolation, common-ground and GPIO checks with the new AO35 connection.
The user confirmed replacement wiring complete and MAIN USB reconnected.
V3 was uploaded to MAIN COM6, the flash hash was verified, and actual USB
capture confirmed the new AO35/DO32 fields with increasing packet numbers.
In the initial eight reporting windows AO averaged 1556-1630 raw and DO
stayed HIGH with zero observed changes. These values alone do not prove
white/black reflection response or correct module connection. The controlled
2-5 mm white/black target test remains pending. MPU/HC/camera faults from
the earlier session have not been declared repaired by this IR replacement.

### Current V2 diagnostic session, 11 November 2026

V2 compile PASS: 982984 bytes program (74%), 49704 bytes static RAM (15%).
Embedded page checks passed. MAIN COM6 upload completed and flash hash was
verified. USB capture confirmed the new Echo idle/pulse fields, IR change
counter, MPU retry status and successful execution of the bounded T command.

The user explicitly confirmed **buzzer sounded and relay clicked** after
the repeated 500 ms T test. This verifies that relay/buzzer actuation worked
in that test; it does not verify ultrasonic detection or every connection.

Latest capture: HC Echo idle LOW and measured pulse 0us, IR HIGH with zero
observed changes, MPU unavailable, sound AO around 0-2 and camera Wi-Fi not
connected. The latest photo shows LEDs illuminated on IR and relay modules;
it does not establish correct rail voltage or sensor response. User reports
only one IR LED staying on during near/far card testing. Threshold adjustment
and checking the actual module/MAIN wire endpoints are the next physical
checks. These unresolved items are not repaired by merely flashing this file.

### Earlier V1 session

11 November 2026: ESP32 core 3.3.12, MPU9250_WE 1.2.17 and Arduino CLI
1.5.1 ke saath compile PASS: 981708 bytes program (74%), 49664 bytes
static RAM (15%). Embedded browser page checks PASS for null/missing
readings, stale/frozen samples, sensor/video separation and disconnect/recovery.

MAIN ESP32 par COM6 se upload successful hua; esptool ne written image ka
hash verify kiya. Upload ke baad actual USB capture mein naya
`KAVACH ALL SENSORS` output aur increasing packet numbers mile. MPU
acceleration Z around 1g, gyro around zero aur chip temperature around
33.1C aa rahi thi. HC-SR04 no Echo/UNKNOWN, IR raw HIGH, sound AO around
0-2 aur no edges; camera network disconnected tha. In readings se
ultrasonic/IR/sound response, relay/buzzer switching ya camera video
operation confirm nahi hote. Book/card/clap tests aur camera power/network
check abhi baaki hain.

Source existing combined dashboard se prepared hai; GPIOs, distance-alert
behavior aur camera network topology same hain. New sketch ek readable
USB block per reporting window print karta hai. USB dobara lagaane par
saved program boot karega; har baar re-upload nahi karna.

</details>
