from pathlib import Path
import subprocess
root=Path(__file__).resolve().parents[2]
s=(root/'hardware/kavach_all_sensors_usb/kavach_all_sensors_usb.ino').read_text(encoding='utf-8')
policy=s.split('// BEGIN BENCH POLICY')[1].split('// END BENCH POLICY')[0]
policy=policy[policy.index('\n'):]
test=r'''
#include <cassert>
#include <cstdio>
#include <cstdint>
#include <limits>
POLICY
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
'''.replace('POLICY',policy)
out=root/'scratch/wiring_lr_review/integrated_policy_test.cpp'
exe=out.with_suffix('.exe')
out.write_text(test,encoding='utf-8')
subprocess.run(['C:/MinGW/bin/g++.exe','-std=c++17','-Wall','-Wextra','-Werror',str(out),'-o',str(exe)],check=True)
subprocess.run([str(exe)],check=True)
