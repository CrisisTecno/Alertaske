# Registro de validación local

## Ampliación del flujo «Enviar alertas» (17-12-2026)

Las cinco capturas aportadas por el usuario sirvieron para implementar la selección por familias y las etapas Ubicación, Datos generales y Archivos en la PWA. La migración `202612170002_report_catalog.sql` amplió el catálogo local con tormenta eléctrica, granizo, ondas pulsantes, caída de rocas y flujo de detritos. No se copiaron ilustraciones ni cartografía de la aplicación de referencia.

Validación de esta ampliación: `npm run build` y `npm run typecheck` completaron; ESLint sobre los archivos modificados terminó sin errores. Playwright aprobó **4 pruebas**: navegación desde Inicio, conservación y cambio del riesgo seleccionado, envío privado único tras recuperar la red, y reintento idempotente cuando se pierde la respuesta del servidor. La captura [Tipos de alerta](evidencias/tipos-reporte.png) muestra la lista móvil implementada. La etapa Archivos indica que la subida de fotos sigue pendiente; no se recoge contacto personal en esta versión.

Entorno de la sesión: Windows, Node 24.18.0, npm 12.0.1, Next.js 16.5.2, Supabase CLI 3.6.0, PostgreSQL 17.12, PostGIS 3.3, Playwright 1.66.0 y Chrome 159.0.8154.59. No se desplegó ningún servicio público. Las pruebas usan la instancia `alertas-guanay`, no otras bases del equipo.

## Evidencia de backend y BD

`npm run test:integration` completó **19 comprobaciones reales**, repetidas después de incorporar Origin de navegador a las solicitudes:

1. Seis sesiones independientes contra Supabase Auth.
2. Idempotencia: mismo identificador conserva un único reporte; contenido diferente devuelve 409.
3. PostGIS conserva SRID 4326 y orden longitud/latitud.
4. Reporte pendiente privado, sin evento público ni acceso de B.
5. Ciudadanos, anónimo, administrador sin rol operativo y revisor de otra zona no aprueban.
6. Autoaprobación bloqueada incluso asignando rol revisor al autor.
7. Dos revisiones simultáneas: una confirma, otra devuelve 409.
8. B recibe Broadcast privado real con identificador/versión y sin contenido privado.
9. Proyección pública explícita, sin autor, descripción ni referencia privadas.
10. La aprobación no genera una alerta.
11. Data API, ejecución SQL como anon/authenticated y Storage directo rechazados.
12. Roles múltiples, bloqueo de autoescalamiento y revocación efectiva con el token anterior.
13. Corroboración privada única, sin autocorroboración; editar no difunde la corrección pendiente.
14. Solo publicador crea/publica/actualiza/cancela; historial de versiones persistido.
15. Retiro, bandeja por cursor y deduplicación tras repetir distribución.
16. Leasing exclusivo y reintento durable con backoff.
17. Caída meteorológica **inyectada**: no crea un snapshot falso y expone antigüedad del último dato.
18. Origen externo rechazado y entrada inválida 422; origen local aceptado.
19. Auditoría de creación, revisión y edición.

Se consultaron las tablas del servidor: 24 tablas de dominio, las 24 con RLS activa, seis perfiles y outbox distribuido. La segunda migración conserva snapshots privados de versiones y proyecciones públicas en auditoría. No se concede lectura pública sobre reports.

## Navegador y construcción

El build de producción terminó correctamente, incluyendo TypeScript. Lint pasó sin errores. `npm run db:reset` se ejecutó sobre la instancia local, recreó la BD, aplicó las dos migraciones y las semillas; `npm run setup` volvió a crear las seis cuentas. La suite de 19 comprobaciones pasó también después de ese reinicio, con API en producción local. Se verificó que ambos roles SQL carecen de atributos administrativos y que las credenciales SQL no aparecen en `.next/static`.

`npm run test:ui` terminó con **5 pruebas aprobadas (4,6 minutos)** contra el build de producción local, con trabajador y servicios reales:

- [Recorrido multiusuario y cierre de sesión](../tests/browser/journey.spec.ts): cuatro contextos independientes; A envía privado, revisor aprueba una proyección, B la ve sin recargar, publicador relaciona la publicación y publica una alerta; A y B encuentran el identificador exacto de esa alerta en sus bandejas. Lectura pública offline y purga de borrador/cola al cambiar de cuenta.
- [Respuesta perdida](../tests/browser/lost-response.spec.ts): se deja confirmar el POST real y después se aborta la respuesta hacia el navegador. El reintento devuelve el mismo ID; solo aparece un reporte.
- [Sin red](../tests/browser/offline.spec.ts): el envío se conserva en IndexedDB sin marcarlo recibido, mantiene el UUID y se recibe una sola vez al reconectar.
- [Consulta pública](../tests/browser/public.spec.ts): invitado, cuatro destinos, salto por teclado, pronóstico, mapa, educación, retorno y lectura del manifiesto por CDP sin errores de parseo.

Se usaron vistas móviles simuladas y de escritorio en Chrome, con contextos separados contra el mismo servidor. La corrida final reemplaza las fallidas de desarrollo que se describen abajo; no se omitieron pruebas ni se aumentó la tolerancia de las aserciones para aceptar un comportamiento incorrecto. El recorrido de cuatro sesiones tiene un presupuesto total mayor por la preparación y cierre de contextos.

Capturas: [Inicio móvil](evidencias/inicio-movil.png), [Inicio invitado](evidencias/inicio-invitado.png), [lectura sin red](evidencias/cache-sin-red.png), [mapa](evidencias/mapa-demo.png) y [reporte recibido](evidencias/reporte-recibido.png). El reporte HTML de la última ejecución queda en `playwright-report/index.html` (artefacto local ignorado por Git).

Las primeras pasadas encontraron y permitieron corregir: borradores con categoría/zona vacías antes del catálogo; borrado de estado ante eventos repetidos de la misma identidad; envío prematuro del formulario antes de hidratar; falsa denegación de Origin por host interno de Next.js; solapamiento de consultas periódicas; errores de envío ocultados por consultas de fondo; creación de un segundo borrador y revisión de estados vacíos filtrados. La comprobación de logout/purga y el envío offline con un solo UUID ya pasaron en navegador. El recorrido largo llegó a sus capturas offline, pero su primera ejecución excedió el límite total; no se contó como prueba completa aprobada.

El reinicio también detectó que el rol de migración de Supabase no puede fijar atributos SUPERUSER/NOSUPERUSER. La migración final crea los roles dedicados, verifica que no tengan atributos administrativos y solo configura login, noinherit y contraseña local. El reinicio posterior y las pruebas se completaron con esa versión.

## Límites de la evidencia

Chrome con tamaños móviles simulados no acredita Android/iOS físicos, instalación manual en un teléfono, lector de pantalla ni uso en campo. Se comprueban manifiesto, iconos, service worker, navegación, teclado y lectura pública offline; no se promete mapa completo offline.

Push permanece simulado, no enviado. El adaptador VAPID no fue ensayado con dispositivos. La evidencia meteorológica automatizada cubre proveedor simulado y caída inyectada, no precisión local ni cobertura representativa de Open-Meteo. No hay sensores ni fuentes hidrológicas integradas. No se hizo ensayo de carga, restauración de copias ni piloto operativo.
