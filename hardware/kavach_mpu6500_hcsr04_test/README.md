# MPU6500 and HC-SR04 bench test

Arduino target: ESP32 Dev Module (`esp32:esp32:esp32`).
Library checked locally: MPU9250_WE 1.2.17 by Wolfgang Ewald.
The user's motion module reports WHO_AM_I = 0x70, so this sketch uses
`MPU6500_WE` even though the PCB is labelled MPU6050.

## Wiring

| Part | Connection |
| --- | --- |
| Motion VCC / GND | ESP32 3V3 / GND |
| Motion SDA / SCL | ESP32 D21 / D22 |
| HC-SR04 Trig | ESP32 D27 |
| HC-SR04 VCC | DevKit VIN, USB 5V rail |
| HC-SR04 GND | Common breadboard ground |
| HC-SR04 Echo | Point 1, before R1; never directly to D26 |
| ESP32 D26 | Point 2, between R1 and R2 |

Resistor chain: Echo / Point 1 -> R1 2.2k -> Point 2 (D26)
-> R2 2.2k -> R3 1k -> Point 3 (common ground).
Both ESP32 GND and HC-SR04 GND connect to Point 3.
The nominal divider output is 5 * 3.2 / (2.2 + 3.2), about 2.96 V.

Complete and inspect wiring with USB and battery disconnected.
Do not replace the existing motion sensor's 3.3 V supply with 5 V.

## Running

Use Verify first; verification does not need a connected board.
After wiring inspection, upload and open Serial Monitor at 115200 baud.
Keep the motion sensor flat, with +Z pointing upward, and still
during startup calibration until the Done message.
The sketch reports distance in cm, acceleration in g, rotation in deg/s,
and the motion chip's internal temperature (not ambient temperature).
Distance uses a nominal sound speed of 343 m/s and is not temperature compensated.
A pulse timeout prints no echo instead of a misleading zero distance.
Ultrasonic cycles are spaced at least 500 ms apart.
A failed motion sensor initialization is reported and does not stop
the distance test. An I2C address acknowledgement is checked before each
motion sample; lost acknowledgement suppresses motion readings and is reported.
This is not full per-register read validation, so intact I2C wiring is required.
Reset after fixing a lost motion sensor connection.
This sketch requires no Wi-Fi, cloud or extra sensor library.
