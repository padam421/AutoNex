#pragma once
#include <Arduino.h>

const char DASHBOARD_PAGE[] PROGMEM = R"KAVACH_HTML(
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>KAVACH | Camera + Sensors</title>
<style>
:root{color-scheme:dark;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#0b111b;color:#e9eff8}
*{box-sizing:border-box}body{margin:0}main{max-width:1100px;margin:auto;padding:24px 18px 40px}
header{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:24px}
h1{font-size:25px;margin:5px 0}h2{font-size:17px;margin:0}p{line-height:1.5}.eyebrow{font-size:11px;letter-spacing:2px;color:#6edcc4}
.muted{color:#9aaabd;font-size:13px}.pill{border:1px solid #46536a;border-radius:30px;padding:8px 12px;font-size:12px}
.ok{color:#7ee7b3;border-color:#297651}.warn{color:#ffd487;border-color:#806537}.layout{display:grid;grid-template-columns:1.1fr 1fr;gap:18px}
.panel,.card{background:#121d2c;border:1px solid #27364b;border-radius:16px;padding:18px}.panel-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.video{background:#060a10;min-height:230px;aspect-ratio:4/3;display:grid;place-items:center;border-radius:10px;overflow:hidden;margin:16px 0}
.video img{width:100%;height:100%;object-fit:contain}.video p{text-align:center;padding:16px}.controls{display:flex;gap:10px;flex-wrap:wrap}
button,a.button{border:1px solid #435770;border-radius:9px;background:#22344b;color:#edf5ff;padding:10px 14px;font:inherit;font-size:13px;text-decoration:none;cursor:pointer}
button.primary{background:#166c5a;border-color:#23846f}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.card h2{font-size:12px;font-weight:500;color:#adc0d5;margin-bottom:12px}
.value{font-size:27px;font-weight:650;letter-spacing:-.5px;margin:8px 0}.value small{font-size:13px;color:#9aaabd;font-weight:400}.detail{color:#a0b1c6;font-size:12px;line-height:1.7;overflow-wrap:anywhere}
.wide{grid-column:1/-1}.axes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}.axis{background:#0d1623;border-radius:8px;padding:9px;font-size:12px;color:#9aaabd}.axis strong{display:block;font-size:18px;color:#edf5ff;margin-top:5px}
footer{margin-top:20px;color:#98aabd;font-size:12px;line-height:1.8}#lastUpdate{margin-top:12px}.note{border-left:3px solid #587691;padding-left:12px}
@media(max-width:760px){main{padding:18px 12px}.layout{grid-template-columns:1fr}.video{min-height:180px}.value{font-size:25px}}
</style>
</head>
<body><main>
<header><div><span class="eyebrow">PROJECT KAVACH / BENCH VIEW</span><h1>Camera + live sensors</h1><span class="muted">One page for both boards</span></div><span id="connection" class="pill warn" role="status">Waiting for readings</span></header>
<div class="layout">
<section class="panel"><div class="panel-head"><h2>Camera</h2><span class="muted">ESP32-CAM</span></div>
<div class="video"><img id="camera" alt="Live ESP32-CAM video" hidden><p id="videoPlaceholder">Press Start video to view the camera.</p></div>
<div class="controls"><button id="startVideo" class="primary">Start video</button><button id="stopVideo">Stop video</button><a class="button" href="http://192.168.4.1/" target="_blank" rel="noopener">Camera settings</a></div>
<p id="videoStatus" class="muted" role="status">Video stopped</p><p class="muted">Keep the camera flash at 0. If video freezes, check for movement; sensor updates do not prove the video is live.</p>
</section>
<section><div class="grid">
<article class="card"><h2>Distance / HC-SR04</h2><div id="distance" class="value">—</div><div class="detail">No echo means unknown distance.</div></article>
<article class="card"><h2>LED + relay / buzzer command</h2><div id="alert" class="value">—</div><div class="detail">ON at distance ≤ 20 cm.<br>Command only; no output feedback.</div></article>
<article class="card"><h2>IR raw input / GPIO32</h2><div id="ir" class="value">—</div><div class="detail">Compare card present / absent.</div></article>
<article class="card"><h2>MPU chip temperature</h2><div id="temperature" class="value">—</div><div class="detail">Chip temperature, not room temperature.</div></article>
<article class="card wide"><h2>Acceleration <span class="muted">g</span></h2><div class="axes"><div class="axis">X<strong id="ax">—</strong></div><div class="axis">Y<strong id="ay">—</strong></div><div class="axis">Z<strong id="az">—</strong></div></div><div id="motionStatus" class="detail">Waiting for MPU</div></article>
<article class="card wide"><h2>Gyroscope <span class="muted">degrees / second</span></h2><div class="axes"><div class="axis">X<strong id="gx">—</strong></div><div class="axis">Y<strong id="gy">—</strong></div><div class="axis">Z<strong id="gz">—</strong></div></div></article>
<article class="card wide"><h2>Sound / raw microphone response</h2><div class="value"><span id="soundP2p">—</span> <small>P2P ADC counts</small></div><div id="soundDetails" class="detail">Waiting for samples</div></article>
</div><div id="lastUpdate" class="muted">No sensor packet received yet.</div></section>
</div>
<footer><p class="note">Distance controls the bench alert. IR and sound are raw readings. Sound edges are signal transitions, not clap counts; P2P is not decibels. A raw input alone does not verify sensor health.</p><span>MAIN ESP32 serves readings. ESP32-CAM supplies video over the same Wi-Fi. No Internet is needed.</span></footer>
<script>
const el = id => document.getElementById(id);
const valueIds = ['distance','alert','ir','temperature','ax','ay','az','gx','gy','gz','soundP2p'];
let lastPacket = null;
let lastReceivedAt = 0;
let lastSequence = null;
let lastSequenceAt = 0;

function clearValues(message) {
  valueIds.forEach(id => { el(id).textContent = '—'; });
  el('motionStatus').textContent = message;
  el('soundDetails').textContent = message;
}
function markUnavailable(message) {
  el('connection').textContent = message;
  el('connection').className = 'pill warn';
  clearValues('Readings unavailable');
  el('lastUpdate').textContent = 'No current sensor data. Check MAIN power and the camera Wi-Fi connection.';
}
const fixed = (value, digits=2) => typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '—';
function validPacket(data) {
  return data && Number.isInteger(data.sequence) && data.sequence > 0
    && Number.isFinite(data.age_ms) && data.age_ms >= 0
    && (data.distance_cm === null || Number.isFinite(data.distance_cm))
    && typeof data.alert_command === 'boolean' && [0,1].includes(data.ir_raw)
    && data.sound && ['min','max','p2p','last','samples','do_raw','edges','window_ms'].every(key => Number.isFinite(data.sound[key]));
}
function renderPacket(data) {
  el('connection').textContent = 'Sensor updates connected';
  el('connection').className = 'pill ok';
  el('distance').textContent = data.distance_cm === null ? 'Unknown' : fixed(data.distance_cm,1) + ' cm';
  el('alert').textContent = data.alert_command ? 'ON' : 'OFF';
  el('ir').textContent = data.ir_raw + (data.ir_raw === 0 ? ' / LOW' : ' / HIGH');
  const m = data.motion;
  const motionValid = m && Array.isArray(m.accel_g) && Array.isArray(m.gyro_dps)
    && m.accel_g.length === 3 && m.gyro_dps.length === 3
    && [...m.accel_g,...m.gyro_dps,m.chip_temp_c].every(Number.isFinite);
  ['ax','ay','az'].forEach((id,i) => { el(id).textContent = motionValid ? fixed(m.accel_g[i]) : '—'; });
  ['gx','gy','gz'].forEach((id,i) => { el(id).textContent = motionValid ? fixed(m.gyro_dps[i]) : '—'; });
  el('temperature').textContent = motionValid ? fixed(m.chip_temp_c,1) + ' °C' : 'Unavailable';
  el('motionStatus').textContent = motionValid ? 'MPU readings received' : 'MPU unavailable — check wiring and restart MAIN';
  const s = data.sound;
  el('soundP2p').textContent = s.samples > 0 ? s.p2p : '—';
  el('soundDetails').textContent = `AO min ${s.min} / max ${s.max} / last ${s.last} · DO ${s.do_raw} · edges ${s.edges} · ${s.samples} samples / ${s.window_ms} ms`;
  el('lastUpdate').textContent = `Packet ${data.sequence} · refreshed ${new Date().toLocaleTimeString()}`;
}
function checkFreshness() {
  if (!lastPacket) return;
  const now = performance.now();
  if (now - lastReceivedAt + lastPacket.age_ms > 3000 || now - lastSequenceAt > 3000) {
    markUnavailable('Sensor data stale');
  }
}
async function pollReadings() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch('/api/readings', {cache:'no-store', signal:controller.signal});
    if (!response.ok) throw new Error('Sensor request failed');
    const data = await response.json();
    if (!validPacket(data)) throw new Error('Invalid sensor packet');
    const now = performance.now();
    if (lastSequence !== data.sequence) { lastSequence = data.sequence; lastSequenceAt = now; }
    lastPacket = data;
    lastReceivedAt = now;
    if (data.age_ms <= 3000 && now - lastSequenceAt <= 3000) renderPacket(data);
    else markUnavailable('Sensor data stale');
  } catch (_) {
    markUnavailable('Sensor connection lost');
  } finally {
    clearTimeout(timeout);
    setTimeout(pollReadings, 500);
  }
}
function stopVideo() {
  el('camera').removeAttribute('src');
  el('camera').hidden = true;
  el('videoPlaceholder').hidden = false;
  el('videoPlaceholder').textContent = 'Video stopped. Sensor readings continue.';
  el('videoStatus').textContent = 'Video stopped';
}
function startVideo() {
  const camera = el('camera');
  camera.hidden = false;
  el('videoPlaceholder').hidden = true;
  el('videoStatus').textContent = 'Video requested — check movement in the picture';
  camera.src = 'http://192.168.4.1:81/stream?t=' + Date.now();
}
el('camera').addEventListener('error', () => {
  el('camera').hidden = true;
  el('videoPlaceholder').hidden = false;
  el('videoPlaceholder').textContent = 'Video unavailable. Check camera power, then press Start video.';
  el('videoStatus').textContent = 'Camera stream unavailable';
});
el('startVideo').addEventListener('click', startVideo);
el('stopVideo').addEventListener('click', stopVideo);
setInterval(checkFreshness, 500);
pollReadings();
</script>
</main></body></html>
)KAVACH_HTML";
