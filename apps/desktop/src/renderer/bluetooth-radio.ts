// The window's part of Bluetooth: does what the main process asks, with Web Bluetooth.
import type { RadioBridge, RadioCommand, RadioResult } from "../shared/hub";

// The part of Web Bluetooth that is used; TypeScript doesn't know it.
interface Characteristic {
  value?: DataView;
  startNotifications(): Promise<unknown>;
  oncharacteristicvaluechanged: (() => void) | null;
  writeValueWithResponse(data: Uint8Array): Promise<void>;
}
interface Device {
  name?: string;
  gatt: {
    connected: boolean;
    connect(): Promise<{ getPrimaryService(id: string): Promise<{ getCharacteristic(id: string): Promise<Characteristic> }> }>;
    disconnect(): void;
  };
  addEventListener(type: "gattserverdisconnected", listener: () => void): void;
}
export interface Bluetooth {
  requestDevice(options: { filters: { services: string[] }[] }): Promise<Device>;
}
export interface Uuids {
  service: string;
  toHub: string;
  fromHub: string;
}

// Bytes in one write: what the hub asks for, and what every link can carry.
const LARGE = 244;
const SMALL = 20;

export function startRadio(bridge: RadioBridge, uuids: Uuids, bluetooth: Bluetooth | undefined): void {
  let device: Device | undefined;
  let toHub: Characteristic | undefined;
  let size = LARGE;
  const watched = new WeakSet<Device>();

  async function run({ do: what, data }: RadioCommand): Promise<RadioResult> {
    if (!bluetooth) return { ok: false, error: "no-bluetooth" };
    if (what === "search") {
      try {
        device = await bluetooth.requestDevice({ filters: [{ services: [uuids.service] }] });
      } catch (error) {
        // NotFoundError: the search was ended. Anything else: this computer can't use Bluetooth now.
        return { ok: false, error: (error as Error).name === "NotFoundError" ? "cancelled" : "no-bluetooth" };
      }
      return { ok: true, name: device.name };
    }
    if (!device) return { ok: false, error: "lost" };
    if (what === "close") {
      toHub = undefined;
      device.gatt.disconnect();
    } else if (what === "open") {
      const current = device;
      if (!watched.has(current)) {
        watched.add(current);
        current.addEventListener("gattserverdisconnected", () => {
          if (current !== device || !toHub) return; // not when we closed it
          toHub = undefined;
          bridge.closed();
        });
      }
      const service = await (await current.gatt.connect()).getPrimaryService(uuids.service);
      const incoming = await service.getCharacteristic(uuids.fromHub);
      // Set, not added: the same object can come back after a lost link.
      incoming.oncharacteristicvaluechanged = () => {
        const value = incoming.value;
        if (value && toHub) bridge.data(new Uint8Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength)));
      };
      toHub = await service.getCharacteristic(uuids.toHub);
      await incoming.startNotifications();
      size = LARGE;
    } else {
      if (!toHub) return { ok: false, error: "lost" };
      const bytes = data ?? new Uint8Array();
      for (let from = 0; from < bytes.length; ) {
        try {
          await toHub.writeValueWithResponse(bytes.slice(from, from + size));
          from += size;
        } catch (error) {
          if (size === SMALL || !device.gatt.connected) throw error;
          size = SMALL;
        }
      }
    }
    return { ok: true };
  }

  // One after the other: a link can't do two things at once.
  let chain: Promise<unknown> = Promise.resolve();
  bridge.onCommand((command) => {
    const work = () => run(command).catch((): RadioResult => ({ ok: false, error: "lost" }));
    // A search waits for the learner, so it doesn't hold up the others.
    const result = command.do === "search" ? work() : (chain = chain.then(work));
    void result.then((value) => bridge.answer(command.id, value as RadioResult));
  });
}
