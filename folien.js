/* Beitragsseiten: Folien zum Durchwischen, gezeichnet mit karussell.js aus den Daten im HTML. Jede Folie erst, wenn sie in die Nähe kommt. */
(function () {
  "use strict";
  var K = window.DTVK; if (!K) return;
  Array.prototype.forEach.call(document.querySelectorAll(".folien"), function (sec) {
    var band = sec.querySelector(".fo-band"), L = JSON.parse(sec.querySelector("script").textContent), n = L.length;
    var kopf = document.createElement("div"); kopf.className = "fo-kopf"; kopf.innerHTML = '<h2>Zum Durchwischen</h2><span><button type="button" aria-label="Folie zurück">←</button><button type="button" aria-label="Folie weiter">→</button></span>';
    sec.insertBefore(kopf, band);
    Array.prototype.forEach.call(kopf.querySelectorAll("button"), function (b, i) { b.addEventListener("click", function () { band.scrollBy({ left: (i ? 1 : -1) * (band.firstChild.clientWidth + 12), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); var i = +e.target.dataset.i, s = L[i]; K.fontsReady().then(function () { return K.loadImg(s.bild && s.bild.url); }).then(function (im) { K.draw(e.target, s, i, n, im); }); }); }, { rootMargin: "400px" });
    L.forEach(function (s, i) { var c = document.createElement("canvas"); c.width = 3; c.height = 4; c.dataset.i = i; c.setAttribute("role", "img"); c.setAttribute("aria-label", "Folie " + (i + 1) + " von " + n + ": " + [s.titel || s.zahl || s.frage || s.label || "", s.text || ""].join(" ").trim()); band.appendChild(c); io.observe(c); });
  });
})();
