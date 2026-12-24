# Jacob_Vinilo · Administración 1.3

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

El chat principal abre WhatsApp escribiendo el celular y prefijo (Perú +51 por defecto). El chat interno sigue en opciones avanzadas. Los enlaces cortos guardan la dedicatoria y presentación; quien tenga el enlace puede verla. No incluyen la biblioteca, claves del chat ni audio.
