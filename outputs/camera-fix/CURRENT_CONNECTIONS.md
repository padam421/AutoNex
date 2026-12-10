# Camera bench state: 11 November 2026

Camera V3 was flashed and verified on MAC `0c:b8:15:c4:c5:6c`.
MAIN MAC is `d8:bf:c0:97:3d:84`; its working V5 + temperature firmware
must be preserved. Camera programming is complete. Normal operation uses
Wi-Fi and only the camera's 5V/GND header wires.

## Current normal wiring: fresh power jumpers installed

- MAIN VIN -> L50-H1, using a different short female-to-male jumper.
- Camera 5V -> L50-H5, using a different short female-to-male jumper.
- Camera GND -> MAIN printed GND near 3V3, direct female-to-female wire.
  The old camera GND-to-L45H4 wire is removed; L45-H4 is now free.
- MAIN EN/RX0/TX0 are free. Camera IO0/U0R/U0T are free.
- All other sensor wires and MAIN V5 + temperature firmware are unchanged.
- Power is the existing MAIN USB cable only. No second supply is connected.

User confirmed the two replacements. Windows now reports COM6 OK.
`combined_new_power_jumpers_04.txt` contains normal MAIN V5 data, valid
ultrasonic distance, calibrated MPU readings and 33.3-33.4C temperature.
MAIN reports camera Wi-Fi CONNECTED and its current combined page address
is http://192.168.4.2/. User explicitly confirmed live video and readings
together in this restored arrangement. A later HD-switching issue led
to a prepared V4 source fix, but the user then requested no changes.
V4 was never uploaded; the two changed camera source files were restored
byte-for-byte from the working V3 backup, and the temporary V4 guide was
removed. MAIN source and working V3 binary hashes remain unchanged.
Keep the existing working V3/QVGA setup. Do not resume the cancelled HD
upgrade or ask the user to add its temporary jumpers without a new request.

The following sections preserve the earlier diagnostic history.

## Latest result: 12 November 2026, direct-ground video confirmed

User reports MAIN onboard LED blinking and camera Wi-Fi disappearing after
video starts. `led_and_camera_drop_05.txt` shows MAIN packets 540-554
continuously over the 15-second capture, no MAIN startup or brownout
message, and camera Wi-Fi NOT CONNECTED. This window does not show MAIN
rebooting; the exact onboard LED function is not identified.

User has no alternate USB data cable, 5V USB phone charger or finished USB
power bank. Two short positive-supply jumpers were already replaced.

User confirmed this completed trial: USB OFF; remove the camera
GND-to-L45H4 wire completely. Use an unused female-to-female jumper from
the SAME camera GND pin directly to the free MAIN GND near 3V3. Leave
the normal MAIN GND-to-L55H1 backbone intact. Keep MAIN VIN-to-L50H1
and camera 5V-to-L50H5 unchanged, and MAIN EN/RX0/TX0 free. After USB ON,
use one phone camera tab, default QVGA, to check Wi-Fi/live video.
The old camera upload jumpers must not be reintroduced for this trial.
User explicitly confirmed Wi-Fi and live video after this ground change.
`direct_ground_combined_06.txt` then shows MAIN packets 83-92 continuously,
camera Wi-Fi CONNECTED throughout and MPU temperature 32.4C. No MAIN
restart/brownout was observed in that ten-second capture. Current combined
address is http://192.168.4.2/. This is the current ground route to retain.
User has been asked whether MAIN onboard LED blinking stopped, or whether
the remaining LED is blue/red. Its exact electrical role is still unknown;
do not disable a guessed GPIO or claim it is a reset indicator without
identifying it. MAIN source remains unchanged and HD work stays cancelled.

## Observed boot, original shared L50 supply

`camera_boot_v3_01.txt` contains seven brownout-reset messages, PSRAM
detected, intermittent sensor PID 0x0026, and SCCB/frame-size failures.
Final V3 health was SENSOR_INIT_FAILED, error 0x20002, camera_ready false.
This does not establish a dead camera or a defective ribbon. Fix/check
the power path before interpreting the remaining camera-init errors.

## Confirmed temporary positive-supply isolation

All wiring changes with USB and other power OFF.

- Remove MAIN RX0 -> camera U0R at both ends.
- Remove MAIN VIN -> L50-H1 completely; keep the wire for restoration.
- Remove camera 5V -> L50-H5 completely; keep the wire for restoration.
- Reuse the freed female-to-female UART jumper for MAIN VIN -> camera 5V.
- Keep MAIN TX0 -> camera U0T for receive-only boot logs.
- Keep MAIN EN -> same-board MAIN GND.
- Keep camera GND -> L45-H4; the ground backbone stays intact.
- Camera IO0 and U0R remain free. MAIN RX0 remains free.
- MAIN USB supplies the arrangement. No external positive supply is added.

L50 and its HC-SR04/relay supplies are intentionally unpowered during
this diagnostic, while MAIN remains held in reset. Do not release MAIN
EN before restoring the normal sensor power connections. The sensor
signal wires, firmware and 3V3 feed are otherwise unchanged.

User confirmed this wiring and pressed camera RST during an open serial
capture. `camera_boot_direct_5v_02.txt` showed one brownout, then PSRAM
and OV2640 detected, camera init successful, error 0x0, and READY health.
User then explicitly confirmed live video and visible hand movement on
the phone. This validates isolated camera operation, not combined power.

## Earlier normal restoration and readout checks

User has now been asked to restore MAIN VIN -> L50-H1 and camera 5V ->
L50-H5 using short, firmly seated power jumpers, remove the remaining
MAIN TX0 -> camera U0T wire and the direct VIN -> camera 5V wire, then
remove MAIN EN-to-GND. Camera GND stays L45-H4; camera IO0/U0R/U0T free.
User reported normal restoration complete with MPU flat/still. However,
`combined_main_after_restore.txt` contains 125320 NUL bytes and no valid
MAIN or camera text. MAIN source hash still matches preflight. This is
not a successful combined-operation check and does not establish its cause.

User has now been asked to power OFF and explicitly verify MAIN EN, RX0,
TX0 all free; camera header carrying only 5V and GND with IO0/U0R/U0T free;
normal L50 supply connections present; then power ON and refresh/restart
the phone stream. User explicitly confirmed the pins free and USB
reconnected, but reported camera Wi-Fi/page absent. Subsequent
`combined_main_recheck_03.txt` has readable MAIN V5 packets, valid HC
distance around 57.8cm and MPU temperature 33.4-33.5C. Earlier NUL-only
data therefore did not establish permanent UART/board damage. MAIN still
reports CAMERA WI-FI NOT CONNECTED. Another physical USB port is now being
tried with all jumper wiring unchanged; outcome is pending. Do not flash
either board again to diagnose the power/readout issue.
Do not treat the normal combined power path as fixed until MAIN readings
and live video have both been verified in that restored arrangement.

## Normal combined layout reference

With USB/all power OFF, remove any temporary UART/power jumpers, restore
MAIN VIN -> L50-H1 and camera 5V -> L50-H5, retain camera GND -> L45-H4,
leave camera IO0/U0R/U0T free, then remove MAIN EN-to-GND. MAIN's 3V3 and
common-ground backbone and all sensor-specific wires remain as in the
current L/R wiring guide. If the shared power path is still unstable,
do not resume that faulty arrangement as a claimed fix; revise the power
source/path and document the actual final wiring before combined testing.
