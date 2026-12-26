# Cover-Vorlage "Blickfang" (ENTWURF, 26.12.2026, noch nicht freigegeben): große Zahl oder Datum, darunter eine kurze Zeile.
# Aufruf: python3 tools/cover_vorlage.py <beispiele.json> <ausgabeordner>
# Je Eintrag: {datei, variante:"bild"|"plakat", format:"karussell"|"reel", art:"cover"|"folie", zahl, einheit, zeile (| = Umbruch), foto, fokus, nachweis, quelle, seite}
# Karussell 1080x1440, Reel 1080x1920. Das Reel-Cover ist dasselbe Layout, um 240 px nach unten gerückt:
# Der 3:4-Ausschnitt im Profilraster zeigt damit genau das Karussell-Cover.
import sys,os,json,html,threading,http.server,functools
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
daten=json.load(open(sys.argv[1]));aus=sys.argv[2];os.makedirs(aus,exist_ok=True)
MAX_WOERTER=9
e=html.escape
def seite(d):
    reel=d['format']=='reel';H=1920 if reel else 1440;dy=240 if reel else 0
    cover=d.get('art','cover')=='cover';bild=d['variante']=='bild'
    if len(d['zeile'].replace('|',' ').split())>MAX_WOERTER and cover: raise SystemExit('Zeile zu lang (höchstens %d Wörter): %s'%(MAX_WOERTER,d['zeile']))
    if cover and bild and not d.get('nachweis'): raise SystemExit('Bildnachweis fehlt: '+d['datei'])
    if cover: bg,fg,ac,mu=('#0a0a0a','#fff','#ff5a52','rgba(255,255,255,.8)') if bild else ('#b2231c','#f8f7f2','#f8f7f2','#f8f7f2')
    else: bg,fg,ac,mu=('#0a0a0a','#fff','#ff5a52','#b9b5aa') if bild else ('#f8f7f2','#b2231c','#0a0a0a','#5e5b53')
    text='#0a0a0a' if (not cover and not bild) else '#fff' if bild else '#f8f7f2'
    marke=('#b2231c','#fff') if bild or not cover else ('#f8f7f2','#b2231c')
    tv='#ff5a52' if bild else ('#b2231c' if not cover else '#f8f7f2')
    foto=''
    if cover and bild:
        foto=f'<div class=f style="background:url({d["foto"]}) {d.get("fokus","50% 50%")}/cover"></div><div class=g></div>'
    unten=d.get('nachweis') if cover and bild else ('Quelle: '+d['quelle'] if d.get('quelle') else '')
    nr=f'<div class=nr>{e(d["seite"])}</div>' if d.get('seite') else ''
    return f'''<!doctype html><meta charset=utf-8><link rel=stylesheet href=/fonts.css><style>
*{{box-sizing:border-box;margin:0}}body{{width:1080px;height:{H}px;background:{bg};position:relative;overflow:hidden;color:{fg}}}
.f{{position:absolute;left:0;right:0;top:0;height:{880+dy}px}}
.g{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,10,10,.88) 0,rgba(10,10,10,.7) {130+dy}px,rgba(10,10,10,0) {300+dy}px,rgba(10,10,10,0) {430+dy}px,rgba(10,10,10,.75) {690+dy}px,#0a0a0a {870+dy}px)}}
.m{{position:absolute;left:60px;top:{46+dy}px;width:76px;height:76px;border-radius:50%;background:{marke[0]};color:{marke[1]};font:700 47px/76px "Bodoni Moda",serif;text-align:center}}
.l{{position:absolute;left:158px;top:{52+dy}px;font:700 48px/64px "Playfair Display",serif;color:{text}}}.l i{{font-style:normal;color:{tv}}}
.b{{position:absolute;left:60px;right:60px;{'bottom:%dpx'%(150+(240 if reel else 0)) if (cover and bild) else 'top:%dpx;height:1080px;display:flex;flex-direction:column;justify-content:center'%(190+dy)}}}
.z{{font:800 100px/.86 "Playfair Display",serif;font-feature-settings:"lnum" 1;letter-spacing:-.02em;white-space:nowrap;width:max-content;color:{fg}}}
.e{{margin-top:16px;font:800 100px/1.05 "Playfair Display",serif;white-space:nowrap;width:max-content;color:{ac}}}
.t{{font:700 {62 if cover else 56}px/1.2 Inter,sans-serif;letter-spacing:-.01em;margin-top:34px;color:{text};text-wrap:balance}}
.u{{position:absolute;left:60px;right:200px;top:{1350+dy}px;font:400 24px/1.35 Inter,sans-serif;color:{mu}}}
.nr{{position:absolute;right:60px;top:{1340+dy}px;font:700 40px "Playfair Display",serif;color:{ac}}}
</style>{foto}<div class=m>D</div><div class=l>Doytschland<i>Tv</i></div>
<div class=b><div class=z>{e(d['zahl'])}</div>{'<div class=e>'+e(d['einheit'])+'</div>' if d.get('einheit') else ''}<div class=t>{e(d['zeile']).replace('|','<br>')}</div></div><div class=u>{e(unten or '')}</div>{nr}
<script>
function passe(q,max){{var n=document.querySelector(q);if(!n)return;var s=max;n.style.fontSize=s+'px';while(n.offsetWidth>956&&s>60){{s-=4;n.style.fontSize=s+'px'}}}}
document.fonts.ready.then(function(){{passe('.z',{(430 if d.get('einheit') else 540) if cover and bild else 640 if cover else 520});passe('.e',{170 if cover else 150});document.title='ok'}})
</script>'''
class Hd(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=root,**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Hd);threading.Thread(target=srv.serve_forever,daemon=True).start()
tmp=root+'/_cvv.html'
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page()
    for i,d in enumerate(daten):
        pg.set_viewport_size({'width':1080,'height':1920 if d['format']=='reel' else 1440})
        open(tmp,'w').write(seite(d));pg.goto('http://127.0.0.1:%d/_cvv.html?%d'%(srv.server_address[1],i),wait_until='networkidle');pg.wait_for_function("document.title=='ok'")
        r=pg.evaluate("(()=>{var a=document.querySelector('.b'),u=document.querySelector('.u');var k=[...a.children].map(n=>n.getBoundingClientRect());return {re:Math.max(...k.map(x=>x.right)),un:Math.max(...k.map(x=>x.bottom)),ob:Math.min(...k.map(x=>x.top)),q:u.getBoundingClientRect().top,qb:u.getBoundingClientRect().bottom}})()")
        ok=r['re']<=1022 and r['un']<r['q']
        pg.screenshot(path=os.path.join(aus,d['datei']+'.jpg'),type='jpeg',quality=92);print(d['datei'],'ok' if ok else 'ÜBERLAUF',r)
os.remove(tmp)
