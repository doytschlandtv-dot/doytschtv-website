/* Anmeldung mit Google und Speichern von Zettel, Antworten und gemerkten Beiträgen (Cloudflare Worker, Datenbank D1).
   Ablauf: OpenID Connect mit Code, state, nonce und PKCE. Das Konto hängt an Googles "sub", nicht an der E-Mail. */
const TAGE = 90, SITZ = "__Host-dtv", LOGIN = "__Host-dtv-login";
const AUTH = "https://accounts.google.com/o/oauth2/v2/auth", TOKEN = "https://oauth2.googleapis.com/token";
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const zufall = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const sha = async (s) => b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const tag = () => new Date().toISOString().slice(0, 10);
const KOPF = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
const json = (d, status = 200, mehr = {}) => new Response(JSON.stringify(d), { status, headers: { ...KOPF, "Content-Type": "application/json; charset=utf-8", ...mehr } });
const keks = (name, wert, sek) => `${name}=${wert}; Path=/; Max-Age=${sek}; HttpOnly; Secure; SameSite=Lax`;
function kekse(req) { const o = {}; for (const t of (req.headers.get("Cookie") || "").split(/;\s*/)) { const i = t.indexOf("="); if (i > 0) o[t.slice(0, i)] = t.slice(i + 1); } return o; }
function weiter(url, ...ks) { const h = new Headers({ ...KOPF, Location: url }); ks.forEach((k) => h.append("Set-Cookie", k)); return new Response(null, { status: 302, headers: h }); }
/* Rücksprung nur auf eigene Seiten */
function ziel(z) { return typeof z === "string" && /^\/[a-z0-9][a-z0-9\-\/.]{0,200}$/i.test(z) && !z.startsWith("/api") ? z : "/konto.html"; }
const lese = (s, d) => { try { return JSON.parse(s); } catch { return d; } };

async function wer(req, env) {
  const t = kekse(req)[SITZ]; if (!t || t.length > 100) return null;
  const hash = await sha(t);
  const k = await env.DB.prepare("SELECT k.* FROM sitzung s JOIN konto k ON k.id = s.konto WHERE s.hash = ? AND s.bis > ?").bind(hash, Date.now()).first();
  if (!k) return null;
  if (k.gesehen !== tag()) await env.DB.prepare("UPDATE konto SET gesehen = ? WHERE id = ?").bind(tag(), k.id).run();
  return { ...k, hash };
}
const daten = (k) => ({ zettel: lese(k.zettel, []), fragen: lese(k.fragen, {}), gemerkt: lese(k.gemerkt, {}) });

async function anmelden(url, env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return weiter("/konto.html?fehler=einrichtung&fehlt=" + ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"].filter((n) => !env[n]).join("+") + "&da=" + encodeURIComponent(Object.keys(env).join("|")));  // nur die Namen, nie Werte
  const state = zufall(), nonce = zufall(), ver = zufall();
  const p = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: url.origin + "/api/anmelden/zurueck", response_type: "code", scope: "openid email", state, nonce, code_challenge: await sha(ver), code_challenge_method: "S256", prompt: "select_account" });
  return weiter((env.TEST_AUTH || AUTH) + "?" + p, keks(LOGIN, [state, nonce, ver, encodeURIComponent(ziel(url.searchParams.get("zurueck")))].join("."), 600));
}

async function zurueck(req, url, env) {
  const weg = keks(LOGIN, "", 0), fehl = (f) => weiter("/konto.html?fehler=" + f, weg);
  const [state, nonce, ver, ...teile] = (kekse(req)[LOGIN] || "").split("."), z = teile.join(".");
  if (url.searchParams.get("error")) return fehl("abgebrochen");
  if (!state || !ver || !z || url.searchParams.get("state") !== state) return fehl("abgelaufen");
  const r = await fetch(env.TEST_TOKEN || TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: url.searchParams.get("code") || "", client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: url.origin + "/api/anmelden/zurueck", grant_type: "authorization_code", code_verifier: ver }) });
  if (!r.ok) { console.error("Google antwortet mit", r.status); return fehl("google"); }
  /* Das Token kommt über HTTPS direkt von Google, deshalb werden nur die Angaben geprüft, nicht die Signatur. */
  let c; try { const t = (await r.json()).id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t), (x) => x.charCodeAt(0)))); } catch { return fehl("google"); }
  if (!["https://accounts.google.com", "accounts.google.com"].includes(c.iss) || c.aud !== env.GOOGLE_CLIENT_ID || !(c.exp * 1000 > Date.now()) || c.nonce !== nonce || !c.sub || !c.email || c.email_verified !== true) return fehl("google");
  const da = await env.DB.prepare("INSERT INTO konto (id, google_sub, email, erstellt, gesehen) VALUES (?1, ?2, ?3, ?4, ?4) ON CONFLICT(google_sub) DO UPDATE SET email = ?3, gesehen = ?4 RETURNING id").bind(crypto.randomUUID(), c.sub, c.email, tag()).first();
  const t = zufall(), alt = kekse(req)[SITZ], ops = [env.DB.prepare("INSERT INTO sitzung (hash, konto, bis) VALUES (?, ?, ?)").bind(await sha(t), da.id, Date.now() + TAGE * 864e5)];
  if (alt) ops.push(env.DB.prepare("DELETE FROM sitzung WHERE hash = ?").bind(await sha(alt)));
  await env.DB.batch(ops);
  return weiter("/konto.html?neu=1&zurueck=" + encodeURIComponent(ziel(decodeURIComponent(z))), weg, keks(SITZ, t, TAGE * 86400));
}

/* Nur bekannte Felder in kleinen Mengen annehmen. null löscht einen Eintrag. */
function pruefe(d) {
  const o = {};
  if (d.zettel !== undefined) { if (!Array.isArray(d.zettel) || d.zettel.length > 30 || !d.zettel.every((x) => typeof x === "string" && /^[a-z0-9-]{1,40}$/.test(x))) return null; o.zettel = [...new Set(d.zettel)]; }
  for (const f of ["fragen", "gemerkt"]) if (d[f] !== undefined) {
    if (!d[f] || typeof d[f] !== "object" || Array.isArray(d[f])) return null;
    const e = Object.entries(d[f]); if (e.length > 300) return null; o[f] = {};
    for (const [k, v] of e) {
      if (k === "__proto__") return null;
      if (f === "fragen" ? !/^[a-z0-9-]{1,60}$/.test(k) || !["Ja", "Nein", null].includes(v) : !/^\/(beitrag|dossier|meinung)\/[a-z0-9-]{1,160}$/.test(k)) return null;
      if (f === "gemerkt" && v !== null) { if (typeof v !== "object" || typeof v.t !== "string" || !v.t || v.t.length > 200 || !/^\d{4}-\d\d-\d\d$/.test(v.d)) return null; o[f][k] = { t: v.t, d: v.d }; } else o[f][k] = v;
    }
  }
  return Object.keys(o).length ? o : null;
}

async function api(req, env, url) {
  const w = url.pathname, m = req.method;
  if (w === "/api/anmelden" && m === "GET") return anmelden(url, env);
  if (w === "/api/anmelden/zurueck" && m === "GET") return zurueck(req, url, env);
  /* Ändernde Aufrufe nur von der eigenen Seite */
  if (m !== "GET" && req.headers.get("Origin") !== url.origin) return json({ fehler: "herkunft" }, 403);
  if (!["/api/konto", "/api/daten", "/api/abmelden", "/api/loeschen"].includes(w)) return json({ fehler: "unbekannt" }, 404);
  const k = await wer(req, env);
  if (w === "/api/konto" && m === "GET") return json(k ? { an: true, email: k.email, seit: k.erstellt, ...daten(k) } : { an: false });
  if (w === "/api/abmelden" && m === "POST") {
    if (k) await env.DB.prepare(url.searchParams.has("alle") ? "DELETE FROM sitzung WHERE konto = ?" : "DELETE FROM sitzung WHERE hash = ?").bind(url.searchParams.has("alle") ? k.id : k.hash).run();
    return json({ an: false }, 200, { "Set-Cookie": keks(SITZ, "", 0) });
  }
  if (!k) return json({ fehler: "anmelden" }, 401);
  if (w === "/api/loeschen" && m === "POST") {
    await env.DB.batch([env.DB.prepare("DELETE FROM sitzung WHERE konto = ?").bind(k.id), env.DB.prepare("DELETE FROM konto WHERE id = ?").bind(k.id)]);
    return json({ an: false }, 200, { "Set-Cookie": keks(SITZ, "", 0) });
  }
  if (w === "/api/daten" && m === "PUT") {
    const roh = await req.text(); if (roh.length > 60000) return json({ fehler: "zu-gross" }, 413);
    const d = pruefe(lese(roh, null) || {}); if (!d) return json({ fehler: "daten" }, 400);
    /* json_patch ergänzt einzelne Einträge in einem Schritt: zwei Geräte überschreiben sich nicht. */
    const n = await env.DB.prepare("UPDATE konto SET zettel = coalesce(?1, zettel), fragen = json_patch(fragen, coalesce(?2, '{}')), gemerkt = json_patch(gemerkt, coalesce(?3, '{}')) WHERE id = ?4 AND length(fragen) + length(gemerkt) + ?5 < 200000 RETURNING *").bind(d.zettel ? JSON.stringify(d.zettel) : null, d.fragen ? JSON.stringify(d.fragen) : null, d.gemerkt ? JSON.stringify(d.gemerkt) : null, k.id, roh.length).first();
    return n ? json(daten(n)) : json({ fehler: "voll" }, 409);
  }
  return json({ fehler: "unbekannt" }, 405);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    try { return await api(req, env, url); } catch (e) { console.error(e && e.message); return req.method === "GET" && url.pathname.startsWith("/api/anmelden") ? weiter("/konto.html?fehler=server") : json({ fehler: "server" }, 500); }
  },
  /* Nachts aufräumen: abgelaufene Sitzungen, Konten nach 24 Monaten ohne Nutzung */
  async scheduled(_, env) {
    const vor = new Date(); vor.setUTCMonth(vor.getUTCMonth() - 24); const g = vor.toISOString().slice(0, 10);
    await env.DB.batch([env.DB.prepare("DELETE FROM sitzung WHERE bis < ?").bind(Date.now()), env.DB.prepare("DELETE FROM sitzung WHERE konto IN (SELECT id FROM konto WHERE gesehen < ?)").bind(g), env.DB.prepare("DELETE FROM konto WHERE gesehen < ?").bind(g)]);
  }
};
