#pragma once
#include <Arduino.h>

const char DASHBOARD_PAGE[] PROGMEM = R"KAVACH_HTML(
<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>KAVACH train telemetry</title><main><h1>Live hardware has moved into the railway simulator</h1>
<p>On the recorder laptop, open the simulator and select <a href="http://127.0.0.1:8765/pages/hardware-live.html">Live hardware</a>.</p>
<p>If the recorder is stopped, run Start Live Hardware.cmd from the simulator folder.</p></main></html>
)KAVACH_HTML";
