// The app's one USB connection: opening it, restarting the hub, and the jobs on the card.
import { EventEmitter } from "node:events";
import { PROTOCOL, type Done, type HubEvent, type HubState, type HubUpdate, type PicturesStatus, type PortInfo, type ProgramToSave } from "../../shared/hub";
import { HubClient, TIMING, type Reply, type Timing } from "./client";
import { errorCode, HubError } from "./errors";
import * as files from "./files";
import { framed } from "./link";
import { FAST, SLOW, type UsbLink } from "./usb";
import { compareVersions } from "./version";

export interface SessionOptions {
  open(path: string): Promise<UsbLink>;
  list(): Promise<PortInfo[]>;
  computerName: string; // shown on the hub
  pictures(): Promise<Uint8Array | null>; // the app's copy of card-pictures.bin
  firmwareVersion(): Promise<string | null>; // of the app's hub firmware, from hub-version.json
  timing?: Partial<Timing>;
  sleep?: (ms: number) => Promise<unknown>;
}

// A file that failed this way at 921,600 is tried once more at 115,200.
const LINE_ERRORS = ["timeout", "bad-value", "failed"];
const FACE_TRIES = 5;

export class HubSession extends EventEmitter<{ state: [HubState]; event: [HubEvent]; text: [string] }> {
  private usb: UsbLink | undefined;
  private client: HubClient | undefined;
  private path: string | undefined;
  private reason: HubState["reason"];
  private pictures: PicturesStatus | undefined;
  private update: HubUpdate | undefined;
  private speed = SLOW;
  private switching: Promise<unknown> = Promise.resolve();
  private jobs: Promise<unknown> = Promise.resolve();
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
      status: this.client?.status ?? "closed",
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
    return this.job(async () => {
      await this.end();
      this.reason = this.pictures = this.update = undefined;
      const usb = await this.options.open(path);
      const client = new HubClient(framed(usb), this.timing);
      this.usb = usb;
      this.client = client;
      this.path = path;
      this.speed = SLOW;
      client.on("status", (status, reason) => {
        this.reason = reason;
        if (status === "closed" && this.client === client) void usb.close().catch(() => {});
        this.changed();
      });
      client.on("event", (event) => this.emit("event", event));
      client.on("text", (text) => this.emit("text", text));
      this.changed();
      await this.greet();
      await this.checkPicturesAfterHello();
      return this.state();
    });
  }

  disconnect(): Promise<void> {
    this.cancelSave();
    return this.job(() => this.end());
  }

  cancelSave(): void {
    for (const controller of this.saving) controller.abort();
  }

  /** Leaves the running program and connects again. */
  restart(): Promise<HubState> {
    return this.job(async () => {
      await this.restartHub();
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
        if (message !== "face.show" || errorCode(error) !== "not-found" || tries >= FACE_TRIES) throw error;
        if (!tries) await this.job(() => this.checkPictures());
        else await this.sleep(200);
      }
    }
  }

  async perform(message: string, values: object = {}): Promise<Done> {
    await this.switching;
    return this.open().perform(message, values);
  }

  saveProgram(program: ProgramToSave, onProgress?: (fraction: number) => void): Promise<{ slot: number; folder: string }> {
    const controller = new AbortController();
    const { signal } = controller;
    this.saving.add(controller);
    return this.job(async () => {
      files.checkProgram(program);
      if (signal.aborted) throw new HubError("cancelled");
      await this.launcher();
      let made: string | undefined; // the slot folder that this save created
      const onNewSlot = (folder: string) => (made ??= folder);
      try {
        return await this.fast((client) => files.saveProgram(client, program, { signal, onProgress, onNewSlot }));
      } catch (error) {
        // There is no message to drop a file, but `bye` does it.
        if (signal.aborted) await this.startOver().catch(() => {});
        // Cancelled here or with OK on the hub: a new slot without a program goes (D-029 point 6).
        const cancelled = signal.aborted || errorCode(error) === "cancelled";
        if (cancelled && made) await files.removeUnfinished(this.open(), made).catch(() => {});
        throw error;
      }
    }).finally(() => this.saving.delete(controller));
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

  readFile(path: string): Promise<Buffer> {
    return this.job(async () => {
      await this.launcher();
      return this.fast((client) => files.readFile(client, path));
    });
  }

  writeFile(path: string, data: Uint8Array): Promise<void> {
    return this.job(async () => {
      await this.launcher();
      await this.fast((client) => files.writeFile(client, path, data, { packed: true }));
    });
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
    const { client, usb } = this;
    if (!client || !usb) return;
    if (client.status === "connected" || client.status === "needs-update") await client.bye(this.timing.speedMs).catch(() => {});
    this.client = this.usb = this.path = undefined;
    client.close();
    await usb.close().catch(() => {});
    this.changed();
  }

  // Tries hello until the hub answers: it may be starting.
  private async greet(): Promise<boolean> {
    const client = this.open();
    const until = Date.now() + this.timing.startMs;
    do {
      try {
        await client.hello(this.options.computerName, { timeoutMs: this.timing.helloMs });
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
    if (client.status === "needs-update") throw new HubError("needs-update");
    const inLauncher = () => client.info?.mode === "launcher" && client.status !== "idle";
    if (client.status === "connected" && inLauncher()) return;
    let answered = false;
    try {
      await client.hello(this.options.computerName, { timeoutMs: this.timing.helloMs });
      answered = true;
    } catch (error) {
      if (errorCode(error) !== "timeout") throw error;
    }
    if (!answered || client.info?.mode !== "launcher") await this.restartHub();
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
    const fast = await this.switchSpeed(client, FAST);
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
    if (client?.status !== "connected" || !hub) return;
    // On USB power only the card isn't used, and a running program has no file messages.
    if (!hub.card || !hub.hubOn || hub.mode !== "launcher") this.pictures = "skipped";
    else await this.checkPictures().catch(() => {});
    this.changed();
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
