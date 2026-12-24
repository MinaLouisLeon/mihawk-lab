# Drawings of the hub's faces, radar and sensor screens, for the owner to approve.
# Usage: python docs/design/faces/draw.py   (needs Microsoft Edge and pnpm install)
import math, os, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '../../../node_modules/@fontsource/manrope/files').replace('\\', '/')
DEEP, NAVY, SOFT, EDGE = '#0a1322', '#142238', '#203048', '#45526a'
GOLD, IVORY, MIST, MINT, RED, BLUE, SKY = '#d9b653', '#f6f4ee', '#9aa3b5', '#a8d5ba', '#e8604f', '#2f6fd6', '#7db8e8'

def T(x, y, s, size=24, fill=IVORY, w=700): return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{w}" text-anchor="middle">{s}</text>'
def G(x, y, k, body, turn=0): return f'<g transform="translate({x} {y}) rotate({turn}) scale({k})">{body}</g>'
def L(d, col=MINT, w=12): return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def F(d, col=MINT): return f'<path d="{d}" fill="{col}"/>'
def R(x, y, w, h, r, col=MINT): return f'<rect x="{x-w/2}" y="{y-h/2}" width="{w}" height="{h}" rx="{r}" fill="{col}"/>'
def C(x, y, r, col=MINT): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}"/>'
def both(f): return f(74) + f'<g transform="translate(240 0) scale(-1 1)">{f(74)}</g>'
HEART = 'M0 24 C-34 0 -30 -26 -13 -26 C-5 -26 0 -20 0 -14 C0 -20 5 -26 13 -26 C30 -26 34 0 0 24 Z'
STAR = 'M0 -26 L8 -9 L26 -7 L12 6 L16 25 L0 15 L-16 25 L-12 6 L-26 -7 L-8 -9 Z'
def cheeks(): return both(lambda x: f'<ellipse cx="{x-24}" cy="146" rx="15" ry="9" fill="{RED}" opacity=".45"/>')

EYES = dict(
    calm=lambda: both(lambda x: R(x, 98, 40, 58, 20)),
    happy=lambda: both(lambda x: L(f'M{x-22} 106 Q{x} 68 {x+22} 106', MINT, 14)),
    laughing=lambda: both(lambda x: L(f'M{x-18} 80 L{x+16} 97 L{x-18} 114', MINT, 13)),
    sad=lambda: both(lambda x: F(f'M{x-22} 100 Q{x-22} 90 {x+20} 74 V108 A21 21 0 0 1 {x-22} 108 Z')) + F('M58 134 C48 150 50 160 58 160 C66 160 68 150 58 134 Z', SKY),
    angry=lambda: both(lambda x: F(f'M{x-22} 76 L{x+22} 96 V106 A22 22 0 0 1 {x-22} 106 Z', RED)),
    surprised=lambda: both(lambda x: C(x, 94, 31) + C(x, 94, 15, DEEP) + C(x, 86, 5)),
    sleepy=lambda: both(lambda x: L(f'M{x-22} 100 Q{x} 116 {x+22} 100', MINT, 12)) + T(172, 66, 'z', 34, GOLD, 800) + T(194, 44 + 8, 'z', 24, GOLD, 800),
    love=lambda: both(lambda x: G(x, 96, 1.15, F(HEART, RED))),
    dizzy=lambda: both(lambda x: L('M' + ' L'.join(f'{x + a*2.05*math.cos(a):.1f} {97 + a*2.05*math.sin(a):.1f}' for a in [i*.25 for i in range(57)]), MINT, 6.5)),
    wink=lambda: R(74, 98, 40, 58, 20) + L('M144 104 Q166 82 188 104', MINT, 14),
)
MOUTH = dict(
    calm=lambda: L('M98 164 Q120 176 142 164', MINT, 10),
    happy=lambda: L('M80 150 Q120 200 160 150', MINT, 12) + cheeks(),
    laughing=lambda: F('M76 146 H164 A44 46 0 0 1 76 146 Z') + F('M97 180 Q120 162 143 180 Q120 200 97 180 Z', RED),
    sad=lambda: L('M92 178 Q120 150 148 178', MINT, 11),
    angry=lambda: L('M88 176 Q120 154 152 176', RED, 12),
    surprised=lambda: f'<ellipse cx="120" cy="170" rx="15" ry="20" fill="none" stroke="{MINT}" stroke-width="10"/>',
    sleepy=lambda: f'<ellipse cx="120" cy="164" rx="10" ry="8" fill="{MINT}"/>',
    love=lambda: L('M86 156 Q120 194 154 156', MINT, 12),
    dizzy=lambda: L('M82 170 Q95 154 108 168 T134 168 T158 166', MINT, 10),
    wink=lambda: L('M88 158 Q126 194 158 150', MINT, 12),
)
LABEL = dict(calm='Calm', happy='Happy', laughing='Laughing', sad='Sad', angry='Angry', surprised='Surprised', sleepy='Sleepy', love='Love', dizzy='Dizzy', wink='Wink')
def eyes_only(n): return f'<g transform="translate(120 122) scale(1.22) translate(-120 -97)">{EYES[n]()}</g>'
def face(n): return f'<g transform="translate(0 -6)">{EYES[n]()}{MOUTH[n]()}</g>'

def ring(p, col, r=110, w=10):
    c = 2 * math.pi * r
    return f'<circle cx="120" cy="120" r="{r}" fill="none" stroke="{SOFT}" stroke-width="{w}"/><circle cx="120" cy="120" r="{r}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-dasharray="{c*p} {c}" transform="rotate(-90 120 120)"/>'
def port(n): return R(120, 46, 34, 34, 9, BLUE) + T(120, 54, n, 23, '#fff', 800)

def radar():
    cx, cy, far = 120, 150, 110
    at = lambda deg, r: (cx - r * math.cos(math.radians(deg)), cy - r * math.sin(math.radians(deg)))
    arc = lambda r: f'M{cx-r} {cy} A{r} {r} 0 0 1 {cx+r} {cy}'
    b = F(arc(far) + ' Z', NAVY)
    for i in range(24):  # the light behind the sweep
        x1, y1 = at(118 - i * 1.7, far); x2, y2 = at(118 - (i + 1.15) * 1.7, far)
        b += f'<path d="M{cx} {cy} L{x1} {y1} L{x2} {y2} Z" fill="{MINT}" opacity="{.42*(1-i/24):.2f}"/>'
    b += ''.join(L(arc(far * k / 4), EDGE, 2) for k in (1, 2, 3)) + L(arc(far), MIST, 3)
    b += L(f'M{cx-far} {cy} H{cx+far}', EDGE, 2)
    x, y = at(118, far); b += L(f'M{cx} {cy} L{x} {y}', GOLD, 5)
    for deg, cm, o in ((38, 74, .55), (43, 72, .6), (48, 73, .65), (92, 42, .95), (97, 41, 1), (102, 42, 1), (107, 43, 1)):
        x, y = at(deg, far * cm / 100); b += f'<g opacity="{o}">{C(x, y, 6.5, RED if cm < 50 else MINT)}</g>'
    return b + C(cx, cy, 9, IVORY) + T(cx, 204, '41 cm', 34, IVORY, 800)

def distance(): return ring(.23, GOLD) + port('2') + T(120, 140, '23', 82, IVORY, 800) + T(120, 176, 'cm', 28, MIST)
def far_away(): return ring(1, EDGE) + port('2') + T(120, 128, 'Nothing', 38, IVORY, 800) + T(120, 164, 'near', 38, IVORY, 800)
def line(on):
    tile = R(120, 126, 92, 92, 20, IVORY if on else SOFT)
    return port('1') + tile + (R(120, 126, 26, 92, 0, DEEP) + '' if on else f'<rect x="107" y="80" width="26" height="92" fill="none" stroke="{EDGE}" stroke-width="3" stroke-dasharray="7 7"/>') + T(120, 204, 'Line' if on else 'No line', 26, IVORY if on else MIST, 800)
def motion():
    a = math.radians(90); r = 96
    return f'<circle cx="120" cy="120" r="{r}" fill="none" stroke="{SOFT}" stroke-width="10"/>' + L(f'M120 {120-r} A{r} {r} 0 0 1 {120+r} 120', GOLD, 10) + F(f'M{120+r-17} 116 L{120+r} 140 L{120+r+17} 116 Z', GOLD) + T(126, 134, '90°', 58, IVORY, 800) + T(120, 164, 'right', 24, MIST)
def battery():
    return f'<rect x="58" y="62" width="112" height="62" rx="14" fill="none" stroke="{IVORY}" stroke-width="7"/>' + R(180, 93, 11, 26, 5, IVORY) + R(105, 93, 74, 40, 6, MINT) + T(120, 184, '80%', 46, IVORY, 800)

def glass(body, px): return f'<svg width="{px}" height="{px}" viewBox="0 0 240 240"><defs><clipPath id="c"><circle cx="120" cy="120" r="120"/></clipPath></defs><g clip-path="url(#c)"><rect width="240" height="240" fill="{DEEP}"/>{body}</g></svg>'
CSS = ''.join(f"@font-face{{font-family:M;font-weight:{w};src:url(file:///{FONTS}/manrope-latin-{w}-normal.woff2)}}" for w in (600, 700, 800)) + \
    "*{box-sizing:border-box;margin:0}body{font-family:M;background:#ede9de;color:#0f1b2d}svg{font-family:M;display:block}.s{border-radius:50%;padding:12px;background:#22262d;display:inline-block}h1{font-size:46px;font-weight:800;padding:40px 44px 0}.g{display:grid;gap:30px;padding:34px 40px}.c{text-align:center}.c b{display:block;font-size:32px;margin-top:10px}.c span{font-size:25px;color:#4a5468;display:block}.h{font-size:36px;font-weight:800;text-align:center}"
def sheet(name, title, items, cols, w, h, px, heads=()):
    cells = ''.join(f'<div class="h">{x}</div>' for x in heads) + ''.join(f'<div class="c"><div class="s">{glass(b, px)}</div><b>{t}</b><span>{s}</span></div>' for b, t, s in items)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        page = os.path.join(d, 'p.html')
        open(page, 'w', encoding='utf8').write(f'<meta charset="utf8"><style>{CSS}</style><h1>{title}</h1><div class="g" style="grid-template-columns:repeat({cols},1fr)">{cells}</div>')
        subprocess.run([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', f'--user-data-dir={d}/edge', f'--window-size={w},{h}', f'--screenshot={os.path.join(HERE, name)}.png', 'file:///' + page.replace('\\', '/')], capture_output=True, timeout=60)

if __name__ == '__main__':
    pairs = []
    for n in ('happy', 'sad', 'surprised'): pairs += [(eyes_only(n), LABEL[n], ''), (face(n), LABEL[n], '')]
    sheet('1-style', 'Faces: A or B?', pairs, 2, 1000, 1620, 360, ('A: eyes only', 'B: eyes and mouth'))
    sheet('2-faces', 'The ten faces', [(face(n), LABEL[n], '') for n in LABEL], 2, 900, 2240, 310)
    sheet('3-radar-values', 'Radar and sensor values', [
        (radar(), 'Radar', 'Red = nearer than 50 cm'), (distance(), 'Distance', 'Blue = port number'),
        (far_away(), 'Distance', 'Nothing in range'), (line(True), 'Line sensor', 'On the line'),
        (line(False), 'Line sensor', 'Off the line'), (motion(), 'Motion', 'How far it turned'), (battery(), 'Battery', '')], 2, 1000, 2170, 370)
