const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const header = fs.readFileSync(process.argv[2] || 'hardware/kavach_live_dashboard/dashboard_page.h', 'utf8');
const html = header.split('R"KAVACH_HTML(')[1].split(')KAVACH_HTML"')[0];
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const declaredIds = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(declaredIds.length, new Set(declaredIds).size, 'Unique DOM IDs');
const elements = Object.fromEntries(declaredIds.map(id => [id, {
  textContent: '', className: '', hidden: false, listeners: {},
  addEventListener(event, fn) { this.listeners[event] = fn; },
  removeAttribute(name) { delete this[name]; }
}]));
let clock = 1000;
const good = {
  sequence: 1, age_ms: 100, distance_cm: 10.2, alert_command: true, led_command: true, alert_source: 3, ir_raw: 0, ir_active: true, ir_analog: 1234,
  motion: {accel_g:[0,0,1], gyro_dps:[0.1,-0.2,0], chip_temp_c:33.5},
  sound:{min:2,max:502,p2p:500,last:20,samples:7000,do_raw:1,edges:2,window_ms:510,detected:false,ready:true,noisy:false,paused:false,detector_p2p:20,threshold:120,events:0}
};
let nextPacket = good;
let failFetch = false;
const context = vm.createContext({
  document:{getElementById(id){ assert.ok(elements[id], 'DOM ID exists: '+id); return elements[id]; }},
  performance:{now:()=>clock}, Date, AbortController,
  setTimeout:()=>1,clearTimeout:()=>{},setInterval:()=>1,
  fetch: async url => { if(failFetch) throw new Error('offline'); return {ok:true,json:async()=>String(url).includes('/health') ? {camera_ready:false,error_code:'0x20002'} : nextPacket}; }
});
vm.runInContext(script, context);
const run = source => vm.runInContext(source, context);
(async () => {
  await new Promise(setImmediate);
  assert.equal(elements.distance.textContent,'10.2 cm');
  assert.equal(elements.alert.textContent,'ON');
  assert.equal(elements.temperature.textContent,'33.5 °C');
  assert.equal(elements.soundP2p.textContent,500);
  if (elements.alertReason) {
    run('renderPacket({...lastPacket,distance_cm:null,alert_command:true,led_command:true,alert_source:2,ir_active:true})');
    assert.equal(elements.distance.textContent,'Unknown');
    assert.equal(elements.alert.textContent,'ON','IR works when ultrasonic has no Echo');
    assert.equal(elements.alertReason.textContent,'IR');
    run('renderPacket({...lastPacket,alert_command:false,led_command:true,alert_source:0,ir_raw:1,ir_active:false,sound:{...lastPacket.sound,detected:true,events:1}})');
    assert.equal(elements.alert.textContent,'OFF','Sound pulse does not self-trigger buzzer');
    assert.equal(elements.ledState.textContent,'ON');
    assert.equal(elements.soundState.textContent,'DETECTED');
    assert.match(elements.cameraHealth.textContent,/0x20002/,'Camera init failure is separate from sensor readings');
  }
  if (elements.irAnalog) {
    assert.equal(elements.irAnalog.textContent,'1234 / 4095');
    assert.equal(run('validPacket({...lastPacket, ir_analog:NaN})'),false);
    assert.equal(run('validPacket({...lastPacket, ir_analog:4096})'),false);
    assert.equal(run('validPacket({...lastPacket, ir_analog:-1})'),false);
    run('renderPacket({...lastPacket, ir_analog:null})');
    assert.equal(elements.irAnalog.textContent,'Unavailable');
  }
  assert.ok(run('validPacket({...lastPacket, distance_cm:null, motion:null})'));
  assert.equal(run('validPacket({...lastPacket, distance_cm:NaN})'),false);
  assert.equal(run('validPacket({...lastPacket, sequence:0})'),false);
  run('renderPacket({...lastPacket,distance_cm:null,alert_command:false,motion:null})');
  assert.equal(elements.distance.textContent,'Unknown');
  assert.equal(elements.alert.textContent,'OFF');
  assert.equal(elements.temperature.textContent,'Unavailable');
  assert.equal(elements.ax.textContent,'—');
  run('startVideo()');
  assert.match(elements.camera.src,/^http:\/\/192\.168\.4\.1:81\/stream\?t=/);
  run('stopVideo()');
  assert.equal(elements.camera.src,undefined);
  assert.equal(elements.alert.textContent,'OFF','Video controls do not change telemetry');
  clock=5001;
  run('checkFreshness()');
  assert.equal(elements.distance.textContent,'—','Stale values are cleared');
  if (elements.irAnalog) assert.equal(elements.irAnalog.textContent,'—','Stale reflective AO is cleared');
  assert.equal(elements.connection.textContent,'Sensor data stale');
  nextPacket={...good,sequence:2};
  await run('pollReadings()');
  assert.equal(elements.distance.textContent,'10.2 cm','New sample recovers');
  clock=9002;
  await run('pollReadings()');
  assert.equal(elements.connection.textContent,'Sensor data stale','Frozen sequence rejected even if response age claims fresh');
  failFetch=true;
  await run('pollReadings()');
  assert.equal(elements.connection.textContent,'Sensor connection lost');
  assert.equal(elements.alert.textContent,'—','Offline output command never presented as current');
  elements.camera.listeners.error();
  assert.equal(elements.videoStatus.textContent,'Camera stream unavailable');
  console.log('PASS: page script, null readings, sensor/video separation, stale and frozen data, disconnect and recovery.');
})().catch(error => {console.error(error);process.exitCode=1;});
