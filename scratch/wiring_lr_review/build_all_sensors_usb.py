from pathlib import Path

root = Path(__file__).resolve().parents[2]
source_dir = root / 'hardware' / 'kavach_live_dashboard'
target = root / 'hardware' / 'kavach_all_sensors_usb'
target.mkdir(parents=True, exist_ok=True)
source = (source_dir / 'kavach_live_dashboard.ino').read_text(encoding='utf-8')
header = (source_dir / 'dashboard_page.h').read_text(encoding='utf-8')
embedded = header[header.index('const char DASHBOARD_PAGE[]'):]
source = source.replace('#include "dashboard_page.h"', embedded.rstrip())
source = source.replace('const uint32_t REPORT_INTERVAL_MS = 500;',
                        'const uint32_t REPORT_INTERVAL_MS = 1000;')
source = source.replace('KAVACH MAIN LIVE DASHBOARD V1',
                        'KAVACH ALL SENSORS USB V1')
source = source.replace('  Serial.println("Joining camera Wi-Fi; sensor sampling continues even while disconnected.");',
    '  Serial.println("USB Serial Monitor: 115200 baud. All readings print together every ~1 second.");\n'
    '  Serial.println("Joining camera Wi-Fi; USB readings work even when the camera is absent.");')
printer = r'''
void printReadingsSerial() {
  const SensorReading &r = latest.sensor;
  const SoundWindow &s = latest.sound;
  Serial.printf("\n=== KAVACH ALL SENSORS | packet %lu | sound window %lu ms ===\n",
                static_cast<unsigned long>(latest.sequence),
                static_cast<unsigned long>(latest.windowMs));
  if (r.distanceValid) Serial.printf("HC-SR04 distance : %.1f cm\n", r.distanceCm);
  else Serial.println("HC-SR04 distance : UNKNOWN (no Echo; check target/wiring)");
  Serial.printf("IR raw input     : %d / %s\n", r.irRaw, r.irRaw == LOW ? "LOW" : "HIGH");
  if (r.motionValid) {
    Serial.printf("MPU accel [g]    : X=%+.3f  Y=%+.3f  Z=%+.3f\n",
                  r.acceleration.x, r.acceleration.y, r.acceleration.z);
    Serial.printf("MPU gyro [deg/s] : X=%+.2f  Y=%+.2f  Z=%+.2f\n",
                  r.rotation.x, r.rotation.y, r.rotation.z);
    Serial.printf("MPU chip temp   : %.1f C (not room temperature)\n", r.chipTemperature);
  } else {
    Serial.println("MPU             : UNAVAILABLE; check 3V3/GND/SDA21/SCL22, then restart MAIN");
  }
  if (s.samples > 0) {
    Serial.printf("Sound AO raw    : last=%d  min=%d  max=%d  P2P=%d\n",
                  s.last, s.minimum, s.maximum, s.maximum - s.minimum);
  } else {
    Serial.println("Sound AO raw    : UNAVAILABLE (no samples)");
  }
  Serial.printf("Sound DO raw    : %d | signal edges=%lu | samples=%lu\n",
                latest.soundDo, static_cast<unsigned long>(latest.edges),
                static_cast<unsigned long>(s.samples));
  Serial.printf("LED/relay/buzzer: %s COMMAND (physical output not measured)\n",
                r.alertCommand ? "ON" : "OFF");
  Serial.println(wifiWasConnected
      ? "Camera network  : CONNECTED (video: open the combined page)"
      : "Camera network  : NOT CONNECTED; USB sensor readings continue");
}

'''
source = source.replace('void printAddress() {', printer + 'void printAddress() {')
source = source.replace('    Serial.println(telemetryJson());',
                        '    printReadingsSerial();')
assert '#include "dashboard_page.h"' not in source
assert source.count('void printReadingsSerial()') == 1
assert source.count('    printReadingsSerial();') == 1
assert 'Serial.println(telemetryJson())' not in source
intro = '''/*
  PROJECT-KAVACH - MAIN ESP32 Dev Module - ALL SENSORS USB V1
  Open/upload THIS .ino to MAIN, not to ESP32-CAM.
  Self-contained sketch: browser dashboard is embedded below.
  Library already used in this project: MPU9250_WE 1.2.17 (MPU6500_WE).
  USB readings: Serial Monitor 115200 baud, one complete group per ~1 sec.
  Camera keeps its existing KAVACH-CAM-TEST firmware. No UART link.

  L/R empty-board layout from the user's 11 November photos:
  MAIN 3V3 -> L60-H1; MAIN VIN -> L50-H1; MAIN GND -> L55-H1.
  Ground bridges: L55-H5 -> L45-H1; L45-H5 -> R20-H2;
                  R20-H4 -> R27-H1; L33-H2 -> R27-H3.
  MPU: 3V3 L60-H2, GND L55-H2, SDA21, SCL22.
  HC: 5V L50-H2, GND R20-H3, Trig27, Echo R5-H2.
  Echo divider: R5-H1--2.2k--R10-H1; R10-H2--2.2k--R15-H1;
                R15-H2--1k--R20-H1; GPIO26 -> R10-H3.
  LED: GPIO25 -> R23-H2; R23-H1--220ohm--R26-H1;
       anode R26-H2, cathode R27-H2.
  IR: 3V3 L60-H3, GND L55-H3, OUT32.
  Sound: 3V3 L60-H4, GND L55-H4, AO34, DO14.
  BC547: C L35-H1, B L34-H1, E L33-H1. Confirm actual pinout.
  GPIO33 -> L30-H2; L30-H1--1k--L34-H2;
  L34-H3--10k--R27-H4; relay IN -> L35-H2.
  Relay: VCC L50-H3, GND L45-H2, COM L50-H4, NO buzzer+.
  Buzzer- -> L45-H3; NC free.
  Camera: 5V L50-H5, GND beside camera 5V -> L45-H4.
  Camera IO0/U0R/U0T free; MAIN EN/RX0/TX0 free.
  Disconnect USB/battery before changing wiring. Camera shared 5V is
  a bench trial; stop if USB disappears, either board resets or power fails.
  Alert rule retained: measured <=20 cm ON, otherwise OFF; no Echo UNKNOWN.
  Raw IR/sound and GPIO output commands do not prove physical module health.
*/
'''
(target / 'kavach_all_sensors_usb.ino').write_text(intro + source, encoding='utf-8')
print(target / 'kavach_all_sensors_usb.ino')
