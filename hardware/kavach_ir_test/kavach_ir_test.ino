#include <Arduino.h>
#include <Wire.h>
#include <MPU6500_WE.h>

const uint8_t TRIG_PIN = 27;
const uint8_t ECHO_PIN = 26;
const uint8_t LED_PIN = 25;
const uint8_t RELAY_DRIVER_PIN = 33;
const uint8_t IR_PIN = 32;
const float ALERT_DISTANCE_CM = 20.0f;
const unsigned long ECHO_TIMEOUT_US = 30000UL;

MPU6500_WE motionSensor(0x68);
bool motionReady = false;

bool motionResponds() {
  Wire.beginTransmission(0x68);
  return Wire.endTransmission() == 0;
}

void setAlert(bool enabled) {
  digitalWrite(LED_PIN, enabled ? HIGH : LOW);
  // The existing BC547 driver pulls the active-low relay IN to ground.
  digitalWrite(RELAY_DRIVER_PIN, enabled ? HIGH : LOW);
}

void setup() {
  digitalWrite(RELAY_DRIVER_PIN, LOW);
  pinMode(RELAY_DRIVER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  pinMode(TRIG_PIN, OUTPUT);
  digitalWrite(TRIG_PIN, LOW);
  pinMode(ECHO_PIN, INPUT);
  // Suitable for a 3.3 V module with a comparator/open-collector output.
  // HIGH can also mean a disconnected signal wire; it is not a health check.
  pinMode(IR_PIN, INPUT_PULLUP);

  Serial.begin(115200);
  delay(1000);
  Serial.println("KAVACH: MPU6500 + HC-SR04 + LED + relay buzzer + IR raw test");
  Serial.println("IR OUT -> GPIO32; IR VCC -> 3V3; IR GND -> common GND.");
  Serial.println("Move a white card in/out and compare IR raw 0/1.");
  Serial.println("IR is monitored only. Distance controls the existing alert.");
  Serial.println("LED startup test: 3 blinks. Keep MPU flat and still.");

  for (uint8_t blink = 0; blink < 3; ++blink) {
    digitalWrite(LED_PIN, HIGH);
    delay(250);
    digitalWrite(LED_PIN, LOW);
    delay(250);
  }

  if (Wire.begin(21, 22, 100000)) {
    motionReady = motionSensor.init();
  }
  if (motionReady) {
    Serial.println("Keep MPU flat, +Z up, and still - calibrating...");
    delay(2000);
    motionSensor.autoOffsets();
    Serial.println("Done! Readings starting.");
  } else {
    Serial.println("MPU6500 unavailable; other tests will continue.");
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
    setAlert(false);
    Serial.println("Distance: no echo (unknown) | LED + buzzer command: OFF");
  } else {
    const float distanceCm = echoUs * 0.0343f / 2.0f;
    const bool alert = distanceCm <= ALERT_DISTANCE_CM;
    setAlert(alert);
    Serial.printf("Distance: %.1f cm | LED + buzzer command: %s\n",
                  distanceCm, alert ? "ON" : "OFF");
  }

  const int irRaw = digitalRead(IR_PIN);
  Serial.printf("IR raw: %d (%s) | compare with card present/absent\n",
                irRaw, irRaw == LOW ? "LOW" : "HIGH");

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
