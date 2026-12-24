import sys, os, subprocess, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'py'))
import segno
DEEP,NAVY,SOFT,EDGE='#0a1322','#142238','#1e2d47','#45526a'
GOLD,IVORY,MIST,MINT,RED='#d9b653','#f6f4ee','#9aa3b5','#a8d5ba','#e8604f'

def T(x,y,s,size=24,fill=IVORY,w=700,a='middle'): return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{w}" text-anchor="{a}">{s}</text>'
def G(x,y,k,body,op=1): return f'<g transform="translate({x} {y}) scale({k})" opacity="{op}">{body}</g>'
def ring(p,col=GOLD,r=112,w=9):
    c=2*math.pi*r
    return f'<circle cx="120" cy="120" r="{r}" fill="none" stroke="{SOFT}" stroke-width="{w}"/><circle cx="120" cy="120" r="{r}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-dasharray="{c*p} {c}" transform="rotate(-90 120 120)"/>'
def ok(x=120,y=206,label='OK'): return f'<rect x="{x-31}" y="{y-16}" width="62" height="32" rx="16" fill="{GOLD}"/>'+T(x,y+7,label,20,DEEP,800)
def battery(x,y,k,level,col):
    # level 0..1, centred
    return G(x,y,k,f'<rect x="-15" y="-8" width="28" height="16" rx="4" fill="none" stroke="{col}" stroke-width="2.4"/><rect x="14.5" y="-3.5" width="3.5" height="7" rx="1.4" fill="{col}"/><rect x="-11.6" y="-4.6" width="{21.2*level}" height="9.2" rx="1.6" fill="{col}"/>')
def L(d,col=IVORY,w=6,extra=''): return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'

# robot icons, drawn in -50..50
def car(): return f'<rect x="-35" y="-27" width="13" height="28" rx="5" fill="{GOLD}"/><rect x="22" y="-27" width="13" height="28" rx="5" fill="{GOLD}"/><rect x="-24" y="-34" width="48" height="66" rx="13" fill="{IVORY}"/><circle cx="0" cy="-10" r="13" fill="{NAVY}"/><circle cx="-5" cy="-11" r="2.8" fill="{MINT}"/><circle cx="5" cy="-11" r="2.8" fill="{MINT}"/><rect x="-14" y="16" width="28" height="7" rx="3.5" fill="{MIST}"/>'
def line(): return L('M-34 34 C-30 6 -4 26 0 4 C3 -14 -2 -20 8 -30',GOLD,8)+G(10,-14,.62,car())
def radar(): return ''.join(L(f'M{-r*.94:.1f} {26-r*.34:.1f} A{r} {r} 0 0 1 {r*.94:.1f} {26-r*.34:.1f}',MIST if r!=42 else IVORY,5) for r in (22,42))+L('M0 26 L24 -8',GOLD,7)+f'<circle cx="0" cy="26" r="8" fill="{IVORY}"/><circle cx="-16" cy="-4" r="5" fill="{MINT}"/>'
def wifi(col=IVORY): return L('M-34 -8 A48 48 0 0 1 34 -8',col,8)+L('M-20 8 A28 28 0 0 1 20 8',col,8)+f'<circle cx="0" cy="25" r="7" fill="{GOLD}"/>'
def phone(): return f'<rect x="-19" y="-34" width="38" height="68" rx="9" fill="{IVORY}"/><rect x="-13" y="-26" width="26" height="46" rx="3" fill="{NAVY}"/><circle cx="0" cy="27" r="3.4" fill="{NAVY}"/>'+G(0,-4,.3,L('M-34 -8 A48 48 0 0 1 34 -8',GOLD,11)+L('M-19 9 A28 28 0 0 1 19 9',GOLD,11)+f'<circle cx="0" cy="27" r="8" fill="{GOLD}"/>')
def laptop(): return f'<rect x="-27" y="-22" width="54" height="36" rx="5" fill="none" stroke="{IVORY}" stroke-width="5"/>'+L('M-36 23 H36',IVORY,6)
def hub(): return f'<rect x="-19" y="-29" width="38" height="58" rx="9" fill="none" stroke="{IVORY}" stroke-width="5"/><circle cx="0" cy="-8" r="9" fill="{GOLD}"/>'+''.join(f'<circle cx="{x}" cy="15" r="3.2" fill="{IVORY}"/>' for x in(-9,0,9))

def tile(x,y,r,icon,sel=True,op=1): return f'<g opacity="{op}"><circle cx="{x}" cy="{y}" r="{r}" fill="{SOFT}"/>'+(f'<circle cx="{x}" cy="{y}" r="{r+5}" fill="none" stroke="{GOLD}" stroke-width="4"/>' if sel else '')+G(x,y,r/58,icon)+'</g>'
def dots(y,n,i): 
    x0=120-(n-1)*6.5
    return ''.join(f'<circle cx="{x0+k*13}" cy="{y}" r="{4.5 if k==i else 3}" fill="{GOLD if k==i else EDGE}"/>' for k in range(n))

def chooseA(): return battery(120,20,.95,.75,MIST)+tile(120,105,58,line())+L('M30 91 L17 105 L30 119',IVORY,6)+L('M210 91 L223 105 L210 119',IVORY,6)+T(120,200,'Line follower',22)+dots(220,5,1)
def chooseB(): return battery(120,20,.95,.75,MIST)+tile(8,105,38,car(),False,.55)+tile(232,105,38,radar(),False,.55)+tile(120,105,58,line())+T(120,200,'Line follower',22)+dots(220,5,1)
def chooseWifi(): return battery(120,20,.95,.75,MIST)+tile(8,105,38,radar(),False,.55)+tile(120,105,58,phone())+T(120,200,'Phone',22)+dots(220,5,4)
def starting(): return ring(.62)+G(120,98,1.05,line())+T(120,184,'Line follower',21)
def qr():
    q=segno.make('WIFI:T:WPA;S:Mihawk-4F2A;P:k7m4x2q9;;',error='l',boost_error=False,micro=False,version=3); m=[list(r) for r in q.matrix]; n=len(m); k=4; s=n*k; x0=120-s/2; y0=37
    b=f'<rect x="{x0-10}" y="{y0-10}" width="{s+20}" height="{s+20}" rx="10" fill="#fff"/>'
    b+='<g shape-rendering="crispEdges">'+''.join(f'<rect x="{x0+x*k}" y="{y0+y*k}" width="{k}" height="{k}" fill="#000"/>' for y in range(n) for x in range(n) if m[y][x])+'</g>'
    return b+T(120,187,'Mihawk-4F2A',20)+T(120,211,'k7m4x2q9',20,GOLD)
def connect(): return G(76,66,.92,laptop())+''.join(f'<circle cx="{x}" cy="66" r="3.4" fill="{GOLD}"/>' for x in(119,130,141))+G(172,66,.85,hub())+T(120,130,'Connect?',29,IVORY,800)+T(120,153,'Laptop 3',17,MIST,600)+f'<circle cx="62" cy="184" r="17" fill="{SOFT}"/>'+L('M55 177 L69 191 M69 177 L55 191',IVORY,4.5)+ok(120,204)
def connected(): return G(76,92,.92,laptop())+L('M111 92 H145',MINT,6)+G(172,92,.85,hub())+f'<circle cx="128" cy="92" r="15" fill="{MINT}"/>'+L('M121 92 L126 98 L136 86',DEEP,4.5)+T(120,164,'Connected',25)+T(120,188,'Laptop 3',17,MIST,600)
def low(): return battery(118,92,3.5,.22,GOLD)+T(120,162,'Low battery',25)+T(120,187,'Charge soon',18,MIST,600)
def empty(): return battery(118,78,3.3,.08,RED)+T(120,140,'Battery empty',23)+f'<rect x="38" y="156" width="164" height="36" rx="18" fill="{RED}"/>'+T(120,181,'Switch me off',20,'#fff',800)
def rocker(): return f'<rect x="-24" y="-38" width="48" height="76" rx="12" fill="{SOFT}" stroke="{IVORY}" stroke-width="5"/><rect x="-14" y="-28" width="28" height="28" rx="6" fill="{GOLD}"/>'+L('M0 -21 V-7',DEEP,4.5)+f'<circle cx="0" cy="18" r="6.5" fill="none" stroke="{MIST}" stroke-width="4"/>'
def switchon(): return G(120,90,1.2,rocker())+L('M178 118 V70 M164 84 L178 68 L192 84',GOLD,7)+T(120,176,'Switch me on',25)
def card(): return f'<path d="M-24 -34 H10 L26 -18 V28 A6 6 0 0 1 20 34 H-18 A6 6 0 0 1 -24 28 Z" fill="{IVORY}"/>'+''.join(f'<rect x="{x}" y="-26" width="6" height="14" rx="2" fill="{NAVY}"/>' for x in(-16,-6,4))
def insert(): return G(120,72,1,card())+L('M120 114 V134 M109 124 L120 135 L131 124',GOLD,6)+L('M72 128 V146 H168 V128',IVORY,6)+T(120,184,'Insert card',25)
def update(): return ring(.4)+L('M147 71 A36 36 0 1 0 156 96',GOLD,8)+f'<path d="M160 60 L158 86 L134 78 Z" fill="{GOLD}" stroke="{GOLD}" stroke-width="3" stroke-linejoin="round"/>'+T(120,168,'Updating',25)+T(120,192,"Don't switch off",17,MIST,600)
def stopped(): return f'<path d="M120 42 L170 126 H70 Z" fill="none" stroke="{GOLD}" stroke-width="8" stroke-linejoin="round"/>'+L('M120 72 V95',IVORY,8)+f'<circle cx="120" cy="111" r="5" fill="{IVORY}"/>'+T(120,164,'Program stopped',21)+ok(120,198)
def port(): return f'<rect x="78" y="34" width="84" height="84" rx="20" fill="#2f6fd6"/>'+T(120,97,'2',60,'#fff',800)+T(120,156,'Check port 2',24)+T(120,180,'Distance sensor',17,MIST,600)

SCREENS=dict(chooseA=chooseA,chooseB=chooseB,chooseWifi=chooseWifi,starting=starting,qr=qr,connect=connect,connected=connected,low=low,empty=empty,switchon=switchon,insert=insert,update=update,stopped=stopped,port=port)
def svg(name,px): return f'<svg width="{px}" height="{px}" viewBox="0 0 240 240"><defs><clipPath id="c"><circle cx="120" cy="120" r="120"/></clipPath></defs><g clip-path="url(#c)"><rect width="240" height="240" fill="{DEEP}"/>{SCREENS[name]()}</g></svg>'
CSS="@font-face{font-family:M;src:url(manrope.woff2);font-weight:200 800}*{box-sizing:border-box;margin:0}body{font-family:M;background:#ede9de;color:#0f1b2d}svg{font-family:M;display:block}.s{border-radius:50%;padding:14px;background:#22262d;display:inline-block}h1{font-size:46px;font-weight:800;letter-spacing:-.02em}p{font-size:29px;line-height:1.35;color:#4a5468}.g{display:grid;gap:44px 36px;padding:44px}.c{text-align:center}.c b{display:block;font-size:32px;margin:16px 0 4px}.c span{font-size:26px;color:#4a5468;line-height:1.3;display:block}"
def sheet(fn,title,items,cols=2,w=1080,h=1620,px=440):
    cells=''.join(f'<div class="c"><div class="s">{svg(n,px)}</div><b>{b}</b><span>{t}</span></div>' for n,b,t in items)
    open(fn+'.html','w',encoding='utf8').write(f'<meta charset="utf8"><style>{CSS}</style><div style="padding:44px 44px 0"><h1>{title}</h1></div><div class="g" style="grid-template-columns:repeat({cols},1fr)">{cells}</div>')
    render(fn,w,h)
def render(fn,w,h):
    p=os.path.abspath(fn)
    subprocess.run([r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe','--headless=new','--disable-gpu','--hide-scrollbars','--allow-file-access-from-files',f'--user-data-dir={os.path.abspath("edge")}',f'--window-size={w},{h}',f'--screenshot={p}.png','file:///'+p.replace('\\','/')+'.html'],capture_output=True,timeout=50)
sheet('1-choose','Choosing a program: A or B?',[('chooseA','A: one at a time','Arrows show there is more'),('chooseB','B: with neighbours','The next programs peek in')],h=800)
sheet('2-asked','The screens you asked for',[('chooseWifi','Last item: Phone','OK opens the QR code'),('qr','Wi-Fi QR code','Scan with a phone'),('connect','First Bluetooth connection','Left = no, OK = yes'),('low','Low battery','Shows for a few seconds'),('switchon','Hub off, USB plugged in','Drawn once, stays still'),('insert','No memory card','Goes away with a card')],h=2020)
sheet('3-more','Six more the Launcher needs',[('starting','Starting a program','The ring fills up'),('connected','App connected','Ready for blocks'),('empty','Battery empty','Beeps until switched off'),('stopped','Program crashed','OK returns to the programs'),('port','Wrong or missing sensor','Port number, blue as the socket'),('update','Updating the Nano','A few seconds')],h=2020)
# pixel check at the real screen resolution
open('px.html','w',encoding='utf8').write(f'<meta charset="utf8"><style>{CSS}body{{background:#000}}</style><div style="display:grid;grid-template-columns:repeat(5,240px);gap:8px">'+''.join(svg(n,240) for n in SCREENS)+'</div>'); render('px',1240,740)
