#!/usr/bin/env python3
"""Bausteine der Startseite. Wird von tools/prerender.py und tools/seo_seiten.py benutzt, nicht einzeln aufrufen.
Alles kommt aus den vorhandenen Datendateien; für die tägliche Arbeit ändert sich nichts:
  Titelbilder   bild-<name>.jpg passend zu cover-<name>.jpg, Nachweis aus der Story (Ausnahmen: startbilder.json).
                Ohne Bild oder ohne Nachweis erscheint eine schwarze Textkachel, nie ein Bild ohne Nachweis.
  Kurz gemeldet Themen des neuesten Briefings aus briefings.js (Ersatz: ticker.js)      Storys briefings.js (storys-heute.js wird hier geschrieben)"""
import html, json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from slug import beitrag_pfad
ROOT = pathlib.Path(__file__).resolve().parent.parent
e = lambda x: html.escape(str(x), quote=True)
def load(f, key):
    s = (ROOT/f).read_text(encoding="utf-8")
    return json.loads(s.split(key, 1)[1].rsplit(";", 1)[0])
AUS = json.loads((ROOT/"startbilder.json").read_text(encoding="utf-8"))
TOP = 4  # so viele Beiträge lassen sich ganz oben durchwischen
MON = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"]
PFEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

def nachweis(b):
    if b.get("hinweis"): return b["hinweis"]
    if b.get("urheber"):
        return ("Archivfoto: " if "Archiv" in (b.get("quelle") or "") else "Foto: ") + b["urheber"] + (" / " + b["lizenz"] if b.get("lizenz") else "") + (", " + b["quelle"].replace(", Archivfoto", ",") if b.get("quelle") else "")
    return b.get("unter") or ""

def nachweise(B):
    """Bildname -> Nachweis aus allen Storys und Folien."""
    m = {}
    for d in B:
        for s in (d.get("storys") or []) + [x for k in d.get("karussells") or [] for x in k["slides"]]:
            b = s.get("bild") or {}
            if b.get("url") and nachweis(b): m.setdefault(b["url"], nachweis(b))
    return m

def ausschnitt(quelle, oben=None):
    """Schneidet 3:2 aus (Bereich mit den meisten Einzelheiten) nach start/. Ohne Pillow: Originalbild."""
    ziel = ROOT/"start"/pathlib.Path(quelle).name
    if ziel.exists(): return "start/" + ziel.name  # neu schneiden: Datei in start/ löschen
    try: from PIL import Image, ImageFilter, ImageStat
    except ImportError: return "start/" + ziel.name if ziel.exists() else quelle
    im = Image.open(ROOT/quelle).convert("RGB"); w, h = im.size; f = round(w * 2 / 3)
    if h > f:
        if oben is None:
            k = im.convert("L").resize((90, round(90 * h / w))).filter(ImageFilter.FIND_EDGES); kh = k.size[1]; kf = 60
            wert = lambda y: ImageStat.Stat(k.crop((2, y + 2, 88, y + kf - 2))).sum[0]
            oben = max(range(0, max(1, round(kh * .92) - kf + 1), 2), key=wert) / kh  # unterster Rand zählt nicht: dort steht oft der Nachweis im Bild
        y = min(round(oben * h), h - f); im = im.crop((0, y, w, y + f))
    im.thumbnail((900, 900)); ziel.parent.mkdir(exist_ok=True); im.save(ziel, quality=76, optimize=True, progressive=True)
    return "start/" + ziel.name

def titelbild(k, NW):
    """(Bildpfad, Nachweis) oder (None, "")."""
    b = (k["slides"][0].get("bild") or {}) if k.get("slides") else {}; u = b.get("url")
    if not u: return None, ""
    if u in AUS: return ausschnitt(AUS[u]["bild"], AUS[u].get("oben")), AUS[u]["nachweis"]
    if u.startswith("cover-"):
        v = "bild-" + u[6:]
        if (ROOT/v).exists() and v in NW: return ausschnitt(v), NW[v]
        if u in NW and b.get("karte"): return u, NW[u]
        return None, ""
    return (ausschnitt(u), NW[u]) if u in NW and (ROOT/u).exists() else (None, "")

def beitraege(B):
    """Alle Karussells, neueste zuerst."""
    return [(d["datum"], k) for d in B for k in reversed(d.get("karussells") or []) if not k["thema"].startswith("Morning Briefing")]

def neueste(B, D):
    """Startseite: Karussells und Dossiers mit Karussell gemischt, neueste zuerst; am selben Tag steht das Dossier vorn. (Karussell, Adresse)"""
    o = [(f["datum"], f["karussell"], f'/dossier/{f["id"]}.html') for r in D for f in r.get("folgen") or [] if f.get("karussell")]
    o += [(d, k, beitrag_pfad(d, k["thema"])) for d, k in beitraege(B)]
    return [x[1:] for x in sorted(o, key=lambda x: x[0], reverse=True)]

def satz(k):
    """Erster vollständiger Satz der Beschreibung für das große Titelbild, höchstens 120 Zeichen."""
    import re
    t = re.sub(r"\s+", " ", k.get("caption") or "")
    for m in re.finditer(r"(?<!\d)[.?!](?= [A-ZÄÖÜ]|$)", t):
        if t[m.start()] == "?": return ""  # eine Frage ohne Antwort hilft dort nicht
        return t[:m.end()] if m.end() <= 120 else ""
    return ""

def kurzwort(kicker, sonst, i=0):
    """Rubrik aus der Oberzeile ("Wohnen · Eigentum"); zu lange Oberzeilen passen nicht unter Ring und Kachel."""
    w = (kicker or "").split(" · ")[i].strip()
    return w if 0 < len(w) <= 18 else sonst

def kachel(k, url, NW, art=""):
    img, nw = titelbild(k, NW); ki = "KI-" in nw
    ressort = kurzwort(k["slides"][0].get("kicker"), "Nachrichten")
    foto = f'<span class="foto{" karte" if img and not img.startswith("start/") else ""}"><img src="{e(img)}" alt="" {"fetchpriority=high" if art == "held" else "loading=lazy"}>' + ('<i class="ki">KI-Bild</i>' if ki else "") + "</span>" if img else '<span class="foto leer" aria-hidden="true"><i>D</i></span>'
    vor = f'<span class="vor">{e(satz(k))}</span>' if art and satz(k) else ""
    nw_ = f'<small>{e(nw.split(", Wikimedia")[0].split(" · Statistisches")[0])}</small>' if nw and not ki else ""
    return f'<a class="kachel {art}" href="{e(url)}">{foto}<span class="wort"><span class="res">{e(ressort)}</span><b>{e(k["thema"])}</b>{vor}{nw_}</span></a>'

def zeile(titel, info, url): return f'<li><a href="{e(url)}"><span><b>{e(titel)}</b><small>{e(info)}</small></span>{PFEIL}</a></li>'
def kopf(t, url, wort="Alle"): return f'<div class="reihe"><h2>{t}</h2><a href="{url}">{wort}<span class="sr"> {t}</span></a></div>'

def unter(b): return b["unter"].split(" (Presse")[0].rstrip(".")

def dossiers(D, NW):
    o = []
    for r in D:
        for f in r.get("folgen") or []:
            b = f.get("bild") or AUS.get("dossier/" + f["id"]) or {}; img = b.get("src")
            foto = f'<span class="foto"><img src="{e(ausschnitt(img, 0))}" alt="" loading="lazy"></span>' if img else '<span class="foto leer" aria-hidden="true"><i>D</i></span>'
            o.append((f["datum"], f'<a class="kachel" href="/dossier/{e(f["id"])}.html">{foto}<span class="wort"><span class="res">{e(r["titel"])}</span><b>{e(f["titel"])}</b>' + ('<small>' + e(unter(b)) + '</small>' if b.get("unter") else "") + "</span></a>"))
    return "".join(x for _, x in sorted(o, key=lambda t: t[0], reverse=True))

SONNE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.300l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.900l1.6-1.6"/></svg>'
MOND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.3 8.3 0 0 1 9.5 4a8.3 8.3 0 1 0 10.5 10.500z"/></svg>'
def datum_lang(d):
    import datetime
    x = datetime.date.fromisoformat(d); return ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"][x.weekday()] + f", {x.day}. {MON[x.month - 1]}"

def briefing(B, T):
    """Themen der neuesten Ausgabe (abends der Rückblick, sonst das Morning Briefing) als Karten. Ohne Ausgabe: Meldungen aus ticker.js."""
    d = B[0]; art = next((a for a in ("abend", "morgen") if (d.get(a) or {}).get("themen")), None)
    if not art:
        k = "".join(f'<a href="{e(x["u"])}" data-z="{e(x["z"])}" target="_blank" rel="noopener"><small>{e(x["q"])}</small><b>{e(x["t"])}</b></a>' for x in sorted(T.get("items", []), key=lambda x: x["z"], reverse=True))
        return k, "Alle Briefings", "briefing.html"
    url = f'briefing.html#{d["datum"]}' + ("/abend" if art == "abend" else ""); o = ""
    for t in d[art]["themen"]:
        kopf_, _, text = t.partition(": ")
        if not text: kopf_, text = "", t
        if kopf_.startswith("Heute"): continue  # die Terminzeile ist zu lang für eine Karte, sie steht im Briefing
        o += f'<a href="{url}">' + (f"<small>{e(kopf_)}</small>" if kopf_ else "") + f"<b>{e(text[:1].upper() + text[1:])}</b></a>"
    return o, "Tagesrückblick" if art == "abend" else "Morning Briefing", url

def start(B, K, E, D, T):
    NW = nachweise(B); L = neueste(B, D); tag = B[0]
    storys = [s for s in tag.get("storys") or []]
    (ROOT/"storys-heute.js").write_text("/* Von tools/startseite.py geschrieben, nicht von Hand ändern. */\nwindow.BRIEFINGS = " + json.dumps([{"datum": tag["datum"], "storys": storys}], ensure_ascii=False) + ";\n", encoding="utf-8")
    ringe = ""
    for i, s in enumerate(storys):
        b = s.get("bild") or {}; brief = s.get("band") == "Briefing"; name = "Briefing" if brief else kurzwort(s.get("kicker"), "Neu", -1)
        inn = f'<img src="{e(ausschnitt(b["url"]) if not b.get("karte") else b["url"])}" alt="">' if b.get("url") and (ROOT/b["url"]).exists() else f"<b>{SONNE if brief else 'D'}</b>"
        ringe += f'<button type="button" data-story="{i}" aria-label="Story ansehen: {e(s.get("titel", name))}"><i>{inn}</i>{e(name)}</button>'
    kurz, ausgabe, bl = briefing(B, T)
    er = E[::-1]
    o = f'<div class="ringe" id="ringe" data-datum="{tag["datum"]}" hidden>{ringe}</div>'
    o += '<section class="buehne" aria-label="Neueste Beiträge"><div class="top"><div class="topband" id="topnews" tabindex="0" role="group" aria-label="Neueste Beiträge, seitlich wischen">' + "".join(kachel(*x, NW, "held" if not i else "held spaeter") for i, x in enumerate(L[:TOP])) + f'</div><div class="punkte" id="punkte" hidden><button type="button" aria-label="Vorherige Nachricht">{PFEIL}</button><span aria-live="polite"></span><button type="button" aria-label="Nächste Nachricht">{PFEIL}</button></div></div>' + "".join(kachel(*x, NW) for x in L[TOP:TOP + 2]) + "</section>"
    o += f'<section class="kurz" id="kurz"><div class="reihe"><h2>Kurz gemeldet</h2><span class="zaehl"></span><button type="button" id="kurz-p" aria-label="Automatisches Weiterblättern anhalten" hidden></button><button type="button" id="kurz-w" aria-label="Nächste Meldung">{PFEIL}</button></div><div class="meldungen" id="meldungen" tabindex="0" aria-label="Meldungen, seitlich wischen">{kurz}</div><a class="knopf bknopf" href="{bl}">{MOND if "blick" in ausgabe else SONNE}<span><b>{ausgabe}</b><small>{"Nach Tagen" if ausgabe == "Alle Briefings" else datum_lang(tag["datum"])}</small></span>{PFEIL}</a><small>Mit KI erstellt und automatisch veröffentlicht.</small></section>'
    o += "<section>" + kopf("Nachrichten", "nachrichten.html") + '<div class="gitter">' + "".join(kachel(*x, NW) for x in L[TOP + 2:TOP + 6]) + "</div></section>"
    o += f'<section id="stimmt" hidden>{kopf("Stimmt das?", "stimmt-das.html")}<div class="frage" id="frage"></div></section>'
    o += "<section>" + kopf("Dossiers", "dossiers.html") + f'<div class="dosw">{dossiers(D, NW)}</div></section>'
    o += "<section>" + kopf("Erklärt", "erklaert.html") + '<ul class="liste">' + "".join(zeile(a["titel"], f'{a["min"]} Minuten', "erklaert.html#" + a["id"]) for a in er[:3]) + "</ul></section>"
    if K: o += "<section>" + kopf("Meinung", "meinungen.html") + '<ul class="liste">' + zeile(K[0]["titel"], "Meinung · " + K[0]["thema"], f'/meinung/{K[0]["datum"]}.html') + "</ul></section>"
    return o

def suchliste(B, K, E, D):
    """Alle Inhalte für die Suche auf mehr.html."""
    dt = lambda i: f"{int(i[8:])}.{int(i[5:7])}.{i[:4]}"
    o = [("Nachrichten", k["thema"], dt(d), beitrag_pfad(d, k["thema"])) for d, k in beitraege(B)]
    o += [("Erklärt", a["titel"], f'{a["min"]} Minuten', "erklaert.html#" + a["id"]) for a in E]
    o += [("Dossiers", f["titel"], r["titel"], f'/dossier/{f["id"]}.html') for r in D for f in r.get("folgen") or []]
    o += [("Meinung", k["titel"], dt(k["datum"]), f'/meinung/{k["datum"]}.html') for k in K]
    return "".join(f'<li data-a="{a}"><a href="{e(u)}"><span><b>{e(t)}</b><small>{a} · {e(i)}</small></span>{PFEIL}</a></li>' for a, t, i, u in o)
