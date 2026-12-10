// C3 wagon bench test: existing button/Wi-Fi journal plus one VL53L0X.
// SDA=6, SCL=7, button=4 to GND. Sensor VIN=3V3, common GND.
// This sketch does not drive a motor or make automatic braking decisions.
#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <Wire.h>
#include <VL53L0X.h>
#include <esp_random.h>
#include "kavach_wifi_local.h"

#if !defined(CONFIG_IDF_TARGET_ESP32C3)
#error "Select ESP32C3 Dev Module, USB CDC On Boot enabled."
#endif

constexpr uint8_t buttonPin = 4, sdaPin = 6, sclPin = 7, slots = 64;
struct ButtonSample { uint32_t sequence, at, count; bool pressed; };
ButtonSample journal[slots];
WebServer server(80);
VL53L0X sensor;
uint32_t bootId, sequence, presses, lastChange, lastPacket, lastPrint;
bool rawPressed, stablePressed, serverStarted, busReady, sensorReady;
uint8_t startupSda, startupScl;
uint8_t clearedSda, clearedScl, recoveryPulses;
uint32_t lastInit, lastPoll, lastRangeAt, rangeSequence;
uint16_t rawDistance;
uint8_t rawRangeStatus;
const char *tofState = "STARTING";

void releaseBusInputs() {
  pinMode(sdaPin, INPUT_PULLUP);
  pinMode(sclPin, INPUT_PULLUP);
  delay(5);
}

void recoverBusOnce() {
  // NXP UM10204 section 3.1.16: up to nine clocks for stuck SDA.
  // Drive LOW only; HIGH is always a released line, never push-pull.
  releaseBusInputs();
  startupSda = digitalRead(sdaPin);
  startupScl = digitalRead(sclPin);
  for (uint8_t i = 0; i < 9 && digitalRead(sdaPin) == LOW && digitalRead(sclPin) == HIGH; ++i) {
    digitalWrite(sclPin, LOW);
    pinMode(sclPin, OUTPUT_OPEN_DRAIN);
    delayMicroseconds(20);
    pinMode(sclPin, INPUT_PULLUP);
    delay(1);
    ++recoveryPulses;
  }
  if (recoveryPulses && digitalRead(sclPin) == HIGH && digitalRead(sdaPin) == HIGH) {
    // STOP: SDA transitions from LOW to released while SCL is released HIGH.
    digitalWrite(sdaPin, LOW);
    pinMode(sdaPin, OUTPUT_OPEN_DRAIN);
    delayMicroseconds(20);
    pinMode(sdaPin, INPUT_PULLUP);
  }
  delay(5);
  clearedSda = digitalRead(sdaPin);
  clearedScl = digitalRead(sclPin);
}

void saveButton(uint32_t now) {
  ++sequence;
  journal[(sequence - 1) % slots] = {sequence, now, presses, stablePressed};
  lastPacket = now;
}

void sendButton() {
  const bool sameBoot = server.arg("boot") == String(bootId);
  const uint32_t after = strtoul(server.arg("after").c_str(), nullptr, 10);
  uint32_t first = sequence > slots ? sequence - slots + 1 : 1;
  if (sameBoot && after >= first && after < sequence) first = after + 1;
  if (sameBoot && after == sequence) first = sequence;
  String data = "{\"firmware\":\"KAVACH wagon C3\",\"packets\":[";
  for (uint32_t i = 0; i < 8 && i <= sequence - first; ++i) {
    const auto &row = journal[(first + i - 1) % slots];
    if (i) data += ',';
    data += "{\"sequence\":" + String(row.sequence) + ",\"age_ms\":" + String(millis() - row.at);
    data += ",\"boot_id\":" + String(bootId) + ",\"count\":" + String(row.count);
    data += row.pressed ? ",\"pressed\":true}" : ",\"pressed\":false}";
  }
  data += "]}";
  server.sendHeader("Cache-Control", "no-store");
  server.send(200, "application/json", data);
}

const char *rangeState() {
  if (sensorReady && rangeSequence && millis() - lastRangeAt > 500) return "STALE";
  return tofState;
}

bool rangeOk() {
  // Device status 11 is a completed hardware range, not full ST PAL calibration.
  return sensorReady && rangeSequence && millis() - lastRangeAt <= 500 &&
         rawRangeStatus == 11 && rawDistance > 0 && rawDistance < 8190 &&
         strcmp(tofState, "OK") == 0;
}

void sendTof() {
  String data = "{\"firmware\":\"KAVACH C3 ToF bench v1\",\"status\":\"";
  data += rangeState();
  data += "\",\"distance_mm\":";
  data += rangeOk() ? String(rawDistance) : String("null");
  data += ",\"raw_distance_mm\":";
  data += rangeSequence ? String(rawDistance) : String("null");
  data += ",\"device_status_raw\":";
  data += rangeSequence ? String(rawRangeStatus) : String("null");
  data += ",\"sample_age_ms\":";
  data += rangeSequence ? String(millis() - lastRangeAt) : String("null");
  data += ",\"sequence\":" + String(rangeSequence) + ",\"button_presses\":" + String(presses);
  data += stablePressed ? ",\"button_pressed\":true}" : ",\"button_pressed\":false}";
  server.sendHeader("Cache-Control", "no-store");
  server.send(200, "application/json", data);
}

void startSensor() {
  lastInit = millis();
  sensorReady = false;
  if (!busReady) {
    releaseBusInputs();
    clearedSda = digitalRead(sdaPin);
    clearedScl = digitalRead(sclPin);
    if (!clearedSda || !clearedScl) {
      tofState = !clearedSda ? "SDA6_STUCK_LOW" : "SCL7_STUCK_LOW";
      if (Serial) Serial.printf("BUS INPUT_PULLUP SDA6=%u SCL7=%u recovery_clocks=%u\n", clearedSda, clearedScl, recoveryPulses);
      return;
    }
    busReady = Wire.begin(sdaPin, sclPin, 100000);
    Wire.setTimeOut(25);
    if (!busReady) { tofState = "I2C_START_FAIL"; return; }
  }
  Wire.beginTransmission(0x29);
  const uint8_t ack = Wire.endTransmission();
  if (ack) {
    tofState = ack == 5 ? "I2C_BUS_TIMEOUT" : (ack == 2 ? "NO_SENSOR_AT_0x29" : "I2C_BUS_ERROR");
    if (Serial) Serial.printf("I2C address=0x29 error=%u SDA6=%d SCL7=%d boot_pullup_SDA6=%u boot_pullup_SCL7=%u\n",
      ack, digitalRead(sdaPin), digitalRead(sclPin), startupSda, startupScl);
    return;
  }
  const uint8_t model = sensor.readReg(VL53L0X::IDENTIFICATION_MODEL_ID);
  if (sensor.last_status || model != 0xEE) {
    tofState = "MODEL_ID_ERROR";
    if (Serial) Serial.printf("I2C ACK; model=0x%02X (expected 0xEE)\n", model);
    return;
  }
  sensor.setTimeout(500);
  if (!sensor.init()) { tofState = "SENSOR_INIT_FAIL"; return; }
  if (!sensor.setMeasurementTimingBudget(33000)) { tofState = "TIMING_SETUP_FAIL"; return; }
  sensor.setTimeout(50);
  sensor.startContinuous(100);
  if (sensor.last_status) { tofState = "I2C_WRITE_ERROR"; return; }
  sensorReady = true;
  lastRangeAt = millis();
  tofState = "WAITING_FOR_RANGE";
  if (Serial) Serial.println("VL53L0X FOUND address=0x29 model=0xEE; ranging started");
}

void updateSensor(uint32_t now) {
  if (!sensorReady) {
    if (now - lastInit >= 5000) startSensor();
    return;
  }
  if (now - lastPoll < 20) return;
  lastPoll = now;
  const uint8_t ready = sensor.readReg(VL53L0X::RESULT_INTERRUPT_STATUS);
  if (sensor.last_status) { sensorReady = false; tofState = "I2C_READ_ERROR"; return; }
  if ((ready & 7) == 0) {
    if (now - lastRangeAt > 750) { sensorReady = false; tofState = "RANGE_TIMEOUT"; }
    return;
  }
  const uint8_t status = sensor.readReg(VL53L0X::RESULT_RANGE_STATUS);
  if (sensor.last_status) { sensorReady = false; tofState = "I2C_READ_ERROR"; return; }
  const uint16_t mm = sensor.readRangeContinuousMillimeters();
  if (sensor.timeoutOccurred() || sensor.last_status) {
    sensorReady = false; tofState = "RANGE_READ_ERROR"; return;
  }
  rawDistance = mm;
  rawRangeStatus = (status & 0x78) >> 3;
  ++rangeSequence;
  lastRangeAt = millis();
  tofState = rawRangeStatus == 11 && mm > 0 && mm < 8190 ? "OK" : "INVALID_RANGE";
}

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  Serial.begin(115200);
  bootId = esp_random();
  rawPressed = stablePressed = digitalRead(buttonPin) == LOW;
  saveButton(millis());
  recoverBusOnce();
  startSensor();
  server.on("/api/wagon-button", HTTP_GET, sendButton);
  server.on("/api/tof", HTTP_GET, sendTof);
  server.on("/", HTTP_GET, []() {
    server.send(200, "text/plain", "KAVACH C3 sensor bench test\nDistance: /api/tof\nButton: /api/wagon-button\n");
  });
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin("KAVACH-CAM-TEST", KAVACH_WIFI_PASSWORD);
}

void loop() {
  const uint32_t now = millis();
  const bool pressed = digitalRead(buttonPin) == LOW;
  if (pressed != rawPressed) { rawPressed = pressed; lastChange = now; }
  if (stablePressed != rawPressed && now - lastChange >= 25) {
    stablePressed = rawPressed;
    if (stablePressed) ++presses;
    saveButton(now);
    if (Serial) Serial.printf("BUTTON %s presses=%lu\n", stablePressed ? "DABAYA" : "CHHODA", (unsigned long)presses);
  } else if (now - lastPacket >= 1000) saveButton(now);
  if (WiFi.status() == WL_CONNECTED) {
    if (!serverStarted) {
      server.begin(); serverStarted = true;
      if (Serial) Serial.printf("WIFI connected IP=%s\n", WiFi.localIP().toString().c_str());
    }
    server.handleClient();
  }
  updateSensor(now);
  if (millis() - lastPrint >= 250) {
    if (Serial) {
      Serial.printf("TOF status=%s distance_mm=", rangeState());
      if (rangeOk()) Serial.print(rawDistance); else Serial.print("NA");
      Serial.printf(" raw_mm=%u raw_status=%u sample=%lu button=%s presses=%lu boot_SDA6=%u boot_SCL7=%u recovery_SDA6=%u recovery_SCL7=%u clocks=%u\n",
        rawDistance, rawRangeStatus, (unsigned long)rangeSequence,
        stablePressed ? "DABAYA" : "CHHODA", (unsigned long)presses, startupSda, startupScl, clearedSda, clearedScl, recoveryPulses);
    }
    lastPrint = millis();
  }
  delay(1);
}
