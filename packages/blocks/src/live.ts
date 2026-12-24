// Run and Step: the blocks run here, in the app, on JS-Interpreter, and send each action to the hub
// (D-014 stack 6). Every stack is its own interpreter; variables and the speed are shared.
import Interpreter from "js-interpreter";
import { BLOCKS, NEAR_CM, NORMAL_SPEED, readMelody, WHEELS, type NumberArg } from "./spec.js";
import { programNodes, type Node, type Program, type Stack } from "./program.js";

type Answer<T> = { ok: true; value: T } | { ok: false; error: string };
/** The part of `window.hub` that running needs. */
export interface LiveHub {
  request(message: string, values?: Record<string, unknown>): Promise<Answer<Record<string, unknown>>>;
  perform(message: string, values?: Record<string, unknown>): Promise<Answer<{ stopped: boolean; why?: string }>>;
}
/** Something the learner should know. `stuck`: a turn didn't finish. The others are the hub's error words. */
export interface Trouble {
  error: string;
  message?: string;
  values?: Record<string, unknown>;
  block?: string;
}
export interface LiveOptions {
  hub: LiveHub;
  words: { yes: string; no: string };
  onBlocks(running: string[]): void;
  onWrite(line: string): void;
  onTrouble(trouble: Trouble): void;
  /** `trouble`: it couldn't go on. */
  onEnd(trouble?: Trouble): void;
}

// The robot can't do this one thing, but the rest can go on (D-028 point 23).
const GO_ON = ["no-card", "bad-card", "not-found", "no-device"];
const WATCH_MS = 50;
const NO_VALUE_MS = 1500; // a sensor without a value for so long isn't there
const TICK_MS = 10;

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const near = (value: number) => Math.round(value * 100) / 100;

export class LiveRun {
  private nodes: Node[];
  private index: Map<Node, number>;
  private variables = new Map<string, number>();
  private speed = NORMAL_SPEED;
  private held = new Set<string>();
  private busy = new Set<Stack>();
  private running = new Map<object, string>(); // each stack's block
  private waiting = new Set<() => void>(); // stacks that wait for Step
  private over = false;
  private watched: { source: string; port?: number }[] = [];
  private values = new Map<string, { value: number | boolean; at: number }>();
  private turnedAtStart: number | undefined;
  private radar: Node | undefined; // the block whose radar is on

  constructor(
    private program: Program,
    private options: LiveOptions,
    private stepping = false,
  ) {
    this.nodes = [...programNodes(program)];
    this.index = new Map(this.nodes.map((node, i) => [node, i]));
  }

  /** Until `onEnd`. */
  start(): void {
    void this.run();
  }

  private async run(): Promise<void> {
    const { hub } = this.options;
    for (const [port, device] of this.program.sensors) {
      const set = await hub.request("port.setup", { port, device });
      if (this.over) return;
      if (!set.ok) return this.fail({ error: set.error, message: "port.setup", values: { port, device } });
    }
    this.watched = this.sources();
    if (this.watched.length) {
      const set = await hub.request("watch", { list: this.watched, everyMs: WATCH_MS });
      if (this.over) return;
      if (!set.ok) return this.fail({ error: set.error, message: "watch" });
      // The first values: a distance sensor needs a moment.
      const until = Date.now() + NO_VALUE_MS;
      while (!this.over && this.watched.some((source) => !this.values.has(key(source)))) {
        if (Date.now() > until) return this.fail(this.noValue(this.watched.find((source) => !this.values.has(key(source)))!));
        await sleep(TICK_MS);
      }
    }
    if (this.over) return;
    const runs = this.program.stacks.filter(({ start }) => start.type === "when_run");
    // With another start block the program goes on until Stop.
    const ends = runs.length === this.program.stacks.length;
    await Promise.all(runs.map((stack) => this.runStack(stack)));
    if (ends && !this.over) {
      if (this.radar) {
        // It moves until Stop, so the blocks still run (D-028 point 68).
        this.mark(this, this.radar.id);
        await hub.request("end");
        return;
      }
      this.finish();
      await hub.request("end");
      this.options.onEnd();
    }
  }

  /** The hub's events. */
  event(event: { event: string; [value: string]: unknown }): void {
    if (this.over) return;
    if (event.event === "values") {
      (event.values as (number | boolean | null)[]).forEach((value, i) => {
        const source = this.watched[i];
        if (!source || value === null) return;
        if (source.source === "motion") this.turnedAtStart ??= Number(value);
        this.values.set(key(source), { value, at: Date.now() });
      });
    } else if (event.event === "button") {
      if (event.pressed) this.held.add(String(event.button));
      else this.held.delete(String(event.button));
      if (event.pressed) this.happened("when_button", "BUTTON", event.button);
    } else if (event.event === "motion") this.happened("when_moved", "MOVE", event.kind);
  }

  /** Step: each stack that runs does one block. */
  step(): void {
    this.stepping = true;
    const waiting = [...this.waiting];
    this.waiting.clear();
    for (const go of waiting) go();
  }
  /** On without steps. */
  goOn(): void {
    this.step();
    this.stepping = false;
  }

  /** Stop. The servos are let go too (D-028 point 19). */
  async stop(): Promise<void> {
    if (this.over) return;
    this.finish();
    await this.options.hub.request("stop");
    this.options.onEnd();
  }

  /** The connection is gone, so the hub stops by itself. */
  lost(): void {
    if (this.over) return;
    this.finish();
    this.options.onEnd({ error: "lost" });
  }

  // ---- the stacks ----
  private happened(type: Node["type"], choice: string, value: unknown): void {
    for (const stack of this.program.stacks) {
      // While it still runs, another press does nothing (D-028 point 65).
      if (stack.start.type === type && stack.start.args[choice] === value && !this.busy.has(stack)) void this.runStack(stack);
    }
  }

  private async runStack(stack: Stack): Promise<void> {
    this.busy.add(stack);
    await this.runNodes(stack.body);
    this.busy.delete(stack);
  }

  private runNodes(nodes: Node[]): Promise<void> {
    const thread = {};
    return new Promise((done) => {
      let pumping = false;
      const pump = () => {
        if (pumping || this.over) return;
        pumping = true;
        const more = interpreter.run();
        pumping = false;
        if (more) return;
        this.mark(thread, undefined);
        done();
      };
      let since = Date.now();
      const interpreter = new Interpreter(this.code(nodes), (made, scope) => {
        const later = (name: string, work: (at: number, a: number, b: number) => Promise<void> | void) =>
          made.setProperty(
            scope,
            name,
            made.createAsyncFunction((at: number, a: number, b: number, next: () => void) => {
              if (this.over) return; // it stays here
              const result = work(at, a, b);
              if (!result) return next();
              void result.then(() => (next(), pump()));
            }),
          );
        const now = (name: string, work: (...values: never[]) => string | number | boolean | void) =>
          made.setProperty(scope, name, made.createNativeFunction((...values) => work(...values) ?? undefined));

        later("block", (at) => this.arrive(thread, this.nodes[at]!));
        later("act", (at, a, b) => this.act(this.nodes[at]!, a, b));
        // Between two rounds of a loop: the other stacks and the window get their turn.
        later("tick", (wait) => {
          if (!wait && Date.now() - since < TICK_MS) return;
          return sleep(wait ? TICK_MS : 0).then(() => void (since = Date.now()));
        });
        now("sense", (at: number) => this.sense(this.nodes[at]!));
        now("get", (id: string) => this.variables.get(id) ?? 0);
        now("same", (a: number, b: number) => Math.fround(a) === Math.fround(b)); // like the robot's numbers
        now("random", (a: number, b: number) => {
          const [low, high] = [Math.round(Math.min(a, b)), Math.round(Math.max(a, b))];
          return low + Math.floor(Math.random() * (high - low + 1));
        });
        now("limit", (at: number, value: number) => limited(this.nodes[at]!, "TIMES", value));
      });
      pump();
    });
  }

  private mark(thread: object, block: string | undefined): void {
    if (block === undefined) this.running.delete(thread);
    else this.running.set(thread, block);
    this.options.onBlocks([...this.running.values()]);
  }

  private arrive(thread: object, node: Node): Promise<void> | void {
    this.mark(thread, node.id);
    if (this.stepping) return new Promise((go) => this.waiting.add(go));
  }

  private finish(): void {
    this.over = true;
    this.waiting.clear();
    this.running.clear();
    this.options.onBlocks([]);
    if (this.watched.length) void this.options.hub.request("watch", { list: [], everyMs: WATCH_MS });
  }

  private fail(trouble: Trouble): void {
    if (this.over) return;
    this.finish();
    void this.options.hub.request("stop");
    this.options.onEnd(trouble);
  }

  // ---- what the blocks do ----
  private act(node: Node, a: number, b: number): Promise<void> | void {
    const { args } = node;
    const amount = (name: string, value = a) => near(limited(node, name, value));
    const whole = (name: string, value = a) => Math.trunc(limited(node, name, value));
    const ms = () => Math.trunc(limited(node, "SECONDS", a) * 1000);
    switch (node.type) {
      case "move_forward":
        return this.perform(node, "motor.drive", { cm: amount("CM"), speed: this.speed });
      case "move_back":
        return this.perform(node, "motor.drive", { cm: -amount("CM"), speed: this.speed });
      case "turn_right":
        return this.perform(node, "motor.turn", { deg: amount("DEGREES"), speed: this.speed });
      case "turn_left":
        return this.perform(node, "motor.turn", { deg: -amount("DEGREES"), speed: this.speed });
      case "set_speed":
        this.speed = whole("SPEED");
        return;
      case "drive":
        return this.request(node, "motor.run", { left: whole("LEFT", a), right: whole("RIGHT", b) });
      case "drive_way": {
        const [left, right] = WHEELS[args.WAY as keyof typeof WHEELS];
        return this.request(node, "motor.run", { left, right });
      }
      case "stop_driving":
        return this.request(node, "motor.stop", {});
      case "turn_servo":
        if (this.radar?.args.SERVO === args.SERVO) this.radar = undefined;
        return this.perform(node, "servo.move", { servo: args.SERVO, angle: whole("ANGLE") });
      case "show_face":
        return this.request(node, "face.show", { face: args.FACE });
      case "show_value":
        return this.request(node, "face.value", args.VALUE === "distance" || args.VALUE === "line" ? { source: args.VALUE, port: args.PORT } : { source: args.VALUE });
      case "show_radar":
        return this.request(node, "face.radar", { servo: args.SERVO, port: args.PORT });
      case "play_note":
        return this.perform(node, "sound.note", { note: args.NOTE, ms: ms() });
      case "play_melody": {
        const notes = readMelody(String(args.NOTES));
        return notes.length ? this.perform(node, "sound.melody", { notes }) : undefined;
      }
      case "wait":
        return sleep(ms());
      case "together":
        return Promise.all([this.runNodes(node.inside.DO!), this.runNodes(node.inside.DO2!)]).then(() => {});
      case "write": {
        const value: unknown = a;
        this.options.onWrite(typeof value === "boolean" ? (value ? this.options.words.yes : this.options.words.no) : typeof value === "number" ? `${near(value)}` : String(value));
        return;
      }
      case "set_variable":
        this.variables.set(String(args.VAR), a);
        return;
      case "change_variable":
        this.variables.set(String(args.VAR), (this.variables.get(String(args.VAR)) ?? 0) + a);
    }
  }

  private async request(node: Node, message: string, values: Record<string, unknown>): Promise<void> {
    const answer = await this.options.hub.request(message, values);
    if (!answer.ok) await this.trouble({ error: answer.error, message, values, block: node.id });
    else if (message.startsWith("face.")) this.radar = message === "face.radar" ? node : undefined;
  }

  private async perform(node: Node, message: string, values: Record<string, unknown>): Promise<void> {
    const answer = await this.options.hub.perform(message, values);
    if (!answer.ok) await this.trouble({ error: answer.error, message, values, block: node.id });
    else if (answer.value.why === "stuck") this.options.onTrouble({ error: "stuck", message, values, block: node.id });
    else if (answer.value.why === "lost") this.lost();
  }

  private async trouble(trouble: Trouble): Promise<void> {
    if (this.over) return;
    if (trouble.error === "lost") return this.lost();
    if (!GO_ON.includes(trouble.error)) return this.fail(trouble);
    this.options.onTrouble(trouble);
    await sleep(TICK_MS); // a loop of only this block may not fill the cable
  }

  // ---- what the sensors say ----
  private sources(): { source: string; port?: number }[] {
    const sources = new Map<string, { source: string; port?: number }>();
    for (const { type, args } of this.nodes) {
      const port = Number(args.PORT);
      const source =
        type === "distance" || (type === "wait_until_sees" && String(args.SEES).endsWith("near"))
          ? { source: "distance", port }
          : type === "line_seen" || type === "wait_until_sees"
            ? { source: "line", port }
            : type === "degrees_turned"
              ? { source: "motion" }
              : undefined;
      if (source) sources.set(key(source), source);
    }
    return [...sources.values()];
  }

  private read(source: { source: string; port?: number }): number | boolean {
    const seen = this.values.get(key(source))!;
    if (Date.now() - seen.at > NO_VALUE_MS) this.fail(this.noValue(source));
    return seen.value;
  }
  private noValue = (source: { source: string; port?: number }): Trouble => ({ error: "no-device", message: "watch", values: source });

  private sense({ type, args }: Node): number | boolean {
    const port = Number(args.PORT);
    switch (type) {
      case "distance":
        return this.read({ source: "distance", port });
      case "line_seen":
        return this.read({ source: "line", port });
      case "button_held":
        return this.held.has(String(args.BUTTON));
      case "degrees_turned":
        return Number(this.read({ source: "motion" })) - (this.turnedAtStart ?? 0);
      case "wait_until_sees": {
        const seen = String(args.SEES).endsWith("near") ? Number(this.read({ source: "distance", port })) < NEAR_CM : Boolean(this.read({ source: "line", port }));
        return String(args.SEES).startsWith("no") ? !seen : seen;
      }
      default:
        return 0;
    }
  }

  // ---- the blocks as JavaScript, for the interpreter ----
  private code(nodes: Node[], depth = 0): string {
    return nodes.map((node) => this.statement(node, depth)).join("\n");
  }

  private statement(node: Node, depth: number): string {
    const at = this.index.get(node)!;
    const { args, inside } = node;
    const body = (name: string) => `{ ${this.code(inside[name] ?? [], depth + 1)}\n`;
    const start = `block(${at}); `;
    switch (node.type) {
      case "repeat":
        return `${start}for (var i${depth} = limit(${at}, ${this.expression(args.TIMES)}); i${depth} > 0; i${depth}--) ${body("DO")} tick(false); }`;
      case "forever":
        return `${start}while (true) ${body("DO")} tick(true); }`;
      case "repeat_until":
        return `${start}while (!${this.expression(args.IF)}) ${body("DO")} tick(true); }`;
      case "wait_until":
        return `${start}while (!${this.expression(args.IF)}) tick(true);`;
      case "wait_until_sees":
        return `${start}while (!sense(${at})) tick(true);`;
      case "if":
        return `${start}if (${this.expression(args.IF)}) ${body("DO")} }`;
      case "if_else":
        return `${start}if (${this.expression(args.IF)}) ${body("DO")} } else ${body("ELSE")} }`;
      default: {
        const values = Object.entries(BLOCKS[node.type].args)
          .filter(([, { kind }]) => kind === "number" || kind === "text")
          .map(([name]) => `, ${this.expression(args[name])}`);
        return `${start}act(${at}${values.join("")});`;
      }
    }
  }

  private expression = (arg: Node["args"][string]): string => {
    if (arg === undefined) return "false"; // an empty place
    if (typeof arg !== "object") return `(${JSON.stringify(arg)})`;
    const a = this.expression(arg.args.A);
    const b = this.expression(arg.args.B);
    switch (arg.type) {
      case "variable":
        return `get(${JSON.stringify(arg.args.VAR)})`;
      case "less":
        return `(${a} < ${b})`;
      case "greater":
        return `(${a} > ${b})`;
      case "equal":
        return `same(${a}, ${b})`;
      case "and":
        return `(${a} && ${b})`;
      case "or":
        return `(${a} || ${b})`;
      case "not":
        return `(!${a})`;
      case "add":
        return `(${a} + ${b})`;
      case "subtract":
        return `(${a} - ${b})`;
      case "multiply":
        return `(${a} * ${b})`;
      case "divide":
        return `(${a} / ${b})`;
      case "random":
        return `random(${a}, ${b})`;
      default:
        return `sense(${this.index.get(arg)})`;
    }
  };
}

const key = ({ source, port }: { source: string; port?: number }) => `${source} ${port ?? ""}`;

function limited(node: Node, name: string, value: number): number {
  const { min = -Infinity, low = min, max = Infinity } = BLOCKS[node.type].args[name] as NumberArg;
  return Math.min(Math.max(Number.isNaN(value) ? low : value, low), max);
}
