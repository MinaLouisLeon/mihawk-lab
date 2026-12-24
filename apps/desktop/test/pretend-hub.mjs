// A pretend USB cable to the real hub code, compiled for this computer (firmware/tests/robot/robot.cpp).
// A restart of the hub is a restart of that program, with the same card.
// Set MIHAWK_ROBOT to use a program that is already built.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { buildRobot } from "../../../firmware/tests/pc-build.mjs";

let exe;
export function robotProgram() {
  return (exe ??= process.env.MIHAWK_ROBOT || buildRobot("app"));
}

export async function pretendHub() {
  const card = mkdtempSync(join(tmpdir(), "mihawk-app-"));
  let child, lines, chain = Promise.resolve();
  let onData = () => {}, onClose = () => {};
  const timers = new Set();

  const hub = {
    card,
    baud: 115200, // the hub's side of the cable
    appBaud: 115200,
    cable: true,
    deaf: false, // a program without the library runs: nothing answers until a restart
    pieces: 0, // at a time: 0 = all
    sent: [], // messages from the app that arrived
    speeds: [], // the app's speed changes
    restarts: 0,
    onSend: undefined, // (message) => "drop" | a reply to give instead
    onReply: undefined, // (reply) => "drop" | a changed reply
    onTheWay: 0,
    mostOnTheWay: 0,
    inRange: true,
    btDown: undefined, // closes the Bluetooth link there is
  };

  const cmd = (text) =>
    (chain = chain.then(async () => {
      if (!child) return [];
      child.stdin.write(`${text}\n`);
      const out = [];
      for (;;) {
        const { value, done } = await lines.next();
        assert.ok(!done, `the hub code crashed at: ${text.slice(0, 200)}`);
        if (value === "=") return out;
        out.push(value);
      }
    }));

  const toApp = (bytes) => {
    const size = hub.pieces || bytes.length;
    for (let at = 0; at < bytes.length; at += size) {
      const part = bytes.subarray(at, at + size);
      setImmediate(() => hub.cable && onData(part));
    }
  };

  let btData = () => {};
  const toBluetooth = (json) => {
    const bytes = Buffer.from(`\x1e${json}\n`);
    const size = hub.pieces || bytes.length;
    const listener = btData;
    for (let at = 0; at < bytes.length; at += size) {
      const part = bytes.subarray(at, at + size);
      setImmediate(() => listener(part));
    }
  };

  const answer = (reply) => toApp(Buffer.from(`\x1e${JSON.stringify(reply)}\n`));

  const deliver = (out) => {
    for (const line of out) {
      const speed = line.match(/^usb (\d+)$/);
      if (speed) hub.baud = Number(speed[1]);
      if (line.startsWith("<< ")) toBluetooth(line.slice(3));
      if (line.startsWith("0< ")) hub.toPhone?.(line.slice(3)); // the first Wi-Fi link
      // The hub gives its last message a moment before it ends the link.
      if (line === "hang up") {
        const down = hub.btDown;
        setTimeout(() => down?.(), 20);
      }
      if (!line.startsWith("< ")) continue;
      let reply = JSON.parse(line.slice(2));
      if (!reply.event && reply.id !== undefined && hub.asked.delete(reply.id)) hub.onTheWay--;
      const changed = hub.onReply?.(reply);
      if (changed === "drop" || hub.baud !== hub.appBaud) continue; // at the wrong speed nothing arrives
      answer(changed ?? reply);
    }
    return out;
  };
  hub.asked = new Set();

  const syncPictures = () => cmd(`pictures ${existsSync(join(card, "system", "pictures.bin")) ? 1 : 0}`);

  const start = async () => {
    child = spawn(robotProgram(), { stdio: ["pipe", "pipe", "inherit"] });
    lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
    await cmd(`card ${card}`);
    await cmd("recover");
    await syncPictures();
  };
  const stop = async () => {
    await chain;
    const old = child;
    child = undefined;
    if (!old || old.exitCode !== null) return;
    await new Promise((done) => {
      old.once("exit", done);
      old.kill();
    });
  };

  hub.cmd = async (text) => deliver(await cmd(text));
  hub.advance = (ms) => hub.cmd(`run ${ms}`);
  hub.text = (words) => toApp(Buffer.from(words));
  hub.has = (path) => existsSync(join(card, path));
  hub.read = (path) => readFileSync(join(card, path));
  hub.put = (path, data) => {
    mkdirSync(dirname(join(card, path)), { recursive: true });
    writeFileSync(join(card, path), data);
  };
  hub.unplug = () => {
    hub.cable = false;
    onClose();
  };
  hub.close = async () => {
    timers.forEach(clearTimeout);
    await stop();
    rmSync(card, { recursive: true, force: true });
  };

  hub.open = async () => {
    hub.cable = true;
    hub.appBaud = 115200;
    return {
      write: async (bytes) => {
        const text = Buffer.from(bytes).toString("utf8");
        assert.ok(text.startsWith("\x1e") && text.endsWith("\n"), "not framed");
        if (!hub.cable || hub.appBaud !== hub.baud || hub.deaf) return;
        const message = JSON.parse(text.slice(1, -1));
        hub.sent.push(message);
        const instead = hub.onSend?.(message);
        if (instead === "drop") return;
        if (instead) return answer({ id: message.id, ...instead });
        if (message.do === "file.write") {
          hub.asked.add(message.id);
          hub.mostOnTheWay = Math.max(hub.mostOnTheWay, ++hub.onTheWay);
        }
        void hub.cmd(`app ${text.slice(1, -1)}`);
        // The card's task works a moment later, so that two pieces can wait for it.
        const timer = setTimeout(async () => {
          timers.delete(timer);
          await hub.cmd("work");
          await syncPictures();
        }, 3);
        timers.add(timer);
      },
      onData: (listener) => (onData = listener),
      onClose: (listener) => (onClose = listener),
      setSpeed: async (baud) => {
        hub.appBaud = baud;
        hub.speeds.push(baud);
      },
      reset: async () => {
        hub.restarts++;
        await stop();
        hub.baud = 115200;
        hub.deaf = false;
        hub.asked.clear();
        hub.onTheWay = 0;
        await start();
        hub.text("Mihawk hub 0.0.0\r\n");
      },
      close: async () => {},
    };
  };

  // What arrives over Wi-Fi, one message at a time.
  hub.fromPhone = (json) => {
    hub.sent.push(JSON.parse(json));
    void hub.cmd(`phone 0 ${json}`);
    const timer = setTimeout(async () => {
      timers.delete(timer);
      await hub.cmd("work");
    }, 3);
    timers.add(timer);
  };

  hub.radio = {
    find: async () => "Mihawk-4F2A",
    stop: () => {},
    open: async () => {
      if (!hub.inRange) throw new Error("not in range");
      let up = true;
      let closed = () => {};
      const down = async () => {
        if (!up) return;
        up = false;
        closed();
        await hub.cmd("down");
      };
      btData = () => {};
      await hub.cmd("up");
      hub.btDown = down;
      return {
        write: async (bytes) => {
          if (!up) throw new Error("no link");
          const message = JSON.parse(Buffer.from(bytes).toString("utf8").slice(1, -1));
          hub.sent.push(message);
          void hub.cmd(`bt ${JSON.stringify(message)}`);
        },
        onData: (listener) => (btData = listener),
        onClose: (listener) => (closed = listener),
        close: down,
      };
    },
  };

  await start();
  return hub;
}
