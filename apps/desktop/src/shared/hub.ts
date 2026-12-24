// What the app's two sides share about the hub (docs/protocol/app-to-hub.md).

export const PROTOCOL = "1.0";

/** The hub's error words, then the app's own. Each has a sentence in the translation files (D-016). */
export const HUB_ERRORS = [
  "unknown", "bad-value", "busy", "not-paired", "hub-off", "battery-low", "no-card", "bad-card",
  "card-full", "cancelled", "not-found", "protected", "no-device", "wrong-mode", "failed",
  "timeout", "lost", "no-answer", "port-failed", "needs-update", "too-long", "no-free-slot", "bad-name", "bad-program",
  "no-bluetooth", "not-allowed", "wifi-failed",
] as const;
export type HubErrorCode = (typeof HUB_ERRORS)[number];

/** The program icons a learner can choose from (D-028 point 14). */
export const PROGRAM_ICONS = ["hello", "car", "obstacle", "line", "pet", "radar", "gripper", "dance", "remote", "trophy"] as const;
export type ProgramIcon = (typeof PROGRAM_ICONS)[number];
export const LONGEST_NAME = 24; // letters (D-028 point 16)

/** The hub's Bluetooth service and its two ways. */
export const BLUETOOTH = {
  service: "8ef59903-217a-45af-9cf4-28a9995b1e8e",
  toHub: "8ef59904-217a-45af-9cf4-28a9995b1e8e",
  fromHub: "8ef59905-217a-45af-9cf4-28a9995b1e8e",
};

/** A hub found nearby. */
export interface BluetoothHub {
  id: string;
  name: string;
  known: boolean; // this computer has its key
}

export interface RadioCommand {
  id: number;
  do: "search" | "open" | "write" | "close";
  data?: Uint8Array;
}
export interface RadioResult {
  ok: boolean;
  error?: string;
  name?: string;
}
/** `window.radio`: only for the window's Bluetooth part. */
export interface RadioBridge {
  onCommand(listener: (command: RadioCommand) => void): void;
  answer(id: number, result: RadioResult): void;
  data(bytes: Uint8Array): void;
  closed(): void;
}

/** What `hello` answers. */
export interface HubInfo {
  name: string;
  protocol: string;
  firmware: string;
  nano: string;
  mode: "launcher" | "program";
  card: boolean;
  hubOn: boolean;
  paired: boolean;
}

/**
 * closed: no port. no-answer: the port is open (Serial Monitor works) but the hub didn't answer hello.
 * asking: the hub shows "Connect?". silent: connected, but pings get no answer. idle: the hub ended
 * the connection. reconnecting: the Bluetooth link was lost and the app tries again.
 */
export type HubStatus = "closed" | "no-answer" | "asking" | "connected" | "silent" | "idle" | "needs-update" | "reconnecting";
export type Via = "usb" | "bluetooth" | "wifi";
export type EndReason = "lost" | "disconnected" | "program" | "not-paired" | "bye";
export type PicturesStatus = "current" | "restored" | "skipped" | "no-copy" | "failed";

/** The hub's firmware against the app's copy. unknown: one of the two versions is missing. */
export type HubUpdate = "same" | "hub-older" | "hub-newer" | "unknown";

export interface HubState {
  status: HubStatus;
  via?: Via;
  path?: string; // the USB port, or the hub's Bluetooth name
  hub?: HubInfo;
  reason?: EndReason;
  pictures?: PicturesStatus;
  update?: HubUpdate;
}

export interface HubEvent {
  event: string;
  [value: string]: unknown;
}

export interface PortInfo {
  path: string;
  manufacturer?: string;
  vendorId?: string;
  productId?: string;
  serialNumber?: string;
}

export interface SlotInfo {
  slot: number;
  folder: string;
  name: string;
  icon: string;
  project: string;
}

export interface FileEntry {
  name: string;
  size?: number;
  folder?: boolean;
}

export interface ProgramToSave {
  project: string; // the project's hidden ID
  name: string;
  icon: ProgramIcon;
  program?: Uint8Array;
  web?: Record<string, Uint8Array>; // a phone page's files, by name
}

export interface Done {
  stopped: boolean;
  why?: "replaced" | "stuck" | "stop" | "lost";
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: HubErrorCode };

/** Messages the screens may send as they are. The rest belongs to the connection and the file jobs. */
export const OPEN_MESSAGES = [
  "stop", "end", "motor.drive", "motor.turn", "motor.run", "motor.stop", "motor.testDrive", "motor.setDistance",
  "servo.move", "servo.off", "face.show", "face.value", "face.radar", "sound.note", "sound.melody", "sound.stop",
  "port.setup", "pin.mode", "pin.write", "pin.pwm", "read", "watch", "settings.get", "settings.set",
  "wifi.info", "wifi.newPassword",
] as const;
export type OpenMessage = (typeof OPEN_MESSAGES)[number];

/** `window.hub` in the screens. */
export interface HubApi {
  listPorts(): Promise<Result<PortInfo[]>>;
  connect(path: string): Promise<Result<HubState>>;
  /** Puts the app's own firmware on the hub, then connects: "Restore hub" and hub updates. */
  writeFirmware(path: string): Promise<Result<HubState>>;
  /** Searches, waits for chooseBluetoothHub, and connects. Call it from a click. */
  connectBluetooth(): Promise<Result<HubState>>;
  chooseBluetoothHub(id: string): Promise<void>;
  /** After the learner has joined the hub's network in the computer's settings (D-029 point 11). */
  connectWifi(): Promise<Result<HubState>>;
  onBluetoothHubs(listener: (hubs: BluetoothHub[]) => void): () => void;
  computerName(): Promise<string>;
  setComputerName(name: string): Promise<Result<void>>;
  /** Also ends a search, a "Connect?" that waits, and reconnecting. */
  disconnect(): Promise<Result<void>>;
  state(): Promise<HubState>;
  restart(): Promise<Result<HubState>>;
  /** The hub's answer. */
  request(message: OpenMessage, values?: Record<string, unknown>): Promise<Result<Record<string, unknown>>>;
  /** For actions that take time: resolves when the hub says `done`. */
  perform(message: OpenMessage, values?: Record<string, unknown>): Promise<Result<Done>>;
  saveProgram(program: ProgramToSave): Promise<Result<{ slot: number; folder: string }>>;
  /** Also ends the other jobs that send or read files. */
  cancelSave(): Promise<void>;
  listSlots(): Promise<Result<SlotInfo[]>>;
  runSlot(slot: number): Promise<Result<void>>;
  /** A whole program as one zip file, and back on a hub. */
  readProgram(folder: string): Promise<Result<Uint8Array>>;
  addProgram(zip: Uint8Array): Promise<Result<{ slot: number; folder: string }>>;
  /** The name that the hub shows. */
  renameSlot(folder: string, name: string): Promise<Result<void>>;
  listFiles(path: string): Promise<Result<FileEntry[]>>;
  readFile(path: string): Promise<Result<Uint8Array>>;
  writeFile(path: string, data: Uint8Array): Promise<Result<void>>;
  deleteFile(path: string): Promise<Result<void>>;
  renameFile(path: string, to: string): Promise<Result<void>>;
  cardInfo(): Promise<Result<{ sizeKB: number; freeKB: number }>>;
  formatCard(): Promise<Result<void>>;
  onState(listener: (state: HubState) => void): () => void;
  onEvent(listener: (event: HubEvent) => void): () => void;
  onText(listener: (text: string) => void): () => void;
  onProgress(listener: (fraction: number) => void): () => void;
}

/** Which sentence in `hub.errors` explains an error, given the message that got it. */
export function errorKey(error: HubErrorCode, message?: string, values?: Record<string, unknown>): string {
  if (error === "no-device") {
    if (message === "motor.turn") return "motion-sensor";
    if (values?.source === "motion") return "motion-sensor";
  }
  if (message === "face.show") {
    if (error === "no-card") return "face-no-card";
    if (error === "not-found") return "face-no-pictures";
  }
  return error;
}
