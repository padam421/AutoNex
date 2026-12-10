# HC-SR04: current bench diagnosis, 11 November 2026

User requested ultrasonic repair first; camera upload wiring is deferred.
MAIN still runs the verified V5 integrated firmware. No firmware change was
made for this check.

## Actual baseline

`ultrasonic_before_check.txt`, packets 893-895:

- HC Echo idle LOW, measured pulse 0 us in all captured reports.
- Distance UNKNOWN, LED/relay/buzzer commands OFF.
- MPU live and startup calibrated, showing that MAIN is running.
- Earlier D32-to-GND input test physically turned both LED and buzzer ON.
  That test did not verify the HC-SR04 or GPIO26.

Source uses Trig GPIO27, Echo GPIO26, a 10 us trigger and at least 100 ms
between ranging cycles. Code settings alone do not verify electrical
waveforms or supply voltage. No multimeter is available.

## Completed step: GPIO26 and its jumper

All power OFF before changing wires. Leave the MAIN end of the GPIO26
jumper attached to MAIN D26. Move only its breadboard end from R10-H3
to the unused L60-H5 hole (the established 3V3 row). Leave the HC Echo
wire attached to R5-H2 and leave its divider intact. Power MAIN by USB.

User confirmed the temporary connection. Actual capture
`ultrasonic_d26_3v3_input_test.txt`, packets 1018-1020, showed
`HC ECHO: idle=1 | pulse=0 us` throughout. GPIO26 and the retained jumper
passed this static HIGH check. This does not verify timing/pulse capture,
the divider or the ultrasonic sensor. No firmware was changed or flashed.

After checking, power OFF and restore the D26 jumper to R10-H3 before
testing distance. Never connect HC Echo directly to an ESP32 GPIO or
connect the HC Echo wire to the 3V3 bus.

Restoration to R10-H3 is now requested, with power left OFF while taking
clear photos of the module's four labelled pins, divider rows R5-R20 and
MAIN GPIO26/GPIO27 connections. Restoration and these photos are pending.

The current divider is Echo -> 2.2k -> GPIO26 tap -> 2.2k -> 1k -> GND.
Its ground is R20. Subsequent checks depend on the GPIO26 test result;
sensor power/ground, Trig, divider and physical module identity remain
unverified.

References:
- https://www.elecfreaks.com/download/HC-SR04.pdf
- https://documentation.espressif.com/esp32_datasheet_en.html
