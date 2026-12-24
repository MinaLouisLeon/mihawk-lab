// The SPI wires that the screen, the card and the Nano's update share (D-004, D-006).
// Use them only from one task: the one that runs LVGL.
#pragma once

namespace Mihawk {

void spiBegin();  // call as often as needed; nobody may call SPI.end()

}  // namespace Mihawk
