# Pictures of the proposed Kit 1 block list (blocks.md), for the owner to approve (D-029 point 3).
# Run: python docs/design/app/draw_blocks.py [12 13a 13b]   (needs the same as draw.py)
import json
from draw import BLUE, EDGE, GOLD, GREEN, GREY, INK, L, NAVY, ORANGE, PURPLE, back, draw, flag, fwd, note, smile, svg, turn

RED_, TEAL, OLIVE, SLATE, BROWN = '#b84a62', '#1f8a94', '#64771a', '#56677f', '#8a5a3c'
COLOURS = {'Start': ORANGE, 'Move': BLUE, 'Servo': OLIVE, 'Face': PURPLE, 'Sound': GREEN, 'Control': RED_,
           'Sense': TEAL, 'Numbers': SLATE, 'Variables': BROWN, 'Phone page buttons': ORANGE}
MARK = f'<div style="background:{GOLD};border-radius:18px;padding:16px 26px;font-size:36px;font-weight:800;margin:18px 0 6px">Proposal, waiting for approval</div>'

def heading(name):
    return (f'<div style="display:flex;align-items:center;gap:18px;margin:40px 0 20px;font-size:42px;font-weight:800">'
            f'<i style="width:52px;height:52px;border-radius:50%;background:{COLOURS[name]}"></i>{name}</div>')

# ---- Picture mode: our own shapes ----
def tri(x, y, d=1): return f'<path d="M{x} {y - 9 * d} l9 {16 * d} h-18 Z" fill="#fff"/>'
ROBOT = '<rect x="-20" y="-16" width="40" height="34" rx="9" fill="#fff"/><circle cx="-8" cy="-1" r="5" fill="COL"/><circle cx="8" cy="-1" r="5" fill="COL"/>'
def robot(more, col, x=0, y=0): return svg(f'<g transform="translate({x} {y})">{ROBOT.replace("COL", col)}</g>{more}', 76)
def button_i(what):
    words = {'left': L('M10 -16 L-10 0 L10 16', w=9), 'right': L('M-10 -16 L10 0 L-10 16', w=9),
             'OK': '<text y="12" text-anchor="middle" font-size="34" font-weight="800" fill="#fff">OK</text>'}[what]
    return svg(f'<circle r="38" fill="none" stroke="#fff" stroke-width="8"/>{words}', 70)
def picked(c): return robot(L('M-30 40 H30', w=7) + L('M0 -26 V-46 M-12 -36 L0 -48 L12 -36', w=7), c, y=8)
def shaken(c): return robot(L('M-34 -22 L-42 -8 L-32 4 L-42 20', w=7) + L('M34 -22 L42 -8 L32 4 L42 20', w=7), c)
def bumped(c): return robot(L('M42 -40 V40', w=9) + L('M22 -28 L14 -40 M22 28 L14 40', w=7), c, x=-10)
def driving(d='forward'):
    if d == 'forward': return svg(L('M0 -4 V-34 M-20 -16 L0 -36 L20 -16') + L('M0 14 V20 M0 34 V40', w=9), 70)
    if d == 'back': return svg(L('M0 4 V34 M-20 16 L0 36 L20 16') + L('M0 -14 V-20 M0 -34 V-40', w=9), 70)
    path = L('M-14 4 C-12 -14 4 -24 26 -24 M10 -42 L28 -24 L10 -6') + L('M-15 20 V24 M-15 38 V42', w=9)
    return svg(path if d == 'curve right' else f'<g transform="scale(-1 1)">{path}</g>', 70)
def stop_i(): return svg('<rect x="-28" y="-28" width="56" height="56" rx="10" fill="#fff"/>', 64)
def servo_i(): return svg('<rect x="-34" y="4" width="52" height="34" rx="6" fill="#fff"/><circle cx="-8" cy="2" r="11" fill="#fff"/>' + L('M-8 0 L22 -30', w=12) + L('M-40 -18 A36 36 0 0 1 -14 -38', w=6), 70)
def value_i(): return svg('<circle r="40" fill="none" stroke="#fff" stroke-width="8"/><text y="13" text-anchor="middle" font-size="36" font-weight="800" fill="#fff">42</text>', 74)
def radar_i(): return svg(L('M-42 24 A42 42 0 0 1 42 24 Z', w=7) + L('M0 24 L22 -10', w=7) + '<circle cx="-14" cy="0" r="6" fill="#fff"/>', 74)
def melody_i(): return svg(L('M-36 22 V-20 L-8 -26 V16', w=8) + '<circle cx="-43" cy="24" r="9" fill="#fff"/><circle cx="-15" cy="18" r="9" fill="#fff"/>' + L('M26 26 V-18 M26 -18 L38 -8', w=8) + '<circle cx="18" cy="28" r="9" fill="#fff"/>', 76)
def clock_i(): return svg('<circle r="34" fill="none" stroke="#fff" stroke-width="8"/>' + L('M0 -18 V2 L14 10', w=8), 68)
def loop_i(): return svg(L('M26 -20 A33 33 0 1 0 33 6', w=9) + L('M30 -40 V-18 H8', w=9), 68)
def forever_i(): return svg(L('M0 0 C-14 -24 -40 -20 -40 0 C-40 20 -14 24 0 0 C14 -24 40 -20 40 0 C40 20 14 24 0 0 Z', w=9), 76)
def near_i(c, no=False): return robot(L('M40 -36 V36', w=9) + (L('M16 -14 L30 14 M30 -14 L16 14', w=7) if no else L('M16 -10 Q22 0 16 10 M25 -16 Q34 0 25 16', w=6)), c, x=-24)
def line_i(c, no=False): return robot(L('M-40 32 H40', w=10) if not no else L('M-40 32 H-22 M22 32 H40', w=10) + L('M-9 24 L9 42 M9 24 L-9 42', w=7), c, y=-14)
def finger_i(up=False): return svg('<rect x="-34" y="18" width="68" height="20" rx="9" fill="#fff"/>' + (L('M0 4 V-34 M-16 -20 L0 -36 L16 -20') if up else L('M0 -38 V0 M-16 -14 L0 2 L16 -14')), 70)

def pill(text, x, w):
    return (f'<rect x="{x}" y="102" width="{w}" height="38" rx="19" fill="#fff"/><text x="{x + w / 2}" y="130" text-anchor="middle" '
            f'font-size="28" font-weight="800" fill="{INK}">{text}</text>')
def square(text, x, col):  # the port number, as on the hub's screen: a blue square
    return (f'<rect x="{x}" y="101" width="40" height="40" rx="8" fill="{col}" stroke="#fff" stroke-width="4"/><text x="{x + 20}" y="131" text-anchor="middle" '
            f'font-size="28" font-weight="800" fill="#fff">{text}</text>')

H = 156
def shape(w, first, last, x=0):
    left = 60 if first else 14
    socket = '' if first else 'C 24 112 24 44 0 60 '
    knob = 'V 14' if last else f'V 60 C {w + 24} 44 {w + 24} 112 {w} 96'
    start = f'M {left} 0 H {w - 14} Q {w} 0 {w} 14 '
    if last: start += f'V {H - 14} '
    else: start += f'{knob} V {H - 14} '
    return start + f'Q {w} {H} {w - 14} {H} H {left} Q 0 {H} 0 {H - left} V 96 {socket}V {left} Q 0 0 {left} 0 Z'

def tile(cat, icon, fields=(), first=False, choice=False, w=0):
    """fields: ('pill', words) or ('port'/'servo', number)."""
    sizes = [max(58, 22 + 17 * len(v)) if k == 'pill' else 40 for k, v in fields]
    used = sum(sizes) + 10 * max(0, len(sizes) - 1)
    w = max(w, 164 if choice and fields else 136, used + 44)  # room for the small arrow beside a big picture
    x, under = (w - used) / 2 + (4 if not first else 0), ''
    for (kind, v), size in zip(fields, sizes):
        under += pill(v, x, size) if kind == 'pill' else square(v, x, BLUE if kind == 'port' else INK)
        x += size + 10
    px = int(icon.split('width="')[1].split('"')[0])
    arrow = tri(w - 24, 26, -1) if choice else ''
    y = (100 - px) / 2 + 2 if fields else (H - px) / 2
    body = (f'<path d="{shape(w, first, False)}" fill="{COLOURS[cat]}" stroke="#0004" stroke-width="3"/>'
            f'<g transform="translate({(w - px) / 2 + (0 if first else -8 if choice and fields else 6)} {y})">{icon}</g>{under}{arrow}')
    return f'<svg width="{w + 28}" height="{H + 8}" viewBox="-4 -4 {w + 28} {H + 8}" style="flex:none;overflow:visible">{body}</svg>'

def bracket(icon, number, last):
    """A block that goes around others: its hole takes the blocks to repeat."""
    a, hole, b, top, h = 118, 150, 34, 34, H + 34
    x2, w = a + hole, a + hole + b
    knob = f'V {top + 60} C {w + 24} {top + 44} {w + 24} {top + 112} {w} {top + 96} ' if not last else ''
    d = (f'M 14 0 H {w - 14} Q {w} 0 {w} 14 {knob}V {h - 14} Q {w} {h} {w - 14} {h} H {x2} V {top + 96} C {x2 + 24} {top + 112} {x2 + 24} {top + 44} {x2} {top + 60} V {top} '
         f'H {a} V {top + 60} C {a + 24} {top + 44} {a + 24} {top + 112} {a} {top + 96} V {h} H 14 Q 0 {h} 0 {h - 14} '
         f'V {top + 96} C 24 {top + 112} 24 {top + 44} 0 {top + 60} V 14 Q 0 0 14 0 Z')
    px = int(icon.split('width="')[1].split('"')[0])
    under = f'<g transform="translate(0 {top})">{pill(number, 32, 62)}</g>' if number else ''
    y = top + 24 if number else top + (H - px) / 2 - 10
    return (f'<svg width="{w + 28}" height="{h + 8}" viewBox="-4 -4 {w + 28} {h + 8}" style="flex:none"><path d="{d}" fill="{RED_}" stroke="#0004" stroke-width="3"/>'
            f'<g transform="translate({(a - px) / 2 + 8} {y})">{icon}</g>{under}</svg>')

def small(icon, col):
    return f'<span style="display:inline-flex;width:62px;height:62px;border-radius:14px;background:{col};align-items:center;justify-content:center"><span style="display:inline-flex;transform:scale(.72)">{icon}</span></span>'
def picture(block, words, sub='', choices=(), col=''):
    pics = f'<div style="display:flex;gap:12px;margin-top:12px">{"".join(small(c, col) for c in choices)}</div>' if choices else ''
    under = f'<div style="font-size:29px;font-weight:500;color:{GREY};line-height:1.3;margin-top:4px">{sub}</div>' if sub else ''
    return (f'<div style="display:flex;align-items:center;gap:30px;margin-bottom:26px"><div style="width:330px;flex:none;display:flex;justify-content:center">{block}</div>'
            f'<div><div style="font-size:36px;font-weight:800;line-height:1.2">{words}</div>{under}{pics}</div></div>')

O, B, R = ORANGE, BLUE, RED_
PICTURE = {
    'Start': [
        picture(tile('Start', flag(66), first=True), 'when Run is pressed'),
        picture(tile('Start', button_i('left'), first=True, choice=True), 'when a button is pressed', 'left, OK or right', [button_i('left'), button_i('OK'), button_i('right')], O),
        picture(tile('Start', shaken(O), first=True, choice=True), 'when the robot is moved', 'picked up, shaken or bumped', [picked(O), shaken(O), bumped(O)], O)],
    'Move': [
        picture(tile('Move', fwd(70), [('pill', '30')]), 'move forward', '1 to 500 cm'),
        picture(tile('Move', back(70), [('pill', '30')]), 'move back', '1 to 500 cm'),
        picture(tile('Move', turn(70), [('pill', '90')]), 'turn right', '1 to 360 degrees'),
        picture(tile('Move', turn(70, True), [('pill', '90')]), 'turn left', '1 to 360 degrees'),
        picture(tile('Move', driving(), choice=True), 'start driving', 'and go on: forward, back, curve left, curve right', [driving(d) for d in ('forward', 'back', 'curve left', 'curve right')], B),
        picture(tile('Move', stop_i()), 'stop driving')],
    'Servo': [picture(tile('Servo', servo_i(), [('servo', '1'), ('pill', '90')]), 'turn servo', 'servo 1 or 2; 0 to 180 degrees')],
    'Face': [
        picture(tile('Face', smile(74), choice=True), 'show face', 'calm, happy, laughing, sad, angry, surprised, sleepy, love, dizzy, wink'),
        picture(tile('Face', value_i(), [('port', '1')], choice=True), 'show a value on the screen', 'distance, line, turned degrees or battery; the blue square is the port'),
        picture(tile('Face', radar_i(), [('servo', '1'), ('port', '1')]), 'show radar', 'servo 1 or 2; port 1 to 5')],
    'Sound': [
        picture(tile('Sound', note(70), [('pill', 'C4'), ('pill', '0.5')]), 'play note', 'the note, and 0.1 to 5 seconds'),
        picture(tile('Sound', melody_i()), 'play melody', 'recorded on the small piano')],
    'Control': [
        picture(tile('Control', clock_i(), [('pill', '1')]), 'wait', '0.1 to 60 seconds'),
        picture(bracket(loop_i(), '4', False), 'repeat', 'the blocks inside, 1 to 100 times'),
        picture(bracket(forever_i(), '', True), 'repeat forever', 'the blocks inside, until Stop'),
        picture(tile('Control', near_i(R), [('port', '1')], choice=True), 'wait until', 'something is near (under 20 cm), nothing is near, line, or no line', [near_i(R), near_i(R, True), line_i(R), line_i(R, True)], R)],
    'Phone page buttons': [
        picture(tile('Phone page buttons', finger_i(), first=True), 'when the phone button is pressed'),
        picture(tile('Phone page buttons', finger_i(True), first=True), 'when it is let go')],
}

# ---- Block mode: real Blockly, Zelos ----
def n(v): return {'k': 'n', 'v': v}
def d(*options): return {'k': 'd', 'o': options}
BOOL, TEXT = {'k': 'b'}, lambda v: {'k': 't', 'v': v}
PORT = d('1', '2', '3', '4', '5')
WORDS = [
    ('Start', [
        ('hat', 'when Run is pressed', [], ''),
        ('hat', 'when button %1 is pressed', [d('left', 'OK', 'right')], 'left, OK, right'),
        ('hat', 'when the robot is %1', [d('shaken', 'picked up', 'bumped')], 'picked up, shaken, bumped')]),
    ('Move', [
        ('stack', 'move forward %1 cm', [n(30)], '1 to 500'),
        ('stack', 'move back %1 cm', [n(30)], '1 to 500'),
        ('stack', 'turn right %1 degrees', [n(90)], '1 to 360'),
        ('stack', 'turn left %1 degrees', [n(90)], '1 to 360'),
        ('stack', 'set speed to %1 %%', [n(50)], '1 to 100'),
        ('stack', 'start driving, left %1 right %2', [n(50), n(50)], '−100 to 100 for each wheel'),
        ('stack', 'stop driving', [], '')]),
    ('Servo', [('stack', 'turn servo %1 to %2 degrees', [d('1', '2'), n(90)], 'servo 1 or 2; 0 to 180')]),
    ('Face', [
        ('stack', 'show face %1', [d('happy')], 'calm, happy, laughing, sad, angry, surprised, sleepy, love, dizzy, wink'),
        ('stack', 'show %1 on the screen, port %2', [d('distance'), PORT], 'distance, line, turned degrees, battery'),
        ('stack', 'show radar, servo %1 port %2', [d('1', '2'), PORT], '')]),
    ('Sound', [
        ('stack', 'play note %1 for %2 seconds', [d('C4'), n(0.5)], '0.1 to 5 seconds'),
        ('stack', 'play melody %1', [d('my notes')], 'recorded on the small piano')]),
    ('Phone page buttons', [('hat', 'when pressed', [], ''), ('hat', 'when let go', [], '')]),
    ('Control', [
        ('stack', 'wait %1 seconds', [n(1)], '0.1 to 60'),
        ('c', 'repeat %1 times', [n(4)], '1 to 100'),
        ('last', 'repeat forever', [], 'until Stop'),
        ('two', 'do at the same time', [], '', 'and'),
        ('stack', 'wait until %1', [BOOL], ''),
        ('c', 'repeat until %1', [BOOL], ''),
        ('c', 'if %1 then', [BOOL], ''),
        ('two', 'if %1 then', [BOOL], '', 'else'),
        ('stack', 'write %1 in the Serial Monitor', [TEXT('hello')], 'words, a number or a value')]),
    ('Sense', [
        ('num', 'distance on port %1', [PORT], 'cm; 400 when nothing is near'),
        ('bool', 'line seen on port %1 ?', [PORT], 'yes or no'),
        ('bool', 'button %1 held?', [d('left', 'OK', 'right')], 'yes or no'),
        ('num', 'degrees turned', [], 'since Run; right is plus')]),
    ('Numbers', [
        ('bool', '%1 < %2', [n(1), n(2)], ''), ('bool', '%1 = %2', [n(1), n(2)], ''), ('bool', '%1 > %2', [n(1), n(2)], ''),
        ('bool', '%1 and %2', [BOOL, BOOL], ''), ('bool', '%1 or %2', [BOOL, BOOL], ''), ('bool', 'not %1', [BOOL], ''),
        ('num', '%1 + %2', [n(1), n(2)], ''), ('num', '%1 − %2', [n(1), n(2)], ''),
        ('num', '%1 × %2', [n(1), n(2)], ''), ('num', '%1 ÷ %2', [n(1), n(2)], ''),
        ('num', 'random number from %1 to %2', [n(1), n(10)], '')]),
    ('Variables', [
        ('button', 'Make a variable', [], 'then type a name, in any language'),
        ('num', 'score', [], ''),
        ('stack', 'set %1 to %2', [d('score'), n(0)], ''),
        ('stack', 'change %1 by %2', [d('score'), n(1)], '')]),
]
LIST = []
def words(category):
    html = heading(category)
    pairs = category == 'Numbers'  # short blocks: two in a row
    for entry in dict(WORDS)[category]:
        kind, text, args, sub = entry[:4]
        if kind == 'button':
            block = f'<span class="btn" style="font-size:36px;min-height:76px">{text}</span>'
        else:
            block = f'<div class="one" data-i="{len(LIST)}"></div>'
            LIST.append({'kind': kind, 'text': text.replace('%%', '%'), 'args': args, 'colour': COLOURS[category], 'join': entry[4] if len(entry) > 4 else ''})
        under = f'<div style="font-size:29px;font-weight:500;color:{GREY};margin:4px 0 0 12px">{sub}</div>' if sub else ''
        cell = 'display:inline-block;vertical-align:top;min-width:440px;margin:0 36px 24px 0' if pairs else 'margin-bottom:26px'
        html += f'<div style="{cell}">{block}{under}</div>'
    return html

FIRST = ('Start', 'Move', 'Servo', 'Face', 'Sound', 'Phone page buttons')
SECOND = ('Control', 'Sense', 'Numbers', 'Variables')
def page(html): return [('', '', MARK + html)]
PICTURES = [
    ('12-blocks-picture-mode', '12. Blocks in Picture mode', 'Every block of the Kit 1 list. The words beside a block are only for this picture.',
     page(''.join(heading(c) + ''.join(b) for c, b in PICTURE.items()))),
    ('13a-blocks-block-mode', '13a. Blocks in Block mode', 'Part 1: Start, Move, Servo, Face, Sound, phone page.', page(''.join(map(words, FIRST)))),
    ('13b-blocks-block-mode', '13b. Blocks in Block mode', 'Part 2: Control, Sense, Numbers, Variables.', page(''.join(map(words, SECOND)))),
]

JS = 'const LIST = ' + json.dumps(LIST) + ''';
const SCALE = 1.9, styles = {};
for (const {colour} of LIST) { styles['s' + colour] = {colourPrimary: colour}; styles['h' + colour] = {colourPrimary: colour, hat: 'cap'}; }
const theme = Blockly.Theme.defineTheme('mihawk', {base: Blockly.Themes.Zelos, blockStyles: styles, fontStyle: {family: 'M, Segoe UI', weight: '800', size: 14}});
const cut = [];
function fill(div) {
  const {kind, text, args, colour, join} = LIST[div.dataset.i], type = 'b' + div.dataset.i, inputs = {};
  const args0 = args.map((a, i) => {
    if (a.k === 'd') return {type: 'field_dropdown', name: 'A' + i, options: a.o.map((o) => [o, o]).concat(a.o.length < 2 ? [['-', '-']] : [])};
    if (a.k === 'n') inputs['A' + i] = {shadow: {type: 'math_number', fields: {NUM: a.v}}};
    if (a.k === 't') inputs['A' + i] = {shadow: {type: 'text', fields: {TEXT: a.v}}};
    return {type: 'input_value', name: 'A' + i, ...(a.k === 'b' ? {check: 'Boolean'} : {})};
  });
  const json = {type, style: (kind === 'hat' ? 'h' : 's') + colour, message0: text.replace(/%(?!\\d)/g, '%%'), args0, inputsInline: true};
  if (kind === 'num') json.output = 'Number';
  else if (kind === 'bool') json.output = 'Boolean';
  else {
    if (kind !== 'hat') json.previousStatement = null;
    if (kind !== 'last') json.nextStatement = null;
  }
  if (['c', 'last', 'two'].includes(kind)) Object.assign(json, {message1: '%1', args1: [{type: 'input_statement', name: 'DO'}]});
  if (kind === 'two') Object.assign(json, {message2: join, message3: '%1', args3: [{type: 'input_statement', name: 'TWO'}]});
  Blockly.common.defineBlocksWithJsonArray([json]);
  div.style.cssText = 'width:992px;height:400px';
  const workspace = Blockly.inject(div, {renderer: 'zelos', theme, readOnly: true, sounds: false, media: MEDIA, scrollbars: false, zoom: {startScale: SCALE}});
  Blockly.serialization.workspaces.load({blocks: {languageVersion: 0, blocks: [{type, inputs, x: 2, y: 2}]}}, workspace);
  return () => {
    workspace.render();
    const box = div.querySelector('.blocklyBlockCanvas').getBoundingClientRect(), at = div.getBoundingClientRect();
    if (box.width > 990) cut.push(text);
    if (box.top < at.top) workspace.getTopBlocks()[0].moveBy(0, (at.top - box.top) / SCALE + 1);
    div.style.width = Math.ceil(box.width + 8) + 'px';
    div.style.height = Math.ceil(box.height + 8) + 'px';
    Blockly.svgResize(workspace);
  };
}
Promise.all([500, 700, 800].map((w) => document.fonts.load(w + ' 19px M'))).then(() => {
  const finish = [...document.querySelectorAll('.one')].map(fill);
  setTimeout(() => {
    finish.forEach((f) => f());
    document.title = 'h=' + Math.ceil(document.body.getBoundingClientRect().height) + ';' + cut.join(',') + ';';
  }, 500);
});
'''

if __name__ == '__main__':
    import draw as pictures
    pictures.CSS += '.one .blocklySvg,.one .blocklyMainBackground{background:transparent!important;fill:transparent!important;stroke:none!important}'
    draw(PICTURES, JS)
