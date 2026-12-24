// Port protocol 1.0: the messages between the hub (ESP32) and the Nano.
// Approved list: docs/protocol/hub-to-nano.md. Change that file first.
#pragma once
#include <stdint.h>

namespace MihawkPort {

const uint8_t VERSION_MAIN = 1;
const uint8_t VERSION_SMALL = 0;
const uint8_t NANO_FIRMWARE[3] = {0, 1, 0};  // raise it with every change of firmware/atmega
const uint8_t ADDRESS = 0x2D;
const uint8_t MAX_MESSAGE = 32;

const uint8_t PORTS = 5;
const uint8_t PINS = 10;  // PORT1_A = 0, PORT1_B = 1, PORT2_A = 2 ... PORT5_B = 9
const uint8_t SERVOS = 2;

enum Command : uint8_t {
  HELLO = 0x01,
  STATUS = 0x02,
  BATTERY = 0x03,
  STOP = 0x04,
  SLEEP = 0x05,
  PORT_SETUP = 0x10,
  PORT_READ = 0x11,
  PIN_MODE = 0x20,
  PIN_WRITE = 0x21,
  PIN_PWM = 0x22,
  PINS_READ = 0x23,
  PULSE_MEASURE = 0x24,
  PULSE_RESULT = 0x25,
  PULSE_SEND = 0x26,
  SERVO_MOVE = 0x30,
  SERVO_OFF = 0x31,
};

enum Result : uint8_t { DONE = 0, UNKNOWN_COMMAND = 1, WRONG_VALUE = 2, NOT_POSSIBLE = 3, DAMAGED = 4 };

enum Mode : uint8_t { MODE_OFF = 0, MODE_INPUT = 1, MODE_INPUT_PULLUP = 2, MODE_OUTPUT = 3, MODE_PWM = 4, MODE_ANALOG = 5 };

enum Device : uint8_t { DEVICE_NONE = 0, DEVICE_PINS = 1, DEVICE_DISTANCE = 2 };

enum Problem : uint8_t { PROBLEM_NONE = 0, PROBLEM_NO_ANSWER = 1, PROBLEM_TOO_FAST = 2 };

// STATUS flags
const uint8_t FLAG_SETUP_NEEDED = 1 << 0;  // just restarted, or contact was lost
const uint8_t FLAG_PULSE_READY = 1 << 1;
const uint8_t FLAG_SERVO1_MOVING = 1 << 2;
const uint8_t FLAG_SERVO2_MOVING = 1 << 3;
const uint8_t FLAG_BATTERY_READY = 1 << 4;

enum Restart : uint8_t { RESTART_POWER = 1, RESTART_WIRE = 2, RESTART_LOW_VOLTAGE = 3, RESTART_WATCHDOG = 4 };

const uint16_t NOTHING_IN_RANGE = 0xFFFF;  // PORT_READ value of a distance sensor
const uint16_t SERVO_MIN_US = 500;
const uint16_t SERVO_MAX_US = 2500;

// CRC-8 (polynomial 0x07, start value 0xFF) over every byte before the check byte.
inline uint8_t checkByte(const uint8_t *data, uint8_t length) {
  uint8_t crc = 0xFF;
  while (length--) {
    crc ^= *data++;
    for (uint8_t i = 0; i < 8; i++) crc = (crc & 0x80) ? (uint8_t)((crc << 1) ^ 0x07) : (uint8_t)(crc << 1);
  }
  return crc;
}

}  // namespace MihawkPort
