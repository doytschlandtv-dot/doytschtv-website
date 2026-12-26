import asyncio
from playwright.async_api import async_playwright
CSS='''@font-face{font-family:Inter;src:url(fonts/inter-latin-wght-normal.woff2);font-weight:100 900}
@font-face{font-family:BM;src:url(fonts/bodoni-moda-latin-opsz-normal.woff2);font-weight:400 900}
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter;color:#0a0a0a;background:#f8f7f2;position:relative;overflow:hidden}
.b{font-family:BM;font-weight:800;font-variation-settings:"opsz" 11;font-optical-sizing:none;letter-spacing:-.01em;line-height:1.06}
.a{position:absolute}.r{color:#b2231c}.k{font:700 32px/1 Inter;letter-spacing:.16em;text-transform:uppercase}
.chip{display:inline-block;background:#b2231c;color:#fff;border-radius:22px;padding:22px 32px;font:700 44px/1.1 Inter}'''
def foto(img,pos,kick,body,cred,extra=''):
    return f'''<style>body{{width:1080px;height:1920px;background:#0a0a0a}}</style>
<div class="a" style="inset:0;background:url({img}) {pos.split(';')[0]}/{'auto 1450px no-repeat' if ';' in pos else 'cover'}"></div>
<div class="a" style="inset:0;background:linear-gradient(180deg,rgba(10,10,10,.55) 0,rgba(10,10,10,0) 22%,rgba(10,10,10,0) 38%,rgba(10,10,10,.86) 66%,rgba(10,10,10,.94) 100%)"></div>
<div class="a k" style="left:70px;top:230px;color:#fff">{kick}</div>
<div class="a" style="left:70px;right:70px;bottom:420px;color:#f8f7f2">{body}</div>
<div class="a" style="left:70px;right:150px;bottom:335px;color:#e4e1d6;font:500 26px/1.3 Inter">{cred}</div>{extra}'''
F={}
F['s1']=foto('r1.jpg','40% 50%','Nachgerechnet','''<div class="b" style="font-size:92px">4 Jahre im Bundestag</div><div style="font:600 48px/1 Inter;margin-top:26px">rund</div><div class="b" style="font-size:300px;line-height:.95;color:#fff;margin-left:-8px">1.183</div><div style="font:600 56px/1.2 Inter">Euro Pension im Monat</div><div style="margin-top:28px"><span class="chip">brutto</span> <span class="chip">in der Regel ab 67</span></div>''','Foto: Lukas Beck, CC BY-SA 4.0')
F['s2']=foto('p4.jpg','62% 50%','','''<div style="font:600 58px/1.2 Inter">Ich rechne dir das mal vor …</div><div class="b" style="font-size:190px;line-height:1.02;margin-top:20px">auf<br><span style="color:#ff5a52">Doytsch.</span></div>''','Foto: Gerd Eichmann, 21.4.2022, CC BY 4.0')
F['s3']=foto('p1.jpg','70% 30%','So rechnet das Gesetz','''<div class="b" style="font-size:100px">Pro Jahr 2,5 Prozent der Diät</div><div style="font:600 48px/1.3 Inter;margin-top:34px">Das sind</div><div class="b" style="font-size:190px;color:#fff">295,84 €</div><div style="font:600 48px/1.3 Inter">im Monat, brutto, für jedes Jahr</div>''','§ 20 Abgeordnetengesetz<br>Foto: Gerd Eichmann, 21.4.2022, CC BY 4.0')
F['s5']=foto('r2.jpg','38% 0;background-size:auto 1500px;background-repeat:no-repeat;--x:0','Zum Vergleich','''<div class="b" style="font-size:70px">Wer Durchschnitt verdient, zahlt für dieselbe Summe</div><div style="font:600 48px/1 Inter;margin-top:24px">rund</div><div class="b" style="font-size:200px;color:#fff;white-space:nowrap">28 Jahre</div><div style="font:600 48px/1.3 Inter">in die gesetzliche Rente ein</div>''','Eigene Rechnung, Werte 2026 · Symbolfoto: MarkBuckawicki, CC0')
F['s8']=foto('p2b.jpg','50% 0;','Der Streit','''<div style="font:700 34px/1 Inter;letter-spacing:.12em;color:#ff8a83">DAFÜR</div><div style="font:600 50px/1.25 Inter;margin-top:14px">Entwurf des Arbeitsministeriums (SPD-geführt)</div><div style="font:700 34px/1 Inter;letter-spacing:.12em;color:#ff8a83;margin-top:40px">DAGEGEN</div><div style="font:600 50px/1.25 Inter;margin-top:14px">CDU und CSU</div><div class="b" style="font-size:120px;color:#fff;margin-top:44px">Nicht beschlossen.</div>''','Archivfoto, 13.2.2020: Steffen Prößdorf, CC BY-SA 4.0')
F['s7']='''<style>body{width:1080px;height:1920px;background:#2b2a27}</style><div class="a" style="inset:36px;border:8px dashed #8d897d;border-radius:50px"></div>
<div class="a k" style="left:70px;top:230px;color:#fff">Was geplant ist</div>
<div class="a" style="left:0;right:0;top:420px;text-align:center;color:#f8f7f2"><svg width="190" height="190" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#b2231c"/><path d="M40 30 L72 50 L40 70Z" fill="#fff"/></svg><div class="b" style="font-size:110px;margin-top:40px">Hier dein Clip</div><div style="font:600 46px/1.4 Inter;margin-top:30px">Das Arbeitsministerium in Berlin,<br>von der Straße aus gefilmt</div></div>
<div class="a" style="left:70px;right:70px;bottom:400px;color:#f8f7f2"><div style="font:700 34px/1 Inter;letter-spacing:.12em;color:#ff8a83">DARÜBER LÄUFT DIESER TEXT</div><div class="b" style="font-size:88px;margin-top:22px">Bundestags-<br>abgeordnete in<br>die Rentenkasse</div><div style="font:600 48px/1.3 Inter;margin-top:24px">Entwurf, ab dem nächsten Bundestag</div></div>'''
def strip(src,tags,cols='#b2231c'):
    h=''
    for i,(s,t) in enumerate(zip(src,tags)):
        c={'Grafik':'#5e5b53','Foto':'#b2231c','Dein Clip':'#0a0a0a','Ende':'#a3a095'}[t]
        h+=f'<div style="width:194px"><img src="{s}" style="width:194px;height:345px;border-radius:16px;display:block;box-shadow:0 6px 20px rgba(0,0,0,.18)"><div style="background:{c};color:#fff;font:700 24px/1 Inter;border-radius:10px;padding:10px 0;text-align:center;margin-top:10px">{t}</div></div>'
    return h
def board():
    alt=strip([f'alt{i}.jpg' for i in range(1,10)],['Grafik']*8+['Ende'])
    neu=strip(['s1.jpg','s2.jpg','s3.jpg','alt4.jpg','s5.jpg','alt6.jpg','s7.jpg','s8.jpg','alt9.jpg'],['Foto','Foto','Foto','Grafik','Foto','Grafik','Dein Clip','Foto','Ende'])
    g='display:flex;flex-wrap:wrap;gap:22px 14px'
    def two(x): return x
    return f'''<style>body{{width:1080px;height:2160px;padding:56px 26px}}</style><div class="k r" style="font-size:28px">Entwurf · Regel für Reels</div><div class="b" style="font-size:76px;margin-top:20px">Heute: kein einziges Foto</div><div style="{g};margin-top:30px">{alt}</div>
<div class="b" style="font-size:67px;margin-top:56px;white-space:nowrap">Vorschlag: <span class="r">6 von 8 Szenen echt</span></div><div style="{g};margin-top:30px">{neu}</div>'''
F['tafel']=board()
def card(title,items,foot):
    r=''.join(f'<div style="display:flex;gap:34px;margin-top:38px"><div class="b r" style="font-size:78px;width:62px;flex:none;line-height:.95">{i}</div><div style="font:500 38px/1.35 Inter"><b>{a}</b><br>{b}</div></div>' for i,(a,b) in enumerate(items,1))
    return f'<style>body{{width:1080px;height:1920px;padding:90px 70px}}</style><div class="k r" style="font-size:28px">Entwurf, noch nicht in Kraft</div><div class="b" style="font-size:92px;margin-top:26px">{title}</div>{r}<div style="position:absolute;left:70px;right:70px;bottom:70px;font:500 32px/1.4 Inter;color:#5e5b53">{foot}</div>'
F['regel']=card('Die Regel<br><span class="r">für alle Reels</span>',[
('Echt zuerst.','Das erste Bild ist immer ein Foto oder ein Clip, mit der Zahl darauf.'),
('Mehr als die Hälfte echt.','Bei 8 Szenen mindestens 5 mit Foto oder Clip, über das ganze Bild.'),
('Nie zwei Grafiken nacheinander.','Grafik nur für Vergleich oder Rechnung.'),
('Das Bild gehört zum Satz.','Ort, Gegenstand oder Menschen der Geschichte. Jedes Foto nur einmal, spätestens nach 6 Sekunden ein neues Bild.'),
('Illustration nur als Notlösung.','Höchstens eine, mit Hinweis „KI-generiert“.'),
('Herkunft steht im Bild.','Name und Lizenz klein unten. Symbolfotos heißen auch so.')],
'Gleich bleiben Schrift, Farben, Endkarte und deine Stimme.')
F['clips']=card('So passen<br><span class="r">deine Clips</span>',[
('Hochkant, 5 bis 10 Sekunden.','Handy ruhig halten, kein Zoom. Wir schneiden auf 3 bis 6 Sekunden.'),
('Selbst gedreht.','Dann brauchen wir keine fremde Lizenz.'),
('Orte und Dinge zuerst.','Gebäude, Straße, Supermarkt, Tankstelle, Werkstatt, Hände bei der Arbeit.'),
('Keine fremden Gesichter groß.','Keine Kinder, keine Kennzeichen, keine privaten Schilder.'),
('Ohne Ton.','Darüber läuft deine Stimme.'),
('Clips aus TV oder TikTok nur bei „Stimmt das?“.','Dort als kurzer Beleg, nicht als Schmuck.')],
'Fehlt ein Clip, nehmen wir ein freies Foto. Kein Reel wartet darauf.')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for n in ['s1','s2','s3','s5','s7','s8','tafel','regel','clips']:
            H=2160 if n=='tafel' else 1920
            pg=await b.new_page(viewport=dict(width=1080,height=H))
            open(n+'.html','w').write(f'<!doctype html><meta charset=utf-8><style>{CSS}</style><body>{F[n]}')
            await pg.goto(f'file:///{__import__("os").getcwd()}/{n}.html'); await pg.wait_for_timeout(400)
            print(n,await pg.evaluate('[document.body.scrollHeight,document.body.scrollWidth]'))
            await pg.screenshot(path=n+'.jpg',type='jpeg',quality=88); await pg.close()
asyncio.run(main())
