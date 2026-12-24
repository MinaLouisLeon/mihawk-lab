// Runs small learner programs with the real hub library on the pretend robot (program.test.mjs).
// Usage: program <name> [<ms>:<what>=<value> ...]   things that happen while it runs
// Time is pretended too: it only moves on while every part of the program waits.
#include <Mihawk.h>
#include <Program.h>
#include <stdlib.h>
#include <condition_variable>
#include <map>
#include <mutex>
#include <string>
#include <thread>
#include <vector>
#include "../robot/pretend.h"

using namespace Mihawk;
using namespace MihawkRobot;

static PretendRobot<Parts> parts;
static Power power = {true, false, false, 4000, 4000, 80};
static bool sensor = true, nanoReady = true;
static float leanX = 0, liftZ = 1;  // g

struct Event {
  uint32_t at;
  std::string what;
  int value;
};
static std::vector<Event> events;

// Only one task runs at a time. The one that waits the shortest goes on first.
struct PretendHub : Mihawk::Host {
  std::mutex mutex;
  std::condition_variable next;
  std::map<int, uint32_t> waiting;  // task, until when
  int running = 0, last = 0;
  int locks = 0, tasksLeft = 100;

  void lock() override { locks++; }
  void unlock() override { locks--; }
  uint32_t now() override { return ::now; }
  void wait(uint32_t ms) override {
    if (locks) fail("waits while it has the lock");
    const int me = running;
    waiting[me] = ::now + ms;
    letOthers(me);
  }
  bool start(Mihawk::Function run, std::atomic<bool> &busy) override {
    if (!tasksLeft) return false;
    tasksLeft--;
    const int id = ++last;
    waiting[id] = ::now;
    std::thread([this, id, run, &busy] {
      {
        std::unique_lock<std::mutex> l(mutex);
        next.wait(l, [&] { return running == id; });
      }
      run();
      busy = false;
      choose();
      next.notify_all();
    }).detach();
    return true;
  }
  void letOthers(int me) {
    choose();
    next.notify_all();
    std::unique_lock<std::mutex> l(mutex);
    next.wait(l, [&] { return running == me; });
  }
  void choose();
  static void fail(const char *why) {
    printf("%s\n", why);
    fflush(stdout);
    std::_Exit(1);
  }
} hub;

static Mihawk::Program theProgram(parts, hub);
Mihawk::Program &Mihawk::program() { return theProgram; }

static void happen(const Event &e) {
  if (e.what == "missing") parts.problem = parts.problems = static_cast<uint8_t>(e.value);
  else if (e.what == "nano") parts.nano = e.value;
  else if (e.what == "nanoReady") nanoReady = e.value;
  else if (e.what == "sensor") sensor = e.value;
  else if (e.what == "mm") parts.mm = static_cast<uint16_t>(e.value);
  else if (e.what == "analog") parts.analog[1] = static_cast<uint16_t>(e.value);
  else if (e.what == "pulse") parts.pulseUs = e.value;
  else if (e.what == "bits") parts.bits = static_cast<uint16_t>(e.value);
  else if (e.what == "x") leanX = e.value / 100.0f;
  else if (e.what == "z") liftZ = e.value / 100.0f;
  else if (e.what == "hold") theProgram.holding(static_cast<uint8_t>(e.value));
  else if (e.what == "press") theProgram.pressed(static_cast<ButtonName>(e.value));
  else if (e.what == "hub") power.hubOn = e.value;
  else if (e.what == "battery") power.low = e.value >= 1, power.empty = e.value >= 2;
  else if (e.what == "tasks") hub.tasksLeft = e.value;
  else PretendHub::fail("unknown event");
  theProgram.setPower(power, now);
}

// What the hub does by itself, every 10 ms.
static void services() {
  hub.lock();
  for (size_t i = 0; i < events.size(); i++)
    if (events[i].at + 1000 <= now) {
      happen(events[i]);
      events.erase(events.begin() + i--);
    }
  if (sensor) theProgram.motionReading(leanX, 0, liftZ, static_cast<float>(parts.drift - parts.turning()), now);
  else theProgram.motionFailed();
  theProgram.loop(nanoReady, now);
  static int view = 0;
  static bool off = false;
  if (const int v = theProgram.view(now); v != view) printf("%u view %d %d\n", now - 1000, view = v, theProgram.missingPort());
  if (theProgram.switchedOff() && !off) off = true, printf("%u over\n", now - 1000);
  hub.unlock();
}

void PretendHub::choose() {
  std::lock_guard<std::mutex> l(mutex);
  for (;;) {
    int best = -1;
    for (const auto &[id, until] : waiting)
      if (until <= ::now && (best < 0 || until < waiting[best])) best = id;
    if (best >= 0) {
      waiting.erase(best);
      running = best;
      return;
    }
    parts.step(0.001);
    if (++::now % 10 == 0) services();
    if (::now > 61000) fail("too long");
  }
}

static void tell(const char *what) {
  hub.lock();
  const auto s = theProgram.locked([](Actions &a, uint32_t) { return a.scene(); });
  printf("%u %s cm %.1f degrees %.1f power %d %d hz %d face %d %d\n", now - 1000, what, parts.cm, parts.degrees, parts.power.left, parts.power.right, parts.hz, s.kind, s.face);
  hub.unlock();
}
static void rest(uint32_t ms) { hub.wait(ms); }
static void tellScene(const char *what) {
  hub.lock();
  const auto s = theProgram.locked([](Actions &a, uint32_t) { return a.scene(); });
  printf("%s kind %d port %d known %d value %d\n", what, s.kind, s.port, s.known, s.value);
  hub.unlock();
}

// ---- The learner programs ----

static DistanceSensor sonar(2);
static LineSensor line(1);

static void dance() {
  servo1.move(90);
  servo1.move(0);
  tell("danced");
}
static void sing() {
  sound.note("A4", 1000);
  tell("sang");
}
static void drive20() { robot.forward(20); tell("drove"); }
static void spin() { robot.turnLeft(45); tell("spun"); }

static const std::map<std::string, void (*)()> PROGRAMS = {
  {"square", [] {
    for (int i = 0; i < 4; i++) {
      robot.forward(30);
      tell("side");
      robot.turnRight(90);
      tell("corner");
    }
  }},
  {"back", [] { robot.backward(20); tell("back"); robot.forward(20, 100); tell("fast"); }},
  {"avoid", [] {
    robot.drive(50, 50);
    while (sonar.distance() > 20) rest(20);
    robot.stop();
    tell("wall");
  }},
  {"forever", [] {
    robot.drive(50, 50);
    for (;;) {
      sonar.distance();
      rest(20);
    }
  }},
  {"read", [] { printf("distance %.1f\n", sonar.distance()); printf("line %d\n", line.seen()); }},
  {"long", [] { sonar.distance(); robot.forward(200); tell("arrived"); robot.forward(10); tell("on"); }},
  {"turn", [] { robot.turnRight(90); tell("turned"); robot.forward(10); tell("drove"); }},
  {"both", [] { together(dance, sing); tell("both"); }},
  {"four", [] { together(dance, sing, drive20, dance); tell("four"); }},
  {"replace", [] { together(drive20, spin); tell("end"); }},
  {"buttons", [] { whenPressed(BUTTON_OK, sing); whenPressed(BUTTON_LEFT, dance); for (;;) rest(100); }},
  {"end", [] {
    face.show(HAPPY);
    servo1.move(45);
    robot.drive(50, 50);
    rest(500);
    Mihawk::blocksEnded();
    rest(500);
    tell("end");
  }},
  {"notes", [] { sound.note("H9", 500); tell("wrong"); sound.note("C5", 200); tell("right"); }},
  {"pins", [] {
    portMode(PORT1_B, JOB_OUTPUT);
    portWrite(PORT1_B, true);
    portAnalogWrite(PORT5_A, 300);
    portWrite(PORT5_A, true);
    printf("analog %d\n", portAnalogRead(PORT2_A));
    printf("digital %d\n", portRead(PORT2_A));
    printf("none %d\n", portAnalogRead(PORT5_A));
  }},
  {"pulse", [] { printf("pulse %lu\n", portPulse(PORT3_B, true, 30000)); tell("done"); }},
  {"takeover", [] { sonar.distance(); portMode(PORT2_A, JOB_OUTPUT); rest(2000); tell("pins"); printf("distance %.1f\n", sonar.distance()); }},
  {"motors", [] {
    portAnalogWrite(MOTOR_A, 255);
    rest(100);
    tell("left");
    portAnalogWrite(MOTOR_B, -128);
    rest(100);
    tell("both");
    portWrite(MOTOR_A, false);
    portWrite(MOTOR_B, false);
    rest(300);
    tell("off");
  }},
  {"servo", [] {
    Servo claw;
    claw.write(10);
    claw.attach(SERVO2);
    claw.write(200);
    printf("angle %d\n", claw.read());
    claw.detach();
  }},
  {"moved", [] {
    whenPickedUp([] { tell("picked"); });
    whenShaken([] { tell("shaken"); });
    whenBumped([] { tell("bumped"); });
    for (;;) rest(100);
  }},
  {"bumped", [] {
    whenBumped([] { robot.stop(); tell("bumped"); });
    robot.drive(50, 50);
    for (;;) rest(100);
  }},
  {"held", [] {
    while (!held(BUTTON_LEFT)) rest(10);
    tell("down");
    while (held(BUTTON_LEFT)) rest(10);
    tell("up");
  }},
  {"turned", [] {
    robot.turnRight(90);
    printf("right %.0f\n", robot.turned());
    robot.turnLeft(120);
    printf("left %.0f\n", robot.turned());
    rest(100);
  }},
  {"values", [] {
    face.show(sonar);
    rest(1000);
    tellScene("distance");
    face.show(line);
    rest(500);
    tellScene("line");
    robot.turnRight(90);
    face.showTurned();
    rest(500);
    tellScene("turned");
    face.showBattery();
    rest(500);
    tellScene("battery");
    face.show(HAPPY);
    tellScene("face");
  }},
  {"radar", [] {
    face.radar(servo1, sonar);
    rest(8000);
    tellScene("radar");
    face.show(HAPPY);
    rest(4000);
    tellScene("face");
  }},
  {"radarEnd", [] {
    robot.drive(50, 50);
    face.radar(servo1, sonar);
    Mihawk::blocksEnded();
    rest(8000);
    tellScene("radar");
    tell("end");
  }},
  {"nothing", [] { for (;;) rest(100); }},
};

int main(int count, char **words) {
  const auto found = count > 1 ? PROGRAMS.find(words[1]) : PROGRAMS.end();
  if (found == PROGRAMS.end()) PretendHub::fail("unknown program");
  uint32_t end = 0;
  for (int i = 2; i < count; i++) {
    char what[20];
    unsigned at;
    int value;
    if (sscanf(words[i], "%u:%19[^=]=%d", &at, what, &value) != 3) PretendHub::fail("wrong event");
    if (!strcmp(what, "end")) end = at;
    else if (!strcmp(what, "hub") && !at) power.hubOn = value;  // from the start
    else events.push_back({at, what, value});
  }
  theProgram.setPower(power, now);
  services();
  if (!end) {
    found->second();
  } else {  // it doesn't end by itself
    std::atomic<bool> busy{true};
    hub.start(found->second, busy);
    rest(end);
    tell("time");
  }
  fflush(stdout);
  std::_Exit(0);
}
