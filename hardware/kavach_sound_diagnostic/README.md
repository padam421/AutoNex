# KAVACH microphone fault isolation

The user's full-system screenshot shows AO min=0, max=0, peak-to-peak=0,
and DO HIGH in every sampled slot. It does not yet establish a sound
response. The module power LED does not verify its outputs or the ESP32
connections. Exact header order cannot be confirmed from the photos.

## Wiring with USB and battery disconnected

Read the real module labels, not jumper colors or a generic pin order:

| Sound module | Destination |
| --- | --- |
| VCC / + | NAYI 5/4, shared ESP32 3V3 |
| GND / G | NAYI 60/5, common ESP32 GND |
| AO / A0 | ESP32 D34 / GPIO34 |
| DO / D0 | ESP32 D14 / GPIO14 |

NAYI is the LED-side breadboard terminal half. Count each row's five holes
from the central trench outward. Row 5 and row 60 are separate groups.
PURANI row 50 remains 5 V and must not power this direct-GPIO test.
The full-system pin mapping and existing IR/MPU/HC-SR04 wiring are unchanged.

Re-seat all four microphone jumpers; replace a suspect jumper one at a
time. The board's power LED alone cannot prove a common signal ground.
If a multimeter is available, measure DC volts across the MODULE VCC and
GND with USB connected: expect approximately 3.3 V. Keep probes on their
named pads only and disconnect USB before altering wires. Never measure
resistance/continuity on the powered circuit.

## Standalone diagnostic test

Open kavach_sound_diagnostic.ino. Select ESP32 Dev Module and its port
(COM6 in the latest screenshot), upload after checking wiring, and open
Serial Monitor at 115200 baud. It requires no extra libraries.

This sketch runs sound only. It holds LED25 and BC547 relay driver33 LOW,
so the old distance alarm is DISABLED during this test. It keeps the
HC-SR04 trigger LOW and does not poll MPU/IR. No existing wires need to
be removed just to run it.

1. Wait for the DIAGNOSTIC V1 banner. Keep quiet for 5 seconds and note
   several AO min/max/P2P lines.
2. Clap near the microphone repeatedly at roughly 10-15 cm, or say a
   sustained aa for 3 seconds; do not touch the mic or blow into it.
3. Compare several quiet and noisy lines. Look for a repeatable AO
   amplitude response and/or DO transitions correlated with sound.
   Noise or an edge from moving a wire is not a microphone verification.
4. Gently adjust the blue potentiometer in small increments while
   repeating the test, without shorting pads with the screwdriver.
   Seek a setting where the module signal LED reacts to sound rather
   than staying permanently on. Neither rotational direction nor DO
   polarity is assumed. Do not force the end stop. The pot normally
   sets the comparator threshold, not analog amplification.
5. If the signal LED responds but DO/edges do not, inspect the DO-to-D14
   jumper and actual ESP32 pin. If AO stays zero, check the AO-to-D34
   path separately; threshold adjustment alone does not verify AO.

The code reports once per approximately 1 second. AO uses 12-bit ADC at
11 dB attenuation; raw range is 0-4095. It samples faster than the earlier
1 ms-per-sample combined sketch, with a 1 ms yield every 64 samples.
DO CHANGE interrupt counting continues between analog samples and serial
reports. Counts include both transitions, comparator chatter and noise;
they are NOT clap counts. No maximum pulse-rate accuracy is claimed.
The interrupt only increments a protected counter. Main-loop snapshots
use the matching critical section. Fixed levels cannot prove a connection.
ADC values below the ESP32's useful input range can also read as zero.

## Optional reference-input test if AO remains exactly zero

Use only if a 10k ohm resistor is available and the wiring is understood.
Disconnect USB BEFORE every change. Disconnect the SOUND MODULE's AO
wire completely from ESP32 D34 so its output cannot be driven by a rail.
Leave the standalone diagnostic sketch loaded.

1. D34 -> 10k resistor -> ESP32 GND. Connect USB: AO should be near zero.
2. Disconnect USB. Replace that one reference with D34 -> 10k resistor
   -> ESP32 3V3. Connect USB: AO should be near the upper end of the ADC
   range, often saturated. Exact 4095 is not required. Never use VIN/5 V.
3. Disconnect USB. Remove the temporary resistor/reference connection
   completely and restore sound AO -> D34 before testing the mic again.

Only ONE reference connection is installed at a time. This test checks
the ESP32 input/reference path, not the mic. If D34 responds correctly to
both references but mic AO remains zero with correct 3V3 power, correct
ground and known-good AO jumper, suspect the module's pin identification,
mic/output circuit or a faulty module. Further measurements are needed
before declaring the component faulty. Do not raise its supply to 5 V
while AO or DO are directly connected to ESP32 GPIO.

Return to ../kavach_sound_test/kavach_sound_test.ino after resolving the
sound input and recheck the older distance/IR/MPU tests.

## Sources

- Similar LM393 microphone module: analog output, threshold output, pot:
  https://sensorkit.joy-it.net/en/sensors/ky-037
- ESP32 ADC API and usable input range:
  https://docs.espressif.com/projects/arduino-esp32/en/latest/api/adc.html
- ESP32 GPIO CHANGE interrupts:
  https://docs.espressif.com/projects/arduino-esp32/en/latest/api/gpio.html

## Validation

Arduino CLI 1.5.1 compilation passed for esp32:esp32:esp32 with ESP32 core
3.3.12: 282380 bytes program storage and 22700 bytes static RAM. No upload
was performed by the assistant. Hardware diagnosis still requires the
user's physical tests.
