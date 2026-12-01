# KAVACH reflective sensor addition bench test

Target: ESP32 Dev Module (`esp32:esp32:esp32`), ESP32 core 3.3.12.
Library: MPU9250_WE 1.2.17 (MPU6500_WE).

This standalone extension of ../kavach_sound_test keeps all previous sensor
reports, fast sound ADC sampling and sound DO edge counting. It adds raw
analog/digital reports for a TCRT5000-style reflective module. Only the old
distance rule controls the LED/relay/buzzer; no optical alarm is assumed.

## Identify the actual module before wiring

The user's remaining long blue four-pin module resembles a TCRT5000/MH
reflective module: blue threshold pot, LM393, dual status LEDs and four
sensor solder joints at the opposite end from VCC/GND/DO/AO. Its sensing
face is hidden in the submitted photos, so this is a visual inference,
not a confirmed part number or manufacturer identification.

Turn it over. Apply these instructions only after confirming the black
TCRT5000-style housing with adjacent emitter/receiver windows, its marking
where available, and readable MODULE labels VCC/GND/DO/AO. A single round
flame receiver or U-shaped slot sensor requires its own identification and
test. Do not treat four bare component leads as a module VCC/GND/DO/AO header.
If the head or labels do not match, leave it disconnected and obtain a
clear photo of that face before applying power. Do not test with a flame.

## Exact wiring for the previously supplied breadboard layout

Disconnect USB and battery for ALL wiring changes. NAYI is the LED terminal
half; PURANI is the three-resistor terminal half. Count each numbered row's
five holes from the centre trench outward. These are separate terminal
groups, not long power rails. NAYI 10 is electrically separate from the
HC-SR04 Echo divider on PURANI 10.

Before following these numbers, confirm NAYI row 10 is entirely empty,
NAYI 5/5 is free, and ESP32 D35/D13 are unused. If this differs from the
actual build, do not overwrite an occupied group or guess substitutions.

The existing NAYI row 60 is full. Extend it by relocating only sound GND:

1. Move SOUND GND's breadboard end from NAYI 60/5 to NAYI 10/2.
   The other end remains on the SOUND MODULE GND pin.
2. Add a male-to-male jumper NAYI 60/5 -> NAYI 10/1.
3. New reflective module GND -> NAYI 10/3.

Thus ESP32/common GND -> NAYI 60 -> jumper -> NAYI 10 -> sound and reflective
GND. The old row 60/1 through /4 connections remain in place.

| New module's printed label | Destination |
| --- | --- |
| VCC | NAYI 5/5, existing 3V3 junction |
| GND | NAYI 10/3, extended common ground |
| AO / A0 | ESP32 GPIO35 / D35 (ADC1 input) |
| DO / D0 | ESP32 GPIO13 / D13 |

NAYI row 5 is now /1 ESP32 3V3, /2 MPU VCC, /3 old IR VCC, /4 sound VCC,
/5 reflective VCC. PURANI row 50 remains the separate 5 V junction. Keep the
new module at 3.3 V while its outputs connect directly to the ESP32. Do not
connect it to VIN/5 V or battery power. Pin order is determined by the actual
printed labels, not orientation or jumper colour. Required new jumpers:
two female-to-male for VCC/GND, two female-to-female for AO/DO, and one
male-to-male ground bridge. Existing sound-GND jumper is relocated.

Existing pins: MPU SDA21/SCL22, HC-SR04 Trig27/Echo26 through the unchanged
divider, LED25, BC547 relay33, old obstacle IR32, sound AO34/DO14.

## Upload and test

1. Inspect identity, labels, separate 3V3/GND rows and all new connections.
2. Open kavach_reflective_test.ino, select ESP32 Dev Module and the connected
   port (COM6 in the user's latest screenshot), then upload.
3. Open Serial Monitor at 115200 baud. Keep MPU flat/still for calibration.
   Confirm `KAVACH ALL SENSOR BENCH V3 - REFLECTIVE RAW TEST` appears.
4. Put a flat target around 40 cm from HC-SR04; confirm buzzer is physically
   quiet and distance command OFF so it does not contaminate sound tests.
5. Aim the NEW sensor's paired optical face at a white card about 2-5 mm
   away. Do not cover the module status LEDs or aim at the blue pot.
   Hold for 2 seconds; note `REFLECT AO raw(avg16)` and `DO raw`.
6. At the same gap, move a matte black tape patch on the card under the
   optical head. Hold 2 seconds and compare. Repeat white/black five times.
   Visible black is not guaranteed to absorb IR: try another matte material
   if contrast is weak. Do not assume a fixed number, direction or polarity.
7. If AO changes repeatedly but DO does not, gently adjust the threshold pot
   in small increments until white/black toggle DO. Do not force end stops.
   If nothing changes, check power/ground and AO-to-D35/DO-to-D13 with USB
   removed before each wiring change. Remain at 3.3 V.
8. Recheck old IR with a card, distance with 10 cm ON/40 cm OFF, sound with
   quiet/repeated claps while buzzer stays OFF, and MPU after calibration.

Analog reporting averages 16 raw 12-bit samples on GPIO35 after discarding
the first conversion following a channel change. GPIO34 likewise discards
one conversion before the unchanged 500 ms sound window. DO is only a raw
snapshot on GPIO13; it is not an interrupt pulse count. The sound CHANGE
interrupt still runs between reports. Fixed inputs do not prove connection
health; unconnected GPIO35 can float and DO HIGH can be its pull-up.

This is a slow white/black reflection bench test, not validated crack/gap
detection or wheel speed measurement. No raw level means 'track safe'.
MPU temperature remains chip temperature, not a separate ambient sensor.

## Latest prior test evidence

The user's V2 screenshot shows distance 2.0-3.9 cm with alert command ON,
MPU values, old IR HIGH, sound P2P=2019 and DO edges=2. The buzzer command
was ON, so this screenshot alone cannot separate clap response from buzzer
sound. Old IR HIGH alone is not a new white/card transition test. Earlier
user reports described the old IR and distance/relay tests as working.

## References

- Similar four-pin module, 3.3-5 V and threshold adjustment (manufacturer):
  https://www.sunfounder.com/products/tcrt5000-line-tracking-sensor
- Actual TCRT5000 component geometry, reflection principle and distance:
  https://www.vishay.com/docs/83760/tcrt5000.pdf
- ESP32 ADC raw readings:
  https://docs.espressif.com/projects/arduino-esp32/en/latest/api/adc.html

## Validation

Arduino CLI compilation passed on 6 November 2026 for `esp32:esp32:esp32`
with core 3.3.12 and MPU9250_WE 1.2.17: 314000 bytes program storage and
24268 bytes static RAM. No board upload was performed by the assistant.

Board upload, actual module identity and physical tests remain pending.
