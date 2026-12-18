# Prompt para construir la versión inicial de Alertas Guanay

> Este prompt ya dio lugar a una implementación de demostración acotada. Consultar [decisión de arquitectura](07-adr-pwa.md), [alcance y pendientes](08-entrega-pwa.md) y [pruebas](09-validacion-pwa.md). El texto que sigue conserva el encargo original; no todos los módulos secundarios están terminados.

Fecha: 16-12-2026. Este documento prepara una futura implementación; no indica que exista software construido.

## Decisiones confirmadas en el chat

- Primera versión: web instalable en el celular (PWA), sin depender de una tienda.
- Los reportes de ciudadanos solo serán visibles para otros usuarios después de revisión.
- Existirá un usuario revisor. Roles, permisos y restricciones deben definirse en la base de datos y aplicarse en el backend.
- Debemos definir nuestra propia base de datos y nuestra propia API.

## Recomendación técnica para esta entrega

Next.js/React/TypeScript para interfaz ciudadana, panel y API REST del mismo proyecto; PostgreSQL/PostGIS y Supabase para identidad, archivos privados y eventos en tiempo real. Una tarea trabajadora del mismo repositorio procesa distribución e ingesta fuera de las solicitudes web. Next.js no sustituye ese procesamiento durable. Supabase puede ejecutarse localmente mediante su CLI y un runtime de contenedores compatible; comprobar requisitos vigentes al implementar.

La elección PWA está confirmada; este stack concreto es una recomendación. Supone una adaptación de la propuesta Flutter + NestJS + panel React documentada anteriormente. El prompt exige registrar el cambio antes de programar. Backend y frontend comparten proyecto y dominio, pero la base de datos, almacenamiento y servicio Realtime siguen siendo componentes propios. No se añaden además NestJS, Firebase Auth ni otro sistema de identidad para la misma entrega.

No están definidos responsables reales, presupuesto, comunidades verificadas ni política de cuentas para la población. Usar operadores ficticios y correo/contraseña de demostración local; no suponer cuentas municipales, correo accesible para todos ni un presupuesto disponible. La consulta pública no exige registro.

## Prompt listo para copiar

```text
Actúa como ingeniero principal de producto y full stack. Construye la versión inicial de ALERTAS GUANAY, para Guanay, La Paz, Bolivia, en este espacio de trabajo. Debe ser una PWA funcional de demostración, con backend y base de datos propios, colaboración entre usuarios y revisión previa a la difusión. No te limites a diseñar pantallas.

1. CONTEXTO Y ORDEN DE TRABAJO

Lee AGENTS.md, DIRECTRICES.md y docs/01-analisis-alertas-la-paz.md, docs/02-ui-ux-y-flujos.md, docs/03-arquitectura-guanay.md, docs/04-plan-y-validacion.md y este documento. Conserva la distinción entre evidencia observada, requisitos propuestos y datos de demostración.

Las decisiones más recientes del usuario son: PWA primero; reportes comunitarios visibles únicamente después de revisión; usuario revisor con roles y permisos persistidos en BD y aplicados en backend; API y BD propias. Estas decisiones adaptan la propuesta móvil previa.

Antes del código, registra una decisión de arquitectura breve con el cambio y su motivo, el esquema inicial de datos y el contrato OpenAPI. Después implementa y verifica un prototipo funcional con datos de demostración y una integración mínima de extremo a extremo. Mantén acotada esta entrega; no despliegues un servicio público ni construyas todavía sensores, predicción hidrológica o control de equipos.

2. STACK Y ESTRUCTURA

- Next.js con App Router, React y TypeScript: interfaz ciudadana, panel /admin y REST /v1 en un mismo proyecto y dominio. Selecciona versiones estables compatibles y conserva lockfile.
- PostgreSQL con PostGIS; Supabase Auth, Storage privado y Realtime. Entorno local reproducible sin contratar servicios.
- Migraciones SQL versionadas; funciones transaccionales para operaciones sensibles. No dependas de un ORM que impida usar PostGIS o controlar permisos.
- Validación de entradas con Zod, mapas MapLibre GL JS con proveedor configurable, IndexedDB para borradores/cola y service worker para la PWA.
- Dominio y permisos en módulos separados de las páginas y Route Handlers; una única implementación de reglas de negocio.
- Trabajador ejecutable por comando para outbox, ingesta y reintentos; no dejes promesas sin esperar dentro de una solicitud ni dependas de conexiones WebSocket propias de funciones serverless.
- Comparte contratos y tipos. Estructura orientativa: app/, src/modules/, src/shared/, workers/, supabase/migrations/, supabase/seeds/, contracts/openapi.yaml, docs/.
- Deja la API reutilizable por una futura app móvil. No construyas Flutter ni un segundo backend en esta entrega.

3. MODELO DE COLABORACIÓN

El flujo obligatorio es:
Ciudadano A envía un reporte -> servidor lo guarda privado y confirma recepción -> revisor evalúa la versión -> aprueba una publicación comunitaria -> Ciudadano B, suscrito a esa zona, puede verla en lista/mapa y recibe una actualización en la app -> un publicador autorizado puede redactar y publicar una alerta relacionada -> A y B recuperan la alerta y sus actualizaciones desde su bandeja.

Usa entidades distintas:
- Reporte ciudadano: descripción y evidencia aportada por una persona; privado durante la revisión.
- Publicación comunitaria: versión revisada y expresamente aprobada para difusión, sin datos personales ni evidencia privada.
- Incidente: permite relacionar reportes sobre un mismo hecho, sin fusionarlos automáticamente por proximidad.
- Alerta publicada: comunicación de un emisor autorizado con zona, severidad, instrucciones, vigencia e historial. No la denomines institucional si no hay una institución real confirmada.

Aprobar un reporte permite crear su publicación comunitaria; NO crea una alerta ni una orden de evacuación automáticamente. Mostrar «Reporte comunitario revisado» y qué significa la revisión, sin presentarlo como certeza absoluta.

La pantalla comunitaria se abre desde Inicio y el mapa para conservar la navegación inferior de cuatro destinos. Las personas pueden aportar «También lo observé» con fecha, ubicación opcional y evidencia opcional. Estas aportaciones entran a revisión; no suman confirmaciones públicas antes de aprobarse. No implementes chat privado ni difusión directa sin revisión en este incremento.

4. BASE DE DATOS Y PERMISOS

Define como mínimo:
- profiles vinculados a auth.users, con datos mínimos y privados.
- roles, permissions, role_permissions y user_role_assignments, con ámbito territorial y asignaciones auditables. Un usuario puede tener varios roles.
- territories e incident_types configurables.
- reports, report_events y attachments privados.
- report_publications con report_id, reviewed_version, contenido público aprobado, ubicación pública apropiada, revisor, fecha, estado visible/retirado y motivo cuando corresponda.
- report_corroborations sujetas a revisión y con restricciones contra duplicación y auto corroboración.
- incidents e incident_reports.
- alerts y alert_versions.
- subscriptions, inbox, push_subscriptions, notification_deliveries y outbox.
- weather_snapshots y provider_runs con procedencia, tiempos, unidades y errores.
- audit_log para decisiones, publicaciones, retiros y asignación de privilegios.

Incluye UUID, claves foráneas, restricciones, índices, control de versión y unicidad de (author_id, client_report_id). Guarda UTC y presenta America/La_Paz. GeoJSON usa longitud, latitud; PostGIS SRID 4326 e índices espaciales. No inventes límites territoriales oficiales; los territorios sintéticos llevan marca de demostración.

Roles semilla y permisos propuestos:
- Ciudadano: report.create, report.read_own, report.corroborate, community.read y subscription.manage_own.
- Revisor: report.read_assigned, report.request_info, report.approve, report.reject, community.withdraw; limitado a sus territorios.
- Publicador: alert.create, alert.publish, alert.update y alert.cancel; limitado a sus territorios.
- Administrador: user.manage, role.assign, territory.manage e incident_type.manage.

Un revisor también puede ser publicador si un administrador le asigna ese rol. Ser administrador no implica automáticamente permiso de publicación; las facultades operativas se asignan expresamente. Una persona no aprueba sus propios reportes en el prototipo.

Aplica permisos en tres niveles: interfaz según capacidades, autorización en cada operación backend y RLS/privilegios o funciones controladas en PostgreSQL. Ocultar un botón no protege una operación. Comprueba rol vigente y ámbito territorial en el servidor y en las operaciones sensibles de BD; no confíes en roles enviados por el cliente ni en metadatos modificables por el usuario.

Las escrituras de aprobación, publicación, cambios de rol y auditoría no pueden realizarse saltándose la API mediante la Data API de Supabase. Revoca escrituras directas y expón funciones limitadas con verificación de identidad, permiso, territorio y versión. Si usas SECURITY DEFINER, fija search_path, cualifica objetos y restringe EXECUTE. Ninguna clave privilegiada llega al navegador. La clave pública de Supabase no sustituye las políticas de acceso.

El ciudadano A no puede leer el reporte privado, archivos, contacto ni bandeja de B. La publicación comunitaria expone solo la proyección aprobada; no uses una política SELECT pública sobre la fila original del reporte. Mantén Storage privado y URLs temporales autorizadas; crea copias públicas saneadas solo tras aprobación explícita. No transmitas filas privadas por Realtime.

Estados mínimos del reporte: received, under_review, needs_info, approved, rejected, closed. El estado público es independiente. Editar contenido aprobado crea otra versión pendiente de revisión; conserva como pública únicamente la versión ya aprobada o retírala con motivo. Las decisiones y correcciones son auditables. Usa control de concurrencia; una versión desactualizada produce 409.

5. NUESTRA API REST

Documenta OpenAPI con esquemas, autenticación, permisos, paginación y errores estables. Implementa lo necesario para el recorrido; los contratos restantes deben identificarse como pendientes, nunca responder éxitos ficticios.

Rutas de trabajo:
- GET /v1/config, /v1/territories, /v1/incident-types, /v1/weather.
- GET /v1/community-reports y /v1/community-reports/{id}: solo publicaciones aprobadas visibles.
- POST /v1/reports: autenticado, autor desde la sesión y clave de idempotencia.
- GET /v1/me/reports y /v1/me/reports/{id}: privados del autor.
- POST /v1/community-reports/{id}/corroborations: crea aportación pendiente.
- GET /v1/admin/reports y /v1/admin/reports/{id}: revisor con alcance territorial.
- POST /v1/admin/reports/{id}/review: approve/reject/request_info, motivo y expected_version. Aprobar crea o actualiza la publicación revisada, registra auditoría y outbox en una sola transacción.
- POST /v1/admin/community-reports/{id}/withdraw: retiro trazable y evento de actualización.
- GET /v1/alerts y /v1/alerts/{id}: comunicaciones publicadas, vigencia e historial.
- POST /v1/admin/alerts y POST /v1/admin/alerts/{id}/publish, /update, /cancel: permisos específicos y versiones.
- GET /v1/me/inbox y PUT /v1/me/subscriptions.
- POST /v1/me/push-subscriptions y DELETE /v1/me/push-subscriptions/{id}: consentimiento y propiedad.
- POST /v1/media/uploads y /v1/media/uploads/{id}/complete: validar tipo real, tamaño, propietario y finalización.
- PUT /v1/admin/users/{id}/role-assignments: reservado a administración y auditado, con protección contra auto escalamiento.

Usa 401/403, 404 según política de privacidad, 409, 413, 422, 429 y 503 según corresponda. Misma clave y contenido devuelve el mismo reporte; misma clave y contenido distinto produce 409. Valida cuerpos, límites, archivos y fechas. Protege las mutaciones autenticadas por cookie contra CSRF.

6. PANTALLAS Y EXPERIENCIA

Interfaz en español, pensada primero para celulares de gama baja. Conserva encabezado, tarjetas temáticas y barra inferior Inicio / Reportar / Mis reportes / Perfil. Toma la organización documentada de ALERTAS LA PAZ; usa marca propia, sin copiar logos ni afirmar respaldo municipal.

Incluye Inicio, clima por hora y semanal, precipitación con procedencia o ausencia de cobertura, alertas recientes/detalle/histórico, comunidad, mapa, categoría de reporte, formulario, revisión antes del envío, Mis reportes con historial, cuenta/perfil/preferencias, bandeja y educación. La biblioteca y contenidos secundarios pueden ser demostrativos, pero deben funcionar sus recorridos.

El panel incluye cola de revisión, detalle con ubicación y evidencia privada, decisiones con motivo, publicaciones comunitarias y formulario de alerta. Incluye administración mínima de asignación de roles/territorios, protegida realmente por backend.

Consulta invitada sin GPS ni registro. Para reportar pide cuenta conservando el borrador; ubicación manual o referencia textual si no hay GPS. Fotografía opcional. No publiques coordenadas del domicilio del autor por usar su posición actual. Una ubicación pública del incidente debe estar revisada y separada de información privada.

Cada lista y acción crítica debe mostrar carga, vacío, error y desconexión. Si falta información vigente, muestra «Sin información actualizada». No deduzcas seguridad por ausencia de reportes. El mapa distingue publicaciones ciudadanas, alertas y datos meteorológicos. No inventes rutas seguras, refugios, teléfonos ni umbrales de inundación.

7. METEOROLOGÍA

Implementa un adaptador backend para Open-Meteo Forecast y un proveedor simulado con el mismo contrato. Empieza con lluvia estimada y probabilidad por hora, temperatura, humedad, viento y resumen de siete días.

Punto inicial documentado: latitud -15.49756, longitud -67.88332, solo como referencia de consulta; no es el límite del municipio. Valida coordenadas devueltas por el proveedor y cobertura territorial.

Consulta de ejemplo:
https://api.open-meteo.com/v1/forecast?latitude=-15.49756&longitude=-67.88332&hourly=temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,weather_code,wind_speed_10m&daily=precipitation_sum,temperature_2m_max,temperature_2m_min&timezone=America%2FLa_Paz&forecast_days=7

Centraliza consultas y caché por punto y variables: no hagas que cada celular consuma la API externa. Guarda proveedor/modelo si está disponible, fetched_at, valid_at, hora de emisión si el proveedor la expone, unidades, punto solicitado y grilla retornada. No confundas generationtime_ms con hora de emisión. Diseña TTL y antigüedad máxima configurables y maneja cuotas, timeout y datos incompletos. El TTL es una política de caché, no un umbral de peligro.

Etiqueta estos resultados como pronóstico o estimación modelada, incluso los campos que el proveedor llama current. No llames medición local a lluvia histórica modelada. No sustituyas una caída de la fuente con datos falsos: ofrece el último dato con su antigüedad o un modo demostración explícito y separado.

Deja interfaces documentadas para SENAMHI WIS2/OGC y Open-Meteo Flood/GloFAS, sin afirmar integraciones completas ni cobertura local. GloFAS es caudal simulado en una grilla aproximada de 5 km, con intervalos diarios; validar tramo y desempeño antes de interpretar crecidas. Ninguna API meteorológica por sí sola identifica qué calle se inundará ni autoriza alertas automáticas.

8. TIEMPO REAL, NOTIFICACIONES Y DESCONEXIÓN

Realtime actualiza la interfaz abierta mediante canales autorizados, preferentemente Broadcast privado. Emite eventos de publicaciones aprobadas y cambios de alertas, con identificadores y versiones, sin contenido privado. Los canales deben limitarse a usuarios/territorios permitidos; el invitado puede consultar contenido público por REST. Al reconectar, consulta el estado persistente por cursor: un evento WebSocket perdido no equivale a perder el reporte.

Web Push mediante service worker, permiso del usuario y VAPID para avisos con la PWA cerrada en dispositivos compatibles. Mantén bandeja persistente y preferencias distintas para actividad comunitaria y alertas. No uses avisos urgentes para cada aporte comunitario. La aceptación del proveedor no prueba entrega ni lectura. Si no puedes ensayar push real, implementa su adaptador y muestra el estado simulado explícitamente; no afirmes que funciona.

Publicación/versión + auditoría + outbox deben confirmarse en una transacción. Trabajador con leasing, backoff, deduplicación por destinatario/evento/versión, reintentos y fallos visibles. La bandeja persiste aunque push esté denegado. No guardes trabajo durable solo en memoria.

IndexedDB conserva borradores y cola de envíos por usuario; purga o protege datos privados al cerrar sesión. Service worker conserva shell y contenido público permitido con fecha y sin cachear indiscriminadamente respuestas privadas. Enviar sin red significa «Guardado en este dispositivo; pendiente de envío». Solo mostrar «Recibido» tras confirmación de servidor. Reintentar al abrir/recuperar conexión y mediante botón; Background Sync es opcional por compatibilidad y no garantiza envío con la app cerrada. No prometas almacenamiento local indefinido ni mapa offline completo; respeta licencia de teselas.

9. DEMOSTRACIÓN, PRUEBAS Y ENTREGA

Usa al menos dos ciudadanos, un revisor, un publicador y un administrador de prueba, sin identidades reales ni contraseñas de producción. Permite varias asignaciones para demostrar revisor + publicador. Fixtures y contenido llevan marca visible «Demostración». Si falta runtime local, documenta el bloqueo exacto; los mocks no acreditan funcionamiento multiusuario.

Pruebas de aceptación prioritarias:
1) A envía y B no puede ver el reporte ni recibirlo por Realtime mientras está pendiente.
2) Revisor autorizado aprueba; B ve exclusivamente la versión pública revisada sin recargar, mediante sesiones independientes contra el mismo backend.
3) Revisor de otra zona, ciudadano y usuario anónimo no aprueban; tampoco pueden hacerlo por acceso directo a Supabase/RPC/Storage.
4) Un ciudadano no puede asignarse permisos; revocar un rol impide la siguiente operación privilegiada aunque conserve una sesión previa.
5) Revisión y publicación concurrentes controlan versiones y no generan duplicados.
6) A reintenta tras una respuesta perdida y existe un único reporte con su identificador original.
7) Corroboraciones y ediciones pendientes no aparecen como aprobadas. Un retiro desaparece del listado y actualiza clientes/bandejas sin borrar auditoría.
8) Solo el publicador emite/actualiza/cancela alertas y genera versiones/outbox coherentes; aprobación comunitaria no lo hace automáticamente.
9) A no accede a datos privados de B por REST, Data API, Realtime, archivos o caché tras cambiar de cuenta.
10) Proveedor meteorológico caído muestra antigüedad o «Sin información actualizada»; no convierte la falta de datos en riesgo bajo.
11) B desconectado recupera novedades desde almacenamiento persistente al volver; denegar push no impide usar la app.
12) Navegación móvil, teclado, mapa, retorno, instalación y lectura de caché funcionan en los dispositivos realmente probados.

Entrega código ejecutable, migraciones y semillas, OpenAPI, .env.example sin secretos, README con comandos locales compatibles con Windows, scripts de trabajador y pruebas. Prueba backend/BD y recorrido multiusuario; ejecuta build, lint y chequeo de tipos apropiados. No declares pruebas que no ejecutaste ni despliegues que no existen.

Documenta qué módulos funcionan, qué es demostrativo, proveedores/contratos usados, límites y próximos pasos. Si falta una decisión operativa, usa configuración y datos sintéticos identificados y continúa lo independiente. Prioriza un recorrido pequeño que funcione de extremo a extremo sobre añadir módulos incompletos.
```

## Fuentes y comprobaciones

- [Next.js: backend junto al frontend](https://nextjs.org/docs/app/guides/backend-for-frontend): Route Handlers permiten API propia; el alojamiento puede limitar conexiones y tareas largas.
- [Next.js: PWA](https://nextjs.org/docs/app/guides/progressive-web-apps): instalación, service worker y notificaciones web.
- [Supabase: PostGIS](https://supabase.com/docs/guides/database/extensions/postgis), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Broadcast](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes), [entorno local](https://supabase.com/docs/guides/local-development/cli/getting-started).
- [Open-Meteo Forecast](https://open-meteo.com/en/docs): consulta directa realizada el 16-12-2026 con 168 tiempos horarios y siete diarios; la grilla retornó -15.500878, -67.92294, distinta del punto solicitado. No se evaluó exactitud predictiva local.
- [Condiciones/planes Open-Meteo](https://open-meteo.com/en/pricing): acceso gratuito para uso no comercial, sujeto a límites y sin garantía de disponibilidad; revisar modalidad antes del piloto operativo.
- [Open-Meteo Flood](https://open-meteo.com/en/docs/flood-api): caudal simulado; validación de tramo y desempeño local pendiente.
- [SENAMHI WIS2: catálogo público](https://wis.senamhi.gob.bo/oapi/collections?f=json): se consultó el catálogo; no acredita por sí mismo estaciones o lecturas vigentes representativas de Guanay.
- [Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API), [Background Sync](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API) y [política de teselas OSM](https://operations.osmfoundation.org/policies/tiles/): permisos, soporte y condiciones de caché deben verificarse en el entorno real.
