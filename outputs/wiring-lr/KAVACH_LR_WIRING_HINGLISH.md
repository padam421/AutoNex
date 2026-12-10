# PROJECT-KAVACH: L/R photo layout, 11 November 2026

Yeh khaali breadboard ke liye naya placement hai. Is guide mein sirf L/R labels use hote hain. Existing sensor GPIOs/code ka pin map same hai. Purane breadboard-hole assignments ko is guide ke saath mix mat karo.

## Pehchaan

- Board bilkul photo ki tarah: handwritten L/R upar.
- L half ke printed numbers upar 60 se neeche 1 tak ghatte hain.
- R half ke printed numbers upar 1 se neeche 60 tak badhte hain.
- H1 = centre trench ke sabse paas ka hole, H5 = sabse bahar, dono halves par.
- L60-H2 = LEFT half, printed row 60, centre trench se doosra hole.
- Physical first hole se numbering start mat karo. Printed number wali line se count karo; unnumbered end holes aur outer 2-column rails use nahi hote.
- Ek half ki ek numbered row ke 5 holes common hain. Centre trench ke paar koi automatic connection nahi. L60/R1 aur L34/R27 same physical level par hain, lekin electrically alag hain.
- MAIN ESP32 ko board ke bahar upar rakho; niche ke terminal holes components/jumpers ke liye hain.

## Power aur stage rule

Har wiring change se pehle USB/battery disconnect. Ek hole mein ek wire/leg. Abhi USB hi power source; loose battery/charger/boost ko mat jodo. Har stage ka complete module supply+signals jodo, check karo, phir power hataakar next stage. Unpowered module ki signal wires powered MAIN par attached chhodkar test mat karo.

Pichhle external-wire fault ke chalte COM gaayab/reset hone par power off karke sirf latest stage hataao aur pichhla working stage retest karo. Yeh placement/code verification hai; physical continuity, parts ki identity aur powered operation abhi user bench checks hain.

## Chhe resistors

| ID | Value | End 1 | End 2 |
|---|---|---|---|
| RES-A | 2.2k ohm | R5-H1 | R10-H1 |
| RES-B | 2.2k ohm | R10-H2 | R15-H1 |
| RES-C | 1k ohm | R15-H2 | R20-H1 |
| RES-D | 220 ohm | R23-H1 | R26-H1 |
| RES-E | 1k ohm | L34-H2 | L30-H1 |
| RES-F | 10k ohm | L34-H3 | R27-H4 |

4-band colour reference: 220 ohm = red-red-brown; 1k = brown-black-red; 2.2k = red-red-red; 10k = brown-black-orange. Aakhri gold band tolerance hoti hai. 5-band/unclear resistor ko is 4-band rule se guess mat karo. Resistors non-polar hain.

## Stage 1. Power aur common ground

| Cheez | Pehla end | Doosra end |
|---|---|---|
| wire | MAIN 3V3 | L60-H1 |
| wire | MAIN GND (VIN ke paas) | L55-H1 |
| wire | MAIN VIN (USB-fed 5V) | L50-H1 |
| wire | L55-H5 | L45-H1 |
| wire | L45-H5 | R20-H2 |
| wire | R20-H4 | R27-H1 |

Pehle sirf yeh backbone lagao; module supply aur signal wires abhi alag. L60 = 3V3, L50 = 5V. L55, L45, R20 aur R27 common GND hain. MAIN ka doosra GND pin camera stage mein direct camera ground ke liye use hoga. USB lagakar board/COM check karo, phir USB nikaalo.

## Stage 2. LED

| Cheez | Pehla end | Doosra end |
|---|---|---|
| RES-D 220 ohm | R23-H1 | R26-H1 |
| wire | MAIN D25 | R23-H2 |
| LED | R26-H2 (+ / anode) | R27-H2 (- / cathode) |

Resistor ki direction koi bhi ho sakti hai. LED ka lamba pair aam taur par + hai; flat body edge wala pair - hai. Cut legs par sirf length se guess mat karo. LED ke dono pair alag numbered rows mein hain. Existing combined code mein startup par LED 3 baar blink hoti hai.

## Stage 3. MPU motion sensor

| Cheez | Pehla end | Doosra end |
|---|---|---|
| wire | MPU VCC | L60-H2 |
| wire | MPU GND | L55-H2 |
| wire | MPU SDA | MAIN D21 |
| wire | MPU SCL | MAIN D22 |

MPU ko 3V3 hi do. XDA/XCL/ADO/INT jaise baaki pins pehle ki tarah khaali. PCB label MPU6050 tha; pehle identity test ke hisaab se code MPU6500 use karta hai. Power-on calibration mein module flat/still rakho.

## Stage 4. HC-SR04 aur Echo divider

| Cheez | Pehla end | Doosra end |
|---|---|---|
| RES-A 2.2k ohm | R5-H1 | R10-H1 |
| RES-B 2.2k ohm | R10-H2 | R15-H1 |
| RES-C 1k ohm | R15-H2 | R20-H1 |
| wire | HC VCC | L50-H2 |
| wire | HC GND | R20-H3 |
| wire | HC Trig | MAIN D27 |
| wire | HC Echo | R5-H2 |
| wire | MAIN D26 | R10-H3 |

Echo seedha D26 par kabhi nahi. Flow: Echo -> 2.2k -> D26 tap -> 2.2k -> 1k -> GND. Nominal 5V Echo par tap ~2.96V hai. R20 ground jumper stage 1 mein laga hona chahiye. 10cm par LED ON aur 40cm par OFF check karo, agar existing combined firmware chal raha hai. No echo = unknown distance.

## Stage 5. Original 3-pin IR obstacle sensor

| Cheez | Pehla end | Doosra end |
|---|---|---|
| wire | IR VCC | L60-H3 |
| wire | IR GND | L55-H3 |
| wire | IR OUT / DO | MAIN D32 |

Purana 3-pin obstacle IR use karo; replacement 4-pin module alag rakho. Printed VCC/GND/OUT padho; pin order guess mat karo. 3V3 supply hi use karo. White card paas/laane-hataane par HIGH/LOW compare karo. Threshold pot gently set karo. IR OUT32 raw input hai; health/distance proof nahi.

## Stage 6. Sound microphone module

| Cheez | Pehla end | Doosra end |
|---|---|---|
| wire | SOUND VCC / + | L60-H4 |
| wire | SOUND GND / G | L55-H4 |
| wire | SOUND AO / A0 | MAIN D34 |
| wire | SOUND DO / D0 | MAIN D14 |

Sirf 4-pin microphone module: AO analog, DO digital. Printed labels match karo. Buzzer band rakhkar quiet/clap readings compare karo. Sound GND ab L55-H4 hai; is naye layout mein kisi aur GND point par move karne ki zaroorat nahi.

## Stage 7. BC547 driver, relay aur buzzer

| Cheez | Pehla end | Doosra end |
|---|---|---|
| BC547 Collector C | L35-H1 | — |
| BC547 Base B | L34-H1 | — |
| BC547 Emitter E | L33-H1 | — |
| RES-E 1k ohm | L34-H2 | L30-H1 |
| RES-F 10k ohm | L34-H3 | R27-H4 |
| wire | MAIN D33 | L30-H2 |
| wire | L33-H2 | R27-H3 |
| wire | RELAY IN | L35-H2 |
| wire | RELAY VCC | L50-H3 |
| wire | RELAY GND | L45-H2 |
| wire | RELAY COM screw terminal | L50-H4 |
| wire | RELAY NO screw terminal | BUZZER + |
| wire | BUZZER - | L45-H3 |

C/B/E actual BC547 marking aur manufacturer pinout se pehle identify karo. Teen legs ko L35/L34/L33 ke H1 mein, alag rows mein bithao; ek hi row ke 3 holes mein mat lagao. RES-F 10k centre trench ke upar L34-H3 se R27-H4 tak hai: L34 aur R27 photo orientation mein ek hi physical line par hain. Uske bare leads doosre nets ko touch na karein. RES-E 1k GPIO-to-base series resistor hai; RES-F 10k base-to-GND pulldown hai. Relay MODULE use hota hai. IN seedha D33 par nahi. Relay NC khaali. COM/NO/NC printing padho. 10cm/40cm par actual relay click aur buzzer ON/OFF check karo.

## Stage 8. ESP32-CAM: aakhir mein, normal run

| Cheez | Pehla end | Doosra end |
|---|---|---|
| wire | CAM 5V | L50-H5 |
| wire | CAM GND | MAIN GND (3V3 ke paas) |

CAM IO0, U0R aur U0T khaali. MAIN EN/RX0/TX0 par temporary jumpers nahi. Camera normal-run mein Wi-Fi se MAIN se baat karta hai. CAM GND seedha MAIN ke 3V3-ke-paas printed GND par female-to-female wire se jodo; purani CAM GND -> L45-H4 wire poori hataao. L45-H4 khaali rahega. MAIN GND (VIN ke paas) -> L55-H1 backbone wahi rahega. MAIN VIN -> L50-H1 aur CAM 5V -> L50-H5 ke fresh short jumpers rakho. 12 November ko direct camera ground ke baad user ne live video confirm ki, aur USB capture mein MAIN/camera connection continuous mila. Flash off rakho. Camera add karne par COM gaayab/reset ho toh USB nikaalo, camera ke dono power wires alag karo aur pichhla working stage retest karo. Fault ke saath retry ya USB VIN par second positive supply mat jodo.

## Har occupied hole ka reference

| Row | H1 | H2 | H3 | H4 | H5 |
|---|---|---|---|---|---|
| L60 | MAIN 3V3 | MPU VCC | IR VCC | SOUND VCC / + | Khaali |
| L55 | MAIN GND | MPU GND | IR GND | SOUND GND / G | L45-H1 |
| L50 | MAIN VIN | HC VCC | RELAY VCC | Relay COM | CAM 5V |
| L45 | L55-H5 | RELAY GND | BUZZER - | Khaali | R20-H2 |
| L35 | BC547 Collector C | RELAY IN | Khaali | Khaali | Khaali |
| L34 | BC547 Base B | RES-E -> L30-H1 | RES-F -> R27-H4 | Khaali | Khaali |
| L33 | BC547 Emitter E | R27-H3 | Khaali | Khaali | Khaali |
| L30 | RES-E -> L34-H2 | MAIN D33 | Khaali | Khaali | Khaali |
| R5 | RES-A -> R10-H1 | HC Echo | Khaali | Khaali | Khaali |
| R10 | RES-A -> R5-H1 | RES-B -> R15-H1 | MAIN D26 | Khaali | Khaali |
| R15 | RES-B -> R10-H2 | RES-C -> R20-H1 | Khaali | Khaali | Khaali |
| R20 | RES-C -> R15-H2 | L45-H5 | HC GND | R27-H1 | Khaali |
| R23 | RES-D -> R26-H1 | MAIN D25 | Khaali | Khaali | Khaali |
| R26 | RES-D -> R23-H1 | LED + | Khaali | Khaali | Khaali |
| R27 | R20-H4 | LED - | L33-H2 | RES-F -> L34-H3 | Khaali |

## Sources aur limits

- User supplied empty-board L/R photos in this chat.
- Existing kavach_live_dashboard.ino, hardware READMEs, and prior tested branch topology; breadboard placement redesigned here.
- BC547 reference: https://www.onsemi.com/pdf/datasheet/bc546-d.pdf (match actual manufacturer/package before assigning C/B/E).
- ESP32 power guidance: https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html
- Generated map checked for duplicate holes, power-net isolation, common-ground connectivity, divider topology, and sketch GPIO assignments. Camera live video was user-confirmed after the direct-ground update; MAIN continuity was recorded in outputs/camera-fix/direct_ground_combined_06.txt. This reference does not measure physical contact resistance or voltage.
