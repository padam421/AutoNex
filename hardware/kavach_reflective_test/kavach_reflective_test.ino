#include <Arduino.h>
#include <Wire.h>
#include <MPU6500_WE.h>

const uint8_t TRIG_PIN = 27;
const uint8_t ECHO_PIN = 26;
const uint8_t LED_PIN = 25;
const uint8_t RELAY_DRIVER_PIN = 33;
const uint8_t IR_PIN = 32;
const uint8_t SOUND_AO_PIN = 34;
const uint8_t SOUND_DO_PIN = 14;
const uint8_t REFLECT_AO_PIN = 35;
const uint8_t REFLECT_DO_PIN = 13;
const float ALERT_DISTANCE_CM = 20.0f;
const unsigned long ECHO_TIMEOUT_US = 30000UL;
const unsigned long SOUND_WINDOW_MS = 500UL;

MPU6500_WE motionSensor(0x68);
bool motionReady = false;

portMUX_TYPE soundEdgeMux = portMUX_INITIALIZER_UNLOCKED;
volatile uint32_t soundEdgeTotal = 0;
uint32_t previousSoundEdges = 0;
unsigned long previousSoundReportMs = 0;

struct SoundStats {
  int aoMin = 4095;
  int aoMax = 0;
  int aoLast = 0;
  int doLast = HIGH;
  unsigned long samples = 0;
  uint32_t doEdges = 0;
  unsigned long edgeIntervalMs = 0;
};

void ARDUINO_ISR_ATTR onSoundChange() {
  portENTER_CRITICAL_ISR(&soundEdgeMux);
  ++soundEdgeTotal;
  portEXIT_CRITICAL_ISR(&soundEdgeMux);
}

uint32_t soundEdgeSnapshot() {
  portENTER_CRITICAL(&soundEdgeMux);
  const uint32_t result = soundEdgeTotal;
  portEXIT_CRITICAL(&soundEdgeMux);
  return result;
}

bool motionResponds() {
  Wire.beginTransmission(0x68);
  return Wire.endTransmission() == 0;
}

void setAlert(bool enabled) {
  digitalWrite(LED_PIN, enabled ? HIGH : LOW);
  // The existing BC547 driver pulls the active-low relay IN to ground.
  digitalWrite(RELAY_DRIVER_PIN, enabled ? HIGH : LOW);
}

SoundStats sampleSound() {
  SoundStats stats;
  const unsigned long startedMs = millis();
  do {
    stats.aoLast = analogRead(SOUND_AO_PIN);
    if (stats.aoLast < stats.aoMin) stats.aoMin = stats.aoLast;
    if (stats.aoLast > stats.aoMax) stats.aoMax = stats.aoLast;
    ++stats.samples;
    // Match the faster standalone diagnostic: yield every 64 ADC samples.
    // Digital edges are counted by the interrupt, including between reports.
    if ((stats.samples & 63UL) == 0) delay(1);
  } while (millis() - startedMs < SOUND_WINDOW_MS);

  const uint32_t totalEdges = soundEdgeSnapshot();
  const unsigned long nowMs = millis();
  stats.doEdges = totalEdges - previousSoundEdges;
  stats.edgeIntervalMs = nowMs - previousSoundReportMs;
  stats.doLast = digitalRead(SOUND_DO_PIN);
  previousSoundEdges = totalEdges;
  previousSoundReportMs = nowMs;
  return stats;
}

void setup() {
  digitalWrite(RELAY_DRIVER_PIN, LOW);
  pinMode(RELAY_DRIVER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  pinMode(TRIG_PIN, OUTPUT);
  digitalWrite(TRIG_PIN, LOW);
  pinMode(ECHO_PIN, INPUT);
  pinMode(IR_PIN, INPUT_PULLUP);
  pinMode(SOUND_AO_PIN, INPUT);
  pinMode(SOUND_DO_PIN, INPUT_PULLUP);
  pinMode(REFLECT_AO_PIN, INPUT);
  pinMode(REFLECT_DO_PIN, INPUT_PULLUP);
  analogReadResolution(12);
  analogSetPinAttenuation(SOUND_AO_PIN, ADC_11db);
  analogSetPinAttenuation(REFLECT_AO_PIN, ADC_11db);

  Serial.begin(115200);
  delay(1000);
  Serial.println("KAVACH ALL SENSOR BENCH V3 - REFLECTIVE RAW TEST");
  Serial.println("MPU6500 + HC-SR04 + LED + relay buzzer + IR + sound + reflective");
  Serial.println("Reflective module: 3V3 / common GND / AO -> D35 / DO -> D13.");
  Serial.println("Confirm TCRT5000-style reflective head and printed labels before wiring.");
  Serial.println("REFLECT is raw only: compare white/black at 2-5 mm, held still for 2 s.");
  Serial.println("Sound: VCC -> 3V3, GND -> common GND, AO -> GPIO34, DO -> GPIO14.");
  Serial.println("SOUND uses fast raw ADC sampling and interrupt-counted DO edges; no dB calibration.");
  Serial.println("For sound test keep HC-SR04 target above 40 cm so the buzzer stays off.");
  Serial.println("Compare quiet windows with repeated claps or a sustained aa near the mic.");
  Serial.println("Sound, IR and REFLECT are monitored only. Distance controls the existing alert.");
  Serial.println("HIGH/fixed inputs do not prove sensor connection or health.");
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

  // Begin counting after startup/calibration. Do not count setup activity.
  attachInterrupt(SOUND_DO_PIN, onSoundChange, CHANGE);
  previousSoundEdges = soundEdgeSnapshot();
  previousSoundReportMs = millis();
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

  // Brief raw optical reading; deliberately outside fast sound sampling.
  // This slow bench report is not a wheel-speed or crack-detection system.
  analogRead(REFLECT_AO_PIN);  // Discard first conversion after ADC channel switch.
  uint32_t reflectSum = 0;
  for (uint8_t sample = 0; sample < 16; ++sample) {
    reflectSum += analogRead(REFLECT_AO_PIN);
  }
  const int reflectAo = static_cast<int>(reflectSum / 16U);
  const int reflectDo = digitalRead(REFLECT_DO_PIN);
  Serial.printf("REFLECT AO raw(avg16)=%d | DO raw=%d (%s)\n",
                reflectAo, reflectDo, reflectDo == LOW ? "LOW" : "HIGH");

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

  analogRead(SOUND_AO_PIN);  // Discard first conversion after optical ADC read.
  const SoundStats sound = sampleSound();
  Serial.printf("SOUND AO raw: min=%d max=%d P2P=%d last=%d | samples=%lu window=%lu ms\n",
                sound.aoMin, sound.aoMax, sound.aoMax - sound.aoMin,
                sound.aoLast, sound.samples, SOUND_WINDOW_MS);
  Serial.printf("SOUND DO: raw=%d edges=%lu | since previous report=%lu ms\n",
                sound.doLast, static_cast<unsigned long>(sound.doEdges),
                sound.edgeIntervalMs);
  if (sound.aoMax == 0) {
    Serial.println("SOUND AO stayed ZERO in this window; compare quiet and repeated claps.");
  }
  Serial.println("------------------------------");
}
