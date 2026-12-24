// Driving and turning with two motors that have no distance sensors (D-007, D-028 points 5 and 21-24).
// Turns and straight lines are corrected with the motion sensor; distance is measured by time.
#pragma once
#include <stdint.h>

namespace MihawkRobot {

enum class End : uint8_t { NONE, FINISHED, REPLACED, STUCK, STOPPED, LOST };

class Drive {
 public:
  // What the motors get: -1000 to 1000 parts of the battery voltage. `brake` holds the wheels.
  struct Output {
    int left, right;
    bool brake;
  };

  static const int DEFAULT_SPEED = 50;
  static const int TEST_MS = 2000;  // the test drive

  // Each of these replaces what the motors are doing. `id` comes back in ended().
  void drive(int32_t id, float cm, int speed, uint32_t ms);
  void turn(int32_t id, float degrees, int speed, uint32_t ms);  // positive = right
  void run(int left, int right);                                 // until something else, -100 to 100
  void testDrive(int32_t id, uint32_t ms);
  void stop(End why, uint32_t ms);

  // Call about every 10 ms. `heading` in degrees, positive = right; it is ignored without a sensor.
  Output loop(uint32_t ms, float heading, bool sensorWorks, uint32_t batteryMv);

  // The action that just ended, or false.
  bool ended(int32_t &id, End &why);
  bool moving() const { return job != IDLE; }
  bool free() const { return job == IDLE || job == RUN; }  // nothing that ends by itself
  bool running(int32_t i) const { return hasId && id == i; }

  void setCmPerSecond(float v) { cmPerSecond = v; }  // at half speed, from the test drive
  float getCmPerSecond() const { return cmPerSecond; }

 private:
  enum Job : uint8_t { IDLE, STRAIGHT, TURN, RUN };
  void begin(Job job, int32_t id, uint32_t ms);
  void finish(End why, uint32_t ms);
  static int power(float speed, uint32_t batteryMv);

  Job job = IDLE;
  int32_t id = 0;
  bool hasId = false, started = false;
  int left = 0, right = 0;
  float amount = 0, from = 0, best = 0;
  float last = 0, rate = 0;  // the last heading, and degrees per second
  uint32_t lastAt = 0;
  uint32_t since = 0, length = 0, progressAt = 0, brakeUntil = 0;
  bool braking = false;
  float cmPerSecond = 35;  // start value, until the learner's test drive

  struct Ended {
    int32_t id;
    End why;
  } done[4];
  uint8_t doneCount = 0;
};

}  // namespace MihawkRobot
