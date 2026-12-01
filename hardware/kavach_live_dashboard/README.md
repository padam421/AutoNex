# KAVACH camera and sensors on one page

Upload this sketch to the MAIN ESP32 Dev Module, not the ESP32-CAM.
The working camera firmware does not change. No new GPIO link is required.

The MAIN ESP32 joins the camera's existing KAVACH-CAM-TEST Wi-Fi as a
station and serves a mobile browser dashboard. The dashboard obtains
readings from MAIN /api/readings and displays MJPEG directly from the
camera at http://192.168.4.1:81/stream. It uses no CDN or Internet service.
This is the local hardware bench view, not integration with the repository's
railway management website or a camera recognition model.

## Wiring before MAIN upload

For the current missing-USB recovery and full staged reconnection, follow
[WIRING_RESTORE_HINGLISH.md](WIRING_RESTORE_HINGLISH.md). The user's COM6
returned after removing all external wires, so restore one branch at a time
and stop at the first USB failure rather than reconnecting everything at once.

Disconnect USB and any battery before every wiring change.
If still in the camera-programming arrangement, remove both temporary
UART jumpers completely: MAIN RX0-to-CAM U0R and MAIN TX0-to-CAM U0T.
Then remove MAIN EN-to-common-GND (NAYI 10/4 in the earlier layout).
MAIN EN must be released for MAIN firmware to run/upload. CAM IO0 remains
open for its normal camera boot. Do not add a CAM IO0 ground jumper for
this upload, and do not upload camera firmware to MAIN.

Retain the existing working camera power/ground, shared ground bridge and
all sensor wiring. If unchanged, the ground group is NAYI 10/1 bridge from
NAYI 60/5, /2 sound GND, /3 camera GND; /4 and /5 have no temporary EN/IO0
jumpers. The camera 5V wire is PURANI 50/5. Read actual labels and retain
any revised, verified camera supply instead if the user changed it.

The established pin map is unchanged:

| Component | MAIN ESP32 GPIO |
| --- | --- |
| MPU SDA / SCL | 21 / 22 |
| HC-SR04 Trig / Echo | 27 / 26 (existing Echo voltage divider retained) |
| LED | 25, existing 220 ohm resistor |
| BC547 relay driver | 33, existing base resistor and pulldown |
| IR OUT | 32 |
| Sound AO / DO | 34 / 14 |

Sound AO stays on ADC1 GPIO34, so Wi-Fi does not require moving it. Camera
signals remain on the camera board. No optional reflective sensor is added.

## Upload and open the combined page

1. Connect the data USB cable to MAIN after the wiring checks above.
2. Open kavach_live_dashboard.ino with its sibling dashboard_page.h.
3. Select ESP32 Dev Module and the MAIN USB port (COM6 in earlier screenshots).
   The latest screenshot says COM6 not connected: reconnect USB and reselect
   the actual port under Tools > Port. If no port appears, check the known
   data cable/USB socket. A board selection alone does not connect a port.
4. Close Serial Monitor in all other Arduino windows and upload to MAIN.
   If Connecting stalls, use MAIN BOOT/EN according to its usual upload
   procedure; the CAMERA RST button does not reset MAIN for this upload.
5. Open Serial Monitor at 115200. Keep MPU flat and still during calibration.
   Boot banner: KAVACH MAIN LIVE DASHBOARD V1.
6. MAIN joins KAVACH-CAM-TEST / your train Wi-Fi password. It requests its own IP by DHCP
   to avoid assigning an address already used by a phone. Camera remains .1.
7. Find the serial line printed on connection and every 10 seconds:
   OPEN COMBINED PAGE: http://192.168.4.x/
   Use the actual complete address printed, not a guessed .2 or .3 address.
8. Connect ONE phone (or ONE laptop) to KAVACH-CAM-TEST using your train Wi-Fi password,
   choose stay connected without Internet, and open MAIN's printed URL.
9. Sensor cards refresh automatically. Press Start video on the same page.
   Stop video affects only the image stream. Camera settings opens the
   separate existing camera settings page; keep LED Intensity at zero.
10. Close earlier camera-stream browser tabs so one camera stream is used.

The existing camera AP allows only TWO Wi-Fi clients. MAIN uses one slot;
the viewing phone uses the second. Disconnect extra phones/laptops from
KAVACH-CAM-TEST. The laptop can use USB for MAIN serial while keeping its
normal Wi-Fi network. The video server supports only a small client load.

## Readings and control behavior

- HC-SR04 distance is in cm; no echo is null/Unknown, not zero or safe.
- The old bench alert remains ON for measured distance <=20 cm, OFF otherwise,
  including the old no-echo OFF rule. The label is a COMMAND, not confirmation
  that the physical relay, LED or buzzer changed.
- IR reports only raw LOW/HIGH. Sound and IR do not trigger the relay.
- MPU acceleration is g, gyro is degrees/second, temperature is MPU chip
  temperature (not ambient). An unresponsive/non-finite MPU yields null data.
- Sound reports AO min/max/last/P2P, raw DO, both-edge interrupt count, sample
  count and actual reporting window duration. It is not dB or a clap count.
- Sensor reports carry a sequence and age. The page clears values on request
  failure or after 3 seconds of stale data; old numeric readings are not
  displayed as current. Camera failure is indicated separately where the
  browser reports an image error. An open MJPEG connection can freeze without
  a browser error; verify visible motion rather than assuming stream health.

Sensor/ranging checks are scheduled around 100 ms and reports around 500 ms.
Sound samples arrive in bursts of 64 between loop work. Web requests,
ultrasonic timeout (up to 30 ms), motion I/O, Serial and Wi-Fi introduce gaps;
these are not calibrated real-time timings. This firmware is a bench demo,
not a certified train control implementation. Web routes are read-only.
Network connection/reconnect does not wait in a blocking Wi-Fi loop; sensor
sampling and distance alert continue even before the network is available.

## Combined physical validation

With phone video running, compare 10 cm ON / 40 cm OFF, IR card present/absent,
MPU tilts and quiet/clap sound while the buzzer is OFF. Run for 5-10 minutes
and check camera stability during relay switching. MAIN Wi-Fi adds power
load compared with the old standalone sensor sketch. If either board resets
or the camera again fails initialization, stop and revise/check the shared
5 V supply. Do not disable brownout detection or parallel an external positive
rail with USB-fed VIN. No battery/boost wiring change is part of this task.

If data works but image does not, verify the camera alone at .1, flash off,
then close that stream and retry Start video. If MAIN cannot join, verify
the camera Wi-Fi exists and free the second client slot. If MAIN's DHCP IP
changes after a reboot, use the new OPEN COMBINED PAGE line.

## References

- https://docs.espressif.com/projects/arduino-esp32/en/latest/api/wifi.html
- https://github.com/espressif/arduino-esp32/blob/3.3.12/libraries/WebServer/examples/HelloServer/HelloServer.ino

## Validation

Board upload, AP station-to-station access, MJPEG rendering and simultaneous
physical sensor/video operation are pending the user's hardware test.

Compilation passed on 6 November 2026 using Arduino CLI 1.5.1, ESP32 core
3.3.12, MPU9250_WE 1.2.17 and `esp32:esp32:esp32`: 978580 bytes program
storage (74%) and 49664 bytes static RAM (15%). Node-based page checks in
scratch/check_live_dashboard.cjs passed for script execution, missing MPU
and distance data, video/telemetry separation, stale/frozen samples, fetch
failure, camera error display and reconnection. These checks simulate browser
DOM/network responses; they are not physical hardware or browser video tests.
