#include <Arduino.h>

const uint8_t SOUND_AO_PIN = 34;
const uint8_t SOUND_DO_PIN = 14;
const uint8_t LED_PIN = 25;
const uint8_t RELAY_DRIVER_PIN = 33;
const uint8_t TRIG_PIN = 27;
const unsigned long REPORT_MS = 1000UL;

portMUX_TYPE edgeMux = portMUX_INITIALIZER_UNLOCKED;
volatile uint32_t edgeTotal = 0;

void ARDUINO_ISR_ATTR onSoundChange() {
  portENTER_CRITICAL_ISR(&edgeMux);
  ++edgeTotal;
  portEXIT_CRITICAL_ISR(&edgeMux);
}

uint32_t soundEdgeSnapshot() {
  portENTER_CRITICAL(&edgeMux);
  const uint32_t result = edgeTotal;
  portEXIT_CRITICAL(&edgeMux);
  return result;
}

void setup() {
  // Existing BC547 driver: LOW releases the active-low relay IN.
  // This standalone diagnostic deliberately disables the distance alarm.
  digitalWrite(RELAY_DRIVER_PIN, LOW);
  pinMode(RELAY_DRIVER_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(TRIG_PIN, LOW);
  pinMode(TRIG_PIN, OUTPUT);

  pinMode(SOUND_AO_PIN, INPUT);
  pinMode(SOUND_DO_PIN, INPUT_PULLUP);
  analogReadResolution(12);
  analogSetPinAttenuation(SOUND_AO_PIN, ADC_11db);

  Serial.begin(115200);
  delay(1000);
  Serial.println("KAVACH SOUND DIAGNOSTIC V1");
  Serial.println("AO -> D34; DO -> D14; VCC -> 3V3; GND -> common GND.");
  Serial.println("Only microphone diagnostics run here. Distance alarm is DISABLED.");
  Serial.println("Keep quiet 5 seconds, then clap repeatedly or say aa for 3 seconds.");
  Serial.println("Compare AO min/max/P2P and DO edges between quiet and sound.");
  Serial.println("Raw values only: no dB, clap recognition, or assumed DO polarity.");
  Serial.println("DO HIGH alone may also mean a disconnected signal wire.");
  attachInterrupt(SOUND_DO_PIN, onSoundChange, CHANGE);
}

void loop() {
  static uint32_t previousEdges = 0;
  int aoMin = 4095;
  int aoMax = 0;
  uint32_t samples = 0;
  const unsigned long startedMs = millis();

  do {
    const int raw = analogRead(SOUND_AO_PIN);
    if (raw < aoMin) aoMin = raw;
    if (raw > aoMax) aoMax = raw;
    ++samples;
    // Yield periodically; there are still ADC sampling gaps, but DO edges
    // continue to be handled by the interrupt between samples and reports.
    if ((samples & 63U) == 0) delay(1);
  } while (millis() - startedMs < REPORT_MS);

  const uint32_t totalEdges = soundEdgeSnapshot();
  const uint32_t newEdges = totalEdges - previousEdges;
  previousEdges = totalEdges;
  const int doState = digitalRead(SOUND_DO_PIN);

  Serial.printf("AO min=%d max=%d P2P=%d | DO=%d edges=%lu | samples=%lu\n",
                aoMin, aoMax, aoMax - aoMin, doState,
                static_cast<unsigned long>(newEdges),
                static_cast<unsigned long>(samples));
  if (aoMax == 0) {
    Serial.println("AO stayed ZERO: check labels, ground, supply and signal path.");
  }
}
