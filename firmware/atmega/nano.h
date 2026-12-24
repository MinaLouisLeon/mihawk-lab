// Shared between the parts of the Nano firmware.
#pragma once
#include <Arduino.h>
#include <MihawkPort.h>
#include <util/atomic.h>

using namespace MihawkPort;

const uint8_t FIRMWARE_VERSION[3] = {0, 1, 0};

// Start values from docs/protocol/hub-to-nano.md, to tune on the sample boards.
const uint16_t LOST_CONTACT_MS = 2000;
const uint8_t DISTANCE_EVERY_MS = 66;

// link.cpp: messages from the hub over I2C, and the "new event" line
void linkBegin();
void linkLoop();
void raiseEvent();
uint8_t linkPause();  // hub messages wait (the chip holds the clock wire); call with interrupts off
void linkResume(uint8_t before);

// pins.cpp: port pins, software PWM
void pinsBegin();
uint8_t portDevice(uint8_t port);
Result portSetup(uint8_t port, uint8_t device);
Result pinSetMode(uint8_t pin, uint8_t mode);
Result pinWrite(uint8_t pin, uint8_t value);
Result pinPwm(uint8_t pin, uint8_t value);
uint8_t pinModeOf(uint8_t pin);
bool pinIsHigh(uint8_t pin);
uint16_t pinsState();
void pinDrive(uint8_t pin, bool high);
void outputsOff();
void portsOff();

// Values the hub is told about in STATUS, one bit per port
extern volatile uint8_t newValues;
extern volatile uint8_t portProblem[PORTS];
uint8_t problemBits();

// pulses.cpp: exact timing of the port pins
void pulseWatch(uint8_t pin, bool on);
void pulseForget(uint8_t pin);
bool pulseTake(uint8_t pin, bool level, uint32_t notBefore, uint32_t &length);
void pulseNoteWrite(uint8_t pin);
Result pulseMeasure(uint8_t pin, uint8_t level, uint16_t waitMs);
Result pulseSend(uint8_t pin, uint8_t level, uint16_t us);
bool pulseReady();
uint32_t pulseLength();
void pulsesReset();
void pulsesLoop();

// distance.cpp: HC-SR04
void distanceReset(uint8_t port);
void distanceLoop();
uint16_t distanceValue(uint8_t port);
uint16_t distanceAge(uint8_t port);

// servos.cpp
void servosBegin();
Result servoMove(uint8_t servo, uint16_t us, uint16_t ms);
Result servoOff(uint8_t servo);
bool servoMoving(uint8_t servo);
void servosLoop();

// analog.cpp: analog port pins and the two battery cells
void analogBegin();
void analogLoop();
uint16_t analogValue(uint8_t port);
bool batteryReady();
uint16_t batteryCell(uint8_t cell);
