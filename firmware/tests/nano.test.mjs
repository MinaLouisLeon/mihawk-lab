// Tests the real compiled Nano firmware in a simulated Nano. Run: pnpm firmware:test
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFirmware, DistanceSensor, Nano, PIN_NAMES } from "./nano-sim.mjs";

const HELLO = 0x01, BATTERY = 0x03, STOP = 0x04, SLEEP = 0x05, PORT_SETUP = 0x10, PORT_READ = 0x11;
const PIN_MODE = 0x20, PIN_WRITE = 0x21, PIN_PWM = 0x22, PINS_READ = 0x23;
const PULSE_MEASURE = 0x24, PULSE_RESULT = 0x25, PULSE_SEND = 0x26, SERVO_MOVE = 0x30, SERVO_OFF = 0x31;
const OFF = 0, INPUT = 1, PULLUP = 2, OUTPUT = 3, PWM = 4, ANALOG = 5;
const PINS = 1, DISTANCE = 2;

const program = buildFirmware();
const two = (v) => [v & 0xff, v >> 8];
const from2 = (v, i) => v[i] | (v[i + 1] << 8);

function start(options) {
  const nano = new Nano(program, options);
  nano.ms(20);
  return nano;
}
function pinsPorts(nano) {
  for (let port = 1; port <= 5; port++) nano.ask(PORT_SETUP, [port, PINS]);
}
function distance(nano, port) {
  const v = nano.ask(PORT_READ, [port], 6);
  return { device: v[0], mm: from2(v, 1), age: from2(v, 3), problem: v[5] };
}
function near(value, wanted, margin, what) {
  assert.ok(Math.abs(value - wanted) <= margin, `${what}: ${value}, wanted ${wanted} +- ${margin}`);
}

test("start: event line, HELLO, setup-needed flag", () => {
  const nano = start();
  assert.ok(nano.event, "the event line tells the hub that the Nano started");
  assert.deepEqual(nano.ask(HELLO, [], 6), [1, 0, 0, 1, 0, 1]);
  assert.equal(nano.status().flags & 1, 1);
  assert.ok(!nano.event, "reading STATUS lets go of the event line");
  assert.equal(nano.status().flags & 1, 0);
  assert.equal(nano.write(0x2e, [1, 1, 0]), false, "other addresses get no answer");
  for (const name of [...PIN_NAMES, "MOSI", "MISO", "SCK"]) assert.ok(nano.isOff(name), `${name} is off`);
  assert.equal(start({ restartFlags: 0x08 }).ask(HELLO, [], 6)[5], 4, "restart by the watchdog");
  assert.equal(start({ restartFlags: 0x02 }).ask(HELLO, [], 6)[5], 2, "restart by the reset wire");
});

test("messages: damaged, unknown, wrong length, repeated", () => {
  const nano = start();
  pinsPorts(nano);
  nano.ask(PIN_MODE, [0, OUTPUT]);
  const damaged = nano.message(PIN_WRITE, 0, 1);
  damaged[3] ^= 0x01;
  assert.equal(nano.exchange(damaged).result, 4);
  assert.ok(nano.isLow("PORT1_A"), "a damaged message does nothing");
  assert.equal(nano.result(0x7f), 1);
  assert.equal(nano.result(PIN_WRITE, 0), 2);
  assert.equal(nano.exchange([0x02, 9]).result, 4);
  assert.equal(nano.exchange(Array(40).fill(1)).result, 4, "too long");
  const pulses = nano.record("PORT1_A");
  const pulse = nano.message(PULSE_SEND, 0, 1, ...two(100));
  for (let i = 0; i < 3; i++) assert.equal(nano.exchange(pulse).result, 0);
  nano.ms(5);
  assert.equal(pulses.length, 1, "a repeated message runs once");
  near(pulses[0].length, 100, 25, "pulse length");
});

test("pins: every port pin reaches the right chip pin", () => {
  const nano = start();
  assert.equal(nano.result(PIN_MODE, 0, OUTPUT), 3, "port not set up yet");
  pinsPorts(nano);
  for (const [pin, name] of PIN_NAMES.entries()) {
    nano.ask(PIN_MODE, [pin, OUTPUT]);
    nano.ask(PIN_WRITE, [pin, 1]);
    for (const other of PIN_NAMES) assert.equal(nano.isHigh(other), other === name, `${name} on: ${other}`);
    nano.ask(PIN_WRITE, [pin, 0]);
    nano.ask(PIN_MODE, [pin, INPUT]);
  }
  nano.status();
  for (const [pin, name] of PIN_NAMES.entries()) {
    nano.set(name, true);
    nano.run(100);
    assert.ok(nano.event, `${name} changed: event line`);
    const s = nano.status();
    assert.equal(s.pins, 1 << pin, name);
    assert.equal(s.values, 1 << (pin >> 1), `${name}: port with a new value`);
    nano.set(name, false);
    nano.status();
  }
  assert.equal(nano.result(PIN_WRITE, 0, 1), 3, "writing to an input");
  assert.equal(nano.result(PIN_MODE, 1, ANALOG), 3, "B pins have no analog");
  assert.equal(nano.result(PIN_MODE, 8, ANALOG), 3, "port 5 has no analog");
  assert.equal(nano.result(PIN_MODE, 10, INPUT), 2);
  assert.equal(nano.result(PIN_MODE, 0, 6), 2);
  assert.equal(nano.result(PORT_SETUP, 6, PINS), 2);
  assert.equal(nano.result(PORT_SETUP, 0, PINS), 2);
});

test("analog pins and battery cells", () => {
  const nano = start();
  pinsPorts(nano);
  const chip = [1, 3, 2, 0];
  const volts = [1, 2, 3, 4];
  chip.forEach((c, i) => (nano.adc.channelValues[c] = volts[i]));
  nano.adc.channelValues[7] = 3.7 / 2;
  nano.adc.channelValues[6] = (3.7 + 4.1) / 2;
  for (let port = 0; port < 4; port++) nano.ask(PIN_MODE, [port * 2, ANALOG]);
  nano.ms(100);
  const v = nano.ask(PINS_READ, [], 10);
  volts.forEach((volt, i) => near(from2(v, 2 + i * 2), (volt / 5) * 1024, 1, `port ${i + 1}`));
  assert.ok(nano.status().flags & 16, "battery reading ready");
  const cells = nano.ask(BATTERY, [], 4);
  near(from2(cells, 0), 3700, 15, "cell 1 mV");
  near(from2(cells, 2), 4100, 15, "cell 2 mV");
});

test("PWM on all ten pins at once, with both servos running", () => {
  const nano = start();
  pinsPorts(nano);
  const values = [0, 1, 32, 64, 100, 128, 170, 200, 254, 255];
  values.forEach((value, pin) => {
    nano.ask(PIN_MODE, [pin, PWM]);
    nano.ask(PIN_PWM, [pin, value]);
  });
  nano.ask(SERVO_MOVE, [0, ...two(1500), 0, 0]);
  nano.ask(SERVO_MOVE, [1, ...two(1000), 0, 0]);
  nano.ms(30);
  const servo = [nano.record("SERVO1"), nano.record("SERVO2")];
  const onTime = values.map(() => 0);
  let samples = 0;
  const end = nano.us + 163200; // 20 rounds
  while (nano.us < end) {
    nano.run(7);
    PIN_NAMES.forEach((name, pin) => (onTime[pin] += nano.isHigh(name) ? 1 : 0));
    samples++;
  }
  values.forEach((value, pin) => near((onTime[pin] / samples) * 255, value, 3, `${PIN_NAMES[pin]} PWM`));
  for (const p of servo[0]) near(p.length, 1500, 5, "servo 1 pulse");
  for (const p of servo[1]) near(p.length, 1000, 5, "servo 2 pulse");
  nano.ask(PIN_MODE, [9, OFF]);
  nano.ms(20);
  assert.ok(nano.isOff("PORT5_B"));
});

test("servos: period, slow move, end of move, off", () => {
  const nano = start();
  const pulses = nano.record("SERVO1");
  nano.live(100);
  assert.equal(pulses.length, 0, "no pulses before the first move");
  nano.ask(SERVO_MOVE, [0, ...two(1000), 0, 0]);
  nano.ms(100);
  near(pulses.at(-1).length, 1000, 8, "pulse");
  near(pulses.at(-1).start - pulses.at(-2).start, 20000, 10, "period");
  nano.status();
  nano.ask(SERVO_MOVE, [0, ...two(2000), ...two(1000)]);
  assert.ok(nano.status().flags & 4, "moving");
  nano.ms(490);
  near(pulses.at(-1).length, 1500, 40, "half way");
  nano.status();
  nano.ms(450);
  assert.ok(nano.status().flags & 4, "still moving");
  nano.ms(100);
  assert.ok(nano.event, "event at the end of the move");
  assert.equal(nano.status().flags & 4, 0);
  near(pulses.at(-1).length, 2000, 8, "end");
  assert.equal(nano.result(SERVO_MOVE, 0, ...two(499), 0, 0), 2);
  assert.equal(nano.result(SERVO_MOVE, 0, ...two(2501), 0, 0), 2);
  assert.equal(nano.result(SERVO_MOVE, 2, ...two(1500), 0, 0), 2);
  nano.ask(SERVO_OFF, [0]);
  nano.ms(25);
  const count = pulses.length;
  nano.ms(100);
  assert.equal(pulses.length, count, "off");
  assert.ok(nano.isLow("SERVO1"));
});

test("distance sensors: exact, one at a time, out of range, missing", () => {
  const nano = start();
  const a = new DistanceSensor(nano, 1, 250), b = new DistanceSensor(nano, 5, 1200);
  nano.ask(PORT_SETUP, [1, DISTANCE]);
  nano.ask(PORT_SETUP, [5, DISTANCE]);
  assert.equal(distance(nano, 1).mm, 0xffff, "nothing measured yet");
  nano.live(400);
  near(distance(nano, 1).mm, 250, 3, "port 1");
  near(distance(nano, 5).mm, 1200, 3, "port 5");
  assert.ok(distance(nano, 5).age < 200);
  const all = [...a.pings, ...b.pings].sort((x, y) => x.start - y.start);
  assert.ok(all.length >= 5);
  for (let i = 1; i < all.length; i++) assert.ok(all[i].start > all[i - 1].end, "no two sensors at the same time");

  for (const mm of [20, 100, 1000, 3900]) {
    a.mm = mm;
    nano.live(300);
    near(distance(nano, 1).mm, mm, 4, "port 1");
  }
  a.mm = null;
  nano.live(300);
  assert.equal(distance(nano, 1).mm, 0xffff);
  assert.equal(distance(nano, 1).problem, 0);

  a.unplugged = true; // only the pull-up is left on the echo pin
  nano.set("PORT1_B", true);
  nano.live(600);
  assert.equal(distance(nano, 1).problem, 1, "missing sensor");
  assert.equal(nano.status().problems, 1);
  near(distance(nano, 5).mm, 1200, 3, "the other sensor goes on");
  a.unplugged = false;
  a.mm = 300;
  nano.set("PORT1_B", false);
  nano.live(400);
  assert.equal(distance(nano, 1).problem, 0, "plugged in again");
  near(distance(nano, 1).mm, 300, 3, "port 1");
  assert.equal(nano.result(PIN_WRITE, 0, 1), 3, "its pins belong to the sensor");
});

test("raw code: digitalWrite, delayMicroseconds, pulseIn on an HC-SR04", () => {
  const nano = start();
  pinsPorts(nano);
  nano.ask(PIN_MODE, [2, OUTPUT]);
  nano.ask(PIN_MODE, [3, INPUT]);
  const sensor = new DistanceSensor(nano, 2, 60);
  for (const mm of [20, 60, 500, 2000]) {
    sensor.mm = mm;
    nano.ask(PIN_WRITE, [2, 1]);
    nano.ask(PIN_WRITE, [2, 0]);
    nano.ask(PULSE_MEASURE, [3, 1, ...two(100)]);
    nano.status();
    nano.ms(30);
    assert.ok(nano.status().flags & 2, "pulse ready");
    const v = nano.ask(PULSE_RESULT, [], 5);
    assert.equal(v[0], 1);
    near(from2(v, 1) + from2(v, 3) * 65536, (mm * 2) / 0.343, 16, `echo for ${mm} mm, us`);
    nano.ms(40);
  }
  // Nothing comes: 0 after the waiting time, and an old pulse isn't counted again.
  nano.ask(PULSE_MEASURE, [3, 1, ...two(50)]);
  assert.equal(nano.ask(PULSE_RESULT, [], 5)[0], 0);
  nano.ms(60);
  assert.deepEqual(nano.ask(PULSE_RESULT, [], 5), [1, 0, 0, 0, 0]);
  assert.equal(nano.result(PULSE_MEASURE, 2, 1, 50, 0), 3, "measuring an output");
});

test("lost contact: servos and outputs go off, then the hub can start again", () => {
  const nano = start();
  pinsPorts(nano);
  nano.ask(PIN_MODE, [0, OUTPUT]);
  nano.ask(PIN_WRITE, [0, 1]);
  nano.ask(PIN_MODE, [1, PWM]);
  nano.ask(PIN_PWM, [1, 255]);
  nano.ask(PIN_MODE, [2, PULLUP]);
  nano.ask(SERVO_MOVE, [1, ...two(1500), 0, 0]);
  const pulses = nano.record("SERVO2");
  nano.live(3000);
  assert.ok(nano.isHigh("PORT1_A"), "stays on while the hub talks");
  nano.ms(1900);
  assert.ok(nano.isHigh("PORT1_A"));
  nano.ms(200);
  assert.ok(nano.isOff("PORT1_A") && nano.isOff("PORT1_B"), "outputs off");
  assert.ok(nano.event);
  const count = pulses.length;
  nano.ms(100);
  assert.equal(pulses.length, count, "servo off");
  assert.equal(nano.status().flags & 1, 1, "setup needed");
  nano.ask(PIN_MODE, [0, OUTPUT]);
});

test("a pin that changes far too fast can't block the Nano", () => {
  const nano = start();
  pinsPorts(nano);
  nano.ask(PIN_MODE, [4, INPUT]);
  for (const halfPulse of [2, 5, 10, 15, 19]) {
    let high = false, on = true;
    const toggle = () => {
      nano.set("PORT3_A", (high = !high));
      if (on) nano.after(halfPulse, toggle);
    };
    nano.after(halfPulse, toggle);
    nano.ms(50);
    assert.equal(nano.ask(PORT_SETUP, [1, PINS]).length, 0, "still answers");
    assert.equal(nano.status().problems, 4, `problem on port 3 (${halfPulse} us)`);
    on = false;
    nano.ms(1);
    nano.ask(PIN_MODE, [4, INPUT]);
    assert.equal(nano.status().problems, 0);
  }
});

test("everything at once: servo pulses stay steady", () => {
  const nano = start();
  new DistanceSensor(nano, 1, 700);
  new DistanceSensor(nano, 2, 90);
  nano.ask(PORT_SETUP, [1, DISTANCE]);
  nano.ask(PORT_SETUP, [2, DISTANCE]);
  nano.ask(PORT_SETUP, [3, PINS]);
  nano.ask(PIN_MODE, [4, PWM]);
  nano.ask(PIN_PWM, [4, 77]);
  nano.ask(PIN_MODE, [5, INPUT]);
  nano.ask(SERVO_MOVE, [0, ...two(600), 0, 0]);
  nano.ask(SERVO_MOVE, [1, ...two(2400), 0, 0]);
  nano.ms(30);
  const pulses = [nano.record("SERVO1"), nano.record("SERVO2")];
  for (let i = 0; i < 300; i++) {
    nano.set("PORT3_B", i % 2 === 1);
    nano.status();
    assert.equal(distance(nano, 1).problem, 0);
  }
  let worst = 0;
  [600, 2400].forEach((wanted, i) => pulses[i].forEach((p) => (worst = Math.max(worst, Math.abs(p.length - wanted)))));
  console.log(`  worst servo pulse error: ${worst.toFixed(1)} us, longest clock hold: ${nano.longestHold.toFixed(0)} us`);
  assert.ok(pulses[0].length > 30 && worst <= 5, `worst error ${worst} us`);
  near(distance(nano, 1).mm, 700, 10, "port 1");
  near(distance(nano, 2).mm, 90, 10, "port 2");
});

test("STOP and SLEEP", () => {
  const nano = start();
  pinsPorts(nano);
  nano.ask(PIN_MODE, [6, OUTPUT]);
  nano.ask(PIN_WRITE, [6, 1]);
  nano.ask(SERVO_MOVE, [0, ...two(1500), 0, 0]);
  const pulses = nano.record("SERVO1");
  nano.ms(50);
  nano.ask(STOP);
  assert.ok(nano.isOff("PORT4_A"));
  nano.ms(25);
  const count = pulses.length;
  nano.ms(60);
  assert.equal(pulses.length, count);
  assert.equal(nano.result(PIN_MODE, 6, OUTPUT), 3, "ports must be set up again");
  nano.ask(SLEEP);
  nano.ms(1500); // longer than the watchdog time
  assert.equal(nano.write(0x2d, nano.message(HELLO)), false, "asleep: no answer");
  assert.equal(nano.cpu.data[0x60] & 0x08, 0, "the watchdog is off");
  assert.ok(!nano.event);
});
