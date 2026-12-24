#include "Sound.h"
#include <math.h>
#include <string.h>

namespace MihawkRobot {

static const uint32_t GAP_MS = 15;  // so two equal notes sound like two

int noteToHz(const char *name) {
  if (!strcmp(name, "-")) return 0;
  static const int STEPS[] = {9, 11, 0, 2, 4, 5, 7};  // A to G, half steps above C
  if (*name < 'A' || *name > 'G') return -1;
  int half = STEPS[*name++ - 'A'];
  if (*name == '#') half++, name++;
  else if (*name == 'b') half--, name++;
  if (*name < '1' || *name > '8' || name[1]) return -1;
  half += (*name - '0' - 4) * 12 - 9;  // from A4
  return static_cast<int>(lroundf(440 * powf(2, half / 12.0f)));
}

void Sound::play(int32_t i, const Note *n, int c, uint32_t ms) {
  stop(End::REPLACED);
  count = c < MOST_NOTES ? c : MOST_NOTES;
  memcpy(notes, n, count * sizeof(Note));
  at = 0;
  since = ms;
  id = i;
}

void Sound::stop(End why) {
  if (at < count && doneCount < 4) done[doneCount++] = {id, why};
  at = count = 0;
}

int Sound::loop(uint32_t ms) {
  while (at < count && ms - since >= notes[at].ms) {
    since += notes[at].ms;
    if (++at == count) {
      at = count = 0;
      if (doneCount < 4) done[doneCount++] = {id, End::FINISHED};
    }
  }
  if (at >= count) return 0;
  const Note &n = notes[at];
  return n.ms > 3 * GAP_MS && ms - since >= n.ms - GAP_MS ? 0 : n.hz;
}

bool Sound::ended(int32_t &i, End &why) {
  if (!doneCount) return false;
  i = done[0].id;
  why = done[0].why;
  doneCount--;
  for (uint8_t n = 0; n < doneCount; n++) done[n] = done[n + 1];
  return true;
}

}  // namespace MihawkRobot
