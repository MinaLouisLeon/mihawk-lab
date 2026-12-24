// Nano helper firmware (ATmega328P). Kids never program this chip (D-004).
// It runs the 5 sensor ports and the 2 servo sockets, and reads the battery cells.
// Messages with the hub: docs/protocol/hub-to-nano.md.
#include <avr/sleep.h>
#include <avr/wdt.h>
#include "nano.h"

uint8_t restartFlags __attribute__((section(".noinit")));

// Runs before everything else: note why the chip restarted, then stop the watchdog.
void noteRestart() __attribute__((naked, used, section(".init3")));
void noteRestart() {
  restartFlags = MCUSR;
  MCUSR = 0;
  wdt_disable();
}

uint8_t restartReason() {
  if (restartFlags & _BV(PORF)) return RESTART_POWER;
  if (restartFlags & _BV(WDRF)) return RESTART_WATCHDOG;
  if (restartFlags & _BV(BORF)) return RESTART_LOW_VOLTAGE;
  return RESTART_WIRE;
}

volatile bool sleepWanted;

// Stops everything and sleeps until the hub restarts the Nano with the reset wire.
void sleepNow() {
  wdt_disable();
  servoOff(0);
  servoOff(1);
  portsOff();
  delay(30);  // lets the hub read the answer and the servos finish their last pulse
  cli();
  TIMSK1 = 0;
  TIMSK2 = 0;
  TWCR = 0;
  ADCSRA = 0;
  DDRB &= ~_BV(PB0);
  set_sleep_mode(SLEEP_MODE_PWR_DOWN);
  sleep_enable();
  for (;;) sleep_cpu();
}

void setup() {
  // D11, D12 and D13 stay inputs: they share the screen and card wires.
  pinsBegin();
  analogBegin();
  servosBegin();
  linkBegin();
  wdt_enable(WDTO_1S);
}

void loop() {
  wdt_reset();
  linkLoop();
  pulsesLoop();
  distanceLoop();
  servosLoop();
  analogLoop();
  if (sleepWanted) sleepNow();
}
