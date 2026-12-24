#include "Drive.h"
#include <math.h>

namespace MihawkRobot {

// Start values, to tune on a real robot.
static const float FULL_MV = 6000;        // the TT motors get at most about 6 V (D-009)
static const uint32_t EMPTIEST_MV = 5000, FULLEST_MV = 8400;  // less can't be true: count with a full battery
static const float START_MV = 1200;       // less than this doesn't turn a wheel
static const float STRAIGHT_FIX = 1.5f;   // speed difference per degree off the line
static const float LARGEST_FIX = 25;
static const float SLOW_FROM = 40;        // degrees before the end of a turn
static const float SLOWEST_TURN = 18;     // speed at the end of a turn
static const float TURN_EXACT = 1.5f;     // degrees
static const float TURN_DONE = 4;         // near enough once it stands still
static const float COAST_S = 0.08f;       // it goes on turning for about this long after the power is off
static const float STANDS_STILL = 8;      // degrees per second
static const uint32_t STUCK_MS = 2500;    // no progress for this long
static const float PROGRESS = 4;          // degrees
static const uint32_t BRAKE_MS = 150;

static float limit(float v, float low, float high) { return v < low ? low : v > high ? high : v; }

// Speed 1-100 to motor power. The battery's voltage is taken out, so the robot is as fast with a
// full battery as with a used one, and the motors never get more than they can take.
int Drive::power(float speed, uint32_t batteryMv) {
  if (fabsf(speed) < 0.5f) return 0;
  const float mv = START_MV + (FULL_MV - START_MV) * limit(fabsf(speed), 0, 100) / 100;
  const float parts = limit(mv * 1000 / (batteryMv < EMPTIEST_MV ? FULLEST_MV : batteryMv), 0, 1000);
  return static_cast<int>(speed < 0 ? -parts : parts);
}

void Drive::finish(End why, uint32_t ms) {
  if (job == IDLE) return;
  if (hasId && doneCount < 4) done[doneCount++] = {id, why};
  hasId = false;
  job = IDLE;
  braking = true;
  brakeUntil = ms + BRAKE_MS;
}

void Drive::begin(Job j, int32_t i, uint32_t ms) {
  finish(End::REPLACED, ms);
  job = j;
  id = i;
  hasId = j != RUN;
  started = braking = false;
  since = progressAt = ms;
}

void Drive::drive(int32_t i, float cm, int speed, uint32_t ms) {
  begin(STRAIGHT, i, ms);
  speed = static_cast<int>(limit(speed, 1, 100));
  left = right = cm < 0 ? -speed : speed;
  length = static_cast<uint32_t>(fabsf(cm) * 1000 / (cmPerSecond * speed / DEFAULT_SPEED));
}

void Drive::testDrive(int32_t i, uint32_t ms) {
  begin(STRAIGHT, i, ms);
  left = right = DEFAULT_SPEED;
  length = TEST_MS;
}

void Drive::turn(int32_t i, float degrees, int speed, uint32_t ms) {
  begin(TURN, i, ms);
  left = static_cast<int>(limit(speed, 1, 100));
  amount = degrees;
  best = fabsf(degrees);
}

void Drive::run(int l, int r) {
  // The same action again, for example from a loop, keeps its straight line.
  const bool same = job == RUN && left == l && right == r;
  if (same) return;
  begin(RUN, 0, since);
  left = static_cast<int>(limit(l, -100, 100));
  right = static_cast<int>(limit(r, -100, 100));
}

void Drive::stop(End why, uint32_t ms) { finish(why, ms); }

bool Drive::ended(int32_t &i, End &why) {
  if (!doneCount) return false;
  i = done[0].id;
  why = done[0].why;
  doneCount--;
  for (uint8_t n = 0; n < doneCount; n++) done[n] = done[n + 1];
  return true;
}

Drive::Output Drive::loop(uint32_t ms, float heading, bool sensorWorks, uint32_t batteryMv) {
  if (job != IDLE && !started) {
    started = true;
    from = last = heading;
    lastAt = ms;
    rate = 0;
  }
  if (job == STRAIGHT && ms - since >= length) finish(End::FINISHED, ms);
  if (job == TURN) {
    if (ms != lastAt) {
      rate += ((heading - last) * 1000 / (ms - lastAt) - rate) * 0.4f;
      last = heading;
      lastAt = ms;
    }
    const float rest = amount - (heading - from);
    const float ahead = rest - rate * COAST_S;  // what is left if the power went off now
    if (!sensorWorks) finish(End::STUCK, ms);   // it failed during the turn
    else if (fabsf(rest) <= TURN_DONE && fabsf(ahead) <= TURN_DONE && fabsf(rate) < STANDS_STILL) finish(End::FINISHED, ms);
    else if (fabsf(rest) < best - PROGRESS) {
      best = fabsf(rest);
      progressAt = ms;
    } else if (ms - progressAt >= STUCK_MS) finish(End::STUCK, ms);
    if (job == TURN) {
      if (fabsf(ahead) <= TURN_EXACT) return {0, 0, true};
      float speed = left;
      if (fabsf(ahead) < SLOW_FROM && speed > SLOWEST_TURN) speed = SLOWEST_TURN + (speed - SLOWEST_TURN) * fabsf(ahead) / SLOW_FROM;
      const int p = power(ahead > 0 ? speed : -speed, batteryMv);
      return {p, -p, false};
    }
  }
  if (job == IDLE) {
    if (braking && static_cast<int32_t>(ms - brakeUntil) >= 0) braking = false;
    return {0, 0, braking};
  }
  float l = left, r = right;
  if (sensorWorks && l == r && l != 0) {
    const float fix = limit((heading - from) * STRAIGHT_FIX, -LARGEST_FIX, LARGEST_FIX);  // too far right: slow the left
    l = limit(l - fix, -100, 100);
    r = limit(r + fix, -100, 100);
  }
  return {power(l, batteryMv), power(r, batteryMv), false};
}

}  // namespace MihawkRobot
