// The runtime of a phone page: connects the buttons to the hub, with the messages of
// docs/protocol/app-to-hub.md. It runs on the phone, so it is plain JavaScript without libraries.

const RETRY_MS = 2000; // D-028 point 52
const PING_MS = 1000;
const LOST_MS = 4000; // nothing arrives for so long: the phone is out of reach
const WATCH_MS = 100;
const OLD_MS = 1500; // a sensor without a value for so long isn't there
const NOTICE_MS = 4000;
// The robot can't do this one thing, but the rest can go on (D-028 point 23).
const GO_ON = ["no-card", "bad-card", "not-found", "no-device", "stuck"];

let settings;
let socket;
let ready = false; // this phone drives
let hubOff = false;
let speed = 50;
let lastId = 0;
let lastSent = 0;
let lastHeard = 0;
let retry;
let notice;
const answers = new Map(); // by the message's number
const done = new Map();
const values = new Map(); // "distance 2" -> { value, at }
const hubButtons = new Set();
const buttons = new Map();
const running = new Set(); // the threads

const sleep = (ms) => new Promise((go) => setTimeout(go, ms));
const near = (value) => Math.round(value * 100) / 100;

// ---- for page.js ----
export const limit = (value, low, max) => Math.min(Math.max(Number.isNaN(value) ? low : value, low), max);
export const same = (a, b) => Math.fround(a) === Math.fround(b); // like the robot's numbers
export function random(a, b) {
  const low = Math.round(Math.min(a, b));
  return low + Math.floor(Math.random() * (Math.round(Math.max(a, b)) - low + 1));
}
export function button(id, does) {
  buttons.set(id, { does, element: document.getElementById(id) });
}
export function start(chosen) {
  settings = chosen;
  for (const one of buttons.values()) listen(one);
  document.addEventListener("contextmenu", (event) => event.preventDefault());
  // Another phone can drive while this one shows something else.
  document.addEventListener("visibilitychange", () => (document.hidden ? leave() : connect()));
  addEventListener("pagehide", leave);
  setInterval(() => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    if (Date.now() - lastHeard > LOST_MS) return lost();
    if (ready && Date.now() - lastSent >= PING_MS - 100) void request("ping");
  }, PING_MS / 2);
  connect();
}

// ---- the buttons ----
function listen(one) {
  const { element, does } = one;
  let finger;
  const press = (event) => {
    if (finger !== undefined || !ready) return;
    finger = event.pointerId;
    element.setPointerCapture(finger);
    element.classList.add("held");
    // While its blocks still run, another press does nothing (D-028 point 65).
    if (one.pressed && !one.pressed.over) return;
    if (one.letGo) one.letGo.over = true;
    one.pressed = run(does.pressed);
  };
  one.release = () => {
    if (finger === undefined) return;
    finger = undefined;
    element.classList.remove("held");
    if (!does.letGo || !ready) return;
    if (one.pressed) one.pressed.over = true;
    one.letGo = run(does.letGo);
  };
  element.addEventListener("pointerdown", press);
  for (const end of ["pointerup", "pointercancel", "lostpointercapture"])
    element.addEventListener(end, (event) => event.pointerId === finger && one.release());
}

const ENDED = Symbol("ended");
function run(blocks) {
  const thread = { over: false };
  running.add(thread);
  void blocks(robotFor(thread))
    .catch((error) => {
      if (error !== ENDED) console.error(error);
    })
    .then(() => {
      thread.over = true;
      running.delete(thread);
    });
  return thread;
}

// ---- what a block can do ----
function robotFor(thread) {
  const go = () => {
    if (thread.over) throw ENDED;
  };
  const trouble = (error, message, what) => {
    tell(sentence(error, message, what));
    if (!GO_ON.includes(error)) thread.over = true;
  };
  const act = async (message, what, wait) => {
    go();
    const answer = await request(message, what);
    if (!answer.ok) trouble(answer.error, message, what);
    else if (wait) {
      const { why } = await new Promise((end) => done.set(answer.id, end));
      if (why === "stuck") trouble("stuck");
      if (why === "lost") thread.over = true;
    }
    go();
  };
  const sensor = (name, what) => {
    const seen = values.get(name);
    if (seen && Date.now() - seen.at < OLD_MS) return seen.value;
    trouble("no-device", "watch", what);
    throw ((thread.over = true), ENDED);
  };
  return {
    forward: (cm) => act("motor.drive", { cm: near(cm), speed }, true),
    backward: (cm) => act("motor.drive", { cm: near(-cm), speed }, true),
    turnRight: (deg) => act("motor.turn", { deg: near(deg), speed }, true),
    turnLeft: (deg) => act("motor.turn", { deg: near(-deg), speed }, true),
    setSpeed(chosen) {
      go();
      speed = Math.trunc(chosen);
    },
    drive: (left, right) => act("motor.run", { left: Math.trunc(left), right: Math.trunc(right) }),
    stop: () => act("motor.stop"),
    servo: (servo, angle) => act("servo.move", { servo, angle: Math.trunc(angle) }, true),
    showFace: (face) => act("face.show", { face }),
    showValue: (source, port) => act("face.value", { source, port }),
    showRadar: (servo, port) => act("face.radar", { servo, port }),
    note: (note, seconds) => act("sound.note", { note, ms: Math.trunc(seconds * 1000) }, true),
    melody: (notes) => act("sound.melody", { notes }, true),
    async wait(seconds) {
      go();
      await sleep(seconds * 1000);
      go();
    },
    /** Between two rounds of a loop. */
    async next() {
      go();
      await sleep(10);
      go();
    },
    distance: (port) => sensor(`distance ${port}`, { source: "distance", port }),
    lineSeen: (port) => sensor(`line ${port}`, { source: "line", port }),
    turned: () => sensor("motion ", { source: "motion" }),
    held: (name) => hubButtons.has(name),
  };
}

// ---- the messages ----
function request(message, what = {}) {
  if (!socket || socket.readyState !== WebSocket.OPEN) return Promise.resolve({ ok: false, error: "lost" });
  const id = ++lastId;
  lastSent = Date.now();
  socket.send(JSON.stringify({ id, do: message, ...what }));
  return new Promise((answered) => answers.set(id, answered));
}

function heard(text) {
  lastHeard = Date.now();
  const message = JSON.parse(text);
  if (message.event === undefined) {
    answers.get(message.id)?.(message);
    answers.delete(message.id);
    // Another phone or the app has the robot now.
    if (ready && (message.error === "not-paired" || message.error === "busy")) {
      waiting();
      void hello();
    }
    return;
  }
  // After the answer, also when both arrive together.
  if (message.event === "done") setTimeout(() => (done.get(message.id)?.(message), done.delete(message.id)));
  else if (message.event === "values") message.values.forEach((value, i) => value !== null && values.set(watched[i], { value, at: Date.now() }));
  else if (message.event === "button") hubButtons[message.pressed ? "add" : "delete"](message.button);
  else if (message.event === "power") power(message.hubOn);
  else if (message.event === "disconnected") {
    // Someone held OK on the hub, so this page doesn't connect again by itself.
    leave();
    say(settings.words.tapToConnect);
    addEventListener("pointerdown", connect, { once: true });
  }
}

let watched = [];
async function hello() {
  const here = socket;
  const answer = await request("hello", { app: settings.words.phone, protocol: settings.protocol });
  if (here !== socket) return;
  if (!answer.ok) {
    if (answer.error === "lost") return;
    say(answer.error === "busy" ? settings.words.busy : sentence(answer.error));
    retry = setTimeout(hello, RETRY_MS);
    return;
  }
  if (parseInt(answer.protocol) !== parseInt(settings.protocol)) return say(settings.words["needs-update"]);
  speed = 50;
  hubButtons.clear();
  values.clear();
  for (const { port, device } of settings.sensors) await request("port.setup", { port, device });
  const list = settings.sensors.map(({ port, device }) => ({ source: device, port }));
  if (settings.turned) list.push({ source: "motion" });
  watched = list.map(({ source, port = "" }) => `${source} ${port}`);
  if (list.length) {
    await request("watch", { list, everyMs: WATCH_MS });
    // The first values: a distance sensor needs a moment.
    for (const end = Date.now() + OLD_MS; watched.some((name) => !values.has(name)) && Date.now() < end; ) await sleep(20);
  }
  if (here !== socket || socket.readyState !== WebSocket.OPEN) return;
  ready = true;
  document.body.classList.remove("waiting");
  say("");
  power(answer.hubOn);
}

function connect() {
  removeEventListener("pointerdown", connect);
  if (socket || document.hidden) return;
  clearTimeout(retry);
  waiting();
  say(settings.words.connecting);
  const mine = (socket = new WebSocket(`ws://${location.host}/ws`));
  lastHeard = Date.now();
  mine.onopen = () => mine === socket && void hello();
  mine.onmessage = ({ data }) => mine === socket && heard(data);
  mine.onclose = () => mine === socket && lost();
}

/** Everything that runs on this phone ends. The hub stops the robot by itself. */
function waiting() {
  ready = false;
  document.body.classList.add("waiting");
  for (const thread of running) thread.over = true;
  for (const one of buttons.values()) one.release();
}
function leave() {
  clearTimeout(retry);
  waiting();
  const old = socket;
  socket = undefined;
  old?.close();
  for (const waits of [answers, done]) {
    for (const answered of waits.values()) answered({ ok: false, error: "lost", why: "lost" });
    waits.clear();
  }
}
function lost() {
  leave();
  say(settings.words.lost);
  retry = setTimeout(connect, RETRY_MS);
}

// ---- the words at the top ----
function power(on) {
  hubOff = !on;
  if (ready) say(hubOff ? settings.words["hub-off"] : "");
}
function say(words) {
  clearTimeout(notice);
  document.getElementById("message").textContent = words;
}
/** For a moment. */
function tell(words) {
  if (!ready || hubOff) return;
  say(words);
  notice = setTimeout(() => say(""), NOTICE_MS);
}
function sentence(error, message, what) {
  const { words } = settings;
  if (error === "no-device" && (message === "motor.turn" || what?.source === "motion")) return words["motion-sensor"];
  if (message === "face.show" && error === "no-card") return words["face-no-card"];
  if (message === "face.show" && error === "not-found") return words["face-no-pictures"];
  return words[error] ?? words.failed;
}
