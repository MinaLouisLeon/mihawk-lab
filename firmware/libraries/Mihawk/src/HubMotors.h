// The two motors on the MX1508, and the buzzer (D-007, D-018).
#pragma once

namespace Mihawk {

// -1000 to 1000 parts of the battery voltage; positive = forwards. `brake` holds the wheels.
void motorsWrite(int left, int right, bool brake);
void buzzerTone(int hz);  // 0 = silence

}  // namespace Mihawk
