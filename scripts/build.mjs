// Generador estático sin dependencias: lee site.config.json y contenido/*.json y escribe dist/.
import { mkdirSync, writeFileSync, cpSync, rmSync } from "node:fs";
import { join } from "node:path";
import { RAIZ, leer, cargarConfig, pendientes, bajar } from "../src/lib.mjs";
import { pagina } from "../src/layout.mjs";
import { home } from "../src/pages/home.mjs";
import { indice, unidad } from "../src/pages/servicios.mjs";
import { tecnologia } from "../src/pages/tecnologia.mjs";
import { guia, preguntas, faqLd, todasLasPreguntas } from "../src/pages/guias.mjs";
import { nosotros, proceso, proyectos, proyecto, cotizador, contacto, privacidad, terminos, noEncontrada, waProyecto, anioDe } from "../src/pages/otras.mjs";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const c = cargarConfig();
const dist = join(RAIZ, "dist");
// Versión de los archivos de estilo y de script: cambia cuando cambia su contenido, así el navegador nunca usa una copia vieja.
c.ver = createHash("md5").update(["styles.css", "app.js", "theme.js"].map((f) => readFileSync(join(RAIZ, "public/assets", f), "utf8")).join("|")).digest("hex").slice(0, 8);
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(RAIZ, "public"), dist, { recursive: true });

const S = leer("contenido/servicios.json");
const H = leer("contenido/home.json");
const T = leer("contenido/tecnologia.json");
const N = leer("contenido/nosotros.json");
const P = leer("contenido/proceso.json");
const PR = leer("contenido/proyectos.json");
const Q = leer("contenido/cotizador.json");
const TAR = leer("contenido/tarifas.json");
const G = leer("contenido/guias.json");
const FAQ = leer("contenido/preguntas.json");
const unidades = S.unidades;
c.guias = G.guias.map((g) => ({ slug: g.slug, corto: g.corto }));

// En producción no se publican los casos ilustrativos. Si no hay proyectos reales, la sección Proyectos se omite.
const hayReales = PR.proyectos.some((x) => !x.ilustrativo);
if (!c.modo_prototipo) PR.proyectos = PR.proyectos.filter((x) => !x.ilustrativo);
c.mostrarProyectos = c.modo_prototipo || hayReales;

const rutas = [];
function emitir(ruta, opts, archivo) {
  const html = pagina(c, { ruta, servicios: unidades, ...opts });
  const out = archivo ? join(dist, archivo) : join(dist, ruta, "index.html");
  mkdirSync(join(out, ".."), { recursive: true });
  writeFileSync(out, html);
  if (!archivo) rutas.push(ruta);
}

emitir("/", { titulo: H.seo.titulo, descripcion: H.seo.descripcion, cuerpo: home(c, H, S, G, PR), home: true, bodyClass: "pg-home" });
emitir("/nosotros/", { titulo: N.seo.titulo, descripcion: N.seo.descripcion, cuerpo: nosotros(c, N, PR), migas: [{ nombre: "Nosotros", ruta: "/nosotros/" }] });
emitir("/servicios/", { titulo: "Servicios de ingeniería, arquitectura y obra", descripcion: "Ingeniería civil y arquitectura, BIM, construcción y gestión de proyectos, y gestión documental. Contrata cada servicio por separado o todos juntos.", cuerpo: indice(c, S, G), migas: [{ nombre: "Servicios", ruta: "/servicios/" }] });
for (const u of unidades) {
  emitir(`/servicios/${u.slug}/`, {
    titulo: u.seo.titulo, descripcion: u.seo.descripcion, cuerpo: unidad(c, S, u), bodyClass: `u-pg u-${u.id}`, waTexto: `Hola, me interesa el servicio de ${bajar(u.corto)}.`,
    extraLd: [{ "@context": "https://schema.org", "@type": "Service", name: u.nombre, description: u.resumen, serviceType: u.corto, provider: { "@id": `${c.url}/#organizacion` }, areaServed: [{ "@type": "AdministrativeArea", name: "Valle de Aburrá" }, { "@type": "AdministrativeArea", name: "Antioquia" }] }],
    migas: [{ nombre: "Servicios", ruta: "/servicios/" }, { nombre: u.corto, ruta: `/servicios/${u.slug}/` }]
  });
}
emitir("/tecnologia/", { titulo: T.seo.titulo, descripcion: T.seo.descripcion, cuerpo: tecnologia(c, T), migas: [{ nombre: "Tecnología", ruta: "/tecnologia/" }], bodyClass: "pg-tec" });
if (c.mostrarProyectos) emitir("/proyectos/", { titulo: PR.seo.titulo, descripcion: PR.seo.descripcion, cuerpo: proyectos(c, PR), migas: [{ nombre: "Proyectos", ruta: "/proyectos/" }] });
for (const x of PR.proyectos.filter((y) => !y.ilustrativo)) {
  const anio = anioDe(x);
  emitir(`/proyectos/${x.id}/`, {
    titulo: ((n, l) => [`${n}: proyecto en ${l}`, `${n}: proyecto en ${l.split(", ").pop()}`, n].find((t) => t.length <= 47) || n)(x.nombre.replace(/\s*\(.*\)/, ""), x.ubicacion.split(" · ")[0]), descripcion: x.descripcion.slice(0, 155), cuerpo: proyecto(c, x, PR),
    migas: [{ nombre: "Proyectos", ruta: "/proyectos/" }, { nombre: x.nombre, ruta: `/proyectos/${x.id}/` }],
    imagen: x.imagenes[0] || "", waTexto: waProyecto(x),
    extraLd: [{ "@context": "https://schema.org", "@type": "CreativeWork", name: x.nombre, description: x.descripcion, locationCreated: { "@type": "Place", name: x.ubicacion.split(" · ")[0] }, ...(anio ? { dateCreated: anio } : {}), creator: { "@id": `${c.url}/#organizacion` }, image: x.imagenes.map((im) => `${c.url}${im}`) }]
  });
}
emitir("/proceso/", { titulo: P.seo.titulo, descripcion: P.seo.descripcion, cuerpo: proceso(c, P, S), migas: [{ nombre: "Proceso", ruta: "/proceso/" }] });
emitir("/cotizador/", { titulo: Q.seo.titulo, descripcion: Q.seo.descripcion, cuerpo: cotizador(c, Q, unidades, TAR), migas: [{ nombre: "Cotización", ruta: "/cotizador/" }] });
emitir("/contacto/", { titulo: "Contacto: ingeniería y arquitectura en Medellín", descripcion: `Escríbenos desde ${c.ubicacion.municipio}, ${c.ubicacion.departamento}, o por WhatsApp. Atendemos todo Colombia.`, cuerpo: contacto(c, unidades, Q), migas: [{ nombre: "Contacto", ruta: "/contacto/" }] });
emitir("/privacidad/", { titulo: "Política de privacidad", descripcion: "Cómo tratamos los datos que nos envías por los formularios del sitio.", cuerpo: privacidad(c), migas: [{ nombre: "Privacidad", ruta: "/privacidad/" }] });
for (const g of G.guias) {
  emitir(`/${g.slug}/`, { titulo: g.seo.titulo, descripcion: g.seo.meta || g.seo.descripcion, cuerpo: guia(c, G, g, unidades), migas: [{ nombre: "Servicios", ruta: "/servicios/" }, { nombre: g.corto, ruta: `/${g.slug}/` }], extraLd: [faqLd(g.faq)], waTexto: `Hola, vi su guía sobre ${g.corto.toLowerCase()} y quiero que revisen mi caso.` });
}
emitir("/preguntas/", { titulo: FAQ.seo.titulo, descripcion: FAQ.seo.descripcion, cuerpo: preguntas(c, FAQ), migas: [{ nombre: "Preguntas frecuentes", ruta: "/preguntas/" }], extraLd: [faqLd(todasLasPreguntas(FAQ))] });
emitir("/terminos/", { titulo: "Términos de uso", descripcion: "Reglas básicas para usar este sitio: alcance de la información, cotizaciones orientativas y propiedad intelectual.", cuerpo: terminos(c), migas: [{ nombre: "Términos de uso", ruta: "/terminos/" }] });
emitir("/404.html", { titulo: "Página no encontrada", descripcion: "Página no encontrada.", cuerpo: noEncontrada(c) }, "404.html");

let hoy = new Date().toISOString().slice(0, 10);
try { hoy = execSync("git log -1 --format=%cs", { cwd: RAIZ, stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || hoy; } catch {}
writeFileSync(join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rutas.map((r) => `  <url><loc>${c.url}${r}</loc><lastmod>${hoy}</lastmod></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(dist, "robots.txt"),
  c.modo_prototipo ? "User-agent: *\nDisallow: /\n" : `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${c.url}/sitemap.xml\n`);

// Resumen para buscadores con inteligencia artificial.
writeFileSync(join(dist, "llms.txt"), `# ${c.nombre}\n\n> ${c.descriptor}. Firma con sede en ${c.ubicacion.municipio}, ${c.ubicacion.departamento}, ${c.ubicacion.pais}. ${c.ubicacion.cobertura}\n\n## Servicios\n${unidades.map((u) => `- [${u.nombre}](${c.url}/servicios/${u.slug}/): ${u.resumen}`).join("\n")}\n\n## Guías\n${G.guias.map((g) => `- [${g.titulo}](${c.url}/${g.slug}/): ${g.seo.meta || g.seo.descripcion}`).join("\n")}\n\n## Proyectos\n${PR.proyectos.filter((y) => !y.ilustrativo).map((y) => `- [${y.nombre}](${c.url}/proyectos/${y.id}/): ${y.ubicacion}`).join("\n")}\n`);

// Cloudflare Pages no lee vercel.json: las cabeceras de seguridad van en un archivo _headers dentro de dist/.
// Solo se escribe al compilar en Cloudflare (CF_PAGES=1) o con TARGET=cloudflare, para no exponerlo en otros hostings.
if (process.env.CF_PAGES || process.env.TARGET === "cloudflare") {
  writeFileSync(join(dist, "_headers"), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'

/assets/*
  Cache-Control: public, max-age=3600, must-revalidate

/img/*
  Cache-Control: public, max-age=604800

/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable
`);
}

console.log(`Sitio generado: ${rutas.length + 1} páginas en dist/ (modo ${c.modo_prototipo ? "prototipo, sin indexar" : "producción"}).`);
const pend = pendientes(c);
if (pend.length) console.log("Pendiente de definir:\n  - " + pend.join("\n  - "));
if (!c.modo_prototipo && c.urlPendiente) { console.error("ERROR: producción sin dominio. Define SITE_URL o dominio en site.config.json."); process.exit(1); }
