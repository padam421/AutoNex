/* Distances are model centimetres. The 240 cm loop and operating values follow
   the project's narrated tabletop demo. The physical train has not been calibrated. */
(function (root) {
  'use strict';
  const LENGTH = 240, RADIUS = 21, STRAIGHT = (LENGTH - 2 * Math.PI * RADIUS) / 2;
  const START = STRAIGHT / 2 + 6, NOSE = 7.85, STEP = 1 / 60;
  function wrap(value) { return ((value % LENGTH) + LENGTH) % LENGTH; }
  function track(distance) {
    let s = wrap(distance);
    const half = STRAIGHT / 2;
    if (s < STRAIGHT) return { x: s - half, z: RADIUS, yaw: 0 };
    s -= STRAIGHT;
    if (s < Math.PI * RADIUS) {
      const a = s / RADIUS;
      return { x: half + RADIUS * Math.sin(a), z: RADIUS * Math.cos(a), yaw: a };
    }
    s -= Math.PI * RADIUS;
    if (s < STRAIGHT) return { x: half - s, z: -RADIUS, yaw: Math.PI };
    const a = (s - STRAIGHT) / RADIUS;
    return { x: -half - RADIUS * Math.sin(a), z: -RADIUS * Math.cos(a), yaw: Math.PI + a };
  }
  class Run {
    constructor(scenario = 'free', target = 14) {
      this.scenario = scenario;
      this.target = target;
      this.position = START;
      this.travel = this.time = this.speed = this.measured = this.pulses = 0;
      this.lastEdge = null;
      this.armed = this.started = this.paused = this.slow = false;
      this.reason = 'ready';
      this.link = true;
      this.outage = 0;
      this.scriptFired = false;
      this.obstacle = null;
      this.benchCm = 40;
      this.echo = true;
      this.ir = this.irActive = this.rangeAlarm = this.relay = this.led = false;
      this.tilt = 0;
      this.irTime = this.flash = this.quiet = 0;
      this.events = [];
      if (scenario === 'obstacle') this.placeObstacle(62, false);
      this.log('Session ready');
    }
    log(message) {
      this.events.unshift({ time: this.time, message });
      if (this.events.length > 80) this.events.pop();
    }
    get gap() {
      return this.obstacle === null ? Infinity : wrap(this.obstacle - this.position - NOSE);
    }
    get canArm() { return this.link && this.gap > 17 && this.speed < 0.01; }
    arm() {
      if (!this.canArm || this.armed) return false;
      this.started = this.armed = true;
      this.paused = false;
      this.reason = 'running';
      this.log('Drive armed');
      return true;
    }
    stop(reason = 'manual') {
      if (!this.armed) return;
      this.armed = this.slow = false;
      this.reason = reason;
      this.log({manual:'Operator stop', obstacle:'Obstacle stop latched', lost:'Heartbeat timeout · drive stopped'}[reason]);
    }
    setLink(online) {
      if (this.link === online) return;
      this.link = online;
      this.outage = 0;
      this.log(online ? 'Radio link restored' : 'Radio link lost');
    }
    placeObstacle(ahead = 60, record = true) {
      this.obstacle = wrap(this.position + NOSE + ahead);
      if (record) this.log('Block placed ahead');
    }
    clearObstacle() { this.obstacle = null; this.log('Track block removed'); }
    tap() {
      if (this.relay || this.quiet > 0 || this.paused) return;
      this.flash = 0.2;
      this.led = true;
      this.log('Microphone pulse · LED');
    }
    updateBench(dt) {
      if (this.ir === this.irActive) this.irTime = 0;
      else if ((this.irTime += dt) >= 0.04) { this.irActive = this.ir; this.irTime = 0; }
      this.rangeAlarm = this.echo && this.benchCm <= (this.rangeAlarm ? 25 : 20);
      const alarm = this.irActive || this.rangeAlarm;
      if (alarm !== this.relay) {
        this.log(alarm ? 'Bench alarm on' : 'Bench alarm released');
        if (!alarm) this.quiet = 0.4;
      }
      this.relay = alarm;
      this.flash = Math.max(0, this.flash - dt);
      this.quiet = Math.max(0, this.quiet - dt);
      this.led = alarm || this.flash > 0;
    }
    step(dt = STEP) {
      if (this.paused) return;
      this.updateBench(dt);
      if (!this.started) return;
      this.time += dt;
      if (this.scenario === 'radio' && this.time >= 4 && !this.scriptFired) {
        this.scriptFired = true;
        this.setLink(false);
      }
      if (!this.link) this.outage += dt;
      if (!this.link && this.outage >= 1) this.stop('lost');
      const gap = this.gap;
      if (this.armed && gap <= 17) this.stop('obstacle');
      const caution = this.armed && gap <= 36;
      if (caution && !this.slow) this.log('Front range · speed limited');
      this.slow = caution;
      const demand = this.armed ? Math.min(this.target, caution ? 7 : Infinity) : 0;
      const rate = this.speed < demand ? 9 : demand === 0 ? 28 : 11;
      const before = this.speed;
      const change = Math.min(Math.abs(demand - before), rate * dt);
      this.speed += Math.sign(demand - before) * change;
      const advance = (before + this.speed) * 0.5 * dt;
      const oldTravel = this.travel;
      this.travel += advance;
      this.position = wrap(START + this.travel);
      const pulses = Math.floor(this.travel / 3);
      if (pulses > this.pulses) {
        const edge = this.time - dt + (pulses * 3 - oldTravel) / advance * dt;
        if (this.lastEdge !== null) this.measured = 3 / (edge - this.lastEdge);
        this.lastEdge = edge;
        this.pulses = pulses;
      }
      const edgeTimeout = Math.max(.55, 4.5 / Math.max(3, this.measured));
      if (this.lastEdge === null || this.time - this.lastEdge > edgeTimeout) this.measured = 0;
    }
  }
  const api = { Run, track, wrap, LENGTH, RADIUS, STRAIGHT, START, NOSE, STEP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KavachSim = api;
})(globalThis);
