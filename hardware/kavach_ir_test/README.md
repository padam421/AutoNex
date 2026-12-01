# KAVACH IR addition bench test

Target: ESP32 Dev Module, esp32:esp32:esp32.
Library: MPU9250_WE 1.2.17 (MPU6500_WE).

This extends the existing relay/buzzer sketch with a raw digital IR input.
The previous chat contains the user's report that the earlier setup works.
The user subsequently reported that the IR card test works. An earlier
screenshot showed IR HIGH and the latest screenshot shows IR LOW with
the reflector present. This is user-reported bench behavior, not an
independent electrical inspection of every connection.

## Wiring

Disconnect USB and any battery before changing wires. Use the existing main
ESP32 DevKit, not the separate ESP32-CAM shown in the parts photo.

| IR module printed label | Destination |
| --- | --- |
| VCC | Shared ESP32 3V3 junction |
| GND | Common ESP32 ground junction |
| OUT / DOUT / DO | ESP32 GPIO32 (D32) |

### Exact holes for the user's supplied existing layout

The user's terminology is retained: NAYI = LED terminal half; PURANI =
three-resistor terminal half. Count holes from the centre trench outward.
`NAYI 5/1` means printed row 5, LED-side terminal half, first hole from the
trench. It is not a power rail and is not ESP32 GPIO5.

Use this assignment only after confirming NAYI row 5 is completely empty
and NAYI 60/4 is free. These are unoccupied in the supplied connection table.

| Connection | Exact destination |
| --- | --- |
| ESP32 3V3 | NAYI 5/1 |
| MPU VCC, replacing the direct power jumper | NAYI 5/2 |
| IR VCC | NAYI 5/3 |
| IR GND | NAYI 60/4 |
| IR OUT | ESP32 D32 |

NAYI 60/4 shares the existing ground group: 60/1 LED cathode, 60/2 common
ground jumper, 60/3 BC547 emitter ground. Other existing wires stay in place.
PURANI row 50 is the existing 5 V junction and must remain separate from
the new 3V3 group. Required jumpers: four female-to-male and one
female-to-female. The old direct MPU VCC jumper can be reused for IR OUT
if it is female-to-female.

Corrected generated illustration: ../../photos/21_ir_addition_wiring.png.
It shows enlarged row groups only, not a full physical pinout or proof of
the current wiring. Actual component pin labels determine connections.

Read the actual printed labels; do not infer header order from orientation.
The photo resembles a common three-pin reflective obstacle module, but does
not identify a manufacturer or guarantee its exact specification. Start with
3.3 V. Do not change to 5 V if it fails to switch without checking the module
and its output level first. ESP32 GPIO must not receive a 5 V output.

If 3V3 is occupied by the motion sensor, create a junction in a completely
unused five-hole connected breadboard group: ESP32 3V3, motion VCC, IR VCC.
Use female-to-male jumpers from the module/ESP32 headers to the breadboard;
replace the existing direct motion-VCC jumper if its end is female-to-female.
Keep that group separate from the existing 5 V supply and ground groups.
Expand ground through another unused connected group if necessary.
Do not put VCC and GND into the same connected group or put two wires in
one breadboard hole. Check split power rails before relying on continuity.

Existing pin map:

| Function | ESP32 pin |
| --- | --- |
| Motion SDA / SCL | 21 / 22 |
| HC-SR04 Trig | 27 |
| HC-SR04 Echo, after existing voltage divider | 26 |
| LED, through existing 220 ohm resistor | 25 |
| Existing BC547 relay driver, through base resistor | 33 |
| New IR digital input | 32 |

Keep the existing HC-SR04 Echo divider: Echo -> 2.2k -> GPIO26 junction
-> 2.2k -> 1k -> common GND. Its nominal output is about 2.96 V at 5 V Echo.

## Test

1. Wire the new IR branch with all power disconnected and check labels.
2. Open kavach_ir_test.ino in Arduino IDE. Select ESP32 Dev Module and the
   existing board's port, Verify, then Upload after wiring inspection.
3. Open Serial Monitor at 115200 baud. Keep the motion module flat and still
   during startup calibration. The LED should blink three times at startup.
4. Hold a white card a few centimetres in front of the IR emitter/receiver
   pair, then remove it. Compare the module indicator and `IR raw` 0/1.
   Adjust the blue potentiometer gently in small increments if needed;
   do not force its end stop. Test indoors, away from strong sunlight.
5. Many such modules go LOW on reflection. Confirm the actual polarity by
   moving the card; this sketch deliberately reports raw levels.
6. Repeat card present/absent five times. Then recheck the earlier ultrasonic
   alert: a flat book at 10 cm should command LED/buzzer ON; at 40 cm OFF.

The existing distance-only alert logic is preserved. IR does not operate
the relay in this first test. A HIGH raw input can also be a disconnected
wire; it does not establish that the sensor works or that a path is clear.
Echo timeout remains unknown distance and commands the old bench alert OFF.
Readings are sampled about twice a second: this is not wheel-speed firmware.
Reflection depends on the surface and lighting; this alone cannot establish
a rail crack or reliable wheel speed.

## References

- Keyestudio reflective obstacle module, 3.3-5 V (similar sensor class;
  a different board/header):
  https://wiki.keyestudio.com/Ks0051_keyestudio_Infrared_Obstacle_Avoidance_Sensor
- Espressif GPIO voltage tolerance:
  https://docs.espressif.com/projects/esp-faq/en/latest/esp-faq-en-master.pdf

## Validation

Arduino CLI 1.5.1 compilation passed with ESP32 core 3.3.12 and MPU9250_WE
1.2.17: 302752 bytes flash and 23668 bytes static RAM.
The subsequent user screenshots show the sketch running and the IR card
test was reported working. Full electrical inspection remains outside
what can be established from the screenshots.
