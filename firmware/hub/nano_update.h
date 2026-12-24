// The Launcher keeps the Nano's firmware the same as the one inside it (D-028).
#pragma once

bool nanoUpdateDue();  // ask after each nanoLoop(); true once when an update is needed
// Takes a few seconds. The Nano listens on the screen's wires meanwhile, so nothing may draw.
void nanoUpdate();
