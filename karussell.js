/* Karussell-Ansicht: zeichnet Instagram-Slides (1080 x 1350) aus den Daten im Browser,
   zum Speichern oder direkten Teilen. Daten: day.karussells = [{ thema, slides:[...], caption, hashtags }]
   Slide-Typen: hook, fakten, zahl, betrifft, einordnung, vergleich (nur bei echter Verzerrung), meinung, cta. */
(function () {
  "use strict";
  var W = 1080, H = 1440, PAD = 60;
  var C = { paper: "#f9f7f1", ink: "#101010", red: "#b3151b", muted: "#4a4740", rule: "#55524b", pink: "#e3bcc0" };
  var PF = '"Playfair Display", Georgia, "Times New Roman", serif';
  var IS = '"Instrument Serif", "Playfair Display", Georgia, serif';
  var SANS = 'Inter, "Helvetica Neue", Arial, sans-serif';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('400 80px "Instrument Serif"'),
      document.fonts.load('700 40px "Playfair Display"'),
      document.fonts.load('700 40px "Bodoni Moda"'),
      document.fonts.load('400 40px "Playfair Display"'),
      document.fonts.load('400 30px Inter'),
      document.fonts.load('700 30px Inter')
    ]).catch(function () {});
  }

  /* --- Textumbruch --- */
  function wordsOf(text) { return String(text || "").split(/\s+/).filter(Boolean); }
  function layout(ctx, words, maxW) {
    var lines = [], cur = [], w = 0, sp = ctx.measureText(" ").width;
    words.forEach(function (wd) {
      var ww = ctx.measureText(wd).width;
      if (cur.length && w + sp + ww > maxW) { lines.push(cur); cur = [wd]; w = ww; }
      else { w += (cur.length ? sp : 0) + ww; cur.push(wd); }
    });
    if (cur.length) lines.push(cur);
    return lines;
  }
  /* passt die Schrift an, bis der Text in die Box passt; gibt {size, lines} */
  function fit(ctx, text, fam, weight, maxW, maxH, start, min, lh) {
    var words = wordsOf(text);
    function wordsFit() {
      for (var k = 0; k < words.length; k++) if (ctx.measureText(words[k]).width > maxW) return false;
      return true;
    }
    for (var s = start; s >= min; s -= 2) {
      ctx.font = weight + " " + s + "px " + fam;
      var lines = layout(ctx, words, maxW);
      if (lines.length * s * lh <= maxH && wordsFit()) return { size: s, lines: lines };
    }
    var m = min;
    ctx.font = weight + " " + m + "px " + fam;
    while (!wordsFit() && m > 30) { m -= 2; ctx.font = weight + " " + m + "px " + fam; }
    return { size: m, lines: layout(ctx, words, maxW) };
  }
  function drawLines(ctx, f, x, y, lh, color, hl, hlColor) {
    ctx.textBaseline = "top";
    var sp = ctx.measureText(" ").width;
    f.lines.forEach(function (ln, i) {
      var cx = x;
      ln.forEach(function (wd) {
        var bare = wd.replace(/[.,:;!?„“"]/g, "").toLowerCase();
        ctx.fillStyle = hl && bare === hl ? hlColor : color;
        ctx.fillText(wd, cx, y + i * f.size * lh);
        cx += ctx.measureText(wd).width + sp;
      });
    });
    return y + f.lines.length * f.size * lh;
  }
  function block(ctx, text, fam, weight, x, y, maxW, maxH, start, min, lh, color, hl, hlColor) {
    var f = fit(ctx, text, fam, weight, maxW, maxH, start, min, lh);
    return drawLines(ctx, f, x, y, lh, color, hl, hlColor);
  }
  function label(ctx, text, x, y, color) {
    ctx.font = "700 28px " + SANS;
    ctx.fillStyle = color;
    ctx.textBaseline = "top";
    var t = String(text).toUpperCase().split("").join(String.fromCharCode(8202));
    ctx.fillText(t, x, y);
  }

  /* --- Slide zeichnen (Stil: Canva-Vorlage "Nachrichten-Karussell", 1080 x 1440) --- */
  function setLS(ctx, px) { if ("letterSpacing" in ctx) ctx.letterSpacing = px + "px"; }
  function hlSet(t) {
    var o = {};
    wordsOf(t).forEach(function (w) { o[w.replace(/[.,:;!?„“"]/g, "").toLowerCase()] = 1; });
    return o;
  }
  function drawLines2(ctx, f, x, y, lh, color, hl, hlColor, stroke) {
    ctx.textBaseline = "top";
    var sp = ctx.measureText(" ").width;
    f.lines.forEach(function (ln, i) {
      var cx = x;
      ln.forEach(function (wd) {
        var bare = wd.replace(/[.,:;!?„“"]/g, "").toLowerCase();
        var col = hl && hl[bare] ? hlColor : color;
        ctx.fillStyle = col;
        ctx.fillText(wd, cx, y + i * f.size * lh);
        if (stroke) { ctx.strokeStyle = col; ctx.lineWidth = stroke * f.size; ctx.lineJoin = "round"; ctx.strokeText(wd, cx, y + i * f.size * lh); }
        cx += ctx.measureText(wd).width + sp;
      });
    });
    return y + f.lines.length * f.size * lh;
  }
  function head(ctx, text, fam, weight, x, y, maxW, maxH, start, min, lh, color, hl, hlColor, stroke) {
    var f = fit(ctx, text, fam, weight, maxW, maxH, start, min, lh);
    return drawLines2(ctx, f, x, y, lh, color, hl, hlColor, stroke);
  }
  function lab(ctx, text, x, y, color, maxW) {
    var sz = 34, t = String(text).toUpperCase();
    ctx.fillStyle = color; ctx.textBaseline = "top";
    for (; sz >= 22; sz -= 2) {
      ctx.font = "700 " + sz + "px " + SANS; setLS(ctx, 1.5);
      if (!maxW || ctx.measureText(t).width <= maxW) break;
    }
    ctx.fillText(t, x, y); setLS(ctx, 0);
  }
  function source(ctx, text, x, y, w, mu) {
    ctx.font = "400 29px " + SANS; ctx.fillStyle = mu;
    var f = fit(ctx, "Quelle: " + text, SANS, 400, w, 120, 29, 22, 1.35);
    drawLines2(ctx, f, x, y, 1.35, mu, null, mu, 0);
  }
  /* Themes: light / dark / red */
  var TH = {
    light: { bg: C.paper, fg: C.ink, mu: "#4a4740", ac: C.red, rule: "#55524b", soft: "#e3bcc0" },
    dark:  { bg: "#101010", fg: "#f9f7f1", mu: "#b9b5aa", ac: "#ff5a52", rule: "#6b675e", soft: "#3a3834" },
    red:   { bg: "#b3151b", fg: "#ffffff", mu: "#f4d3d3", ac: "#ffffff", rule: "#e58a8e", soft: "#d0555a" }
  };
  var THEME_OF = { hook: "dark", fakten: "light", zahl: "red", betrifft: "light", einordnung: "light", vergleich: "light", meinung: "dark", cta: "light", werte: "light" };
  /* Logo-Marke: weißes D im roten Kreis */
  function mark(ctx, cx, cy, r, ringCol) {
    ctx.save();
    if (ringCol) { ctx.fillStyle = ringCol; ctx.beginPath(); ctx.arc(cx, cy, r + Math.max(3, r * 0.07), 0, 6.2832); ctx.fill(); }
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.fill();
    ctx.font = "700 " + Math.round(r * 1.25) + 'px "Bodoni Moda", ' + PF;
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText("D", cx, cy + r * 0.44);
    ctx.restore(); ctx.textAlign = "left"; ctx.textBaseline = "top";
  }
  /* Kennzeichnung "300 Sekunden" (Kolumne): roter Balken rechts im Kopf */
  function band(ctx, text, xr, y) {
    ctx.save(); ctx.font = "700 26px " + SANS; setLS(ctx, 2);
    var t = String(text).toUpperCase(), w = ctx.measureText(t).width + 44;
    ctx.fillStyle = C.red; rr(ctx, xr - w, y, w, 56, 28); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.textBaseline = "middle"; ctx.fillText(t, xr - w + 22, y + 29);
    ctx.restore(); setLS(ctx, 0); ctx.textBaseline = "top";
  }
  /* Zahl deutsch: 5.19 -> "5,19", 2531 -> "2.531" */
  function deZahl(v) {
    var t = (Math.round(v * 100) / 100), ganz = t === Math.round(t);
    var a = (ganz ? String(t) : t.toFixed(2)).split(".");
    return a[0].replace(/\B(?=(\d{3})+$)/g, ".") + (a[1] ? "," + a[1] : "");
  }
  /* Folientyp "werte": Der Wert selbst steht gross, nicht eine laufende Nummer. Der Streifen ist massstabsgetreu ab null,
     gleicher Massstab fuer alle Zeilen: blass = bisher, rot = was dazukommt, gestrichelt = was wegfaellt.
     { typ:"werte", label, titel, einheit:"Euro", punkte:[{ kopf, neu:5.19, alt:4.19, text }], quelle }. Hoechstens drei Zeilen, nur gleiche Einheit.
     text ist nur fuer die Webseite (Vorlesen, Suche). */
  function drawWerte(ctx, s, x, y, mw, bottom, T) {
    var P = (s.punkte || []).slice(0, 3), eh = s.einheit || "Euro", max = 0;
    P.forEach(function (p) { max = Math.max(max, p.neu, p.alt); });
    var top = head(ctx, s.titel, IS, 400, x, y + 80, mw, 200, 104, 70, 1.04, T.fg, null, T.ac, 0.004) + 34;
    var rowH = Math.min(300, (bottom - top + 10) / Math.max(1, P.length));
    P.forEach(function (p, k) {
      var ry = top + k * rowH, d = p.neu - p.alt, sy = ry + rowH - 58, sh = 30, k1 = mw / max;
      ctx.fillStyle = T.soft; ctx.fillRect(x, ry, mw, 3);
      ctx.textBaseline = "top"; ctx.font = "700 38px " + SANS; ctx.fillStyle = T.fg; ctx.fillText(p.kopf, x, ry + 20);
      ctx.textBaseline = "alphabetic"; var gl = sy - 32;
      ctx.font = "700 " + Math.round(Math.min(112, rowH * 0.4)) + "px " + PF; ctx.fillStyle = T.ac; ctx.fillText(deZahl(p.neu), x - 4, gl);
      var nw = ctx.measureText(deZahl(p.neu)).width;
      ctx.font = "400 62px " + IS; ctx.fillStyle = T.fg; ctx.fillText(eh, x + nw + 16, gl);
      ctx.textAlign = "right";
      ctx.font = "700 40px " + SANS; ctx.fillStyle = T.ac; ctx.fillText((d < 0 ? "\u2212 " : "+ ") + deZahl(Math.abs(d)) + " " + eh, x + mw, gl - 48);
      ctx.font = "400 34px " + SANS; ctx.fillStyle = T.mu; ctx.fillText("bisher " + deZahl(p.alt), x + mw, gl);
      ctx.textAlign = "left"; ctx.textBaseline = "top";
      var fix = Math.min(p.neu, p.alt) * k1, diff = Math.abs(d) * k1;
      ctx.fillStyle = T.soft; ctx.fillRect(x, sy, fix, sh);
      if (d >= 0) { ctx.fillStyle = T.ac; ctx.fillRect(x + fix, sy, diff, sh); }
      else { ctx.setLineDash([8, 6]); ctx.lineWidth = 3; ctx.strokeStyle = T.ac; ctx.strokeRect(x + fix + 2, sy + 2, Math.max(0, diff - 4), sh - 4); ctx.setLineDash([]); }
    });
  }
  /* Folientyp "andersrum": eine Sache, zwei Blickwinkel. Die zweite Haelfte steht auf dem Kopf wie bei einer Spielkarte,
     man dreht das Handy. Beide Haelften gleich gross, gleiche Quelle, gleicher Zeitraum.
     { typ:"andersrum", titel, oben:{ label, zahl, einheit, text }, unten:{ ... }, quelle } */
  function drawAndersrum(ctx, s, i, n) {
    var HH = H / 2, mw = W - 2 * PAD;
    function half(o, T) {
      ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, HH + 1);
      mark(ctx, PAD + 38, 84, 38, null);
      ctx.font = "700 48px " + PF; ctx.fillStyle = T.fg; ctx.fillText("Doytschland", PAD + 98, 58);
      var w = ctx.measureText("Doytschland").width;
      ctx.fillStyle = T.ac; ctx.fillText("Tv", PAD + 98 + w, 58);
      if (n) { ctx.font = "700 40px " + PF; var c = (i + 1) + "/" + n; ctx.fillText(c, W - PAD - ctx.measureText(c).width, 62); }
      lab(ctx, o.label, PAD, 172, T.ac, mw);
      var fs = 236; ctx.font = "700 " + fs + "px " + PF;
      while (ctx.measureText(o.zahl).width > mw && fs > 120) { fs -= 6; ctx.font = "700 " + fs + "px " + PF; }
      ctx.textBaseline = "alphabetic"; ctx.fillStyle = T.fg; ctx.fillText(o.zahl, PAD - 8, 402);
      ctx.textBaseline = "top";
      head(ctx, o.einheit, IS, 400, PAD, 474, mw, 100, 96, 60, 1.0, T.ac, null, T.ac, 0.01);
      head(ctx, o.text, SANS, 400, PAD, 582, mw, 46, 34, 26, 1.3, T.fg, null, T.ac, 0);
      head(ctx, "Quelle: " + s.quelle, SANS, 400, PAD, 628, mw, 32, 24, 20, 1.3, T.mu, null, T.ac, 0);
    }
    half(s.oben, TH.light);
    ctx.save(); ctx.translate(W, H); ctx.rotate(Math.PI); half(s.unten, TH.dark); ctx.restore();
    /* Naht mit Aufforderung */
    ctx.font = "700 32px " + SANS;
    var t = s.hinweis || "Dreh dein Handy um", tw = ctx.measureText(t).width, pw = tw + 116, px = W - PAD - pw, ph = 68, py = HH - ph / 2;
    ctx.fillStyle = C.red; rr(ctx, px, py, pw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.textBaseline = "middle"; ctx.fillText(t, px + 80, HH + 2); ctx.textBaseline = "top";
    var ax = px + 46, r = 15; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(ax, HH, r, -0.3, Math.PI * 1.45); ctx.stroke(); ctx.lineCap = "butt";
    var ex = ax + r * Math.cos(Math.PI * 1.45), ey = HH + r * Math.sin(Math.PI * 1.45);
    ctx.beginPath(); ctx.moveTo(ex - 2, ey - 11); ctx.lineTo(ex + 13, ey - 1); ctx.lineTo(ex - 1, ey + 11); ctx.closePath(); ctx.fill();
  }
  function draw(canvas, s, i, n, img) {
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    if (s.typ === "cover" && img) { ctx.drawImage(img, 0, 0, W, H); return; }
    if (s.typ === "andersrum") { ctx.textBaseline = "top"; setLS(ctx, 0); drawAndersrum(ctx, s, i, n); return; }
    var T = TH[s.theme || THEME_OF[s.typ] || "light"];
    var fg = T.fg, mu = T.mu, ac = T.ac;
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "top"; setLS(ctx, 0);

    /* Kopf */
    mark(ctx, PAD + 38, 84, 38, T === TH.red ? "#ffffff" : null);
    var hx = PAD + 38 * 2 + 22;
    ctx.font = "700 48px " + PF; ctx.fillStyle = fg;
    ctx.fillText("Doytschland", hx, 58);
    var wd = ctx.measureText("Doytschland").width;
    ctx.fillStyle = (T === TH.red) ? "#ffffff" : (T === TH.dark ? "#ff5a52" : C.red);
    ctx.fillText("Tv", hx + wd, 58);
    if (s.band) band(ctx, s.band, W - PAD, 56);
    /* Fortschrittsbalken */
    var segW = (W - 2 * PAD - (n - 1) * 10) / n;
    for (var k = 0; k < n; k++) {
      ctx.fillStyle = k <= i ? ac : T.soft;
      ctx.fillRect(PAD + k * (segW + 10), 160, segW, 8);
    }

    var x = PAD, mw = W - 2 * PAD, y = 240, bottom = H - 150;
    function counter() {
      if (!n) return;
      ctx.font = "700 40px " + PF; ctx.fillStyle = ac; ctx.textBaseline = "top";
      var cnt = (i + 1) + "/" + n; ctx.fillText(cnt, W - PAD - ctx.measureText(cnt).width, H - 110);
    }
    function foot(q) {
      if (q) {
        var f = fit(ctx, "Quelle: " + q, SANS, 400, mw - 160, 80, 28, 22, 1.3);
        drawLines2(ctx, f, x, H - 110, 1.3, mu, null, mu, 0);
      }
      counter();
    }

    if (s.typ === "hook") {
      lab(ctx, s.kicker || "Politik", x, y, ac);
      if (img) {
        var ih = cardImg(ctx, img, x, y + 70, mw, s.bild && s.bild.fokus);
        head(ctx, s.titel, IS, 400, x, y + 70 + ih + 40, mw, bottom - (y + 70 + ih + 40) - 20, 96, 56, 1.04, fg, hlSet(s.rot), ac, 0.01);
        if (s.bild && s.bild.unter) { ctx.font = "400 24px " + SANS; ctx.fillStyle = mu; ctx.fillText(s.bild.unter, x, H - 150); }
      } else {
        head(ctx, s.titel, IS, 400, x, y + 150, mw, 880, 250, 110, 1.04, fg, hlSet(s.rot), ac, 0.02);
      }
      ctx.font = "400 40px " + SANS; ctx.fillStyle = mu; ctx.fillText("Wische für die Einordnung  →", x, H - 110);
    } else if (s.typ === "fakten") {
      lab(ctx, s.label || "Was passiert ist", x, y, ac);
      var y2 = head(ctx, s.titel, IS, 400, x, y + 80, mw, 360, 140, 80, 1.04, fg, null, ac, 0.004);
      ctx.fillStyle = ac; ctx.fillRect(x, y2 + 30, 120, 8);
      head(ctx, s.text, SANS, 400, x, y2 + 90, mw, bottom - y2 - 120, 56, 32, 1.4, fg, null, ac, 0);
      foot(s.quelle);
    } else if (s.typ === "zahl") {
      lab(ctx, s.label || "Die Zahl", x, y, fg);
      var m = String(s.zahl || "").match(/^(\S+)\s*(.*)$/) || [0, s.zahl, ""];
      var num = m[1], unit = m[2], fs = 520;
      if (/^%$/.test(unit)) { num = num + " %"; unit = ""; }
      ctx.font = "400 " + fs + "px " + PF;
      while (ctx.measureText(num).width > mw && fs > 150) { fs -= 10; ctx.font = "400 " + fs + "px " + PF; }
      ctx.fillStyle = fg; ctx.fillText(num, x - 10, y + 90);
      var uy = y + 90 + fs * 1.05;
      if (unit) { uy = head(ctx, unit, IS, 400, x, uy, mw, 200, 170, 80, 1.0, fg, null, ac, 0.02); }
      head(ctx, s.text, SANS, 400, x, Math.max(uy + 40, 900), mw, bottom - Math.max(uy + 40, 900), 52, 32, 1.35, fg, null, ac, 0);
      foot(s.quelle);
    } else if (s.typ === "betrifft") {
      lab(ctx, s.label || "Warum dich das betrifft", x, y, ac);
      var y3 = head(ctx, s.titel, IS, 400, x, y + 80, mw, 200, 104, 70, 1.04, fg, null, ac, 0.004);
      var pts = s.punkte || [], top = y3 + 40, avail = bottom - top + 20, rowH = Math.min(270, avail / Math.max(1, pts.length));
      pts.forEach(function (p, k) {
        var ry = top + k * rowH;
        ctx.fillStyle = T.soft; ctx.fillRect(x, ry, mw, 3);
        ctx.font = "400 110px " + PF; ctx.fillStyle = ac; ctx.fillText(String(k + 1), x, ry + 24);
        var tx = x + 120;
        ctx.font = "700 44px " + SANS; ctx.fillStyle = fg; ctx.fillText(p.kopf, tx, ry + 32);
        head(ctx, p.text, SANS, 400, tx, ry + 88, mw - 120, rowH - 92, 40, 30, 1.32, mu, null, ac, 0);
      });
      foot(s.quelle);
    } else if (s.typ === "einordnung") {
      lab(ctx, s.label || "Einordnung", x, y, ac);
      ctx.fillStyle = ac; ctx.fillRect(x, y + 90, 10, bottom - y - 120);
      var y4 = head(ctx, s.titel, IS, 400, x + 50, y + 90, mw - 50, 360, 120, 70, 1.04, fg, null, ac, 0.004);
      head(ctx, s.text, SANS, 400, x + 50, y4 + 40, mw - 50, bottom - y4 - 70, 52, 32, 1.4, fg, null, ac, 0);
      foot(s.quelle);
    } else if (s.typ === "vergleich") {
      lab(ctx, s.labelA || "Behauptung", x, y, mu);
      var yb = head(ctx, s.behauptung, PF, 400, x, y + 70, mw, 330, 64, 36, 1.25, mu, null, ac, 0);
      ctx.fillStyle = ac; ctx.fillRect(x, yb + 50, mw, 6);
      lab(ctx, s.labelB || "Fakt", x, yb + 110, ac);
      head(ctx, s.fakt, IS, 400, x, yb + 180, mw, bottom - yb - 210, 110, 52, 1.1, fg, null, ac, 0.01);
      foot(s.quelle);
    } else if (s.typ === "meinung") {
      lab(ctx, "Unsere Einordnung – Meinung", x, y, ac);
      var qtxt = String(s.text || "").replace(/^[„“"]|[“"]$/g, ""), ty0;
      if (img) {
        var bh = 420, by = y + 64;
        ctx.save(); rr(ctx, x, by, mw, bh, 14); ctx.clip();
        var sc = Math.max(mw / img.width, bh / img.height), dw = img.width * sc, dh = img.height * sc;
        var fy2 = (s.bild && s.bild.fokus != null) ? s.bild.fokus : 0.4;
        ctx.drawImage(img, x + (mw - dw) / 2, by - Math.max(0, Math.min(dh - bh, dh * fy2 - bh / 2)), dw, dh);
        ctx.restore();
        if (s.bild && s.bild.unter) { ctx.font = "400 22px " + SANS; ctx.fillStyle = mu; ctx.fillText(s.bild.unter, x, by + bh + 10); }
        ty0 = by + bh + 60;
      } else {
        ctx.font = "400 240px " + PF; ctx.fillStyle = ac; ctx.fillText("„", x - 6, y + 10);
        ty0 = y + 300;
      }
      var qb = img ? (s.handlung ? 330 : 440) : (s.handlung ? 560 : 760);
      var y5 = head(ctx, qtxt, IS, 400, x, ty0, mw, qb, img ? 74 : 100, img ? 44 : 54, 1.1, fg, null, ac, 0.01);
      if (s.handlung) {
        ctx.fillStyle = T.soft; ctx.fillRect(x, y5 + 30, mw, 3);
        lab(ctx, "Was du tun kannst", x, y5 + 56, ac);
        head(ctx, s.handlung, SANS, 400, x, y5 + 108, mw, bottom - y5 - 118, 40, 26, 1.4, fg, null, ac, 0);
      }
      ctx.font = "700 30px " + SANS; ctx.fillStyle = mu; ctx.fillText("MEINUNG, KEINE NACHRICHT", x, H - 110);
      counter();
    } else if (s.typ === "werte") {
      lab(ctx, s.label || "Alt und neu", x, y, ac);
      drawWerte(ctx, s, x, y, mw, bottom, T);
      foot(s.quelle);
    } else if (s.typ === "ausloeser") {
      lab(ctx, s.label || "So funktioniert es", x, y, ac);
      var yA = head(ctx, s.titel, IS, 400, x, y + 80, mw, 200, 104, 70, 1.04, fg, null, ac, 0.004);
      ctx.font = "400 30px " + SANS; ctx.fillStyle = mu;
      ctx.fillText("Preisanstieg pro Woche.  Grau: EU-Schnitt.  Rot: Deutschland.", x, yA + 24);
      var fy0 = yA + 84, ph = 330, gap = 28, SC = 14;
      (s.faelle || []).forEach(function (fa, fi) {
        var py = fy0 + fi * (ph + gap);
        ctx.fillStyle = T.soft; rr(ctx, x, py, mw, ph, 18); ctx.fill();
        ctx.font = "700 36px " + SANS; ctx.fillStyle = fg; ctx.textBaseline = "top";
        ctx.fillText(fa.titel, x + 28, py + 24);
        var bt = fa.greift ? "Deckel greift" : "Deckel greift nicht", bw;
        ctx.font = "700 30px " + SANS; bw = ctx.measureText(bt).width + 44;
        ctx.fillStyle = fa.greift ? ac : fg; rr(ctx, x + mw - bw - 24, py + 20, bw, 52, 12); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.fillText(bt, x + mw - bw - 24 + 22, py + 30);
        var base = py + ph - 54;
        for (var wk = 0; wk < 3; wk++) {
          var gx = x + 34 + wk * 310, eu = fa.eu[wk], de = fa.de[wk];
          var he = eu * SC, hd = de * SC, th = (eu + 5) * SC;
          ctx.fillStyle = "#b9b4a6"; ctx.fillRect(gx + 14, base - he, 96, he);
          ctx.fillStyle = ac; ctx.fillRect(gx + 130, base - hd, 96, hd);
          ctx.font = "700 28px " + SANS; ctx.textAlign = "center";
          ctx.fillStyle = mu; ctx.fillText("+" + eu + " %", gx + 62, base - he - 36);
          ctx.fillStyle = fg; ctx.fillText("+" + de + " %", gx + 178, base - hd - 36);
          ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = fg;
          ctx.beginPath(); ctx.moveTo(gx + 4, base - th); ctx.lineTo(gx + 236, base - th); ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = "400 26px " + SANS; ctx.fillStyle = mu; ctx.fillText("Woche " + (wk + 1), gx + 120, base + 12);
          ctx.textAlign = "left";
        }
      });
      var yEnd = fy0 + (s.faelle || []).length * (ph + gap) - gap;
      ctx.font = "400 26px " + SANS; ctx.fillStyle = mu; ctx.textBaseline = "top";
      ctx.fillText(s.text || "", x, yEnd + 22);
      foot(s.quelle);
    } else if (s.typ === "cta") {
      lab(ctx, "Deine Meinung", x, y, ac);
      var yq = head(ctx, s.frage || "Was denkst du?", IS, 400, x, y + 80, mw, 520, 180, 90, 1.05, fg, null, ac, 0.025);
      ctx.fillStyle = ac; ctx.fillRect(x, yq + 50, 120, 8);
      ctx.font = "400 46px " + SANS; ctx.fillStyle = fg;
      var zl = s.zeilen || ["Kommentieren · Speichern · Teilen", "Folge uns für täglich eine Einordnung."];
      ctx.fillText(zl[0], x, yq + 110);
      ctx.fillText(zl[1], x, yq + 175);
      mark(ctx, x + 80, H - 290, 80, null);
      ctx.font = "400 120px " + IS;
      var lw = ctx.measureText("Doytschland").width, lx = x + 200;
      ctx.fillStyle = fg; ctx.fillText("Doytschland", lx, H - 345);
      ctx.fillStyle = C.red; ctx.fillText("Tv", lx + lw, H - 345);
      counter();
    }
  }

  /* --- Storys (10 Sekunden): 1080 x 1920, optional mit frei lizenziertem Foto --- */
  var SW = 1080, SH = 1920;
  function drawStory(canvas, s, img, i, n, live) {
    canvas.width = SW; canvas.height = SH;
    var ctx = canvas.getContext("2d");
    /* Story im Folien-Look (typ "betrifft"): dieselbe Folie wie im Karussell, ohne Zaehler, mit sicherem Rand oben */
    if (s.typ === "betrifft") {
      var sl = document.createElement("canvas");
      draw(sl, s, 0, 0, null);
      ctx.fillStyle = TH.light.bg; ctx.fillRect(0, 0, SW, SH);
      ctx.drawImage(sl, 0, 250);
      return;
    }
    var photo = !!img;
    var T = TH[s.theme || (i === 0 ? "dark" : "dark")];
    var fg = T.fg, ac = T.ac, mu = T.mu;
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, SW, SH);
    var card = photo && s.bild && s.bild.karte;
    if (photo && !card) {
      var r = Math.max(SW / img.width, SH / img.height), w = img.width * r, h = img.height * r;
      ctx.drawImage(img, (SW - w) / 2, (SH - h) / 2, w, h);
      var g = ctx.createLinearGradient(0, 0, 0, SH);
      g.addColorStop(0, "rgba(10,10,10,.65)"); g.addColorStop(.3, "rgba(10,10,10,.35)");
      g.addColorStop(.55, "rgba(10,10,10,.7)"); g.addColorStop(1, "rgba(10,10,10,.95)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
    }
    ctx.textBaseline = "top"; setLS(ctx, 0);
    /* Sicherer Bereich: oben 250 px und unten 340 px bleiben frei (Instagram-Oberfläche) */
    var x = 90, mw = SW - 180;
    mark(ctx, x + 38, 300, 38, null);
    ctx.font = "700 48px " + PF; ctx.fillStyle = fg;
    ctx.fillText("Doytschland", x + 100, 274);
    var wd = ctx.measureText("Doytschland").width;
    ctx.fillStyle = ac; ctx.fillText("Tv", x + 100 + wd, 274);
    if (s.band) band(ctx, s.band, x + mw, 272);
    /* Export ohne Seitenzahl und Fortschrittsbalken: Die Anzahl der Storys ändert sich im Lauf des Tages */
    var segW = (mw - (n - 1) * 10) / n;
    if (live) for (var k = 0; k < n; k++) { ctx.fillStyle = (k <= i && !live) ? ac : T.soft; ctx.fillRect(x + k * (segW + 10), 372, segW, 8); }
    var y = 560;
    lab(ctx, s.kicker || "Das Wichtigste", x, y, ac);
    if (card) {
      var cy = y + 70, ch = cardImg(ctx, img, x, cy, mw, s.bild && s.bild.fokus);
      var yc = head(ctx, s.titel, IS, 400, x, cy + ch + 40, mw, 1500 - (cy + ch + 40), 96, 56, 1.04, fg, hlSet(s.rot), ac, 0.01);
      ctx.fillStyle = ac; ctx.fillRect(x, yc + 24, 120, 8);
      if (s.text) head(ctx, s.text, SANS, 400, x, yc + 60, mw, 1500 - yc - 60, 40, 28, 1.4, fg, null, ac, 0);
      if (s.bild.unter) { ctx.font = "400 24px " + SANS; ctx.fillStyle = mu; ctx.fillText(s.bild.unter, x, 1530); }
      return;
    }
    var y2 = head(ctx, s.titel, IS, 400, x, y + 80, mw, 560, 170, 90, 1.04, fg, hlSet(s.rot), ac, 0.02);
    ctx.fillStyle = ac; ctx.fillRect(x, y2 + 30, 120, 8);
    head(ctx, s.text, SANS, 400, x, y2 + 90, mw, 1500 - y2 - 90, 54, 30, 1.4, fg, null, ac, 0);
    if (s.quelle) { ctx.font = "400 28px " + SANS; ctx.fillStyle = mu; ctx.fillText("Quelle: " + s.quelle, x, 1560 - 30); }
    if (photo && s.bild && s.bild.hinweis) {
      ctx.font = "400 22px " + SANS; ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.fillText(s.bild.hinweis, x, 1560 + 14);
    }
    if (photo && s.bild && s.bild.urheber) {
      ctx.font = "400 22px " + SANS; ctx.fillStyle = "rgba(255,255,255,.75)";
      var cr = "Foto: " + s.bild.urheber + (s.bild.lizenz ? " (" + s.bild.lizenz + ")" : "") + (s.bild.quelle ? ", " + s.bild.quelle : "");
      ctx.fillText(cr.length > 90 ? cr.slice(0, 89) + "…" : cr, x, 1560 + 14);
    }
  }
  function loadImg(url) {
    return new Promise(function (res) {
      if (!url) return res(null);
      var im = new Image(); im.crossOrigin = "anonymous";
      im.onload = function () { res(im); }; im.onerror = function () { res(null); };
      im.src = url;
    });
  }
  function storyView(day) {
    var box = el("div", "k-wrap");
    var list = day.storys || [];
    if (!list.length) { box.appendChild(el("p", "b-empty", "Die Storys für diesen Tag erscheinen täglich am Morgen.")); return box; }
    box.appendChild(el("p", "k-intro", "Fertig für Instagram- und TikTok-Storys (9:16). Bilder sind frei lizenziert, die Quelle steht auf der Story. Speichern oder direkt teilen."));
    var row = el("div", "k-row k-row-story"), cvs = [], jobs = [];
    list.forEach(function (s, i) {
      var cv = document.createElement("canvas"); cv.className = "k-slide k-story";
      cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Story " + (i + 1) + ": " + (s.titel || ""));
      row.appendChild(cv); cvs.push(cv);
      jobs.push(function () { return loadImg(s.bild && s.bild.url).then(function (im) { drawStory(cv, s, im, i, list.length); }); });
    });
    box.appendChild(row);
    var act = el("div", "k-act");
    var b = el("button", "k-btn", "Alle Storys teilen oder speichern"); b.type = "button";
    b.addEventListener("click", function () {
      Promise.all(cvs.map(toBlob)).then(function (blobs) {
        if (blobs.some(function (x) { return !x; })) { b.textContent = "Export nicht möglich (Bildquelle gesperrt)"; return; }
        var files = blobs.map(function (bl, i) { return new File([bl], "doytschlandtv-story-" + day.datum + "-" + (i + 1) + ".png", { type: "image/png" }); });
        if (navigator.canShare && navigator.canShare({ files: files })) return navigator.share({ files: files }).catch(function () {});
        files.forEach(function (f, i) { setTimeout(function () { var a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); }, i * 400); });
      });
    });
    act.appendChild(b); box.appendChild(act);
    var src = el("div", "k-cap"); src.appendChild(el("span", "k-cap-k", "Bildnachweis"));
    list.forEach(function (s, i) {
      var t = s.bild ? "Story " + (i + 1) + ": " + (s.bild.urheber || "?") + (s.bild.lizenz ? ", " + s.bild.lizenz : "") + (s.bild.quelle ? ", " + s.bild.quelle : "") : "Story " + (i + 1) + ": ohne Foto";
      var p = el("p", null, t);
      if (s.bild && s.bild.seite) { p.appendChild(document.createTextNode(" ")); var a = el("a", "inline", "Quelle öffnen"); a.href = s.bild.seite; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); }
      src.appendChild(p);
    });
    box.appendChild(src);
    fontsReady().then(function () { jobs.forEach(function (j) { j(); }); });
    return box;
  }
  /* Bild als Karte: bei Hochformat wird auf Querformat zugeschnitten (fy = Fokus von oben, 0 bis 1) */
  function cardImg(ctx, img, x, y, w, fy) {
    var ar = img.height / img.width, h = ar > 0.75 ? Math.round(w * 0.62) : Math.round(w * ar);
    ctx.save(); rr(ctx, x, y, w, h, 14); ctx.clip();
    if (ar > 0.75) {
      var sh = img.width * h / w, sy = Math.max(0, Math.min(img.height - sh, img.height * (fy == null ? 0.3 : fy) - sh / 2));
      ctx.drawImage(img, 0, sy, img.width, sh, x, y, w, h);
    } else ctx.drawImage(img, x, y, w, h);
    ctx.restore(); return h;
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* --- Ansicht --- */
  function toBlob(canvas) {
    return new Promise(function (res) { canvas.toBlob(res, "image/png"); });
  }
  function zslug(t) { return String(t || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, ""); }
  function slug(t) { return String(t || "karussell").toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-").replace(/^-|-$/g, ""); }

  function view(day) {
    var box = el("div", "k-wrap");
    var list = day.karussells || [];
    if (!list.length) {
      box.appendChild(el("p", "b-empty", "Die Karussells für diesen Tag erscheinen täglich am Morgen, kurz nach dem Briefing."));
      return box;
    }
    box.appendChild(el("p", "k-intro", "Fertig zum Posten: Slides speichern oder direkt teilen, Caption kopieren, in Instagram einfügen. Du kannst jederzeit nach links wischen."));
    var jobs = [];
    list.forEach(function (k, ki) {
      var sec = el("section", "k-sec");
      sec.appendChild(el("h3", "k-h", (ki + 1) + ". " + k.thema));
      var row = el("div", "k-row");
      var canvases = [];
      (k.slides || []).forEach(function (s, i) {
        var cv = document.createElement("canvas");
        cv.className = "k-slide";
        cv.setAttribute("role", "img");
        cv.setAttribute("aria-label", "Slide " + (i + 1) + " von " + k.slides.length + ": " + (s.titel || s.zahl || s.text || s.behauptung || s.typ));
        row.appendChild(cv);
        canvases.push(cv);
        jobs.push(function () { loadImg(s.bild && s.bild.url).then(function (im) { draw(cv, s, i, k.slides.length, im); }); });
      });
      sec.appendChild(row);

      var act = el("div", "k-act");
      var bShare = el("button", "k-btn", "Alle Slides teilen oder speichern");
      bShare.type = "button";
      bShare.addEventListener("click", function () {
        Promise.all(canvases.map(toBlob)).then(function (blobs) {
          var files = blobs.map(function (b, i) { return new File([b], "doytschlandtv-" + slug(k.thema) + "-" + (i + 1) + ".png", { type: "image/png" }); });
          /* Chrome auf Android teilt höchstens 10 Dateien auf einmal: größere Karussells in Teilen */
          var MAX = 10, n = Math.ceil(files.length / MAX), part = bShare._part || 0;
          if (part >= n) part = 0;
          var chunk = files.slice(part * MAX, (part + 1) * MAX);
          if (navigator.canShare && navigator.canShare({ files: chunk })) {
            bShare._part = (part + 1) % n;
            return navigator.share(part === 0 ? { files: chunk, text: caption(k) } : { files: chunk }).then(function () {
              if (n > 1) bShare.textContent = part + 1 < n ? "Teil " + (part + 2) + " von " + n + " teilen" : "Alle Slides teilen oder speichern";
            }).catch(function () {});
          }
          files.forEach(function (f, i) {
            setTimeout(function () {
              var a = document.createElement("a");
              a.href = URL.createObjectURL(f); a.download = f.name;
              document.body.appendChild(a); a.click(); a.remove();
              setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
            }, i * 400);
          });
        });
      });
      act.appendChild(bShare);
      var bCap = el("button", "k-btn k-btn-ghost", "Caption kopieren");
      bCap.type = "button";
      bCap.addEventListener("click", function () {
        var t = caption(k);
        var done = function () { bCap.textContent = "Kopiert"; setTimeout(function () { bCap.textContent = "Caption kopieren"; }, 2000); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () {});
      });
      act.appendChild(bCap);
      sec.appendChild(act);

      var cap = el("div", "k-cap");
      cap.appendChild(el("span", "k-cap-k", "Caption"));
      cap.appendChild(el("p", null, k.caption || ""));
      if (k.hashtags) cap.appendChild(el("p", "k-tags", Array.isArray(k.hashtags) ? k.hashtags.join(" ") : k.hashtags));
      sec.appendChild(cap);
      box.appendChild(sec);
    });
    fontsReady().then(function () { jobs.forEach(function (j) { j(); }); });
    return box;
  }
  function caption(k) {
    var tags = Array.isArray(k.hashtags) ? k.hashtags.join(" ") : (k.hashtags || "");
    return (k.caption || "") + (tags ? "\n\n" + tags : "");
  }
  window.DTVK = { view: view, storyView: storyView, drawStory: drawStory, loadImg: loadImg, draw: draw, fontsReady: fontsReady, caption: caption, slug: slug };
})();
