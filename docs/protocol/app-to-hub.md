# Hub messages: app to hub

Status: approved by the owner (2026-12-24) (D-028 point 6), updated the same day with the live-mode decisions (D-028 points 17–27). Protocol version: 1.0.

The desktop app and the web creator pages send these messages to the hub. They are the same over USB, Bluetooth and Wi-Fi. The virtual hub in the simulator understands them too (D-014 stack 6). Values marked *(start value)* are first settings to tune on the sample boards.

## How a message looks

Each message is one short line of JSON text, so it is easy to read and test.

| Kind | Example |
|---|---|
| Request (app to hub) | `{"id":7,"do":"motor.drive","cm":30}` |
| Answer (hub to app) | `{"id":7,"ok":true}` or `{"id":7,"ok":false,"error":"busy"}` |
| Finished (hub to app) | `{"event":"done","id":7}` |
| Event (hub to app) | `{"event":"button","button":"ok","pressed":true}` |

- Actions that take time (drive, turn, servo move, note, melody) answer at once, then send `done` at the end. If something stopped them early, `done` also carries `"stopped":true` and a `why`: `replaced` (a new action for the same part), `stuck` (a turn that didn't move), `stop` or `lost` (contact). This lets the app highlight the running block.
- A new action for a part that is still busy replaces the old one. The parts are: the motors, each servo, and the sound.
- **USB:** each message starts with the byte `0x1E` and ends with a new line, because a learner's `Serial.print` text uses the same cable. The app shows everything else in the Serial Monitor. Speed: 115,200 baud; the app switches to 921,600 only for sending files (`usb.speed`).
- **Bluetooth:** the same as USB, cut into pieces that fit in Bluetooth packets. Service `8ef59903-217a-45af-9cf4-28a9995b1e8e`; the app writes to `8ef59904-…` and listens to `8ef59905-…` (the rest of the number is the same). No Bluetooth pairing.
- **Wi-Fi:** WebSocket at `/ws`, one message per frame.
- Longest message: 2,048 bytes *(start value)*.

## Connecting

| `do` | Values | Answer |
|---|---|---|
| `hello` | `app` (the computer's name, shown on the hub), `protocol`, `key` (Bluetooth, if the hub gave one before) | `name`, `protocol`, `firmware`, `nano`, `mode` (`launcher` or `program`), `card` (true or false), `hubOn`, `paired` |
| `pair` | `app` | the hub shows "Connect?"; the event `pair` then says `accepted` true or false, and gives the `key` for next time |
| `ping` | none | none |
| `usb.speed` | `baud`: 115200 or 921600 | none, still at the old speed; then both sides change. After 2 seconds of silence the hub goes back to 115,200 |
| `bye` | none | none |

- Bluetooth: only `hello`, `pair` and `bye` work until the learner presses OK on the hub. The hub remembers that computer for next time by its `key`: 32 letters and digits, different for each hub (D-028 points 7 and 32–39). If `hello` answers `paired` false, the app sends `pair`. USB needs no OK, because the cable shows which hub it is. Wi-Fi uses the hub's password.
- Over USB, `hello` comes first; anything else gets `not-paired`. Holding OK on the hub ends the connection: the hub sends the event `disconnected`, and only a new `hello` connects again. Over Bluetooth the hub also forgets the computer's key.
- One controller at a time: a second app or page gets the error `busy`.
- The app sends `ping` every second when it has nothing else to send. After 2 seconds of silence *(start value)*, the hub stops the motors, servos and sound (D-014 stack 6). The next message simply continues. When a Bluetooth link ends, everything stops at once, and the app starts again with `hello`.
- "Connect?" goes away after 30 seconds and counts as no. The hub ends a Bluetooth link after a no, after `bye`, and when nobody uses it for 10 seconds *(start value)*.

## Live-mode actions

| `do` | Values |
|---|---|
| `stop` | none. Stops motors, servos and sound at once |
| `end` | none. The blocks ended by themselves: motors and sound stop, the servos hold their position |
| `motor.drive` | `cm` (negative = backwards), `speed` 1–100 (optional, 50) |
| `motor.turn` | `deg` (positive = right), `speed` (optional, 50) |
| `motor.run` | `left`, `right`, each −100 to 100; runs until `motor.stop` |
| `motor.stop` | none |
| `motor.testDrive` | none. Short fixed drive for measuring (D-028 point 5) |
| `motor.setDistance` | `cm` measured by the learner; the hub remembers it |
| `servo.move` | `servo` 1 or 2, `angle` 0–180, `ms` (optional, for a slow move) |
| `servo.off` | `servo` |
| `face.show` | `face`: `calm`, `happy`, `laughing`, `sad`, `angry`, `surprised`, `sleepy`, `love`, `dizzy` or `wink` |
| `face.value` | `source`: `distance`, `line`, `motion` or `battery`; `port` when needed. The hub keeps the value on the screen up to date |
| `face.radar` | `servo`, `port`; the hub sweeps and draws the radar itself. A servo action for the same servo, or another `face` message, ends it |
| `sound.note` | `note` (for example `C4`, `F#5` or `Bb3`; `-` is silence), `ms` |
| `sound.melody` | `notes`: a list of up to 128 `[note, ms]` |
| `sound.stop` | none |
| `port.setup` | `port` 1–5, `device`: `distance`, `line`, `pins` or `none` |
| `pin.mode` / `pin.write` / `pin.pwm` | `pin` (for example `PORT1_A`) and `mode` or `value` |
| `read` | `source`: `distance`, `line`, `motion`, `battery`, `button` or `pin`, and `port` or `pin` when needed. The answer carries `value` |
| `watch` | `list` of up to 8 sources, each like in `read` (`{"source":"distance","port":2}`), `everyMs` (at least 50, *start value*). The hub then sends `values` events by itself; an empty list stops them |

Values: `distance` is in cm, and 400 when nothing is in range; `line` is true on a dark line (the sensor is on signal 1 (A) of its port); `motion` is how many degrees the robot has turned since `hello` (positive = right); `battery` is 0–100; `button` is `left`, `ok`, `right` or `none`; `pin` is 0 or 1, or 0–1023 for an analog pin. Pin modes: `off`, `input`, `pullup`, `output`, `pwm` and `analog`.

## Events from the hub

| `event` | Values |
|---|---|
| `done` | `id`, `stopped`, `why` |
| `disconnected` | none. Someone held OK on the hub |
| `pair` | `accepted`, `key` |
| `button` | `button`: `left`, `ok` or `right`; `pressed` |
| `motion` | `kind`: `pickup`, `shake` or `bump` |
| `values` | `values`: the watched values, in the order of the list; `null` if one can't be read |
| `battery` | `cell1` and `cell2` in volts, `state`: `ok`, `low` or `stopped` |
| `power` | `hubOn`. False makes the app show its hub-off warning (D-009) |
| `port` | `port`, `problem`: `missing` or `wrong` |
| `program` | `state`: `started`, `ended` or `crashed`; `name` |

## Slots, files and settings

Files and slots work over USB or Wi-Fi, not Bluetooth (D-014). They work only while the hub is in the Launcher, which keeps programs smaller. The app sends `launcher` first when a program is running.

| `do` | Values |
|---|---|
| `launcher` | none. Leaves the program and returns to the Launcher. Over USB the app restarts the hub with the cable's reset wire instead, which also works when a program hangs: every restart begins in the Launcher |
| `slot.list` | none |
| `slot.run` | `slot` |
| `file.list` | `path` |
| `file.read` | `path`, `from`. The answer carries one piece of `data` |
| `file.write` | `path`, `from`, `data` (one piece, up to 1,024 bytes, as base64 text) |
| `file.finish` | `path`, `size`, `check`. The new copy replaces the old one only if the check is right (safe saving, D-014) |
| `file.delete`, `file.rename` | `path`, and `to` for a new name |
| `card.info` | none. Size and free space |
| `card.format` | `confirm: true` |
| `settings.get`, `settings.set` | `language` |
| `wifi.info` | none. Name and password, answered over USB only |

`/system` is protected: writing, renaming or deleting there gives the error `protected` (D-014). One exception: after formatting or on a new card, the app itself puts the default `/system` files back, with `"restore":true` in `file.write` and `file.finish`. The file tree never offers this to the learner.

Hub updates and "Restore hub" (D-028) don't use these messages. The app writes them over USB with esptool, so they work even when the hub firmware is broken.

## Errors

`unknown` (the hub doesn't know this message), `bad-value`, `busy`, `not-paired`, `hub-off`, `battery-low`, `no-card`, `card-full`, `not-found`, `protected`, `no-device`, `wrong-mode`, `failed`.

`busy` for a distance sensor means it was just set up and has no value yet: the app asks again a moment later.

The app turns each one into a friendly sentence from its translation files (D-016).

## Versions

- The version has two numbers, for example 1.0. New messages raise the second number. A change that breaks old messages raises the first.
- Both sides ignore values they don't know, so small differences do no harm.
- If the first numbers differ, the app offers the hub update (D-028 point 9), and only `hello` works until then.

## Not in this version

Messages for later kits (for example the web creator's own widgets, Bluetooth phone pages, speed sensors and MQTT) are added when each kit starts.
