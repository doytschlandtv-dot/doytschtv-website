/* Startseite, Stimmt das?, Mehr und Mein Zettel. Persönliche Auswahl bleibt nur in diesem Browser (localStorage). */
(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); }, TZ = "Europe/Berlin";
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  function lies(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function merke(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function melde(a, v) { if (window.DTVKonto) window.DTVKonto.melde(a, v); }  /* nur angemeldet: Abgleich mit dem Konto */
  function tag(d) { return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d || new Date()); }
  var HEUTE = tag(), RUHIG = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  function abstand(iso) { var n = Math.round((Date.parse(iso + "T12:00:00Z") - Date.parse(HEUTE + "T12:00:00Z")) / 864e5); return n === 0 ? "heute" : n === 1 ? "morgen" : "in " + n + " Tagen"; }

  /* Storys: Ringe nur am Tag des Eintrags. Die Zeichenbibliothek lädt erst beim Antippen. */
  var ringe = $("ringe");
  if (ringe && ringe.dataset.datum === HEUTE && ringe.children.length) {
    var KS = "dtv-story-gesehen", ges = lies(KS, {}); if (ges.d !== HEUTE) ges = { d: HEUTE, i: [] };
    ringe.hidden = false;
    var laden = null, skript = function (u) { return new Promise(function (ok, nein) { var s = el("script"); s.src = u; s.onload = ok; s.onerror = nein; document.head.appendChild(s); }); };
    Array.prototype.forEach.call(ringe.children, function (b, i) {
      if (ges.i.indexOf(i) >= 0) b.className = "seen";
      b.addEventListener("click", function () {
        laden = laden || Promise.all([skript("storys-heute.js"), skript("karussell.js"), skript("stories.js")]);
        laden.then(function () { window.DTVStories.open(i); b.className = "seen"; if (ges.i.indexOf(i) < 0) ges.i.push(i); merke(KS, ges); }, function () { laden = null; });
      });
    });
  }

  /* Oben: zwischen den neuesten Beiträgen wischen. Bewegt sich nie von selbst. */
  var T = $("topnews"), P = $("punkte");
  if (T && T.children.length > 1) {
    var nT = T.children.length, tb = P.querySelectorAll("button"), ts = P.querySelector("span"), wo = -1;
    for (var q = 0; q < nT; q++) ts.appendChild(el("i"));
    ts.appendChild(el("b", "sr")); P.hidden = false;
    var stelle = function () {
      var i = Math.max(0, Math.min(nT - 1, Math.round(T.scrollLeft / T.clientWidth))); if (i === wo) return; wo = i;
      for (var j = 0; j < nT; j++) { ts.children[j].className = j === i ? "an" : ""; T.children[j].tabIndex = j === i ? 0 : -1; }
      ts.lastChild.textContent = "Beitrag " + (i + 1) + " von " + nT; tb[0].disabled = i === 0; tb[1].disabled = i === nT - 1;
    };
    stelle(); T.addEventListener("scroll", stelle, { passive: true });
    Array.prototype.forEach.call(tb, function (b, k) { b.addEventListener("click", function () { T.scrollTo({ left: (wo + (k ? 1 : -1)) * T.clientWidth, behavior: RUHIG }); }); });
  }

  /* Mein Zettel */
  var Z = window.ZETTEL, wahl = lies("dtv-zettel", null);
  function termine(w) { return Z.termine.filter(function (t) { return t.datum >= HEUTE && (!w || w.indexOf(t.thema) >= 0); }).sort(function (a, b) { return a.datum < b.datum ? -1 : 1; }); }

  /* Kurz gemeldet: Meldungen der letzten 24 Stunden, am Ende der nächste Termin vom eigenen Zettel */
  var M = $("meldungen");
  if (M) {
    Array.prototype.slice.call(M.children).forEach(function (a) {
      if (!a.dataset.z) return; var d = new Date(a.dataset.z); if (Date.now() - d > 864e5) { a.remove(); return; }
      var s = a.querySelector("small"); s.textContent = (tag(d) === HEUTE ? "Heute" : "Gestern") + ", " + d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: TZ }) + " Uhr · " + s.textContent;
    });
    var n0 = Z && wahl && termine(wahl)[0];
    if (n0) { var a0 = el("a"); a0.href = "zettel.html"; a0.appendChild(el("small", "fuer", "Für dich, " + abstand(n0.datum))); a0.appendChild(el("b", null, n0.titel + ". " + n0.text)); M.appendChild(a0); }
    var anz = M.children.length, z = document.querySelector(".zaehl"), w = $("kurz-w");
    if (!anz) $("kurz").hidden = true;
    var stelleK = function () { return Math.round(M.scrollLeft / M.clientWidth); }, zeig = function () { z.textContent = anz > 1 ? stelleK() + 1 + " von " + anz : ""; }; zeig(); w.hidden = anz < 2;
    var nextK = function () { var i = stelleK() + 1; M.scrollTo({ left: i >= anz ? 0 : i * M.clientWidth, behavior: RUHIG }); };
    M.addEventListener("scroll", zeig, { passive: true });
    /* Blättert alle 7 Sekunden weiter, solange es zu sehen ist. Berühren, Maus darüber oder Tastatur hält an, der Knopf ganz. */
    var P2 = $("kurz-p"), an = RUHIG === "smooth", sicht = false, bis = 0, drauf = false;
    var knopfK = function () { P2.innerHTML = an ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>'; P2.setAttribute("aria-label", an ? "Automatisches Weiterblättern anhalten" : "Automatisch weiterblättern"); };
    if (anz > 1) {
      knopfK(); P2.hidden = false;
      P2.addEventListener("click", function () { an = !an; bis = Date.now() + 1500; knopfK(); });
      new IntersectionObserver(function (e) { sicht = e[0].isIntersecting; if (sicht) bis = Date.now() + 5000; }, { threshold: .6 }).observe(M);
      ["pointerdown", "touchmove", "wheel"].forEach(function (x) { M.addEventListener(x, function () { bis = Date.now() + 15000; }, { passive: true }); });
      M.addEventListener("mouseenter", function () { drauf = true; }); M.addEventListener("mouseleave", function () { drauf = false; });
      setInterval(function () { if (!an || !sicht || drauf || document.hidden || M.matches(":focus-within") || Date.now() < bis) return; bis = Date.now() + 7000; nextK(); }, 500);
    }
    w.addEventListener("click", function () { bis = Date.now() + 15000; nextK(); });
  }

  /* Stimmt das? */
  var F = (window.STIMMT || []).filter(function (f) { return f.von <= HEUTE && f.bis >= HEUTE; }), KF = "dtv-stimmt";
  function frage(box, f, ebene) {
    var ant = lies(KF, {}), a = ant[f.id]; box.textContent = "";
    box.appendChild(el(ebene || "h2", null, f.frage));
    if (!a) {
      box.appendChild(el("p", null, "Tipp zuerst, dann siehst du die Antwort mit Quelle."));
      var z2 = el("div", "zwei");
      ["Ja", "Nein"].forEach(function (x) { var b = el("button", "knopf hell", x); b.type = "button"; b.addEventListener("click", function () { ant = lies(KF, {}); ant[f.id] = x; merke(KF, ant); var nn = {}; nn[f.id] = x; melde("fragen", nn); a = x; loese(); box.querySelector("[tabindex]").focus({ preventScroll: true }); }); z2.appendChild(b); });
      box.appendChild(z2);
    } else loese();
    function loese() {
      while (box.children.length > 1) box.lastChild.remove();
      var u = el("p", "urteil", a === f.richtig ? "Richtig getippt" : "Knapp daneben"); u.tabIndex = -1; box.appendChild(u);
      var p = el("p"); p.appendChild(el("strong", null, f.antwort + " ")); p.appendChild(document.createTextNode(f.text)); box.appendChild(p);
      box.appendChild(el("small", null, "Quellen: " + f.quelle));
      var l = el("a", "knopf hell", "Den ganzen Beitrag lesen"); l.href = f.link; box.appendChild(l);
    }
  }
  if ($("frage") && F.length) {
    var ant0 = lies(KF, {}), offen = F.filter(function (f) { return !ant0[f.id]; })[0];
    $("stimmt").hidden = false; frage($("frage"), offen || F[Math.floor(Date.parse(HEUTE) / 864e5) % F.length]);
  }
  if ($("fragen")) { if (!F.length) $("fragen").textContent = "Gerade gibt es keine offene Frage."; F.forEach(function (f) { var b = el("div", "frage"); $("fragen").appendChild(b); frage(b, f); });
    document.addEventListener("dtv-daten", function () { var a = lies(KF, {}); F.forEach(function (f, i) { if (a[f.id]) frage($("fragen").children[i], f); }); }); }

  /* Mehr: Suche */
  var such = $("such");
  if (such) {
    var li = Array.prototype.slice.call(document.querySelectorAll("#treffer li")), art = "Alles", alle = false;
    var filtere = function () {
      var q = such.value.trim().toLowerCase(), k = 0, sum = 0;
      li.forEach(function (x) { var ok = (art === "Alles" || x.dataset.a === art) && (!q || x.textContent.toLowerCase().indexOf(q) >= 0); if (ok) sum++; x.hidden = !(ok && (alle || q || k < 8)); if (!x.hidden) k++; });
      $("mehr-zeigen").hidden = k >= sum; $("mehr-zeigen").textContent = "Alle " + sum + " zeigen"; $("nichts").hidden = sum > 0;
    };
    such.addEventListener("input", filtere);
    $("mehr-zeigen").addEventListener("click", function () { alle = true; filtere(); });
    $("arten").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; art = b.textContent; alle = false; Array.prototype.forEach.call(this.children, function (x) { x.setAttribute("aria-pressed", x === b); }); filtere(); });
    filtere();
  }

  /* Mein Zettel: Seite */
  if ($("zettel")) {
    wahl = wahl || [];
    var MON = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sep.", "Okt.", "Nov.", "Dez."];
    var kalender = function (t) {
      var d = t.datum.replace(/-/g, ""), e = new Date(Date.parse(t.datum + "T12:00:00Z") + 864e5).toISOString().slice(0, 10).replace(/-/g, ""), x = function (s) { return s.replace(/([,;\\])/g, "\\$1"); };
      var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DoytschlandTv//Mein Zettel//DE", "BEGIN:VEVENT", "UID:" + t.id + "@doytschtv.de", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + e, "SUMMARY:" + x(t.titel), "DESCRIPTION:" + x(t.text + " https://doytschtv.de" + t.link), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + x(t.titel), "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      var a = el("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = t.id + ".ics"; document.body.appendChild(a); a.click(); a.remove();
    };
    var liste = function () {
      var l = termine(wahl), h = $("zettel"); h.textContent = "";
      $("z-titel").textContent = !wahl.length ? "Was gehört zu deinem Alltag?" : l.length === 1 ? "Eine Sache steht an." : l.length ? ["", "", "Zwei", "Drei", "Vier", "Fünf", "Sechs", "Sieben", "Acht"][l.length] || l.length : "Gerade steht nichts an."; if (wahl.length && l.length > 1) $("z-titel").textContent += " Dinge stehen an.";
      $("zettel").hidden = !l.length || !wahl.length;
      if (wahl.length) l.forEach(function (t) {
        var i = el("li"), d = el("div", "d"), p = t.datum.split("-"); d.appendChild(el("b", null, +p[2] + ".")); d.appendChild(document.createTextNode(MON[p[1] - 1])); i.appendChild(d);
        var a = el("a"); a.href = t.link; a.appendChild(el("b", null, t.titel)); a.appendChild(el("span", null, t.text)); a.appendChild(el("small", null, abstand(t.datum))); i.appendChild(a);
        var b = el("button", null, "In meinen Kalender"); b.type = "button"; b.setAttribute("aria-label", t.titel + ": in meinen Kalender"); b.addEventListener("click", function () { kalender(t); }); i.appendChild(b); h.appendChild(i);
      });
    };
    Z.themen.forEach(function (t) { var b = el("button", null, t[1]); b.type = "button"; b.setAttribute("aria-pressed", wahl.indexOf(t[0]) >= 0); b.addEventListener("click", function () { var i = wahl.indexOf(t[0]); if (i < 0) wahl.push(t[0]); else wahl.splice(i, 1); b.setAttribute("aria-pressed", i < 0); merke("dtv-zettel", wahl); melde("zettel", wahl); liste(); }); b.dataset.id = t[0]; $("alltag").appendChild(b); });
    liste();
    document.addEventListener("dtv-daten", function () { wahl = lies("dtv-zettel", []); Array.prototype.forEach.call($("alltag").children, function (b) { b.setAttribute("aria-pressed", wahl.indexOf(b.dataset.id) >= 0); }); liste(); });
    var g = function (n) { return Math.round(n).toLocaleString("de-DE"); }, c2 = function (n) { return n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }, R = [
      { n: "Mindestlohn", min: 1, max: 40, st: 1, w: 20, l: function (v) { return "Ich arbeite " + v + (v === 1 ? " Stunde" : " Stunden") + " pro Woche"; }, k: "Dein Plus im Monat ab Januar 2027, brutto", o: function (v) { return [c2(v * 52 / 12 * 0.7) + " €", "Neu: " + c2(v * 52 / 12 * 14.6) + " € statt " + c2(v * 52 / 12 * 13.9) + " €"]; }, q: "Rechnung: Stunden × 52 ÷ 12 × 14,60 statt 13,90 Euro, gerundet. Gilt, wenn du bisher genau den Mindestlohn bekommst." },
      { n: "Strom", min: 500, max: 8000, st: 100, w: 3000, l: function (v) { return "Ich verbrauche " + g(v) + " Kilowattstunden im Jahr"; }, k: "Weniger Stromsteuer im Jahr 2027", o: function (v) { return [g(v * 0.0232) + " €", "Wenn dein Anbieter die Senkung voll weitergibt"]; }, q: "Rechnung: Kilowattstunden × 2,32 Cent, inklusive Mehrwertsteuer. Zunächst nur für 2027." }
    ], rbox = $("rechner"), setz = function (r) {
      rbox.textContent = ""; var e = el("div", "erg"), k = el("small", null, r.k), s = el("strong"), u = el("span"), lab = el("label"), inp = el("input");
      e.appendChild(k); e.appendChild(s); e.appendChild(u); inp.type = "range"; inp.id = "r-wert"; inp.min = r.min; inp.max = r.max; inp.step = r.st; inp.value = r.w; lab.htmlFor = "r-wert";
      var rech = function () { r.w = +inp.value; var o = r.o(r.w); s.textContent = o[0]; u.textContent = o[1]; lab.textContent = r.l(r.w); }; inp.addEventListener("input", rech); rech();
      rbox.appendChild(e); rbox.appendChild(lab); rbox.appendChild(inp); rbox.appendChild(el("small", null, r.q));
    };
    R.forEach(function (r, i) { var b = el("button", null, r.n); b.type = "button"; b.setAttribute("aria-pressed", !i); b.addEventListener("click", function () { Array.prototype.forEach.call($("r-wahl").children, function (x) { x.setAttribute("aria-pressed", x === b); }); setz(r); }); $("r-wahl").appendChild(b); }); setz(R[0]);
  }
})();
