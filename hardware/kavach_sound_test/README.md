# KAVACH sound addition bench test

Arduino target: ESP32 Dev Module (`esp32:esp32:esp32`).
Library: MPU9250_WE 1.2.17, using MPU6500_WE for the existing motion module.
This is a separate extension of `../kavach_ir_test`; older sketches stay intact.
V2 integrates the faster ADC sampling and interrupt-counted sound DO edges
from the standalone diagnostic, while restoring distance/IR/MPU reporting
and the existing distance-controlled LED/relay/buzzer.

## Wiring

Disconnect USB and battery before changing wires. Use the red microphone
module with analog and digital outputs. Read its printed labels; do not
infer header order from a drawing or from another module.

| Sound module printed label | Connection |
| --- | --- |
| VCC / + | NAYI 5/4, existing 3V3 junction |
| GND / G | NAYI 60/5, existing common ground |
| AO / A0 (analog output) | ESP32 D34 / GPIO34, ADC1 |
| DO / D0 (digital output) | ESP32 D14 / GPIO14 |

NAYI means the LED-side terminal half of the breadboard. Count the five
holes from the centre trench outward. `5/4` means printed row 5, fourth
hole from the trench, not ESP32 GPIO5 or a power rail.
Confirm NAYI 5/4 and 60/5 are free before use.

Existing NAYI row 5: /1 ESP32 3V3, /2 MPU VCC, /3 IR VCC.
Existing NAYI row 60: /1 LED cathode, /2 common-ground jumper,
/3 BC547 emitter-ground jumper, /4 IR GND.
All other working wiring stays in place. The old PURANI row 50 is 5 V;
keep it separate from the new 3V3 sound supply. Do not raise the sound
module supply to 5 V without checking output levels/level conversion.

Use two female-to-male jumpers for VCC/GND to breadboard and two
female-to-female jumpers for AO/DO to the ESP32.

Existing ESP32 pins remain: MPU SDA21/SCL22, HC-SR04 Trig27 and Echo26
through its existing divider, LED25, BC547 relay driver33, IR32.
GPIO34 is input-only and is used here only as an analog input.

Wiring illustration: ../../photos/23_sound_addition_wiring_v2.png.
The illustration is a guide; actual component labels and the physical
hole locations determine the connections.

## Upload and physical test

1. Check all four new connections with power disconnected.
2. Open `kavach_sound_test.ino`, select ESP32 Dev Module and its COM port,
   reconnect USB and upload after wiring inspection.
3. Open Serial Monitor at 115200 baud. Keep the MPU flat and still while
   it calibrates; the old startup LED blinks three times.
4. Put a flat target more than 40 cm from the HC-SR04 and confirm the
   existing LED/buzzer command is OFF. Keep the physical buzzer quiet
   while testing the microphone so it does not dominate the readings.
5. Stay quiet for several output windows and note `SOUND AO` min/max and
   peak-to-peak. Then clap repeatedly near the microphone or say a
   sustained `aa` without touching it. Compare several quiet/noisy windows.
   A repeatable change supports a sound response; no fixed ADC threshold
   or expected numeric amplitude is assumed.
6. Compare `SOUND DO` raw state and `edges` as well. If the
   module's threshold potentiometer is present, adjust it gently in small
   increments while repeating the sound. Do not force its end stop.
   Do not assume the potentiometer adjusts analog gain or a particular
   digital polarity for this unidentified board.
7. Recheck IR card response and the earlier distance alert with a book at
   10 cm (ON) and 40 cm (OFF).

## What the code reports

The startup banner is `KAVACH ALL SENSOR BENCH V2`. Unlike the standalone
`KAVACH SOUND DIAGNOSTIC V1`, this sketch reports all currently wired sensors.
The old 500 ms idle delay is replaced with a 500 ms sound sampling window.
ADC resolution is 12 bits; GPIO34 attenuation is set to ADC_11db supported
by the installed ESP32 core. AO min, max, last and peak-to-peak values are
raw ADC counts, not volts, dB, calibrated sound pressure or audio recordings.
Digital raw state and interrupt edge counts describe DO.
There is no assumed active polarity and sound does not control the relay.

Analog sampling yields for 1 ms every 64 samples, matching the standalone
diagnostic sampling method. It is not continuous audio acquisition or
calibrated timing. AO sampling gaps occur during ultrasonic ranging, motion
reads, serial printing and calibration. Repeat claps or use a sustained voice
so one event is not easily missed.

DO CHANGE interrupt counting starts after calibration and continues during
the main-loop ranging, motion reads and serial output. The ISR only increments
a counter protected by matching critical sections. `edges` is the unsigned
counter difference since the previous sound report; that elapsed interval is
printed separately from the 500 ms AO sampling window. Counts include both
transitions, comparator chatter and noise, so they are NOT clap counts. No
maximum pulse-rate accuracy is claimed. Sound and IR still only report raw
inputs; they do not activate the relay.

Fixed AO or DO levels cannot establish connection health. DO has a weak
ESP32 pull-up, so HIGH can also mean a disconnected signal. Analog extremes
or changing ADC noise alone do not prove the microphone works.
The distance-only bench alert is preserved: no Echo means unknown distance
and retains the old OFF command, not a declaration of a clear path.

## Validation

The earlier combined sketch showed AO zero and DO HIGH. After switching to
the standalone diagnostic, the user's latest clap screenshot shows P2P=2161
with edges=2 and another P2P=1830. This supports a sound response in that
test; it does not establish calibrated amplitude, clap counts or a fixed
trigger threshold. V2 restores the other sensor tests using the improved
sampling method. Board upload and combined physical tests are still pending.

V2 compilation passed on 6 November 2026 with Arduino CLI 1.5.1, ESP32
core 3.3.12 and MPU9250_WE 1.2.17 for `esp32:esp32:esp32`: 313564 bytes
program storage and 24268 bytes static RAM. No board upload was performed.

For microphone fault isolation, keep ../kavach_sound_diagnostic/README.md
and its standalone sketch available. Loading that diagnostic intentionally
stops the distance/IR/MPU reporting and disables the distance alarm.

## API references

- https://docs.espressif.com/projects/arduino-esp32/en/latest/api/adc.html
- https://docs.espressif.com/projects/arduino-esp32/en/latest/api/gpio.html
