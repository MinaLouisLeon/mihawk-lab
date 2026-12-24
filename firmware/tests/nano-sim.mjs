// A simulated Nano (avr8js) that runs the real compiled firmware, with a simulated hub on its I2C wires.
import avr8js from "avr8js";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const { CPU, avrInstruction, AVRIOPort, AVRTimer, AVRADC, AVRWatchdog, adcConfig, PinState } = avr8js;
const { portBConfig, portCConfig, portDConfig, timer0Config, timer1Config, timer2Config, watchdogConfig } = avr8js;

const root = resolve(import.meta.dirname, "..", "..");
const CYCLES_PER_US = 16;
const BYTE_US = 90; // 9 bits at 100 kHz

export function buildFirmware() {
  const platform = `${process.platform}-${process.arch}`;
  const sources = join(root, "downloaded-sources");
  const cli = join(sources, "compiler", platform, "arduino-cli", process.platform === "win32" ? "arduino-cli.exe" : "arduino-cli");
  if (!existsSync(cli)) throw new Error("No compiler files. Run: pnpm bundle:tools");
  const out = join(root, "firmware", "tests", "build", "nano");
  const args = ["--config-file", join(sources, `arduino-cli-${platform}.yaml`), "compile", "--fqbn", "arduino:avr:nano"];
  args.push("--libraries", join(root, "firmware", "libraries"), "--output-dir", out, join(root, "firmware", "atmega"));
  execFileSync(cli, args, { stdio: "pipe" });
  const program = new Uint8Array(32768).fill(0xff); // empty flash, no bootloader
  for (const line of readFileSync(join(out, "atmega.ino.hex"), "utf8").split(/\r?\n/)) {
    if (!line.startsWith(":") || line.slice(7, 9) !== "00") continue;
    program.set(Buffer.from(line.slice(9, 9 + parseInt(line.slice(1, 3), 16) * 2), "hex"), parseInt(line.slice(3, 7), 16));
  }
  return program;
}

export function crc8(bytes) {
  let crc = 0xff;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
  }
  return crc;
}

// Chip pin of each port pin and helper pin, from hardware/carrier/single-layer-v2/pin-map.md.
export const PLACES = {
  PORT1_A: ["C", 1], PORT1_B: ["D", 2], PORT2_A: ["C", 3], PORT2_B: ["D", 3], PORT3_A: ["C", 2], PORT3_B: ["D", 5],
  PORT4_A: ["C", 0], PORT4_B: ["D", 6], PORT5_A: ["B", 1], PORT5_B: ["B", 2],
  SERVO1: ["D", 4], SERVO2: ["D", 7], EVENT: ["B", 0], MOSI: ["B", 3], MISO: ["B", 4], SCK: ["B", 5],
};
export const PIN_NAMES = Object.keys(PLACES).slice(0, 10);

const TWSR = 0xb9, TWAR = 0xba, TWDR = 0xbb, TWCR = 0xbc;

export class Nano {
  constructor(program, { restartFlags = 0x01 } = {}) {
    const cpu = (this.cpu = new CPU(new Uint16Array(program.buffer.slice(0)), 2048));
    cpu.data[0x54] = restartFlags;
    this.ports = { B: new AVRIOPort(cpu, portBConfig), C: new AVRIOPort(cpu, portCConfig), D: new AVRIOPort(cpu, portDConfig) };
    // avr8js reads PCICR only when a pin changes. The real chip also holds back a waiting pin-change
    // interrupt while its bit in PCICR is 0, and starts it when the bit is 1 again.
    cpu.writeHooks[0x68] = (value) => {
      cpu.data[0x68] = value;
      for (const port of Object.values(this.ports)) cpu.updateInterruptEnable(port.PCINT, value);
      return true;
    };
    this.timers = [timer0Config, timer1Config, timer2Config].map((c) => new AVRTimer(cpu, c));
    this.adc = new AVRADC(cpu, adcConfig);
    this.adc.channelValues.fill(0);
    this.watchdog = new AVRWatchdog(cpu, watchdogConfig, { frequency: 16e6 });
    this.sequence = 0;
    this.setupI2c();
  }

  // ---- Time ----
  get us() { return this.cpu.cycles / CYCLES_PER_US; }
  run(us) {
    const end = this.cpu.cycles + us * CYCLES_PER_US;
    while (this.cpu.cycles < end) this.step();
  }
  ms(ms) { this.run(ms * 1000); }
  step() {
    avrInstruction(this.cpu);
    this.cpu.tick();
  }
  after(us, callback) { this.cpu.addClockEvent(callback, Math.round(us * CYCLES_PER_US)); }

  // ---- Pins ----
  set(name, high) {
    const [port, bit] = PLACES[name];
    this.ports[port].setPin(bit, high);
  }
  state(name) {
    const [port, bit] = PLACES[name];
    return this.ports[port].pinState(bit);
  }
  isHigh(name) { return this.state(name) === PinState.High; }
  isLow(name) { return this.state(name) === PinState.Low; }
  isOff(name) { return this.state(name) === PinState.Input; }
  get event() { return this.isLow("EVENT"); }

  // Calls back with (high, time in us) each time an output pin changes.
  onChange(name, callback) {
    const [port] = PLACES[name];
    let last = this.isHigh(name);
    this.ports[port].addListener(() => {
      const high = this.isHigh(name);
      if (high !== last) callback((last = high), this.us);
    });
  }
  // Notes the high pulses of an output pin: { start, length } in us.
  record(name) {
    const pulses = [];
    let start = null;
    this.onChange(name, (high, time) => {
      if (high) start = time;
      else if (start !== null) pulses.push({ start, length: time - start });
    });
    return pulses;
  }

  // ---- I2C: the Nano's side of the chip hardware ----
  setupI2c() {
    const { cpu } = this;
    this.flag = false;
    const irq = { address: 0x30, flagRegister: TWCR, flagMask: 0x80, enableRegister: TWCR, enableMask: 0x01, constant: true };
    this.updateI2c = () => {
      cpu.data[TWCR] = (cpu.data[TWCR] & 0x7f) | (this.flag ? 0x80 : 0);
      if (this.flag && cpu.data[TWCR] & 0x01) cpu.queueInterrupt(irq);
      else cpu.clearInterrupt(irq, false);
    };
    cpu.writeHooks[TWCR] = (value) => {
      if (value & 0x80 || !(value & 0x04)) this.flag = false;
      cpu.data[TWCR] = value & ~0x10; // a stop after a bus error clears itself
      this.updateI2c();
      return true;
    };
  }
  raise(status, data) {
    if (data !== undefined) this.cpu.data[TWDR] = data;
    this.cpu.data[TWSR] = status;
    this.flag = true;
    this.updateI2c();
  }
  // The chip holds the clock wire while it is busy with a byte.
  waitForClock() {
    const start = this.us;
    while (this.flag) {
      this.step();
      if (this.us - start > 20000) throw new Error("the Nano held the clock wire for more than 20 ms");
    }
    this.longestHold = Math.max(this.longestHold ?? 0, this.us - start);
  }
  address(address, read) {
    this.run(BYTE_US);
    const control = this.cpu.data[TWCR];
    // Not listening, still busy with the last message, or another address: nobody answers.
    if ((control & 0x44) !== 0x44 || this.flag || this.cpu.data[TWAR] >> 1 !== address) return false;
    this.raise(read ? 0xa8 : 0x60);
    return true;
  }
  write(address, bytes) {
    if (!this.address(address, false)) return false;
    for (const b of bytes) {
      this.waitForClock();
      this.run(BYTE_US);
      this.raise(0x80, b);
    }
    this.waitForClock();
    this.run(10);
    this.raise(0xa0); // stop
    return true;
  }
  read(address, count) {
    if (!this.address(address, true)) return null;
    const bytes = [];
    for (let i = 0; i < count; i++) {
      this.waitForClock();
      bytes.push(this.cpu.data[TWDR]);
      this.run(BYTE_US);
      this.raise(i < count - 1 ? 0xb8 : 0xc0);
    }
    this.waitForClock();
    return bytes;
  }

  // ---- The hub's side ----
  message(command, ...values) {
    this.sequence = (this.sequence + 1) & 0xff;
    const bytes = [command, this.sequence, ...values];
    return [...bytes, crc8(bytes)];
  }
  exchange(bytes, answerValues = 0) {
    if (!this.write(0x2d, bytes)) return null;
    this.run(20);
    const answer = this.read(0x2d, answerValues + 3);
    if (!answer) return null;
    if (crc8(answer.slice(0, -1)) !== answer.at(-1)) throw new Error(`damaged answer: ${answer}`);
    if (answer[0] !== bytes[1]) throw new Error(`wrong sequence number: ${answer}`);
    return { result: answer[1], values: answer.slice(2, -1) };
  }
  // Sends a command that must work, and gives its answer values.
  ask(command, values = [], answerValues = 0) {
    const answer = this.exchange(this.message(command, ...values), answerValues);
    if (!answer) throw new Error("no answer from the Nano");
    if (answer.result !== 0) throw new Error(`command 0x${command.toString(16)} gave result ${answer.result}`);
    return answer.values;
  }
  result(command, ...values) { return this.exchange(this.message(command, ...values)).result; }
  status() {
    const v = this.ask(0x02, [], 5);
    return { flags: v[0], pins: v[1] | (v[2] << 8), values: v[3], problems: v[4] };
  }
  // Runs for a while as the real hub does: reading STATUS at least every 0.5 s.
  live(ms, callback) {
    const end = this.us + ms * 1000;
    while (this.us < end) {
      this.run(Math.min(200000, Math.max(1, end - this.us)));
      const s = this.status();
      callback?.(s);
    }
  }
}

// An HC-SR04 on a port. Change `mm` at any time; null = nothing in range.
export class DistanceSensor {
  constructor(nano, port, mm) {
    this.mm = mm;
    this.pings = [];
    const echo = `PORT${port}_B`;
    nano.set(echo, false);
    let start = 0;
    nano.onChange(`PORT${port}_A`, (high, time) => {
      if (high) return (start = time);
      if (time - start < 10 || this.unplugged) return;
      const length = this.mm === null ? 38000 : (this.mm * 2) / 0.343;
      this.pings.push({ start: time, end: time + 450 + length });
      nano.after(450, () => {
        nano.set(echo, true);
        nano.after(length, () => nano.set(echo, false));
      });
    });
  }
}
