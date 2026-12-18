# Directrices del producto: Alertas Guanay

> Actualización de implementación: la entrega vigente es una PWA de demostración local con API y PostgreSQL/PostGIS. La [ADR de adaptación](docs/07-adr-pwa.md) sustituye la propuesta móvil previa; [alcance](docs/08-entrega-pwa.md) y [validación](docs/09-validacion-pwa.md) distinguen lo implementado de lo pendiente. No hay piloto operativo ni despliegue público.

Fecha: 16 de diciembre de 2026. Nombre de trabajo: **Alertas Guanay**; marca final pendiente.

## Mandato del usuario

Replicar la aplicación ALERTAS LA PAZ en funciones y organización visual, adaptándola al municipio de Guanay. Entender la referencia antes de programar: opciones, UI/UX, integraciones, APIs, viabilidad y tecnologías. El usuario precisó que debemos prever inundaciones y contemplar todo tipo de riesgos o incidentes.

## Resultado buscado

Una persona de Guanay debe poder consultar información vigente de su zona, recibir avisos, entender qué hacer y reportar un incidente con ubicación y evidencia. Un equipo operador debe poder contrastar los reportes, mantener el mapa operativo, emitir comunicaciones y seguir la atención. La predicción local de inundaciones es una capacidad a desarrollar y validar con datos; no una propiedad automática de la aplicación móvil.

## Alcance y prioridades

| Prioridad | Capacidad | Decisión |
|---|---|---|
| P0 | App ciudadana similar a la referencia | Inicio por tarjetas; clima; alertas; mapa; reportar; mis reportes; perfil; educación |
| P0 | Operación de Guanay | Panel con revisión, publicación, versiones, cierres y auditoría |
| P0 | Inundación y crecida | Alertas por zonas/cuencas, lluvia y observaciones locales; revisión técnica |
| P0 | Conexión intermitente | Caché con fecha, borradores y sincronización idempotente |
| P1 | Otros riesgos e incidentes | Catálogo administrable, formularios simples y responsables por categoría |
| P1 | Precipitación antecedente | Incorporar datos con procedencia y cobertura; diferenciar medición de estimación |
| P1 | Cobertura sin smartphone | Preparar mensajes para difusión por canales operativos acordados |
| P2 | Sensores y modelos hidrológicos | Conectores, control de calidad y calibración con especialistas |
| P2 | Sirenas/barreras | Solo si existen infraestructura, autoridad operadora y protocolo de seguridad |

Categorías iniciales propuestas: inundación, desborde/crecida, lluvia intensa, tormenta eléctrica, deslizamiento/derrumbe, corte de vía o puente, incendio, incidente ambiental y otro incidente. Todas requieren confirmación operativa y textos adecuados a Guanay. Las categorías adicionales pueden recibir reportes desde el MVP; su monitoreo predictivo depende de fuentes específicas.

## Fidelidad y adaptación

- Conservar la estructura reconocible: barra superior, tarjetas temáticas, navegación inferior de cuatro destinos y contenido educativo.
- Reproducir las siete pantallas observadas como referencia de composición; completar otras pantallas mediante propuestas identificadas.
- Adaptar topónimos, capas de mapa, riesgos, material educativo, emisores y contenidos a Guanay.
- Mejorar contraste, texto, retorno, confirmación de registro y estados de conexión donde la referencia muestra riesgos de uso.
- Conservar el mapa de estados operativos equivalente a SISAR, pero llamarlo **Mapa de riesgos** mientras no exista un sistema remoto local. Mostrar **Sin sistema integrado** cuando corresponda.
- No convertir una lectura de lluvia o un reporte sin revisar en una orden de evacuación automática.

## Tecnología de partida

Propuesta arquitectónica para orientar el prototipo: Flutter/Dart en móvil, NestJS/TypeScript como monolito modular con proceso trabajador, PostgreSQL/PostGIS, panel React/TypeScript, almacenamiento compatible S3, Firebase Authentication y FCM, mapas MapLibre con proveedor de cartografía autorizado. No hay evidencia de conocimientos previos del equipo ni de infraestructura municipal disponible; validar estas condiciones durante el primer incremento.

Las decisiones técnicas completas y alternativas están en [arquitectura](docs/03-arquitectura-guanay.md). La elección no depende de acceder al backend de la aplicación original.

## Condiciones pendientes

| Pregunta | Supuesto para avanzar | Qué depende de la respuesta |
|---|---|---|
| ¿Quién revisa y emite avisos en Guanay? | Roles propuestos de operador y publicador, sin atribuirlos a una entidad real | Operación pública y tiempos de respuesta |
| ¿Hay estaciones, reglas limnimétricas y series históricas disponibles? | Ninguna integración local confirmada | Predicción y umbrales de crecida |
| ¿Qué barrios/comunidades y cuencas cubrimos? | Modelo territorial configurable; sin polígonos inventados | Segmentación y mapas de riesgo |
| ¿Existen refugios y rutas aprobadas? | Catálogo vacío hasta verificación | Instrucciones específicas de evacuación |
| ¿Conectividad y teléfonos de los usuarios? | Android primero y baja conectividad como requisito de diseño | Pruebas en campo e iOS |
| ¿Presupuesto, alojamiento y tratamiento de datos? | Prototipo sin cuentas de pago ni despliegue público | Contratación e infraestructura de producción |

Estas preguntas no bloquean el diseño ni un prototipo con datos de demostración. Sí limitan afirmar capacidad predictiva, cobertura institucional o funcionamiento operativo real.

## Entregable actual y siguiente

La fase actual entrega directrices, análisis de las siete capturas, flujos, arquitectura, matriz de APIs y plan de validación. La siguiente fase construye un prototipo navegable de Guanay; luego una integración vertical completa de reporte → revisión → publicación → notificación. El despliegue operativo requiere responsables, datos y simulacro local.
