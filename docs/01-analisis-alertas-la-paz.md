# Investigación de ALERTAS LA PAZ

Consulta: 16-12-2026. Objetivo: establecer una referencia verificable para Alertas Guanay.

## Método y grado de certeza

- **Observado:** contenido de Google Play y revisión visual individual de sus siete capturas ampliadas en navegador.
- **Documentado:** descripción del producto o comunicaciones sobre su funcionamiento; no equivale a ejecutar un flujo.
- **Secundario:** documento público alojado fuera del dominio institucional, pendiente de corroborar.
- **Propuesto:** comportamiento diseñado para Guanay, sin atribuirlo a la app original.
- **Pendiente:** no comprobable con el material disponible.

El único adjunto disponible en este chat fue un archivo de texto; no había imágenes locales adicionales. Se revisaron las siete imágenes publicadas en Google Play. No se instaló ni ejecutó el APK; tampoco se accedió a cuentas, al panel municipal o a su backend. Las capturas pueden representar una versión distinta del binario actual. Por tanto, esta es una investigación de referencia y una arquitectura inicial, no una auditoría completa del producto en funcionamiento.

## Ficha pública contrastada

Google Play identifica el producto como **ALERTAS LA PAZ**, de **Gobierno Autónomo Municipal de La Paz**, paquete `com.bits.smat`. La página mostraba 10 k+ descargas y actualización del 7 de julio de 2026, con ajuste de línea gráfica como novedad. En el navegador también se observaron 3,8 estrellas y 29 opiniones; son cifras variables. La ficha declara clima, reportes georreferenciados, notificaciones, información territorial y educación. [Ficha Android](https://play.google.com/store/apps/details?id=com.bits.smat&hl=es_BO).

BITS describe una plataforma web interoperable con la aplicación móvil y gestión centralizada del monitoreo y la comunicación. Esto respalda analizar el producto como un sistema con operación administrativa, además de su interfaz ciudadana. [Proyecto publicado por BITS](https://bits.bo/projects-details.php?id=14).

La comunicación de lanzamiento de noviembre de 2024 describe cinco familias funcionales: pronóstico, reportes, recepción de avisos, estados remotos y educación. Habla de revisión técnica de fotografías y de actualizaciones de pronóstico cada tres horas. Describe invitado como acceso de consulta. Es evidencia histórica, no garantía del comportamiento vigente. [Explicación del lanzamiento](https://panbolnoticias.com/aprenda-a-usar-la-aplicacion-movil-alerta-la-paz/).

## Evolución y evidencia secundaria

Un informe fechado 19-02-2026, alojado en Scribd y presentado como documentación de PATMA, enumera nueve módulos móviles: ingreso, pronóstico, precipitación antecedente, alertas recientes, histórico, SISAR, envío, mis alertas y educación. Describe tres componentes: web interno, web público y móvil. También atribuye Flutter/Dart y GetX al móvil; NestJS/TypeScript, Angular, PostgreSQL/PostGIS y Prisma al sistema web, junto con Firebase para notificaciones.

El mismo documento indica un reporte permitido al invitado, a diferencia del relato de lanzamiento. Esa discrepancia queda sin resolver hasta una prueba de la app o confirmación municipal. No se comprobó la autenticidad institucional del archivo ni que su arquitectura coincida con el binario vigente. Sus referencias a código abierto no acreditan por sí solas disponibilidad de repositorios ni permisos de reutilización. [Informe técnico, secciones 3.2 y 3.3.2](https://es.scribd.com/document/1024649671/InformeTecnico-PATMA-19-02-26-Wil-Rev-V4-Fin).

## Qué enseña cada captura

Las referencias C1–C7 corresponden al orden de Google Play. Los enlaces individuales están en [fuentes](05-fuentes-y-evidencias.md).

| Evidencia | Contenido observado | Interpretación para la réplica |
|---|---|---|
| C1 | Pantalla de presentación: fondo blanco, círculos concéntricos suaves, símbolo central azul con tres puntos y nombre naranja; identificadores institucionales al pie | Inicio de marca breve; identidad propia de Guanay y del operador real |
| C2 | Inicio con encabezado, iconos de menú/información/campana/actualización; resumen meteorológico verde, accesos a alertas recientes y SISAR, sección de envío; barra inferior de cuatro destinos | Panel ciudadano de accesos rápidos, con tarjetas que anticipan el contenido |
| C3 | Pronóstico con pestañas meteorología/precipitación antecedente; tarjeta dorada, localidad y fecha, icono grande, temperatura, humedad, viento, hora de actualización y franjas horarias; acceso semanal | Combinar resumen y detalle temporal con la fuente siempre visible |
| C4 | Pronóstico semanal: selector horizontal de fechas y tarjetas por madrugada, mañana y tarde; iconos y etiqueta de estado; flecha de retorno | Navegación de resumen a detalle sin perder el día seleccionado |
| C5 | Selección de tipos de alerta: categorías hidrometeorológica y geodinámica; lista con icono, nombre, explicación e información; se observan lluvia, tormenta eléctrica, granizo, desborde y ondas pulsantes | Educar al elegir el fenómeno; acceso visible a reportar desde la navegación |
| C6 | Mapa de Sistema de Alerta Remota; selector Normal/Satelital, control de ubicación, trazados territoriales y ríos; leyenda verde/naranja/roja y mensaje sin áreas activadas | Mapa de estados operativos; diferenciar estado reportado, vigencia y falta de conexión |
| C7 | Aprende con nosotros: pestañas de imágenes/videos/documentos, búsqueda, fecha, tarjetas con título, resumen y botón Ver; flecha de retorno | Biblioteca organizada por formato y tema, con lectura rápida |

## Patrón de interacción y jerarquía

La identidad visual observada combina superficies blancas y grises claras, acentos mostaza/dorados y marrones, tarjetas redondeadas, sombras discretas e ilustraciones grandes. Los colores verde, naranja y rojo se usan para estados del mapa. Esta lectura visual es aproximada: no se extrajeron fuentes tipográficas, medidas ni códigos de color del producto.

La navegación inferior se mantiene en las pantallas interiores observadas: **Inicio**, **Enviar alertas**, **Mis alertas**, **Perfil**. El menú superior sugiere rutas adicionales, pero no se observó abierto. Tampoco se comprobó qué hacen los iconos superiores. Las pestañas, fechas y filtros muestran controles disponibles; las capturas no prueban sus respuestas al tocarlos.

El inicio funciona como resumen y entrada a tareas. El pronóstico se profundiza por hora y día. El mapa presenta una situación territorial. La biblioteca convierte protocolos en piezas consultables. Para Guanay conviene mantener esa distribución y hacer más clara la diferencia entre reportar un hecho y leer una comunicación validada.

## Hallazgos de UX que deben orientar Guanay

1. **Estado de riesgo:** el verde visualmente prominente puede interpretarse como seguridad general. Debe tener alcance territorial, fecha, fuente y estado de datos. Si faltan datos, usar un estado neutral.
2. **Contraste y lectura:** los textos pequeños y los acentos claros requieren prueba con sol exterior, escalado de texto y lectores de pantalla. Los estados deben tener texto e iconos, además de color.
3. **Ocupación del contenido:** la barra inferior parece superponerse a elementos del final de la lista en algunas capturas. El prototipo debe reservar espacio y respetar las áreas del sistema.
4. **Modelo mental:** “alerta” puede significar reporte ciudadano o aviso institucional. En los datos serán entidades distintas; la UI explicará cuándo un reporte está pendiente de revisión.
5. **Ubicación:** no obligar a conceder GPS para consultar; al reportar, ofrecer punto manual, precisión y comunidad de referencia.
6. **Registro y retorno:** dos reseñas visibles mencionan problemas de registro/inicio y navegación. Son experiencias individuales, no fallos reproducidos. Se traducen en criterios de aceptación para nuestra app. [Opiniones en Google Play](https://play.google.com/store/apps/details?id=com.bits.smat&hl=es_BO).

## Qué falta para afirmar paridad completa

| Parte no observada | Método de comprobación posterior | Se puede diseñar ahora |
|---|---|---|
| Ingreso, registro y recuperación | Recorrido autorizado en dispositivo con versión registrada | Sí, con identidad propia |
| Formulario final y envío | Reporte de prueba en entorno acordado, nunca una falsa emergencia en producción | Sí, con backend propio de prueba |
| Mis alertas y detalle/estados | Recorrido con reportes de prueba | Sí |
| Bandeja, detalle e histórico | Prueba de navegación y filtros | Sí |
| Menú lateral y Perfil | Inventario en ejecución | Sí, marcándolo como propuesta |
| Precipitación antecedente | Ver pantalla completa y procedencia del dato | Sí, sin inventar medidas |
| Push con app cerrada | Dispositivos, permisos y entorno de ensayo | Sí, con FCM propio |
| Operación técnica y APIs originales | Documentación o convenio institucional | No se necesita para backend propio |

No hay evidencia suficiente para asegurar frecuencia efectiva de actualización, precisión de sensores, cobertura de entrega push, funcionamiento sin conexión o permisos actuales de invitados. Esas propiedades deben medirse y no deducirse del material comercial.
