# Alertas Guanay · PWA de demostración

Next.js/React/TypeScript, API propia `/v1`, PostgreSQL/PostGIS, Supabase Auth/Storage privado/Realtime y trabajador durable. Sin despliegue público ni respaldo institucional. [Decisión previa al código](docs/07-adr-pwa.md), [alcance y pendientes](docs/08-entrega-pwa.md), [OpenAPI](contracts/openapi.yaml).

Validación ejecutada: build, tipos y lint aprobados; 19 comprobaciones de integración y 5 pruebas de navegador aprobadas sobre servicios reales. Se ensayó el reinicio desde cero de BD. [Registro y evidencias](docs/09-validacion-pwa.md).

## Preparación local en Windows PowerShell

Requisitos: Node.js 24 LTS, npm, Docker Desktop con motor Linux activo. No necesita `psql` instalado ni cuenta Supabase de pago. La primera ejecución descarga varias imágenes; Studio, analítica y funciones Edge están desactivados.

```powershell
npm ci
npm run db:start
npm run db:reset
npm run setup
npm run worker -- --once
npm run dev
```

Mantener `npm run worker` en otra terminal. Abrir [PWA local](http://127.0.0.1:3000). `/admin` es el panel; las capacidades se obtienen del backend. Usar el mismo origen para navegador y API. Un teléfono necesita HTTPS y configuración de URL/dominios Auth; no basta HTTP por LAN.

Para ejecutar el build de producción local, detener `dev`, ejecutar `npm run build` y después `npm run start`. La pasada final de navegador utiliza este modo, también limitado a 127.0.0.1. Si se usa un proxy, configurar `APP_ORIGIN` con el origen público exacto.

`setup` crea `.env.local` ignorado por Git desde Supabase local, sin imprimir claves; `.env.example` documenta variables. `db:reset` **elimina datos de esta instancia local**; usar solo para reiniciar la demostración y repetir `setup`. No modifica otros proyectos Docker.

## Cuentas ficticias

Contraseña de todas: `Guanay-Demo-2026!`, exclusivamente local. Se eligen en Perfil.

| Cuenta | Rol / ámbito |
|---|---|
| ana@demo.guanay.test | Ciudadana A / zona A sintética |
| beto@demo.guanay.test | Ciudadano B / zona A sintética |
| revisor@demo.guanay.test | Revisor / zona A |
| publicador@demo.guanay.test | Publicador / zona A |
| admin@demo.guanay.test | Administración / zona A, sin publicación |
| revisor-b@demo.guanay.test | Revisor / zona B, sin acceso a A |

Usar perfiles/incógnito independientes. A envía en Reportar; B no ve el pendiente. Revisor entra en Gestión, escribe proyección pública sin datos personales y aprueba. B ve la publicación sin recargar; trabajador distribuye a bandejas/Broadcast. Publicador guarda borrador y confirma su publicación por separado. A/B consultan bandeja. Admin puede asignar revisor + publicador y revocar; la siguiente operación comprueba BD. Nadie cambia privilegios propios ni aprueba reportes propios.

## Verificación

Con BD y API activas, detener el trabajador continuo para integración: la suite reserva y distribuye eventos usando funciones SQL reales, sin competir con otro trabajador.

```powershell
npm run typecheck
npm run lint
npm run build
npm run test:integration
```

Después iniciar `npm run worker` en otra terminal y ejecutar `npm run test:ui`.

Integración usa seis sesiones Auth, API, PostgreSQL/PostGIS, Realtime privado y Storage reales; deja datos sintéticos auditables. Navegador usa Chrome instalado y cuatro contextos independientes. Alternativa: `npx playwright install chromium`, luego `$env:PLAYWRIGHT_CHANNEL='chromium'`. Reporte en `playwright-report`; capturas en `docs/evidencias`. No acredita teléfonos físicos ni push con app cerrada.

Regenerar contrato: `npx tsx scripts/openapi.ts`. Errores estables, UUID, UTC, GeoJSON longitud/latitud y expected_version. Fotos pendientes responden 501. Bearer sin cookies; Origin externo rechazado. PostgreSQL deniega acceso directo de clientes a tablas y funciones de dominio.

## Datos y desconexión

`WEATHER_PROVIDER=simulated` rotula datos sintéticos. Para ensayar fuente real, cambiar a `open-meteo` y reiniciar trabajador. Consultas centralizadas; sin sustitución silenciosa por simulación. TTL/antigüedad no son umbrales de peligro. Sin datos vigentes: **Sin información actualizada**.

IndexedDB guarda un borrador/envío por cuenta; cierre de sesión purga privados. Guardado local no significa recibido; reintentos conservan UUID. Shell offline/copia pública con fecha; no se cachean REST privados ni mapas completos. Realtime complementa bandeja persistente por cursor y recuperación al reconectar. Push: **simulado, no enviado**.

Inspección local sin secretos:

```powershell
docker exec supabase_db_alertas-guanay psql -U postgres -c "select state, attempts, last_error from app.outbox order by created_at desc limit 10"
docker exec supabase_db_alertas-guanay psql -U postgres -c "select action, created_at from app.audit_log order by created_at desc limit 10"
npx supabase stop
```

Credenciales locales no aptas para producción. Sensores, umbrales, límites oficiales, refugios, teléfonos, rutas seguras y control físico pendientes. [Investigación de referencia](docs/01-analisis-alertas-la-paz.md) distingue evidencia y propuestas.
