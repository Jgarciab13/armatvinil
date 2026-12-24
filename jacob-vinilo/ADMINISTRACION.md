# Jacob_Vinilo · Administración 1.1

Panel en español para gestionar compradores primarios, destinatarios secundarios, pagos Yape revisados manualmente, dispositivos, códigos y regalos de una canción. Compatible con el APK 2.11. La administración guarda sus propios registros; el chat se activa por pareja.

## Empezar ahora en tu computadora

1. Descomprime el ZIP y abre `iniciar-admin.bat`. Requiere Python 3 en Windows.
2. Se abrirá `http://localhost:8787/admin/`. Elige **En este navegador**.
3. Crea una contraseña de bóveda de al menos 12 caracteres. No existe una contraseña predeterminada. Guárdala: no hay recuperación de la contraseña ni de respaldos perdidos.
4. Registra al comprador como **primario**. Queda pendiente.
5. Registra su pago de Yape y, después de comprobar el ingreso en tu cuenta, márcalo como verificado. También puedes autorizarlo manualmente, indicando el motivo.
6. Añade el identificador que el APK muestra en **Ajustes → Más → Acceso**. Para emitir acceso completo, ese dispositivo debe pertenecer a un primario activo.
7. Añade al destinatario **secundario**, asociado a su primario. El cupo inicial es un regalo por comprador y se puede configurar.
8. En **Regalos**, prepara el remitente, la dedicatoria y una canción. La fecha es opcional. Copia el enlace o abre WhatsApp para enviarlo tú; el panel no envía mensajes automáticamente.
9. Descarga regularmente un **respaldo cifrado** desde Configuración.

En modo local los registros se guardan cifrados en este navegador, no en GitHub. Cambiar de navegador o borrar sus datos no recupera la bóveda: importa un respaldo. El panel se bloquea tras 15 minutos de inactividad.

## Emisión real de códigos

Las claves de publicación del APK siguen en tu proyecto Android local. No se incluyen en este ZIP y no se deben subir a GitHub ni a Supabase.

El iniciador busca una carpeta hermana llamada `ArmatVinilAndroid`. Si el ZIP está en otro sitio:

1. Copia `issuer.example.json` como `issuer.local.json`.
2. Cambia `projectDirectory` por la ruta real al proyecto que contiene `autorizar.ps1` y `.signing/release.jks`.
3. Reinicia el iniciador. **Dispositivos → Emitir en mi equipo** generará un código usando la utilidad de firma ya existente.

También puedes definir `JACOB_PROJECT_DIR`. El servidor del iniciador escucha únicamente en `127.0.0.1`; no ofrece el emisor a otros teléfonos ni a internet.

Si administras desde GitHub Pages:

1. En Autorizaciones descarga las solicitudes de dispositivos activos.
2. En tu computadora ejecuta:

```powershell
.\emitir-lote.ps1 -Solicitudes 'C:\ruta\Solicitudes-Jacob_Vinilo.json' -Proyecto 'C:\ruta\ArmatVinilAndroid'
```

3. Importa `Licencias-Jacob_Vinilo.jvcodes` desde el panel. Antes de guardar cada código se comprueban su firma y su dispositivo.

Los usuarios secundarios no reciben códigos de acceso completo. Su regalo utiliza la modalidad de una canción del APK. Cambiar un estado comercial aquí no revoca los códigos locales entregados anteriormente.

## Publicar en tu GitHub existente

Repositorio identificado: `Jgarciab13/armatvinil`. El reproductor ya está publicado en:

`https://jgarciab13.github.io/armatvinil/jacob-vinilo/`

Copia **solo** las carpetas `admin/` y `supabase/` dentro de `jacob-vinilo/` en el repositorio. No reemplaces el `index.html`, APK, caché ni archivos del reproductor. Conserva el `.nojekyll` que ya existe en la raíz.

La dirección del panel será:

`https://jgarciab13.github.io/armatvinil/jacob-vinilo/admin/`

Se pueden publicar los archivos de interfaz, el esquema SQL y la clave **pública** de verificación. No se deben publicar:

- `.signing/`, archivos `.jks`, contraseñas ni claves privadas.
- `issuer.local.json`, respaldos `.jvadmin` o códigos `.jvcodes`.
- Exportaciones CSV de clientes, sesiones de acceso o bases de datos privadas.

GitHub Pages sirve los archivos de la interfaz; no ejecuta `server.py` ni ofrece una base de datos. La publicación de este panel no convierte el modo local en una administración compartida.

## Conectar Supabase para trabajar desde varios equipos

La conexión está implementada, pero no contiene una cuenta ni proyecto preconfigurado. No se ha creado ni cobrado ningún servicio.

1. Crea tu proyecto de Supabase y ejecuta `supabase/01-esquema.sql` en su SQL Editor.
2. Crea una cuenta de administrador en Authentication → Users.
3. Copia su UUID en `supabase/02-administrador.sql` y ejecuta el archivo. Las cuentas no se convierten en administradoras por registrarse.
4. En la pantalla inicial del panel elige **En la nube**. Introduce la URL del proyecto y su clave **publicable**, nunca una clave secreta o `service_role`.
5. Inicia sesión con el correo y contraseña de la cuenta autorizada. Introduce además la contraseña de la bóveda. La primera cuenta administradora crea la bóveda; los otros administradores autorizados necesitan la misma contraseña de esa bóveda.
6. Opcionalmente fija la URL y clave publicable en `admin/config.js` para no introducirlas en cada navegador. Son configuración pública, no credenciales de administrador.

La base de datos solo guarda el contenido cifrado de la bóveda. Las políticas RLS restringen su lectura a administradores autorizados. Las escrituras se hacen mediante una función que comprueba permisos y revisión; si otra sesión ha guardado cambios, rechaza sobrescribirlos.

La lectura se realiza al abrir la bóveda. Para cargar cambios de otra sesión, bloquea y vuelve a abrir. Una acción que falla por conflicto no se guarda; los datos anteriores permanecen intactos. Cerrar el panel no cierra las sesiones de los otros administradores.

Para migrar tus registros locales: descarga un respaldo local, abre la bóveda de la nube y restaura ese respaldo con su contraseña original. El panel lo guardará cifrado con la contraseña de la bóveda de destino.

Puedes abrir el iniciador local y elegir la nube: así administrarás los mismos datos y emitirás códigos desde tu propia computadora, sin alojar la clave privada.

## Alcance

- Pagos verificados por ti en Yape; no hay cobros ni confirmaciones bancarias automáticas.
- Registro de compradores y destinatarios; no son cuentas de acceso de esos clientes a este panel.
- Invitaciones con una sola canción; no son enlaces de instalación única ni se consumen al abrirlos.
- El estado «Enviado» es manual. Cancelar un regalo en el registro no destruye un enlace ya enviado.
- El APK 2.10 valida códigos locales. Este panel no cambia su motor ni añade bloqueo remoto, telemetría, cuentas online o chat.
- Los contactos y el historial se cifran al guardar. El CSV se exporta sin cifrar únicamente si lo solicitas.

## Comprobación y desarrollo

La entrega incluye pruebas del modelo de usuarios, pagos y cupos; cifrado y reapertura de la bóveda; políticas de acceso ejecutadas en PostgreSQL mediante PGlite; emisor local; y una prueba de navegador del flujo completo con emisión real y validación de códigos. La conexión con un proyecto Supabase de producción debe comprobarse después de configurarlo.

```text
npm ci --ignore-scripts
npm test
python -m unittest tests/server_test.py
npm run vendor
python server.py
```

El SDK de Supabase se entrega compilado en `admin/vendor/`, con sus licencias; no necesita una CDN ni instalación de Node para usar la página. Node es necesario solo para desarrollar o repetir las pruebas.

Fuentes oficiales: [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site), [claves de Supabase](https://supabase.com/docs/guides/getting-started/api-keys), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey).

Hecho por Jorge Eduardo Garcia Bayona, con IA. © 2026 Jorge Eduardo Garcia Bayona. Código GPL-3.0 o posterior; se conservan las licencias de las bibliotecas. Los derechos de las canciones pertenecen a sus respectivos compositores y artistas.


## Chat privado y ayuda

El proyecto precargado usa exclusivamente su URL y clave publicable. La contraseña nunca está en config.js. El ingreso a la nube tiene dos pasos: cuenta autorizada de Authentication y contraseña de bóveda.

Instala supabase/03-chat.sql después de 01-esquema.sql y 02-administrador.sql. Esta migración crea salas privadas y mensajes cifrados; las tablas no conceden acceso directo a anon ni authenticated. Las funciones de chat requieren el token secreto del participante y su identificador de dispositivo. Solo el administrador autorizado puede crear salas.

En Regalos, prepara un chat. Abre sus opciones y entrega el enlace de remitente al comprador. Él lo abre en el dispositivo donde usará la app y toca Conectar mi chat. La app genera mediante WebCrypto una clave AES-GCM para esa conversación y la añade al acceso del destinatario al compartir la tarjeta. El panel no recibe esa clave. No envíes el enlace del remitente al destinatario.

Cada lado queda vinculado al identificador de un dispositivo. Se trata de una vinculación lógica; no es atestación de hardware. Cambiar de dispositivo o perder los datos puede requerir una conversación nueva. Los enlaces son capacidades privadas: no los publiques. El historial recibido y los mensajes pendientes se conservan localmente en ese dispositivo. No hay notificaciones push con la app cerrada. El servidor conserva los mensajes cifrados; la protección no evita el acceso a un teléfono desbloqueado ni sustituye una auditoría independiente del producto.

El panel incluye manual.html con 24 temas en letra grande: reproducción, descargas completas, fotos, inclinación, regalos, chat, compradores, Yape, códigos y respaldos. El PDF ilustrado se entrega por separado.
