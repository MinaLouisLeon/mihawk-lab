// The motion sensor on the hub: MPU6050 (GY-521) at 0x69 (D-018, D-021).
#pragma once

namespace Mihawk {

struct MotionReading {
  float x, y, z;  // g; z points up through the hub
  float turn;     // degrees per second, positive = left
};
bool motionRead(MotionReading &r);  // false: it doesn't answer. It is set up again by itself

}  // namespace Mihawk
