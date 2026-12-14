---
name: arranque-y-permisos
description: La placa de arranque se muestra una sola vez y la auditoría de permisos vive en una ruta propia
metadata:
  node_type: memory
  type: project
  originSessionId: c013206e-a5cb-4cc9-94f2-d689731b2b52
  modified: 2026-12-14T22:28:44.178Z
---

La placa de arranque (emblema de `assets/brand/emblem.png`, wordmark y Centro de Auditoría de
Permisos) no es una ruta: `src/app/_layout.tsx` decide entre `<BootScreen />` y el `<Stack />`
según `booted` del store. Se hace así porque la barra de pestañas es nativa y una capa JS no la
puede tapar; por eso la pila ni se monta mientras la placa está visible. `booted` se persiste, así
que la placa aparece una vez por instalación; `booted` viaja en `partialize` y en el `merge`.

La auditoría vive en `src/features/core/permissions.ts` (los 10 permisos del documento, con estado
honesto) y se dibuja con `PermissionAudit`, compartido por la placa y la ruta `/permisos`, que se
abre desde Sistema · Permisos Android. Así la lista nunca se contradice entre los dos sitios.

**Why:** el documento pide que el centro de auditoría se despliegue al terminar el arranque y pueda
abrirse después en cualquier momento.
**How to apply:** si añades un permiso al documento, edítalo en `permissions.ts` una sola vez y las
dos pantallas lo heredan; no dupliques la lista en la placa.
