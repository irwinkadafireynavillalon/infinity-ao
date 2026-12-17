---
name: terminal-local
description: El Terminal local guarda su scrollback en el store persistido y se abre desde el Orquestador
metadata:
  node_type: memory
  type: project
  originSessionId: c013206e-a5cb-4cc9-94f2-d689731b2b52
  modified: 2026-12-14T10:48:46.444Z
---

El Terminal de Infinity AO es un intérprete LOCAL, no un shell del sistema. Su scrollback y su
historial de comandos viven en `core-store` (`terminalLines`, `terminalHistory`, tope de 400
líneas), no en estado de componente: por eso la sesión sobrevive a salir de la pantalla y a
cerrar la app. El store lleva un `merge` que rellena esos campos cuando la sesión guardada es de
una build anterior.

Se entra por tres sitios: el botón redondo con glifo de terminal junto al compositor del
Orquestador, la acción de una ficha de módulo, y Sistema. `queueCommand`/`takeCommand` ejecutan
un comando pendiente al abrir.

Los comandos resuelven un módulo por id, por número del documento ("2", "02") o por trozo del
nombre; esa resolución es compartida por `modulo`, `activar`, `desactivar` y `alternar`.

**Why:** el documento maestro prohíbe duplicar operaciones: «activar terminal» en el orquestador
y «activar terminal» en la consola son la misma escritura del store.
**How to apply:** al añadir un comando, escríbelo contra el store y añade su línea a «ayuda»; no
lo resuelvas con estado local ni con una segunda fuente de verdad.
