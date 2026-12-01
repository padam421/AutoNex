#include <Arduino.h>
#include <Wire.h>
#include <MPU6500_WE.h>

const uint8_t TRIG_PIN = 27;
const uint8_t ECHO_PIN = 26;
const unsigned long ECHO_TIMEOUT_US = 30000UL;

MPU6500_WE motionSensor(0x68);
bool motionReady = false;

bool motionResponds() {
  Wire.beginTransmission(0x68);
  return Wire.endTransmission() == 0;
}

void setup() {
  Serial.begin(115200);
  delay(1000);

  pinMode(TRIG_PIN, OUTPUT);
  digitalWrite(TRIG_PIN, LOW);
  pinMode(ECHO_PIN, INPUT);

  Serial.println("KAVACH: MPU6500 + HC-SR04 test");
  if (Wire.begin(21, 22, 100000)) {
    motionReady = motionSensor.init();
  }

  if (motionReady) {
    Serial.println("Keep MPU flat, +Z up, and still - calibrating...");
    delay(2000);
    motionSensor.autoOffsets();
    Serial.println("Done! Motion and distance readings starting.");
  } else {
    Serial.println("MPU6500 unavailable; distance test will continue.");
  }
}

void loop() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  const unsigned long echoUs = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  if (echoUs == 0) {
    Serial.println("Distance: no echo");
  } else {
    const float distanceCm = echoUs * 0.0343f / 2.0f;
    Serial.printf("Distance: %.1f cm\n", distanceCm);
  }

  if (motionReady && motionResponds()) {
    const xyzFloat acceleration = motionSensor.getGValues();
    const xyzFloat rotation = motionSensor.getGyrValues();
    Serial.printf("Acceleration (g): X=%.2f Y=%.2f Z=%.2f\n",
                  acceleration.x, acceleration.y, acceleration.z);
    Serial.printf("Gyroscope (deg/s): X=%.2f Y=%.2f Z=%.2f\n",
                  rotation.x, rotation.y, rotation.z);
    Serial.printf("MPU chip temperature: %.2f C\n",
                  motionSensor.getTemperature());
  } else {
    Serial.println("MPU unavailable: check wiring, then reset.");
  }

  Serial.println("------------------------------");
  delay(500);
}
