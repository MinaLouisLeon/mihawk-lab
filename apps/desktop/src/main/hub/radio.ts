// Web Bluetooth exists only in the window. This asks the window to do each step
// (src/renderer/bluetooth-radio.ts), so the conversation with the hub stays here.
import type { BluetoothHub, RadioCommand, RadioResult } from "../../shared/hub";
import { HubError, fromHub } from "./errors";
import type { ByteLink } from "./link";

export interface ClosableLink extends ByteLink {
  close(): Promise<void>;
}

export interface BluetoothRadio {
  find(): Promise<string>; // the learner chooses a hub; answers its name
  open(): Promise<ClosableLink>; // to the chosen hub, also again after a lost link
  stop(): void; // ends a search
}

/** Known hubs first, then by name (D-028 point 32). */
export function sortHubs(devices: { deviceId: string; deviceName: string }[], known: string[]): BluetoothHub[] {
  return devices
    .map(({ deviceId, deviceName }) => ({ id: deviceId, name: deviceName, known: known.includes(deviceName) }))
    .sort((a, b) => Number(b.known) - Number(a.known) || a.name.localeCompare(b.name));
}

export class Radio implements BluetoothRadio {
  private id = 0;
  private waiting = new Map<number, { do: RadioCommand["do"]; done(result: RadioResult): void }>();
  private data: (bytes: Uint8Array) => void = () => {};
  private closed: () => void = () => {};

  constructor(
    private send: (command: RadioCommand) => void,
    private timeoutMs = 10_000,
  ) {}

  async find(): Promise<string> {
    const { name } = await this.ask("search");
    if (!name) throw new HubError("failed");
    return name;
  }

  async open(): Promise<ClosableLink> {
    this.data = this.closed = () => {};
    await this.ask("open");
    return {
      write: async (data) => void (await this.ask("write", data)),
      onData: (listener) => (this.data = listener),
      onClose: (listener) => (this.closed = listener),
      close: async () => void (await this.ask("close")),
    };
  }

  stop(): void {
    for (const waiting of this.waiting.values()) if (waiting.do === "search") waiting.done({ ok: false, error: "cancelled" });
  }

  // From the window
  answer(id: number, result: RadioResult): void {
    this.waiting.get(id)?.done(result);
  }
  received(bytes: Uint8Array): void {
    this.data(bytes);
  }
  lost(): void {
    this.closed();
  }

  private ask(what: RadioCommand["do"], data?: Uint8Array): Promise<RadioResult> {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      // A search waits for the learner.
      const timer = what === "search" ? undefined : setTimeout(() => done({ ok: false, error: "lost" }), this.timeoutMs);
      const done = (result: RadioResult) => {
        clearTimeout(timer);
        if (!this.waiting.delete(id)) return;
        if (result.ok) resolve(result);
        else reject(fromHub(result.error));
      };
      this.waiting.set(id, { do: what, done });
      this.send({ id, do: what, data });
    });
  }
}
