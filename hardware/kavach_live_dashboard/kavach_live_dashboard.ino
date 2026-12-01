#include <Arduino.h>
#include <Wire.h>
#include <MPU6500_WE.h>
#include <WiFi.h>
#include "kavach_wifi_local.h"
#include <WebServer.h>
#include <math.h>
#include "dashboard_page.h"

// Upload to the MAIN ESP32 Dev Module. The camera keeps its existing code.
const char *CAMERA_WIFI = "KAVACH-CAM-TEST";
const char *CAMERA_PASSWORD = KAVACH_WIFI_PASSWORD;
const uint8_t TRIG_PIN = 27;
const uint8_t ECHO_PIN = 26;
const uint8_t LED_PIN = 25;
const uint8_t RELAY_DRIVER_PIN = 33;
const uint8_t IR_PIN = 32;
const uint8_t SOUND_AO_PIN = 34;  // ADC1: usable while Wi-Fi is running.
const uint8_t SOUND_DO_PIN = 14;
const float ALERT_DISTANCE_CM = 20.0f;
const uint32_t SENSOR_INTERVAL_MS = 100;
const uint32_t REPORT_INTERVAL_MS = 500;
const uint32_t ECHO_TIMEOUT_US = 30000;

MPU6500_WE motionSensor(0x68);
WebServer server(80);
bool motionReady = false;
bool webStarted = false;
bool wifiWasConnected = false;
uint32_t lastWifiAttemptMs = 0;
uint32_t lastAddressPrintMs = 0;
uint32_t lastSensorsMs = 0;
uint32_t lastReportMs = 0;

portMUX_TYPE edgeMux = portMUX_INITIALIZER_UNLOCKED;
volatile uint32_t soundEdgeTotal = 0;
uint32_t previousSoundEdges = 0;

struct SensorReading {
  bool distanceValid = false;
  float distanceCm = 0;
  bool alertCommand = false;
  int irRaw = HIGH;
  bool motionValid = false;
  xyzFloat acceleration = {};
  xyzFloat rotation = {};
  float chipTemperature = 0;
};

struct SoundWindow {
  int minimum = 4095;
  int maximum = 0;
  int last = 0;
  uint32_t samples = 0;
};

struct Telemetry {
  uint32_t sequence = 0;
  uint32_t sampledMs = 0;
  SensorReading sensor;
  SoundWindow sound;
  int soundDo = HIGH;
  uint32_t edges = 0;
  uint32_t windowMs = 0;
};

SensorReading current;
SoundWindow soundWindow;
Telemetry latest;

void ARDUINO_ISR_ATTR onSoundChange() {
  portENTER_CRITICAL_ISR(&edgeMux);
  ++soundEdgeTotal;
  portEXIT_CRITICAL_ISR(&edgeMux);
}

uint32_t edgeSnapshot() {
  portENTER_CRITICAL(&edgeMux);
  const uint32_t value = soundEdgeTotal;
  portEXIT_CRITICAL(&edgeMux);
  return value;
}

void setAlert(bool enabled) {
  digitalWrite(LED_PIN, enabled ? HIGH : LOW);
  // HIGH drives the existing BC547, which pulls active-low relay IN down.
  digitalWrite(RELAY_DRIVER_PIN, enabled ? HIGH : LOW);
}

bool finiteVector(const xyzFloat &value) {
  return isfinite(value.x) && isfinite(value.y) && isfinite(value.z);
}

void readSensors() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  const uint32_t echoUs = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  current.distanceValid = echoUs != 0;
  current.distanceCm = echoUs * 0.0343f / 2.0f;
  // Preserve the previous BENCH rule: no echo is UNKNOWN, command OFF.
  current.alertCommand = current.distanceValid && current.distanceCm <= ALERT_DISTANCE_CM;
  setAlert(current.alertCommand);
  current.irRaw = digitalRead(IR_PIN);

  current.motionValid = false;
  if (motionReady) {
    Wire.beginTransmission(0x68);
    if (Wire.endTransmission() == 0) {
      current.acceleration = motionSensor.getGValues();
      current.rotation = motionSensor.getGyrValues();
      current.chipTemperature = motionSensor.getTemperature();
      current.motionValid = finiteVector(current.acceleration)
                            && finiteVector(current.rotation)
                            && isfinite(current.chipTemperature);
    }
  }
}

void sampleSoundBurst() {
  // Fast ADC bursts interleave with ranging and web requests. This is not
  // continuous audio. Interrupt-counted DO edges also run between bursts.
  for (uint8_t index = 0; index < 64; ++index) {
    const int raw = analogRead(SOUND_AO_PIN);
    if (raw < soundWindow.minimum) soundWindow.minimum = raw;
    if (raw > soundWindow.maximum) soundWindow.maximum = raw;
    soundWindow.last = raw;
    ++soundWindow.samples;
  }
}

String telemetryJson() {
  String json;
  json.reserve(900);
  json = "{\"sequence\":";
  json += latest.sequence;
  json += ",\"age_ms\":";
  json += static_cast<uint32_t>(millis() - latest.sampledMs);
  json += ",\"distance_cm\":";
  json += latest.sensor.distanceValid ? String(latest.sensor.distanceCm, 1) : String("null");
  json += ",\"alert_command\":";
  json += latest.sensor.alertCommand ? "true" : "false";
  json += ",\"ir_raw\":";
  json += latest.sensor.irRaw;
  json += ",\"motion\":";
  if (latest.sensor.motionValid) {
    const xyzFloat &a = latest.sensor.acceleration;
    const xyzFloat &g = latest.sensor.rotation;
    json += "{\"accel_g\":[" + String(a.x, 2) + "," + String(a.y, 2) + "," + String(a.z, 2);
    json += "],\"gyro_dps\":[" + String(g.x, 2) + "," + String(g.y, 2) + "," + String(g.z, 2);
    json += "],\"chip_temp_c\":" + String(latest.sensor.chipTemperature, 2) + "}";
  } else {
    json += "null";
  }
  json += ",\"sound\":{\"min\":";
  json += latest.sound.minimum;
  json += ",\"max\":";
  json += latest.sound.maximum;
  json += ",\"p2p\":";
  json += latest.sound.maximum - latest.sound.minimum;
  json += ",\"last\":";
  json += latest.sound.last;
  json += ",\"samples\":";
  json += latest.sound.samples;
  json += ",\"do_raw\":";
  json += latest.soundDo;
  json += ",\"edges\":";
  json += latest.edges;
  json += ",\"window_ms\":";
  json += latest.windowMs;
  json += "}}";
  return json;
}

void printAddress() {
  Serial.print("OPEN COMBINED PAGE: http://");
  Serial.print(WiFi.localIP());
  Serial.println("/");
  Serial.println("Phone Wi-Fi: KAVACH-CAM-TEST");
}

void serviceWifi() {
  const uint32_t now = millis();
  const bool connected = WiFi.status() == WL_CONNECTED;
  if (connected) {
    if (!webStarted) {
      server.begin();
      webStarted = true;
    }
    if (!wifiWasConnected || now - lastAddressPrintMs >= 10000) {
      printAddress();
      lastAddressPrintMs = now;
    }
  } else {
    if (wifiWasConnected) Serial.println("Camera Wi-Fi disconnected. Sensors continue; reconnecting.");
    if (now - lastWifiAttemptMs >= 15000) {
      Serial.println("Waiting for KAVACH-CAM-TEST. Keep only MAIN ESP32 and one phone on that network.");
      WiFi.reconnect();
      lastWifiAttemptMs = now;
    }
  }
  wifiWasConnected = connected;
}

void setup() {
  pinMode(RELAY_DRIVER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  setAlert(false);
  pinMode(TRIG_PIN, OUTPUT);
  digitalWrite(TRIG_PIN, LOW);
  pinMode(ECHO_PIN, INPUT);
  pinMode(IR_PIN, INPUT_PULLUP);
  pinMode(SOUND_AO_PIN, INPUT);
  pinMode(SOUND_DO_PIN, INPUT_PULLUP);
  analogReadResolution(12);
  analogSetPinAttenuation(SOUND_AO_PIN, ADC_11db);

  Serial.begin(115200);
  delay(1000);
  Serial.println("KAVACH MAIN LIVE DASHBOARD V1");
  Serial.println("Keep MPU flat and still for calibration. Camera stays on its own board.");
  for (uint8_t blink = 0; blink < 3; ++blink) {
    digitalWrite(LED_PIN, HIGH);
    delay(200);
    digitalWrite(LED_PIN, LOW);
    delay(200);
  }
  if (Wire.begin(21, 22, 100000)) {
    Wire.setTimeOut(20);
    motionReady = motionSensor.init();
  }
  if (motionReady) {
    delay(2000);
    motionSensor.autoOffsets();
  } else {
    Serial.println("MPU unavailable; distance/IR/sound still run.");
  }

  server.on("/", HTTP_GET, []() {
    server.sendHeader("Cache-Control", "no-store");
    server.send_P(200, "text/html; charset=utf-8", DASHBOARD_PAGE);
  });
  server.on("/api/readings", HTTP_GET, []() {
    server.sendHeader("Cache-Control", "no-store");
    if (latest.sequence == 0) {
      server.send(503, "application/json", "{\"error\":\"Waiting for first sensor sample\"}");
    } else {
      server.send(200, "application/json", telemetryJson());
    }
  });
  server.onNotFound([]() { server.send(404, "text/plain", "Not found"); });

  attachInterrupt(SOUND_DO_PIN, onSoundChange, CHANGE);
  previousSoundEdges = edgeSnapshot();
  lastReportMs = millis();
  lastSensorsMs = millis() - SENSOR_INTERVAL_MS;
  WiFi.setHostname("kavach-main");
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(CAMERA_WIFI, CAMERA_PASSWORD);
  lastWifiAttemptMs = millis();
  Serial.println("Joining camera Wi-Fi; sensor sampling continues even while disconnected.");
}

void loop() {
  serviceWifi();
  if (webStarted && wifiWasConnected) server.handleClient();
  const uint32_t now = millis();
  if (now - lastSensorsMs >= SENSOR_INTERVAL_MS) {
    readSensors();
    lastSensorsMs = millis();
  }
  sampleSoundBurst();
  const uint32_t reportMs = millis();
  if (reportMs - lastReportMs >= REPORT_INTERVAL_MS) {
    latest.sensor = current;
    latest.sound = soundWindow;
    latest.soundDo = digitalRead(SOUND_DO_PIN);
    const uint32_t total = edgeSnapshot();
    latest.edges = total - previousSoundEdges;
    previousSoundEdges = total;
    latest.windowMs = reportMs - lastReportMs;
    latest.sampledMs = reportMs;
    ++latest.sequence;
    lastReportMs = reportMs;
    soundWindow = SoundWindow{};
    Serial.println(telemetryJson());
  }
  delay(1);
}
