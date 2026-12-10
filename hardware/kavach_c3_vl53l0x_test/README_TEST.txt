C3 + VL53L0X first sensor test
============================
Board: actual HW-466AB ESP32-C3 SuperMini, USB serial COM7 when prepared.
Pins: sensor VIN -> C3 3V3; GND -> G; SDA -> GPIO6; SCL -> GPIO7.
Existing button remains GPIO4 -> button -> GND (INPUT_PULLUP).

This bench firmware preserves the existing Wi-Fi button journal endpoint.
It adds USB distance/status output and GET /api/tof on the existing Wi-Fi network.
It does not control the train motor.

Build: ESP32C3 Dev Module; USB CDC On Boot enabled.
Espressif Arduino core 3.3.12; Pololu VL53L0X 1.3.1.
Library source: https://github.com/pololu/vl53l0x-arduino
Library ZIP SHA256: ec5dedc3be0af0ace3dba598aa501c3b22753602dd83c6878d4a168a18a7c74a

Expected console: TOF status=OK distance_mm=... raw_status=11 ...
NO_SENSOR_AT_0x29: power OFF before inspecting four sensor connections.
INVALID_RANGE: target may be outside usable range or have insufficient signal.
I2C_READ_ERROR / RANGE_TIMEOUT: do not treat old values as current distance.
Raw sensor status 11 is a hardware completion indication; this is not a
calibrated accuracy result or a safety-certified braking controller.

Keep Wi-Fi local header and original flash backup private. They can contain credentials.
Live wiring and sensor backside were not visually inspected after soldering.

Observed result on 2026-12-02
-----------------------------
Compile succeeded: program 1,033,463 bytes (78%); global RAM 39,760 bytes (12%).
Connected device: ESP32-C3, embedded 4 MB flash, USB-Serial/JTAG, COM7.
Original affected firmware region (0x000000..0x14FFFF) was backed up using ROM read.
Backup SHA256: 49fd7254181efcad3921fd7679ca5f1ac0ace66a5b86aa188c6fc925e0fa7979
Original and new partition layouts matched.
ROM-mode upload completed and all four written regions passed device hash verification.

USB runtime: code is running, button reports CHHODA with count 0.
VL53L0X NOT DETECTED: address 0x29 returned I2C error 2 (address NACK).
No distance measurements are available. No button-press or distance-accuracy test passed yet.
Next: USB OFF; inspect photos of both ends of all four wires and sensor backside.
Do not hot-swap wires while powered. No alternate pin mapping has been tried.

Local test dependencies are in libraries/VL53L0X-1.3.1.
USB capture helper: capture_serial.ps1. Read output after closing Arduino Serial Monitor.
Windows compilation requires the installed compiler outside the restricted app sandbox;
--jobs 2 avoids excessive parallel compiler load. Existing build directory can be reused.

Project-folder usage
--------------------
Arduino IDE: install VL53L0X by Pololu version 1.3.1 through Library Manager.
Select ESP32C3 Dev Module and enable USB CDC On Boot.
The local Wi-Fi header is ignored by the repository; do not publish it.
Current result is sensor NOT DETECTED, not a completed hardware test.

Cached build, verified dependency, USB capture helper and private recovery backup:
C:\Users\Padam Kishore\.codex\visualizations\2026\11\05\01a1a992-d2c9-7782-9d81-38edb4a4170c\kavach-c3-vl53l0x-test
