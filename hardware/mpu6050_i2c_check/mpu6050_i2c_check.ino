#include <Wire.h>

void setup() {
  Serial.begin(115200);
  delay(500);
  if (!Wire.begin(21, 22, 100000)) {
    Serial.println("I2C start failed");
    while (true) {
      delay(1000);
    }
  }
  Serial.println("KAVACH: MPU6050 connection test");
}

void loop() {
  bool found = false;
  for (uint8_t address = 0x68; address <= 0x69; address++) {
    Wire.beginTransmission(address);
    if (Wire.endTransmission() == 0) {
      Serial.print("I2C device found: 0x");
      Serial.println(address, HEX);
      found = true;
    }
  }
  if (!found) {
    Serial.println("No response at 0x68 or 0x69");
  }
  delay(2000);
}
