# MAIN ESP32 + sensors + camera: wiring wapas lagana

Yeh agreed purane breadboard layout ka reference hai. Nayi photos wire
remove karne se pehle ki hain; kai labels/holes covered hain. Is document
se current physical wiring independently verified nahi hoti. Actual printed
pin names aur numbered connected groups ko match karo, wire colour ko nahi.

Recent evidence: full wiring remove karne ke baad Windows ne Silicon Labs
CP210x USB-UART COM6 ko Status OK detect kiya. Isse external circuit/load,
loose contact ya moved USB connection investigate karna chahiye; kisi ek
sensor ko faulty, overload ko confirmed, ya board ko fully healthy nahi
maan sakte. Saare components ek saath reattach na karo.

## Har stage ka rule

1. MAIN ko bare USB board ke taur par rakhkar kavach_live_dashboard.ino upload
   karo: ESP32 Dev Module, actual port (COM6 previously), Serial Monitor closed.
2. Har wiring change se pehle USB aur battery disconnect karo.
3. Agar breadboard/module ends par purani wires lagi hain, unhein reference
   se trace karo. Initial power-junction check ke liye module supply wires
   temporarily separate rakho: MPU/IR/sound VCC, HC/relay VCC, camera 5V aur
   relay COM ko supply rows se disconnect karo. Other MAIN signal wires
   remain disconnected until their stage. Keep removed ends separate.
4. Neeche har stage ke baad USB connect karke COM port/serial check karo.
   Phir USB remove karke next stage add karo. Sensor/module signal wires
   ko VCC ke bina powered MCU se attached chhodkar test mat karo.
5. Jis stage par COM disappears, USB remove karo. Sirf us stage ki added
   connections disconnect karke previous known-working stage retest karo.
   Us module aur connectors ka clear photo lo; next modules add na karo.

## 1. Numbering aur ground/supply backbone

NAYI = LED wali terminal half. PURANI = teen Echo resistors wali half.
NAYI 10/2 = printed row 10, centre trench se doosra hole, LED half.
Har numbered row ke ek half ke 5 holes common hain; doosre half aur doosri
numbered row alag hain. Yeh terminal groups hain, long power rails nahi.

| Jumper | Connection |
| --- | --- |
| MAIN 3V3 | NAYI 5/1 |
| MAIN VIN | PURANI 50/1, USB-fed 5V group |
| MAIN GND, VIN ke paas | PURANI 55/1 |
| Ground bridge | PURANI 55/4 -> PURANI 40/2 |
| Ground bridge | PURANI 55/5 -> NAYI 60/2 |
| Ground extension | NAYI 60/5 -> NAYI 10/1 |

Module supply wires initial test mein disconnected hone chahiye. NAYI 5,
PURANI 50 aur GND groups alag hone chahiye. Existing resistors/components
neeche diye rows se differ karein toh blindly occupied hole overwrite mat
karo. USB connect karke COM check, phir USB off.

## 2. MPU module

| MPU printed pin | Connection |
| --- | --- |
| VCC | NAYI 5/2 (3V3) |
| GND | MAIN ka 3V3 ke paas wala GND, direct |
| SDA | MAIN D21 |
| SCL | MAIN D22 |

Remaining MPU pins pehle ke configuration ke mutabik free rahengi.
USB on, MPU flat/still during calibration; COM aur motion data check.
Camera off hai toh Waiting for KAVACH-CAM-TEST message expected hai.
USB off before next stage.

## 3. Existing 3-pin obstacle IR

| IR printed pin | Connection |
| --- | --- |
| VCC | NAYI 5/3 (3V3) |
| GND | NAYI 60/4 |
| OUT / DO | MAIN D32 |

USB on, COM check and card response; USB off.

## 4. Sound module

| Sound printed pin | Connection |
| --- | --- |
| VCC / + | NAYI 5/4 (3V3) |
| GND / G | NAYI 10/2 |
| AO / A0 | MAIN D34 |
| DO / D0 | MAIN D14 |

Sound GND ab NAYI 60/5 par nahi hai: 60/5 ground-extension bridge use karta
hai. Sound ground extension group NAYI 10/2 par hai. USB on, COM/raw reading
check; USB off.

## 5. LED

| Component / wire | Connection |
| --- | --- |
| 220 ohm resistor | NAYI 50/1 -> NAYI 55/1 |
| LED anode (+, normally longer leg) | NAYI 55/2 |
| LED cathode (-, body flat edge side) | NAYI 60/1 |
| MAIN D25 | NAYI 50/2 |

NAYI row50 LED-control group hai; PURANI row50 5V group hai. Inhe bridge
mat karo. USB on, COM/startup LED blink check; USB off.

## 6. HC-SR04 and its existing Echo divider

| HC-SR04 printed pin | Connection |
| --- | --- |
| VCC | PURANI 50/2 (5V) |
| GND | PURANI 40/4, same grounded group as 40/2 |
| Trig | MAIN D27 |
| Echo | PURANI 10/2, BEFORE first resistor |

| Divider component / wire | Connection |
| --- | --- |
| First 2.2k resistor | PURANI 10/1 -> PURANI 20/1 |
| Second 2.2k resistor | PURANI 20/2 -> PURANI 30/1 |
| 1k resistor | PURANI 30/2 -> PURANI 40/1 |
| MAIN D26 | PURANI 20/3, divider tap |

Echo -> 2.2k -> D26 tap -> 2.2k -> 1k -> common GND. Nominal 5V Echo
becomes about 2.96V at D26. Echo ko direct D26 par mat lagana. PURANI 40/3
par earlier crowding report tha, isliye is guide mein HC GND 40/4 chosen
hai; actual resistor legs table se match aur 40/4 free confirm karo.

USB on, COM and distance check: book about 10cm = LED command ON;
40cm = OFF. No echo = unknown, not zero. USB off.

## 7. Existing BC547 + relay + buzzer branch

If transistor/resistors breadboard par already seated hain toh existing
placement ko table se trace karo. C/B/E ko part marking/datasheet se
identify karo; different TO-92 parts ka left/right order assume mat karo.
All three transistor legs alag numbered groups mein honi chahiye.

| Existing part | Connection |
| --- | --- |
| BC547 Collector C | NAYI 20/1 |
| BC547 Base B | NAYI 21/1 |
| BC547 Emitter E | NAYI 22/1 |
| Relay IN | NAYI 20/2 |
| Emitter ground jumper | NAYI 22/2 -> NAYI 60/3 |
| Base series 1k resistor | NAYI 21/2 -> NAYI 25/1 |
| MAIN D33 | NAYI 25/2 |
| Base-emitter 10k resistor | NAYI 21/3 -> NAYI 22/3 |
| Relay VCC | PURANI 50/3 (5V) |
| Relay GND | PURANI 55/2 |
| Relay COM screw terminal | PURANI 50/4 (5V) |
| Relay NO screw terminal | Buzzer + |
| Buzzer - | PURANI 55/3 |
| Relay NC | Free |

Read actual relay COM/NO/NC printing, not upper/lower position. Relay IN is
controlled through BC547, not tied straight to MAIN D33 or permanently GND.
This uses the previously tested relay MODULE; a bare relay coil is different.

USB on, COM check and book at 10cm/40cm for real LED/relay/buzzer ON/OFF.
Keep buzzer off for sound quiet/clap comparison. USB off.

## 8. Camera LAST, normal-run wiring only

| Camera printed pin | Connection |
| --- | --- |
| 5V | PURANI 50/5, USB-fed 5V group trial |
| GND | NAYI 10/3 |
| IO0 | Free |
| U0R / U0T | Free |

MAIN EN, MAIN RX0 and MAIN TX0 remain free of temporary camera-programming
jumpers. MAIN's internal EN pull-up is sufficient; no new EN supply wire.
Camera and MAIN exchange data over Wi-Fi, not these UART wires. Existing
camera code stays installed; flash should stay 0.

USB on. Check COM then camera Wi-Fi. If camera addition alone makes COM
disappear again, power off, remove camera 5V AND GND (no other camera wires
present), and retest prior stage. This points to that branch, its connection
or the shared power path; it does not prove the camera itself is faulty.
Do not keep retrying under a USB fault. A verified separate regulated camera
5V arrangement may be needed; do not connect a second positive supply to the
USB-fed VIN bus, or wire the loose battery/boost board without checking its
output and power topology.

## Final reference: MAIN ESP32 pins

| MAIN pin | Destination |
| --- | --- |
| VIN | PURANI 50/1 |
| GND near VIN | PURANI 55/1 |
| 3V3 | NAYI 5/1 |
| GND near 3V3 | MPU GND |
| D21 / D22 | MPU SDA / SCL |
| D27 | HC-SR04 Trig |
| D26 | PURANI 20/3 Echo divider tap |
| D25 | NAYI 50/2 LED resistor branch |
| D33 | NAYI 25/2 BC547 base-resistor branch |
| D32 | IR OUT |
| D34 / D14 | Sound AO / DO |
| EN / RX0 / TX0 | No temporary external jumper |

## Combined browser view

After all stages remain connected, Serial Monitor 115200 will print
OPEN COMBINED PAGE: http://192.168.4.x/ with the actual DHCP address. Phone
joins KAVACH-CAM-TEST / your train Wi-Fi password, stays connected without Internet, and
opens MAIN's printed URL. Press Start video on that page. MAIN and one phone
use the camera AP's two slots; disconnect other Wi-Fi clients.

If code was uploaded while MPU absent, power-cycle after reconnecting the
MPU so startup detection/calibration runs again. Do not reupload for every
stage. Take a screenshot/photo at the first failing stage instead.

## Sources and limits

- Existing project sketches/README pin assignments and the earlier agreed
  row layout. Physical reconnection and diagnosis remain user tests.
- BC547 pin-role reference (match the actual package/manufacturer):
  https://www.onsemi.com/pdf/datasheet/bc546-d.pdf
- ESP32 DevKit reset, UART and USB-fed supply topology:
  https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_sch.pdf
- Similar camera board 5V power specification:
  https://wiki.dfrobot.com/dfr0602/
