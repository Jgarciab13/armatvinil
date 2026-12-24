# Jacob_Vinilo · Administración 2.0

El panel principal ahora organiza compras de S/ 30, revisión manual de Yape, códigos únicos y accesos de cortesía. No necesita contraseña de bóveda: entra con la cuenta autorizada de Authentication. Los registros anteriores siguen intactos en admin/boveda.html, con su propia contraseña de bóveda.

## Instalar el servicio

En tu proyecto Supabase aplica supabase/01-esquema.sql y la autorización de 02-administrador.sql si aún no existen. Para las compras aplica supabase/04-compras.sql. Las tablas están privadas; anon y authenticated no tienen acceso directo. Las funciones públicas solo permiten crear una solicitud, consultarla con su token privado, avisar del pago y activar un código aprobado. Solo el administrador autorizado puede aprobar o generar cortesías. El chat anterior conserva 03-chat.sql y no depende de esta migración.

## Vender un acceso

1. La persona recibe una miniweb con una canción y una dedicatoria. Puede reproducir esa canción sin comprar la app.
2. Comprar Jacob_Vinilo muestra S/ 30 por acceso completo en un teléfono. Crea el pedido con nombre y WhatsApp.
3. Yapea al 927518590 y envía la referencia desde la miniweb. Ese aviso NO aprueba el pago.
4. Entra al administrador. Revisa el ingreso real en tu propia app Yape. Luego pulsa Verificar Yape, confirma el importe y la referencia y aprueba.
5. El servidor crea un código JV2 único y lo conserva con el pedido. No crea otro al volver a aprobar. La miniweb consulta el estado y muestra Instalar y Obtener mi código único al quedar aprobado.
6. Enviar por WhatsApp abre un mensaje con el código y la instalación. Tú revisas el destinatario y envías; la página no envía mensajes automáticamente.
7. El cliente instala y activa el código con internet. Se vincula al primer identificador de teléfono y se conserva localmente para seguir usando el reproductor y sus descargas sin conexión.

## Cortesías y dueño

Autorizar a alguien crea un código de cortesía sin inventar un pago de Yape. No hay un cupo de regalos en esta pantalla. La edición privada de dueño se entrega como APK separado, ya habilitado y sin límite de dedicatorias. No se incluye en la descarga pública de venta. Ambas ediciones usan la misma firma y paquete; actualiza encima y conserva datos.

Los códigos ya activados funcionan sin red; el panel no revoca a distancia una instalación que permanece offline. El vínculo es lógico al identificador privado del dispositivo, no una atestación de hardware. Si se borran los datos o se cambia de teléfono puede ser necesario un acceso nuevo. Acceso ilimitado se refiere a listas y dedicatorias; la disponibilidad de proveedores y el espacio del teléfono pueden limitar reproducción o descargas.

## Publicar en GitHub

Publica admin/, supabase/, manual.html y este README. No subas contraseñas, .signing, issuer.local.json, respaldos .jvadmin ni datos reales de compradores. config.js contiene solo URL y clave publicable. El ZIP incluye el código del panel, no la clave privada de firma. La emisión antigua JV1 y la bóveda se conservan para no perder registros anteriores.

Hecho por Jorge Eduardo Garcia Bayona, con IA. Código y dependencias conservan sus licencias. Las canciones pertenecen a sus respectivos compositores y artistas.

## Novedades 1.3 / App 2.13

Aplica 05-mejoras.sql después de 04-compras.sql. Añade enlaces cortos, país/región declarados, uso voluntario y un registro privado de gastos y devoluciones. El balance usa todas las compras: ingresos verificados menos gastos y devoluciones registrados; no mueve dinero. Los compradores anteriores figuran sin país hasta que lo declaren. No se usa geolocalización, historial de canciones, mensajes ni fotos. El uso se comparte solo si la persona activa Ajustes → Más → Compartir mis estadísticas de uso; la clasificación de los últimos 30 días es orientativa y puede estar incompleta.

Los enlaces cortos guardan la dedicatoria y presentación; quien tenga el enlace puede verla. No incluyen la biblioteca, claves del chat ni audio.

## Novedades 1.4 / App web 2.14 — chat sin WhatsApp, Yape con captura y prueba gratuita

Aplica supabase/06-chat-mejoras.sql después de 05-mejoras.sql.

**Chat.** Ya no se conversa por WhatsApp: el chat interno cifrado es la única vía, y ahora es lo primero que se ve al abrirlo (antes estaba bajo "opciones avanzadas"). Sigue naciendo de una conversación que tú autorizas en "Preparar chat" (Regalos); ahora además pide el celular de quien regala y usa el celular de quien recibe (ya registrado en Usuarios) para identificar a cada lado dentro del chat. La seguridad para unirse sigue siendo el token secreto de cada enlace, nunca el número de celular. Dentro del chat, ambos pueden enviarse fotos (se ven como recuerdos sobre una mesa que se mueve al inclinar el celular, con un botón × para borrar cada una y un botón Salir) y compartir la canción que están escuchando (tarjeta con botón Reproducir; solo funciona con canciones de YouTube, no con archivos locales de ese teléfono). Requiere que ambas personas tengan la app instalada.

**Comprobante de Yape.** La miniweb ahora exige adjuntar una captura de pantalla del Yape antes de enviar a revisión (se comprime a menos de ~350 KB). Tú la ves en "Verificar Yape" junto con el importe y la referencia; sigue siendo una revisión manual tuya, la captura no aprueba el pago por sí sola. Al aprobar, el código único JV2 se genera incorporando la referencia de la operación que confirmaste (además de un componente aleatorio), para que quede ligado a ese pago.

**Prueba gratuita (solo web/PWA).** En Configuración → "Prueba gratuita de la app pública" defines cuántos minutos de música completa recibe quien instala sin un código activado (30 por defecto). Al agotarse, la música se pausa y aparece el aviso para activar por S/ 30, pago único, música ilimitada, sin interrupciones y sin conexión. Esto rige la versión web/PWA (lo que corre en index.html, access.js y trial.js); el APK Android compilado aplica su propia política de forma independiente ("ArmatNative"), así que para que la prueba gratuita también rija dentro del APK nativo hace falta el cambio equivalente en el proyecto Android (dentro del ZIP de fuentes), compilado y firmado con tu clave — esto no se genera desde este repositorio web. El APK publicado para descarga no cambia por esta actualización: sigue siendo 2.13 hasta que se compile una versión nueva.

## Novedades 1.5 — borrar un registro o emitir un código nuevo

Aplica supabase/07-admin-usuarios.sql después de 06-chat-mejoras.sql.

En "Compras y códigos", cada fila aprobada ahora tiene "Generar nuevo código": crea un código JV2 nuevo y desvincula el código y el teléfono anteriores (útil si la persona cambió de teléfono o perdió su acceso); el código viejo deja de servir. No cobra ni registra un pago nuevo.

Toda fila, en cualquier estado, tiene "Eliminar": borra para siempre ese registro (nombre, WhatsApp, pago, código). Si la persona ya instaló la app con ese código, su instalación sigue funcionando sin conexión en su teléfono: este panel no revoca a distancia una app ya activada, igual que las demás acciones de este panel.

## Novedades 1.6 — regalo viral: quien recibe un regalo queda con la app completa; regalar de nuevo cuesta una compra, salvo las "semillas"

Aplica supabase/08-regalo-viral.sql después de 07-admin-usuarios.sql, y compila un APK nuevo desde Jacob_Vinilo-Android-2.13-fuentes.zip para que el teléfono lo aplique (este cambio es de la app nativa, no solo del panel).

Antes, quien recibía un regalo solo podía escuchar esa canción hasta que compraba. Ahora, recibir cualquier regalo deja la app completa para siempre en ese teléfono (buscar en YouTube, guardar sin conexión, armar su propia mesa), sin límite de tiempo y sin pagar nada. Lo que cambia es que **crear y enviar un regalo nuevo a otra persona** ahora es la acción que se paga: cada compra aprobada le da a ese teléfono exactamente un "regalo" para enviar; si quiere regalar a alguien más, necesita otra compra.

"Acceso de cortesía" ahora tiene una casilla "Marcar como semilla": además de dejar la app completa gratis, esa persona podrá seguir regalando gratis a quien quiera (sin gastar créditos), mientras no le quites ese privilegio. Úsala con las primeras personas a las que les regalas tú mismo para arrancar la viralidad.

Cada fila aprobada y activada en un teléfono ahora muestra si sigue siendo semilla o cuántos créditos de regalo le quedan. Una fila semilla tiene el botón "Quitar privilegio de semilla": desde ese momento esa persona ya no puede regalar gratis (necesitará comprar como cualquiera), pero lo que ya regaló antes sigue funcionando en los teléfonos que lo recibieron — esto no revisa ni bloquea nada a distancia, igual que el resto del panel.

Quien ya había comprado y activado antes de este cambio conserva su acceso completo y además recibe automáticamente un crédito para regalar (no pierde lo que pagó).

## Novedades 1.7 — se arregló que "no se viera la tarjeta" al compartir, y mejoras de conversión

**No hace falta ninguna actualización ni APK nuevo para esto**: son páginas web (invitacion.html, descargar.html) que GitHub Pages sirve siempre en su versión más reciente, así que el arreglo ya está activo para todo el que comparta un regalo desde hoy, tenga la versión de app que tenga.

La causa de que "no se viera la tarjeta" al compartir por WhatsApp: a la página de la dedicatoria (invitacion.html) y a la de descarga (descargar.html) les faltaban las etiquetas de vista previa (Open Graph) que WhatsApp necesita para mostrar la imagen y el título debajo del enlace. Sin esas etiquetas, WhatsApp solo mostraba el enlace en texto plano, sin ninguna "tarjeta" visual. Ya se agregaron con el logo de Jacob_Vinilo como imagen y un texto llamativo ("🎁 Tienes una dedicatoria musical esperándote").

También se agregó un emoji de regalo al mensaje de WhatsApp que arma la app al compartir, y una línea en la página de descarga explicando que la advertencia de Android de "fuente desconocida" es normal y segura (para que menos gente abandone la instalación en ese paso). Estos dos sí están en el código fuente de la app nativa (ya incluidos en el .zip de fuentes para el próximo APK), pero no son indispensables: lo esencial de la tarjeta ya quedó resuelto en la web.

En "Compras y códigos" se agregaron dos métricas más: "Semillas activas" y "Créditos de regalo sin usar", para ver de un vistazo cómo va avanzando la viralidad. También se agregó un botón "Escribir por WhatsApp" en los pedidos que todavía no están aprobados (por verificar, esperando yapeo o por corregir), con un mensaje ya redactado según el estado, para hacer seguimiento más rápido y perder menos ventas por falta de respuesta.

## Novedades 2.0 — el regalo se escucha solo al instalar, y asistente de IA "Prepara tus canciones"

**APK 2.15** (misma llave que la 2.14: esta sí se instala encima, sin perder nada ni reactivar).

1. **El que recibe el regalo ahora sí escucha su canción dentro de la app, aunque nunca la haya tenido instalada.** Antes, si la persona no tenía la app, `invitacion.html` solo la mandaba a instalar sin avisarle a la app cuál era su regalo — la dedicatoria se perdía. Ahora, al tocar "Instalar y escuchar", la web deja una referencia corta en el portapapeles; la app, en su primer arranque, la lee una sola vez y abre la dedicatoria sola (foto, mensaje y canción agregada a su música). Si la persona ya tenía la app instalada y abre el enlace directo, sigue funcionando igual que antes.
2. **Botón "🎵 Prepara tus canciones"** aparece en la pantalla principal apenas alguien recibe un regalo (se puede ocultar con la ×). Abre un asistente de chat que ayuda a agregar canciones del celular o de YouTube, armar álbumes, etc. — pensado para quien nunca usó la app y necesita que lo guíen.
3. **El asistente responde con IA (Claude) y también puede leer sus respuestas en voz alta** (ícono 🔊 para silenciarlo). **Para que funcione, falta un paso tuyo, una sola vez:**
   - Crea una llave en https://console.anthropic.com (API Keys).
   - Instala la CLI de Supabase y, desde una copia del repo en tu PC: `supabase login`, luego:
     ```
     supabase functions deploy jv-assistant --project-ref wzixewgqjzwrnpgeonyk
     supabase secrets set ANTHROPIC_API_KEY=tu_llave_aqui --project-ref wzixewgqjzwrnpgeonyk
     ```
   - Mientras no hagas esto, el botón abre igual pero el asistente responde "el asistente todavía no está configurado".
   - Esto tiene un costo pequeño por cada pregunta que haga un usuario (lo cobra Anthropic directamente a tu cuenta, no a mí ni a Supabase).

## Novedades 1.9 — APK 2.14 compilada, firmada con una llave nueva

Se compiló y firmó el APK 2.14 (incluye la compra con activación automática de la 1.8). Se tuvo que generar una **llave de firma nueva** porque la original, con la que se firmaron las versiones 2.10 a 2.13, no estaba disponible en este entorno de compilación.

Consecuencias de usar una llave nueva (ya conversado y autorizado):

- Android no deja instalar un APK firmado con otra llave "encima" de uno ya instalado. Quienes ya tengan la app (por ahora, solo Arturo y tú, según el panel) deben **desinstalar la versión anterior antes de instalar la 2.14**. Al desinstalar se pierden las canciones guardadas sin conexión y la activación quedará ligada al teléfono anterior.
- Después de reinstalar, hay que **emitir un código nuevo** desde "Generar nuevo código" en el panel (Compras y códigos) para reactivar ese teléfono.
- La llave nueva (release.jks + contraseña) se entregó aparte, fuera del repositorio, porque es secreta: quien la tenga podría publicar una versión falsa que Android acepte como actualización legítima. Debe guardarse en un lugar seguro con respaldo (Drive, gestor de contraseñas) para que la 2.15 en adelante se siga firmando igual y si instalas por encima no se pierdan datos ni activación.
- El .zip de fuentes (ahora Jacob_Vinilo-Android-2.14-fuentes.zip) ya quedó con el número de versión actualizado (versionCode 16 / 2.14) para la próxima vez.

El panel de administración (esta página web) no necesitó ningún cambio para esto: ya mostraba "Activado" automáticamente en cuanto el comprador se activa, sea con el flujo manual o con el nuevo flujo automático.

## Novedades 1.8 — compra con activación automática, sin código que generar, enviar ni pegar

**Esto necesita un APK nuevo** (compilar desde Jacob_Vinilo-Android-2.13-fuentes.zip) para llegar a los teléfonos ya instalados; es un cambio de la pantalla de activación de la app, no de una página web suelta.

Antes, para que alguien tuviera acceso completo había que: generar o aprobar su código en el panel, copiarlo, enviárselo por WhatsApp, y esa persona tenía que pegarlo a mano en su teléfono. Ahora, cuando alguien abre la app sin acceso, ve un botón "Comprar Jacob_Vinilo · S/ 30" ahí mismo: escribe su nombre y WhatsApp, yapea, adjunta su captura, y listo — su solicitud queda registrada sola. Tú solo tienes que hacer lo de siempre en el panel: revisar la captura de Yape y tocar "Verificar Yape". En el momento en que apruebas, el teléfono de esa persona se activa solo, sin que tengas que generarle ni enviarle ningún código, y sin que ella tenga que copiar ni pegar nada.

Esto no cambia ni afloja el control de duplicados: cada compra sigue generando su propio código único por dentro (igual que antes), y ese código solo puede activar un teléfono — si alguien intentara usarlo en un segundo teléfono, el sistema lo rechaza, exactamente como ya pasaba. Lo único que cambió es que ahora nadie ve ni maneja ese código a mano: la propia app lo usa por su cuenta apenas confirmas el pago.

La opción de pegar un código a mano sigue estando disponible (debajo de "¿Ya tienes un código?"), por si le envías un código de cortesía directamente o alguien compró desde otro teléfono — nada de lo que ya funcionaba se quitó.
