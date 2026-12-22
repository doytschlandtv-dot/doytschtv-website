/* Startseite: wischbare Schlagzeilen-Karten ("Heute im Blick") und Ticker. Liest briefings.js, kolumnen.js, erklaert-data.js,
   aktualisiert sich also bei jedem neuen Karussell von selbst. tools/prerender.py schreibt dieselben Inhalte fest ins HTML. */
(function () {
  "use strict";
  var rail = document.getElementById("heute-liste"), head = document.getElementById("heute-datum"), tk = document.getElementById("tk-t");
  var B = (window.BRIEFINGS || []).slice().sort(function (a, b) { return a.datum < b.datum ? 1 : -1; });
  if (!B.length) return;
  var day = B[0], items = [];
  function dl(d) { return new Date(d + "T12:00:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "numeric", timeZone: "Europe/Berlin" }); }
  var cut = new Date(day.datum + "T12:00:00"); cut.setDate(cut.getDate() - 2); cut = cut.toISOString().slice(0, 10); /* heute und die zwei Tage davor */
  B.filter(function (d) { return d.datum >= cut; }).forEach(function (d) {
    (d.karussells || []).slice().reverse().forEach(function (k) { /* je Tag neuestes zuerst */
      var h = (k.slides || [])[0] || {}, b = h.bild || null;
      items.push({ k: "Nachrichten · " + dl(d.datum), t: k.thema, h: "nachrichten.html#" + encodeURIComponent(k.thema), img: b && b.url, y: b && b.fokus, u: b && b.unter });
    });
  });
  if (day.morgen && !(day.karussells || []).some(function (k) { return /^Morning Briefing/.test(k.thema); })) {
    var th = day.morgen.themen || [];
    items.push({ k: "Morning Briefing" + (day.morgen.dauer ? " · " + day.morgen.dauer : ""), t: th.length ? th[0] + (th.length > 1 ? " und " + (th.length - 1) + " weitere Themen" : "") : "Heute im Überblick", h: "briefing.html#" + day.datum, img: "titel-briefing.jpg", u: "Illustration, KI-generiert, kein Foto" });
  }
  var K = (window.KOLUMNEN || []).slice().sort(function (a, b) { return a.datum < b.datum ? 1 : -1; })[0];
  if (K) items.push({ k: "Kolumne · " + K.thema, t: K.titel, h: "meinungen.html#" + K.datum, img: K.bild && K.bild.src, u: K.bild && K.bild.unter });
  var E = window.ERKLAERT || [], e = E[E.length - 1];
  if (e) items.push({ k: "Erklärt", t: e.titel, h: "erklaert.html#" + e.id });
  function n(t, c, x) { var o = document.createElement(t); if (c) o.className = c; if (x != null) o.textContent = x; return o; }
  if (rail) {
    rail.textContent = "";
    items.forEach(function (it) {
      var a = n("a", "hc" + (it.img ? " has-img" : "") + (it.img && /^Nachrichten/.test(it.k) ? " cov" : "")); a.href = it.h;
      if (it.img) {
        var box = n("span", "hc-i");
        ["bg", "fg"].forEach(function (c) { var im = n("img", c); im.src = it.img; im.alt = ""; im.loading = "lazy"; if (c === "bg") im.setAttribute("aria-hidden", "true"); box.appendChild(im); });
        a.appendChild(box);
      }
      var tx = n("span", "hc-t"); tx.appendChild(n("span", "k", it.k)); tx.appendChild(n("strong", null, it.t)); if (it.u) tx.appendChild(n("small", null, it.u));
      a.appendChild(tx); rail.appendChild(a);
    });
  }
  var hh = document.getElementById("heute-h"); if (hh) hh.textContent = day.datum === new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" }) ? "Heute im Blick" : "Zuletzt im Blick";
  if (head) head.textContent = new Date(day.datum + "T12:00:00").toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Berlin" });
  if (tk) {
    var X = ((window.TICKER && window.TICKER.items) || []).filter(function (m) { var t = Date.parse(m.z); return !t || Date.now() - t < 864e5; });
    var seq = [], i = 0, j = 0;
    while (i < items.length || j < X.length) { if (i < items.length) seq.push({ it: items[i++] }); if (j < X.length) seq.push({ x: X[j++] }); }
    tk.textContent = "";
    [0, 1].forEach(function (c) {
      var g = n("span", "tk-g"); if (c) g.setAttribute("aria-hidden", "true");
      seq.forEach(function (e) {
        var a;
        if (e.it) { a = n("a", "own", e.it.t); a.href = e.it.h; }
        else {
          a = n("a", "ext", e.x.t); a.href = e.x.u; a.target = "_blank"; a.rel = "noopener";
          var tm = new Date(e.x.z).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
          a.appendChild(n("span", "src", " " + e.x.q + ", " + tm));
        }
        if (c) a.tabIndex = -1; g.appendChild(a);
      });
      tk.appendChild(g);
    });
    var w = tk.scrollWidth / 2; tk.style.animationDuration = Math.max(30, Math.round(w / 55)) + "s"; tk.classList.add("run");
  }
  var pv = document.getElementById("hc-prev"), nx = document.getElementById("hc-next");
  function step(d) { rail.scrollBy({ left: d * Math.min(rail.clientWidth * 0.8, 340), behavior: "smooth" }); }
  if (pv && nx && rail) { pv.onclick = function () { step(-1); }; nx.onclick = function () { step(1); }; }
  /* Selbstlauf: alle paar Sekunden springt die Leiste sanft um eine ganze Karte weiter (am Ende zurück an den Anfang).
     Greift jemand ein (Berühren, Wischen, Klicken, Tastatur), pausiert es kurz und läuft dann von der aktuellen Stelle weiter. */
  if (rail && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    var timer = null, hover = false, until = 0;
    function hold() { until = Date.now() + 3000; }
    ["pointerdown", "touchstart", "touchmove", "wheel", "keydown", "focusin"].forEach(function (ev) { rail.addEventListener(ev, hold, { passive: true }); });
    [pv, nx].forEach(function (b) { if (b) b.addEventListener("click", hold); });
    rail.addEventListener("mouseenter", function () { hover = true; });
    rail.addEventListener("mouseleave", function () { hover = false; hold(); });
    timer = setInterval(function () {
      if (hover || document.hidden || Date.now() < until) return;
      var cards = rail.querySelectorAll(".hc"), max = rail.scrollWidth - rail.clientWidth, cur = rail.scrollLeft, base = cards[0] ? cards[0].offsetLeft : 0;
      if (max <= 8) return;
      if (cur >= max - 4) { rail.scrollTo({ left: 0, behavior: "smooth" }); return; }
      for (var q = 0; q < cards.length; q++) {
        if (cards[q].offsetLeft - base > cur + 8) { rail.scrollTo({ left: Math.min(max, cards[q].offsetLeft - base), behavior: "smooth" }); return; }
      }
      rail.scrollTo({ left: 0, behavior: "smooth" });
    }, 2500);
  }
})();
