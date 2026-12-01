/*
  PROJECT-KAVACH - MAIN ESP32 Dev Module - ALL SENSORS USB V5 INTEGRATED ALERTS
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
  Original 3-pin obstacle IR: VCC L60-H3 (3V3), GND L55-H3,
  OUT / DO -> GPIO32. Remove the replacement 4-pin module and AO wire.
  IR is a raw digital input; verify HIGH/LOW with card present/absent.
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
  Alert: stable IR LOW OR valid HC <=20cm -> LED + relay/buzzer ON.
  HC releases above 25cm; no Echo stays UNKNOWN. Sound detection -> LED pulse.
  Raw IR/sound and GPIO output commands do not prove physical module health.
*/
#include <Arduino.h>
#include <Wire.h>
#include <MPU6500_WE.h>
#include <WiFi.h>
#include "kavach_wifi_local.h"
#include <WebServer.h>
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

const char DASHBOARD_PAGE[] PROGMEM = R"KAVACH_HTML(
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>KAVACH | Camera + Sensors</title>
<style>
:root{color-scheme:dark;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#0b111b;color:#e9eff8}
*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto;padding:24px 18px 40px}
header{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:24px}
h1{font-size:25px;margin:5px 0}h2{font-size:17px;margin:0}p{line-height:1.5}.eyebrow{font-size:11px;letter-spacing:2px;color:#6edcc4}
.muted{color:#9aaabd;font-size:13px}.pill{border:1px solid #46536a;border-radius:30px;padding:8px 12px;font-size:12px}
.ok{color:#7ee7b3;border-color:#297651}.warn{color:#ffd487;border-color:#806537}.layout{display:grid;grid-template-columns:1.1fr 1fr;gap:18px}
.panel,.card{background:#121d2c;border:1px solid #27364b;border-radius:16px;padding:18px}.panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.video{background:#060a10;min-height:230px;aspect-ratio:4/3;display:grid;place-items:center;border-radius:10px;overflow:hidden;margin:16px 0}
.video img{width:100%;height:100%;object-fit:contain}.video p{text-align:center;padding:16px}.controls{display:flex;gap:10px;flex-wrap:wrap}
button,a.button{border:1px solid #435770;border-radius:9px;background:#22344b;color:#edf5ff;padding:10px 14px;font:inherit;font-size:13px;text-decoration:none;cursor:pointer}
button.primary{background:#166c5a;border-color:#23846f}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.card h2{font-size:12px;font-weight:500;color:#adc0d5;margin-bottom:12px}
.value{font-size:27px;font-weight:650;letter-spacing:-.5px;margin:8px 0}.value small{font-size:13px;color:#9aaabd;font-weight:400}.detail{color:#a0b1c6;font-size:12px;line-height:1.7;overflow-wrap:anywhere}
.wide{grid-column:1/-1}.axes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}.axis{background:#0d1623;border-radius:8px;padding:9px;font-size:12px;color:#9aaabd}.axis strong{display:block;font-size:18px;color:#edf5ff;margin-top:5px}
footer{margin-top:20px;color:#98aabd;font-size:12px;line-height:1.8}#lastUpdate{margin-top:12px}.note{border-left:3px solid #587691;padding-left:12px}
@media(max-width:760px){main{padding:18px 12px}.layout{grid-template-columns:1fr}.video{min-height:180px}.value{font-size:25px}}
</style>
</head>
<body><main>
<header><div><span class="eyebrow">PROJECT KAVACH / BENCH VIEW</span><h1>Camera + live sensors</h1><span class="muted">One page for both boards</span></div><span id="connection" class="pill warn" role="status">Waiting for readings</span></header>
<div class="layout">
<section class="panel"><div class="panel-head"><h2>Camera</h2><span class="muted">ESP32-CAM</span></div>
<div class="video"><img id="camera" alt="Live ESP32-CAM video" hidden><p id="videoPlaceholder">Press Start video to view the camera.</p></div>
<div class="controls"><button id="startVideo" class="primary">Start video</button><button id="stopVideo">Stop video</button><a class="button" href="http://192.168.4.1/" target="_blank" rel="noopener">Camera settings</a></div>
<p id="cameraHealth" class="muted" role="status">Checking camera boot status</p><p id="videoStatus" class="muted" role="status">Video stopped</p><p class="muted">Keep the camera flash at 0. If video freezes, check for movement; sensor updates do not prove the video is live.</p>
</section>
<section><div class="grid">
<article class="card"><h2>Distance / HC-SR04</h2><div id="distance" class="value">—</div><div class="detail">No echo means unknown distance.</div></article>
<article class="card"><h2>LED + relay / buzzer command</h2><div id="alert" class="value">—</div><div class="detail">ON for IR or ultrasonic obstacle.<br>Command only; no output feedback.<br><span id="alertReason">—</span><br>LED: <span id="ledState">—</span></div></article>
<article class="card"><h2>3-pin obstacle IR / GPIO32</h2><div id="ir" class="value">—</div><div class="detail"><span id="irState">—</span><br>Stable LOW triggers the obstacle alert. Set the module threshold with a white card.</div></article>
<article class="card"><h2>MPU chip temperature</h2><div id="temperature" class="value">—</div><div class="detail">Chip temperature, not room temperature.</div></article>
<article class="card wide"><h2>Acceleration <span class="muted">g</span></h2><div class="axes"><div class="axis">X<strong id="ax">—</strong></div><div class="axis">Y<strong id="ay">—</strong></div><div class="axis">Z<strong id="az">—</strong></div></div><div id="motionStatus" class="detail">Waiting for MPU</div></article>
<article class="card wide"><h2>Gyroscope <span class="muted">degrees / second</span></h2><div class="axes"><div class="axis">X<strong id="gx">—</strong></div><div class="axis">Y<strong id="gy">—</strong></div><div class="axis">Z<strong id="gz">—</strong></div></div></article>
<article class="card wide"><h2>Sound detection / microphone</h2><div id="soundState" class="value">—</div><div class="value"><span id="soundP2p">—</span> <small>P2P ADC counts</small></div><div id="soundDetails" class="detail">Waiting for samples</div></article>
</div><div id="lastUpdate" class="muted">No sensor packet received yet.</div></section>
</div>
<footer><p class="note">Ultrasonic or stable IR LOW controls the obstacle buzzer. Sound events pulse the LED; buzzer noise is excluded from detection. Sound edges are signal transitions, not clap counts; P2P is not decibels. A raw input alone does not verify sensor health.</p><span>MAIN ESP32 serves readings. ESP32-CAM supplies video over the same Wi-Fi. No Internet is needed.</span></footer>
<script>
const el = id => document.getElementById(id);
const valueIds = ['distance','alert','ir','temperature','ax','ay','az','gx','gy','gz','soundP2p','soundState','alertReason','ledState','irState'];
let lastPacket = null;
let lastReceivedAt = 0;
let lastSequence = null;
let lastSequenceAt = 0;

function clearValues(message) {
  valueIds.forEach(id => { el(id).textContent = '—'; });
  el('motionStatus').textContent = message;
  el('soundDetails').textContent = message;
}
function markUnavailable(message) {
  el('connection').textContent = message;
  el('connection').className = 'pill warn';
  clearValues('Readings unavailable');
  el('lastUpdate').textContent = 'No current sensor data. Check MAIN power and the camera Wi-Fi connection.';
}
const fixed = (value, digits=2) => typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '—';
function validPacket(data) {
  return data && Number.isInteger(data.sequence) && data.sequence > 0
    && Number.isFinite(data.age_ms) && data.age_ms >= 0
    && (data.distance_cm === null || Number.isFinite(data.distance_cm))
    && typeof data.alert_command === 'boolean' && [0,1].includes(data.ir_raw)
    && typeof data.ir_active === 'boolean' && typeof data.led_command === 'boolean'
    && Number.isInteger(data.alert_source) && data.alert_source >= 0 && data.alert_source <= 7
    && data.sound && ['min','max','p2p','last','samples','do_raw','edges','window_ms'].every(key => Number.isFinite(data.sound[key]));
}
function renderPacket(data) {
  el('connection').textContent = 'Sensor updates connected';
  el('connection').className = 'pill ok';
  el('distance').textContent = data.distance_cm === null ? 'Unknown' : fixed(data.distance_cm,1) + ' cm';
  el('alert').textContent = data.alert_command ? 'ON' : 'OFF';
  el('ir').textContent = data.ir_raw + (data.ir_raw === 0 ? ' / LOW' : ' / HIGH');
  el('irState').textContent = data.ir_active ? 'IR signal active / obstacle command' : 'IR signal inactive';
  el('ledState').textContent = data.led_command ? 'ON' : 'OFF';
  const source = data.alert_source;
  el('alertReason').textContent = source & 4 ? 'Manual 500 ms test' : source === 3 ? 'IR + ultrasonic' : source === 2 ? 'IR' : source === 1 ? 'Ultrasonic' : 'No obstacle command';
  const m = data.motion;
  const motionValid = m && Array.isArray(m.accel_g) && Array.isArray(m.gyro_dps)
    && m.accel_g.length === 3 && m.gyro_dps.length === 3
    && [...m.accel_g,...m.gyro_dps,m.chip_temp_c].every(Number.isFinite);
  ['ax','ay','az'].forEach((id,i) => { el(id).textContent = motionValid ? fixed(m.accel_g[i]) : '—'; });
  ['gx','gy','gz'].forEach((id,i) => { el(id).textContent = motionValid ? fixed(m.gyro_dps[i]) : '—'; });
  el('temperature').textContent = motionValid ? fixed(m.chip_temp_c,1) + ' °C' : 'Unavailable';
  el('motionStatus').textContent = motionValid ? (m.calibrated === false ? 'MPU recovered: raw, uncalibrated. Restart flat/still for calibration.' : 'MPU readings received') : 'MPU unavailable — check wiring; automatic retry every 3 seconds';
  const s = data.sound;
  el('soundState').textContent = data.sound.detected ? 'DETECTED' : data.sound.paused ? 'Paused: buzzer / settling' : !data.sound.ready ? 'Calibrating quiet baseline' : data.sound.noisy ? 'Baseline too noisy: recalibrate' : 'Quiet';
  el('soundP2p').textContent = s.samples > 0 ? s.p2p : '—';
  el('soundDetails').textContent = `AO min ${s.min} / max ${s.max} / last ${s.last} · DO ${s.do_raw} · edges ${s.edges} · ${s.samples} samples / ${s.window_ms} ms · detector 50ms P2P ${s.detector_p2p} / threshold ${s.threshold} · events ${s.events}`;
  el('lastUpdate').textContent = `Packet ${data.sequence} · refreshed ${new Date().toLocaleTimeString()}`;
}
function checkFreshness() {
  if (!lastPacket) return;
  const now = performance.now();
  if (now - lastReceivedAt + lastPacket.age_ms > 3000 || now - lastSequenceAt > 3000) {
    markUnavailable('Sensor data stale');
  }
}
async function pollReadings() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch('/api/readings', {cache:'no-store', signal:controller.signal});
    if (!response.ok) throw new Error('Sensor request failed');
    const data = await response.json();
    if (!validPacket(data)) throw new Error('Invalid sensor packet');
    const now = performance.now();
    if (lastSequence !== data.sequence) { lastSequence = data.sequence; lastSequenceAt = now; }
    lastPacket = data;
    lastReceivedAt = now;
    if (data.age_ms <= 3000 && now - lastSequenceAt <= 3000) renderPacket(data);
    else markUnavailable('Sensor data stale');
  } catch (_) {
    markUnavailable('Sensor connection lost');
  } finally {
    clearTimeout(timeout);
    setTimeout(pollReadings, 500);
  }
}
function stopVideo() {
  videoWanted = false;
  el('camera').removeAttribute('src');
  el('camera').hidden = true;
  el('videoPlaceholder').hidden = false;
  el('videoPlaceholder').textContent = 'Video stopped. Sensor readings continue.';
  el('videoStatus').textContent = 'Video stopped';
}
function startVideo() {
  videoWanted = true;
  const camera = el('camera');
  camera.hidden = false;
  el('videoPlaceholder').hidden = true;
  el('videoStatus').textContent = 'Video requested — check movement in the picture';
  camera.src = 'http://192.168.4.1:81/stream?t=' + Date.now();
}
el('camera').addEventListener('error', () => {
  el('camera').hidden = true;
  el('videoPlaceholder').hidden = false;
  el('videoPlaceholder').textContent = 'Video unavailable. Check camera power, then press Start video.';
  el('videoStatus').textContent = 'Camera stream unavailable';
});
el('startVideo').addEventListener('click', startVideo);
el('stopVideo').addEventListener('click', stopVideo);
let videoWanted = true;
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
pollCameraHealth();
pollReadings();
</script>
</main></body></html>
)KAVACH_HTML";


// MAIN firmware only. Camera has its separate ESP32-CAM program.
const char *CAMERA_WIFI = "KAVACH-CAM-TEST";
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
