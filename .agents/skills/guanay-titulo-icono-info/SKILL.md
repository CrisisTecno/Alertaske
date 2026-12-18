---
name: guanay-titulo-icono-info
description: Create or rebuild a Guanay project title heading with a contextual PNG and an accessible information tooltip, using the fixed title-level specification and local styles.
metadata:
  version: "2.0"
---

# Título con icono contextual e información · Alertas Guanay

Use for a title-level heading composed of a contextual image, visible title, and information control in Alertas Guanay. This skill is self-contained: do not derive its appearance from another screen, component, module, reference image, imported stylesheet, or global design token. Use only Guanay-owned assets. Do not reuse Wisebet artwork or imply municipal endorsement.

## Existing element contract

Before changing an existing heading, record the exact title and description, heading level, image and alternative text, accessible name, tooltip behavior, IDs, optional trailing slots, and any behavior that must survive. Remove the target heading's old presentation markup, exclusive classes/selectors, CSS rules, and visual inline styles. Rebuild it with this specification and restore the recorded content and behavior. Keep everything outside the target heading unchanged. Preserve an existing context-specific PNG when it is already approved and the request retains it; create a new one only when no suitable approved image exists. Any new PNG must pass the project's Guanay PNG review before integration.

## Content and order

- Keep the supplied title visible and unchanged. Keep the supplied description unchanged in the tooltip; do not repeat it below the title.
- If no description is supplied, derive concise help only from visible local content. Do not invent rules or outcomes. If local content cannot support a reliable description, keep the title and ask for tooltip wording before inventing it.
- Use one flexible row in this order: decorative contextual PNG, semantic heading, information button. Existing accessory slots remain after the button.
- The PNG is decorative when its meaning is already expressed by the title: use `alt=""` and `aria-hidden="true"`. If it conveys additional meaning, use a concise alternative text.

## Fixed visual specification

- Row: `display:flex`, `align-items:center`, `flex-wrap:wrap`, `gap:9px`, `min-height:42px`, `padding-block:0`.
- PNG: `width:42px; height:42px; flex:none; object-fit:contain` at every viewport. Do not shrink it on mobile.
- Title: Poppins, `20px`, weight `700`, line-height `1.25`, letter-spacing `0`, color `#061844`, margin `0`. Declare every property on the local title selector. Do not rely on browser defaults or inheritance.
- Heading and information control do not shrink. Allow wrapping when necessary without reducing the title's size or image box.
- Align the visible PNG art within its 42px box. Inspect its alpha bounds including shadow. If the transparent top and bottom margins differ, compute `offsetY = (bottomMargin - topMargin) / 2` at 42px scale and apply that offset only to the image. Verify the residual visual difference is at most `0.5px`; never move the title or row to compensate for PNG padding.
- At narrow widths, keep all the same dimensions and typography. Let the row wrap; preserve the 9px gap and center each item on its own line.

## Information control and tooltip

- Control box: `23 × 23px`, `flex:none`, centered with grid, padding `0`, no border, circular radius, transparent background, color `#0b6623`. Use a `16 × 16px` line icon such as Lucide `CircleHelp`.
- Hover background: `#e8f2ea`. Keyboard focus: visible `2px solid #79a982` outline with `2px` offset. Do not scale the control on hover or focus; its effective box stays 23px.
- Tooltip: position it `12px` below the control and align its right edge to the control. Use `box-sizing:border-box`, `width:min(300px, calc(100vw - 32px))`, `z-index:10`, padding `11px 13px`, white background, `1px solid #d5e3d7` border, `9px` radius, and shadow `0 8px 24px rgb(11 102 35 / 14%)`.
- Tooltip text: Poppins, `12px`, weight `400`, line-height `1.45`, color `#1B3154`. Initially hide it with `opacity:0` and `visibility:hidden`; reveal it on group `:hover` and `:focus-within`, ending at `opacity:1`, `visibility:visible`, and `translateY(0)`. Use `150ms ease` for opacity and transform. Disable the transition under `prefers-reduced-motion:reduce`.
- On narrow screens, keep the tooltip within the viewport. It may align to the right edge of the full heading row when aligning to the control would push it off-screen; retain the 12px vertical offset.

## Semantics and local implementation

- Keep the appropriate heading level and one accessible title. Use `<button type="button">` with accessible name `Información sobre [título]` and an icon marked `aria-hidden="true"`.
- Link the button to the tooltip with `aria-describedby`; the tooltip has a unique ID and `role="tooltip"`. Generate IDs with the framework's unique-ID facility when instances can repeat.
- Keep tooltip content non-interactive. It must be available on pointer hover and keyboard focus.
- Implement styles in the target component's local stylesheet. Use uniquely scoped selectors; do not add presentation rules to global CSS, import styles from another module, or depend on global visual variables.
- Check the cascade for title, image, button, tooltip, focus/hover, reduced motion, and narrow layouts. Remove conflicting old target rules rather than covering them with broad `!important`. Confirm the PNG approval report before integrating any new image.
