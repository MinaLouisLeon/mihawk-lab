# Kit 1 blocks

Status: **waiting for the owner's approval** (D-029 point 3). No block here is built before that. The block style is approved (2026-12-24); the blocks in the pictures are samples.

Pictures of every block: `12-blocks-picture-mode.png`, `13a-blocks-block-mode.png` and `13b-blocks-block-mode.png` (made by `draw_blocks.py`). The category colours and the small pictures on the Picture mode blocks are part of the proposal.

The list comes from the Kit 1 skills, hardware and robots (D-018), the hub messages (`docs/protocol/app-to-hub.md`) and the commands of the hub library (D-028 points 59–66). Where those leave something open, the block names a question (Q1, Q2, …) from the end of this file.

How to read the tables:

- **Modes:** P = Picture mode, B = Block mode.
- **Live:** what happens when the learner presses Run. The words in `code` are the hub messages.
- **C++:** what "Save to robot" makes. **No name yet** = the hub library has no approved command for it (Q1).
- **In brackets** = the value a new block starts with.
- The numbers' limits are proposals (Q2). The hub itself accepts more: up to 10,000 cm and 36,000 degrees.

## Start

| Block | Modes | Fields | Live | C++ |
|---|---|---|---|---|
| when Run is pressed | P, B | none | Runs the blocks under it. On the robot: when the program starts | the body of `setup()`; at its end `Mihawk::blocksEnded();` (D-028 point 63) |
| when button (left) is pressed | P, B | left, OK, right | event `button`. A press while its blocks still run does nothing | `whenPressed(BUTTON_LEFT, part1);` |
| when the robot is (shaken) | P, B | picked up, shaken, bumped | event `motion` | **No name yet** |

Holding OK keeps its own meaning: it stops everything (D-028 points 20 and 63).

## Move

| Block | Modes | Fields | Live | C++ |
|---|---|---|---|---|
| move forward (30) cm | P, B | 1–500 | `motor.drive`, waits until done | `robot.forward(30);` |
| move back (30) cm | P, B | 1–500 | `motor.drive` with minus cm | `robot.backward(30);` |
| turn right (90) degrees | P, B | 1–360 | `motor.turn`, waits until done | `robot.turnRight(90);` |
| turn left (90) degrees | P, B | 1–360 | `motor.turn` with minus degrees | `robot.turnLeft(90);` |
| set speed to (50) % | B | 1–100 | the app adds this speed to the next moves and turns | the second value: `robot.forward(30, 80);` (Q3) |
| start driving, left (50) right (50) | B | −100 to 100 each | `motor.run`, goes on at once | `robot.drive(50, 50);` |
| start driving (forward) | P | forward, back, curve left, curve right | `motor.run`, goes on at once | `robot.drive(50, 50);`, curves with fixed values (Q4) |
| stop driving | P, B | none | `motor.stop` | `robot.stop();` |

## Servo

| Block | Modes | Fields | Live | C++ |
|---|---|---|---|---|
| turn servo (1) to (90) degrees | P, B | servo 1 or 2; 0–180 | `servo.move`, waits until done | `servo1.move(90);` |

## Face

| Block | Modes | Fields | Live | C++ |
|---|---|---|---|---|
| show face (happy) | P, B | calm, happy, laughing, sad, angry, surprised, sleepy, love, dizzy, wink | `face.show`, goes on at once | `face.show(HAPPY);` |
| show (distance) on the screen, port (1) | P, B | distance, line, turned degrees, battery; port 1–5 for distance and line | `face.value`; the hub keeps it up to date | **No name yet** |
| show radar, servo (1), port (1) | P, B | servo 1 or 2; port 1–5 | `face.radar`; the hub moves the servo until another face or servo block | **No name yet** |

## Sound

| Block | Modes | Fields | Live | C++ |
|---|---|---|---|---|
| play note (C4) for (0.5) seconds | P, B | the notes of the small piano (Q5); 0.1–5 seconds | `sound.note`, waits until done | `sound.note("C4", 500);` |
| play melody (my notes) | P, B | up to 128 notes, recorded on the small piano (D-018) | `sound.melody`, waits until done | one `sound.note(…)` line for each note |

## Control

| Block | Modes | Fields | Live | C++ |
|---|---|---|---|---|
| wait (1) seconds | P, B | 0.1–60 | the app waits | `delay(1000);` |
| repeat (4) times | P, B | 1–100 | the app | `for (int i = 0; i < 4; i++) { … }` |
| repeat forever | P, B | none | the app, until Stop | `while (true) { … delay(1); }` |
| do at the same time | B | 2 places for blocks | the app runs both and waits for both | `together(part1, part2);` |
| wait until ⟨…⟩ | B | a yes-or-no block | the app looks at the watched values | `while (!(…)) delay(1);` |
| wait until (something is near), port (1) | P | near, not near, line, no line; port 1–5 (Q6) | the same, with `watch` | `while (!(sonar1.distance() < 20)) delay(1);` |
| repeat until ⟨…⟩ | B | a yes-or-no block | the app | `while (!(…)) { … delay(1); }` |
| if ⟨…⟩ then | B | a yes-or-no block | the app | `if (…) { … }` |
| if ⟨…⟩ then, else | B | a yes-or-no block | the app | `if (…) { … } else { … }` |
| write (hello) in the Serial Monitor | B | words, a number or a value | the app writes it in the Serial Monitor itself | `Serial.println("hello");` (Q7) |

Two "when Run is pressed" stacks in one project run at the same time, up to 4: `together(part1, part2);`. In Picture mode this is how two things happen at once.

## Sense

These blocks go inside others, only in Block mode.

| Block | Shape | Fields | Live | C++ |
|---|---|---|---|---|
| distance on port (1) | number, cm | port 1–5 | `watch` `distance`; 400 when nothing is near | `DistanceSensor sonar1(1);` once at the top, then `sonar1.distance()` |
| line seen on port (1)? | yes or no | port 1–5 | `watch` `line` | `LineSensor line1(1);` once at the top, then `line1.seen()` |
| button (left) held? | yes or no | left, OK, right | the `button` events | **No name yet** |
| degrees turned | number, right is plus | none | `watch` `motion`, counted from Run | **No name yet** (Q8) |

Before Run, the app sets up each port that a block uses (`port.setup`). One port with two different sensors is marked on the blocks, and Run waits until it is corrected.

## Numbers

Only in Block mode.

| Block | Shape | Live | C++ |
|---|---|---|---|
| ( ) < ( ), ( ) = ( ), ( ) > ( ) | yes or no | the app | `<`, `==`, `>` |
| ⟨ ⟩ and ⟨ ⟩, ⟨ ⟩ or ⟨ ⟩, not ⟨ ⟩ | yes or no | the app | `&&`, `\|\|`, `!` |
| ( ) + ( ), ( ) − ( ), ( ) × ( ), ( ) ÷ ( ) | number | the app | `+`, `-`, `*`, `/`, always with decimals |
| random number from (1) to (10) | number | the app | `random(1, 11)` (Q9) |

## Variables

Only in Block mode (Q6). Variables hold numbers.

| Block | Live | C++ |
|---|---|---|
| Make a variable (a button, then a name in any language) | the app | `float value1 = 0;` with the learner's name beside it as a comment |
| (score) | the app | `value1` |
| set (score) to (0) | the app | `value1 = 0;` |
| change (score) by (1) | the app | `value1 += 1;` |

## Phone page buttons

The phone page has only buttons in Kit 1 (D-029 point 12). Each button has two start blocks:

| Block | When | C++ |
|---|---|---|
| when pressed | the finger goes down | none: the page sends the hub messages itself, from the Launcher (D-028 point 66) |
| when let go | the finger goes up | none |

Under them: the Move, Servo, Face and Sound blocks of the project's mode (Q10).

## Do the blocks cover Kit 1?

| Coding skill (D-018) | Picture mode | Block mode |
|---|---|---|
| sequences | blocks side by side | blocks under each other |
| loops | repeat, repeat forever | also repeat until |
| events | the 3 start blocks | the same |
| conditions | wait until | also if, if-else, repeat until |
| simple variables | not there (Q6) | yes |
| debugging | the running block is marked | also Step, the Serial Monitor and "write" |
| parallel actions | two start blocks | also "do at the same time" |

| Robot (D-018) | Picture mode | Block mode |
|---|---|---|
| 1. Hello Robot | when button pressed, show face, play note | the same |
| 2. Driver car | repeat 4: move forward, turn right | the same |
| 3. Obstacle avoider | repeat forever: start driving, wait until near, stop driving, turn right | if distance < 20 |
| 4. Line follower | repeat forever: curve left, wait until line, curve right, wait until no line | if line seen, else |
| 5. Robot pet | when shaken; wait until near; turn servo, show face | the same, with if |
| 6. Radar scanner | show radar | the same |
| 7. Gripper bot | turn servo 1 and 2 | the same |
| 8. Dancing robot | two start blocks: moves and melody | do at the same time |
| 9. Phone remote car | phone page buttons | the same |
| 10. Sumo or rescue | the blocks above | the blocks above |

Robots 3, 4 and 10 were only checked on paper, not on a real robot.

## Questions for the owner

Each has a recommendation, not a decision.

1. **Commands with no name yet.** The hub library needs approved names before "Save to robot" works for: when picked up, shaken or bumped; a value on the screen; the radar; a held button; and degrees turned. Recommended: the firmware side proposes the names. Until then these blocks work with Run, and "Save to robot" says which block it can't save yet.
2. **Limits.** Are the numbers in the tables right for children: 500 cm, 360 degrees, 100 repeats, 60 seconds? Recommended: yes. A bigger number changes to the limit.
3. **Speed.** The decisions make speed optional, but don't say how a child chooses it. Recommended: one block, "set speed", only in Block mode; Picture mode always uses 50 %. The other way: a speed field in each move block, which makes four blocks longer.
4. **Curves in Picture mode.** The line follower and the obstacle avoider need a robot that keeps driving. Recommended: one block with four pictures. The curve values (one wheel 50, the other 20) are start values, to test on a real robot.
5. **The small piano.** Its size isn't decided. Recommended: one octave with the black keys, C4 to C5 (13 keys), in both modes, and note names only in Block mode.
6. **How much Picture mode has.** Recommended: "wait until" as its only condition, with "near" meaning closer than 20 cm, and no if, no variables and no numbers inside numbers. A child who needs more changes the project to Block mode. This leaves "simple variables" to Block mode.
7. **A block for the Serial Monitor.** The Serial Monitor is decided for Block mode, but not a block that writes in it. Recommended: yes, because otherwise it stays empty in live mode.
8. **Degrees turned.** The hub measures it, and can show it on the screen. Is it also a block value? Recommended: yes, only in Block mode, for "gyro feedback" (D-018). Without it, one block less.
9. **Random numbers.** Not named in the decisions. Recommended: yes, only in Block mode, for games and the pet.
10. **Phone buttons.** Recommended: "when pressed" and "when let go", so a car drives only while the finger is down. If nothing is under "when let go", the driving stops by itself, for safety.
11. **When does a program end?** Recommended: with only "when Run" blocks, at the end of the last one. With a button or motion start block, it goes on until Stop, or until OK is held on the hub.
12. **The categories and their names.** Recommended for Block mode: Start, Move, Servo, Face, Sound, Control, Sense, Numbers, Variables. For Picture mode: Start, Move, Servo, Face, Sound, Control. The approved pictures show samples with 6 and 4.
13. **Blocks left out on purpose.** The hub can also move a servo slowly, release a servo and stop a sound, and read the battery as a number. Recommended: leave them out of Kit 1; Stop already releases the servos, and the battery can be shown on the screen. Own blocks ("my blocks") aren't in the Kit 1 skills either.
14. **The port in a new block.** The block starts with port 1. Recommended: the app remembers the last port chosen for that sensor in the project, so the child sets it once.
