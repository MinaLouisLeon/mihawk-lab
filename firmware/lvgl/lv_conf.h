// LVGL settings for every hub program and for the screen tests on the computer.
#ifndef LV_CONF_H
#define LV_CONF_H

#define LV_COLOR_FORMAT_DEFAULT LV_COLOR_FORMAT_RGB565
#define LV_USE_OS LV_OS_NONE
#define LV_MEM_SIZE (40 * 1024U)
// From the shared memory: with Wi-Fi, the ESP32's area for fixed variables is too small for it.
#define LV_MEM_POOL_INCLUDE <stdlib.h>
#define LV_MEM_POOL_ALLOC malloc
#define LV_DEF_REFR_PERIOD 20
#define LV_USE_LOG 0

// Our own fonts (Manrope); LVGL's are left out to save flash.
#define LV_FONT_MONTSERRAT_14 0
#define LV_USE_FONT_COMPRESSED 1
#define LV_FONT_CUSTOM_DECLARE LV_FONT_DECLARE(mihawk_text)
#define LV_FONT_DEFAULT &mihawk_text

#define LV_USE_THEME_DEFAULT 0
#define LV_USE_THEME_SIMPLE 0
#define LV_USE_THEME_MONO 0
#define LV_BUILD_EXAMPLES 0
#define LV_BUILD_DEMOS 0

#define LV_USE_CALENDAR 0
#define LV_USE_CHART 0
#define LV_USE_DROPDOWN 0
#define LV_USE_KEYBOARD 0
#define LV_USE_MENU 0
#define LV_USE_MSGBOX 0
#define LV_USE_SPAN 0
#define LV_USE_SPINBOX 0
#define LV_USE_TABLE 0
#define LV_USE_TABVIEW 0
#define LV_USE_TEXTAREA 0
#define LV_USE_TILEVIEW 0
#define LV_USE_WIN 0

#endif
