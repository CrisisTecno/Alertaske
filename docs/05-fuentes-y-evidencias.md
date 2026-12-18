# Fuentes y registro de evidencias

Fecha de investigación: 16-12-2026. Las páginas, opiniones, cifras y capturas pueden cambiar.

## Material aportado y contexto local

- Archivo original leído: `C:\Users\CrisisTecno\.codex\attachments\8810b3c9-4504-439e-97eb-d8b6f18ac013\pasted-text-1.txt`.
- Copia conservada: [texto-aportado.txt](referencias/texto-aportado.txt). Es contexto del usuario, no una fuente verificada por sí sola.
- El usuario confirmó en el chat: Guanay como municipio de La Paz, prevención de inundaciones y cobertura de otros riesgos o incidentes.
- El directorio estaba vacío, sin código ni repositorio Git. No se encontraron directrices anteriores en el directorio ni `AGENTS.md` en sus ancestros comprobados.

## Evidencia principal del producto

| ID | Fuente | Uso y límite |
|---|---|---|
| P1 | [Google Play: ALERTAS LA PAZ](https://play.google.com/store/apps/details?id=com.bits.smat&hl=es_BO) | Identidad, descripción, fecha, capturas y opiniones visibles. Lectura automatizada más navegador; no ejecución del APK |
| P2 | [BITS: proyecto SMAT](https://bits.bo/projects-details.php?id=14) | Relación entre app y plataforma web; no contrato de API |
| H1 | [PAN Noticias, explicación de lanzamiento, 30-11-2024](https://panbolnoticias.com/aprenda-a-usar-la-aplicacion-movil-alerta-la-paz/) | Descripción histórica de módulos; puede estar desactualizada |
| S1 | [Informe PATMA fechado 19-02-2026 en Scribd](https://es.scribd.com/document/1024649671/InformeTecnico-PATMA-19-02-26-Wil-Rev-V4-Fin) | Evidencia secundaria de evolución y stack; autenticidad institucional y correspondencia con la versión actual pendientes |
| G1 | [Antecedente de inundación en Guanay, La Razón, 02-02-2014](https://hemeroteca.larazon.bo/sociedad/2014/02/02/desborde-de-dos-rios-inunda-la-mitad-de-guanay/) | Contexto histórico; no mapa actual ni umbrales |

## Capturas observadas individualmente

Se abrieron las siete imágenes ampliadas dentro del visor de Google Play y se observaron en pantalla, en el orden de la tienda. Son imágenes estáticas; no se usaron para afirmar comportamiento de controles. No se descargaron ni redistribuyeron sus recursos como activos del proyecto.

| ID | Pantalla | Enlace a imagen publicada |
|---|---|---|
| C1 | Presentación | [Captura 1](https://play-lh.googleusercontent.com/gUwFk8pebUbZZbLzwXsXMmOOgjc8HfnVaxWmja1LE6Y5vZl8eZVyIoCdqpfq1oHkLq5I9v5jm-finlSJNzl58CM=w526-h296) |
| C2 | Inicio | [Captura 2](https://play-lh.googleusercontent.com/rpYUZtbu0IpeHt1szIuWVhsscPtAWuoByVQKL_I_uCeFMTpXxGNGGEC8c9vZbGr2JzWFeH7UT7E5vwe-Utfv=w526-h296) |
| C3 | Pronóstico | [Captura 3](https://play-lh.googleusercontent.com/pHTBaKSsSKfAre9zk2YGTbeMLdhrsPFRbrd0wNhIiGjw-z8Ku-kCdCMDieLg3wlWc_hMxdlR0q3KfPLQrzkD1A=w526-h296) |
| C4 | Pronóstico semanal | [Captura 4](https://play-lh.googleusercontent.com/KqJL9cWnpeJz3Ho-_KDhLXQuiLCcwnQEacZoDENK83CaRFhB3y-cjRuP5CqXlbBCQmKdoxBQh3ZFaS916PdmtQ=w526-h296) |
| C5 | Tipos de amenaza | [Captura 5](https://play-lh.googleusercontent.com/b_UskTy8kg38xLmNUXGcE7EdLVnFfzsVflhweCiB9I4HbGjmSZJXnQIcBloUwlKaNOOY0n8UzCc9lUEKsI1pTzs=w526-h296) |
| C6 | Mapa SISAR | [Captura 6](https://play-lh.googleusercontent.com/UqhiUtI3_ppftbLqymVr3odyXb5HVQeLic4r5qYawEOc8guwzM52Qm4kK01zbhqfre9uoe1mYvMOqpGTsUwe2A=w526-h296) |
| C7 | Aprende con nosotros | [Captura 7](https://play-lh.googleusercontent.com/Cq0IZCsjcXL1mMj2ZBxsfkQiuSswW3WBJ6uKBdNSZkKcXCVFFETNlooZa1I2gBNKRWgsVRgRHh2AHVXoIUeOCV4=w526-h296) |

La consulta textual de la imagen C6 falló, pero se observó correctamente como sexta imagen en el visor del navegador. Los enlaces pueden caducar o cambiar; la tabla de observaciones conserva el significado registrado.

## Documentación técnica consultada

| ID | Fuente | Aplicación a la propuesta |
|---|---|---|
| T1 | [Arquitectura Flutter](https://docs.flutter.dev/resources/architectural-overview) | Plataforma móvil y composición |
| T2 | [NestJS](https://docs.nestjs.com/) | Organización de API modular |
| T3 | [PostGIS ST_Intersects](https://postgis.net/docs/ST_Intersects.html) | Intersecciones territoriales |
| T4 | [Firebase Authentication en Flutter](https://firebase.google.com/docs/auth/flutter/start) | Identidad propuesta |
| T5 | [Verificar tokens de identidad](https://firebase.google.com/docs/auth/admin/verify-id-tokens) | Autenticación del backend propio |
| T6 | [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging) | Canal push |
| T7 | [MapLibre GL Flutter](https://maplibre.org/flutter-maplibre-gl/) | SDK cartográfico propuesto |
| T8 | [Otro SDK: MapLibre Flutter](https://maplibre.org/flutter-maplibre/docs/) | Consultado para evitar confundir paquetes/APIs; no es la selección base |
| D1 | [Open-Meteo Forecast](https://open-meteo.com/en/docs) | Variables meteorológicas |
| D2 | [Open-Meteo planes y condiciones](https://open-meteo.com/en/pricing) | Licencia y límites |
| D3 | [Open-Meteo Flood](https://open-meteo.com/en/docs/flood-api) | Caudales modelados y limitaciones |
| D4 | [SENAMHI WIS2](https://wis.senamhi.gob.bo/) | Descubrimiento de datos; la raíz tuvo lectura textual limitada |
| D5 | [SENAMHI WIS2, colecciones JSON](https://wis.senamhi.gob.bo/oapi/collections?f=json) | Acceso directo comprobado |
| D6 | [SENAMHI INADHI](https://onsc.senamhi.gob.bo/public/public-stations-info-export) | Portal de datos; sin asumir contrato REST estable |
| D7 | [SENAMHI SENA](https://sena.senamhi.gob.bo/) | Catálogo institucional de servicios |
| D8 | [Política de teselas OSM](https://operations.osmfoundation.org/policies/tiles/) | Atribución, caché y límites del servicio estándar |

## Pruebas de acceso y límites

El registro [pruebas-api.json](referencias/pruebas-api.json) conserva las URLs y los resultados resumidos de cuatro solicitudes de solo lectura efectuadas durante esta investigación. Se usaron coordenadas públicas de una localidad, sin enviar ubicaciones personales. Los resultados prueban acceso y forma básica de respuesta en ese momento; no disponibilidad continua, licencia de producción, calidad hidrológica ni SLA.

Consultas que no pudieron corroborarse directamente: página institucional de privacidad enlazada desde Play, enlace App Store y un PDF hidrológico específico de SENAMHI. No se tomó su contenido inaccesible como evidencia confirmada. Tampoco se confirmó disponibilidad actual de iOS. Algunas páginas secundarias enlazan a ella, lo cual no sustituye una ficha accesible o una instalación.

## Resolución de contradicciones del texto aportado

- **Cinco módulos:** mantenerlos como familias históricas; el inventario de diseño se desglosa por pantallas y tareas. La referencia visual contiene más vistas que esas cinco familias.
- **Invitado:** hay descripciones contradictorias; nuestra propuesta decide consulta pública y reporte con cuenta hasta validar una política alternativa.
- **Privacidad:** la ficha declara ausencia de recopilación/compartición; es una declaración del desarrollador y no una auditoría. El nuevo producto debe describir su propio tratamiento de cuentas, fotografías y ubicación.
- **iOS:** el lanzamiento lo menciona, pero no se verificó su disponibilidad actual.
- **Estándares y precisión:** no se validaron afirmaciones de cumplimiento internacional, entrega garantizada ni exactitud local. No se incorporan como propiedades logradas.

## Cómo continuar la investigación sin falsas emergencias

Si se necesita equivalencia exacta de los flujos no capturados, realizar un recorrido en dispositivo con versión y fecha registradas, preferiblemente en un entorno de ensayo o con coordinación del operador. No enviar reportes ficticios a producción. Solicitar manuales o contratos de interoperabilidad solo si se plantea integrar sistemas existentes; la réplica propia puede avanzar sin ellos.
