struct WagonSample;
#include <Adafruit_VL53L0X.h>
#include <Wire.h>
#include <WiFi.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <esp_random.h>
#include "kavach_wifi_local.h"

#if !defined(CONFIG_IDF_TARGET_ESP32C3)
#error "Choose ESP32C3 Dev Module with USB CDC on boot."
#endif

// ESP32-C3 SuperMini: VIN -> 3.3V, GND -> G, SDA -> 6, SCL -> 7.
constexpr int sdaPin = 6;
constexpr int sclPin = 7;
// TCRT5000 module powered at 3.3 V: DO -> GPIO3, AO -> GPIO1.
constexpr int wheelDigitalPin = 3;
constexpr int wheelAnalogPin = 1;
constexpr uint32_t retryIntervalMs = 1500;
Adafruit_VL53L0X sensor;
bool sensorReady = false;
uint32_t lastAttemptMs = 0;

// Release an interrupted I2C transfer without driving either line high.
bool releaseBus() {
  pinMode(sdaPin, INPUT_PULLUP);
  pinMode(sclPin, INPUT_PULLUP);
  delayMicroseconds(10);
  if (digitalRead(sclPin) && !digitalRead(sdaPin)) {
    for (int pulse = 0; pulse < 9 && !digitalRead(sdaPin); ++pulse) {
      digitalWrite(sclPin, LOW);
      pinMode(sclPin, OUTPUT_OPEN_DRAIN);
      delayMicroseconds(10);
      pinMode(sclPin, INPUT_PULLUP);
      delayMicroseconds(10);
      if (!digitalRead(sclPin)) break;
    }
    if (digitalRead(sclPin)) {
      digitalWrite(sclPin, LOW);
      pinMode(sclPin, OUTPUT_OPEN_DRAIN);
      digitalWrite(sdaPin, LOW);
      pinMode(sdaPin, OUTPUT_OPEN_DRAIN);
      delayMicroseconds(10);
      pinMode(sclPin, INPUT_PULLUP);
      delayMicroseconds(10);
      pinMode(sdaPin, INPUT_PULLUP);
      delayMicroseconds(10);
    }
  }
  const int sda = digitalRead(sdaPin);
  const int scl = digitalRead(sclPin);
  if (!sda || !scl) {
    Serial.printf("I2C line held low: SDA6=%d SCL7=%d.\n", sda, scl);
    return false;
  }
  return true;
}

bool startSensor() {
  if (!releaseBus()) return false;
  if (!Wire.begin(sdaPin, sclPin, 100000)) {
    Serial.println("I2C setup failed.");
    return false;
  }
  Wire.setTimeOut(50);
  Wire.beginTransmission(VL53L0X_I2C_ADDR);
  const uint8_t busError = Wire.endTransmission();
  if (busError != 0) {
    Serial.printf("No VL53L0X response at 0x29 on SDA6/SCL7 (I2C error %u).\n", busError);
  } else if (sensor.begin(VL53L0X_I2C_ADDR, false, &Wire)) {
    Serial.printf("VL53L0X ready on SDA=%d SCL=%d.\n", sdaPin, sclPin);
    return true;
  } else {
    Serial.printf("Device acknowledged 0x29, VL53L0X initialization failed (status %d).\n", int(sensor.Status));
  }
  Wire.end();
  return false;
}


constexpr uint8_t buttonPin = 4;
constexpr uint32_t sampleInterval = 250;
constexpr uint8_t capacity = 64;
const char *ssid = "KAVACH-CAM-TEST";
WebServer server(80);
struct WagonSample {
  uint32_t sequence, at, presses;
  bool pressed;
  uint8_t wheelDO;
  uint16_t wheelAO;
  int rangeMm, rangeStatus;
  const char *tofState;
};
WagonSample journal[capacity]{};
uint32_t sequence = 0, bootId = 0, presses = 0, buttonChanged = 0;
uint32_t lastSample = 0, lastWifiAttempt = 0;
bool buttonRaw = false, buttonPressed = false, online = false;
int rangeMm = -1, rangeStatus = -1;
const char *tofState = "STARTING";

void measureTof() {
  rangeMm = -1;
  rangeStatus = -1;
  if (!sensorReady) {
    if (millis() - lastAttemptMs < retryIntervalMs) return;
    lastAttemptMs = millis();
    sensorReady = startSensor();
    if (!sensorReady) { tofState = "SENSOR_OFFLINE"; return; }
  }
  VL53L0X_RangingMeasurementData_t reading{};
  if (sensor.rangingTest(&reading) != VL53L0X_ERROR_NONE) {
    tofState = "READ_ERROR";
    sensorReady = false;
    Wire.end();
    lastAttemptMs = millis();
    return;
  }
  rangeStatus = reading.RangeStatus;
  if (rangeStatus != 0 || reading.RangeMilliMeter == 0 || reading.RangeMilliMeter >= 8190) {
    tofState = "INVALID_RANGE";
    return;
  }
  rangeMm = reading.RangeMilliMeter;
  tofState = "OK";
}

void saveSample() {
  measureTof();
  ++sequence;
  const uint32_t now = millis();
  auto &row = journal[(sequence - 1) % capacity];
  row = {sequence, now, presses, buttonPressed, uint8_t(digitalRead(wheelDigitalPin)),
         uint16_t(analogRead(wheelAnalogPin)), rangeMm, rangeStatus, tofState};
  lastSample = now;
  if (Serial) {
    Serial.printf("TCRT5000 DO=%u AO=%u | ToF=%s", row.wheelDO, row.wheelAO, tofState);
    if (rangeMm >= 0) Serial.printf(" | Distance: %d mm (%.1f cm)", rangeMm, rangeMm / 10.0);
    Serial.printf(" | Button=%s | Wi-Fi=%s\n", buttonPressed ? "DABAYA" : "CHHODA",
                  WiFi.status() == WL_CONNECTED ? "connected" : "connecting");
  }
}

String tofJson(const WagonSample &r) {
  String data = "{\"status\":\"";
  data += r.tofState;
  data += "\",\"distance_mm\":";
  data += r.rangeMm < 0 ? String("null") : String(r.rangeMm);
  data += ",\"range_status\":";
  data += r.rangeStatus < 0 ? String("null") : String(r.rangeStatus);
  return data + "}";
}

void sendSamples() {
  const uint32_t oldest = sequence > capacity ? sequence - capacity + 1 : 1;
  const uint32_t after = strtoul(server.arg("after").c_str(), nullptr, 10);
  uint32_t first = server.hasArg("after") ? oldest : sequence;
  if (server.arg("boot") == String(bootId) && after >= oldest && after <= sequence) {
    first = after == sequence ? sequence : after + 1;
  }
  String data = "{\"firmware\":\"KAVACH wagon C3\",\"version\":2,\"packets\":[";
  data.reserve(2400);
  const uint32_t count = min(uint32_t(8), sequence - first + 1);
  for (uint32_t i = 0; i < count; ++i) {
    const auto &r = journal[(first + i - 1) % capacity];
    if (i) data += ',';
    data += "{\"sequence\":" + String(r.sequence) + ",\"age_ms\":" + String(millis() - r.at);
    data += ",\"boot_id\":" + String(bootId) + ",\"count\":" + String(r.presses);
    data += r.pressed ? ",\"pressed\":true" : ",\"pressed\":false";
    data += ",\"tof\":" + tofJson(r);
    data += ",\"wheel\":{\"do_raw\":" + String(r.wheelDO) + ",\"ao_raw\":" + String(r.wheelAO) + "}}";
  }
  server.sendHeader("Cache-Control", "no-store");
  server.send(200, "application/json", data + "]}");
}

void serviceWifi() {
  const bool connected = WiFi.status() == WL_CONNECTED;
  if (connected && !online) {
    server.begin();
    MDNS.begin("kavach-wagon");
    Serial.printf("C3 Wi-Fi IP: %s\n", WiFi.localIP().toString().c_str());
  } else if (!connected && online) {
    server.stop();
    MDNS.end();
  }
  online = connected;
  if (connected) server.handleClient();
  else if (millis() - lastWifiAttempt >= 10000) {
    lastWifiAttempt = millis();
    WiFi.begin(ssid, KAVACH_WIFI_PASSWORD);
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(wheelDigitalPin, INPUT); pinMode(wheelAnalogPin, INPUT);
  analogReadResolution(12);
  pinMode(buttonPin, INPUT_PULLUP);
  buttonPressed = buttonRaw = digitalRead(buttonPin) == LOW;
  bootId = esp_random();
  server.on("/api/wagon-button", HTTP_GET, sendSamples);
  server.on("/api/tof", HTTP_GET, []() {
    server.sendHeader("Cache-Control", "no-store");
    server.send(200, "application/json", tofJson(journal[(sequence - 1) % capacity]));
  });
  WiFi.setHostname("kavach-wagon");
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(ssid, KAVACH_WIFI_PASSWORD);
  lastWifiAttempt = millis();
  lastAttemptMs = millis() - retryIntervalMs;
  saveSample();
}

void loop() {
  serviceWifi();
  const uint32_t now = millis();
  const bool raw = digitalRead(buttonPin) == LOW;
  if (raw != buttonRaw) { buttonRaw = raw; buttonChanged = now; }
  if (raw != buttonPressed && now - buttonChanged >= 25) {
    buttonPressed = raw;
    if (raw) ++presses;
    saveSample();
  } else if (now - lastSample >= sampleInterval) saveSample();
  delay(1);
}
