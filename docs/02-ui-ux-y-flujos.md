# UI/UX propuesta para Alertas Guanay

## Inicio actualizado con la captura aportada (17-12-2026)

La ruta `/` abre directamente el inicio ciudadano y reemplaza la portada anterior. La nueva captura aportada por el usuario confirma la composición del encabezado dorado, las etiquetas con icono circular, el resumen meteorológico, las tarjetas de alertas y SISAR y la navegación inferior. La implementación conserva ese orden y usa ilustraciones SVG propias.

Adaptaciones para Guanay: nombre propio, SISAR como **Mapa de riesgos**, **Enviar reporte / Mis reportes**, identificación de demostración y estado meteorológico neutral cuando no hay información vigente. El menú mantiene accesibles comunidad y educación. No se reproduce el estado «Tranquilidad» ni la temperatura de la captura como datos actuales. La selección y el envío continúan en el formulario existente; esta entrega cambia el inicio, no acredita nuevas integraciones operativas.

## Evidencia adicional del flujo Enviar alertas (17-12-2026)

Cinco capturas aportadas por el usuario muestran directamente la lista de riesgos hidrometeorológicos y geodinámicos y las etapas **Ubicación → Datos generales → Archivos**. En la lista, tocar un tipo como Lluvia o Tormenta eléctrica abre la misma etapa de ubicación, conservando el tipo seleccionado en el encabezado. La etapa Ubicación muestra un mapa con selector Normal/Satelital, un marcador, controles de localización y botón Continuar. Datos generales contiene detalles, nombre de contacto y número de contacto. No se aportó captura de la etapa Archivos ni de la confirmación final; sus comportamientos siguen pendientes de observación.

La PWA de Guanay reproduce la estructura de lista, selección y etapas. Sustituye el mapa de La Paz por un mapa base centrado en Guanay y una referencia escrita obligatoria. Los datos de contacto y la carga de archivos aún no se almacenan ni envían en esta demostración; la etapa Archivos explica esa limitación. El envío sigue creando un **reporte ciudadano privado** sujeto a revisión, no una alerta publicada.

Esta especificación conserva la organización observada en C1–C7. Todos los comportamientos descritos a continuación son **requisitos propuestos para Guanay**, no resultados de ejecutar la app original.

## Estructura de navegación

```mermaid
flowchart TD
    A[Presentación Guanay] --> B[Inicio]
    A --> L[Ingresar o continuar como invitado]
    L --> B
    B --> C[Clima y precipitación]
    C --> D[Pronóstico semanal]
    B --> E[Alertas recientes]
    E --> F[Detalle y recomendaciones]
    E --> G[Histórico]
    B --> H[Mapa de riesgos]
    B --> I[Aprende con nosotros]
    N[Barra inferior persistente] --> B
    N --> J[Enviar reporte]
    N --> K[Mis reportes]
    N --> P[Perfil]
    J --> T[Elegir tipo]
    T --> U[Ubicación, descripción y evidencia]
    U --> V[Revisar y enviar]
    V --> K
```

La pantalla de presentación no bloquea una apertura desde notificación. El enlace profundo debe llevar al detalle de la alerta; al volver, se recupera Inicio. La consulta pública no exige registro. Propuesta inicial: registro para enviar y consultar reportes propios; el invitado puede redactar un borrador y conservarlo al ingresar. Una política alternativa de envío invitado exige definir mitigación de abuso y seguimiento.

## Inventario de pantallas

| ID | Pantalla | Elementos y acción principal | Base |
|---|---|---|---|
| UI-01 | Presentación | Marca Guanay, fondo claro; transición breve | C1 |
| UI-02 | Inicio | Comunidad seleccionada, estado con vigencia, clima, últimas alertas, mapa, reportar, educación | C2 |
| UI-03 | Pronóstico | Localidad, fuente, hora, temperatura/humedad/viento, lluvia por intervalos, acceso semanal | C3 |
| UI-04 | Pronóstico semanal | Fechas y franjas del día, lluvia estimada y condiciones | C4 |
| UI-05 | Precipitación antecedente | Período, capa/mapa, acumulado, unidad, procedencia y cobertura | Pestaña C3; detalle propuesto |
| UI-06 | Alertas recientes | Lista por vigencia/zona/tipo; vacío y error diferenciados | Acceso C2; interior propuesto |
| UI-07 | Detalle de alerta | Emisor, severidad, zona, vigencia, instrucciones y actualizaciones | Propuesta |
| UI-08 | Histórico | Rango de fecha, categoría, comunidad y resultados paginados | Propuesta |
| UI-09 | Tipos de riesgo | Categorías, tarjetas explicativas, icono e información ampliada | C5 |
| UI-10 | Formulario de reporte | Tipo, descripción, punto/manual o GPS, comunidad, fecha y foto opcional | Propuesta |
| UI-11 | Confirmación | Resumen, privacidad, Enviar; respuesta con identificador del servidor | Propuesta |
| UI-12 | Mis reportes | Lista y estado, detalle, historial de cambios y observación del operador | Destino inferior observado; detalle propuesto |
| UI-13 | Mapa de riesgos | Normal; satélite si contratado; leyenda, capas, ubicación, áreas y detalle | C6 adaptada |
| UI-14 | Aprende con nosotros | Imágenes/videos/documentos, búsqueda, fecha, tarjetas y Ver | C7 |
| UI-15 | Visor educativo | Lectura, reproducción bajo demanda y descarga explícita si permitida | Propuesta |
| UI-16 | Ingreso/registro/recuperación | Formulario simple, verificación y recuperación; conservar navegación/borrador | Propuesta |
| UI-17 | Perfil y preferencias | Datos mínimos, comunidades seguidas, notificaciones, privacidad y cuenta | Destino inferior observado; detalle propuesto |
| UI-18 | Bandeja | Avisos recibidos, no leídos, vigencia; enlace a detalle | Campana observada; comportamiento propuesto |
| UI-19 | Menú e información | Educación, histórico, ayuda, procedencia de datos y versión | Icono observado; contenido propuesto |

Etiquetas inferiores de referencia: Inicio / Enviar alertas / Mis alertas / Perfil. Para Guanay se recomienda **Inicio / Reportar / Mis reportes / Perfil** para reducir la ambigüedad entre información recibida y hechos enviados. Es una adaptación deliberada; el prototipo debe permitir compararla con los rótulos originales.

## Composición y sistema visual

- Mantener encabezado compacto, fondo claro, tarjetas de bordes redondeados y jerarquía por bloques.
- Preparar un tema inicial inspirado en el dorado/marrón observado, con marca Guanay; la paleta final requiere contraste comprobado.
- Usar tokens semánticos (`surface`, `text`, `primary`, `warning`, `danger`, `unknown`) y componentes compartidos. Los valores gráficos son nuestros; no afirmar equivalencia de píxeles sin medición.
- Espaciado base propuesto de 8 unidades lógicas, márgenes de 16, objetivos táctiles mínimos de 48; texto principal de 16 y escalado hasta 200% sin perder acciones.
- Titulares de sección con icono y acceso a ayuda; evitar que una ilustración desplace instrucciones urgentes.
- Reservar espacio inferior para la barra de navegación y controles del sistema. Formularios deben poder desplazarse con el teclado abierto.
- No ubicar controles principales encima de la atribución cartográfica.

## Flujos críticos

### Consultar y actuar ante un aviso

1. Inicio muestra comunidad, fuente y última sincronización.
2. Alertas recientes abre la lista; seleccionar una abre zona, vigencia e instrucciones.
3. Ver en mapa centra el área afectada. Si la alerta fue actualizada o cancelada, mostrar la versión vigente y su historial.
4. En desconexión se permite leer lo almacenado con advertencia de antigüedad, sin llamarlo estado actual.

### Reportar un incidente

1. Elegir categoría, con explicaciones breves y opción Otro incidente.
2. Completar descripción y ubicación. GPS solo durante la acción; permitir punto manual y referencia comunitaria.
3. Adjuntar foto si es posible; no bloquear el reporte por una falla de cámara. Comprimir antes de subir, conservando metadatos útiles de captura de manera privada.
4. Revisar el resumen. Si no hay cuenta, ingresar conservando el borrador.
5. Con conexión: enviar usando un identificador estable. Mostrar “Recibido” solamente tras confirmación del servidor. Sin conexión: “Guardado en este dispositivo; pendiente de envío”.
6. Consultar identificador y estado en Mis reportes. Mostrar motivo de rechazo o solicitud de información sin exponer al operador ni datos personales innecesarios.

### Revisar y publicar

1. El operador ve la cola y contrasta ubicación, fotografía, duplicados y otras fuentes.
2. Puede pedir información, rechazar con motivo o validar el hecho. Validar no obliga a publicarlo.
3. Un publicador autorizado redacta una alerta con área, severidad, vigencia e instrucciones; puede relacionar varios reportes con el mismo incidente.
4. Al publicar se registra versión, actor y evento de distribución. Cancelar o actualizar produce un evento nuevo que reemplaza al anterior en la UI.

### Consultar el mapa

Las capas incluyen avisos publicados, zonas, ríos, observaciones y cierres verificados. Cada elemento identifica su procedencia y hora. La capa de estados remotos solo aparece como operativa cuando un conector real la alimenta; en demostración se rotula **Simulación**. No ofrecer “ruta segura” calculada automáticamente sin evaluación de campo.

## Estados obligatorios por componente

| Componente | Estados a diseñar |
|---|---|
| Todos los listados | Cargando, contenido, sin resultados, error y sin conexión |
| Clima/mediciones | Vigente, desactualizado, sin cobertura, proveedor caído y calidad dudosa |
| Alertas | Activa, actualizada, expirada y cancelada; ninguna vigente con datos disponibles |
| Reporte | Borrador local, pendiente de enviar, envío en curso, recibido, en revisión, validado, rechazado y cerrado |
| Evidencia | Preparando, subiendo, fallida y aceptada; el formulario permanece recuperable |
| Mapa | Cargando, sin red, capa fallida, sin geometrías y posición no concedida |
| Notificaciones | Permiso pendiente, concedido, denegado, token inválido y bandeja consultable |
| Registro | Validación local, creando, verificación pendiente, error y sesión activa |

## Adaptaciones imprescindibles para Guanay

La selección territorial debe incluir comunidades y barrios, no solo el nombre de la capital municipal. El pronóstico se puede ofrecer inicialmente para puntos representativos, sin confundirlos con cobertura de todo el municipio. La prevención de inundaciones exige considerar información aguas arriba y zonas afectables, además del punto donde está el teléfono.

Mostrar instrucciones breves acordadas con el operador local. Ofrecer un directorio de atención verificado cuando exista. No mostrar teléfonos ficticios ni asumir que el municipio recibe reportes las 24 horas. Los horarios y tiempos de atención serán visibles una vez acordados.

En el primer prototipo, todos los avisos, ubicaciones de riesgo, refugios y cierres ficticios deben identificarse como datos de demostración. El fondo cartográfico real no transforma un polígono de ejemplo en un mapa de riesgo validado.
