// Wagon ESP32-C3 SuperMini: the extra button connects GPIO4 to GND.
#include <Arduino.h>
#include <WiFi.h>
#include "kavach_wifi_local.h"
#include <WebServer.h>
#include <esp_random.h>

#if !defined(CONFIG_IDF_TARGET_ESP32C3)
#error "Select ESP32C3 Dev Module for the wagon button sketch."
#endif

constexpr uint8_t buttonPin = 4;
constexpr uint8_t slots = 64;
struct ButtonSample {
  uint32_t sequence, at, count;
  bool pressed;
};
ButtonSample journal[slots];
WebServer server(80);
uint32_t bootId, sequence, presses, lastChange, lastPacket, lastPrint;
bool rawPressed, stablePressed, serverStarted;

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

void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  Serial.begin(115200);
  bootId = esp_random();
  rawPressed = stablePressed = digitalRead(buttonPin) == LOW;
  saveButton(millis());
  server.on("/api/wagon-button", HTTP_GET, sendButton);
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
  } else if (now - lastPacket >= 1000) saveButton(now);
  if (now - lastPrint >= 200) {
    Serial.println(stablePressed ? "DABAYA" : "CHHODA");
    lastPrint = now;
  }
  if (WiFi.status() == WL_CONNECTED) {
    if (!serverStarted) { server.begin(); serverStarted = true; }
    server.handleClient();
  }
  delay(1);
}
