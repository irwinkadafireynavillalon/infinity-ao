---
name: safe-area-wiring
description: En este proyecto los utilitarios pt-safe/pb-safe necesitan SafeAreaListener + Uniwind.updateInsets en el armazón raíz
metadata:
  node_type: memory
  type: project
  originSessionId: c013206e-a5cb-4cc9-94f2-d689731b2b52
  modified: 2026-12-14T04:42:11.644Z
---

Uniwind Free no conoce los márgenes del sistema por su cuenta: las clases `pt-safe-*` /
`pb-safe-*` se quedan en CERO hasta que algo llame a `Uniwind.updateInsets(insets)`. En este
proyecto eso se cablea en `src/app/_layout.tsx` con un `SafeAreaListener` dentro del
`SafeAreaProvider` que expo-router ya monta.

`src/components/status-bar-scrim.tsx` usa `useSafeAreaInsets` — es cromo del armazón, no una
pantalla, así que la regla que prohíbe ese hook dentro de las pantallas sigue en pie.

**Why:** sin ese cableado las pantallas se desplazaban por debajo del reloj y parecía un bug de
padding (se diagnosticó como tal una vez).
**How to apply:** si el contenido vuelve a meterse bajo la barra de estado, revisar primero ese
cableado y no añadir SafeAreaView a las pantallas.
