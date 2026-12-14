---
name: infinity-ao-identidad
description: "Infinity AO es un instrumento oscuro dorado de un único tema, con núcleo local-first y regla de veracidad de estado"
metadata:
  node_type: memory
  type: project
  originSessionId: c013206e-a5cb-4cc9-94f2-d689731b2b52
  modified: 2026-12-14T04:42:09.153Z
---

Infinity AO es una app de instrumento/consola para operar un dispositivo Android como estación de trabajo. Decide, contra el documento maestro del usuario:

- **Una sola identidad visual: obsidiana + oro.** El modo claro del teléfono NO se usa;
  `Uniwind.setTheme('dark')` se fija en el armazón raíz y `useBrand()` lee el tema activo
  de Uniwind (no `useColorScheme`), o los iconos y puntos nativos se desincronizan.
- **Núcleo local-first, sin red ni IA.** 13 módulos oficiales; los que no pueden existir aquí
  (Kali/NetHunter, runtimes) se declaran `runtime`/`missing`/`offline` — nunca se muestra como
  disponible lo que no lo está (regla de veracidad del documento).
- El contador de módulos se calcula SIEMPRE con `MODULES.filter(mod => enabled[mod.id])`,
  nunca con `Object.values(enabled)` (las claves guardadas pueden no coincidir con los 13).
- Estado de un módulo en la interfaz: **"activo" / "apagado"**, no "inactivo" (esa palabra
  contiene "activo" y en la rejilla las dos se leen igual).

**Why:** la elección oscura y la honestidad de estado vienen del propio documento del usuario,
no son preferencias mías; cambiarlas sería otro producto.
**How to apply:** antes de "arreglar" el tema o de prometer un módulo, comprobar esto.
