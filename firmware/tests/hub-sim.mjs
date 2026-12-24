// The hub's Nano code on one simulated chip, talking to the simulated Nano on another.
// The hub chip only thinks; its wires and its clock are played here.
import avr8js from "avr8js";
import { buildSketch, crc8, Nano } from "./nano-sim.mjs";

const { CPU, avrInstruction } = avr8js;
export const buildHarness = () => buildSketch("firmware/tests/hub-harness", "hub-harness").flash;
export const STATES = ["hub off", "starting", "ready", "needs update", "silent"];

const CALLS = [, "write", "read", "time", "connect", "disconnect", "restart", "event", "hold", "transfer", "wait", "image", "progress", "next", "result"];

export class Hub {
  constructor(harness, nano, image = new Uint8Array()) {
    this.nano = nano;
    this.image = image;
    this.log = [];
    this.noise = () => null; // may give "write" or "read" to damage that message
    this.cpu = new CPU(new Uint16Array(harness.buffer.slice(0)), 2048);
    this.cpu.writeHooks[0xd0] = (value) => {
      this.call(CALLS[value]);
      return true;
    };
    while (!this.waiting) this.step();
  }
  step() {
    avrInstruction(this.cpu);
    this.cpu.tick();
  }
  get base() { return this.cpu.data[0xd2] | (this.cpu.data[0xd3] << 8); }
  get value() { return this.cpu.dataView.getUint32(this.base + 2, true); }
  set value(v) { this.cpu.dataView.setUint32(this.base + 2, v, true); }
  bytes(length) { return Array.from(this.cpu.data.subarray(this.base + 6, this.base + 6 + length)); }

  call(what) {
    const { nano, cpu, base } = this;
    const length = cpu.data[base];
    nano.run(5); // the hub's own time
    if (what === "write") {
      const sent = this.bytes(length);
      if (crc8(sent.slice(0, -1)) !== sent.at(-1)) throw new Error("the hub sent a wrong check byte");
      this.log.push(sent);
      if (this.noise("write", sent)) sent[1] ^= 0x04;
      cpu.data[base + 1] = nano.write(0x2d, sent) ? 1 : 0;
      nano.run(20);
    } else if (what === "read") {
      const got = nano.read(0x2d, length);
      cpu.data[base + 1] = got ? 1 : 0;
      if (got && this.noise("read", got)) got[1] ^= 0x04;
      if (got) cpu.data.set(got, base + 6);
    } else if (what === "time") this.value = Math.floor(nano.us / 1000) >>> 0;
    else if (what === "connect") this.connected = true;
    else if (what === "disconnect") this.connected = false;
    else if (what === "restart") {
      this.restarts = (this.restarts ?? 0) + 1;
      nano.hold(true);
      nano.run(100);
      nano.hold(false);
    } else if (what === "event") this.value = nano.event ? 1 : 0;
    else if (what === "hold") nano.hold(this.value === 1);
    else if (what === "transfer") cpu.data.set(nano.transfer(this.bytes(4)), base + 6);
    else if (what === "wait") nano.ms(this.value);
    else if (what === "image") this.value = this.image[this.value];
    else if (what === "progress") this.percent = this.value;
    else if (what === "next") {
      this.waiting = !this.order;
      if (this.order) cpu.data.set([...this.order, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 8), base + 6);
      else cpu.data[base + 6] = 0;
      this.order = null;
    } else if (what === "result") this.done = { answer: cpu.data[base + 1], locks: length, value: this.value };
  }
  run(...order) {
    this.order = order;
    while (this.order) this.step();
    this.done = null;
    while (!this.done) this.step();
    if (this.done.locks) throw new Error("the hub left its lock on");
    return this.done;
  }
  // Runs the keeper every 5 ms, as the hub's background task does.
  keep(ms, hubOn = true) {
    const end = this.nano.us + ms * 1000;
    let state;
    while (this.nano.us < end) {
      state = STATES[this.run(1, hubOn ? 1 : 0).value];
      this.nano.ms(5);
    }
    return state;
  }
}
