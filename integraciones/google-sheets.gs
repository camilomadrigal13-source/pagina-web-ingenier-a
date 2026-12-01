/**
 * Recibe las solicitudes del sitio y las guarda como filas en una hoja de Google.
 * Pegar en: hoja de cálculo → Extensiones → Apps Script. Instrucciones: docs/INTEGRACIONES.md
 *
 * Requiere una propiedad de script llamada TOKEN (Configuración del proyecto → Propiedades del script),
 * con el mismo valor que la variable SHEETS_TOKEN de Vercel.
 */
var NOMBRE_HOJA = "Solicitudes";
var COLUMNAS = ["Fecha", "Origen", "Nombre", "Correo", "Teléfono", "Contacto preferido", "Servicio", "Servicios",
  "Tipo de proyecto", "Ubicación", "Área (m²)", "Nivel", "Mensaje", "Cotización mostrada", "Estado"];

function doPost(e) {
  try {
    var datos = JSON.parse(e.postData.contents);
    var token = PropertiesService.getScriptProperties().getProperty("TOKEN");
    if (!token || datos.token !== token) return salida({ ok: false });

    var f = datos.fila || {};
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var hoja = ss.getSheetByName(NOMBRE_HOJA) || ss.insertSheet(NOMBRE_HOJA);
    if (hoja.getLastRow() === 0) {
      hoja.appendRow(COLUMNAS);
      hoja.setFrozenRows(1);
      hoja.getRange(1, 1, 1, COLUMNAS.length).setFontWeight("bold");
    }
    var fila = [f.fecha, f.origen, f.nombre, f.correo, f.telefono, f.contacto_preferido, f.servicio, f.servicios,
      f.tipo_proyecto, f.ubicacion, f.area_m2, f.nivel, f.mensaje, f.estimacion, "Nuevo"]
      .map(function (v) { return v == null ? "" : String(v); });

    // Formato de texto plano: nada de lo que escriba un visitante se interpreta como fórmula.
    var destino = hoja.getRange(hoja.getLastRow() + 1, 1, 1, COLUMNAS.length);
    destino.setNumberFormat("@");
    destino.setValues([fila]);
    avisar(f);
    responder(f);
    return salida({ ok: true });
  } catch (err) {
    return salida({ ok: false });
  }
}

/**
 * Envía un correo con la solicitud a quien es dueño de la hoja (o a las direcciones de la propiedad AVISO_CORREO,
 * separadas por comas). Con la app de Gmail en el celular, llega como notificación. Si falla, la fila ya quedó guardada.
 */
function avisar(f) {
  try {
    var para = PropertiesService.getScriptProperties().getProperty("AVISO_CORREO") || Session.getEffectiveUser().getEmail();
    var lineas = ["Origen: " + (f.origen || ""), "Nombre: " + (f.nombre || ""), "Correo: " + (f.correo || ""),
      "Teléfono: " + (f.telefono || ""), "Prefiere: " + (f.contacto_preferido || ""), "Servicio(s): " + (f.servicio || f.servicios || ""),
      "Proyecto: " + (f.tipo_proyecto || ""), "Ubicación: " + (f.ubicacion || ""), "Área: " + (f.area_m2 || ""), "Nivel: " + (f.nivel || ""),
      "", "Mensaje:", f.mensaje || "", "", f.estimacion || "", "", "Hoja: " + SpreadsheetApp.getActiveSpreadsheet().getUrl()];
    MailApp.sendEmail({
      to: para,
      subject: "Nueva solicitud: " + (f.nombre || "sin nombre") + " · " + (f.servicio || f.servicios || f.origen || ""),
      body: lineas.join("\n"),
      replyTo: f.correo || para
    });
  } catch (err) { /* el aviso es un extra: nunca debe impedir que se guarde la solicitud */ }
}

/**
 * Respuesta automática al cliente: confirma que recibimos la solicitud. Solo se envía si el cliente dejó un correo.
 * Propiedades de script opcionales: NOMBRE_FIRMA (por defecto "Dimenza"), WHATSAPP (solo dígitos, por defecto el del sitio),
 * SITIO_URL (para enlazar la política de datos). APAGADA POR DEFECTO: solo se envía si la propiedad RESPUESTA_AUTOMATICA vale "si".
 * Sale desde la cuenta de Google dueña del script: no activarla hasta que esa cuenta sea una de la firma (no una personal).
 */
function responder(f) {
  try {
    var p = PropertiesService.getScriptProperties();
    if (String(p.getProperty("RESPUESTA_AUTOMATICA") || "").toLowerCase() !== "si") return; // apagada por defecto
    var correo = String(f.correo || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return;
    var firma = p.getProperty("NOMBRE_FIRMA") || "Dimenza";
    var wa = (p.getProperty("WHATSAPP") || "573053230545").replace(/\D/g, "");
    var sitio = p.getProperty("SITIO_URL");
    var nombre = String(f.nombre || "").replace(/[\r\n]+/g, " ").slice(0, 80);
    var mensaje = String(f.mensaje || "").slice(0, 500);
    var resumen = [];
    if (f.servicio || f.servicios) resumen.push("Servicios: " + (f.servicio || f.servicios));
    if (f.ubicacion) resumen.push("Ubicación: " + f.ubicacion);
    if (mensaje) resumen.push("Tu mensaje: " + mensaje);
    var cuerpo = ["Hola" + (nombre ? ", " + nombre : "") + ":", "",
      "Recibimos tu solicitud y ya la tiene el equipo de " + firma + ". Nos comunicaremos contigo en el menor tiempo posible" +
        (f.contacto_preferido ? ", por el medio que indicaste (" + f.contacto_preferido + ")." : "."), "",
      "Esto fue lo que nos enviaste:"].concat(resumen.map(function (l) { return "• " + l; })).concat(["",
      "Mientras tanto, si tienes planos, fotos o documentos del proyecto, puedes responder a este correo y adjuntarlos.", "",
      "Si es urgente, escríbenos por WhatsApp: https://wa.me/" + wa, "",
      "Este es un mensaje automático. Usamos tus datos solo para responder tu solicitud" + (sitio ? ", según nuestra política de tratamiento de datos: " + sitio.replace(/\/$/, "") + "/privacidad/" : ".") +
        " Si no enviaste esta solicitud, ignora este correo.", "",
      "Cordialmente,", firma]);
    MailApp.sendEmail({ to: correo, subject: "Recibimos tu solicitud | " + firma, body: cuerpo.join("\n"), name: firma });
  } catch (err) { /* es un extra: nunca debe impedir que se guarde la solicitud */ }
}

function salida(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
