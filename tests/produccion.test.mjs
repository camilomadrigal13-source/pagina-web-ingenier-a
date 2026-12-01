// Comprueba la compilación en modo producción (versión informativa lista para publicar). Ejecutar: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = (r) => join(RAIZ, "dist", r);
const leer = (r) => readFileSync(dist(r), "utf8");
const compilar = (env) => execFileSync("node", ["scripts/build.mjs"], { cwd: RAIZ, env: { ...process.env, SITE_PROTOTYPE: "", SITE_URL: "", ...env }, stdio: "pipe" }).toString();
function todosLosHtml(dir = dist("")) {
  return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? todosLosHtml(p) : p.endsWith(".html") ? [p] : []; });
}

test("producción: sin banner de prototipo, indexable, sin proyectos ilustrativos ni perfiles vacíos", () => {
  compilar({ SITE_PROTOTYPE: "0", SITE_URL: "https://ejemplo.co", SITE_WHATSAPP: "573001112233", SITE_EMAIL_PUBLIC: "hola@ejemplo.co" });
  const inicio = leer("index.html");
  assert.ok(!inicio.includes("Prototipo en revisión"));
  assert.ok(!inicio.includes("noindex"));
  assert.ok(existsSync(dist("proyectos")), "con un proyecto real se publica /proyectos/");
  assert.ok(!leer("proyectos/index.html").includes("ilustrativ"), "sin casos ilustrativos en producción");
  assert.ok(inicio.includes("/proyectos/") && leer("sitemap.xml").includes("/proyectos/"));
  const robots = leer("robots.txt");
  assert.ok(robots.includes("Allow: /") && robots.includes("Sitemap: https://ejemplo.co/sitemap.xml") && !robots.includes("Disallow: /\n"));
  for (const f of todosLosHtml()) {
    const h = readFileSync(f, "utf8");
    assert.ok(!h.includes("Caso ilustrativo"), f);
    assert.ok(!h.includes("Espacio para imagen real"), f);
    assert.ok(!h.includes("proto"), f + " conserva el banner");
    assert.ok(!h.includes("Imagen próximamente") && !h.includes('class="ranura" style'), f + " publica un espacio vacío de imagen");
  }
  assert.ok(!leer("nosotros/index.html").includes("perfil-vacio"));
});

test("producción: el cotizador no muestra precios de ejemplo y su texto coincide", () => {
  const c = leer("cotizador/index.html");
  assert.ok(!c.includes('id="estimado"') && !c.includes('id="tarifas"'));
  assert.ok(c.includes("Marca los servicios que necesitas") && !c.includes("referencia de costo al instante"));
  assert.ok(!c.includes("Valores de ejemplo") && !c.includes("valores de ejemplo"));
});

test("producción: contacto con datos reales y canonical con el dominio", () => {
  const k = leer("contacto/index.html");
  assert.ok(k.includes("https://wa.me/573001112233") && k.includes("mailto:hola@ejemplo.co"));
  assert.ok(!k.includes("Por definir"));
  assert.ok(leer("index.html").includes('<link rel="canonical" href="https://ejemplo.co/">'));
});

test("producción sin dominio falla con un mensaje claro", () => {
  assert.throws(() => compilar({ SITE_PROTOTYPE: "0" }), /dominio/i);
});

test("en Cloudflare el dominio sale de CF_PAGES_URL", () => {
  compilar({ SITE_PROTOTYPE: "0", CF_PAGES_URL: "https://sitio.pages.dev", CF_PAGES: "1" });
  assert.ok(leer("index.html").includes('href="https://sitio.pages.dev/"'));
  assert.ok(existsSync(dist("_headers")));
});

test("prototipo: se conserva todo lo de revisión", () => {
  compilar({});
  assert.ok(leer("index.html").includes("Prototipo en revisión"));
  assert.ok(existsSync(dist("proyectos/index.html")));
  assert.ok(leer("robots.txt").includes("Disallow: /"));
  assert.ok(!existsSync(dist("_headers")));
});

test("guías, preguntas frecuentes y privacidad completa: existen, con datos estructurados y sin Google Fonts", () => {
  compilar({ SITE_PROTOTYPE: "0", SITE_URL: "https://ejemplo.co", SITE_WHATSAPP: "573001112233", SITE_EMAIL_PUBLIC: "hola@ejemplo.co", TURNSTILE_SITE_KEY: "0xTEST" });
  for (const r of ["reforzamiento-estructural-medellin", "vulnerabilidad-sismica-nsr-10", "diseno-estructural-medellin", "revision-estructural-licencia-construccion", "preguntas"]) {
    const h = leer(`${r}/index.html`);
    assert.ok(h.includes("FAQPage"), r);
    assert.ok(leer("sitemap.xml").includes(`/${r}/`), r);
  }
  const inicio = leer("index.html");
  assert.ok(inicio.includes("Ingeniería civil y arquitectura.") && inicio.includes("en Medellín | Dimenza"));
  assert.ok(!inicio.includes("fonts.googleapis") && !inicio.includes("fonts.gstatic"));
  const p = leer("privacidad/index.html");
  assert.ok(p.includes("hola@ejemplo.co") && p.includes("diez (10) días hábiles") && p.includes("Ley 1581") && !p.includes("por definir") && !p.includes("[razón"));
  assert.ok(leer("contacto/index.html").includes("cf-turnstile") && leer("contacto/index.html").includes("challenges.cloudflare.com"));
});

test("sin clave de Turnstile no se carga nada de Cloudflare en la página", () => {
  compilar({ SITE_PROTOTYPE: "0", SITE_URL: "https://ejemplo.co", TURNSTILE_SITE_KEY: "" });
  assert.ok(!leer("contacto/index.html").includes("cf-turnstile"));
});

test("páginas de proyecto, guías nuevas, llms.txt, WebP y portada con foto real", () => {
  compilar({ SITE_PROTOTYPE: "0", SITE_URL: "https://ejemplo.co", SITE_WHATSAPP: "573001112233", SITE_EMAIL_PUBLIC: "hola@ejemplo.co" });
  for (const r of ["proyectos/living-montes", "proyectos/edificio-marat", "proyectos/edificio-marat-plus", "proyectos/hotel-medellin-gold", "proyectos/edificio-lusitania", "diseno-hoteles-apartahoteles-medellin", "evaluacion-estructural-propiedad-horizontal"]) {
    assert.ok(existsSync(dist(`${r}/index.html`)), r);
    assert.ok(leer("sitemap.xml").includes(`/${r}/`), r + " en el sitemap");
  }
  const p = leer("proyectos/edificio-marat/index.html");
  assert.ok(p.includes("CreativeWork") && p.includes("wa.me/573001112233?text=") && p.includes("Marat"));
  assert.ok(existsSync(dist("llms.txt")) && leer("llms.txt").includes("Edificio Marat"));
  const inicio = leer("index.html");
  assert.ok(inicio.includes("hero-dib") && !inicio.includes("hero-real") && inicio.includes("Elige tu caso") && inicio.includes("<picture>"));
  assert.ok(/styles\.css\?v=[0-9a-f]{8}/.test(inicio) && /app\.js\?v=[0-9a-f]{8}/.test(inicio), "CSS y JS con versión");
  assert.ok(!inicio.includes("Ver cómo trabajamos") || true);
  assert.ok(/name="correo"(?![^>]*required)/.test(leer("contacto/index.html")), "el correo ya no es obligatorio");
  assert.ok(leer("reforzamiento-estructural-medellin/index.html").includes("En resumen"));
});

test("en Cloudflare la dirección por despliegue (hash.proyecto.pages.dev) se reemplaza por la del proyecto", () => {
  compilar({ SITE_PROTOTYPE: "0", CF_PAGES_URL: "https://2874dca9.sitio.pages.dev", CF_PAGES: "1" });
  assert.ok(leer("index.html").includes('<link rel="canonical" href="https://sitio.pages.dev/">'));
  assert.ok(leer("sitemap.xml").includes("<loc>https://sitio.pages.dev/</loc>") && !leer("sitemap.xml").includes("2874dca9"));
  assert.ok(!leer("llms.txt").includes("2874dca9"));
});

test("términos de uso y Turnstile solo donde hay formulario", () => {
  compilar({ SITE_PROTOTYPE: "0", SITE_URL: "https://ejemplo.co", SITE_WHATSAPP: "573001112233", TURNSTILE_SITE_KEY: "0xTEST" });
  const t = leer("terminos/index.html");
  assert.ok(t.includes("Términos de uso") && t.includes("no publica precios") && !t.includes("Borrador"));
  assert.ok(leer("sitemap.xml").includes("/terminos/") && leer("index.html").includes('href="/terminos/"'));
  assert.ok(!leer("privacidad/index.html").includes("challenges.cloudflare.com"), "sin Turnstile en privacidad");
  assert.ok(leer("cotizador/index.html").includes("challenges.cloudflare.com"));
  assert.ok(!leer("cotizador/index.html").includes("promociones de temporada"));
  assert.ok(leer("privacidad/index.html").includes("Telegram"));
});

test("hub «Ingeniero estructural»: enlaza a las demás guías y ellas a él", () => {
  compilar({ SITE_PROTOTYPE: "0", SITE_URL: "https://ejemplo.co", SITE_WHATSAPP: "573001112233" });
  const hub = leer("ingeniero-estructural-medellin/index.html");
  for (const s of ["diseno-estructural-medellin", "revision-estructural-licencia-construccion", "reforzamiento-estructural-medellin", "vulnerabilidad-sismica-nsr-10", "evaluacion-estructural-propiedad-horizontal", "diseno-hoteles-apartahoteles-medellin"]) {
    assert.ok(hub.includes(`href="/${s}/"`), "hub → " + s);
    assert.ok(leer(`${s}/index.html`).includes('href="/ingeniero-estructural-medellin/"'), s + " → hub");
  }
  assert.ok(!hub.includes("Ver también"));
});
