// ESP32-S3 pins of the hub, from hardware/carrier/single-layer-v2/pin-map.md (D-004, D-027).
// Learners never see these numbers: their code uses port names (D-020).
#pragma once
#include <stdint.h>

namespace HubPins {
const uint8_t SPI_SCK = 18, SPI_MOSI = 9, SPI_MISO = 10;
const uint8_t SCREEN_CS = 8, SCREEN_DC = 40, SCREEN_LIGHT = 42;
const uint8_t CARD_CS = 13;
const uint8_t WIDE_CS = 21, WIDE_DC = 11, WIDE_CS2 = 47;
const uint8_t I2C_SDA = 1, I2C_SCL = 2;
const uint8_t NANO_RESET = 16, NANO_EVENT = 15;
const uint8_t MOTOR_A1 = 17, MOTOR_A2 = 38;  // left
const uint8_t MOTOR_B1 = 41, MOTOR_B2 = 39;  // right
const uint8_t BUZZER = 12;
const uint8_t HUB_POWER = 6;
const uint8_t BUTTONS = 7;
const uint8_t FACE_DETECT = 5;  // low = a face is plugged in
}  // namespace HubPins
