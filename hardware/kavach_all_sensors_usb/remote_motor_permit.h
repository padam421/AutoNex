#pragma once
#include <stdint.h>

// Factory remote supplies the RUN command. This contact only permits motor current.
struct RemoteMotorPermit {
  bool permitted = false;
  bool timingClear = false;
  uint32_t clearSince = 0;

  bool update(uint32_t now, bool echoFresh, float cm, bool blocked) {
    if (blocked || !echoFresh || cm <= 20.0f) {
      permitted = timingClear = false;
    } else if (!permitted) {
      if (cm <= 25.0f) {
        timingClear = false;
      } else if (!timingClear) {
        clearSince = now;
        timingClear = true;
      } else if (now - clearSince >= 600) {
        permitted = true;
      }
    }
    return permitted;
  }
};
