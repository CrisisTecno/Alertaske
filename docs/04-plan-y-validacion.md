# Plan de ejecución y validación

> Este plan conserva la propuesta inicial. La primera entrega se adaptó a PWA mediante la [ADR 001](07-adr-pwa.md). El [registro de validación de la implementación](09-validacion-pwa.md) distingue las pruebas ejecutadas de los criterios futuros.

La arquitectura inicial permite avanzar con datos de demostración. La operación de emergencias y las capacidades predictivas tienen dependencias adicionales, especificadas abajo. Este plan no fija fechas sin conocer equipo, dedicación y acceso a fuentes.

## Incrementos

| Paso | Entregable concreto | Criterio de salida |
|---|---|---|
| 0. Arquitectura inicial | Directrices, análisis C1–C7, flujos, contratos y matriz de APIs | Documentación consistente, evidencia y preguntas explícitas; entregado en esta fase |
| 1. Réplica navegable | App Flutter con Inicio, pronóstico, semanal, tipos, mapa y educación; pantallas restantes según especificación | Recorridos completos con datos simulados de Guanay, estados vacíos/error/offline y comparación visual con las siete capturas |
| 2. Integración vertical | Cuenta propia, reporte, subida opcional de foto, panel, revisión, publicación y notificación | Ensayo completo en entorno de prueba con identificadores, auditoría, roles y reintento sin duplicados |
| 3. Paridad funcional | Recientes/histórico, mis reportes, perfil, búsqueda educativa, precipitación y mapa operativo | Matriz de módulos cubierta y diferencias deliberadas registradas |
| 4. Datos territoriales y meteorológicos | Polígonos verificados, puntos de pronóstico, adaptadores y controles de antigüedad | Cada dato muestra procedencia/unidad/vigencia; ensayos de proveedor caído y cobertura incompleta |
| 5. Piloto de Guanay | Población limitada, operador designado, canales alternativos y simulacro | Pruebas de campo, tiempos de atención, comprensión y restauración documentados |
| 6. Vigilancia y anticipación | Estaciones locales, reglas y modelos evaluados | Calibración, validación retrospectiva y en modo sombra, autorización operativa |
| 7. Integraciones remotas | Estado de equipos y, si procede, control desde sistema restringido | Ingeniería y pruebas físicas independientes; nunca un botón ciudadano de activación |

El paso 1 es el siguiente trabajo previsto. Los pasos 2 y 4 pueden usar la misma arquitectura sin acceso a infraestructura de La Paz. Completar el paso 0 no significa que la app o el sistema predictivo estén construidos.

## Organización de código sugerida

```text
apps/
  mobile/                  Flutter por funciones y repositorios
  operations/              React, operación y publicación
services/
  api/                     NestJS: identidad, reportes, alertas, territorio, datos
  worker/                  Ingesta, outbox, distribución y mantenimiento
contracts/
  openapi.yaml             Contrato propio y ejemplos
database/
  migrations/              SQL y PostGIS
  seeds/demo/              Datos sintéticos identificados
infra/
  compose/                 Entorno de desarrollo
docs/                      Evidencia, decisiones y operación
```

Esta estructura aún no se creó. Durante el primer incremento fijar versiones compatibles de SDK y bibliotecas, registrar lockfiles y preparar instrucciones reproducibles. Mantener configuración y secretos fuera del código. No introducir cuentas ni infraestructura de pago como requisito para revisar el prototipo.

## Matriz de cobertura del producto

| Capacidad | Prototipo | Integración MVP | Condición posterior |
|---|---|---|---|
| Consulta invitada | Navegación sin bloqueo | Lecturas públicas con límites | Evaluar accesibilidad y abuso |
| Ingreso/registro/recuperación | Formularios simulados y estados | Identidad propia y perfil mínimo | Validar adecuación a usuarios sin correo |
| Pronóstico diario/semanal | Estructura similar a C3/C4 | API con caché y fecha | Medir representatividad territorial |
| Precipitación antecedente | Vista y ausencia de cobertura | Carga editorial o estimación bien rotulada | Estaciones y acumulados observados |
| Alertas recientes/detalle/histórico | Listas y filtros simulados | Publicación, vigencia y versiones | Protocolos del operador local |
| Mapa equivalente a SISAR | Capas y estados simulados | Estado editorial verificado | Integración física, si existe |
| Reportar | Tipo, formulario, revisión y confirmación | API idempotente y evidencia privada | Evaluación de calidad y tiempos de atención |
| Mis reportes | Lista, detalle y cambios | Acceso exclusivo al dueño | Soporte y conservación acordados |
| Aprende con nosotros | Formatos, filtros y visor | Gestión editorial y archivos revisados | Material local y pruebas de comprensión |
| Push/bandeja | Flujo de enlaces y permisos | FCM en dispositivo real | Canales de respaldo y cobertura de campo |
| Riesgos adicionales | Catálogo y opción Otro | Clasificación y derivación operativa | Fuentes específicas para anticiparlos |

## Pruebas necesarias en la implementación

### Experiencia y fidelidad

- Comparar capturas del prototipo con C1–C7 por composición, jerarquía, navegación y tarjetas; registrar cambios de marca y accesibilidad.
- Recorrer Inicio → pronóstico → semanal → volver; Inicio → mapa → detalle; Reportar → cuenta → recuperar borrador → enviar → Mis reportes.
- Tras registro y verificación, llevar al destino esperado. Recuperar credenciales debe funcionar con errores comprensibles.
- Comprobar retorno del sistema y de la UI, teclado abierto, pantallas pequeñas, fuente al 200%, lector de pantalla y uso exterior.
- Ningún botón principal debe quedar oculto por la barra inferior. Estados de riesgo legibles sin depender del color.

### Integridad y permisos

- Doble toque o repetición tras pérdida de red crea un único reporte.
- Ciudadano A no consulta archivos ni reportes de B; un operador no actúa fuera de su ámbito; un ciudadano no publica.
- Rechazo con motivo no se convierte en alerta pública; validar un reporte tampoco lo publica por sí solo.
- Dos ediciones simultáneas producen conflicto de versión controlado. Publicación y outbox se confirman juntos o no se confirma ninguno.
- Archivo inválido, demasiado grande o no finalizado no se publica. URL firmada caducada deja de servir el contenido.

### Datos y comunicación

- Proveedor caído, estación sin datos y lectura de cero se distinguen.
- El resumen meteorológico conserva punto solicitado, grilla retornada, unidad, emisión y período de validez.
- Cancelación/actualización llega aunque exista un envío previo; una versión antigua no reemplaza una nueva.
- Ensayar push con permisos concedidos/denegados, app abierta/cerrada y teléfono sin red. El detalle se recupera al reconectar.
- Prueba en Android de gama baja, restricciones de batería y, para iOS, dispositivo real con APNs. Documentar teléfonos sin servicios de Google antes de definir su soporte.
- Restaurar base y archivos en ambiente de ensayo; medir recuperación. Inyectar fallos en trabajador y revisar reintentos/deduplicación.

### Validación local de inundaciones

- Inventario georreferenciado de fuentes y responsables; series con cobertura temporal y faltantes cuantificados.
- Identificar tramos y áreas de impacto con especialistas; no extrapolar una estación cercana automáticamente.
- Comparar avisos históricos y hechos observados, medir anticipación, falsas alarmas y eventos omitidos.
- Ensayar reglas en modo sombra antes de emitir recomendaciones automáticas. Conservar autor, versión y aprobación de cada regla.
- Validar en campo refugios, accesos, mensajes y canales. El sistema informático no acredita una ruta segura por sí mismo.

## Dependencias y decisiones que habrá que cerrar

| Tema | Se puede avanzar con | Requisito antes del uso operativo |
|---|---|---|
| Autoridad y atención | Roles ficticios internos de prueba | Entidad/operadores reales, atribuciones, horarios y escalamiento |
| Territorio | Puntos y polígonos sintéticos rotulados | Límites, barrios/comunidades y cuencas con fuente y fecha |
| Predicción de inundación | Datos modelados y escenario ilustrativo | Históricos, medidas locales y evaluación técnica |
| Comunicaciones | Bandeja y notificaciones de prueba | Canales, consentimiento y simulacro de difusión |
| Identidad | Cuenta de desarrollo o emulador | Método accesible para población real y responsables administrativos |
| Datos y privacidad | Datos sintéticos | Finalidades, conservación, accesos, borrado y declaración de tienda coherente |
| Infraestructura | Desarrollo local | Presupuesto, proveedor, copias, soporte y monitoreo |
| Paridad no observada | Flujos propios documentados | Recorrido autorizado de referencia si se necesita equivalencia exacta |

## Límites de esta fase

Se verificaron el texto aportado, la ficha y las siete capturas de Play, documentación pública de tecnologías y cuatro consultas de API. No se verificaron mediante ejecución los flujos de la app original, ni una serie hidrológica útil, ni la operación municipal de Guanay. Las limitaciones quedan registradas para que las siguientes tareas las resuelvan sin convertir supuestos en hechos.
