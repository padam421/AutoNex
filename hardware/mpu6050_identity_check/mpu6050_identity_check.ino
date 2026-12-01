#include <Wire.h>

void setup() {
  Serial.begin(115200);
  delay(500);
  Wire.begin(21, 22, 100000);
}

void loop() {
  Wire.beginTransmission(0x68);
  Wire.write(0x75);
  uint8_t error = Wire.endTransmission(false);

  if (error != 0) {
    Serial.print("I2C error: ");
    Serial.println(error);
  } else if (Wire.requestFrom((uint8_t)0x68, (size_t)1) == 1) {
    uint8_t id = Wire.read();
    Serial.print("WHO_AM_I = 0x");
    if (id < 0x10) {
      Serial.print("0");
    }
    Serial.println(id, HEX);
  } else {
    Serial.println("Chip ID read failed");
  }

  delay(1000);
}
