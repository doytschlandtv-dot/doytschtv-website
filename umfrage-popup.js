(function () {
  var KEY = "dtv-umfrage", FOLLOW = "dtv-popup";
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  var el = document.createElement("div");
  el.className = "pu"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "pu-u");
  el.innerHTML = '<div class="pu-box"><button class="pu-x" type="button" aria-label="Schließen">×</button>' +
    '<h2 id="pu-u">Ich spreche auch doytsch</h2><p class="s">Anonyme Umfrage zu Zugehörigkeit, Erbe und Gestaltung. Etwa 15 Minuten, freiwillig.</p>' +
    '<div class="pu-b"><a href="umfrage.html">Zur Umfrage</a></div>' +
    '<button class="pu-skip" type="button">Später</button></div>';
  var last;
  function close() {
    el.classList.remove("on"); document.documentElement.style.overflow = "";
    try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
    document.removeEventListener("keydown", key); if (last && last.focus) last.focus(); el.remove();
  }
  function key(e) {
    if (e.key === "Escape") return close();
    if (e.key !== "Tab") return;
    var f = el.querySelectorAll("a,button"), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  function open() {
    last = document.activeElement; document.body.appendChild(el); el.classList.add("on"); document.documentElement.style.overflow = "hidden";
    el.querySelector(".pu-b a").focus(); document.addEventListener("keydown", key);
  }
  el.addEventListener("click", function (e) { if (e.target === el || e.target.classList.contains("pu-x") || e.target.classList.contains("pu-skip")) close(); });
  el.querySelector(".pu-b a").addEventListener("click", function () { try { sessionStorage.setItem(KEY, "1"); } catch (e) {} });
  // Nicht zwei Popups gleichzeitig: erst das Folge-uns-Popup abwarten.
  var started = false;
  function start() {
    if (started) return; started = true;
    var seen = false; try { seen = !!sessionStorage.getItem(FOLLOW); } catch (e) {}
    if (seen) return setTimeout(open, 1500);
    var t0 = Date.now(), appeared = false;
    var iv = setInterval(function () {
      var f = document.querySelector(".pu.on");
      if (f && f !== el) appeared = true;
      if (appeared && !f) { clearInterval(iv); setTimeout(open, 800); }
      else if (!appeared && Date.now() - t0 > 20000) { clearInterval(iv); open(); }
    }, 400);
  }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();
