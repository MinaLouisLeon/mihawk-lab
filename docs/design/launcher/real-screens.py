"""Puts the real screens (saved by `pnpm firmware:test`) on picture sheets, as they look behind the round glass."""
import os
from PIL import Image, ImageDraw, ImageFont

here = os.path.dirname(os.path.abspath(__file__))
pictures = os.path.join(here, "../../../firmware/tests/build/screens/pictures")
SCALE, EDGE, GAP = 2, 14, 36
SIZE = 240 * SCALE
bold = ImageFont.truetype("arialbd.ttf", 30)
title_font = ImageFont.truetype("arialbd.ttf", 42)


def glass(name):
    screen = Image.open(os.path.join(pictures, name + ".png")).resize((SIZE, SIZE), Image.LANCZOS)
    big = Image.new("L", (SIZE * 4, SIZE * 4), 0)
    ImageDraw.Draw(big).ellipse((0, 0, SIZE * 4 - 1, SIZE * 4 - 1), fill=255)
    out = Image.new("RGB", (SIZE + EDGE * 2,) * 2, "#ede9de")
    ring = Image.new("L", (out.width * 4,) * 2, 0)
    ImageDraw.Draw(ring).ellipse((0, 0, out.width * 4 - 1, out.width * 4 - 1), fill=255)
    out.paste("#22262d", (0, 0), ring.resize(out.size, Image.LANCZOS))
    out.paste(screen, (EDGE, EDGE), big.resize((SIZE, SIZE), Image.LANCZOS))
    return out


def sheet(file, title, items):
    cell = SIZE + EDGE * 2
    rows = (len(items) + 1) // 2
    image = Image.new("RGB", (cell * 2 + GAP * 3, 110 + rows * (cell + 70)), "#ede9de")
    draw = ImageDraw.Draw(image)
    draw.text((GAP, 34), title, font=title_font, fill="#0f1b2d")
    for i, (name, words) in enumerate(items):
        x, y = GAP + i % 2 * (cell + GAP), 110 + i // 2 * (cell + 70)
        image.paste(glass(name), (x, y))
        draw.text((x + cell / 2, y + cell + 10), words, font=bold, fill="#0f1b2d", anchor="ma")
    image.save(os.path.join(here, file))


sheet("real-1.png", "Real hub screens: choosing", [
    ("choose", "Choosing a program"), ("sliding", "Sliding to the next one"),
    ("choose-phone", "Last item: Phone"), ("starting", "Starting a program"),
    ("choose-battery-low", "Battery low"), ("choose-many", "Many programs, long name")])
sheet("real-2.png", "Real hub screens: messages", [
    ("connect", "Connect?"), ("connected", "App connected"),
    ("switch-on", "Hub off, USB plugged in"), ("insert-card", "No memory card"),
    ("battery-empty", "Battery empty"), ("stopped", "Program crashed"),
    ("port-2", "Wrong or missing sensor"), ("updating", "Updating the Nano")])
FACES = ["calm", "happy", "laughing", "sad", "angry", "surprised", "sleepy", "love", "dizzy", "wink"]
sheet("../faces/real-faces.png", "Real hub screens: faces", [(f"face-{n}", n.capitalize()) for n in FACES])
sheet("../faces/real-values.png", "Real hub screens: sensors", [
    ("radar", "Radar"), ("value-distance", "Distance"),
    ("value-distance-nothing", "Nothing in range"), ("value-line", "Line sensor: on the line"),
    ("value-no-line", "Line sensor: off the line"), ("value-motion-90", "Motion"),
    ("value-battery-80", "Battery"), ("blink-calm", "Calm, while it blinks")])
