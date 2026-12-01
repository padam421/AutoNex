
#include <cassert>
#include <cstdio>
#include <cstdint>
#include <limits>

struct BenchPolicy {
  struct Commands { bool led; bool buzzer; };
  static bool distanceAlert(bool valid, float cm, bool previous) {
    return valid && cm >= 2.0f && cm <= (previous ? 25.0f : 20.0f);
  }
  static Commands choose(bool hc, bool ir, bool soundFlash, bool test) {
    const bool obstacle = hc || ir;
    return {obstacle || soundFlash || test, obstacle || test};
  }
  static bool before(uint32_t now, uint32_t deadline) {
    return deadline != 0 && static_cast<int32_t>(deadline - now) > 0;
  }
  static uint16_t threshold(uint16_t baseline) {
    const uint32_t value = static_cast<uint32_t>(baseline) * 3 + 80;
    return value < 120 ? 120 : value > 4095 ? 4095 : value;
  }
};
struct IRDebounce {
  bool candidate = true;
  bool stable = true;
  bool sampled = false;
  uint32_t since = 0;
  bool update(bool high, uint32_t now) {
    if (!sampled || high != candidate) {
      sampled = true; candidate = high; since = now;
    }
    if (now - since >= 40) stable = candidate;
    return stable;
  }
};
struct SoundDetector {
  uint32_t baselineSum = 0;
  uint8_t baselineWindows = 0;
  uint16_t baseline = 0, limit = 120, lastP2p = 0, eventP2p = 0;
  uint32_t events = 0, lastEvent = 0;
  bool ready = false, noisy = false, hasEvent = false;
  void reset() { *this = SoundDetector{}; }
  bool observe(uint16_t p2p, uint32_t now, bool permitted) {
    lastP2p = p2p;
    if (!permitted) return false;
    if (!ready) {
      baselineSum += p2p;
      if (++baselineWindows >= 20) {
        baseline = baselineSum / baselineWindows;
        limit = BenchPolicy::threshold(baseline);
        noisy = baseline >= 1200;
        ready = true;
      }
      return false;
    }
    if (!noisy && p2p >= limit && (!hasEvent || now - lastEvent >= 700)) {
      hasEvent = true; lastEvent = now; eventP2p = p2p; ++events;
      return true;
    }
    if (!noisy && (!hasEvent || now - lastEvent >= 1500) && p2p < limit / 2) {
      baseline = (static_cast<uint32_t>(baseline) * 31 + p2p) / 32;
      limit = BenchPolicy::threshold(baseline);
    }
    return false;
  }
  bool detected(uint32_t now) const { return hasEvent && now - lastEvent <= 1200; }
};

int main() {
  auto a=BenchPolicy::choose(false,true,false,false);
  assert(a.led && a.buzzer); // IR must work even when HC has no Echo.
  a=BenchPolicy::choose(true,false,false,false); assert(a.led && a.buzzer);
  a=BenchPolicy::choose(false,false,true,false); assert(a.led && !a.buzzer);
  a=BenchPolicy::choose(false,false,false,false); assert(!a.led && !a.buzzer);
  a=BenchPolicy::choose(false,false,false,true); assert(a.led && a.buzzer);
  assert(!BenchPolicy::distanceAlert(false,0,false));
  assert(BenchPolicy::distanceAlert(true,10,false));
  assert(BenchPolicy::distanceAlert(true,20,false));
  assert(!BenchPolicy::distanceAlert(true,23,false));
  assert(BenchPolicy::distanceAlert(true,23,true));
  assert(!BenchPolicy::distanceAlert(true,26,true));
  assert(!BenchPolicy::distanceAlert(true,1,false));
  assert(!BenchPolicy::distanceAlert(true,std::numeric_limits<float>::quiet_NaN(),true));
  IRDebounce ir;
  assert(ir.update(true,0)); assert(ir.update(false,10)); assert(ir.update(false,49));
  assert(!ir.update(false,50)); assert(!ir.update(true,60)); assert(ir.update(true,100));
  IRDebounce wrap; wrap.update(false,0xfffffff0U); assert(!wrap.update(false,0x20U));
  assert(!BenchPolicy::before(100,0)); assert(BenchPolicy::before(0xfffffff0U,0x10U));
  assert(!BenchPolicy::before(20,10));
  assert(BenchPolicy::threshold(0)==120); assert(BenchPolicy::threshold(20)==140);
  assert(BenchPolicy::threshold(4095)==4095);
  SoundDetector mic;
  for(unsigned i=0;i<20;++i) assert(!mic.observe(10,i*50,true));
  assert(mic.ready && !mic.noisy && mic.limit==120);
  assert(!mic.observe(500,1000,false)); assert(mic.events==0); // Buzzer noise excluded.
  assert(mic.observe(500,1100,true)); assert(mic.detected(1200));
  assert(!mic.observe(500,1600,true)); assert(mic.events==1); // Event debounce.
  assert(mic.observe(500,1800,true)); assert(mic.events==2);
  assert(!mic.detected(3101));
  mic.reset(); assert(!mic.ready && mic.events==0);
  for(unsigned i=0;i<20;++i) mic.observe(2000,i*50,true);
  assert(mic.noisy && !mic.observe(4095,2000,true));
  puts("PASS: IR/HC independent alerts, no-Echo handling, hysteresis, IR debounce, timer wrap, sound baseline/cooldown and buzzer-noise exclusion.");
}
