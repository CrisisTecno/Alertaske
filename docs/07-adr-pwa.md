# ADR 001 — PWA y backend propio

Fecha: 16-12-2026. Decisión autorizada por el usuario en esta sesión, antes de implementar.

Se sustituye la propuesta Flutter/NestJS/Firebase por Next.js App Router, React y TypeScript en un dominio: PWA ciudadana, panel /admin y API /v1. PostgreSQL/PostGIS conserva los datos; Supabase local proporciona Auth, Storage privado y Realtime. No se construirá otro backend ni se desplegará públicamente. Motivo: instalar desde navegador y ensayar colaboración multiusuario con un único proyecto reproducible.

La API verifica tokens con Auth. Un rol SQL dedicado `guanay_api`, sin acceso directo a tablas privadas, ejecuta funciones controladas del esquema no expuesto `app`. La identidad verificada se establece en una transacción por solicitud; permisos y territorio se consultan en BD en cada operación. Ni anon ni authenticated pueden ejecutar estas funciones por Data API. El trabajador usa una credencial separada. Los secretos no llegan al navegador.

Modelo inicial: profiles → auth.users; roles ↔ permissions mediante role_permissions; user_role_assignments por territorio. reports (autor + client_report_id únicos, versión, ubicación privada) y report_events; report_publications guarda una proyección pública revisada independiente. Corroboraciones pendientes, incidents e incident_reports no equivalen a alertas. alerts + alert_versions tienen publicación explícita, vigencia y emisor ficticio. subscriptions → inbox; outbox durable genera entregas deduplicadas. attachments son privados. weather_snapshots/provider_runs conservan fuente, unidades y antigüedad. audit_log registra decisiones y privilegios. UUID, UTC, puntos SRID 4326 y GiST; territorios sintéticos sin límites oficiales.

Operaciones sensibles: bloqueo de fila, expected_version, permisos vigentes y alcance, sin autoaprobación; actualización + auditoría + outbox atómicas. Una aprobación no publica una alerta. Realtime emite identificadores públicos por territorio; REST y bandeja persistente recuperan eventos perdidos. El trabajador usa leasing y reintentos. Push comienza como adaptador explícitamente simulado hasta ensayo real.

Los contratos se registran en contracts/openapi.yaml antes del código. Se prioriza el recorrido reporte privado → revisión → comunidad → actualización de B → alerta autorizada. Capacidades secundarias no implementadas devolverán 501 con código estable y se documentarán; ninguna respuesta fingirá éxito.

Los documentos 01–04 conservan el contexto histórico de la propuesta móvil. Esta ADR y el documento 06 gobiernan esta entrega. Diseño propio inspirado en la organización documentada de la referencia; no implica paridad con flujos no observados ni respaldo municipal.
