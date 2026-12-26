// ============================================================================
// FONTE · Vista previa Open Graph / WhatsApp por nota y redirección corta
// ----------------------------------------------------------------------------
//   https://www.fonte.city/n/<id>  →  /api/nota?id=<id>
//
// Los bots de WhatsApp, Telegram, Facebook y X leen los meta tags og:* del
// <head> sin ejecutar JavaScript; los navegadores humanos pasan al instante a
// /?n=<id> para abrir la nota dentro de Fonte.
// Respeta la misma regla editorial de index.html: notas de detenidos, víctimas
// o violencia nunca muestran foto en og:image (usan la imagen de marca).
// ============================================================================

const SUPABASE_URL = process.env.SUPABASE_URL || "https://skpfycmkilahghvoxqxw.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || "sb_publishable_3YK9XChJ8YeJzlXymHXUeQ_TbCPQReT";
const SITIO = "https://www.fonte.city";
const IMG_DEFECTO = "https://fonte.city/compartir.png"; // 1200x630
const ID_VALIDO = /^[0-9a-zA-Z_-]{1,64}$/;

// Misma regla editorial de index.html (ED_SENSIBLE + ED_GRAVE)
const ED_SENSIBLE = /(detenid|detuv|captura|esposad|aprehendid|arrest|homicid|asesin|femicid|crimen|cad[aá]ver|abus[oa]|violaci|mat[oó] a|baleado|apu[ñn]al|a tiros|disparo|secuestr|muert[oa]s?\b|herid[oa]s|accidente|choque|v[ií]ctima|protest|manifestaci|represi|disturbio|incidentes)/i;
const ED_GRAVE = /(deten|detien|detuv|esposad|aprehendid|arrest|demor[ao]|homicid|asesin|femicid|cad[aá]ver|abus[oa]|violaci|golpe|mat[oó] a|bale[oó]|apu[ñn]al|a tiros|dispar|secuestr|v[ií]ctima)/i;

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function urlSegura(u) {
  const s = String(u || "").trim();
  return /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : "";
}

function recortar(s, max) {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, "") + "…" : t;
}

function esSensible(n) {
  const t = String((n && n.titulo) || "");
  return ED_SENSIBLE.test(t) || ED_GRAVE.test(t);
}

function primeraFotoUsable(n) {
  if (!n || esSensible(n)) return "";
  const u0 = urlSegura(n.imagen_url);
  if (u0) return u0;
  let fotos = n.fotos;
  if (typeof fotos === "string") {
    try { fotos = JSON.parse(fotos); } catch (e) { fotos = []; }
  }
  if (Array.isArray(fotos)) {
    for (const item of fotos) {
      const cand = typeof item === "string" ? item : (item && (item.url || item.src));
      const u = urlSegura(cand);
      if (u) return u;
    }
  }
  return "";
}

async function consultarNota(id) {
  const cols = "id,titulo,resumen_corto,resumen_extendido,imagen_url,fotos,categoria,lugar,onda,fuente_etiqueta,created_at,published_at";
  const url = SUPABASE_URL + "/rest/v1/noticias?select=" + cols
    + "&id=eq." + encodeURIComponent(id)
    + "&publicada=eq.true&limit=1";
  const r = await fetch(url, {
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": "Bearer " + SUPABASE_KEY,
      "Accept": "application/json",
    },
  });
  if (!r.ok) throw new Error("Supabase HTTP " + r.status);
  const filas = await r.json();
  return Array.isArray(filas) && filas[0] ? filas[0] : null;
}

function htmlRedireccion({ titulo, descripcion, imagen, urlCanonica, destino, publicado, esArticulo }) {
  const esDefecto = imagen === IMG_DEFECTO;
  return "<!DOCTYPE html><html lang=\"es\"><head>"
    + "<meta charset=\"UTF-8\">"
    + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
    + "<title>" + esc(titulo) + (esArticulo ? " — Fonte" : "") + "</title>"
    + "<meta name=\"description\" content=\"" + esc(descripcion) + "\">"
    + "<meta property=\"og:type\" content=\"" + (esArticulo ? "article" : "website") + "\">"
    + "<meta property=\"og:site_name\" content=\"Fonte\">"
    + "<meta property=\"og:locale\" content=\"es_AR\">"
    + "<meta property=\"og:title\" content=\"" + esc(titulo) + "\">"
    + "<meta property=\"og:description\" content=\"" + esc(descripcion) + "\">"
    + "<meta property=\"og:url\" content=\"" + esc(urlCanonica) + "\">"
    + "<meta property=\"og:image\" content=\"" + esc(imagen) + "\">"
    + "<meta property=\"og:image:alt\" content=\"" + esc(titulo) + "\">"
    + (esDefecto ? "<meta property=\"og:image:width\" content=\"1200\"><meta property=\"og:image:height\" content=\"630\">" : "")
    + (publicado ? "<meta property=\"article:published_time\" content=\"" + esc(publicado) + "\">" : "")
    + "<meta name=\"twitter:card\" content=\"summary_large_image\">"
    + "<meta name=\"twitter:title\" content=\"" + esc(titulo) + "\">"
    + "<meta name=\"twitter:description\" content=\"" + esc(descripcion) + "\">"
    + "<meta name=\"twitter:image\" content=\"" + esc(imagen) + "\">"
    + "<meta http-equiv=\"refresh\" content=\"0;url=" + esc(destino) + "\">"
    + "<style>body{margin:0;background:#FBF8F1;color:#14120D;font-family:Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;text-align:center}a{color:#14120D;font-weight:700}</style>"
    + "<script>window.location.replace(" + JSON.stringify(destino) + ");</script>"
    + "</head><body><main><p style=\"font-size:1.1rem;margin:0 0 10px\">Abriendo en <b>Fonte</b>…</p>"
    + "<p style=\"font-size:.9rem;margin:0\"><a href=\"" + esc(destino) + "\">Continuar a la nota</a></p></main></body></html>";
}

function paginaPortada() {
  return htmlRedireccion({
    titulo: "Fonte — ¿qué está pasando hoy en Quitilipi?",
    descripcion: "Las noticias de tu ciudad ordenadas por cercanía. Reportes de vecinos y servicios, en un solo lugar.",
    imagen: IMG_DEFECTO,
    urlCanonica: SITIO + "/",
    destino: SITIO + "/",
    publicado: "",
    esArticulo: false,
  });
}

function enviar(res, status, html, cache) {
  res.statusCode = status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(html);
}

async function handler(req, res) {
  try {
    const q = (req && req.query) || {};
    let id = String(q.id || "").trim();
    if (!id && req && req.url) {
      const m = String(req.url).match(/\/n\/([^/?#]+)/);
      if (m) id = decodeURIComponent(m[1]).trim();
    }
    if (!id || !ID_VALIDO.test(id)) {
      return enviar(res, 200, paginaPortada(), "public, s-maxage=60");
    }
    const nota = await consultarNota(id);
    if (!nota) {
      return enviar(res, 200, paginaPortada(), "public, s-maxage=60");
    }
    const titulo = recortar(nota.titulo || "Fonte", 120);
    const fuenteTxt = nota.fuente_etiqueta ? String(nota.fuente_etiqueta).replace(/^v[ií]a\s+/i, "").trim() : "";
    const lugarTxt = String(nota.lugar || "").trim();
    const baseDesc = nota.resumen_corto || nota.resumen_extendido || "";
    const prefijo = [lugarTxt, fuenteTxt].filter(Boolean).join(" · ");
    const descripcion = recortar(baseDesc || (prefijo ? prefijo + " — Leelo completo en Fonte." : "Leelo completo en Fonte."), 200);
    const foto = primeraFotoUsable(nota) || IMG_DEFECTO;
    const urlCanonica = SITIO + "/n/" + encodeURIComponent(nota.id);
    const destino = "/?n=" + encodeURIComponent(nota.id);
    const publicado = nota.published_at || nota.created_at || "";

    return enviar(
      res,
      200,
      htmlRedireccion({ titulo, descripcion, imagen: foto, urlCanonica, destino, publicado, esArticulo: true }),
      "public, s-maxage=120, stale-while-revalidate=300"
    );
  } catch (e) {
    return enviar(res, 200, paginaPortada(), "no-store");
  }
}

module.exports = handler;
module.exports._interno = { esSensible, primeraFotoUsable, recortar, htmlRedireccion };
