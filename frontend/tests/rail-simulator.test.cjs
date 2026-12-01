const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Run, LENGTH, STEP, track, wrap } = require('../src/js/rail-lab/simulation.js');

function advance(run, seconds) {
  for (let i = 0; i < Math.round(seconds / STEP); i++) run.step();
}

test('the track closes smoothly with the same travelled distance on straights and curves', () => {
  assert.deepEqual(track(0), track(LENGTH));
  for (let s = 0; s < LENGTH; s += .25) {
    const a = track(s), b = track(s + .1);
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - .1) < .00001);
  }
});

test('every target speed stops short of the block and requires manual re-arm', () => {
  for (let target = 3; target <= 24; target++) {
    const run = new Run('obstacle', target);
    assert.equal(run.arm(), true);
    advance(run, 25);
    assert.equal(run.reason, 'obstacle');
    assert.equal(run.speed, 0);
    assert.ok(run.gap > 0 && run.gap <= 17);
    assert.equal(run.canArm, false);
    run.clearObstacle();
    advance(run, 1);
    assert.equal(run.speed, 0);
    assert.equal(run.arm(), true);
    advance(run, 1);
    assert.ok(run.speed > 0);
  }
});

test('an obstacle placed beyond the lap seam has the correct forward range', () => {
  const run = new Run('free', 24);
  run.arm();
  while (run.position < LENGTH - 6) run.step();
  run.placeObstacle(40);
  assert.ok(Math.abs(run.gap - 40) < .00001);
  advance(run, 5);
  assert.equal(run.reason, 'obstacle');
  assert.ok(run.gap > 0 && run.gap < 17);
});

test('heartbeat timeout latches only after sustained loss; reconnect does not release it', () => {
  const run = new Run('radio', 18);
  run.arm(); advance(run, 4.1);
  assert.equal(run.link, false);
  assert.equal(run.armed, true);
  advance(run, 1.8);
  assert.equal(run.reason, 'lost');
  assert.equal(run.speed, 0);
  assert.equal(run.arm(), false);
  run.setLink(true); advance(run, 2);
  assert.equal(run.speed, 0);
  run.arm(); run.setLink(false); advance(run, .4); run.setLink(true); advance(run, 2);
  assert.equal(run.armed, true);
});

test('pausing freezes position, simulation time and bench timers; reset is repeatable', () => {
  const run = new Run('free', 19);
  run.arm(); advance(run, 14); run.paused = true;
  const frozen = structuredClone(run);
  advance(run, 4);
  assert.deepEqual({ ...run }, frozen);
  const replay = new Run('free', 19);
  replay.arm(); advance(replay, 14);
  assert.equal(run.travel, replay.travel);
  assert.equal(run.pulses, Math.floor(run.travel / 3));
  assert.ok(Math.abs(run.measured - run.target) < .001);
  assert.equal(wrap(run.position), run.position);
});

test('lowest speed maintains a valid reading between wheel marks', () => {
  const run = new Run('free', 3);
  run.arm(); advance(run, 4);
  for (let i = 0; i < 300; i++) { run.step(); assert.ok(Math.abs(run.measured - 3) < .001); }
  run.stop(); advance(run, 3);
  assert.equal(run.measured, 0);
});

test('the bench has independent range hysteresis, IR debounce and sound suppression', () => {
  const run = new Run(); run.arm();
  run.benchCm = 20; advance(run, .1); assert.equal(run.relay, true);
  run.benchCm = 25; advance(run, .1); assert.equal(run.relay, true);
  run.benchCm = 26; advance(run, .1); assert.equal(run.relay, false);
  run.echo = false; run.benchCm = 4; advance(run, .5); assert.equal(run.relay, false);
  run.ir = true; run.step(); assert.equal(run.relay, false);
  advance(run, .1); assert.equal(run.relay, true);
  run.tap(); assert.equal(run.flash, 0);
  run.ir = false; run.step(); assert.equal(run.relay, true);
  advance(run, .1); run.tap(); assert.equal(run.flash, 0);
  advance(run, .5); run.tap(); assert.equal(run.led, true); assert.equal(run.relay, false);
  advance(run, .25); assert.equal(run.led, false); assert.equal(run.armed, true);
});
