// The addresses of the web pages on the card (docs/protocol/app-to-hub.md, D-028 point 51).
#pragma once
#include <stddef.h>

namespace MihawkRobot {

// "/p/03-car/img/a.png?x=1" -> "/slots/03-car/web/img/a.png". An address that ends with "/" gives its
// index.html. False: there is no such page, and nothing else on the card can be reached.
bool pageFile(const char *address, char *path, size_t size);
const char *pageType(const char *path);  // for example "text/css"

}  // namespace MihawkRobot
