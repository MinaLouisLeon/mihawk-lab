// The hub on its own Wi-Fi network: one message per WebSocket text frame, without the start byte.
import { HubError } from "./errors";
import type { MessageLink } from "./link";

export const WIFI_URL = "ws://192.168.4.1/ws";

export interface WifiLink extends MessageLink {
  close(): Promise<void>;
}

export function openWifi(url = WIFI_URL, timeoutMs = 5000): Promise<WifiLink> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url); // built into Node
    let message: (m: Record<string, unknown>) => void = () => {};
    let closed: () => void = () => {};
    let open = false;
    let failed = false;
    const fail = () => {
      if (failed) return; // closing a socket that never opened reports an error again
      failed = true;
      clearTimeout(timer);
      socket.close();
      reject(new HubError("wifi-failed"));
    };
    const timer = setTimeout(fail, timeoutMs);
    socket.addEventListener("error", () => !open && fail());
    socket.addEventListener("close", () => (open ? closed() : fail()));
    socket.addEventListener("message", ({ data }) => {
      try {
        const value: unknown = JSON.parse(String(data));
        if (value && typeof value === "object") message(value as Record<string, unknown>);
      } catch {
        // not a message
      }
    });
    socket.addEventListener("open", () => {
      clearTimeout(timer);
      open = true;
      resolve({
        send: async (json) => {
          if (socket.readyState !== WebSocket.OPEN) throw new HubError("lost");
          socket.send(json);
        },
        onMessage: (listener) => (message = listener),
        onText: () => {}, // a program's Serial.print stays on the cable
        onClose: (listener) => (closed = listener),
        close: async () => socket.close(),
      });
    });
  });
}
