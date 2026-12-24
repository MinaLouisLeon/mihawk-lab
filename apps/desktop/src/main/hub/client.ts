// The conversation with the hub, the same over USB, Bluetooth and Wi-Fi (docs/protocol/app-to-hub.md).
import { EventEmitter } from "node:events";
import { PROTOCOL, type Done, type EndReason, type HubEvent, type HubInfo, type HubStatus } from "../../shared/hub";
import { fromHub, HubError } from "./errors";
import { LONGEST, type MessageLink } from "./link";

export interface Timing {
  pingMs: number;
  answerMs: number; // for most messages
  cardMs: number; // for messages that wait for the card
  formatMs: number;
  speedMs: number; // to check a new USB speed
  quietMs: number; // silence that sends the hub back to 115,200
  helloMs: number; // one try of hello
  startMs: number; // all tries together, for example while the hub restarts
  resetMs: number; // how long the reset wire is held
}

// Start values, to tune on a real hub. The 1-second ping is in the protocol.
export const TIMING: Timing = {
  pingMs: 1000,
  answerMs: 3000,
  cardMs: 10_000,
  formatMs: 120_000,
  speedMs: 500,
  quietMs: 2500,
  helloMs: 700,
  startMs: 7000,
  resetMs: 100,
};

export type Reply = Record<string, unknown> & { ok: boolean };

interface Waiting {
  resolve(reply: Reply): void;
  reject(error: HubError): void;
  timer: NodeJS.Timeout;
}

const SENSOR_TRIES = 10;
const SENSOR_WAIT_MS = 100;

export class HubClient extends EventEmitter<{
  status: [HubStatus, EndReason | undefined];
  event: [HubEvent];
  text: [string];
}> {
  status: HubStatus = "no-answer";
  info: HubInfo | undefined;
  private id = 0;
  private waiting = new Map<number, Waiting>();
  private running = new Map<number, (done: Done) => void>();
  private pinger: NodeJS.Timeout | undefined;
  private paused = false;

  constructor(
    private link: MessageLink,
    readonly timing: Timing = TIMING,
  ) {
    super();
    link.onMessage((m) => this.receive(m));
    link.onText((t) => this.emit("text", t));
    link.onClose(() => this.close("lost"));
  }

  /** Says hello. `key` is what the hub gave a computer before (Bluetooth). */
  async hello(app: string, options: { key?: string; timeoutMs?: number } = {}): Promise<HubInfo> {
    const reply = await this.request("hello", { app, protocol: PROTOCOL, key: options.key }, options.timeoutMs);
    const info = reply as unknown as HubInfo;
    this.info = info;
    if (String(info.protocol).split(".")[0] !== PROTOCOL.split(".")[0]) this.setStatus("needs-update");
    else if (info.paired !== false) this.setStatus("connected");
    else this.setStatus("idle", "not-paired");
    return info;
  }

  async bye(timeoutMs?: number): Promise<void> {
    this.stopPing();
    try {
      await this.request("bye", {}, timeoutMs);
    } finally {
      if (this.status !== "closed") this.setStatus("idle", "bye");
    }
  }

  /** The hub restarted or we gave up on it: nothing that was running counts any more. */
  forget(): void {
    this.info = undefined;
    this.drop("lost");
    if (this.status !== "closed") this.setStatus("no-answer");
  }

  close(reason: EndReason = "bye"): void {
    if (this.status === "closed") return;
    this.setStatus("closed", reason);
    this.drop("lost");
  }

  async request(message: string, values: object = {}, timeoutMs = this.timing.answerMs): Promise<Reply> {
    // A distance sensor that was just set up has no value yet: ask again a moment later.
    const sensor = message === "read" && (values as { source?: unknown }).source === "distance";
    for (let tries = 1; ; tries++) {
      try {
        return await this.send(message, values, ++this.id, timeoutMs);
      } catch (error) {
        if (!sensor || tries >= SENSOR_TRIES || (error as HubError).code !== "busy") throw error;
        await new Promise((wait) => setTimeout(wait, SENSOR_WAIT_MS));
      }
    }
  }

  /** An action that takes time: answered at once, then `done` at the end. */
  async perform(message: string, values: object = {}): Promise<Done> {
    const id = ++this.id;
    const done = new Promise<Done>((resolve) => this.running.set(id, resolve));
    try {
      await this.send(message, values, id, this.timing.answerMs);
    } catch (error) {
      this.running.delete(id);
      throw error;
    }
    return done;
  }

  pausePing(): void {
    this.paused = true;
    this.stopPing();
  }

  resumePing(): void {
    this.paused = false;
    this.planPing();
  }

  private send(message: string, values: object, id: number, timeoutMs: number): Promise<Reply> {
    if (this.status === "closed") return Promise.reject(new HubError("lost"));
    if (this.status === "needs-update" && message !== "hello" && message !== "bye")
      return Promise.reject(new HubError("needs-update"));
    const json = JSON.stringify({ ...values, id, do: message });
    if (Buffer.byteLength(json) > LONGEST) return Promise.reject(new HubError("too-long"));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiting.delete(id);
        reject(new HubError("timeout"));
      }, timeoutMs);
      this.waiting.set(id, { resolve, reject, timer });
      this.planPing();
      this.link.send(json).catch(() => {
        clearTimeout(timer);
        if (this.waiting.delete(id)) reject(new HubError("lost"));
      });
    });
  }

  private receive(message: Record<string, unknown>): void {
    if (typeof message.event === "string") return this.happened(message as HubEvent);
    const id = message.id as number;
    const waiting = this.waiting.get(id);
    if (!waiting) return; // too late, or for nobody
    this.waiting.delete(id);
    clearTimeout(waiting.timer);
    if (message.ok === true) return waiting.resolve(message as Reply);
    if (message.error === "not-paired" && (this.status === "connected" || this.status === "silent")) {
      this.setStatus("idle", "not-paired");
      this.drop("lost", false);
    }
    waiting.reject(fromHub(message.error));
  }

  private happened(event: HubEvent): void {
    if (event.event === "done") {
      const resolve = this.running.get(event.id as number);
      this.running.delete(event.id as number);
      resolve?.({ stopped: event.stopped === true, why: event.why as Done["why"] });
    }
    this.emit("event", event);
    const ended = event.event === "disconnected" ? "disconnected" : event.event === "program" && event.state === "started" ? "program" : undefined;
    if (!ended) return;
    this.setStatus("idle", ended);
    this.drop("lost", false);
  }

  private drop(why: "lost", requests = true): void {
    for (const resolve of this.running.values()) resolve({ stopped: true, why });
    this.running.clear();
    if (!requests) return;
    this.stopPing();
    for (const waiting of this.waiting.values()) {
      clearTimeout(waiting.timer);
      waiting.reject(new HubError("lost"));
    }
    this.waiting.clear();
  }

  private setStatus(status: HubStatus, reason?: EndReason): void {
    const changed = status !== this.status;
    this.status = status;
    if (status === "connected" || status === "silent") this.planPing();
    else this.stopPing();
    if (changed) this.emit("status", status, reason);
  }

  private stopPing(): void {
    clearTimeout(this.pinger);
    this.pinger = undefined;
  }

  // Every second in which there was nothing else to send.
  private planPing(): void {
    this.stopPing();
    if (this.paused || (this.status !== "connected" && this.status !== "silent")) return;
    this.pinger = setTimeout(() => void this.ping(), this.timing.pingMs);
  }

  private async ping(): Promise<void> {
    try {
      await this.request("ping");
      if (this.status === "silent") this.setStatus("connected");
    } catch (error) {
      if ((error as HubError).code === "timeout" && this.status === "connected") this.setStatus("silent");
    }
  }
}
