# Estado y límites de la primera PWA

Demostración local, sin despliegue público ni operador institucional confirmado. Gobiernan la ADR 001 y el documento 06. Los documentos 01–04 conservan investigación y propuestas históricas.

## Recorrido implementado

- Consulta pública; Auth local con seis cuentas ficticias, sesiones separadas y roles persistidos por territorio.
- Ciudadano envía reporte privado con idempotencia; consulta historial propio y corrige descripción. Una edición crea una versión pendiente, conservando únicamente la proyección pública ya revisada.
- Revisor territorial decide con motivo y versión; redacta contenido público y referencia general expresos. No se publica la fila original ni sus coordenadas privadas. Autoaprobación bloqueada. Retiro con motivo e historial.
- Corroboración única por persona/publicación y sin autocorroboración. Queda privada y pendiente. Su revisión administrativa posterior queda fuera del incremento.
- Publicador crea un borrador separado y decide publicarlo; actualizar/cancelar requiere permiso y versión. Administrador no publica salvo asignación expresa del rol correspondiente.
- Outbox transaccional, trabajador con leasing, vencimiento, backoff, fallos persistentes y deduplicación de bandeja por destinatario/evento. Broadcast privado por zona solo contiene identificadores/versiones; REST recupera novedades persistentes por sequence. Consulta periódica adicional para recuperación.
- Asignaciones por usuario/territorio, reemplazo auditado y sin modificar privilegios propios. Se consulta la asignación vigente en cada operación, no metadatos del token.
- Borrador y cola IndexedDB por cuenta; cierre de sesión elimina datos privados locales. Reintentos conservan identificador. Service worker no cachea REST ni pantallas privadas; copia pública con fecha y advertencia offline. Sin descarga de teselas offline.

## Fuentes y módulos secundarios

Organización basada en capturas documentadas: encabezado, tarjetas, cuatro destinos inferiores, clima por hora/semanal, comunidad desde Inicio/mapa y educación. Marca y activos propios. No se acredita paridad con flujos no observados.

MapLibre usa estilo configurable y un punto de consulta, sin polígonos oficiales ni capas de amenaza. Las publicaciones usan referencia textual; no se inventan puntos públicos desde domicilios/GPS. Lista accesible asociada al mapa.

El trabajador incluye Open-Meteo y proveedor simulado bajo el mismo contrato. Por defecto simulado rotulado. El real solicita UTC, conserva punto/grilla, unidades, fetched_at y valid_at; no inventa hora de emisión. Tolerancia 0,25 grados detecta respuestas alejadas; **no valida cobertura municipal ni precisión predictiva**. TTL 1800 s y antigüedad máxima 7200 s son políticas configurables, no umbrales de peligro. Una caída registra error y conserva último dato con edad; nunca sustituye automáticamente con simulación. Precipitación antecedente sin datos.

SENAMHI OGC/WIS2 y Flood/GloFAS quedan como interfaces futuras: no se afirma estación representativa, tramo validado ni integración hidrológica. Sin predicción de calles inundables, alertas automáticas o control de equipos.

## Pendiente explícito

- Fotos y URLs firmadas: rutas devuelven 501; bucket privado sin políticas de acceso directo. Sin selector ficticio.
- Push real VAPID y dispositivos: API conserva destinos y service worker maneja avisos; trabajador registra `simulated_not_sent`. No llama a proveedor ni acredita recepción. Bandeja disponible sin permiso push.
- Gestión de incidentes agrupados, revisión de corroboraciones, CRUD territorial/catálogo, borradores múltiples, registro abierto y recuperación de cuentas. Tablas/permisos no implican UI implementada.
- MFA, reautenticación, antivirus/fotos, CSP de producción, límites distribuidos, conservación/borrado, restauración, accesibilidad con usuarios y ensayos Android/iOS físicos.
- Un envío pendiente por cuenta en este incremento. Sin almacenamiento indefinido ni garantía con app cerrada. Reintento al abrir/recuperar red y mediante botón.
- Sin teléfonos, refugios, rutas seguras, límites, responsables ni umbrales operativos inventados.

El adaptador VAPID de `src/modules/push.ts` está preparado pero no conectado a distribución durable hasta ensayar dispositivos. Los borradores de alerta permanecen en BD al cerrar la pantalla; su recuperación posterior en el panel queda pendiente, por lo que este incremento publica el borrador recién creado en la misma sesión.

Al reabrir sin red se ofrece la lectura pública guardada con fecha; la carga del formulario privado requiere abrir la PWA con conexión. El formulario ya abierto conserva borrador y cola durante una caída de red, y reintenta al reconectar. No se acredita una aplicación privada completa de arranque offline.

## Seguridad local

Bearer explícito sin cookies; mutaciones rechazan Origin externo. Rutas privadas no-store. Credenciales SQL son de demostración y locales. `guanay_api` no accede a tablas; solo ejecuta la función de dominio no expuesta en PostgREST. API verifica token con Auth y establece app.actor en transacción. `anon`/`authenticated` no ejecutan dominio ni leen tablas privadas; RLS activa. Única función permitida a authenticated comprueba suscripciones propias para Broadcast. `guanay_worker` solo reserva/entrega eventos y guarda meteorología. Claves administrativas se usan únicamente en preparación local y pruebas, nunca en bundles.

OpenAPI marca pendientes con `x-implemented: false`. 201 de envío solo tras commit; la cola offline no muestra «Recibido».
