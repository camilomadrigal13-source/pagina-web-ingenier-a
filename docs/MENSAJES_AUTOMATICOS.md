# Mensajes automáticos (correo y WhatsApp)

## 1. Correo al cliente cuando envía el formulario
Está preparado en `integraciones/google-sheets.gs` (función `responder`), **apagado por defecto**: no se envía nada desde un correo personal. Se activa solo con la propiedad `RESPUESTA_AUTOMATICA` = `si`, y solo cuando el remitente sea un correo de la firma (cuenta propia o correo con dominio). Si el cliente no dejó correo, no se envía.

Texto (se rellena con los datos del cliente):

> **Asunto:** Recibimos tu solicitud | Dimenza
>
> Hola, {nombre}:
>
> Recibimos tu solicitud y ya la tiene el equipo de Dimenza. Nos comunicaremos contigo en el menor tiempo posible, por el medio que indicaste ({preferencia}).
>
> Esto fue lo que nos enviaste: servicios, ubicación y tu mensaje.
>
> Mientras tanto, si tienes planos, fotos o documentos del proyecto, puedes responder a este correo y adjuntarlos.
>
> Si es urgente, escríbenos por WhatsApp: https://wa.me/573053230545
>
> Este es un mensaje automático. Usamos tus datos solo para responder tu solicitud, según nuestra política de tratamiento de datos. Si no enviaste esta solicitud, ignora este correo.
>
> Cordialmente, Dimenza

No promete plazos ni precios. Para activarlo: pegar el nuevo `google-sheets.gs` en Apps Script, **Implementar → Administrar implementaciones → Editar → Nueva versión** y autorizar el permiso de correo. Propiedades opcionales del script: `NOMBRE_FIRMA`, `WHATSAPP`, `SITIO_URL` (activa el enlace a la política) y `RESPUESTA_AUTOMATICA` (`si` para encenderla). Límite: la cuenta gratuita de Google permite unos 100 correos al día (aviso interno + respuesta = 2 por solicitud).

## 2. WhatsApp (aplicación WhatsApp Business, gratis)
El formulario no puede responder por WhatsApp por sí solo: eso exige la API oficial de Meta, que pide empresa verificada. Mientras tanto se usan los mensajes automáticos de la app WhatsApp Business (Herramientas para la empresa):

**Mensaje de bienvenida** (a quien escribe por primera vez o tras 14 días):
> Hola, gracias por escribirle a Dimenza. Cuéntanos qué proyecto tienes y qué servicio necesitas (ingeniería civil y arquitectura, BIM y documentación técnica, construcción y gestión, o gestión documental). Si tienes planos o fotos, puedes enviarlos por aquí. Nos comunicaremos contigo en el menor tiempo posible.

**Mensaje de ausencia** (fuera de horario; configurar el horario real):
> Hola, gracias por escribirle a Dimenza. En este momento no estamos disponibles. Déjanos tu nombre y la descripción de tu proyecto y nos comunicaremos contigo en el menor tiempo posible.

**Respuestas rápidas** (atajos que se escriben con «/»):
- `/datos`: «Para preparar la propuesta necesitamos: ubicación del predio, uso y número de pisos, planos o fotos si existen, y qué servicio necesitas.»
- `/gracias`: «Gracias por contarnos tu proyecto. Lo revisamos y nos comunicaremos contigo en el menor tiempo posible.»
- `/formulario`: «También puedes enviarnos tu solicitud en el sitio web, en la sección Solicitar cotización.»

Reglas: no dar precios, plazos ni conceptos técnicos por estos mensajes, y no prometer nada que la firma no pueda cumplir.

## 3. Más adelante
Cuando haya razón social y dominio: correo propio para el remitente, y WhatsApp con la API oficial (Meta) si se quiere un bot. Ver `docs/INTEGRACIONES.md`.
