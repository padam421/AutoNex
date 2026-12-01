from pathlib import Path

root = Path(__file__).resolve().parents[2]
target = root/'hardware/kavach_all_sensors_usb/kavach_all_sensors_usb.ino'
source = target.read_text(encoding='utf-8')
front = source.split('// Upload to the MAIN ESP32 Dev Module.')[0]
front = front.replace('ALL SENSORS USB V4 3-PIN IR', 'ALL SENSORS USB V5 INTEGRATED ALERTS')
front = front.replace('  Alert rule retained: measured <=20 cm ON, otherwise OFF; no Echo UNKNOWN.',
                      '  Alert: stable IR LOW OR valid HC <=20cm -> LED + relay/buzzer ON.\n'
                      '  HC releases above 25cm; no Echo stays UNKNOWN. Sound detection -> LED pulse.')
front = front.replace('<p id="videoStatus"', '<p id="cameraHealth" class="muted" role="status">Checking camera boot status</p><p id="videoStatus"',1)
front = front.replace('ON at distance ≤ 20 cm.<br>Command only; no output feedback.',
                      'ON for IR or ultrasonic obstacle.<br>Command only; no output feedback.<br><span id="alertReason">—</span><br>LED: <span id="ledState">—</span>')
front = front.replace('Raw digital output. Compare white card present / absent after setting the threshold.',
                      '<span id="irState">—</span><br>Stable LOW triggers the obstacle alert. Set the module threshold with a white card.')
front = front.replace('<h2>Sound / raw microphone response</h2>',
                      '<h2>Sound detection / microphone</h2><div id="soundState" class="value">—</div>')
front = front.replace('Distance controls the bench alert. IR and sound are raw readings.',
                      'Ultrasonic or stable IR LOW controls the obstacle buzzer. Sound events pulse the LED; buzzer noise is excluded from detection.')
front = front.replace("'soundP2p'];", "'soundP2p','soundState','alertReason','ledState','irState'];")
front = front.replace("&& typeof data.alert_command === 'boolean' && [0,1].includes(data.ir_raw)",
                      "&& typeof data.alert_command === 'boolean' && [0,1].includes(data.ir_raw)\n"
                      "    && typeof data.ir_active === 'boolean' && typeof data.led_command === 'boolean'\n"
                      "    && Number.isInteger(data.alert_source) && data.alert_source >= 0 && data.alert_source <= 7")
front = front.replace("  const m = data.motion;", """  el('irState').textContent = data.ir_active ? 'IR signal active / obstacle command' : 'IR signal inactive';
  el('ledState').textContent = data.led_command ? 'ON' : 'OFF';
  const source = data.alert_source;
  el('alertReason').textContent = source & 4 ? 'Manual 500 ms test' : source === 3 ? 'IR + ultrasonic' : source === 2 ? 'IR' : source === 1 ? 'Ultrasonic' : 'No obstacle command';
  const m = data.motion;""")
front = front.replace("  el('soundP2p').textContent", """  el('soundState').textContent = data.sound.detected ? 'DETECTED' : data.sound.paused ? 'Paused: buzzer / settling' : !data.sound.ready ? 'Calibrating quiet baseline' : data.sound.noisy ? 'Baseline too noisy: recalibrate' : 'Quiet';
  el('soundP2p').textContent""",1)
front = front.replace(" · ${s.samples} samples / ${s.window_ms} ms`;",
                      " · ${s.samples} samples / ${s.window_ms} ms · detector 50ms P2P ${s.detector_p2p} / threshold ${s.threshold} · events ${s.events}`;")
front = front.replace("setInterval(checkFreshness, 500);", """let videoWanted = true;
async function pollCameraHealth() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const response = await fetch('http://192.168.4.1/health', {cache:'no-store', signal:controller.signal});
    if (!response.ok) throw new Error('Camera health unavailable');
    const health = await response.json();
    if (typeof health.camera_ready !== 'boolean') throw new Error('Unsupported camera health');
    el('cameraHealth').textContent = health.camera_ready ? 'Camera initialized; stream server ready' : 'Camera unavailable: ' + (health.error_code || 'boot/server error') + ' — open Camera settings';
    if (health.camera_ready && videoWanted && !el('camera').src) startVideo();
  } catch (_) {
    el('cameraHealth').textContent = 'Camera boot status unavailable; check camera power/Wi-Fi or open Camera settings.';
  } finally {
    clearTimeout(timer);
    setTimeout(pollCameraHealth, 3000);
  }
}
setInterval(checkFreshness, 500);
pollCameraHealth();""")
front = front.replace("function stopVideo() {", "function stopVideo() {\n  videoWanted = false;")
front = front.replace("function startVideo() {", "function startVideo() {\n  videoWanted = true;")

policy = r'''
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
'''
front = front.replace('const char DASHBOARD_PAGE[]', policy+'\nconst char DASHBOARD_PAGE[]',1)

backend = r'''
// MAIN firmware only. Camera has its separate ESP32-CAM program.
const char *CAMERA_WIFI = "KAVACH-CAM-TEST";
#include "kavach_wifi_local.h"
const char *CAMERA_PASSWORD = KAVACH_WIFI_PASSWORD;
const uint8_t TRIG_PIN = 27;
const uint8_t ECHO_PIN = 26;
const uint8_t LED_PIN = 25;
const uint8_t RELAY_DRIVER_PIN = 33;
const uint8_t IR_PIN = 32;
const uint8_t SOUND_AO_PIN = 34;
const uint8_t SOUND_DO_PIN = 14;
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
  bool alertCommand = false, ledCommand = false;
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
};
SensorReading current;
SoundWindow soundWindow, detectorWindow;
Telemetry latest;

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
  digitalWrite(RELAY_DRIVER_PIN, buzzer ? HIGH : LOW);
}
void updateOutputs() {
  const uint32_t now = millis();
  if (testActive && !BenchPolicy::before(now, testUntil)) {
    testActive = false;
    Serial.println("BENCH TEST END: automatic IR/ultrasonic control restored.");
  }
  const auto output = BenchPolicy::choose(current.distanceAlert, current.irActive,
                                        BenchPolicy::before(now, soundFlashUntil), testActive);
  driveOutputs(output.led, output.buzzer);
  current.alertCommand = output.buzzer;
  current.ledCommand = output.led;
  current.alertSource = (current.distanceAlert ? 1 : 0) | (current.irActive ? 2 : 0) | (testActive ? 4 : 0);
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
String telemetryJson() {
  const auto &r = latest.sensor;
  String j; j.reserve(1450);
  j = "{\"sequence\":" + String(latest.sequence) + ",\"age_ms\":" + String(millis() - latest.sampledMs);
  j += ",\"distance_cm\":" + (r.distanceValid ? String(r.distanceCm, 1) : String("null"));
  j += ",\"alert_command\":" + String(r.alertCommand ? "true" : "false");
  j += ",\"led_command\":" + String(r.ledCommand ? "true" : "false");
  j += ",\"alert_source\":" + String(r.alertSource);
  j += ",\"ir_raw\":" + String(r.irRaw) + ",\"ir_active\":" + String(r.irActive ? "true" : "false");
  j += ",\"motion\":";
  if (r.motionValid) {
    j += "{\"accel_g\":[" + String(r.acceleration.x, 2) + "," + String(r.acceleration.y, 2) + "," + String(r.acceleration.z, 2);
    j += "],\"gyro_dps\":[" + String(r.rotation.x, 2) + "," + String(r.rotation.y, 2) + "," + String(r.rotation.z, 2);
    j += "],\"chip_temp_c\":" + String(r.chipTemperature, 2) + ",\"calibrated\":" + String(r.motionCalibrated ? "true}" : "false}");
  } else j += "null";
  j += ",\"sound\":{\"min\":" + String(latest.sound.minimum) + ",\"max\":" + String(latest.sound.maximum);
  j += ",\"p2p\":" + String(latest.sound.maximum - latest.sound.minimum) + ",\"last\":" + String(latest.sound.last);
  j += ",\"samples\":" + String(latest.sound.samples) + ",\"do_raw\":" + String(latest.soundDo);
  j += ",\"edges\":" + String(latest.edges) + ",\"window_ms\":" + String(latest.windowMs);
  j += ",\"detected\":" + String(latest.soundDetected ? "true" : "false");
  j += ",\"ready\":" + String(latest.soundReady ? "true" : "false");
  j += ",\"noisy\":" + String(latest.soundNoisy ? "true" : "false");
  j += ",\"paused\":" + String(latest.soundPaused ? "true" : "false");
  j += ",\"detector_p2p\":" + String(latest.detectorP2p) + ",\"threshold\":" + String(latest.soundThreshold);
  j += ",\"baseline\":" + String(latest.soundBaseline) + ",\"events\":" + String(latest.soundEvents) + "}}";
  return j;
}
void printReadingsSerial() {
  const auto &r = latest.sensor; const auto &s = latest.sound;
  Serial.printf("\n=== KAVACH INTEGRATED V5 | packet %lu | window %lu ms ===\n", (unsigned long)latest.sequence, (unsigned long)latest.windowMs);
  if (r.distanceValid) Serial.printf("ULTRASONIC: %.1f cm | obstacle=%s\n", r.distanceCm, r.distanceAlert ? "YES" : "NO");
  else Serial.println("ULTRASONIC: UNKNOWN / NO VALID ECHO; check 5V, GND, Trig27 and Echo divider26");
  Serial.printf("HC ECHO: idle=%d | pulse=%lu us\n", r.echoIdle, (unsigned long)r.echoPulseUs);
  Serial.printf("IR GPIO32: raw=%d | stable=%s | changes=%lu\n", r.irRaw, r.irActive ? "ACTIVE LOW" : "INACTIVE HIGH", (unsigned long)r.irChanges);
  Serial.printf("OUTPUT COMMANDS: LED=%s | RELAY/BUZZER=%s | SOURCE=%s (not physical feedback)\n", r.ledCommand ? "ON" : "OFF", r.alertCommand ? "ON" : "OFF", sourceName(r.alertSource));
  Serial.printf("SOUND: %s | 50ms P2P=%u threshold=%u baseline=%u | events=%lu\n",
      latest.soundDetected ? "DETECTED" : latest.soundPaused ? "PAUSED: buzzer/settling" : !latest.soundReady ? "CALIBRATING: keep quiet" : latest.soundNoisy ? "BASELINE TOO NOISY: C to recalibrate" : "QUIET",
      latest.detectorP2p, latest.soundThreshold, latest.soundBaseline, (unsigned long)latest.soundEvents);
  Serial.printf("SOUND RAW: AO last=%d min=%d max=%d P2P=%d | DO=%d edges=%lu samples=%lu\n", s.last, s.minimum, s.maximum, s.maximum-s.minimum, latest.soundDo, (unsigned long)latest.edges, (unsigned long)s.samples);
  if (r.motionValid) {
    Serial.printf("MPU: accel[g] X=%+.3f Y=%+.3f Z=%+.3f | gyro[deg/s] X=%+.2f Y=%+.2f Z=%+.2f | chip=%.1f C | %s\n", r.acceleration.x, r.acceleration.y, r.acceleration.z, r.rotation.x, r.rotation.y, r.rotation.z, r.chipTemperature, r.motionCalibrated ? "startup calibrated" : "raw / uncalibrated recovery");
  } else Serial.println("MPU: UNAVAILABLE; SDA21/SCL22, 3V3/GND; auto retries 0x68/0x69");
  Serial.println(wifiWasConnected ? "CAMERA WI-FI: CONNECTED; video health is separate" : "CAMERA WI-FI: NOT CONNECTED; USB sensors continue");
}
void serviceSerialDiagnostic() {
  if (!Serial.available()) return;
  const int c = Serial.read();
  if (c == 'T' || c == 't') {
    testActive = true; testUntil = millis() + 500;
    Serial.println("BENCH TEST START: LED/relay/buzzer command for 500ms; not an obstacle reading.");
  } else if (c == 'C' || c == 'c') {
    soundDetector.reset(); detectorWindow = SoundWindow{}; soundFlashUntil = 0;
    Serial.println("SOUND RECALIBRATION: keep quiet and remove obstacle so buzzer is OFF.");
  }
}
void printAddress() {
  Serial.print("OPEN COMBINED PAGE: http://"); Serial.print(WiFi.localIP()); Serial.println("/");
  Serial.println("Phone Wi-Fi: KAVACH-CAM-TEST");
}
void serviceWifi() {
  const uint32_t now = millis(); const bool connected = WiFi.status() == WL_CONNECTED;
  if (connected) {
    if (!webStarted) { server.begin(); webStarted = true; }
    if (!wifiWasConnected || now - lastAddressPrintMs >= 10000) { printAddress(); lastAddressPrintMs = now; }
  } else if (now - lastWifiAttemptMs >= 20000) {
    Serial.println("Camera Wi-Fi unavailable; retrying. USB/IR/ultrasonic/sound continue.");
    WiFi.disconnect(false, false); WiFi.begin(CAMERA_WIFI, CAMERA_PASSWORD); lastWifiAttemptMs = now;
  }
  wifiWasConnected = connected;
}
void setup() {
  digitalWrite(RELAY_DRIVER_PIN, LOW); pinMode(RELAY_DRIVER_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW); pinMode(LED_PIN, OUTPUT);
  driveOutputs(false, false);
  pinMode(TRIG_PIN, OUTPUT); digitalWrite(TRIG_PIN, LOW);
  pinMode(ECHO_PIN, INPUT); pinMode(IR_PIN, INPUT_PULLUP);
  pinMode(SOUND_AO_PIN, INPUT); pinMode(SOUND_DO_PIN, INPUT_PULLUP);
  analogReadResolution(12); analogSetPinAttenuation(SOUND_AO_PIN, ADC_11db);
  Serial.begin(115200); delay(1000);
  Serial.println("KAVACH MAIN V5 INTEGRATED ALERTS");
  Serial.println("IR stable LOW OR valid ultrasonic <=20cm: LED + relay/buzzer. Release HC above 25cm.");
  Serial.println("Sound: quiet baseline then clap/noise detection + LED pulse. Buzzer noise is excluded.");
  for (uint8_t i=0;i<3;++i) { digitalWrite(LED_PIN,HIGH); delay(150); digitalWrite(LED_PIN,LOW); delay(150); }
  motionReady = tryMotionInit();
  if (motionReady) { Serial.println("Keep MPU flat and still: calibrating."); delay(1500); motionSensor->autoOffsets(); motionCalibrationValid = true; }
  lastMotionRetryMs = millis();
  server.on("/", HTTP_GET, [](){ server.sendHeader("Cache-Control","no-store"); server.send_P(200,"text/html; charset=utf-8",DASHBOARD_PAGE); });
  server.on("/api/readings", HTTP_GET, [](){ server.sendHeader("Cache-Control","no-store"); if(!latest.sequence) server.send(503,"application/json","{\"error\":\"Waiting for sample\"}"); else server.send(200,"application/json",telemetryJson()); });
  server.onNotFound([](){ server.send(404,"text/plain","Not found"); });
  attachInterrupt(SOUND_DO_PIN,onSoundChange,CHANGE);
  previousSoundEdges = edgeSnapshot(); lastReportMs = lastDetectorMs = millis();
  WiFi.setHostname("kavach-main"); WiFi.mode(WIFI_STA); WiFi.setAutoReconnect(true);
  WiFi.begin(CAMERA_WIFI,CAMERA_PASSWORD); lastWifiAttemptMs = millis();
  Serial.println("Serial 115200 | T: 500ms output test | C: recalibrate quiet sound baseline.");
}
void loop() {
  serviceSerialDiagnostic(); readIR(); updateOutputs();
  retryMotionIfMissing(); serviceWifi();
  if (webStarted && wifiWasConnected) server.handleClient();
  if (millis()-lastSensorsMs >= SENSOR_INTERVAL_MS) { readSensors(); lastSensorsMs=millis(); }
  sampleSoundBurst(); finishSoundWindow(); updateOutputs();
  const uint32_t now = millis();
  if (now-lastReportMs >= REPORT_INTERVAL_MS) {
    latest.sensor=current; latest.sound=soundWindow; latest.soundDo=digitalRead(SOUND_DO_PIN);
    const uint32_t total=edgeSnapshot(); latest.edges=total-previousSoundEdges; previousSoundEdges=total;
    latest.windowMs=now-lastReportMs; latest.sampledMs=now; ++latest.sequence;
    latest.soundDetected=soundDetector.detected(now); latest.soundReady=soundDetector.ready;
    latest.soundNoisy=soundDetector.noisy; latest.soundPaused=soundPaused;
    latest.soundThreshold=soundDetector.limit; latest.detectorP2p=soundDetector.lastP2p;
    latest.soundBaseline=soundDetector.baseline; latest.soundEvents=soundDetector.events;
    lastReportMs=now; soundWindow=SoundWindow{}; printReadingsSerial();
  }
  delay(1);
}
'''
assert 'irAnalog' not in front
assert 'cameraHealth' in front and 'pollCameraHealth' in front
target.write_text(front+backend,encoding='utf-8')
print(target)
