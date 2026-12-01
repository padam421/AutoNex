# Camera V3: MAIN ESP32 ki USB se upload

MAIN aur CAM do alag ESP32 hain. MAIN par integrated sensor program rehta
hai; camera par camera firmware alag upload hota hai. Naya sensor ya
programmer is procedure ke liye zaroori nahi. Same-board GND pins common
hain. UART logic 3V3 hai; camera supply uska printed 5V pin hai.

V3 uses AI Thinker pin mapping, one QVGA JPEG frame buffer, flash OFF.
Camera sensor init fail ho toh bhi Wi-Fi aur diagnostic page start karne
ki koshish karta hai. /health reports init/server state separately. It
cannot repair loose wires, a bad ribbon or unstable power by software.

## Normal-run power (current L/R layout)

- MAIN USB powers MAIN.
- Camera printed 5V -> L50-H5.
- Camera GND beside 5V -> MAIN printed GND near 3V3, direct
  female-to-female jumper (12 November stability update). L45-H4 is now free.
- Camera U0R/U0T/IO0 free, MAIN EN free in normal combined operation.
- Every wiring change: USB, battery and all other supplies OFF.

## Phase A: hold MAIN reset, put camera in download mode

Do not attach UART wires yet.

1. USB/battery off. Keep the existing checked camera power/GND.
2. MAIN EN -> L45-H4, the now-free common-ground hole, using a
   female-to-male jumper. Keep the camera's direct MAIN GND wire in place.
3. Camera IO0 -> a free printed GND on the SAME CAMERA board (the GND
   immediately beside camera IO0 can be used; do not use its VCC pin).
4. USB back into MAIN. MAIN sensor readings should stop because MAIN is
   held reset. Assistant checks silence/current serial state before Phase B.

These temporary jumpers do not erase MAIN's saved sensor program. Do not
release MAIN EN while camera UART wires are attached.

## Phase B: two UART jumpers

After MAIN reset hold was verified: USB off, then add:

| MAIN ESP32 | Camera |
|---|---|
| RX0 / GPIO3 | U0R / UOR |
| TX0 / GPIO1 | U0T / UOT |

This is deliberately same-label wiring. MAIN RX0 is already connected to
its USB-UART chip's TX, and MAIN TX0 to that chip's RX. Do not substitute
RX2/TX2. Camera IO0 remains grounded for upload. MAIN EN remains grounded.
USB back into MAIN. If needed, press CAMERA RST once; do not press MAIN EN.

Before any camera erase/write, assistant reads the chip MAC over this
bridge and verifies it differs from the earlier MAIN chip identity. If
MAIN is still running or the identity matches MAIN, do not flash camera
firmware; fix/reset-hold wiring first.

Upload target: AI Thinker ESP32-CAM, esp32:esp32:esp32cam, Huge APP partition.
Upload uses the whole kavach_camera_test folder, including .h/.cpp siblings.
Data UART speed for initial camera upload may be lowered for reliability.

## Camera boot test after upload

1. USB off. Remove Camera IO0-to-GND jumper only.
2. Keep MAIN EN held GND and UART linked while reading camera boot logs.
3. USB on, capture at 115200 baud. CAMERA RST once if needed.
4. Expect KAVACH ESP32-CAM V3 and either CAMERA READY or an explicit error.
5. Camera network KAVACH-CAM-TEST / your train Wi-Fi password.
6. Open http://192.168.4.1/health, then the root camera page. Keep flash OFF.
   Diagnostic Wi-Fi/root page alone does not prove the image sensor works.
   Verify camera_ready and visible motion in the video.

## Restore combined operation

USB off first. Remove BOTH UART jumpers completely, then remove MAIN
EN-to-GND. Camera IO0 remains free. Retain camera 5V/GND only if the shared
power path was stable. USB on: MAIN resumes saved V5 sensor code, camera
boots V3 independently. Phone joins camera Wi-Fi and opens MAIN's actual
OPEN COMBINED PAGE address. Camera V3 permits four Wi-Fi stations; use one
video stream. No extra UART wire is used for normal data exchange.

If camera works only with MAIN held reset, or either board resets under
combined load, stop and check the shared 5V path. A separate verified
regulated camera 5V arrangement may be needed. Disconnect camera 5V from
the USB-fed L50 bus before using a second positive source. No loose battery
or unchecked boost-converter wiring is authorized by this diagram.

## Current validation

V3 compile PASS on 11 November 2026 using ESP32 core 3.3.12:
1102673 bytes program (35% of Huge APP), 71544 bytes RAM (21%).
MAIN reset-hold check was silent for four seconds. The USB-UART bridge
read camera MAC 0c:b8:15:c4:c5:6c (ESP32-D0WDQ6 rev1.0), different from
MAIN d8:bf:c0:97:3d:84. V3 was uploaded to this camera through COM6 at
115200 and all written images passed flash hash verification. MAIN's
working V5 sensor source was preserved.
First V3 boot capture subsequently showed seven brownout resets and
intermittent OV2640 PID 0x0026. Final health was SENSOR_INIT_FAILED,
0x20002; no live video was verified at that stage. In the subsequent direct
MAIN VIN-to-camera 5V test, one brownout was captured followed by successful
sensor init and READY health (0x0). User explicitly confirmed live video
and visible hand movement on the phone. After normal shared-power
restoration, camera AP was initially absent. Replacing MAIN VIN-to-L50H1
and camera 5V-to-L50H5 jumpers with other short wires restored camera Wi-Fi
connectivity. MAIN readings and MPU temperature are live; the current
combined page is 192.168.4.2. User subsequently confirmed combined live
video and readings. A proposed HD buffer update was compiled but never
uploaded; the user declined changes and its source edits were reverted
to the exact working V3 backup. Current tested setup remains V3/QVGA. See
outputs/camera-fix/CURRENT_CONNECTIONS.md for the exact pending wiring.
Earlier camera logs had SCCB/configuration errors including 0x20002;
those logs alone did not prove which physical component caused the issue.

References: Espressif DevKitC V4 schematic for USB-UART/reset topology:
https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_sch.pdf
Camera driver: https://github.com/espressif/esp32-camera
