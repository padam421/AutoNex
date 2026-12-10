/*
  PROJECT-KAVACH - MAIN ESP32 Dev Module - V6 REMOTE MOTOR RELAY + INDEPENDENT BUZZER
  Open/upload THIS .ino to MAIN, not to ESP32-CAM.
  MAIN serves the readings API. The laptop simulator hosts the hardware dashboard.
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
  Original 3-pin obstacle IR: VCC L60-H3 (3V3), GND L55-H3,
  OUT / DO -> GPIO32. Remove the replacement 4-pin module and AO wire.
  IR is a raw digital input; verify HIGH/LOW with card present/absent.
  Sound: 3V3 L60-H4, GND L25-H2, AO34, DO14.
  Current GND branch: L55-H4 -> L25-H1; L25-H2 sound GND;
                      L25-H3 toggle COM; toggle outer -> GPIO13 (D13).
  BC547: C L35-H1, B L34-H1, E L33-H1. Confirm actual pinout.
  GPIO33 -> L30-H2; L30-H1--1k--L34-H2;
  L34-H3--10k--R27-H4; relay IN -> L35-H2.
  Relay contacts: factory motor M1 -> COM, NO -> motor M1, NC free.
  GPIO18 drives the separate active buzzer through its transistor. Mute only controls sound.
  Camera: 5V L50-H5, camera GND -> MAIN GND beside 3V3.
  Normally-open manual alert button: GPIO23 -> button -> common GND L45-H4.
  Camera IO0/U0R/U0T free; MAIN EN/RX0/TX0 free.
  Disconnect USB/battery before changing wiring. Camera shared 5V is
  a bench trial; stop if USB disappears, either board resets or power fails.
  Alert: stable IR LOW or valid HC <=20 cm -> motor relay OFF, LED and buzzer ON.
  HC releases above 25cm; no Echo stays UNKNOWN. Sound detection -> LED pulse.
  Raw IR/sound and GPIO output commands do not prove physical module health.
*/
#include <Arduino.h>
#include <Wire.h>
#include <MPU6500_WE.h>
#include <WiFi.h>
#include "kavach_wifi_local.h"
#include <WebServer.h>
#include <esp_random.h>
#include <math.h>

// BEGIN BENCH POLICY - exact source is also exercised by host C++ tests.
struct BenchPolicy {
  struct Commands { bool led; bool buzzer; };
  static bool distanceAlert(bool valid, float cm, bool previous) {
    return valid && cm >= 2.0f && cm <= (previous ? 25.0f : 20.0f);
  }
  static Commands choose(bool hc, bool ir, bool soundFlash, bool test) {
    const bool obstacle = hc || ir;
    return {obstacle || soundFlash || test, obstacle || test};
  }
  static bool before(uint32_t now, uint32_t deadline) {
    return deadline != 0 && static_cast<int32_t>(deadline - now) > 0;
  }
  static uint16_t threshold(uint16_t baseline) {
    const uint32_t value = static_cast<uint32_t>(baseline) * 3 + 80;
    return value < 120 ? 120 : value > 4095 ? 4095 : value;
  }
};
struct IRDebounce {
  bool candidate = true;
  bool stable = true;
  bool sampled = false;
  uint32_t since = 0;
  bool update(bool high, uint32_t now) {
    if (!sampled || high != candidate) {
      sampled = true; candidate = high; since = now;
    }
    if (now - since >= 40) stable = candidate;
    return stable;
  }
};
struct SoundDetector {
  uint32_t baselineSum = 0;
  uint8_t baselineWindows = 0;
  uint16_t baseline = 0, limit = 120, lastP2p = 0, eventP2p = 0;
  uint32_t events = 0, lastEvent = 0;
  bool ready = false, noisy = false, hasEvent = false;
  void reset() { *this = SoundDetector{}; }
  bool observe(uint16_t p2p, uint32_t now, bool permitted) {
    lastP2p = p2p;
    if (!permitted) return false;
    if (!ready) {
      baselineSum += p2p;
      if (++baselineWindows >= 20) {
        baseline = baselineSum / baselineWindows;
        limit = BenchPolicy::threshold(baseline);
        noisy = baseline >= 1200;
        ready = true;
      }
      return false;
    }
    if (!noisy && p2p >= limit && (!hasEvent || now - lastEvent >= 700)) {
      hasEvent = true; lastEvent = now; eventP2p = p2p; ++events;
      return true;
    }
    if (!noisy && (!hasEvent || now - lastEvent >= 1500) && p2p < limit / 2) {
      baseline = (static_cast<uint32_t>(baseline) * 31 + p2p) / 32;
      limit = BenchPolicy::threshold(baseline);
    }
    return false;
  }
  bool detected(uint32_t now) const { return hasEvent && now - lastEvent <= 1200; }
};
// END BENCH POLICY

#include "dashboard_page.h"
#include "remote_motor_permit.h"
#include <ESPmDNS.h>
#if !defined(CONFIG_IDF_TARGET_ESP32)
#error "Select ESP32 Dev Module for MAIN."
#endif


// MAIN firmware only. Camera has its separate ESP32-CAM program.
const char *CAMERA_WIFI = "KAVACH-CAM-TEST";
const char *CAMERA_PASSWORD = KAVACH_WIFI_PASSWORD;
const uint8_t TRIG_PIN = 27;
const uint8_t ECHO_PIN = 26;
const uint8_t LED_PIN = 25;
const uint8_t RELAY_DRIVER_PIN = 33;
const uint8_t BUZZER_PIN = 18;
RemoteMotorPermit motorPermit;
const uint8_t IR_PIN = 32;
const uint8_t SOUND_AO_PIN = 34;
const uint8_t SOUND_DO_PIN = 14;
const uint8_t MANUAL_BUTTON_PIN = 23;
const uint8_t MUTE_SWITCH_PIN = 13;
const uint32_t SENSOR_INTERVAL_MS = 100, REPORT_INTERVAL_MS = 1000;
const uint32_t ECHO_TIMEOUT_US = 30000;

MPU6500_WE motion68(0x68), motion69(0x69);
MPU6500_WE *motionSensor = &motion68;
uint8_t motionAddress = 0x68;
WebServer server(80);
bool wireReady = false, motionReady = false, motionCalibrationValid = false;
bool wifiWasConnected = false, webStarted = false;
uint32_t lastMotionRetryMs = 0, lastWifiAttemptMs = 0, lastAddressPrintMs = 0;
uint32_t lastSensorsMs = 0, lastReportMs = 0, lastIrMs = 0, lastDetectorMs = 0;
uint32_t lastBuzzerOffMs = 0, soundFlashUntil = 0, testUntil = 0;
bool ledCommand = false, buzzerCommand = false, testActive = false, soundPaused = false;
IRDebounce irFilter;
IRDebounce manualButtonFilter;
uint32_t manualPressCount = 0;
SoundDetector soundDetector;

portMUX_TYPE edgeMux = portMUX_INITIALIZER_UNLOCKED;
volatile uint32_t soundEdgeTotal = 0;
uint32_t previousSoundEdges = 0;

struct SensorReading {
  bool distanceValid = false, distanceAlert = false;
  float distanceCm = 0;
  uint32_t echoPulseUs = 0;
  int echoIdle = LOW, irRaw = HIGH;
  bool irActive = false;
  uint32_t irChanges = 0;
  bool motionValid = false, motionCalibrated = false;
  xyzFloat acceleration = {}, rotation = {};
  float chipTemperature = 0;
  bool alertCommand = false, ledCommand = false, buzzerMuted = false, relayPermit = false;
  uint8_t alertSource = 0;
};
struct SoundWindow {
  int minimum = 4095, maximum = 0, last = 0;
  uint32_t samples = 0;
  void add(int raw) {
    if (raw < minimum) minimum = raw;
    if (raw > maximum) maximum = raw;
    last = raw; ++samples;
  }
};
struct Telemetry {
  uint32_t sequence = 0, sampledMs = 0, edges = 0, windowMs = 0;
  SensorReading sensor;
  SoundWindow sound;
  int soundDo = HIGH;
  bool soundDetected = false, soundReady = false, soundNoisy = false, soundPaused = false;
  uint16_t soundThreshold = 120, detectorP2p = 0, soundBaseline = 0;
  uint32_t soundEvents = 0;
  bool manualButtonPressed = false;
  uint32_t manualButtonCount = 0;
};
SensorReading current;
SoundWindow soundWindow, detectorWindow;
Telemetry latest;
constexpr uint32_t HISTORY_SLOTS = 120;
Telemetry recentPackets[HISTORY_SLOTS];
uint32_t bootId = 0;
String telemetryJson(const Telemetry &packet);

void sendReadings() {
  server.sendHeader("Cache-Control", "no-store");
  if (!latest.sequence) {
    server.send(503, "application/json", "{\"error\":\"Waiting for sample\"}");
    return;
  }
  if (!server.hasArg("after")) {
    server.send(200, "application/json", telemetryJson(latest));
    return;
  }
  const uint32_t oldest = latest.sequence > HISTORY_SLOTS ? latest.sequence - HISTORY_SLOTS + 1 : 1;
  const bool sameBoot = server.arg("boot") == String(bootId);
  const uint32_t after = strtoul(server.arg("after").c_str(), nullptr, 10);
  uint32_t first = oldest;
  if (sameBoot && after >= oldest && after < latest.sequence) first = after + 1;
  if (sameBoot && after == latest.sequence) first = latest.sequence;
  // Small batches keep HTTP servicing and the sensor loop responsive.
  const uint32_t count = min((uint32_t)8, latest.sequence - first + 1);
  String result = "{\"packets\":[";
  result.reserve(count * 1000 + 48);
  for (uint32_t i = 0; i < count; ++i) {
    if (i) result += ',';
    result += telemetryJson(recentPackets[(first + i - 1) % HISTORY_SLOTS]);
  }
  result += "]}";
  server.send(200, "application/json", result);
}

void ARDUINO_ISR_ATTR onSoundChange() {
  portENTER_CRITICAL_ISR(&edgeMux); ++soundEdgeTotal; portEXIT_CRITICAL_ISR(&edgeMux);
}
uint32_t edgeSnapshot() {
  portENTER_CRITICAL(&edgeMux); const uint32_t value = soundEdgeTotal; portEXIT_CRITICAL(&edgeMux);
  return value;
}
bool finiteVector(const xyzFloat &v) { return isfinite(v.x) && isfinite(v.y) && isfinite(v.z); }

void driveOutputs(bool led, bool buzzer) {
  if (buzzerCommand && !buzzer) lastBuzzerOffMs = millis();
  ledCommand = led; buzzerCommand = buzzer;
  digitalWrite(LED_PIN, led ? HIGH : LOW);
  digitalWrite(BUZZER_PIN, buzzer ? HIGH : LOW);
}
void updateOutputs() {
  const uint32_t now = millis();
  if (testActive && !BenchPolicy::before(now, testUntil)) {
    testActive = false;
    Serial.println("BENCH TEST END: automatic IR/ultrasonic control restored.");
  }
  const auto output = BenchPolicy::choose(current.distanceAlert, current.irActive,
                                        BenchPolicy::before(now, soundFlashUntil), testActive);
  const bool buzzerMuted = digitalRead(MUTE_SWITCH_PIN) == LOW;
  const bool buzzerOutput = output.buzzer && !buzzerMuted;
  driveOutputs(output.led, buzzerOutput);
  const bool echoFresh = current.distanceValid && now - lastSensorsMs <= 350;
  current.relayPermit = motorPermit.update(now, echoFresh, current.distanceCm,
                                         current.irActive || current.irRaw == LOW || testActive);
  digitalWrite(RELAY_DRIVER_PIN, current.relayPermit ? HIGH : LOW);
  current.buzzerMuted = buzzerMuted;
  current.alertCommand = buzzerOutput;
  current.ledCommand = output.led;
  current.alertSource = (current.distanceAlert ? 1 : 0) | (current.irActive ? 2 : 0) | (testActive ? 4 : 0);
}
void readManualButton() {
  const bool wasReleased = manualButtonFilter.stable;
  const bool released = manualButtonFilter.update(digitalRead(MANUAL_BUTTON_PIN) == HIGH, millis());
  if (wasReleased && !released) ++manualPressCount;
}
void readIR() {
  const uint32_t now = millis();
  if (now - lastIrMs < 5) return;
  lastIrMs = now;
  const int raw = digitalRead(IR_PIN);
  if (irFilter.sampled && raw != current.irRaw) ++current.irChanges;
  current.irRaw = raw;
  current.irActive = !irFilter.update(raw == HIGH, now);  // Original module: active LOW.
}
bool tryMotionInit() {
  if (!wireReady) {
    wireReady = Wire.begin(21, 22, 100000);
    if (!wireReady) return false;
    Wire.setTimeOut(20);
  }
  for (uint8_t address : {uint8_t(0x68), uint8_t(0x69)}) {
    Wire.beginTransmission(address);
    if (Wire.endTransmission() != 0) continue;
    MPU6500_WE *candidate = address == 0x68 ? &motion68 : &motion69;
    if (candidate->init()) {
      motionSensor = candidate; motionAddress = address;
      return true;
    }
  }
  return false;
}
void retryMotionIfMissing() {
  if (motionReady || millis() - lastMotionRetryMs < 3000) return;
  lastMotionRetryMs = millis();
  motionReady = tryMotionInit();
  motionCalibrationValid = false;
  if (motionReady) Serial.printf("MPU recovered at 0x%02x; raw/uncalibrated. Restart flat/still for calibration.\n", motionAddress);
}
void readSensors() {
  current.echoIdle = digitalRead(ECHO_PIN);
  digitalWrite(TRIG_PIN, LOW); delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10); digitalWrite(TRIG_PIN, LOW);
  current.echoPulseUs = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  current.distanceCm = current.echoPulseUs * 0.0343f / 2.0f;
  current.distanceValid = current.echoPulseUs != 0 && current.distanceCm >= 2 && current.distanceCm <= 400;
  current.distanceAlert = BenchPolicy::distanceAlert(current.distanceValid, current.distanceCm, current.distanceAlert);
  current.motionValid = false; current.motionCalibrated = motionCalibrationValid;
  if (motionReady) {
    Wire.beginTransmission(motionAddress);
    if (Wire.endTransmission() == 0) {
      current.acceleration = motionSensor->getGValues();
      current.rotation = motionSensor->getGyrValues();
      current.chipTemperature = motionSensor->getTemperature();
      current.motionValid = finiteVector(current.acceleration) && finiteVector(current.rotation) && isfinite(current.chipTemperature);
    } else {
      motionReady = false; motionCalibrationValid = false; current.motionCalibrated = false;
    }
  }
}
void sampleSoundBurst() {
  for (uint8_t i = 0; i < 64; ++i) {
    const int raw = analogRead(SOUND_AO_PIN);
    soundWindow.add(raw); detectorWindow.add(raw);
  }
}
void finishSoundWindow() {
  const uint32_t now = millis();
  if (now - lastDetectorMs < 50 || detectorWindow.samples == 0) return;
  soundPaused = buzzerCommand || testActive || now - lastBuzzerOffMs < 400;
  const uint16_t p2p = detectorWindow.maximum - detectorWindow.minimum;
  if (soundDetector.observe(p2p, now, !soundPaused)) soundFlashUntil = now + 200;
  detectorWindow = SoundWindow{}; lastDetectorMs = now;
}
const char *sourceName(uint8_t source) {
  if (source & 4) return "MANUAL TEST";
  if ((source & 3) == 3) return "IR + HC-SR04";
  if (source & 2) return "IR";
  if (source & 1) return "HC-SR04";
  return "NONE";
}
String telemetryJson(const Telemetry &packet) {
  const auto &r = packet.sensor;
  String j; j.reserve(1450);
  j = "{\"sequence\":" + String(packet.sequence) + ",\"age_ms\":" + String(millis() - packet.sampledMs);
  j += ",\"boot_id\":" + String(bootId);
  j += ",\"distance_cm\":" + (r.distanceValid ? String(r.distanceCm, 1) : String("null"));
  j += ",\"relay_run_command\":" + String(r.relayPermit ? "true" : "false");
  j += ",\"alert_command\":" + String(r.alertCommand ? "true" : "false");
  j += ",\"buzzer_muted\":" + String(r.buzzerMuted ? "true" : "false");
  j += ",\"led_command\":" + String(r.ledCommand ? "true" : "false");
  j += ",\"alert_source\":" + String(r.alertSource);
  j += ",\"manual_button\":{\"pressed\":" + String(packet.manualButtonPressed ? "true" : "false");
  j += ",\"count\":" + String(packet.manualButtonCount) + "}";
  j += ",\"ir_raw\":" + String(r.irRaw) + ",\"ir_active\":" + String(r.irActive ? "true" : "false");
  j += ",\"motion\":";
  if (r.motionValid) {
    j += "{\"accel_g\":[" + String(r.acceleration.x, 2) + "," + String(r.acceleration.y, 2) + "," + String(r.acceleration.z, 2);
    j += "],\"gyro_dps\":[" + String(r.rotation.x, 2) + "," + String(r.rotation.y, 2) + "," + String(r.rotation.z, 2);
    j += "],\"chip_temp_c\":" + String(r.chipTemperature, 2) + ",\"calibrated\":" + String(r.motionCalibrated ? "true}" : "false}");
  } else j += "null";
  j += ",\"sound\":{\"min\":" + String(packet.sound.minimum) + ",\"max\":" + String(packet.sound.maximum);
  j += ",\"p2p\":" + String(packet.sound.maximum - packet.sound.minimum) + ",\"last\":" + String(packet.sound.last);
  j += ",\"samples\":" + String(packet.sound.samples) + ",\"do_raw\":" + String(packet.soundDo);
  j += ",\"edges\":" + String(packet.edges) + ",\"window_ms\":" + String(packet.windowMs);
  j += ",\"detected\":" + String(packet.soundDetected ? "true" : "false");
  j += ",\"ready\":" + String(packet.soundReady ? "true" : "false");
  j += ",\"noisy\":" + String(packet.soundNoisy ? "true" : "false");
  j += ",\"paused\":" + String(packet.soundPaused ? "true" : "false");
  j += ",\"detector_p2p\":" + String(packet.detectorP2p) + ",\"threshold\":" + String(packet.soundThreshold);
  j += ",\"baseline\":" + String(packet.soundBaseline) + ",\"events\":" + String(packet.soundEvents) + "}}";
  return j;
}
void printReadingsSerial() {
  const auto &r = latest.sensor; const auto &s = latest.sound;
  Serial.printf("\n=== KAVACH REMOTE V6 | packet %lu | window %lu ms ===\n", (unsigned long)latest.sequence, (unsigned long)latest.windowMs);
  if (r.distanceValid) Serial.printf("ULTRASONIC: %.1f cm | obstacle=%s\n", r.distanceCm, r.distanceAlert ? "YES" : "NO");
  else Serial.println("ULTRASONIC: UNKNOWN / NO VALID ECHO; check 5V, GND, Trig27 and Echo divider26");
  Serial.printf("HC ECHO: idle=%d | pulse=%lu us\n", r.echoIdle, (unsigned long)r.echoPulseUs);
  Serial.printf("IR GPIO32: raw=%d | stable=%s | changes=%lu\n", r.irRaw, r.irActive ? "ACTIVE LOW" : "INACTIVE HIGH", (unsigned long)r.irChanges);
  Serial.printf("OUTPUT COMMANDS: LED=%s | MOTOR PERMIT=%s | BUZZER=%s | MUTE=%s | SOURCE=%s (not physical feedback)\n", r.ledCommand ? "ON" : "OFF", r.relayPermit ? "ON" : "OFF", r.alertCommand ? "ON" : "OFF", r.buzzerMuted ? "ON" : "OFF", sourceName(r.alertSource));
  Serial.printf("SOUND: %s | 50ms P2P=%u threshold=%u baseline=%u | events=%lu\n",
      latest.soundDetected ? "DETECTED" : latest.soundPaused ? "PAUSED: buzzer/settling" : !latest.soundReady ? "CALIBRATING: keep quiet" : latest.soundNoisy ? "BASELINE TOO NOISY: C to recalibrate" : "QUIET",
      latest.detectorP2p, latest.soundThreshold, latest.soundBaseline, (unsigned long)latest.soundEvents);
  Serial.printf("SOUND RAW: AO last=%d min=%d max=%d P2P=%d | DO=%d edges=%lu samples=%lu\n", s.last, s.minimum, s.maximum, s.maximum-s.minimum, latest.soundDo, (unsigned long)latest.edges, (unsigned long)s.samples);
  if (r.motionValid) {
    Serial.printf("MPU: accel[g] X=%+.3f Y=%+.3f Z=%+.3f | gyro[deg/s] X=%+.2f Y=%+.2f Z=%+.2f | chip=%.1f C | %s\n", r.acceleration.x, r.acceleration.y, r.acceleration.z, r.rotation.x, r.rotation.y, r.rotation.z, r.chipTemperature, r.motionCalibrated ? "startup calibrated" : "raw / uncalibrated recovery");
    Serial.printf("MPU TEMPERATURE: %.1f C (chip)\n", r.chipTemperature);
  } else {
    Serial.println("MPU: UNAVAILABLE; SDA21/SCL22, 3V3/GND; auto retries 0x68/0x69");
    Serial.println("MPU TEMPERATURE: UNAVAILABLE");
  }
  Serial.println(wifiWasConnected ? "CAMERA WI-FI: CONNECTED; video health is separate" : "CAMERA WI-FI: NOT CONNECTED; USB sensors continue");
}
void serviceSerialDiagnostic() {
  if (!Serial.available()) return;
  const int c = Serial.read();
  if (c == 'T' || c == 't') {
    testActive = true; testUntil = millis() + 500;
    Serial.println("BENCH TEST START: LED/buzzer test for 500ms; motor relay open.");
  } else if (c == 'C' || c == 'c') {
    soundDetector.reset(); detectorWindow = SoundWindow{}; soundFlashUntil = 0;
    Serial.println("SOUND RECALIBRATION: keep quiet and remove obstacle so buzzer is OFF.");
  }
}
void printAddress() {
  Serial.print("MAIN sensor API: http://"); Serial.print(WiFi.localIP()); Serial.println("/api/readings");
  Serial.println("Laptop: Railway simulator > Live hardware");
  Serial.println("Phone Wi-Fi: KAVACH-CAM-TEST");
}
void serviceWifi() {
  const uint32_t now = millis(); const bool connected = WiFi.status() == WL_CONNECTED;
  if (connected) {
    if (!webStarted) { server.begin(); webStarted = true; }
    if (!wifiWasConnected) MDNS.begin("kavach-main");
    if (!wifiWasConnected || now - lastAddressPrintMs >= 10000) { printAddress(); lastAddressPrintMs = now; }
  } else if (now - lastWifiAttemptMs >= 20000) {
    Serial.println("Camera Wi-Fi unavailable; retrying. USB/IR/ultrasonic/sound continue.");
    WiFi.disconnect(false, false); WiFi.begin(CAMERA_WIFI, CAMERA_PASSWORD); lastWifiAttemptMs = now;
  }
  if (!connected && wifiWasConnected) MDNS.end();
  wifiWasConnected = connected;
}
void setup() {
  digitalWrite(RELAY_DRIVER_PIN, LOW); pinMode(RELAY_DRIVER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW); pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW); pinMode(LED_PIN, OUTPUT);
  driveOutputs(false, false);
  pinMode(TRIG_PIN, OUTPUT); digitalWrite(TRIG_PIN, LOW);
  pinMode(ECHO_PIN, INPUT); pinMode(IR_PIN, INPUT_PULLUP);
  pinMode(MANUAL_BUTTON_PIN, INPUT_PULLUP);
  pinMode(MUTE_SWITCH_PIN, INPUT_PULLUP);
  pinMode(SOUND_AO_PIN, INPUT); pinMode(SOUND_DO_PIN, INPUT_PULLUP);
  analogReadResolution(12); analogSetPinAttenuation(SOUND_AO_PIN, ADC_11db);
  Serial.begin(115200); delay(1000);
  Serial.println("KAVACH MAIN V6 REMOTE RELAY");
  Serial.println("Manual alert button: GPIO23 to GND, dashboard press counter enabled.");
  Serial.println("Buzzer mute toggle: GPIO13 to GND = MUTED; LED/sensor alerts remain active.");
  Serial.println("GPIO33 motor permit; GPIO18 active buzzer. IR obstacle, no echo or HC <=20cm: relay open.");
  Serial.println("Sound: quiet baseline then clap/noise detection + LED pulse. Buzzer noise is excluded.");
  for (uint8_t i=0;i<3;++i) { digitalWrite(LED_PIN,HIGH); delay(150); digitalWrite(LED_PIN,LOW); delay(150); }
  motionReady = tryMotionInit();
  if (motionReady) { Serial.println("Keep MPU flat and still: calibrating."); delay(1500); motionSensor->autoOffsets(); motionCalibrationValid = true; }
  lastMotionRetryMs = millis();
  server.on("/", HTTP_GET, [](){ server.sendHeader("Cache-Control","no-store"); server.send_P(200,"text/html; charset=utf-8",DASHBOARD_PAGE); });
  bootId = esp_random();
  server.on("/api/readings", HTTP_GET, sendReadings);
  server.onNotFound([](){ server.send(404,"text/plain","Not found"); });
  attachInterrupt(SOUND_DO_PIN,onSoundChange,CHANGE);
  previousSoundEdges = edgeSnapshot(); lastReportMs = lastDetectorMs = millis();
  WiFi.setHostname("kavach-main"); WiFi.mode(WIFI_STA); WiFi.setAutoReconnect(true);
  WiFi.begin(CAMERA_WIFI,CAMERA_PASSWORD); lastWifiAttemptMs = millis();
  Serial.println("Serial 115200 | T: 500ms output test | C: recalibrate quiet sound baseline.");
}
void loop() {
  readManualButton();
  serviceSerialDiagnostic(); readIR(); updateOutputs();
  retryMotionIfMissing(); serviceWifi();
  if (webStarted && wifiWasConnected) server.handleClient();
  if (millis()-lastSensorsMs >= SENSOR_INTERVAL_MS) { readSensors(); lastSensorsMs=millis(); }
  sampleSoundBurst(); finishSoundWindow(); updateOutputs();
  const uint32_t now = millis();
  if (now-lastReportMs >= REPORT_INTERVAL_MS) {
    latest.sensor=current; latest.sound=soundWindow; latest.soundDo=digitalRead(SOUND_DO_PIN);
    latest.manualButtonPressed = !manualButtonFilter.stable;
    latest.manualButtonCount = manualPressCount;
    const uint32_t total=edgeSnapshot(); latest.edges=total-previousSoundEdges; previousSoundEdges=total;
    latest.windowMs=now-lastReportMs; latest.sampledMs=now; ++latest.sequence;
    latest.soundDetected=soundDetector.detected(now); latest.soundReady=soundDetector.ready;
    latest.soundNoisy=soundDetector.noisy; latest.soundPaused=soundPaused;
    latest.soundThreshold=soundDetector.limit; latest.detectorP2p=soundDetector.lastP2p;
    latest.soundBaseline=soundDetector.baseline; latest.soundEvents=soundDetector.events;
    recentPackets[(latest.sequence - 1) % HISTORY_SLOTS] = latest;
    lastReportMs=now; soundWindow=SoundWindow{}; printReadingsSerial();
  }
  delay(1);
}
