// Tests the hub's Nano code against the real Nano firmware, both simulated. Run: pnpm firmware:test
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildHarness, Hub } from "./hub-sim.mjs";
import { buildFirmware, DistanceSensor, Nano } from "./nano-sim.mjs";

const PORT_SETUP = 2, PIN_MODE = 3, PIN_WRITE = 4, PIN_PWM = 5, SERVO = 6, PORT_READ = 7, BATTERY = 8, UPDATE = 9;
const START_AGAIN = 10, STOP = 11, PULSE_SEND = 12, PULSE_MEASURE = 13, PULSE_RESULT = 14, PINS_READ = 15, NEW_VALUES = 16;
const PINS = 1, DISTANCE = 2, OUTPUT = 3, PWM = 4, ANALOG = 5, NO_ANSWER = 0xff;

const firmware = buildFirmware("nano-for-hub");
const harness = buildHarness();
let imageSize = firmware.length;
while (firmware[imageSize - 1] === 0xff) imageSize--;
const image = firmware.subarray(0, imageSize);
const two = (v) => [v & 0xff, v >> 8];

function ready(program = firmware) {
  const nano = new Nano(program);
  const hub = new Hub(harness, nano, image);
  assert.equal(hub.keep(200), "ready");
  return { nano, hub };
}

test("hub off: nothing is sent; hub on: ready; off again", () => {
  const nano = new Nano(firmware);
  const hub = new Hub(harness, nano, image);
  assert.equal(hub.keep(300, false), "hub off");
  assert.equal(hub.log.length, 0);
  const start = nano.us;
  while (hub.keep(5) !== "ready") assert.ok(nano.us - start < 200000, "ready within 0.2 s");
  assert.ok(hub.connected);
  const count = hub.log.length;
  assert.equal(hub.keep(300, false), "hub off");
  assert.equal(hub.log.length, count);
  assert.equal(hub.connected, false);
  assert.equal(hub.keep(300), "ready");
});

test("every command reaches the Nano and its answer comes back", () => {
  const { nano, hub } = ready();
  const sensor = new DistanceSensor(nano, 1, 432);
  assert.equal(hub.run(PORT_SETUP, 1, DISTANCE).answer, 0);
  for (const port of [2, 3, 4, 5]) assert.equal(hub.run(PORT_SETUP, port, PINS).answer, 0);
  hub.run(PIN_MODE, 2, ANALOG);
  hub.run(PIN_MODE, 9, OUTPUT);
  hub.run(PIN_WRITE, 9, 1);
  nano.adc.channelValues[3] = 2.5;
  nano.adc.channelValues[7] = 1.8;
  nano.adc.channelValues[6] = 3.8;
  hub.keep(400);
  assert.ok(nano.isHigh("PORT5_B"));
  const d = hub.run(PORT_READ, 1);
  assert.ok(Math.abs((d.value & 0xffff) - 432) <= 3, `distance ${d.value & 0xffff}`);
  assert.equal(hub.run(NEW_VALUES).value & 1, 1);
  assert.equal(hub.run(NEW_VALUES).value, 0, "taken once");
  const cells = hub.run(BATTERY).value;
  assert.ok(Math.abs((cells & 0xffff) - 3600) < 15 && Math.abs((cells >>> 16) - 4000) < 15);
  const pins = hub.run(PINS_READ, 1).value;
  assert.ok(Math.abs((pins >>> 16) - 512) <= 1, "analog on port 2");
  assert.equal(pins & 0x200, 0x200, "PORT5_B reads on");
  assert.equal(hub.run(PIN_WRITE, 2, 1).answer, 3, "not possible: analog pin");
  assert.equal(hub.run(PIN_MODE, 10, OUTPUT).answer, 2, "wrong pin");
  const pulses = nano.record("PORT4_A");
  hub.run(PIN_MODE, 6, OUTPUT);
  hub.run(PULSE_SEND, 6, 1, ...two(200));
  nano.ms(2);
  assert.ok(Math.abs(pulses[0].length - 200) < 25);
  assert.equal(hub.run(PULSE_MEASURE, 7, 1, 10).answer, 3, "pin is not an input");
  hub.run(PIN_MODE, 7, 1);
  hub.run(PULSE_MEASURE, 7, 1, 10);
  nano.after(1000, () => nano.set("PORT4_B", true));
  nano.after(2500, () => nano.set("PORT4_B", false));
  assert.equal(hub.run(PULSE_RESULT).value, 0xffffffff, "not ready yet");
  nano.ms(5);
  assert.ok(Math.abs(hub.run(PULSE_RESULT).value - 1500) < 16);
  assert.equal(sensor.mm, 432);
});

test("noise on the wires: messages are repeated, and nothing runs twice", () => {
  const { nano, hub } = ready();
  hub.run(PORT_SETUP, 1, PINS);
  hub.run(PIN_MODE, 0, OUTPUT);
  const pulses = nano.record("PORT1_A");
  // Every way to damage the first three tries, on the way there or back.
  const kinds = [null, "write", "read"];
  let runs = 0;
  for (const a of kinds) for (const b of kinds) for (const c of kinds) {
    const plan = [a, b, c, null];
    let at = -1;
    hub.noise = (way) => {
      if (way === "write") at++;
      return plan[at] === way;
    };
    assert.equal(hub.run(PULSE_SEND, 0, 1, ...two(100)).answer, 0, plan.join());
    hub.noise = () => null;
    nano.ms(2);
    assert.equal(pulses.length, ++runs, `${plan.join()}: exactly one pulse`);
  }
  hub.noise = (way) => way === "read";
  assert.equal(hub.run(PIN_WRITE, 0, 1).answer, NO_ANSWER, "gives up after 4 tries");
});

test("the Nano restarts by itself: everything is set up again", () => {
  const { nano, hub } = ready();
  let servo = [];
  nano.wired = () => (servo = nano.record("SERVO1"));
  hub.run(PORT_SETUP, 1, PINS);
  hub.run(PORT_SETUP, 5, PINS);
  hub.run(PIN_MODE, 0, OUTPUT);
  hub.run(PIN_WRITE, 0, 1);
  hub.run(PIN_MODE, 1, PWM);
  hub.run(PIN_PWM, 1, 255);
  hub.run(PIN_MODE, 8, 2);
  hub.run(SERVO, 0, ...two(1700), 0, 0);
  hub.keep(100);
  nano.hold(true);
  nano.run(100);
  nano.hold(false);
  assert.ok(nano.isOff("PORT1_A"));
  assert.equal(hub.keep(200), "ready");
  nano.ms(10);
  assert.ok(nano.isHigh("PORT1_A") && nano.isHigh("PORT1_B"));
  assert.ok(Math.abs(servo.at(-1).length - 1700) < 5);
  // After "stop" nothing comes back by itself.
  hub.run(STOP);
  nano.hold(true);
  nano.run(100);
  nano.hold(false);
  assert.equal(hub.keep(200), "ready");
  assert.ok(nano.isOff("PORT1_A") && servo.length === 0);
});

test("the Nano hangs: the hub restarts it", () => {
  const { nano, hub } = ready();
  const restarts = hub.restarts;
  nano.cpu.data[0xbc] = 0; // its I2C part stops answering
  assert.equal(hub.keep(600), "ready");
  assert.equal(hub.restarts, restarts + 1);
});

test("a new, empty Nano: silent, then updated, then ready", () => {
  const nano = new Nano(new Uint8Array(32768).fill(0xff));
  const hub = new Hub(harness, nano, image);
  assert.equal(hub.keep(2500), "silent");
  const start = nano.us;
  assert.equal(hub.run(UPDATE, ...two(image.length)).answer, 0);
  console.log(`  update of ${image.length} bytes: ${((nano.us - start) / 1e6).toFixed(1)} s`);
  assert.equal(hub.percent, 100);
  assert.deepEqual(nano.flash.subarray(0, image.length), image);
  hub.run(START_AGAIN);
  assert.equal(hub.keep(300), "ready");
});

test("an older Nano firmware needs the update", () => {
  // The same firmware with another version number: find 0,1,0 by asking an altered copy.
  const old = firmware.slice();
  const nano = new Nano(old);
  const read = nano.read.bind(nano);
  nano.read = (address, count) => {
    const got = read(address, count);
    if (got && count === 9 && got[1] === 0) {
      got[6] = 9;
      let crc = 0xff;
      for (const b of got.slice(0, 8)) {
        crc ^= b;
        for (let i = 0; i < 8; i++) crc = crc & 0x80 ? ((crc << 1) ^ 7) & 0xff : (crc << 1) & 0xff;
      }
      got[8] = crc;
    }
    return got;
  };
  const hub = new Hub(harness, nano, image);
  assert.equal(hub.keep(300), "needs update");
});

test("update problems are reported, and a broken update can be done again", () => {
  const { nano, hub } = ready();
  nano.noIsp = true;
  assert.equal(hub.run(UPDATE, ...two(image.length)).answer, 1, "no chip");
  nano.noIsp = false;
  nano.signature = [0x1e, 0x95, 0x16];
  assert.equal(hub.run(UPDATE, ...two(image.length)).answer, 2, "wrong chip");
  nano.signature = undefined;
  assert.deepEqual(nano.flash.subarray(0, image.length), image, "nothing was erased");
  nano.badFlash = true;
  assert.equal(hub.run(UPDATE, ...two(image.length)).answer, 4, "reading back finds the mistake");
  nano.badFlash = false;
  assert.equal(hub.run(UPDATE, ...two(image.length)).answer, 0);
  hub.run(START_AGAIN);
  assert.equal(hub.keep(300), "ready");
});
