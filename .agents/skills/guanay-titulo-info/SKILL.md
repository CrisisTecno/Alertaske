---
name: guanay-titulo-info
description: Add a compact information icon and tooltip to a specified Alertas Guanay title, moving its supplied description into the tooltip while keeping styles local to the component.
metadata:
  version: "1.1"
---

# Título info · Alertas Guanay

## Contrato obligatorio de aplicación y cascada

Al invocar esta skill sobre un elemento existente, registra primero una ficha completa de lo que debe sobrevivir (contenido, datos, orden, significado, variantes, acciones, estados, semántica, accesibilidad e interacciones). Después elimina la implementación visual anterior del objetivo —markup de presentación, clases y estilos locales exclusivos, más los estilos inline visuales— y reconstruye el objetivo desde esta skill, reinsertando la ficha. No copies valores visuales heredados, no retengas estructura visual anterior y no superpongas una skin nueva. La invocación autoriza esta destrucción/reconstrucción sin que el usuario tenga que pedirla con otras palabras. Mantén intacto lo que queda fuera del objetivo.

La especificación de esta skill es la fuente canónica de apariencia; sus medidas y propiedades deben ser efectivas, no solo estar escritas en una regla. Elimina reglas antiguas y conflictos de resets/selectores del componente. Carga el CSS local después de estilos globales/genéricos, usa clases únicas y selectores locales de especificidad suficiente, y revisa la cascada para cada propiedad, estado y breakpoint. No confíes solo en el orden de importación ni dejes que estilos inline antiguos, selectores más específicos o CSS heredado sustituyan la skill. Corrige el conflicto en el ámbito local; evita parches globales y `!important` indiscriminado. La skill no está aplicada mientras una regla externa pueda ganar sobre sus valores.
Usa esta skill cuando el usuario indique un título y una descripción que deban presentarse con un icono de información junto al título en Alertas Guanay. Es autónoma: incluye las reglas del patrón y no requiere cargar ni invocar otras skills, buscar un componente fuente o importar estilos de otro módulo. No uses arte Wisebet ni atribuyas respaldo municipal.

## Entrada y contenido

- Identifica el título y la descripción proporcionados por el usuario y localiza el elemento correspondiente en el componente destino.
- Mantén el título visible. Coloca junto a él un botón pequeño con icono de ayuda; muestra la descripción recibida en un tooltip asociado a ese botón.
- Conserva literalmente la descripción y su significado. Si ya estaba visible bajo el título, muévela al tooltip para simplificar el bloque; no dupliques el texto.
- Si el bloque de título ya existe, primero captura el título, descripción literal, jerarquía, semántica, accesibilidad y estados/interacciones que deban conservarse. Después elimina el markup visual y las reglas CSS anteriores propias de ese bloque y reconstruye desde cero la composición de título + ayuda definida aquí, reinsertando el contenido capturado. No superpongas el patrón nuevo sobre las clases o estilos visuales antiguos. Invocar esta skill para un título existente autoriza siempre esta reconstrucción completa; no hace falta que el usuario añada “rehacer”, “borrar” o “desde cero”. Conserva intactos los elementos que queden fuera del bloque objetivo.
- Conserva el resto del contenido, controles, datos e interacciones. Si no se indicó con claridad qué título del destino corresponde, aclara antes de editar.

## Interacción y accesibilidad

- Usa un `<button type="button">` con nombre accesible que identifique la información del título y un icono decorativo. `aria-describedby` debe apuntar al tooltip, que usa `role="tooltip"`.
- Muestra el tooltip al pasar el cursor por el icono o al enfocar el botón con teclado (`:hover` y `:focus-within`). Mantén el contenido del tooltip no interactivo.
- Deja foco visible. No hagas que la descripción dependa únicamente del color o de una interacción inaccesible por teclado.

## Presentación

- Estilo exacto del título: `Poppins`, `15px`, peso `600`, interlineado `1.3`; no dependas del tamaño/estilo predeterminado de `h1`–`h6` ni de herencia accidental. Conserva este mismo valor en escritorio y móvil para que el patrón no cambie según el viewport.
- Coloca un icono circular de ayuda verde (`#0b6623`) junto al título, con botón de `22 × 22px`, sin reducir ni desplazar el texto del título. Usa `5px` de separación horizontal.
- Tooltip: familia `Poppins`, `11px`, peso `500`, interlineado `1.45`, color `#576983`; superficie `#FFFFFF`, borde `1px solid #D5E3D7`, radio `9px`, sombra `0 8px 22px #D5E3D7` y padding `9px 12px`.
- Ancla el tooltip `8px` debajo del icono, con ancho según el contenido y `max-width: min(300px, calc(100vw - 40px))`. Usa opacidad y desplazamiento vertical de `3px` con transición breve de `140ms`.
- En móvil, conserva tamaño y jerarquía del título y reposiciona el tooltip si es necesario para mantenerlo dentro del viewport; no escales el icono ni reduzcas el texto.

## Límites

- Implementa vista y estilos en el ámbito propio del componente destino; no importes CSS de otro módulo ni traslades reglas de presentación a hojas globales.
- Conserva exactamente el título y la descripción, además de los datos, controles e interacciones que queden fuera del bloque objetivo. No cambies el comportamiento ajeno a esta ayuda.
- La skill define únicamente el patrón de título e información; no crea una tarjeta, modal, panel ni un componente compartido salvo petición explícita.
- Secuencia obligatoria en elementos existentes: capturar contenido y comportamiento, retirar la presentación visual anterior del bloque objetivo, y volver a crearlo siguiendo íntegramente esta skill. No preservar markup/CSS antiguos por conveniencia ni limitarse a retocar sus estilos.
