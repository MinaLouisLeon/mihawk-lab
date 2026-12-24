// The hub on a USB cable.
import { SerialPort } from "serialport";
import type { PortInfo } from "../../shared/hub";
import { HubError } from "./errors";
import type { ByteLink } from "./link";

export const SLOW = 115_200;
export const FAST = 921_600; // only while sending files (D-028 point 18)

export interface UsbLink extends ByteLink {
  setSpeed(baud: number): Promise<void>;
  /** Restarts the hub with the cable's reset wire. Every restart begins in the Launcher. */
  reset(holdMs: number): Promise<void>;
  close(): Promise<void>;
}

// How a hub's UART/COM socket shows itself: the board's CH343P chip. From the public schematic of the
// board (D-004), not checked on a real one. The other socket (303a:1001) isn't used by the firmware.
export const HUB_USB = [{ vendorId: "1a86", productId: "55d3" }];

export const isHub = (port: { vendorId?: string; productId?: string }) =>
  HUB_USB.some((id) => id.vendorId === port.vendorId?.toLowerCase() && id.productId === port.productId?.toLowerCase());

/** Only our hubs (D-029 point 5). */
export async function listPorts(list: () => Promise<PortInfo[]> = () => SerialPort.list()): Promise<PortInfo[]> {
  const ports = (await list()).filter(isHub);
  return ports.map(({ path, manufacturer, vendorId, productId, serialNumber }) => ({ path, manufacturer, vendorId, productId, serialNumber }));
}

type Port = Pick<SerialPort, "open" | "close" | "write" | "drain" | "update" | "set" | "on" | "isOpen">;
type PortClass = new (options: { path: string; baudRate: number; hupcl: boolean; autoOpen: boolean }) => Port;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export async function openUsb(path: string, Serial: PortClass = SerialPort as unknown as PortClass): Promise<UsbLink> {
  // hupcl false: on Windows the port opens without raising DTR.
  const port = new Serial({ path, baudRate: SLOW, hupcl: false, autoOpen: false });
  const call = (start: (done: (error?: Error | null) => void) => void) =>
    new Promise<void>((resolve, reject) => start((error) => (error ? reject(new HubError("lost")) : resolve())));
  // The reset wires: RTS alone holds the ESP32 in reset, DTR alone picks its loader. Both off: it runs.
  // set() turns on every line that isn't named, so both are always named.
  const wires = (rts: boolean) => call((done) => port.set({ dtr: false, rts }, done));

  try {
    await call((done) => port.open(done));
  } catch {
    throw new HubError("port-failed");
  }
  let closed: () => void = () => {};
  port.on("close", () => closed());
  port.on("error", () => {
    if (port.isOpen) port.close(() => {});
  });
  await wires(false);

  return {
    write: async (data) => {
      // serialport would keep it until the port opens again.
      if (!port.isOpen) throw new HubError("lost");
      await call((done) => port.write(Buffer.from(data), undefined, done));
      await call((done) => port.drain(done));
    },
    onData: (listener) => void port.on("data", listener),
    onClose: (listener) => void (closed = listener),
    setSpeed: (baudRate) => call((done) => port.update({ baudRate }, done)),
    reset: async (holdMs) => {
      await wires(true);
      await wait(holdMs);
      await wires(false);
    },
    close: async () => {
      if (port.isOpen) await call((done) => port.close(done));
    },
  };
}
