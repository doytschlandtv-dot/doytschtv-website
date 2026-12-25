/* Videos zum Wischen. Mit data-handy (Seite Erklärt) stecken sie in einem Smartphone und wechseln durch Hochwischen. Aus den Knöpfen .reelbtn wird ein Band: Das vordere Video läuft ohne Ton, sobald es zu sehen ist.
   Antippen hält an, "Ton an" schaltet den Ton ein und bleibt beim Weiterwischen an. Bei "Daten sparen" oder "Bewegung reduzieren" startet nichts von selbst. */
(function () {
  "use strict";
  var AUTO = !(matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData)), GLATT = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  var LAUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="an" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="aus" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
  Array.prototype.forEach.call(document.querySelectorAll(".reelbtns"), function (alt) {
    var handy = alt.hasAttribute("data-handy"), ton = false, akt = 0, sichtbar = false, gehalten = !AUTO, K = [];
    var box = el("section", "vids"), band = el("div", "vidband"); box.setAttribute("aria-label", handy ? "Videos im Smartphone, nach oben wischen" : "Videos, seitlich wischen");
    var ort = function (i) { var k = K[i].k, a = band.firstChild; return handy ? k.offsetTop - a.offsetTop : k.offsetLeft - a.offsetLeft; }, hin = function (i, art) { band.scrollTo({ left: handy ? 0 : ort(i), top: handy ? ort(i) : 0, behavior: art || GLATT }); };
    if (handy) {
      box.className = "vids handy"; var geh = el("div", "geh"), dis = el("div", "display"), pf = el("div", "vpf"), liste = el("ol", "vliste"), wink = el("p", "wink", "Nach oben wischen"); geh.appendChild(dis); dis.appendChild(band); dis.appendChild(el("i", "kamera")); dis.appendChild(wink); wink.setAttribute("aria-hidden", "true"); band.tabIndex = 0; band.setAttribute("role", "group"); band.setAttribute("aria-label", "Display, mit den Pfeiltasten nach oben und unten wechselst du das Video");
      [["Voriges Video", -1], ["Nächstes Video", 1]].forEach(function (x) { var b = el("button"); b.type = "button"; b.setAttribute("aria-label", x[0]); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (x[1] < 0 ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6") + '"/></svg>'; b.addEventListener("click", function () { geh2(akt + x[1]); }); pf.appendChild(b); });
      box.appendChild(geh); geh.appendChild(pf); box.appendChild(liste);
    } else box.appendChild(band);
    function geh2(i) { if (i < 0 || i >= K.length) return; gehalten = false; hin(i); waehle(i); }
    Array.prototype.forEach.call(alt.querySelectorAll(".reelbtn"), function (q, i) {
      var k = el("figure", "vid"), r = el("div", "vidr"), v = el("video"), play = el("button", "vplay"), s = el("button", "vton"), f = el("figcaption"), p = el("i", "vbalk"), sm = q.querySelector("small"), titel = q.dataset.titel || "";
      v.poster = q.dataset.poster || ""; v.preload = "none"; v.muted = true; v.setAttribute("muted", ""); v.playsInline = true; v.setAttribute("playsinline", ""); v.tabIndex = -1; v.setAttribute("aria-label", titel);
      play.type = s.type = "button"; play.appendChild(el("span", null, "▶")); s.innerHTML = LAUT + "<span></span>";
      r.appendChild(v); r.appendChild(play); r.appendChild(p); r.appendChild(s); f.appendChild(el("b", null, titel)); if (sm) f.appendChild(el("small", null, sm.textContent)); k.appendChild(r); k.appendChild(f); band.appendChild(k);
      if (handy) { r.removeChild(s); f.appendChild(s); var li = el("li"), lb = el("button"); lb.type = "button"; lb.appendChild(el("b", null, titel)); if (sm) lb.appendChild(el("small", null, sm.textContent)); lb.addEventListener("click", function () { geh2(i); }); li.appendChild(lb); liste.appendChild(li); }
      K.push({ lb: lb, k: k, v: v, play: play, s: s, titel: titel, src: q.dataset.reel });
      play.addEventListener("click", function () { if (i !== akt) { gehalten = false; waehle(i); hin(i); return; } gehalten = !v.paused; lauf(); });
      s.addEventListener("click", function () { ton = i === akt ? !ton : true; gehalten = false; if (i !== akt) hin(i); waehle(i); });
      v.addEventListener("timeupdate", function () { p.style.transform = "scaleX(" + (v.duration ? v.currentTime / v.duration : 0) + ")"; });
      v.addEventListener("ended", function () { if (ton) gehalten = true; else { v.currentTime = 0; lauf(); } zeig(); });
      ["play", "pause"].forEach(function (e) { v.addEventListener(e, zeig); });
    });
    function zeig() {
      K.forEach(function (x, i) {
        x.k.classList.toggle("laeuft", !x.v.paused); x.play.setAttribute("aria-label", (x.v.paused ? "Abspielen: " : "Anhalten: ") + x.titel);
        var an = ton && i === akt; x.s.classList.toggle("laut", an); x.s.lastChild.textContent = an ? "Ton aus" : "Ton an"; x.s.setAttribute("aria-label", (an ? "Ton ausschalten: " : "Ton einschalten: ") + x.titel);
        if (x.lb) x.lb.setAttribute("aria-current", i === akt);
      });
      if (handy) { pf.children[0].disabled = akt === 0; pf.children[1].disabled = akt === K.length - 1; if (akt) wink.hidden = true; }
    }
    function lauf() {
      K.forEach(function (x, i) { if (i !== akt || !sichtbar || gehalten || document.hidden) x.v.pause(); x.v.muted = !(ton && i === akt); });
      var x = K[akt];
      if (sichtbar && !gehalten && !document.hidden) { if (!x.v.getAttribute("src")) x.v.src = x.src; var w = x.v.play(); if (w) w.catch(function (e) { if (e.name === "NotAllowedError") { if (ton) { ton = false; lauf(); } else { gehalten = true; zeig(); } } }); }
      zeig();
    }
    function waehle(i) { akt = i; lauf(); }
    var uhr; band.addEventListener("scroll", function () { clearTimeout(uhr); uhr = setTimeout(function () {
      var l = handy ? band.scrollTop : band.scrollLeft, best = 0, d = 1e9; K.forEach(function (x, i) { var a = Math.abs(ort(i) - l); if (a < d) { d = a; best = i; } });
      if (!handy && l + band.clientWidth >= band.scrollWidth - 4 && innerWidth < 900) best = K.length - 1;
      var r = K[akt].k.getBoundingClientRect(), b = band.getBoundingClientRect(); if (best === akt || (!handy && r.left >= b.left - 2 && r.right <= b.right + 2 && innerWidth >= 900)) return;
      if (AUTO) gehalten = false; waehle(best);
    }, 120); }, { passive: true });
    new IntersectionObserver(function (e) { sichtbar = e[0].isIntersecting; lauf(); }, { threshold: .5 }).observe(band);
    document.addEventListener("visibilitychange", lauf);
    alt.parentNode.replaceChild(box, alt); zeig();
  });
})();
