# Directrices para trabajar en este proyecto

## Objetivo vigente

Construir un sistema de prevención, monitoreo, reporte y comunicación de riesgos para **Guanay, municipio del departamento de La Paz, Bolivia**. La primera referencia funcional y visual es **ALERTAS LA PAZ**, paquete Android `com.bits.smat`. La prioridad territorial son las **inundaciones**; el sistema debe admitir otros riesgos e incidentes mediante un catálogo configurable.

El usuario solicita comenzar por una réplica de las funciones y organización de la aplicación de referencia, adaptada a Guanay. Primero investigar y arquitectar; después implementar. No reducir el objetivo a una maqueta de pantallas: se necesita app ciudadana, gestión operativa y servicios de datos.

## Lectura inicial

1. [DIRECTRICES.md](DIRECTRICES.md): alcance, prioridades y decisiones vigentes.
2. [Análisis de referencia](docs/01-analisis-alertas-la-paz.md): evidencia y límites de la investigación.
3. [Especificación de experiencia](docs/02-ui-ux-y-flujos.md): pantallas y adaptación.
4. [Arquitectura](docs/03-arquitectura-guanay.md): componentes, datos e integraciones.
5. [Plan de ejecución](docs/04-plan-y-validacion.md): entregables y criterios de aceptación.

## Reglas de implementación

- Mantener la fidelidad funcional y de navegación de la referencia. Identificar explícitamente las adaptaciones para Guanay y los flujos aún no observados.
- Diferenciar hechos observados, información documental, propuestas y preguntas pendientes. No presentar una inferencia como comportamiento comprobado.
- No asumir que existen APIs públicas de GAMLP/BITS ni acceso a sensores, identidad ciudadana o SISAR de La Paz.
- Usar marca, contenido y configuración de Guanay; no atribuir respaldo institucional inexistente. Los recursos de referencia sirven para investigación, no como activos propios.
- Priorizar inundaciones, lluvia y crecidas; permitir agregar categorías sin rehacer la app.
- Separar reporte ciudadano de alerta publicada. La publicación exige un rol autorizado y deja auditoría.
- Distinguir pronóstico modelado, observación instrumental, reporte ciudadano y boletín institucional. Mostrar fuente, hora y vigencia.
- Sin datos vigentes, mostrar **Sin información actualizada**. Ausencia de datos o de alertas publicadas no prueba ausencia de riesgo.
- Diseñar para conexión inestable: lectura en caché, borradores y reintentos sin duplicados. No prometer recepción de notificaciones sin conectividad.
- No inventar umbrales de inundación, refugios, rutas seguras, teléfonos operativos ni responsables municipales. Admitir cargas verificadas y datos de demostración claramente identificados.
- El control físico de sirenas o barreras queda para una integración posterior con equipos y protocolos reales. La app ciudadana consulta estados, no ejecuta maniobras.
- La arquitectura base propuesta es Flutter/Dart, API NestJS/TypeScript, PostgreSQL/PostGIS, panel React/TypeScript y FCM. Registrar cambios de arquitectura con motivo; no confundir propuesta con software ya construido.
- No comenzar la implementación general de la app al completar una tarea de investigación. El siguiente entregable previsto es un prototipo navegable con datos de demostración y contratos definidos.

## Estado del espacio al iniciar

El 16-12-2026 la carpeta estaba vacía y no era un repositorio Git. Esta fase crea documentación; no hay todavía app, backend ni despliegue. El caso de uso Guanay fue confirmado directamente por el usuario en este chat.
