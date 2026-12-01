# Railway Dashboard

A real-time railway control dashboard for monitoring and managing train schedules and delays.

## Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

## 3D railway simulator

Open [Corridor Dispatch](<outputs/KAVACH-3D/Kavach Corridor Dispatch.html>) for the 42 km, three-train demonstration. Balotra to Maru Road is 12 km and Maru Road to Thar Junction is 30 km. Both station names beyond Balotra and the distances are illustrative.

Choose **Watch loop entry** to follow the local into the passing loop, or **Watch next overtake** to see the next express pass. Select any service and change its target speed. **Arrivals** shows its station times and countdown. **Delay comparison** compares terminal arrivals with the same speed changes, stops and restrictions under both operating plans. Playback speed sets the rate of the simulation clock.

The dashboard opens the corridor. **Sensor lab** opens the tabletop experiment. Keep the two portable pages together to use their navigation offline. The [original tabletop edition](<outputs/KAVACH-3D/Kavach Railway Simulator - Original.html>) is also saved separately.

Double-click the [stand-alone simulator](<outputs/KAVACH-3D/Kavach Railway Simulator.html>) for an offline demo. This single file includes the renderer, scenery, controls and downloadable train model. Rebuild it after edits with `node scripts/package-rail-simulator.cjs`.

Both simulator views include **Live hardware**. On the recorder laptop, launch [Start Live Hardware.cmd](<outputs/KAVACH-3D/Start Live Hardware.cmd>) and join the train's **KAVACH-CAM-TEST** Wi-Fi. The Windows gateway also starts the recorder. Python 3.10+ serves [the monitor](http://127.0.0.1:8765/pages/hardware-live.html) and keeps recording while the browser is closed. After restarting the laptop, launch it again. All received sensor packets, connection events, camera health reports and up to one JPEG per second are stored in `.kavach-hardware/history.sqlite3`. The recorder listens on loopback.

The existing MAIN firmware supplies the latest packet. The updated `hardware/kavach_all_sensors_usb` sketch also replays the last 120 packets across short Wi-Fi outages while powered. The optional `hardware/kavach_c3_wagon_button` sketch adds wagon button telemetry and buffers the last 64 button transitions or heartbeats. These enhancements take effect after uploading the corresponding sketch to its board. Missing intervals and saved observations remain visible in **Recorder history**.

Before compiling a train Wi-Fi sketch from a fresh checkout, copy [the Wi-Fi configuration template](hardware/kavach_wifi_local.example.h) into that sketch's folder as `kavach_wifi_local.h`. Set `KAVACH_WIFI_PASSWORD` to your train hotspot password. Use the same password on each board. Git ignores these local configuration files.

Open [Railway simulator](frontend/src/pages/rail-simulator.html) directly in Chrome or Edge, or select **3D Railway Simulator** in the dashboard. The existing gateway serves it at `http://localhost:5000/pages/rail-simulator.html`. Its assets run locally.

Choose a scenario and press **Start run**. Adjust the speed in cm/s, drag the exterior camera to orbit, or choose **Overview** to see the complete 2.40 m oval. **Scene settings** switches between the Balotra diorama and the engineering tabletop. **Guide / हिंदी** explains the controls and stop recovery.

The train follows the received Classical Choochoo 19030 and battery wagon. The dimensions and proposed onboard motor, encoder, radio and front-range behaviour are virtual. The separate trackside controls model the V5 bench alarm. The [scenario model](frontend/src/js/rail-lab/simulation.js), [rolling stock](frontend/src/js/rail-lab/model.js) and [scenery](frontend/src/js/rail-lab/landscape.js) can be edited independently.

Under **Scene settings**, open the tender to inspect the four cells and proposed electronics, or download the [editable GLB assembly](frontend/src/assets/models/kavach-19030.glb). The simulator remembers your setup where browser storage is available. Each new session starts stationary.

Run the deterministic motion, sensor and dispatch checks with `node --test frontend/tests/rail-simulator.test.cjs frontend/tests/rail-corridor.test.cjs`.
