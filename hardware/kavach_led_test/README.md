# KAVACH distance LED bench test

Target: ESP32 Dev Module. Library: MPU9250_WE 1.2.17 (MPU6500_WE).
Uses the motion and ultrasonic wiring from ../kavach_mpu6500_hcsr04_test/README.md.

## LED wiring

ESP32 D25 -> 220 ohm resistor -> LED anode (long leg).
LED cathode (short leg / flat side) -> common ground.
Build this branch in the unused terminal half of the breadboard.
The resistor's ends must be in separate connected groups, and the LED's
two legs must also be in separate groups. Share only the existing GND group
with the ultrasonic divider; do not connect D25 to the Echo group.

## Behavior

- On each startup, LED blinks three times (250 ms on / 250 ms off).
- Keep the MPU flat, component side / +Z upward and still during calibration.
- After startup, LED is on when a received echo indicates at most 20 cm.
- LED is off above 20 cm and on echo timeout. Timeout means unknown distance,
  not confirmation that no obstacle exists.
- Serial Monitor at 115200 baud reports LED command, distance, acceleration,
  rotation and chip temperature. LED status text reports the commanded output;
  it does not electrically confirm that the LED lights.
- Reset after correcting a lost MPU connection. The I2C acknowledgement check
  does not validate every sensor register read.

This is an interactive bench test, not a validated safety alert system.
Prepared from the previously uploaded two-sensor sketch. Verify this new sketch
in Arduino IDE before upload; compilation and the physical LED test are pending.
