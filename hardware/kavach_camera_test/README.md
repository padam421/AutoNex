# KAVACH ESP32-CAM local video bench test

Current firmware is V3 QVGA + boot health. Use
[UPLOAD_V3_HINGLISH.md](UPLOAD_V3_HINGLISH.md) for the current L/R wiring,
MAIN USB bridge, validation and restore procedure. The older V1/V2 notes
below preserve historical test evidence; their NAYI/PURANI hole numbers
do not describe the current L/R breadboard placement.

Target: AI Thinker ESP32-CAM (`esp32:esp32:esp32cam`), OV2640 camera.
Arduino-ESP32 core 3.3.12. Uses the core's bundled camera, Wi-Fi and HTTP
libraries; no extra library installation or router credentials needed.

The user has no ESP32-CAM-MB or USB-TTL programmer. MAIN currently runs V5
with the separate MPU temperature line, the original three-pin IR and the
L/R breadboard layout. Camera work must preserve that working MAIN program.

## Source and behavior

Adapted from the installed Espressif Arduino-ESP32 3.3.12 CameraWebServer
example. app_httpd.cpp, camera_index.h and camera_pins.h retain their supplied
contents and license notices. The main sketch selects AI Thinker wiring,
zero-initializes camera configuration and creates a password-protected local
Wi-Fi AP instead of connecting to a router. Camera UI and MJPEG streaming
remain Espressif's implementation. Flash intensity initially stays at zero.

Upstream source:
https://github.com/espressif/arduino-esp32/tree/3.3.12/libraries/ESP32/examples/Camera/CameraWebServer

V3 boot banner: `KAVACH ESP32-CAM V3 - QVGA + BOOT HEALTH`. It uses one
QVGA JPEG frame buffer and provides `/health` even after a sensor-init
failure, if the board and Wi-Fi can boot. Its current connections and
restore steps are in UPLOAD_V3_HINGLISH.md.

## Earlier V1/V2 setup and evidence (historical)

Earlier V2 boot banner: `KAVACH ESP32-CAM BENCH V2 - SINGLE BUFFER VIDEO`.

V2 starts directly with JPEG VGA 640x480 and one PSRAM frame buffer, or
QVGA 320x240 in DRAM if PSRAM is absent. JPEG quality is 15 (lower numbers
mean higher quality/larger data), XCLK stays at the original 20 MHz and
grab mode is WHEN_EMPTY. It removes V1's two-buffer UXGA initialization and
later switch to QVGA. This reduces initial buffering/data pressure and gives
more image detail than V1's QVGA preview when PSRAM is present. It does not
fix electrical connection faults or guarantee a particular frame rate.
The flash GPIO is driven LOW before sensor initialization. The browser can
still change it, so keep its LED Intensity slider at 0 during diagnosis.

- Wi-Fi name: `KAVACH-CAM-TEST`
- Test password: `your train Wi-Fi password`
- Camera page: http://192.168.4.1/
- Direct MJPEG endpoint: http://192.168.4.1:81/stream

This first test shows live video only. It does not add automatic obstacle
recognition, AI inference, braking, server upload or dashboard integration.

## Identify both boards

The earlier close-up of the user's main ESP32 board shows a microUSB port,
separate USB-UART chip and labels VIN/GND/EN, RX0 and TX0. Its USB-UART is
used temporarily while EN is tied LOW. This is inferred from the matching
standard ESP32 DevKit UART topology; the exact clone schematic is unavailable.
During reset all ESP32 GPIO outputs are disabled (ESP32 datasheet). The main
sensor program is not erased if EN remains grounded throughout camera upload.
Its sensor readings and alarm processing do not run while held in reset.

Identify the camera's printed 5V, GND, U0R, U0T and IO0 pins. U0R and U0T
may be printed UOR/UOT. IO0 is GPIO zero. Do not use camera VCC as a substitute
for its 5V pin or connect 5V to a UART/GPIO. If actual boards/labels differ,
obtain a close-up before changing wiring. UART signal levels are 3.3 V.

## Connections using the user's existing layout

Disconnect laptop USB and battery before EVERY wiring change. Keep the
existing HC-SR04 Echo divider and all old sensor wiring in place. Use only
the laptop USB power for this initial arrangement; do not attach the loose
Li-ion battery, charger or boost converter at the same time.

NAYI means the LED-side terminal half, PURANI the three-resistor half.
Count each numbered row's five holes from the centre trench outward.
Verify PURANI 50/5 is free, NAYI row 10 is entirely empty,
and main-board EN, RX0 and TX0 are unused. Do not replace an occupied group.

The previous layout is PURANI 50/1 VIN, /2 HC-SR04 VCC, /3 relay VCC and
/4 relay COM. NAYI row 60 is the existing full ground group: /1 LED cathode,
/2 common-ground jumper, /3 BC547 emitter ground, /4 IR ground, /5 sound
ground. With USB disconnected, move ONLY the sound module GND wire's
breadboard end from NAYI 60/5 to NAYI 10/2. Its other end stays on SOUND
GND. Then add the ground bridge below into the vacated NAYI 60/5 hole.
This avoids relying on whether PURANI 40/4 or /5 was used for HC-SR04 GND.

| New connection | Exact endpoints |
| --- | --- |
| 5 V camera supply | Camera 5V -> PURANI 50/5 |
| New shared ground group | NAYI 60/5 -> NAYI 10/1 (male-to-male) |
| Existing sound GND relocated | Sound GND -> NAYI 10/2 |
| Camera ground | Camera GND -> NAYI 10/3 |
| Disable main ESP32 temporarily | Main ESP32 EN -> NAYI 10/4 |
| Put camera into upload mode | Camera IO0 -> NAYI 10/5 |
| USB-UART outgoing path | Main ESP32 RX0 -> Camera U0R |
| USB-UART incoming path | Main ESP32 TX0 -> Camera U0T |

The UART table is deliberately same-label RX0-to-U0R and TX0-to-U0T. The
main board's RX0 is already connected to its USB-UART chip's TX; TX0 is
already connected to that chip's RX. This differs from a standalone TTL
adapter's printed TX/RX wiring. Keep main EN grounded while UART wires are
attached. Do not substitute main RX2/TX2, D0/D1 or BOOT for RX0/TX0/EN.

Seven new jumpers are needed: four female-to-male, two female-to-female and
one male-to-male; the existing sound GND wire is relocated, not replaced.
Camera ribbon is already connected on the camera board;
it does not go into the main ESP32. Read actual component pin labels.

This shared USB-fed VIN path is a bench power trial, not verified power
capacity. Both boards together require a stable 5 V source and good cable;
the DFRobot specification for a similar camera board lists 180 mA at 5 V
with flash off and 310 mA with flash at max, excluding the other sensors
and possible peaks. Keep the flash off. If brownout/restarts occur, stop
the trial and check the 5 V supply and cable. Do not disable brownout
detection or add a second supply to USB-connected VIN without revising the
power wiring to prevent backfeeding. Do not feed camera from main 3V3.

## Upload through the main ESP32's USB port

1. With USB disconnected, check the seven new connections and correct grounds.
2. Open kavach_camera_test.ino in Arduino IDE. Keep all sibling .h/.cpp files
   in the same folder; do not copy only the .ino to another location.
3. Select board AI Thinker ESP32-CAM, partition Huge APP (3MB No OTA), and the
   main board's USB COM port (COM6 in the user's latest screenshots). If an
   Upload Speed option is available, use 115200 for the first attempt.
4. Make sure main EN is still grounded and camera IO0 is grounded. Connect
   laptop USB to the MAIN ESP32, not the camera. The main MCU remains reset;
   its USB-UART chip stays available and talks to the camera.
5. Close Serial Monitor before Upload. Press Upload; when `Connecting...`
   appears, press/release the CAMERA board's RST button. Do not use the
   main board's EN/BOOT button in its place. Wait for write/verify completion.
6. After successful upload, unplug USB. Remove ONLY camera IO0 -> NAYI 10/5
   to leave the camera's IO0 unconnected for normal boot. Keep main EN grounded,
   camera power/ground and the two UART wires attached for the first video test.
7. Reconnect USB and open Serial Monitor at 115200. Press camera RST if needed.
   Confirm the KAVACH camera banner and `Camera Ready` URL.
8. Connect PHONE Wi-Fi to KAVACH-CAM-TEST using your train Wi-Fi password. A phone lets the
   laptop keep its existing Internet connection. Choose stay connected/use
   without Internet if asked. Alternatively connect the laptop to this Wi-Fi.
9. Open http://192.168.4.1/ in a browser and press Start Stream. V2 starts at
   VGA with PSRAM (QVGA without). Keep that default and LED intensity at 0.
   The browser video is the physical test result.

## Restore the old sensor board after confirming video

1. Unplug USB before changing any wires.
2. Disconnect both UART wires completely: main RX0-to-camera U0R and main
   TX0-to-camera U0T. Leaving them attached while releasing main EN risks
   contention between the two active MCUs and mixes their serial output.
3. Remove the temporary MAIN EN-to-ground jumper. Camera IO0 stays open.
4. Keep camera 5V/GND and the ground bridge in place only if shared power
   proved stable. Reconnect USB. Main ESP32 boots its old V2 sensor code;
   the camera boots its own stored camera code independently.
5. Select ESP32 Dev Module again before ANY future upload to the sensor board.
   Its old sensor reports return on the main board's COM port. Camera video
   remains reachable over the separate KAVACH-CAM-TEST Wi-Fi network.

## Troubleshooting

### Receive-only camera boot log while MAIN dashboard is installed

Use this only for diagnosis when camera Wi-Fi is absent and MAIN's serial
shows sensor JSON/Waiting for camera. MAIN serial is not the camera boot log.
No firmware upload is necessary for this test.

1. Disconnect USB/battery. Retain existing verified camera 5V and common GND.
2. Temporarily connect MAIN EN -> common GND (NAYI 10/4 if still the agreed
   ground group). This stops MAIN firmware while its USB-UART remains active.
3. Connect CAMERA U0T -> MAIN TX0/GPIO1 using one signal jumper. MAIN TX0 is
   wired internally to USB-UART RX; this is not MAIN RX0. Keep CAMERA U0R
   unconnected and CAMERA IO0 open. All other camera GPIOs remain untouched.
4. Reconnect MAIN USB, Serial Monitor COM6/the actual port at 115200, then
   press/release CAMERA RST once. Capture from boot banner through the last
   camera error or Camera Ready line. Do not press Upload.
5. After capture, USB off. REMOVE CAMERA U0T-to-MAIN TX0 FIRST, then remove
   MAIN EN-to-GND. USB on restores MAIN dashboard firmware. Never release
   MAIN EN while both MCU TX pins remain linked.

This also reduces MAIN MCU/Wi-Fi load during the test. Success only while
MAIN is reset is relevant evidence for power/load investigation, not proof
of a specific failed component. Lack of camera output still requires checking
camera power/ground and the receive-only path. Previous sensor readings
stop deliberately during this temporary camera-log test.

### Four-wire isolated camera test (no multimeter available)

Latest user capture during receive-only monitoring again shows SCCB write
failure at register 0x35, data 0xda, ret 259, then 0x20002 and no AP startup.
Holding MAIN reset did not by itself remove the failure. User reports no
multimeter. Do not infer a particular bad component from this alone.

With USB and all batteries/external supplies disconnected, preserve the
sensor/breadboard layout but disconnect ALL its jumpers from MAIN and CAM.
In particular, neither MAIN VIN/3V3 nor CAM 5V/GND may remain connected to
the old breadboard supply groups during this isolation test. Fit ONLY:

| MAIN ESP32 | ESP32-CAM / other end |
| --- | --- |
| VIN | CAMERA 5V |
| GND next to VIN | CAMERA GND |
| EN | MAIN's other GND, next to 3V3 |
| TX0 / GPIO1 | CAMERA U0T |

These are four short female-to-female jumpers. MAIN RX0, CAMERA U0R and
CAMERA IO0 remain free. No sensor or battery wire remains on either board.
MAIN's two GND pins are connected internally. Its MCU remains reset and
its USB-UART receives the camera's output on the existing TX0-to-bridge-RX
net. Do not substitute RX2/TX2 or drive CAMERA GPIO with VIN.

Connect laptop USB only to MAIN. Open COM6/actual port, 115200 baud; press
CAMERA RST once and capture the complete boot log. Do not upload or change
board/camera pin definitions. MAIN sensor output should stop because EN is
grounded. Four-wire power is still supplied through the main board's USB/VIN
path, so failure does NOT rule out the USB cable, board power path, camera
connector/sensor or driver behavior. It removes shared breadboard/load paths.

If Camera Ready and Wi-Fi return here, investigate reconnection/shared
power path before restoring the combined setup. If the SAME init failure
persists, obtain a close-up of both sides of the camera FPC connector and
the four wires. Inspect/reseat ribbon only with power removed and the latch
mechanism identified; do not force a closed/unknown latch or twist the lens.
Do not replace firmware repeatedly or declare the camera dead from this test.

Before restoring MAIN operation: USB off, disconnect CAMERA U0T-to-MAIN TX0,
then remove MAIN EN-to-GND. Restore the staged sensor wiring reference with
power off. Neither firmware is erased by this diagnostic arrangement.

- Connecting keeps repeating: verify main EN grounded, camera IO0 grounded,
  correct main RX0/TX0 mapping, port, and press CAMERA RST during Connecting.
- Invalid head/packet error: use short secure signal wires and a lower upload
  speed if offered. Recheck power; do not random-swap wires while powered.
- Camera init failed: verify AI Thinker selection and camera ribbon seating
  with power removed. A different camera-board model needs its matching pin map.
- No Wi-Fi network after upload: camera IO0 must be open; reset CAMERA, read
  its serial error and check power. Do not reconnect main EN until UART is removed.
- Network visible but no page: stay on the camera Wi-Fi despite no Internet,
  enter http://192.168.4.1/ directly, and disable automatic Wi-Fi switching.
- Brownout/reboot/stream drop: stop flash, check supply/cable and revise power
  arrangement if needed. Do not bypass the brownout protection.

## User's intermittent initialization and striped-image report

The user successfully uploaded V1 and briefly received live video, then
reported losing it after pressing camera RST. The new serial screenshot
shows SCCB_Write Failed (addr 0x30, reg 0x23, ret 259), Failed to set frame
size and camera error 0x20002. The header defines 0x20002 as
ESP_ERR_CAMERA_FAILED_TO_SET_FRAME_SIZE. This is a sensor-configuration
failure, not a port/baud error. These observations do not establish its
underlying cause or prove that the module is faulty.

In this sketch, camera initialization precedes Wi-Fi startup. Pressing RST
disconnects the AP during reboot; if camera initialization then fails, the
AP is not recreated. Repeated reset alone does not resolve the cause.

The phone screenshot also shows horizontal coloured corruption and a dark,
backlit subject, with the flash intensity slider above zero. Keep flash at
zero; use diffuse light in front of the subject and test at about 0.5-1 m.
After powering off, inspect/reseat the camera ribbon in its existing
orientation with the connector latch properly released/closed; do not pull
against a closed latch or force an unfamiliar connector. A connector close-up
should be obtained if its latch mechanism is unclear. Keep 5V/GND jumpers
short, firmly seated and known-good; use a good laptop USB cable. Check for
any protective lens film without unscrewing the lens. Do not twist the lens
to diagnose horizontal digital corruption.

Supply/ribbon/sensor issues remain hypotheses to test. If failures persist
with the flash off, V2 and the checked connection path, the next isolation
test is the camera alone on a verified regulated 5 V source. Before using
such a source, disconnect camera 5V from the USB-fed VIN/breadboard group;
retain a common ground for UART and do not parallel the two positive supply
rails. A correctly wired separate 5 V source does not mean 5 V UART logic.
Do not wire the loose battery/charger/boost module without separately
checking that power design and its measured output.

For re-upload: USB off -> camera IO0 to its GND group; MAIN EN stays
grounded -> USB on -> close Serial Monitor -> Upload -> CAMERA RST at
Connecting. After successful upload, USB off -> remove camera IO0 jumper
-> reconnect USB -> Serial Monitor 115200 -> camera RST if needed. Keep
MAIN EN grounded and UART wires attached while reading camera logs.

## References

- Main DevKit USB-UART topology:
  https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_sch.pdf
- ESP32 reset GPIO output-disable behavior:
  https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf
- Wi-Fi softAP API:
  https://docs.espressif.com/projects/arduino-esp32/en/latest/api/wifi.html
- Similar ESP32-CAM board power specification:
  https://wiki.dfrobot.com/dfr0602/
- Driver frame-size failure and frame-buffer guidance:
  https://github.com/espressif/esp32-camera
  https://github.com/espressif/esp32-camera/blob/master/driver/include/esp_camera.h

## Validation

No camera upload or physical wiring/video test was performed by the assistant.
Clone UART topology, actual pin labels and shared supply capacity must be
checked against the physical build. Compilation results are recorded below.

Compilation passed on 6 November 2026 with Arduino CLI 1.5.1 and ESP32 core
3.3.12 for `esp32:esp32:esp32cam` (Huge APP partition): 1061517 bytes program
storage and 69848 bytes static RAM. This V1 build was subsequently uploaded
by the user and briefly streamed video, with corruption and later
initialization failure as recorded above. V2 physical tests remain pending.

V2 compilation passed on 6 November 2026 with the same CLI/core/target:
1062057 bytes program storage and 69848 bytes static RAM. No physical
V2 upload, stable streaming or electrical repair has yet been verified.
