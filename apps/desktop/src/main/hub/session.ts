// The app's one connection to a hub, over USB, Bluetooth or Wi-Fi: opening it, getting the hub into
// the Launcher, and the jobs on the card.
import { EventEmitter } from "node:events";
import { PROTOCOL, type Done, type HubEvent, type HubState, type HubUpdate, type PicturesStatus, type PortInfo, type ProgramToSave, type Via } from "../../shared/hub";
import { HubClient, TIMING, type Reply, type Timing } from "./client";
import { errorCode, HubError } from "./errors";
import * as files from "./files";
import { framed, type MessageLink } from "./link";
import type { BluetoothRadio } from "./radio";
import { FAST, SLOW, type UsbLink } from "./usb";
import { compareVersions } from "./version";
import type { WifiLink } from "./wifi";

export interface SessionOptions {
  open(path: string): Promise<UsbLink>;
  list(): Promise<PortInfo[]>;
  computerName(): string; // shown on the hub
  bluetooth?: BluetoothRadio;
  wifi?(): Promise<WifiLink>;
  keys?: { key(hub: string): string | undefined; setKey(hub: string, key: string): void };
  pictures(): Promise<Uint8Array | null>; // the app's copy of card-pictures.bin
  languages?(): Promise<Record<string, Uint8Array>>; // the app's copies of the hub's words, by language
  firmwareVersion(): Promise<string | null>; // of the app's hub firmware, from hub-version.json
  writeFirmware?(port: string, onProgress?: (fraction: number) => void): Promise<void>;
  timing?: Partial<Timing>;
  sleep?: (ms: number) => Promise<unknown>;
}

// A file that failed this way at 921,600 is tried once more at 115,200.
const LINE_ERRORS = ["timeout", "bad-value", "failed"];
const FACE_TRIES = 5;

// Also gives up when the learner disconnects. A link that opens too late is closed.
function within<T extends { close(): Promise<void> }>(opening: Promise<T>, ms: number, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    let over = false;
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      over = true;
    };
    const stop = () => {
      finish();
      reject(new HubError("lost"));
    };
    const timer = setTimeout(stop, ms);
    signal.addEventListener("abort", stop);
    opening.then(
      (link) => {
        if (over) return void link.close().catch(() => {});
        finish();
        resolve(link);
      },
      (error) => (finish(), reject(error)),
    );
  });
}

export class HubSession extends EventEmitter<{ state: [HubState]; event: [HubEvent]; text: [string] }> {
  private usb: UsbLink | undefined;
  private via: Via | undefined;
  private closeLink: (() => Promise<void>) | undefined;
  private trying: AbortController | undefined; // a connection that is being made, or made again
  private reconnecting = false;
  private client: HubClient | undefined;
  private path: string | undefined;
  private reason: HubState["reason"];
  private pictures: PicturesStatus | undefined;
  private update: HubUpdate | undefined;
  private speed = SLOW;
  private switching: Promise<unknown> = Promise.resolve();
  private jobs: Promise<unknown> = Promise.resolve();
  /** The app must not close now: the hub would be left half written. */
  writing = false;
  private saving = new Set<AbortController>();
  private timing: Timing;
  private sleep: (ms: number) => Promise<unknown>;

  constructor(private options: SessionOptions) {
    super();
    this.timing = { ...TIMING, ...options.timing };
    this.sleep = options.sleep ?? ((ms) => new Promise((done) => setTimeout(done, ms)));
  }

  state(): HubState {
    return {
      status: this.reconnecting ? "reconnecting" : (this.client?.status ?? "closed"),
      via: this.via,
      path: this.path,
      hub: this.client?.info,
      reason: this.reason,
      pictures: this.pictures,
      update: this.update,
    };
  }

  listPorts(): Promise<PortInfo[]> {
    return this.options.list();
  }

  /** Opens the port without restarting the hub, so a running program goes on. */
  connect(path: string): Promise<HubState> {
    this.stopTrying();
    return this.job(() => this.connectUsb(path));
  }

  private async connectUsb(path: string, waitMs?: number): Promise<HubState> {
    await this.end();
    const usb = await this.options.open(path);
    this.usb = usb;
    this.speed = SLOW;
    this.attach("usb", framed(usb), path, () => usb.close());
    await this.greet(waitMs);
    await this.checkPicturesAfterHello();
    return this.state();
  }

  /** Puts the app's own firmware on the hub, then connects to it: "Restore hub" and hub updates. */
  writeFirmware(path: string, onProgress?: (fraction: number) => void): Promise<HubState> {
    this.cancelSave();
    this.stopTrying();
    return this.job(async () => {
      await this.end(); // esptool needs the port
      if (!this.options.writeFirmware) throw new HubError("failed");
      this.writing = true;
      try {
        await this.options.writeFirmware(path, onProgress);
      } finally {
        this.writing = false;
      }
      // First the hub updates its Nano, and answers after that (D-028).
      return this.connectUsb(path, this.timing.updateMs);
    });
  }

  /** The learner chooses a hub. A new one asks "Connect?" (D-028 points 32-37). */
  connectBluetooth(): Promise<HubState> {
    this.stopTrying();
    const trying = (this.trying = new AbortController());
    return this.job(async () => {
      await this.end();
      const radio = this.options.bluetooth;
      if (!radio) throw new HubError("no-bluetooth");
      if (trying.signal.aborted) throw new HubError("cancelled");
      const name = await radio.find();
      const link = await radio.open();
      const client = this.attach("bluetooth", framed(link), name, () => link.close());
      try {
        if (trying.signal.aborted) throw new HubError("cancelled");
        if (!(await this.greet())) throw new HubError("no-answer");
        if (client.status === "idle" && client.info?.paired === false) {
          const key = await client.pair(this.options.computerName(), trying.signal);
          if (key) this.options.keys?.setKey(name, key);
        }
      } catch (error) {
        await this.end();
        throw error;
      }
      return this.state();
    });
  }

  /** The computer is already on the hub's network (D-029 point 11). */
  connectWifi(): Promise<HubState> {
    this.stopTrying();
    return this.job(async () => {
      await this.end();
      if (!this.options.wifi) throw new HubError("wifi-failed");
      const link = await this.options.wifi();
      this.attach("wifi", link, undefined, () => link.close());
      try {
        if (!(await this.greet())) throw new HubError("no-answer");
      } catch (error) {
        await this.end();
        throw error;
      }
      return this.state();
    });
  }

  disconnect(): Promise<void> {
    this.cancelSave();
    this.stopTrying();
    return this.job(() => this.end());
  }

  // What waits for a learner or for a link ends now, not after its turn.
  private stopTrying(): void {
    this.trying?.abort();
    this.options.bluetooth?.stop();
    if (this.reconnecting) {
      this.reconnecting = false;
      this.changed();
    }
  }

  private attach(via: Via, link: MessageLink, path: string | undefined, close: () => Promise<void>): HubClient {
    const client = new HubClient(link, this.timing);
    this.client = client;
    this.via = via;
    this.path = path;
    this.closeLink = close;
    this.reason = this.pictures = this.update = undefined;
    let was = client.status;
    client.on("status", (status, reason) => {
      const before = was;
      was = status;
      if (this.client !== client) return;
      // A link that closes after the hub ended the connection keeps the hub's reason.
      if (status !== "closed") this.reason = reason;
      else if (before !== "idle") this.reason = reason;
      else this.reason ??= reason;
      if (status === "closed") {
        void close().catch(() => {});
        // Only a link that was lost, never one the hub or the learner ended (D-028 point 38).
        if (via === "bluetooth" && reason === "lost" && (before === "connected" || before === "silent")) this.reconnect(path!);
      }
      this.changed();
    });
    client.on("event", (event) => {
      this.emit("event", event);
      // The hub's switch (D-009): the state has it too.
      if (event.event !== "power" || !client.info) return;
      client.info = { ...client.info, hubOn: event.hubOn === true };
      this.changed();
    });
    client.on("text", (text) => this.emit("text", text));
    this.changed();
    return client;
  }

  // Tries for 30 seconds, without asking the hub's "Connect?" again. Blocks don't restart.
  private reconnect(name: string): void {
    const trying = (this.trying = new AbortController());
    this.reconnecting = true;
    void this.job(async () => {
      const radio = this.options.bluetooth!;
      const until = Date.now() + this.timing.reconnectMs;
      while (!trying.signal.aborted && Date.now() < until) {
        try {
          const link = await within(radio.open(), until - Date.now(), trying.signal);
          const client = this.attach("bluetooth", framed(link), name, () => link.close());
          try {
            await client.hello(this.options.computerName(), { key: this.options.keys?.key(name), timeoutMs: this.timing.helloMs });
          } catch (error) {
            client.close("lost");
            throw error;
          }
          if (trying.signal.aborted || client.status !== "connected") {
            this.reconnecting = false;
            await this.end(); // the hub forgot this computer: the learner connects again
          } else await this.compare(client);
          break;
        } catch {
          await new Promise((done) => setTimeout(done, this.timing.retryMs));
        }
      }
      if (this.trying === trying) this.reconnecting = false;
      this.changed();
    });
  }

  cancelSave(): void {
    for (const controller of this.saving) controller.abort();
  }

  /** Leaves the running program and connects again. */
  restart(): Promise<HubState> {
    return this.job(async () => {
      if (this.via === "usb") await this.restartHub();
      else await this.open().request("launcher", {}, this.timing.cardMs);
      await this.checkPicturesAfterHello();
      return this.state();
    });
  }

  async request(message: string, values: object = {}): Promise<Reply> {
    const client = this.open();
    for (let tries = 0; ; tries++) {
      try {
        await this.switching;
        return await client.request(message, values);
      } catch (error) {
        // The card has no pictures yet: send them and ask again. The hub needs a moment to see them.
        // Not over Bluetooth, where files don't work.
        if (message !== "face.show" || this.via === "bluetooth" || errorCode(error) !== "not-found" || tries >= FACE_TRIES) throw error;
        if (!tries) await this.job(() => this.checkPictures());
        else await this.sleep(200);
      }
    }
  }

  async perform(message: string, values: object = {}): Promise<Done> {
    await this.switching;
    return this.open().perform(message, values);
  }

  async saveProgram(program: ProgramToSave, onProgress?: (fraction: number) => void): Promise<{ slot: number; folder: string }> {
    files.checkProgram(program);
    return this.putProgram((client, options) => files.saveProgram(client, program, options), onProgress);
  }

  /** The zip from `readProgram`, back on a hub. */
  async addProgram(zip: Uint8Array, onProgress?: (fraction: number) => void): Promise<{ slot: number; folder: string }> {
    const program = files.openProgram(zip);
    return this.putProgram((client, options) => files.addProgram(client, program, options), onProgress);
  }

  readProgram(folder: string, onProgress?: (fraction: number) => void): Promise<Uint8Array> {
    return this.sending(async (signal) => {
      await this.launcher();
      return this.fast((client) => files.readProgram(client, folder, { signal, onProgress }));
    });
  }

  private putProgram(
    put: (client: HubClient, options: files.SaveOptions) => Promise<{ slot: number; folder: string }>,
    onProgress?: (fraction: number) => void,
  ): Promise<{ slot: number; folder: string }> {
    return this.sending(async (signal) => {
      await this.launcher();
      let made: string | undefined; // the slot folder that this save created
      const onNewSlot = (folder: string) => (made ??= folder);
      try {
        return await this.fast((client) => put(client, { signal, onProgress, onNewSlot }));
      } catch (error) {
        // There is no message to drop a file, but `bye` does it.
        if (signal.aborted) await this.startOver().catch(() => {});
        // Cancelled here or with OK on the hub: a new slot without a program goes (D-029 point 6).
        const cancelled = signal.aborted || errorCode(error) === "cancelled";
        if (cancelled && made) await files.removeUnfinished(this.open(), made).catch(() => {});
        throw error;
      }
    });
  }

  listSlots() {
    return this.cardJob((client) => files.listSlots(client));
  }

  runSlot(slot: number): Promise<void> {
    return this.cardJob(async (client) => void (await client.request("slot.run", { slot }, this.timing.cardMs)));
  }

  listFiles(path: string) {
    return this.cardJob((client) => files.listFiles(client, path));
  }

  renameSlot(folder: string, name: string): Promise<void> {
    return this.cardJob((client) => files.renameSlot(client, folder, name));
  }

  readFile(path: string, onProgress?: (fraction: number) => void): Promise<Buffer> {
    return this.sending(async (signal) => {
      await this.launcher();
      return this.fast((client) => files.readFile(client, path, { signal, onProgress }));
    });
  }

  writeFile(path: string, data: Uint8Array, onProgress?: (fraction: number) => void): Promise<void> {
    return this.sending(async (signal) => {
      await this.launcher();
      try {
        await this.fast((client) => files.writeFile(client, path, data, { signal, onProgress, packed: true }));
      } catch (error) {
        if (signal.aborted) await this.startOver().catch(() => {}); // the hub drops the unfinished file
        throw error;
      }
    });
  }

  /** A job that `cancelSave` ends. */
  private sending<T>(work: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const controller = new AbortController();
    this.saving.add(controller);
    return this.job(async () => {
      if (controller.signal.aborted) throw new HubError("cancelled");
      return work(controller.signal);
    }).finally(() => this.saving.delete(controller));
  }

  deleteFile(path: string): Promise<void> {
    return this.cardJob(async (client) => void (await client.request("file.delete", { path }, this.timing.cardMs)));
  }

  renameFile(path: string, to: string): Promise<void> {
    return this.cardJob(async (client) => void (await client.request("file.rename", { path, to }, this.timing.cardMs)));
  }

  cardInfo(): Promise<{ sizeKB: number; freeKB: number }> {
    return this.cardJob(async (client) => {
      const { sizeKB, freeKB } = await client.request("card.info", {}, this.timing.cardMs);
      return { sizeKB: sizeKB as number, freeKB: freeKB as number };
    });
  }

  /** Erases the card, then puts the default files back. The screen warns first. */
  formatCard(): Promise<void> {
    return this.cardJob(async (client) => {
      await client.request("card.format", { confirm: true }, this.timing.formatMs);
      await this.checkPictures();
      await this.checkLanguages();
    });
  }

  private changed(): void {
    this.emit("state", this.state());
  }

  private job<T>(work: () => Promise<T>): Promise<T> {
    const result = this.jobs.then(work);
    this.jobs = result.catch(() => {});
    return result;
  }

  private cardJob<T>(work: (client: HubClient) => Promise<T>): Promise<T> {
    return this.job(async () => {
      await this.launcher();
      return work(this.open());
    });
  }

  private open(): HubClient {
    if (!this.client || this.client.status === "closed") throw new HubError("lost");
    return this.client;
  }

  private async end(): Promise<void> {
    const { client, closeLink } = this;
    if (!client || !closeLink) return;
    // Over Bluetooth, `bye` also takes back a "Connect?" that waits.
    const bye = ["connected", "needs-update"].includes(client.status) || (this.via === "bluetooth" && client.status !== "closed");
    if (bye) await client.bye(this.timing.speedMs).catch(() => {});
    this.client = this.usb = this.via = this.path = this.closeLink = undefined;
    client.close();
    await closeLink().catch(() => {});
    this.changed();
  }

  // Tries hello until the hub answers: it may be starting.
  private async greet(waitMs = this.timing.startMs): Promise<boolean> {
    const client = this.open();
    const until = Date.now() + waitMs;
    const key = this.via === "bluetooth" ? this.options.keys?.key(this.path!) : undefined;
    do {
      try {
        await client.hello(this.options.computerName(), { key, timeoutMs: this.timing.helloMs });
        await this.compare(client);
        this.changed();
        return true;
      } catch (error) {
        if (errorCode(error) !== "timeout") throw error;
      }
    } while (Date.now() < until);
    return false;
  }

  private async compare(client: HubClient): Promise<void> {
    const hub = client.info!;
    // Another first protocol number says it by itself.
    if (client.status === "needs-update") this.update = parseInt(hub.protocol) > parseInt(PROTOCOL) ? "hub-newer" : "hub-older";
    else this.update = compareVersions(hub.firmware, await this.options.firmwareVersion());
  }

  private async restartHub(): Promise<void> {
    const client = this.open();
    client.forget();
    await this.setSpeed(SLOW);
    await this.usb!.reset(this.timing.resetMs);
    if (!(await this.greet())) throw new HubError("no-answer");
  }

  // Slots and files work only while the hub is in the Launcher.
  private async launcher(): Promise<void> {
    const client = this.open();
    if (this.via === "bluetooth") throw new HubError("wrong-mode"); // files work over USB or Wi-Fi
    if (client.status === "needs-update") throw new HubError("needs-update");
    const inLauncher = () => client.info?.mode === "launcher" && client.status !== "idle";
    if (client.status === "connected" && inLauncher()) return;
    let answered = false;
    try {
      await client.hello(this.options.computerName(), { timeoutMs: this.timing.helloMs });
      answered = true;
    } catch (error) {
      if (errorCode(error) !== "timeout") throw error;
    }
    if (this.via === "wifi") {
      // Only USB has the reset wire.
      if (!answered) throw new HubError("no-answer");
      if (client.info?.mode !== "launcher") await client.request("launcher", {}, this.timing.cardMs);
    } else if (!answered || client.info?.mode !== "launcher") await this.restartHub();
    if (this.client?.status === "needs-update") throw new HubError("needs-update");
  }

  private async startOver(): Promise<void> {
    const client = this.open();
    await client.bye();
    await this.setSpeed(SLOW); // the hub is back at 115,200 after bye
    await this.greet();
  }

  private async setSpeed(baud: number): Promise<void> {
    if (this.speed === baud) return;
    await this.usb!.setSpeed(baud);
    this.speed = baud;
  }

  // Messages from the screens wait while the speed changes: they would arrive as noise.
  private switchSpeed(client: HubClient, baud: number): Promise<boolean> {
    const result = this.changeSpeed(client, baud);
    this.switching = result.catch(() => {});
    return result;
  }

  private async changeSpeed(client: HubClient, baud: number): Promise<boolean> {
    client.pausePing(); // nothing may be on the way while the speed changes
    try {
      await client.request("usb.speed", { baud }, this.timing.speedMs);
      await this.setSpeed(baud);
      await client.request("ping", {}, this.timing.speedMs);
      return true;
    } catch (error) {
      if (errorCode(error) === "lost") throw error;
      // Silence sends the hub back to 115,200.
      await this.setSpeed(SLOW);
      await this.sleep(this.timing.quietMs);
      await client.request("ping").catch(() => {});
      return false;
    } finally {
      client.resumePing();
    }
  }

  // Files go at 921,600. If that fails, at 115,200.
  private async fast<T>(work: (client: HubClient) => Promise<T>): Promise<T> {
    const client = this.open();
    const fast = this.via === "usb" && (await this.switchSpeed(client, FAST));
    try {
      try {
        return await work(client);
      } catch (error) {
        if (!fast || !LINE_ERRORS.includes(errorCode(error))) throw error;
        await this.switchSpeed(client, SLOW);
        return await work(client);
      }
    } finally {
      // Not after a lost cable or a disconnect: there is nobody to tell.
      if (this.speed === FAST && client.status === "connected") await this.switchSpeed(client, SLOW).catch(() => {});
      else if (this.speed === FAST && client.status !== "closed") await this.setSpeed(SLOW).catch(() => {});
    }
  }

  private async checkPicturesAfterHello(): Promise<void> {
    const client = this.client;
    const hub = client?.info;
    if (this.via !== "usb" || client?.status !== "connected" || !hub) return; // over USB (D-028 point 58)
    // On USB power only the card isn't used, and a running program has no file messages.
    if (!hub.card || !hub.hubOn || hub.mode !== "launcher") this.pictures = "skipped";
    else {
      await this.checkPictures().catch(() => {});
      await this.checkLanguages().catch(() => {}); // without them the hub speaks English
    }
    this.changed();
  }

  private async checkLanguages(): Promise<void> {
    await files.putLanguages(this.open(), (await this.options.languages?.()) ?? {});
  }

  private async checkPictures(): Promise<void> {
    try {
      const copy = await this.options.pictures();
      if (!copy) {
        this.pictures = "no-copy";
      } else if (await files.hasPictures(this.open(), copy)) {
        this.pictures = "current";
      } else {
        await this.fast((client) => files.writeFile(client, files.PICTURES, copy, { packed: true, restore: true }));
        this.pictures = "restored";
      }
    } catch (error) {
      this.pictures = "failed";
      throw error;
    } finally {
      this.changed();
    }
  }
}
