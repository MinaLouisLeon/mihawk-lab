#include "launcher.h"

using namespace Mihawk;

void Launcher::programsChanged(int select) {
  at = select >= 0 && select < programs.count() ? select : 0;
  phoneOpen = false;
  if (shown == CHOOSE) shown = NONE;
}

// The most important thing wins.
Launcher::View Launcher::choose(const Facts &f, uint32_t ms) const {
  if (!f.hubOn) return HUB_OFF;
  if (f.updatingNano) return UPDATING;
  if (f.battery == BATTERY_EMPTY) return EMPTY;
  if (f.asksToConnect) return ASK;
  if (stopped) return STOPPED;
  if (broken) return BROKEN;
  if (warning && ms - warnedAt < LOW_WARNING_MS) return LOW_WARNING;
  if (f.saving) return SAVING;
  if (f.connected && !fresh) return f.scene.kind == MihawkScreens::Scene::NONE ? CONNECTED : SCENE;
  if (!f.card) return f.badCard ? BAD_CARD : NO_CARD;
  return phoneOpen ? page ? PAGE : PHONE : CHOOSE;
}

void Launcher::draw(View view, const Facts &f) {
  using namespace MihawkScreens;
  switch (view) {
    case HUB_OFF: switchOn(); break;
    case UPDATING: updating(); break;
    case EMPTY: batteryEmpty(); break;
    case ASK: connect(f.asksToConnect); break;
    case STOPPED: MihawkScreens::programStopped(); break;
    case BROKEN: MihawkScreens::programBroken(); break;
    case LOW_WARNING: batteryLow(); break;
    case SCENE: show(f.scene); break;
    case CONNECTED: MihawkScreens::connected(f.connected); break;
    case PHONE: showPhone(false); break;
    case PAGE: showPhone(true); break;
    case NO_CARD: insertCard(); break;
    case BAD_CARD: MihawkScreens::badCard(); break;
    case SAVING:
      MihawkScreens::saving(f.saving, f.savingIcon);
      progress(savingShown = f.savingPercent);
      break;
    case CHOOSE:
      percentShown = f.batteryPercent;
      lowShown = f.battery != BATTERY_OK;
      MihawkScreens::choose(programs, at, {percentShown, lowShown});
      break;
    case NONE: break;
  }
}

Do Launcher::loop(const Facts &f, Button pressed, uint32_t ms) {
  if (f.battery == BATTERY_LOW && before == BATTERY_OK) {
    warning = true;
    warnedAt = ms;
  }
  before = f.battery;
  if (f.saving) stopped = broken = fresh = false;  // a new program comes: old messages are over
  if (!f.connected || !f.card || f.scene.kind != MihawkScreens::Scene::NONE) fresh = false;

  if (!f.wifiOn) phoneOpen = false;  // its code wouldn't work
  if (f.joined > joinedBefore) page = true;
  if (!f.joined && joinedBefore) page = false;
  joinedBefore = f.joined;
  if (f.joined) emptySince = ms;

  // A button belongs to the screen the child sees, not to one that is about to appear.
  Do todo = Do::NOTHING;
  if (pressed != NO_BUTTON && shown == choose(f, ms)) {
    const int last = programs.count();  // the phone
    switch (shown) {
      case ASK:
        if (pressed == OK_BUTTON) todo = Do::ALLOW;
        if (pressed == LEFT) todo = Do::REFUSE;
        break;
      case STOPPED:
        if (pressed == OK_BUTTON) stopped = false;
        break;
      case BROKEN:
        if (pressed == OK_BUTTON) broken = false;
        break;
      case LOW_WARNING: warning = false; break;
      case PHONE:
      case PAGE:  // left: how to join. Right: the page
        if (pressed == OK_BUTTON) phoneOpen = false;
        else page = pressed == RIGHT;
        break;
      case CHOOSE:
        if (pressed == OK_BUTTON) {
          if (at == last) {
            phoneOpen = true;
            page = f.joined;
            emptySince = ms;
            if (!f.wifiOn) todo = Do::WIFI_ON;
          } else todo = Do::START_PROGRAM;
        } else {
          const int next = at + (pressed == RIGHT ? 1 : -1);
          if (next >= 0 && next <= last) MihawkScreens::chooseMove(at = next);
        }
        break;
      default: break;
    }
  }

  if (warning && ms - warnedAt >= LOW_WARNING_MS) warning = false;
  if (f.wifiOn && todo == Do::NOTHING && ms - emptySince >= WIFI_EMPTY_MS) {
    todo = Do::WIFI_OFF;
    phoneOpen = false;
  }
  const View view = choose(f, ms);
  if (view != shown) {
    draw(view, f);
    shown = view;
  } else if (view == SCENE) {
    MihawkScreens::show(f.scene);
  } else if (view == SAVING) {
    if (f.savingPercent != savingShown) MihawkScreens::progress(savingShown = f.savingPercent);
  } else if (view == CHOOSE) {
    const bool low = f.battery != BATTERY_OK;
    const int change = f.batteryPercent - percentShown;
    if (low != lowShown || change >= 5 || change <= -5) MihawkScreens::chooseBattery({percentShown = f.batteryPercent, lowShown = low});
  }
  return todo;
}
