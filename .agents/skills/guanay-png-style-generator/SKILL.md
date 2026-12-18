---
name: guanay-png-style-generator
description: Generate and review transparent PNG assets for Alertas Guanay, choosing colors that fit each subject and using #0b6623 when semantically appropriate.
metadata:
  version: "1.0"
---

# Generación y revisión de PNG · Alertas Guanay

Usa esta skill cuando se solicite crear o sustituir un PNG para el proyecto. No rediseña CSS ni crea logotipos. No uses activos de Wisebet ni presentes una propuesta como marca o respaldo institucional oficial.

## Perfil inicial

La identidad cromática solicitada por el usuario incluye el verde `#0b6623` como color guía, no como obligación de predominio en todos los iconos. No hay todavía una biblioteca de PNG de Guanay aprobada, por lo que este perfil es una dirección inicial y no un estilo visual validado por referencias históricas. Usa transparencia, lienzo cuadrado y una ilustración clara a tamaños pequeños. Elige el color según el objeto representado y su legibilidad. Haz que el verde predomine solo cuando el concepto lo permita y el usuario no haya indicado una representación más fiel. Por ejemplo, una nube puede llevar contorno negro e interior con degradado blanco-gris sutil, mientras lluvia y agua usan azules. No fuerces el verde en elementos que perderían legibilidad o significado. Evita texto dentro de iconos salvo petición explícita.

1. Lee `references/style-guide.md`, `references/icon-rules.md` y `references/style-profile.json`. Comprueba que el uso sea un icono PNG. Las imágenes de peligro, refugios, rutas, equipo o mapas no deben inventar información local, umbrales, señalización oficial ni ubicaciones.
2. Genera un candidato cuadrado con canal alfa, silueta reconocible, composición centrada y contraste suficiente en fondos claros y oscuros. Si se trata de una adaptación de un activo existente, trabaja solo sobre un archivo del proyecto que el usuario haya señalado o autorizado.
3. Guarda en la ruta solicitada. Valida el archivo desde la raíz del proyecto:

   ```powershell
   $skill = '.agents/skills/guanay-png-style-generator'
   python "$skill/scripts/png_quality.py" validate '<candidato.png>' --category icon --profile "$skill/references/style-profile.json" --report '<tecnico.json>'
   ```

4. Inspecciona el PNG a tamaño original, 64 px y 32 px sobre fondos claros y oscuros. Revisa transparencia, recortes, centrado, artefactos y contraste. La validación técnica no aprueba por sí sola la calidad visual. Registra la revisión visual con el archivo definitivo y corrige cualquier defecto.
5. No declares el estilo como aprobado institucionalmente ni como perfil consolidado. Conserva el PNG y el reporte técnico juntos cuando se solicite evidencia.

## Restricciones del proyecto

- No inventar refugios, rutas seguras, teléfonos, responsables, umbrales ni infraestructura.
- Diferenciar iconografía ilustrativa de datos operativos verificados.
- No incrustar información de riesgo que dependa de actualización en una imagen estática.
- Para logos o marcas, pedir una referencia autorizada. El perfil actual solo cubre iconos.
