# Pictures of the desktop app's main screens, for the owner to approve (D-029 point 1).
# Run: python docs/design/app/draw.py   (needs headless Edge and `pnpm install` for Manrope)
import glob, pathlib, subprocess, tempfile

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
.blk{{display:flex;align-items:center;gap:12px;height:70px;padding:0 22px;border-radius:14px;color:#fff;font-size:28px;font-weight:800;width:max-content;box-shadow:inset 0 -5px 0 #0002;white-space:nowrap}}
.stack{{display:flex;flex-direction:column;gap:5px;align-items:flex-start}}
.blk .n{{background:#fff;color:{INK};border-radius:30px;padding:2px 18px}}
.in{{margin-inline-start:34px}}
.hi{{outline:7px solid {GOLD};outline-offset:2px}}
.pal{{width:320px;background:#ece7d9;padding:20px;display:flex;flex-direction:column;gap:14px;flex:none}}
.pal .blk{{height:60px;font-size:25px}}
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
def turn(px=64): return svg(L('M-28 30 V0 A24 24 0 0 1 -4 -22 H24 M6 -42 L28 -22 L6 -2'), px)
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
def pic(col, inner, cls=''):
    return f'<div class="pic {cls}" style="background:{col}">{inner}</div>'
def picture_mode(running=False):
    top = f'{BACK}<span class="t">My first robot</span>{status("Mihawk-4F2A", True)}'
    action = btn('■ Stop', 'red big') if running else btn(flag(38, INK) + ' Run', 'gold big')
    seq = [pic(ORANGE, flag()), pic(BLUE, fwd() + '30'), pic(BLUE, turn() + '90', 'hi' if running else ''), pic(PURPLE, smile()), pic(GREEN, note())]
    palette = [pic(BLUE, fwd()), pic(BLUE, turn()), pic(PURPLE, smile()), pic(GREEN, note())]
    body = f'''<div style="flex:1;display:flex;flex-direction:column">
<div style="display:flex;justify-content:space-between;padding:22px 26px">{action}{btn("Save to robot", "big")}</div>
<div style="flex:1;display:flex;align-items:center;justify-content:center;gap:16px">{"".join(seq)}</div>
<div class="sample" style="padding:0 26px 10px">Sample blocks only: the block list is not approved yet.</div>
<div style="background:#ece7d9;display:flex;gap:22px;justify-content:center;padding:22px">{"".join(palette)}</div></div>'''
    return win(660, top, body)

def blk(col, text, cls=''):
    return f'<div class="blk {cls}" style="background:{col}">{text}</div>'
def N(v): return f'<span class="n">{v}</span>'
WORDS = ('when Run is pressed', 'repeat', 'move forward', 'cm', 'turn right', 'degrees', 'show face', 'happy', 'play note')
def program(hi=None, w=WORDS):
    items = [(ORANGE, w[0], ''), (ORANGE, f'{w[1]} {N(4)}', ''), (BLUE, f'{w[2]} {N(30)} {w[3]}', 'in'), (BLUE, f'{w[4]} {N(90)} {w[5]}', 'in'), (PURPLE, f'{w[6]} {N(w[7])}', ''), (GREEN, f'{w[8]} {N("C4")}', '')]
    return '<div class="stack">' + ''.join(blk(c, t, cls + (' hi' if i == hi else '')) for i, (c, t, cls) in enumerate(items)) + '</div>'
def palette(words=('move forward', 'turn right', 'show face', 'play note', 'repeat'), note_='Sample blocks only: the block list is not approved yet.'):
    cols = (BLUE, BLUE, PURPLE, GREEN, ORANGE)
    return '<div class="pal">' + ''.join(blk(c, t) for c, t in zip(cols, words)) + f'<div class="sample">{note_}</div></div>'
def monitor(title='Serial Monitor'):
    return f'<div style="flex:none"><div style="background:{NAVY};color:{IVORY};padding:10px 22px;font-size:25px">{title}</div><div class="term" style="height:136px">distance: 42<br>distance: 18<br>turning</div></div>'
def block_mode(serial=True, hi=None, running=False, banner='', state=None, height=900, overlay=''):
    top = f'{BACK}<span class="t">Line follower</span>{state or status("Mihawk-4F2A", True)}'
    run = btn('■ Stop', 'red') if running else btn(flag(30, INK) + ' Run', 'gold')
    tools = f'<div style="display:flex;gap:16px;margin-bottom:22px">{run}{btn("Step")}<span style="margin-inline-start:auto">{btn("Save to robot")}</span></div>'
    body = f'{palette()}<div style="flex:1;display:flex;flex-direction:column;min-width:0"><div class="pad">{tools}{program(hi)}</div>{monitor() if serial else ""}</div>{overlay}'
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
                f'<p style="font-size:25px;color:{GREY};margin:26px 0 12px">What it does</p><div class="stack">{blk(ORANGE, "when pressed")}{blk(BLUE, f"move forward {N(10)}", "in")}</div>'
                '<div class="sample" style="margin-top:26px">Sample blocks only: the block list is not approved yet.</div></div>')
    else:
        side = f'<div class="pad"><p style="font-size:27px;color:{GREY};margin-bottom:16px">Drag onto the phone:</p><span class="btn gold" style="width:220px">Button</span></div>'
    return win(850, top, f'<div style="padding:26px 30px">{phone_frame(logic)}</div>{side}')

# ---- Arabic ----
AR_WORDS = ('عند الضغط على تشغيل', 'كرّر', 'تقدّم للأمام', 'سم', 'استدر يمينًا', 'درجة', 'أظهر وجه', 'سعيد', 'اعزف نغمة')
def arabic(html):
    return f'<div dir="rtl" lang="ar">{html}</div>'
def arabic_editor():
    top = f'<span class="btn dark" style="padding:0 20px">→</span><span class="t">روبوت تتبّع الخط</span>{status("Mihawk-4F2A", True)}'
    run = f'<span class="btn gold">تشغيل <span class="ic" style="transform:scaleX(-1)">{flag(30, INK)}</span></span>'
    tools = f'<div style="display:flex;gap:16px;margin-bottom:22px">{run}{btn("خطوة")}<span style="margin-inline-start:auto">{btn("حفظ على الروبوت")}</span></div>'
    pal = palette(('تقدّم للأمام', 'استدر يمينًا', 'أظهر وجه', 'اعزف نغمة', 'كرّر'), 'مكعّبات للمثال فقط: القائمة لم تُعتمد بعد.')
    body = f'{pal}<div style="flex:1;display:flex;flex-direction:column;min-width:0"><div class="pad">{tools}{program(None, AR_WORDS)}</div>{monitor("مراقب المنفذ التسلسلي")}</div>'
    return arabic(win(900, top, body))
def arabic_connect():
    body = '<div class="pad"></div>' + dialog('الاتصال بالروبوت', '<p>اضغط OK على الروبوت للاتصال.</p>' + row(btn('إلغاء')), False)
    return arabic(win(430, '<span class="t">Mihawk Lab</span>' + status('غير متصل'), body))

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
        ('Step by step', 'Each press of Step does one block.', block_mode(hi=2, running=True))]),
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

def render(name, title, lead, screens, work):
    body = f'<h1>{title}</h1><div class="lead">{lead}</div>' + ''.join(
        f'<div class="cap">{t}{"<small>" + s + "</small>" if s else ""}</div>{h}' for t, s, h in screens)
    page = work / f'{name}.html'
    # The page writes its own height into its title, so the picture fits it.
    page.write_text(f'<!doctype html><meta charset="utf8"><style>{CSS}</style><body>{body}<script>document.title="h="+Math.ceil(document.body.getBoundingClientRect().height)+";"</script>', encoding='utf8')
    edge = [EDGE_EXE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', f'--user-data-dir={work / "edge"}']
    dom = subprocess.run(edge + ['--dump-dom', page.as_uri()], capture_output=True, timeout=60).stdout.decode('utf8', 'replace')
    height = int(dom.split('<title>h=')[1].split(';')[0])
    subprocess.run(edge + [f'--window-size=1080,{height}', f'--screenshot={HERE / name}.png', page.as_uri()], capture_output=True, timeout=60)
    print(HERE / f'{name}.png', height)

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
    for picture in PICTURES:
        render(*picture, pathlib.Path(folder))
