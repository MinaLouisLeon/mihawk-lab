// The motion sensor (MPU6050): how far the robot has turned, and pick-up, shake and bump (D-018).
#pragma once
#include <stdint.h>

namespace MihawkRobot {

enum class Moved : uint8_t { NOTHING, PICKUP, SHAKE, BUMP };

class Motion {
 public:
  // One reading, about every 10 ms: acceleration in g, turning in degrees per second.
  // z points up through the hub, and turning left is positive, as the sensor counts.
  Moved add(float x, float y, float z, float turn, bool driving, uint32_t ms);
  void failed() { working = false; }
  bool works() const { return working; }
  bool steady() const { return measured; }  // it has stood still long enough to measure its drift
  float heading() const { return degrees; }  // positive = right
  void resetHeading() { degrees = 0; }

 private:
  bool working = false, ready = false, lifted = false, measured = false;
  uint32_t last = 0;
  float degrees = 0, drift = 0;
  // still?
  float turnSum = 0, turnLow = 0, turnHigh = 0;
  int turnCount = 0;
  // pick-up, shake and bump
  float slowX = 0, slowY = 0, slowZ = 1, lift = 0, flatX = 0, flatY = 0;
  uint32_t quietSince = 0, bumpAt = 0, shakeAt = 0, swingFrom = 0;
  int swings = 0, direction = 0;
};

}  // namespace MihawkRobot
