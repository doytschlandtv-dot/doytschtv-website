/* Dein Bereich: Merken, Anmelden, Abgleich zwischen Geräten. Ohne Anmeldung bleibt alles nur in diesem Browser und es gibt keinen Aufruf an den Server.
   Wird vor neu.js geladen. Server: server/konto.js */
(function () {
  "use strict";
  var KEY = { zettel: "dtv-zettel", fragen: "dtv-stimmt", gemerkt: "dtv-gemerkt" }, AN = "dtv-konto", OFFEN = "dtv-konto-offen", $ = function (i) { return document.getElementById(i); };
  function lies(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function setz(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function ruf(weg, art, d) { return fetch("/api/" + weg, { method: art || "GET", credentials: "same-origin", headers: d ? { "Content-Type": "application/json" } : {}, body: d ? JSON.stringify(d) : undefined }).then(function (r) { if (!r.ok) { var e = new Error(r.status); e.status = r.status; throw e; } return r.json(); }); }
  function lokal() { return { zettel: lies(KEY.zettel, []) || [], fragen: lies(KEY.fragen, {}), gemerkt: lies(KEY.gemerkt, {}) }; }
  function voll(d) { return d.zettel.length || Object.keys(d.fragen).length || Object.keys(d.gemerkt).length; }
  function nimm(d) { Object.keys(KEY).forEach(function (k) { setz(KEY[k], d[k]); }); document.dispatchEvent(new Event("dtv-daten")); }
  function leere() { Object.keys(KEY).forEach(function (k) { setz(KEY[k], null); }); setz(AN, null); setz(OFFEN, null); }

  /* Änderungen erst vormerken, dann senden. Klappt es nicht, werden sie beim nächsten Öffnen nachgeholt. */
  function sende() {
    var o = lies(OFFEN, null); if (!o) return Promise.resolve();
    return ruf("daten", "PUT", o).then(function () { if (JSON.stringify(lies(OFFEN, null)) === JSON.stringify(o)) setz(OFFEN, null); else return sende(); }, function (e) { if (e.status === 400 || e.status === 409) setz(OFFEN, null); throw e; });
  }
  function melde(art, wert) {
    if (!lies(AN, null)) return;
    var o = lies(OFFEN, {}); if (art === "zettel") o.zettel = wert; else { o[art] = o[art] || {}; for (var k in wert) o[art][k] = wert[k]; }
    setz(OFFEN, o); sende().catch(function () {});
  }
  window.DTVKonto = { melde: melde };

  var stand = null;
  function hole() { return sende().catch(function () {}).then(function () { return ruf("konto"); }).then(function (k) { stand = k; if (k.an) { if (lies(AN, null) && !lies(OFFEN, null)) nimm(k); } else setz(AN, null); return k; }); }

  /* Beitragsseiten: Merken, auch ohne Konto */
  var art = document.querySelector("article.kol"), pfad = location.pathname.replace(/\.html$/, "");
  if (art && /^\/(beitrag|dossier|meinung)\/[a-z0-9-]+$/.test(pfad)) {
    var h = art.querySelector("h1"), b = el("button", "merken"); b.type = "button"; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4.5L6 20z"/></svg><span></span>';
    var zeig = function () { var g = !!lies(KEY.gemerkt, {})[pfad]; b.setAttribute("aria-pressed", g); b.lastChild.textContent = g ? "Gemerkt" : "Merken"; };
    b.addEventListener("click", function () {
      var g = lies(KEY.gemerkt, {}), p = {}; if (g[pfad]) { delete g[pfad]; p[pfad] = null; } else g[pfad] = p[pfad] = { t: h.textContent.trim().slice(0, 200), d: new Date().toISOString().slice(0, 10) };
      setz(KEY.gemerkt, g); melde("gemerkt", p); zeig();
      hin.textContent = g[pfad] ? "Liegt in " : ""; if (g[pfad]) { var a = el("a", null, "Dein Bereich"); a.href = "/konto.html"; hin.appendChild(a); }
    });
    var z = el("p", "merkz"), hin = el("span"); hin.setAttribute("role", "status"); z.appendChild(b); z.appendChild(hin);
    var nach = art.querySelector(".mk-meta") || h; nach.parentNode.insertBefore(z, nach.nextSibling); zeig(); document.addEventListener("dtv-daten", zeig);
  }

  /* Hinweis unter der Überschrift von Mein Zettel */
  function hinweis() { var n = $("z-hinweis"); if (!n) return; var an = lies(AN, null); n.textContent = an ? "Deine Auswahl liegt in deinem Konto und ist auf allen Geräten gleich. " : "Deine Auswahl bleibt auf diesem Gerät. Wir sehen sie nicht. "; var a = el("a", null, an ? "Dein Bereich" : "Auf allen Geräten nutzen"); a.href = "konto.html"; n.appendChild(a); }
  hinweis();

  var K = $("konto");
  if (!K) { if (lies(AN, null)) hole().then(hinweis, function () {}); return; }

  /* Seite "Dein Bereich" */
  var Q = new URLSearchParams(location.search), FEHLER = { abgebrochen: "Du hast die Anmeldung abgebrochen. Es wurde nichts gespeichert.", abgelaufen: "Die Anmeldung hat zu lange gedauert. Versuch es bitte noch einmal.", google: "Google hat die Anmeldung nicht bestätigt. Versuch es bitte noch einmal.", einrichtung: "Die Anmeldung ist noch nicht eingerichtet.", server: "Gerade klappt es nicht. Versuch es in ein paar Minuten noch einmal." };
  function knopf(t, c, f) { var x = el("button", "knopf " + (c || ""), t); x.type = "button"; x.addEventListener("click", f); return x; }
  function sag(t) { $("k-meldung").textContent = t || ""; $("k-meldung").hidden = !t; }
  function listeG() {
    var g = lies(KEY.gemerkt, {}), L = Object.keys(g).sort(function (a, b) { return g[a].d < g[b].d ? 1 : -1; }), u = $("gemerkt"); u.textContent = ""; $("g-leer").hidden = L.length > 0; u.hidden = !L.length;
    L.forEach(function (p) { var l = el("li"), a = el("a"), s = el("span"); a.href = p + ".html"; s.appendChild(el("b", null, g[p].t)); s.appendChild(el("small", null, "Gemerkt am " + g[p].d.split("-").reverse().map(Number).join("."))); a.appendChild(s); l.appendChild(a);
      var w = el("button", "weg", "Entfernen"); w.type = "button"; w.setAttribute("aria-label", g[p].t + " entfernen"); w.addEventListener("click", function () { var h2 = lies(KEY.gemerkt, {}), d = {}; delete h2[p]; d[p] = null; setz(KEY.gemerkt, h2); melde("gemerkt", d); listeG(); }); l.appendChild(w); u.appendChild(l); });
  }
  function abgemeldet() {
    K.textContent = ""; $("k-verwalten").hidden = true;
    K.appendChild(el("h2", null, "Auf allen Geräten dabei"));
    K.appendChild(el("p", null, "Mit einem Konto findest du deinen Zettel, gemerkte Beiträge und deine Antworten auf jedem Handy und Computer wieder. Lesen kannst du alles auch ohne."));
    var a = el("a", "knopf hell", "Mit Google anmelden"); a.href = "/api/anmelden"; K.appendChild(a);
    var s = el("small"); s.appendChild(document.createTextNode("Ab 16 Jahren. Wir speichern deine E-Mail-Adresse und was du hier auswählst, sonst nichts. Du kannst dein Konto jederzeit selbst löschen. ")); var d = el("a", null, "Datenschutz"); d.href = "datenschutz.html#konto"; s.appendChild(d); K.appendChild(s);
  }
  function angemeldet(k) {
    K.textContent = ""; $("k-verwalten").hidden = false;
    K.appendChild(el("h2", null, "Du bist angemeldet")); K.appendChild(el("p", null, k.email)); K.appendChild(el("small", null, "Zettel, Gemerktes und Antworten sind auf allen Geräten gleich, auf denen du dich anmeldest."));
    K.appendChild(knopf("Abmelden", "", function () { sende().catch(function () {}).then(function () { return ruf("abmelden", "POST"); }).then(function () { leere(); listeG(); abgemeldet(); sag("Du bist abgemeldet. Deine Auswahl ist von diesem Gerät entfernt und bleibt in deinem Konto."); }, function () { sag(FEHLER.server); }); }));
  }
  function fertig(k) { setz(AN, 1); nimm(k); listeG(); angemeldet(k); var z = Q.get("zurueck"); if (z && z !== "/konto.html" && /^\/[a-z0-9]/i.test(z)) location.replace(z); }
  function uebernehmen(k, l) {
    K.textContent = ""; K.appendChild(el("h2", null, "Auswahl übernehmen?")); K.appendChild(el("p", null, "Auf diesem Gerät liegt schon etwas: dein Zettel, Gemerktes oder Antworten. Soll das in dein Konto?"));
    var zwei = el("div", "zwei"), hin2 = function () { sag(FEHLER.server); };
    zwei.appendChild(knopf("Übernehmen", "hell", function () { var z = k.zettel.concat(l.zettel).filter(function (x, i, a) { return a.indexOf(x) === i; }), f = {}, g = {}; Object.keys(l.fragen).forEach(function (x) { if (!(x in k.fragen)) f[x] = l.fragen[x]; }); Object.keys(l.gemerkt).forEach(function (x) { if (!(x in k.gemerkt)) g[x] = l.gemerkt[x]; }); ruf("daten", "PUT", { zettel: z, fragen: f, gemerkt: g }).then(function (n) { n.email = k.email; fertig(n); }, hin2); }));
    zwei.appendChild(knopf("Nein, verwerfen", "", function () { fertig(k); })); K.appendChild(zwei);
  }
  listeG(); document.addEventListener("dtv-daten", listeG);
  if (Q.get("fehler")) sag(FEHLER[Q.get("fehler")] || FEHLER.server);
  if (lies(AN, null) || Q.get("neu")) {
    K.appendChild(el("p", null, "Einen Moment …"));
    hole().then(function (k) { K.textContent = ""; if (!k.an) { abgemeldet(); return; } var l = lokal(); if (!lies(AN, null) && voll(l) && JSON.stringify(l) !== JSON.stringify(lokalForm(k))) uebernehmen(k, l); else if (!lies(AN, null)) fertig(k); else angemeldet(k); }, function () { K.textContent = ""; abgemeldet(); sag(FEHLER.server); });
  } else abgemeldet();
  function lokalForm(k) { return { zettel: k.zettel, fragen: k.fragen, gemerkt: k.gemerkt }; }
  if (location.search) history.replaceState(null, "", location.pathname);

  $("k-daten").addEventListener("click", function () { ruf("konto").then(function (k) { var a = el("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(k, null, 2)], { type: "application/json" })); a.download = "doytschlandtv-meine-daten.json"; document.body.appendChild(a); a.click(); a.remove(); }, function () { sag(FEHLER.server); }); });
  $("k-alle").addEventListener("click", function () { ruf("abmelden?alle", "POST").then(function () { leere(); listeG(); abgemeldet(); sag("Du bist auf allen Geräten abgemeldet."); }, function () { sag(FEHLER.server); }); });
  $("k-loeschen").addEventListener("click", function () { $("k-sicher").hidden = false; $("k-ja").focus(); });
  $("k-nein").addEventListener("click", function () { $("k-sicher").hidden = true; $("k-loeschen").focus(); });
  $("k-ja").addEventListener("click", function () { ruf("loeschen", "POST").then(function () { leere(); $("k-sicher").hidden = true; listeG(); abgemeldet(); sag("Dein Konto und alles darin ist gelöscht."); }, function () { sag(FEHLER.server); }); });
})();
