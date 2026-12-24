// Messages over a byte stream: USB, and Bluetooth in pieces. Each message starts with 0x1E and ends
// with a new line; everything else is the learner's Serial.print text. Wi-Fi sends one message per
// frame and will implement MessageLink by itself.
import { StringDecoder } from "node:string_decoder";

export const LONGEST = 2048; // bytes of one message
const START = 0x1e;
const END = 0x0a;

export interface ByteLink {
  write(data: Uint8Array): Promise<void>;
  onData(listener: (data: Uint8Array) => void): void;
  onClose(listener: () => void): void;
}

export interface MessageLink {
  send(json: string): Promise<void>;
  onMessage(listener: (message: Record<string, unknown>) => void): void;
  onText(listener: (text: string) => void): void;
  onClose(listener: () => void): void;
}

export function framed(link: ByteLink): MessageLink {
  let message: (m: Record<string, unknown>) => void = () => {};
  let text: (t: string) => void = () => {};
  const decoder = new StringDecoder("utf8");
  let frame: number[] | null = null; // the message that is coming in

  const pass = (bytes: Uint8Array) => {
    const words = bytes.length ? decoder.write(Buffer.from(bytes)) : "";
    if (words) text(words);
  };
  const finish = (bytes: number[]) => {
    try {
      const value: unknown = JSON.parse(Buffer.from(bytes).toString("utf8"));
      if (value && typeof value === "object" && !Array.isArray(value)) return message(value as Record<string, unknown>);
    } catch {
      // not a message after all
    }
    pass(Uint8Array.from([...bytes, END]));
  };

  link.onData((data) => {
    let from = 0; // where the text in this piece begins
    for (let i = 0; i < data.length; i++) {
      const byte = data[i]!;
      if (byte === START) {
        if (frame) pass(Uint8Array.from(frame)); // the last one never ended
        else pass(data.subarray(from, i));
        frame = [];
      } else if (frame) {
        if (byte === END) {
          finish(frame);
          frame = null;
          from = i + 1;
        } else if (frame.push(byte) > LONGEST) {
          pass(Uint8Array.from(frame));
          frame = null;
          from = i + 1;
        }
      }
    }
    if (!frame) pass(data.subarray(from));
  });

  return {
    send: (json) => link.write(Buffer.from(`\x1e${json}\n`, "utf8")),
    onMessage: (listener) => void (message = listener),
    onText: (listener) => void (text = listener),
    onClose: (listener) => link.onClose(listener),
  };
}
