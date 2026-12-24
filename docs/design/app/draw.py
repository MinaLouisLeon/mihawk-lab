# Pictures of the desktop app's main screens, for the owner to approve (D-029 point 1).
# Run: python docs/design/app/draw.py [picture numbers]   (needs headless Edge and `pnpm install`
# for Manrope and Blockly)
import glob, pathlib, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[2]
EDGE_EXE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
DEEP, NAVY, SOFT, EDGE = '#0a1322', '#142238', '#1e2d47', '#45526a'
GOLD, IVORY, MIST, MINT, RED = '#d9b653', '#f6f4ee', '#9aa3b5', '#a8d5ba', '#e8604f'
INK, GREY = '#0f1b2d', '#4a5468'
BLUE, GREEN, PURPLE, ORANGE = '#2f6fd6', '#2e8b62', '#7a55c0', '#c9701f'

def font(weight):
    hit = glob.glob(str(ROOT / f'node_modules/.pnpm/@fontsource+manrope@*/node_modules/@fontsource/manrope/files/manrope-latin-{weight}-normal.woff2'))
    return pathlib.Path(hit[0]).as_uri()

CSS = ''.join(f'@font-face{{font-family:M;src:url({font(w)});font-weight:{w}}}' for w in (500, 700, 800)) + f'''
*{{box-sizing:border-box;margin:0;padding:0}}
body{{font-family:M,"Segoe UI";background:#ded8c9;color:{INK};width:1080px;padding:40px 44px}}
h1{{font-size:44px;font-weight:800;letter-spacing:-.02em;margin-bottom:8px}}
.lead{{font-size:27px;color:{GREY};line-height:1.35}}
.cap{{font-size:30px;font-weight:800;margin:30px 0 12px}}
.cap small{{display:block;font-size:24px;font-weight:500;color:{GREY};line-height:1.3}}
.win{{width:992px;background:{IVORY};border-radius:22px;overflow:hidden;position:relative;display:flex;flex-direction:column;box-shadow:0 8px 26px #0003;font-size:28px;font-weight:700}}
.bar{{height:92px;background:{NAVY};color:{IVORY};display:flex;align-items:center;gap:16px;padding:0 22px;flex:none}}
.bar .t{{font-size:32px;font-weight:800;margin-inline-end:auto;white-space:nowrap}}
.btn{{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:64px;padding:8px 26px;border-radius:18px;background:#fff;color:{INK};border:3px solid #cfc8b6;font-size:28px;font-weight:800;white-space:nowrap}}
.gold{{background:{GOLD};border-color:{GOLD}}}
.dark{{background:{SOFT};border-color:{EDGE};color:{IVORY}}}
.red{{background:{RED};border-color:{RED};color:#fff}}
.big{{min-height:84px;font-size:36px;padding:8px 44px}}
.pill{{display:inline-flex;align-items:center;gap:12px;background:{SOFT};color:{IVORY};border-radius:40px;padding:10px 22px;font-size:25px;white-space:nowrap}}
.dot{{width:18px;height:18px;border-radius:50%;background:{MIST};flex:none}}
.dot.on{{background:{MINT}}}
.body{{flex:1;display:flex;min-height:0;position:relative}}
.pad{{padding:28px;flex:1;min-width:0}}
.veil{{position:absolute;inset:0;background:#0a1322b0;display:flex;align-items:center;justify-content:center;z-index:3}}
.box{{background:{IVORY};border-radius:26px;padding:34px 38px;width:800px;position:relative}}
.box h2{{font-size:38px;font-weight:800;margin-bottom:14px;padding-inline-end:56px}}
.box p{{font-size:28px;font-weight:500;line-height:1.4;color:{GREY}}}
.x{{position:absolute;top:22px;inset-inline-end:26px;font-size:40px;color:{GREY}}}
.row{{display:flex;gap:18px;align-items:center;flex-wrap:wrap;margin-top:26px}}
.track{{height:26px;border-radius:13px;background:#ddd6c3;overflow:hidden;margin-top:28px}}
.track i{{display:block;height:100%;background:{GOLD}}}
.card{{background:#fff;border:3px solid #e2dccb;border-radius:22px;padding:22px 26px}}
.banner{{background:{GOLD};padding:18px 26px;font-size:27px;line-height:1.35;flex:none}}
.cats{{width:92px;flex:none;background:#fff;border-inline-end:3px solid #e2dccb;padding-top:12px}}
.cat{{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 2px;font-size:19px;color:{GREY}}}
.cat.on{{background:#ece7d9;color:{INK}}}
.cat i{{width:42px;height:42px;border-radius:50%}}
.fly{{width:308px;flex:none;background:#ece7d9;overflow:hidden}}
.bk{{direction:ltr;position:relative;overflow:hidden}}
.bk .blocklySvg,.bk .blocklyMainBackground{{background:transparent!important;fill:transparent!important;stroke:none!important}}
.bk .hl>.blocklyPath{{stroke:{GOLD}!important;stroke-width:6px!important}}
.sample{{font-size:21px;font-weight:700;color:{GREY};line-height:1.3}}
.pic{{width:128px;height:128px;border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-size:30px;font-weight:800;box-shadow:inset 0 -7px 0 #0002;flex:none}}
.input{{background:#fff;border:3px solid #cfc8b6;border-radius:16px;padding:12px 20px;font-size:28px}}
.term{{background:{DEEP};color:{MINT};font-family:Consolas,monospace;font-size:26px;line-height:1.5;padding:14px 22px;direction:ltr;text-align:left}}
.ic{{display:inline-flex;flex:none}}
'''

def svg(body, px=48):
    return f'<svg width="{px}" height="{px}" viewBox="-50 -50 100 100">{body}</svg>'
def L(d, col='#fff', w=10):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def art(name, px):  # the hub's own program pictures
    text = (ROOT / f'firmware/art/programs/{name}.svg').read_text(encoding='utf8')
    return text.replace('<svg ', f'<svg width="{px}" height="{px}" ', 1)

def flag(px=54, c='#fff'): return svg(f'<path d="M-24 -32 L34 0 L-24 32 Z" fill="{c}"/>', px)
def fwd(px=64): return svg(L('M0 32 V-28 M-24 -6 L0 -30 L24 -6'), px)
def turn(px=64, flip=False):
    path = L('M-28 30 V0 A24 24 0 0 1 -4 -22 H24 M6 -42 L28 -22 L6 -2')
    return svg(f'<g transform="scale(-1 1)">{path}</g>' if flip else path, px)
def back(px=64): return svg(L('M0 -32 V28 M-24 6 L0 30 L24 6'), px)
def smile(px=64): return svg('<circle r="34" fill="none" stroke="#fff" stroke-width="8"/><circle cx="-13" cy="-9" r="6" fill="#fff"/><circle cx="13" cy="-9" r="6" fill="#fff"/>' + L('M-16 12 Q0 28 16 12', w=8), px)
def note(px=64): return svg(L('M-8 22 V-28 L26 -34 V14') + '<circle cx="-20" cy="24" r="13" fill="#fff"/><circle cx="14" cy="17" r="13" fill="#fff"/>', px)
def wifi_i(c): return svg(L('M-34 -8 A48 48 0 0 1 34 -8', c, 9) + L('M-20 10 A28 28 0 0 1 20 10', c, 9) + f'<circle cy="28" r="8" fill="{c}"/>', 56)
def bt_i(c): return svg(L('M-20 -20 L20 20 L0 38 V-38 L20 -20 L-20 20', c, 8), 56)
def usb_i(c): return svg(L('M0 36 V-26 M-12 -20 L0 -36 L12 -20 M0 14 L-22 -2 V-14 M0 2 L22 -12 V-20', c, 8), 56)
GEAR = svg(f'<circle r="22" fill="none" stroke="{IVORY}" stroke-width="12"/><circle r="34" fill="none" stroke="{IVORY}" stroke-width="10" stroke-dasharray="12 14.7"/>', 46)

def status(text='Not connected', on=False):
    return f'<span class="pill"><span class="dot{" on" if on else ""}"></span>{text}</span>'
def btn(text, kind=''):
    return f'<span class="btn {kind}">{text}</span>'
def row(*items):
    return f'<div class="row">{"".join(items)}</div>'
def bar_value(p):
    return f'<div class="track"><i style="width:{p}%"></i></div>'
def win(height, bar, body, banner=''):
    banner = f'<div class="banner">{banner}</div>' if banner else ''
    return f'<div class="win" style="height:{height}px"><div class="bar">{bar}</div>{banner}<div class="body">{body}</div></div>'
def dialog(title, inner, close=True, width=800):
    x = '<span class="x">✕</span>' if close else ''
    return f'<div class="veil"><div class="box" style="width:{width}px">{x}<h2>{title}</h2>{inner}</div></div>'
BACK = '<span class="btn dark" style="padding:0 20px">←</span>'

# ---- projects ----
def home_bar(state=None):
    connect = '' if state else btn('Connect', 'gold')
    return f'<span class="t">Mihawk Lab</span>{state or status()}{connect}<span class="ic">{GEAR}</span>'
def projects_body():
    cards = ''.join(f'<div class="card" style="display:flex;align-items:center;margin-bottom:16px"><span style="font-size:32px;margin-inline-end:auto">{n}</span><span style="color:{GREY};font-size:26px">{m}</span></div>'
                    for n, m in (('Line follower', 'Block mode'), ('My first robot', 'Picture mode'), ('Dancing robot', 'Block mode')))
    return (f'<div class="pad"><div style="display:flex;align-items:center;margin-bottom:24px"><span style="font-size:38px;font-weight:800;margin-inline-end:auto">My projects</span>{btn("+ New project", "gold")}</div>'
            f'{cards}<div class="sample" style="margin-top:14px">Saved automatically in Documents/Mihawk Lab, as .mihawkLab files</div></div>')
def projects(height=640, dlg='', state=None):
    return win(height, home_bar(state), projects_body() + dlg)
def choice(mode, age, col, icon):
    return f'<div class="card" style="width:350px;text-align:center;padding:30px 20px"><div class="pic" style="background:{col};margin:0 auto 18px">{icon}</div><div style="font-size:32px;font-weight:800">{mode}</div><div style="color:{GREY};font-size:26px;margin-top:6px">{age}</div></div>'
def new_project():
    two = f'<div style="display:flex;gap:24px;margin-top:12px">{choice("Picture mode", "Big pictures, ages 6–7", GREEN, smile(80))}{choice("Block mode", "Blocks with words, ages 8+", BLUE, "<span style=font-size:40px>abc</span>")}</div>'
    return projects(640, dialog('New project', two))

# ---- editors ----
# Picture mode, ScratchJr way: a row of picture blocks that join like puzzle pieces, the start block
# first. Blockly has no horizontal renderer, so these shapes are drawn here (ours is still to be written).
PW, PH = 122, 144

def piece(kind, col, icon, number='', first=False, hi=False, x=0):
    socket = '' if first else f'C 24 104 24 40 0 54 '
    left = 56 if first else 14
    shape = (f'M {left} 0 H {PW - 14} Q {PW} 0 {PW} 14 V 54 C {PW + 24} 40 {PW + 24} 104 {PW} 90 V {PH - 14} Q {PW} {PH} {PW - 14} {PH} '
             f'H {left} Q 0 {PH} 0 {PH - left} V 90 {socket}V {left} Q 0 0 {left} 0 Z')
    ring = f'stroke="{GOLD}" stroke-width="9"' if hi else 'stroke="#0004" stroke-width="3"'
    y = 24 if number else 40
    under = (f'<rect x="30" y="96" width="{PW - 60}" height="36" rx="18" fill="#fff"/>'
             f'<text x="{PW / 2}" y="123" text-anchor="middle" font-size="27" font-weight="800" fill="{INK}">{number}</text>') if number else ''
    return f'<g transform="translate({x} 0)"><path d="{shape}" fill="{col}" {ring}/><g transform="translate({(PW - 64) / 2} {y})">{icon}</g>{under}</g>'

def strip(pieces, gap=0):
    step = PW + gap
    body, marked = [], []
    for i, p in enumerate(pieces):
        g = piece(**p, x=i * step)
        (marked if p.get('hi') else body).append(g)  # the marked one is drawn on top
    width = step * len(pieces) - gap + 30
    return f'<svg width="{width}" height="{PH + 12}" viewBox="-6 -6 {width} {PH + 12}" style="direction:ltr">{"".join(body + marked)}</svg>'

def P(kind, number='', first=False, hi=False):
    col, icon = {'start': (ORANGE, flag()), 'fwd': (BLUE, fwd()), 'back': (BLUE, back()), 'right': (BLUE, turn()),
                 'left': (BLUE, turn(flip=True)), 'face': (PURPLE, smile()), 'note': (GREEN, note())}[kind]
    return dict(kind=kind, col=col, icon=icon, number=number, first=first, hi=hi)

def category(col, icon, on=False):
    ring = f'outline:6px solid {col};outline-offset:4px;' if on else ''
    return f'<span style="display:flex;width:76px;height:76px;border-radius:50%;background:{col};align-items:center;justify-content:center;{ring}">{icon}</span>'

def picture_mode(running=False):
    top = f'{BACK}<span class="t">My first robot</span>{status("Mihawk-4F2A", True)}'
    action = btn('■ Stop', 'red big') if running else btn(flag(38, INK) + ' Run', 'gold big')
    program_ = strip([P('start', first=True), P('fwd', '30'), P('right', '90', hi=running), P('face'), P('note')])
    cats = category(ORANGE, flag(40)) + category(BLUE, fwd(48), True) + category(PURPLE, smile(48)) + category(GREEN, note(48))
    body = f'''<div style="flex:1;display:flex;flex-direction:column">
<div style="display:flex;justify-content:space-between;padding:22px 26px">{action}{btn("Save to robot", "big")}</div>
<div style="flex:1;display:flex;align-items:center;justify-content:center">{program_}</div>
<div class="sample" style="padding:0 26px 14px">Sample blocks only: the block list is not approved yet.</div>
<div style="background:#ece7d9;padding:20px 22px 24px"><div style="display:flex;gap:30px;justify-content:center;margin-bottom:22px">{cats}</div>
<div style="display:flex;justify-content:center">{strip([P('fwd'), P('back'), P('right'), P('left')], 46)}</div></div></div>'''
    return win(800, top, body)

# Block mode, Scratch way: real Blockly with its Zelos renderer (D-014 stack 3); see BLOCKS_JS.
def blocks(what, width, height, lang='en', hi=''):
    return f'<div class="bk" data-what="{what}" data-lang="{lang}" data-hi="{hi}" style="width:{width}px;height:{height}px"></div>'

CATEGORIES = ((ORANGE, 'Start', 'البداية'), (BLUE, 'Move', 'الحركة'), (PURPLE, 'Face', 'الوجه'), (GREEN, 'Sound', 'الصوت'),
              ('#b84a62', 'Repeat', 'التكرار'), ('#1f8a94', 'Sense', 'الحسّاسات'))

def categories(lang='en'):
    cells = ''.join(f'<div class="cat{" on" if en == "Move" else ""}"><i style="background:{c}"></i>{ar if lang == "ar" else en}</div>' for c, en, ar in CATEGORIES)
    return f'<div class="cats">{cells}</div>'

def monitor(title='Serial Monitor'):
    return f'<div style="flex:none"><div style="background:{NAVY};color:{IVORY};padding:10px 22px;font-size:25px">{title}</div><div class="term" style="height:136px">distance: 42<br>distance: 18<br>turning</div></div>'

SAMPLE = 'Sample categories and blocks: the block list is not approved yet.'

def editor_body(height, serial, hi, tools, lang='en', note_=SAMPLE, title='Serial Monitor'):
    inner = height - 92
    room = inner - 100 - (186 if serial else 0)
    palette_ = f'<div class="fly">{blocks("palette", 300, inner - 90, lang)}<div class="sample" style="padding:0 14px">{note_}</div></div>'
    return (f'{categories(lang)}{palette_}<div style="flex:1;display:flex;flex-direction:column;min-width:0">'
            f'<div style="display:flex;gap:14px;padding:20px 18px 16px">{tools}</div>{blocks("program", 592, room, lang, hi)}{monitor(title) if serial else ""}</div>')

def block_mode(serial=True, hi='', running=False, banner='', state=None, height=920, overlay=''):
    top = f'{BACK}<span class="t">Line follower</span>{state or status("Mihawk-4F2A", True)}'
    run = btn('■ Stop', 'red') if running else btn(flag(30, INK) + ' Run', 'gold')
    tools = f'{run}{btn("Step")}<span style="margin-inline-start:auto">{btn("Save to robot")}</span>'
    body = editor_body(height - (80 if banner else 0), serial, hi, tools) + overlay
    return win(height, top, body, banner)

# ---- first start ----
def first_start(inner, close=True):
    return projects(660, dialog('Get the compiler files', inner, close))

# ---- connect ----
def way(icon, name, sub, action):
    return f'<div class="card" style="display:flex;align-items:center;gap:22px;margin-top:16px;padding:16px 22px"><span class="ic">{icon}</span><span style="margin-inline-end:auto"><span style="display:block;font-size:30px">{name}</span><span style="font-size:23px;color:{GREY};font-weight:500;line-height:1.3;display:block;max-width:360px">{sub}</span></span>{btn(action, "gold")}</div>'
def connect_ways():
    return (way(usb_i(NAVY), 'USB cable', 'Plug the hub into the computer.', 'Connect') +
            way(bt_i(NAVY), 'Bluetooth', 'No cable. To save programs, use USB or Wi-Fi.', 'Search') +
            way(wifi_i(NAVY), 'Wi-Fi', 'First join the hub’s network in the computer’s settings.', 'Connect by Wi-Fi'))
def hub_list():
    return ''.join(f'<div class="card" style="display:flex;margin-top:14px;font-size:31px"><span style="margin-inline-end:auto">{n}</span><span style="color:{GREY};font-size:25px">{k}</span></div>'
                   for n, k in (('Mihawk-9C11', 'used before'), ('Mihawk-1B7D', ''), ('Mihawk-4F2A', '')))

# ---- save ----
NAMES = ['hello', 'car', 'obstacle', 'line', 'pet', 'radar', 'gripper', 'dance', 'remote', 'trophy']
def icons():
    cells = ''.join(f'<span style="display:flex;width:104px;height:104px;border-radius:50%;background:{NAVY};align-items:center;justify-content:center;{"outline:7px solid " + GOLD if n == "line" else ""}">{art(n, 80)}</span>' for n in NAMES)
    return f'<div style="display:grid;grid-template-columns:repeat(5,104px);gap:20px 36px;margin-top:14px">{cells}</div>'
def save_start():
    inner = f'<p>Name (up to 24 letters)</p><div class="input" style="margin-top:8px">Line follower</div><p style="margin-top:18px">Picture on the hub</p>{icons()}{row(btn("Save to robot", "gold"))}'
    return block_mode(False, height=800, overlay=dialog('Save to robot', inner))
def save_progress():
    inner = f'<p>Sending “Line follower” to Mihawk-4F2A. Don’t unplug the cable.</p>{bar_value(60)}{row(btn("Cancel"))}'
    return block_mode(False, height=500, overlay=dialog('Saving…', inner, False))
def saved():
    inner = f'<p>Saved. Press OK on the hub to start it.</p>{row(btn("OK", "gold"))}'
    return block_mode(False, height=500, overlay=dialog('Saved', inner, False))

# ---- settings ----
def setting(title, sub, control):
    return f'<div class="card" style="margin-bottom:16px;padding:18px 24px"><div style="font-size:30px;font-weight:800">{title}</div><div style="font-size:24px;color:{GREY};font-weight:500;margin:4px 0 12px;line-height:1.35">{sub}</div>{control}</div>'
def settings():
    folder = ('<div class="input" style="font-size:22px;direction:ltr;margin-bottom:12px;font-family:Consolas,monospace">C:\\Users\\Sara\\AppData\\Local\\Mihawk Lab\\compiler\\2</div>'
              f'<div style="display:flex;gap:14px">{btn("Choose folder")}{btn("Use the default")}</div>')
    body = ('<div class="pad">' +
            setting('Computer name', 'The hub shows this name when you connect.', '<div class="input">Laptop 3</div>') +
            setting('Compiler files folder', 'Now: the default folder.', folder) +
            setting('New Wi-Fi password', 'Makes a new password on the hub. USB cable only.', btn('New Wi-Fi password')) +
            setting('Restore hub', 'Puts the Mihawk program back on the hub. USB cable only. No internet needed.', btn('Restore hub')) + '</div>')
    return win(1040, f'{BACK}<span class="t">Settings</span>{status("Mihawk-4F2A", True)}', body)

def hub_dialog(title, inner, close=True):
    return projects(640, dialog(title, inner, close), status('Mihawk-4F2A', True))

# ---- phone page builder ----
def phone_frame(selected):
    def b(text, x, y):
        sel = f'outline:6px solid {BLUE};outline-offset:4px;' if selected and text == 'Forward' else ''
        return f'<span class="btn gold" style="position:absolute;left:{x}px;top:{y}px;width:150px;font-size:25px;padding:0;{sel}">{text}</span>'
    return f'<div style="width:420px;height:700px;border:14px solid #22262d;border-radius:52px;background:#fff;position:relative;flex:none;direction:ltr">{b("Forward", 121, 150)}{b("Left", 32, 270)}{b("Right", 210, 270)}{b("Back", 121, 390)}</div>'
def builder(logic=False):
    top = f'{BACK}<span class="t">Phone remote car</span>{status("Mihawk-4F2A", True)}{btn("Save to robot", "gold")}'
    if logic:
        side = (f'<div class="pad"><div style="font-size:30px;font-weight:800;margin-bottom:6px">Button</div><p style="font-size:25px;color:{GREY};margin-bottom:8px">Words on it</p><div class="input">Forward</div>'
                f'<p style="font-size:25px;color:{GREY};margin:26px 0 12px">What it does</p>{blocks("button", 430, 190)}'
                '<div class="sample" style="margin-top:26px">Sample blocks only: the block list is not approved yet.</div></div>')
    else:
        side = f'<div class="pad"><p style="font-size:27px;color:{GREY};margin-bottom:16px">Drag onto the phone:</p><span class="btn gold" style="width:220px">Button</span></div>'
    return win(850, top, f'<div style="padding:26px 30px">{phone_frame(logic)}</div>{side}')

# ---- Arabic ----
def arabic(html):
    return f'<div dir="rtl" lang="ar">{html}</div>'
def arabic_editor():
    top = f'<span class="btn dark" style="padding:0 20px">→</span><span class="t">روبوت تتبّع الخط</span>{status("Mihawk-4F2A", True)}'
    run = f'<span class="btn gold">تشغيل <span class="ic" style="transform:scaleX(-1)">{flag(30, INK)}</span></span>'
    tools = f'{run}{btn("خطوة")}<span style="margin-inline-start:auto">{btn("حفظ على الروبوت")}</span>'
    body = editor_body(920, True, '', tools, 'ar', 'فئات ومكعّبات للمثال فقط: القائمة لم تُعتمد بعد.', 'مراقب المنفذ التسلسلي')
    return arabic(win(920, top, body))
def arabic_connect():
    body = '<div class="pad"></div>' + dialog('الاتصال بالروبوت', '<p>اضغط OK على الروبوت للاتصال.</p>' + row(btn('إلغاء')), False)
    return arabic(win(430, '<span class="t">Mihawk Lab</span>' + status('غير متصل'), body))

# ---- the blocks ----
BLOCKLY = ROOT / 'apps/desktop/node_modules/blockly'

BLOCKS_JS = """
const COLOURS = {start:'#c9701f', move:'#2f6fd6', face:'#7a55c0', sound:'#2e8b62', repeat:'#b84a62'};
const WORDS = {
  en: {start:'when Run is pressed', pressed:'when pressed', repeat:'repeat %1 times', fwd:'move forward %1 cm', bwd:'move back %1 cm',
       right:'turn right %1 degrees', left:'turn left %1 degrees', face:'show face %1', note:'play note %1', happy:'happy'},
  ar: {start:'عند الضغط على تشغيل', repeat:'كرّر %1 مرات', fwd:'تقدّم للأمام %1 سم', bwd:'ارجع للخلف %1 سم',
       right:'استدر يمينًا %1 درجة', left:'استدر يسارًا %1 درجة', face:'أظهر وجه %1', note:'اعزف نغمة %1', happy:'سعيد'},
};
const styles = {};
for (const [name, colour] of Object.entries(COLOURS)) styles[name] = {colourPrimary: colour};
styles.start.hat = 'cap';
const theme = Blockly.Theme.defineTheme('mihawk', {base: Blockly.Themes.Zelos, blockStyles: styles, fontStyle: {family: 'M, Segoe UI', weight: '800', size: 14}});

function define(lang) {
  const w = WORDS[lang];
  const make = (type, style, message0, args0, more = {}) => {
    delete Blockly.Blocks[type];
    Blockly.common.defineBlocksWithJsonArray([{type, style, message0, args0, previousStatement: null, nextStatement: null, inputsInline: true, ...more}]);
  };
  const hat = (type, text) => { delete Blockly.Blocks[type]; Blockly.common.defineBlocksWithJsonArray([{type, style: 'start', message0: text, nextStatement: null}]); };
  const number = [{type: 'input_value', name: 'N'}];
  hat('start', w.start);
  if (w.pressed) hat('pressed', w.pressed);
  make('repeat', 'repeat', w.repeat, number, {message1: '%1', args1: [{type: 'input_statement', name: 'DO'}]});
  for (const move of ['fwd', 'bwd', 'right', 'left']) make(move, 'move', w[move], number);
  make('face', 'face', w.face, [{type: 'field_dropdown', name: 'F', options: [[w.happy, 'happy'], ['-', 'x']]}]);
  make('note', 'sound', w.note, [{type: 'field_dropdown', name: 'P', options: [['C4', 'C4'], ['D4', 'D4']]}]);
}

const n = (type, value, more = {}) => ({type, id: type, inputs: {N: {shadow: {type: 'math_number', fields: {NUM: value}}}}, ...more});
const PROGRAM = [{type: 'start', next: {block: n('repeat', 4, {inputs: {
  N: {shadow: {type: 'math_number', fields: {NUM: 4}}},
  DO: {block: n('fwd', 30, {next: {block: n('right', 90)}})}},
  next: {block: {type: 'face', next: {block: {type: 'note'}}}}})}}];
const SETS = {
  program: PROGRAM,
  palette: [n('fwd', 30), n('bwd', 30), n('right', 90), n('left', 90)],
  button: [{type: 'pressed', next: {block: n('fwd', 10)}}],
};

function fill(div) {
  const {what, lang, hi} = div.dataset;
  define(lang);
  const workspace = Blockly.inject(div, {renderer: 'zelos', theme, readOnly: true, rtl: lang === 'ar', sounds: false, media: MEDIA,
    scrollbars: false, zoom: {startScale: what === 'palette' ? 1.05 : what === 'button' ? 1.2 : 1.3}});
  const state = SETS[what].map((b) => ({...b, x: 16, y: 14}));
  Blockly.serialization.workspaces.load({blocks: {languageVersion: 0, blocks: state}}, workspace);
  if (what === 'palette') {
    let y = 0;
    for (const block of workspace.getTopBlocks(false)) { block.moveBy(0, y); y += block.getHeightWidth().height + 22; }
  }
  if (hi) workspace.getBlockById(hi).getSvgRoot().classList.add('hl');
}

Promise.all([500, 700, 800].map((w) => document.fonts.load(w + ' 19px M'))).then(() => {
  document.querySelectorAll('.bk').forEach(fill);
  setTimeout(() => {
    Blockly.common.getAllWorkspaces().forEach((w) => w.render());
    // Anything wider or taller than its room is reported, so it isn't cut without anyone seeing.
    const cut = [...document.querySelectorAll('.bk')].filter((d) => {
      const room = d.getBoundingClientRect(), used = d.querySelector('.blocklyBlockCanvas').getBoundingClientRect();
      return used.right > room.right + 1 || used.left < room.left - 1 || used.bottom > room.bottom + 1;
    }).map((d) => d.dataset.what + '-' + d.dataset.lang);
    document.title = 'h=' + Math.ceil(document.body.getBoundingClientRect().height) + ';' + cut.join(',') + ';';
  }, 500);
});
"""

# ---- the pictures ----
PICTURES = [
    ('1-first-start', '1. First start: compiler files', 'Shown at launch when the files are missing.', [
        ('Missing files', 'Two choices.', first_start(f'<p>The app needs them to save programs on the robot. Download them, or install a pack file, for example from a USB stick.</p>{row(btn("Download", "gold"), btn("Install from file"))}')),
        ('Downloading', 'A stopped download goes on later where it stopped.', first_start(f'<p>Downloading…</p>{bar_value(42)}<p style="margin-top:10px">42%</p>{row(btn("Cancel"))}', False))]),
    ('2-projects', '2. Projects and new project', 'Projects are saved automatically.', [
        ('Project list', '', projects()),
        ('New project', 'The mode is chosen for each project. Picture can become Block, not back.', new_project())]),
    ('3-picture-mode', '3. Picture mode', 'Big pictures, almost no words. No Step, no Serial Monitor.', [
        ('Making a program', 'Run (live) and Save to robot.', picture_mode()),
        ('Running', 'The block being done is marked. Stop ends it.', picture_mode(True))]),
    ('4-block-mode', '4. Block mode', 'With Step and the Serial Monitor.', [
        ('Making a program', '', block_mode()),
        ('Step by step', 'Each press of Step does one block.', block_mode(hi='fwd', running=True))]),
    ('5-connect', '5. Connect', 'USB, Bluetooth or Wi-Fi.', [
        ('Three ways', 'USB shows only our hubs. One hub: it connects at once.', projects(700, dialog('Connect to your robot', connect_ways(), width=880))),
        ('Bluetooth: hubs nearby', 'Hubs used before come first, then by name.', projects(660, dialog('Choose your hub', hub_list()))),
        ('Bluetooth: first time', 'The hub asks “Connect?”.', projects(420, dialog('Connecting…', f'<p>Press OK on the hub to connect.</p>{row(btn("Cancel"))}', False)))]),
    ('6-save', '6. Save to robot', 'Name and picture, progress with Cancel, then done.', [
        ('Name and picture', 'The ten pictures of the hub.', save_start()),
        ('Saving', 'Cancel deletes the unfinished program.', save_progress()),
        ('Saved', 'The app never starts it by itself.', saved())]),
    ('7-warnings', '7. Hub switched off, and lost link', 'Warnings at the top of the screen.', [
        ('Hub off, USB plugged in', 'Goes away when the hub is switched on.', block_mode(False, banner='Your hub is switched off. Turn it on to use motors, servos and sensors.', height=810)),
        ('Bluetooth link lost', 'The app tries for 30 seconds. Blocks don’t restart.', block_mode(False, banner='The connection was lost. Connecting again…', state=status('Mihawk-4F2A'), height=810))]),
    ('8-hub-update', '8. Hub update and Restore hub', 'Over USB only. No internet needed.', [
        ('The app is newer', '', hub_dialog('Update your hub', f'<p>There is a newer version for your hub.</p>{row(btn("Update hub", "gold"))}')),
        ('The hub is newer', '', hub_dialog('Update the app', f'<p>Your hub is newer than this app. Update the app.</p>{row(btn("OK", "gold"))}', False)),
        ('Restoring (updating looks the same)', '', hub_dialog('Restoring the hub…', f'<p>Writing to the hub. Don’t unplug the cable.</p>{bar_value(70)}', False))]),
    ('9-settings', '9. Settings', 'Only what is decided.', [('Settings', '', settings())]),
    ('10-phone-builder', '10. Phone page builder', 'Kit 1: buttons only.', [
        ('Placing buttons', '', builder()),
        ('What a button does', '', builder(True))]),
    ('11-arabic', '11. Arabic, right to left', 'Draft Arabic words. The Serial Monitor text stays left to right.', [
        ('Block mode', 'Everything is mirrored.', arabic_editor()),
        ('Connecting', '', arabic_connect())]),
]

def render(name, title, lead, screens, work, js=BLOCKS_JS):
    body = f'<h1>{title}</h1><div class="lead">{lead}</div>' + ''.join(
        f'<div class="cap">{t}{"<small>" + s + "</small>" if s else ""}</div>{h}' for t, s, h in screens)
    page = work / f'{name}.html'
    # The page writes its own height into its title, so the picture fits it.
    scripts = ''.join(f'<script src="{(BLOCKLY / f).as_uri()}"></script>' for f in ('blockly_compressed.js', 'blocks_compressed.js', 'msg/en.js'))
    setup = f'<script>const MEDIA="{(BLOCKLY / "media").as_uri()}/";{js}</script>'
    page.write_text(f'<!doctype html><meta charset="utf8"><style>{CSS}</style><body>{body}{scripts}{setup}', encoding='utf8')
    edge = [EDGE_EXE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
            '--virtual-time-budget=6000', f'--user-data-dir={work / "edge"}']
    dom = subprocess.run(edge + ['--window-size=1080,2000', '--dump-dom', page.as_uri()], capture_output=True, timeout=60).stdout.decode('utf8', 'replace')
    height, cut = dom.split('<title>h=')[1].split('</title>')[0].split(';')[:2]
    subprocess.run(edge + [f'--window-size=1080,{height}', f'--screenshot={HERE / name}.png', page.as_uri()], capture_output=True, timeout=60)
    print(name, height, 'CUT: ' + cut if cut else '')

def draw(pictures, js=BLOCKS_JS):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        for picture in pictures:
            if len(sys.argv) > 1 and picture[0].split("-")[0] not in sys.argv[1:]:
                continue
            render(*picture, pathlib.Path(folder), js)

if __name__ == '__main__':
    draw(PICTURES)
