// Notes and melodies on the buzzer (D-018). One melody at a time; the rest of the robot goes on.
#pragma once
#include <stdint.h>
#include "Drive.h"

namespace MihawkRobot {

// "C4", "F#5", "Bb3"; "-" is silence. Answers the tone in Hz, 0 for silence, -1 if it isn't a note.
int noteToHz(const char *name);

class Sound {
 public:
  static const int MOST_NOTES = 128;
  struct Note {
    uint16_t hz, ms;
  };
  void play(int32_t id, const Note *notes, int count, uint32_t ms);  // copies the notes
  void stop(End why);
  int loop(uint32_t ms);  // the tone right now, 0 = silence
  bool ended(int32_t &id, End &why);
  bool running(int32_t i) const { return at < count && id == i; }

 private:
  Note notes[MOST_NOTES];
  int count = 0, at = 0;
  uint32_t since = 0;
  int32_t id = 0;
  struct Ended {
    int32_t id;
    End why;
  } done[4];
  uint8_t doneCount = 0;
};

}  // namespace MihawkRobot
