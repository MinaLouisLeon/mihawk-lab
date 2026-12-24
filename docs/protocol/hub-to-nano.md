# Port protocol: hub (ESP32) to Nano

Status: approved by the owner (2026-12-24) (D-028 point 6). Protocol version: 1.0.

The hub asks, the Nano answers. Kids never see these messages (D-004). Values marked *(start value)* are first settings to tune on the sample boards.

## How a message travels

- I²C, 100 kHz, through the level converter. Nano address: `0x2D`. It is not the address of the MPU6050 (`0x69`) or of any I²C part chosen for Kits 2–4 so far. Check this again when a part is added.
- At most 32 bytes per message, the size of the Nano's I²C buffer.
- Numbers of 2 bytes are sent low byte first.

| Direction | Bytes |
|---|---|
| Hub to Nano | command, sequence number, values, check byte |
| Nano to hub (read right after) | the same sequence number, result, answer values, check byte |

- The check byte (CRC-8) finds messages damaged by noise. The hub sends a damaged message again, up to 3 times. The Nano never runs the same sequence number twice in a row.
- "New event" line: the Nano pulls it low when something changed, and releases it when the hub reads `STATUS`. So the hub doesn't need to ask all the time.
- Slow work (measuring a distance, timing a pulse) runs in the background on the Nano. The hub reads the result later and never waits on the wires.

## Pin and device numbers

- Pins: `PORT1_A` = 0, `PORT1_B` = 1, `PORT2_A` = 2, and so on up to `PORT5_B` = 9 (D-028 point 4).
- Servos: `SERVO1` = 0, `SERVO2` = 1.
- Pin modes: 0 off, 1 input, 2 input with pull-up, 3 output, 4 PWM output, 5 analog input (A pins of ports 1–4 only).
- Port devices: 0 none, 1 separate pins (used for the line sensor and raw code), 2 distance sensor (HC-SR04). Later kits add more numbers, for example speed sensors and DHT11.

## Commands

| No. | Name | Values | Answer |
|---|---|---|---|
| `0x01` | `HELLO` | none | protocol version (2 bytes: main, small), Nano firmware version (3 bytes), reason for the last restart |
| `0x02` | `STATUS` | none | flags, on/off state of the 10 pins (2 bytes), ports with a new value (1 bit each), ports with a problem (1 bit each) |
| `0x03` | `BATTERY` | none | cell 1 in mV (2 bytes), cell 2 in mV (2 bytes) |
| `0x04` | `STOP` | none | none. Servos off, all port pins back to "off" |
| `0x05` | `SLEEP` | none | none. The Nano stops everything and sleeps until the hub restarts it with the reset wire |
| `0x10` | `PORT_SETUP` | port 1–5, device | none |
| `0x11` | `PORT_READ` | port 1–5 | device, value (2 bytes; distance in mm), age of the value in ms (2 bytes), problem |
| `0x20` | `PIN_MODE` | pin, mode | none |
| `0x21` | `PIN_WRITE` | pin, 0 or 1 | none |
| `0x22` | `PIN_PWM` | pin, 0–255 | none |
| `0x23` | `PINS_READ` | none | on/off state of the 10 pins (2 bytes), analog values of ports 1–4 (4 × 2 bytes, 0–1023) |
| `0x24` | `PULSE_MEASURE` | pin, level 0 or 1, longest wait in ms (2 bytes) | none. The result comes with `PULSE_RESULT` |
| `0x25` | `PULSE_RESULT` | none | ready or not, length in µs (4 bytes; 0 = no pulse) |
| `0x26` | `PULSE_SEND` | pin, level 0 or 1, length in µs (2 bytes) | none |
| `0x30` | `SERVO_MOVE` | servo, position in µs (2 bytes), time for the move in ms (2 bytes, 0 = at once) | none |
| `0x31` | `SERVO_OFF` | servo | none |

`STATUS` flags, from the lowest bit: ports need setting up (just restarted, or contact was lost), a pulse result is ready, servo 1 still moving, servo 2 still moving, battery reading ready.

Results: 0 done, 1 unknown command, 2 wrong value, 3 not possible on this pin or port, 4 damaged message.

Problems of a port: 0 none, 1 no answer from the sensor, 2 a pin changes too fast (the Nano stops timing it, so it can't block the Nano). A distance of 65535 means nothing in range.

## Rules

1. **Start:** the hub sends nothing until its power check says the hub is on (D-009). Then it sends `HELLO`.
2. **Versions:** if the Nano doesn't answer, or its firmware is not the one inside the hub firmware, the hub updates it (D-028 point 9), then sends `HELLO` again. The update uses the update wires, not these messages. The hub sends `STOP` first.
3. **Lost contact:** if the Nano hears nothing for 2 seconds *(start value)*, it turns the servos off and the port outputs off, and sets the "ports need setting up" flag. The hub reads `STATUS` at least every 0.5 seconds *(start value)*.
4. **Nano restarted by itself:** the same flag tells the hub to set up the ports again.
5. **Distance sensor:** measured about 15 times a second *(start value)*. If several ports have one, the Nano measures them one after the other, so they don't hear each other.
6. **`pulseIn` in raw code:** the messages are slower than an echo, which can start before `PULSE_MEASURE` arrives. So the Nano always notes the last pulse on its input pins, and `PULSE_MEASURE` also counts a pulse that started after the last `PIN_WRITE` or `PULSE_SEND` on the same port, if that was less than 50 ms ago *(start value)*. Verify by testing on the sample boards (D-020).
7. **Battery:** the Nano only measures. The hub decides when to warn and stop (D-028 point 10).

## Limit: finding a missing sensor

- Distance sensor: the Nano notices when it is missing, because no echo pulse comes back.
- Line sensor: it sends only on or off and has no ID, so the Nano can't always tell a missing sensor from a dark or light floor. The wrong-port warning (D-006) can't be certain for this sensor.
