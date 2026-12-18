# Arquitectura inicial de Alertas Guanay

> Propuesta histórica. La decisión vigente para la primera implementación es [PWA con Next.js y Supabase local](07-adr-pwa.md). Ver [alcance construido](08-entrega-pwa.md); no se implementaron Flutter/NestJS/Firebase en este incremento.

Estado: propuesta para implementación posterior. Fecha: 16-12-2026. No existe todavía software desplegado.

## Decisión de conjunto

Implementar una app ciudadana y un panel de operación sobre una API propia. Empezar con un **monolito modular** y un trabajador de tareas, compartiendo contratos y base de datos; separar servicios solo cuando la carga, integración o equipo lo justifique. Esto permite construir una primera cadena completa y auditable sin depender del sistema original.

```mermaid
flowchart LR
    M[App Flutter] -->|HTTPS y token| A[API NestJS]
    W[Panel React] -->|HTTPS y token| A
    U[Consulta web pública posterior] --> A
    M --> ID[Firebase Authentication]
    W --> ID
    A -->|Verifica identidad| ID
    A --> DB[(PostgreSQL y PostGIS)]
    A --> S[Archivos privados S3]
    DB --> Q[Trabajador: outbox e ingesta]
    Q --> F[FCM y APNs]
    F --> M
    Q --> P[Open-Meteo / fuentes SENAMHI]
    Q --> L[Observaciones locales / sensores futuros]
    M --> MAP[Proveedor cartográfico autorizado]
    W --> MAP
```

El móvil obtiene catálogos y lecturas mediante REST. El panel puede recibir eventos SSE para refrescar la cola; si se corta la conexión, vuelve a consultar por cursor. Push avisa que existe una actualización: la API y su almacenamiento persistente son la fuente de verdad.

## Stack recomendado y alternativas

| Capa | Propuesta | Motivo y límite |
|---|---|---|
| Móvil | Flutter y Dart; Android primero, estructura lista para iOS | Composición visual consistente, cámara, ubicación y almacenamiento local; iOS requiere validación, firma y entorno de compilación Apple |
| Organización móvil | Por funciones; repositorios para REST/caché; estado con Riverpod y navegación con go_router | Separar presentación de datos y permitir proveedores simulados; confirmar versiones al iniciar, sin fijar dependencias antiguas |
| Persistencia móvil | SQLite y archivos privados; credenciales en almacenamiento seguro del sistema | Caché, borradores y cola durables; purga en cierre de sesión de datos privados |
| Backend | NestJS/TypeScript, REST `/v1`, OpenAPI | Módulos explícitos, validación, permisos y contrato documentado |
| Datos | PostgreSQL con PostGIS; migraciones SQL y acceso parametrizado con `pg` | Manejar polígonos, puntos, series y transacciones sin depender de soporte geoespacial parcial de un ORM |
| Trabajo diferido | Outbox en PostgreSQL y proceso trabajador con leasing/reintentos | Evita introducir una segunda infraestructura de colas en el MVP; evaluar cola dedicada si crece el volumen |
| Panel | React + TypeScript + Vite | Aplicación de operación sin necesidad inicial de renderizado de servidor; comparte tipos derivados de OpenAPI |
| Identidad | Firebase Authentication, correo/contraseña y verificación como opción inicial | Servicio existente para Flutter y web; verificar viabilidad de correo con usuarios locales. No pedir CI de inicio |
| Permisos | Roles y ámbito territorial en nuestra base | Verificar identidad no concede permisos de publicación; los roles se asignan por administración restringida |
| Notificaciones | Firebase Cloud Messaging; APNs para Apple | Notificación móvil más bandeja persistente; entrega no garantizada ni instantánea en todos los teléfonos |
| Mapas | MapLibre GL en Flutter y MapLibre GL JS en panel; proveedor de teselas intercambiable | Polígonos y capas propias; mapa base, satélite y uso offline tienen contratos/licencias independientes |
| Multimedia | Almacenamiento compatible S3, URL firmada y miniaturas | Privado por defecto, distribución pública solo para piezas revisadas |
| Infraestructura | Contenedores de API/trabajador; PostgreSQL administrado; HTTPS, copias y monitorización | Proveedor y región pendientes de requisitos municipales, presupuesto y residencia de datos |

Flutter permite separar capas y reutilizar componentes visuales. Firebase documenta su integración de identidad en Flutter y la validación de tokens en servidores propios. NestJS proporciona módulos y herramientas de API. Estas capacidades respaldan la propuesta, no prueban la tecnología del APK original. [Flutter](https://docs.flutter.dev/resources/architectural-overview), [Firebase Flutter](https://firebase.google.com/docs/auth/flutter/start), [validación de tokens](https://firebase.google.com/docs/auth/admin/verify-id-tokens), [NestJS](https://docs.nestjs.com/).

Se propone la familia `maplibre_gl`, con motor nativo y soporte de capas; no mezclar su API con el paquete distinto `maplibre`. Antes de fijar versión, hacer una prueba en Android de gama baja con GeoJSON, ubicación y paquete offline permitido. [MapLibre GL para Flutter](https://maplibre.org/flutter-maplibre-gl/).

Alternativas: React Native si el equipo domina TypeScript; Kotlin si se decide solo Android; Supabase si se prefiere integrar identidad, almacenamiento y PostgreSQL bajo un proveedor; Angular si el equipo municipal ya lo utiliza. No hay evidencia local que obligue a adoptar esas alternativas. El diseño de contratos y datos puede mantenerse ante ese cambio.

## Módulos de dominio

1. **Identidad y acceso:** perfiles mínimos, sesiones verificadas, roles y zonas autorizadas.
2. **Territorio:** municipio, comunidades, barrios, cuencas, ríos y geometrías versionadas.
3. **Catálogo de incidentes:** categorías, tipos, instrucciones, campos opcionales y responsables.
4. **Reportes ciudadanos:** borrador, recepción, evidencia privada, revisión, motivos e historial.
5. **Incidentes:** agrupación de reportes y observaciones sobre un mismo hecho; atención y cierre.
6. **Comunicaciones:** avisos/alertas, versiones, vigencia, áreas, recomendaciones y emisor.
7. **Meteorología e hidrología:** conectores, lecturas crudas/normalizadas, procedencia, calidad y cobertura.
8. **Mapa operativo:** zonas de riesgo documentadas, cierres, refugios y estados de infraestructura cuando estén verificados.
9. **Notificaciones:** dispositivos, preferencias, segmentación territorial, bandeja y entregas.
10. **Educación:** contenido editorial, formatos, búsqueda, fecha y publicación.
11. **Auditoría y operación:** actores, cambios, errores, salud de fuentes y métricas de atención.

## APIs e integraciones externas

**No se identificó un contrato público documentado y autorizado de la API original GAMLP/BITS.** Se desarrollará nuestra API; cualquier interoperabilidad municipal futura irá mediante un adaptador y convenio técnico. No usar rutas internas descubiertas incidentalmente como dependencia de producción.

| Integración | Uso | Acceso y factibilidad | Condición para producción |
|---|---|---|---|
| Open-Meteo Forecast | Temperatura, humedad, viento, lluvia por hora y resumen diario | Documentación pública y consulta de Guanay comprobada | Licencia y cuota adecuadas, caché y atribución; datos modelados |
| Open-Meteo Geocoding | Punto representativo para prototipo | Consulta devolvió Guanay en La Paz y homónimos en otros departamentos | Verificar departamento; no usar este punto como límite municipal |
| Open-Meteo Flood/GloFAS | Señal hidrológica exploratoria | Documentado; no se probó su adecuación local | Selección correcta de tramo, resolución diaria y espacial, validación histórica; no delimita calles inundables |
| SENAMHI WIS2 / OGC API | Descubrimiento de estaciones y observaciones | Catálogo y consulta espacial de estaciones comprobados | Verificar variables, edad de lecturas, licencia, continuidad y representatividad de cada estación |
| SENAMHI INADHI/boletines | Datos, mapas y comunicaciones institucionales | Portales públicos identificados | Obtener contrato de uso automatizado o comenzar con carga editorial trazable; no asumir API de todos los productos |
| Cartografía OSM + proveedor | Mapa normal, calles y ríos como base | Viable con SDK y servicio de mapas | Atribución y condiciones del proveedor; base no equivale a cartografía de amenaza |
| Satélite | Mapa alternativo similar a la referencia | Opcional, requiere proveedor propio | Presupuesto, cobertura, actualidad y derechos de caché |
| Firebase Auth | Identificación ciudadana y de operadores | SDK documentado; configuración no realizada | Proyecto, dominios, política de cuenta y operación; MFA para publicadores |
| FCM / APNs | Aviso móvil y enlace al detalle | SDK documentado; integración no realizada | Configuración Android/Apple y prueba en dispositivos reales |
| Sensores locales | Nivel de río, lluvia y estado de equipos | No hay inventario ni acceso confirmado | Acuerdos, calibración, frecuencia, conectividad y mantenimiento |
| Sirenas / barreras | Estado consultable y operación futura | Ningún sistema local confirmado | Proyecto físico separado, protocolos, autoridad y ensayos |
| SMS u otros canales | Respaldo de comunicaciones en emergencia | Posterior; no se seleccionó proveedor | Cobertura real, consentimiento, costos y proceso de emisión |

Open-Meteo ofrece variables meteorológicas por coordenadas; se propone obtenerlas desde el trabajador y servir una caché común a los móviles. El plan gratuito tiene límites y condiciones de uso; evaluar licencia antes de uso operativo/comercial, sin asumir servicio gratuito ilimitado. [Documentación](https://open-meteo.com/en/docs), [condiciones y planes](https://open-meteo.com/en/pricing).

La API Flood publica caudal simulado de GloFAS, con resolución aproximada de 5 km y temporal diaria. La correspondencia del tramo fluvial debe revisarse: una consulta cercana puede representar otro río. Es una fuente de análisis, no un sensor local ni una predicción parcelaria. [Flood API](https://open-meteo.com/en/docs/flood-api).

El servicio estándar de teselas de OSM no admite descargas masivas para offline y exige atribución y uso conforme a su política. La función offline debe usar paquetes propios o un proveedor que la permita. [Política cartográfica](https://operations.osmfoundation.org/policies/tiles/).

FCM permite enviar mensajes a dispositivos o temas desde un servidor confiable. Usar alertas persistentes con sincronización al abrir la app; aceptación de FCM no significa lectura por el ciudadano. [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging).

### Endpoints públicos comprobados y pendientes

```text
GET https://geocoding-api.open-meteo.com/v1/search?name=Guanay&count=5&language=es&format=json&countryCode=BO
GET https://api.open-meteo.com/v1/forecast?latitude=-15.49756&longitude=-67.88332&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m&hourly=precipitation,precipitation_probability,temperature_2m&daily=precipitation_sum,temperature_2m_max,temperature_2m_min&timezone=America%2FLa_Paz&forecast_days=7
GET https://wis.senamhi.gob.bo/oapi/collections?f=json
GET https://wis.senamhi.gob.bo/oapi/collections/stations/items?f=json&bbox=-69,-17,-66,-14&limit=100
```

El 16-12-2026 respondieron las cuatro consultas. La segunda devolvió 168 tiempos horarios y siete diarios; el punto de grilla retornado difiere del punto solicitado. La consulta espacial WIS2 devolvió siete estaciones en un rectángulo regional amplio: **no son siete estaciones confirmadas dentro de Guanay**. El catálogo consultado incluyó observaciones sinópticas; no prueba disponibilidad de niveles de río en el municipio. El detalle resumido se conserva en [pruebas-api.json](referencias/pruebas-api.json).

El próximo ensayo WIS2 deberá identificar estación, variable, unidad, intervalo de medida, marca temporal y porcentaje de datos faltantes. No se comprobó todavía una serie útil para la predicción de inundaciones de Guanay.

## Modelo de datos propuesto

| Entidad | Campos o relaciones principales |
|---|---|
| `users`, `role_assignments` | ID externo, nombre opcional, cuenta, rol, territorio permitido; datos mínimos |
| `territories`, `catchments` | Código, tipo, padre, geometría, versión, fuente y fecha de revisión |
| `incident_types` | Código estable, familia, descripción, icono, instrucciones y estado habilitado |
| `reports` | Autor, tipo, descripción, punto opcional, referencia territorial, precisión, hora del hecho, recepción y estado |
| `report_events` | Cambio de estado, actor, motivo y fecha; historial sin sobrescritura |
| `attachments` | Dueño, objeto privado, MIME validado, tamaño, checksum y estado de revisión |
| `incidents`, `incident_reports` | Hecho operativo y conjunto de reportes relacionados |
| `alerts`, `alert_versions` | Emisor, tipo, severidad, texto, instrucciones, geometría, inicio/fin, versión y estado |
| `stations`, `observations` | Proveedor, estación, variable, valor, unidad, instante, calidad y recepción |
| `forecast_runs`, `forecast_values` | Modelo/fuente, emisión, instante válido, punto de grilla, variable y valor |
| `operational_assets`, `asset_states` | Activo/punto, tipo, estado informado, última confirmación y fuente |
| `educational_items` | Título, texto, formato, etiquetas, archivo revisado y fecha de publicación |
| `devices`, `subscriptions` | Token cifrado/protegido, plataforma, comunidades elegidas y consentimiento |
| `inbox`, `deliveries`, `outbox` | Destinatario, alerta/versión, canal, intentos, aceptación, lectura si confirmada |
| `audit_log`, `provider_runs` | Actor y acción; ejecuciones, errores, cobertura y latencia de fuentes |

Geometrías en SRID 4326, GeoJSON con orden **longitud, latitud**, índice GiST y validación de geometrías. Series con `observed_at` o `valid_at` y `ingested_at` separados; unidades explícitas. Conservar UTC en servidor y presentar `America/La_Paz`. Los pronósticos y observaciones no comparten indiscriminadamente la misma tabla ni la misma etiqueta.

La segmentación por intersección entre áreas de alerta y territorios suscritos se puede resolver con PostGIS. No requiere seguimiento permanente del GPS. [ST_Intersects](https://postgis.net/docs/ST_Intersects.html).

## Contratos REST propios, primera versión

Estas son rutas propuestas, **no APIs descubiertas en la aplicación original**. Documentarlas después en OpenAPI con esquemas, ejemplos y errores estables.

| Método y ruta | Acceso | Propósito |
|---|---|---|
| `GET /v1/config` | Público | Territorio, capacidades habilitadas, vigencia y marca |
| `GET /v1/territories` | Público | Comunidades/zonas y versiones territoriales |
| `GET /v1/incident-types` | Público | Catálogo administrable |
| `GET /v1/weather?territory_id=` | Público | Resumen de grilla con procedencia y estado de actualización |
| `GET /v1/precipitation?territory_id=&from=&to=` | Público | Acumulados/capas publicables con etiqueta medido/estimado |
| `GET /v1/alerts?territory_id=&status=&from=&to=&cursor=` | Público | Recientes e histórico sin descargar todo |
| `GET /v1/alerts/{id}` | Público | Versión vigente y cambios publicados |
| `GET /v1/map/features?bbox=&layers=` | Público | GeoJSON público filtrado y limitado |
| `GET /v1/education?type=&q=&from=&to=&cursor=` | Público | Biblioteca y búsqueda |
| `GET /v1/education/{id}` | Público | Contenido revisado |
| `POST /v1/media/uploads` | Ciudadano autenticado | Crear permiso de subida con MIME/tamaño esperados |
| `POST /v1/media/uploads/{id}/complete` | Dueño | Verificar objeto, tamaño/tipo/checksum antes de adjuntarlo |
| `POST /v1/reports` | Ciudadano autenticado | Recibir reporte con clave de idempotencia |
| `GET /v1/me/reports` | Dueño | Seguimiento privado |
| `GET /v1/me/reports/{id}` | Dueño u operador autorizado | Detalle e historial privado |
| `PUT /v1/me/device` | Sesión de instalación/cuenta validada | Registrar/rotar token de notificación |
| `PUT /v1/me/subscriptions` | Sesión validada | Comunidades y categorías elegidas |
| `GET /v1/me/inbox?cursor=` | Sesión validada | Recuperar comunicaciones tras desconexión |
| `GET /v1/admin/reports` | Operador territorial | Cola con filtros y prioridad |
| `POST /v1/admin/reports/{id}/transitions` | Operador territorial | Cambio de estado con motivo y versión esperada |
| `POST /v1/admin/alerts` | Publicador territorial | Crear borrador |
| `POST /v1/admin/alerts/{id}/publish` | Publicador territorial | Publicar versión y outbox en la misma transacción |
| `POST /v1/admin/alerts/{id}/cancel` | Publicador territorial | Publicar cancelación trazable |
| `POST /v1/admin/observations` | Operador de datos | Carga manual/CSV normalizada con procedencia |
| `PUT /v1/admin/education/{id}` | Editor | Edición y publicación de contenido |
| `GET /v1/admin/events` | Operador autenticado | SSE para cambios; reconexión con cursor |
| `GET /v1/health` | Monitor | Salud mínima sin filtrar configuración ni secretos |

Las sesiones de instalación para invitados serán limitadas a suscripciones/lectura, con token corto, límites de frecuencia y sin permisos de publicación o acceso a reportes. Si no se implementan en el primer incremento, la consulta seguirá siendo pública y las preferencias push requerirán cuenta; no dejar rutas privadas accidentalmente abiertas.

Ejemplo de reporte, contrato de trabajo:

```json
{
  "client_report_id": "uuid-creado-en-el-dispositivo",
  "type_code": "river_overflow",
  "description": "Descripción del hecho observado",
  "territory_id": "codigo-verificado-de-la-comunidad",
  "location": null,
  "location_source": "community_reference",
  "location_reference": "Referencia textual para ubicar el incidente",
  "accuracy_m": null,
  "occurred_at": "2026-12-16T18:00:00-04:00",
  "attachment_ids": []
}
```

Si se aporta geometría, usar `{"type":"Point","coordinates":[longitud,latitud]}` y validar límites plausibles sin rechazar automáticamente hechos aguas arriba fuera del límite municipal. Sin punto debe existir referencia suficiente para revisión; no afirmar georreferenciación exacta. Admitir foto opcional por conectividad y seguridad al reportar.

Respuesta inicial: `201` con `id`, `status: received`, `received_at` y `version`. Repetir la misma clave y contenido devuelve el mismo reporte; reutilizarla con contenido distinto devuelve `409`. Errores estructurados: `code`, `message`, `field_errors`, `request_id`. Usar `401/403`, `409`, `413`, `422`, `429` y `503` según el caso. Limitar rangos, páginas, geometrías y tamaños de archivos.

## Ciclo operativo y confiabilidad

```mermaid
sequenceDiagram
    participant C as Ciudadano
    participant A as API
    participant D as PostgreSQL
    participant O as Operador/Publicador
    participant T as Trabajador
    participant F as FCM
    C->>A: Reporte y clave estable
    A->>D: Guardar reporte y auditoría
    A-->>C: Identificador y estado recibido
    O->>A: Revisar, relacionar y redactar alerta
    O->>A: Publicar con versión esperada
    A->>D: Transacción alerta + versión + outbox
    T->>D: Reservar evento pendiente
    T->>F: Distribuir aviso de versión
    T->>D: Guardar aceptación o reintento
    F-->>C: Notificación si el dispositivo la recibe
    C->>A: Consultar detalle vigente
```

Estados de reporte: `received → under_review → validated/rejected → closed`; se permiten solicitudes de información auditadas. Estados de alerta: `draft → published → expired/cancelled`, con versiones posteriores si se actualiza. Publicar un reporte validado exige crear o relacionar una alerta por separado.

Outbox con identificador único por evento/versión/destino, reserva con vencimiento y reintento exponencial con variación aleatoria. Si el trabajador falla tras enviar pero antes de confirmar, puede reenviar: el cliente deduplica por alerta y versión. No prometer entrega exactamente una vez. Errores permanentes de token eliminan o deshabilitan el destino; fallos repetidos pasan a una cola de revisión. No colapsar mensajes de alertas distintas bajo una misma clave.

Actualizar/cancelar genera nuevos eventos. El móvil consulta vigencia al abrir; si recibe una versión antigua después, conserva la más nueva. Si el teléfono queda sin red, muestra la antigüedad de lo almacenado. No marcar como leído lo que solo aceptó FCM.

## Prevención de inundaciones: niveles de capacidad

| Nivel | Qué puede ofrecer | Qué se necesita |
|---|---|---|
| A. Comunicación | Reportes, boletines, cierres, mapas e instrucciones | Operadores, datos territoriales y proceso de publicación |
| B. Vigilancia | Lluvia pronosticada, lluvia medida, nivel y tendencia, controles de calidad | Fuentes representativas y vigilancia continua con responsables |
| C. Anticipación | Escenarios y recomendaciones técnicas con horizonte y confianza | Históricos, datos aguas arriba, topografía/hidráulica y validación hidrológica |
| D. Automatización operativa | Apoyo a escalamiento y actuadores | Reglas aprobadas, redundancia, mantenimiento, simulacros y gobierno operativo |

El MVP puede alcanzar A y una parte de B. C y D son trabajos especializados, no una activación de API. Para Guanay se prioriza levantar información de los ríos Mapiri y Tipuani y sus aportes, sin excluir otras áreas del municipio. El historial de desbordes en la localidad justifica esa prioridad, pero no define umbrales actuales. [Antecedente de inundaciones](https://hemeroteca.larazon.bo/sociedad/2014/02/02/desborde-de-dos-rios-inunda-la-mitad-de-guanay/).

Plan de datos: inventariar estaciones y reglas de nivel, recabar cotas y referencias verticales, relacionar medidas con impactos observados y analizar lluvia aguas arriba. Registrar en cada regla variable, unidad, estación/tramo, umbral, persistencia, histéresis, vigencia, autor y aprobación técnica. Evaluar reglas retrospectivamente y en modo sombra antes de usarlas para decisión pública. Los umbrales quedan sin valores hasta validación; no introducir un número universal de milímetros para “inundación”.

La precipitación antecedente puede proceder de pluviómetros o estimaciones/modelos. Una acumulación modelada de días pasados debe rotularse como estimación, sin presentarla como medición certificada. Un mapa de amenaza requiere estudios propios; un mapa base de calles y ríos no lo reemplaza.

## Datos, privacidad y seguridad funcional

- Autorización en servidor por rol, propietario y territorio. Ciudadanos solo acceden a sus reportes; publicadores no se asignan su propio rol. MFA y reautenticación para acciones administrativas sensibles.
- Las fotos y coordenadas precisas de reportes permanecen privadas. Publicar una pieza derivada exige revisión, eliminación de datos personales y decisión explícita sobre precisión territorial. No volcar reportes crudos al mapa público.
- Validar contenido real de archivos, dimensiones y tamaño; cuarentena y análisis antes de publicar. Usar URLs firmadas breves; no exponer buckets privados.
- Solicitar ubicación/cámara al usarlas; ofrecer alternativa manual. No rastrear el teléfono continuamente.
- Acordar conservación, borrado de cuenta y anonimización; distinguir evidencias operativas de datos personales. No copiar la declaración de privacidad de la app original.
- Límites de frecuencia, validación de entradas, secretos solo en servidor, HTTPS y registro sin tokens/fotos/coordenadas personales innecesarias.
- Identificar emisor y vigencia en cada comunicación; distinguir “sin alertas publicadas” de “sin riesgo”. Si una fuente queda vieja, no heredar su último color como estado vigente.
- En demostración no enviar avisos de emergencia a población ni ejecutar acciones físicas.

## Baja conectividad, capacidad y operación

Guardar configuración, biblioteca permitida y últimas alertas en caché con versión/fecha. El mapa offline requiere paquetes licenciados; imágenes pequeñas primero, videos bajo demanda. Los borradores sobreviven al cierre de la app. La sincronización recupera intentos pendientes al volver la red y mantiene su identificador; no depende de que el sistema permita ejecución continua en segundo plano.

Planificador inicial propuesto: consultar pronóstico cada 30 minutos por punto configurado, ajustar a la frecuencia real del proveedor y publicar su hora de emisión. No llamar al proveedor por cada teléfono ni prometer un dato nuevo cada vez que se pulsa actualizar. Para observaciones, ajustar frecuencia a la estación y detectar huecos; nunca convertir un dato faltante en cero.

Supuesto de prueba de carga, no demanda medida: 2.000 instalaciones, hasta 200 sesiones simultáneas, 100 consultas por segundo durante una ráfaga y 2.000 destinatarios por publicación. Usar estos números para ensayos, revisar con población/cobertura real y dimensionar con resultados. Objetivos iniciales bajo esa carga: lectura API p95 menor a 1 s; recepción de reporte sin archivo menor a 2 s; puesta en cola de distribución menor a 10 s tras publicar. Son objetivos de ingeniería, no SLA ni plazo de llegada al teléfono.

Antes de piloto: métricas de antigüedad de cada fuente, reportes pendientes, edad del outbox, errores de carga, fallos push y latencia. Copias de base y objetos con restauración ensayada. Objetivos provisionales de recuperación: RPO hasta 15 minutos y RTO hasta 4 horas, sujetos a presupuesto y pruebas; no afirmar cumplimiento antes de medirlo. Asignar guardia, escalamiento y canal alternativo.

El presupuesto debe contemplar base/PostGIS y copias, alojamiento API/trabajador, almacenamiento/egreso de fotos, cartografía/satélite/offline, licencia meteorológica, identidad/correo, SMS opcional, publicación en tiendas, soporte y sensores. No se seleccionó un servicio de pago ni se calculó una tarifa municipal sin conocer alcance y contratación.
