// ESP32 pins of the hub, from hardware/carrier/single-layer-v2/pin-map.md (D-004, D-027).
// Learners never see these numbers: their code uses port names (D-020).
#pragma once
#include <stdint.h>

namespace HubPins {
const uint8_t SPI_SCK = 25, SPI_MOSI = 27, SPI_MISO = 16;
const uint8_t SCREEN_CS = 26, SCREEN_DC = 5, SCREEN_LIGHT = 21;
const uint8_t CARD_CS = 13;
const uint8_t WIDE_CS = 15, WIDE_DC = 4, WIDE_CS2 = 14;
const uint8_t I2C_SDA = 23, I2C_SCL = 22;
const uint8_t NANO_RESET = 32, NANO_EVENT = 35;
const uint8_t MOTOR_A1 = 33, MOTOR_A2 = 17;  // left
const uint8_t MOTOR_B1 = 19, MOTOR_B2 = 18;  // right
const uint8_t BUZZER = 12;
const uint8_t HUB_POWER = 34;
const uint8_t BUTTONS = 39;
const uint8_t FACE_DETECT = 36;  // low = a face is plugged in
}  // namespace HubPins
