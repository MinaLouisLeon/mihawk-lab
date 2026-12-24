#include "Motion.h"
#include <math.h>

namespace MihawkRobot {

// Start values, to tune on a real robot.
static const int STILL_READINGS = 50;     // half a second
static const float STILL_RANGE = 1.5f;    // degrees per second between the smallest and largest reading
static const float STILL_LARGEST = 8;     // more than this is a slow turn, not the sensor's own drift
static const float LIFT_G = 0.12f;        // upwards push, smoothed over about 0.1 s
static const float TILT = 0.30f;          // sine of the tilt: about 17 degrees
static const float SHAKE_G = 0.9f;
static const int SHAKE_SWINGS = 4;
static const uint32_t SHAKE_MS = 1000;
static const float BUMP_G = 0.9f;
static const uint32_t AGAIN_MS = 600;     // one bump or shake is told once
static const uint32_t DOWN_MS = 800;      // still and flat for this long: it stands on the floor again

Moved Motion::add(float x, float y, float z, float turn, bool driving, uint32_t ms) {
  working = true;
  if (!ready) {
    ready = true;
    last = quietSince = ms;
    slowX = flatX = x;
    slowY = flatY = y;
    slowZ = z;
    return Moved::NOTHING;
  }
  const float seconds = (ms - last) / 1000.0f;
  last = ms;

  // Every such sensor drifts a little. While the robot stands still, the drift is measured again.
  if (driving) turnCount = 0;
  if (!driving) {
    if (!turnCount) turnSum = 0, turnLow = turnHigh = turn;
    turnSum += turn;
    turnLow = fminf(turnLow, turn);
    turnHigh = fmaxf(turnHigh, turn);
    if (turnHigh - turnLow > STILL_RANGE) turnCount = 0;
    else if (++turnCount == STILL_READINGS) {
      const float average = turnSum / STILL_READINGS;
      if (fabsf(average) < STILL_LARGEST) drift = average, measured = true;
      turnCount = 0;
    }
  }
  if (seconds < 0.2f) degrees -= (turn - drift) * seconds;

  Moved result = Moved::NOTHING;
  const float jumpX = x - flatX, jumpY = y - flatY;
  flatX += (x - flatX) * 0.3f;
  flatY += (y - flatY) * 0.3f;

  // Shake: strong pushes, back and forth.
  const float push = fabsf(x - slowX) > fabsf(y - slowY) ? x - slowX : y - slowY;
  const int now = push > SHAKE_G ? 1 : push < -SHAKE_G ? -1 : 0;
  if (now && now != direction) {
    if (!swings || ms - swingFrom > SHAKE_MS) swings = 0, swingFrom = ms;
    direction = now;
    if (++swings >= SHAKE_SWINGS && ms - shakeAt > AGAIN_MS) {
      shakeAt = ms;
      swings = 0;
      result = Moved::SHAKE;
    }
  }

  // Bump: one hard push from the side while driving.
  if (driving && result == Moved::NOTHING && sqrtf(jumpX * jumpX + jumpY * jumpY) > BUMP_G && ms - bumpAt > AGAIN_MS) {
    bumpAt = ms;
    result = Moved::BUMP;
  }

  // Picked up: pushed upwards for a moment, or tilted. It counts again after standing on the floor.
  lift += (z - 1 - lift) * 0.1f;
  slowX += (x - slowX) * 0.08f;
  slowY += (y - slowY) * 0.08f;
  slowZ += (z - slowZ) * 0.08f;
  const bool tilted = sqrtf(slowX * slowX + slowY * slowY) > TILT;
  const bool moving = tilted || fabsf(lift) > LIFT_G / 3 || fabsf(turn - drift) > 10;
  if (moving) quietSince = ms;
  if (lifted && ms - quietSince > DOWN_MS) lifted = false;
  if (!lifted && result == Moved::NOTHING && ms - bumpAt > AGAIN_MS && ms - shakeAt > AGAIN_MS && (lift > LIFT_G || tilted)) {
    lifted = true;
    result = Moved::PICKUP;
  }
  return result;
}

}  // namespace MihawkRobot
