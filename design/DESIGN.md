# Infinity AO — plan de diseño

## La base

**Sujeto.** El orquestador central de una plataforma técnica de IA: una consola desde la que
se pide una operación y el sistema decide qué motor, módulo o herramienta la resuelve. Viene
del ecosistema KDF LuX que el documento maestro especifica: 13 módulos, un núcleo, una
terminal local, un registro de auditoría y una regla dura — nunca presentar como disponible lo
que no está instalado.

**Quién lo usa.** KADAFI y quien opera un dispositivo Android como estación de trabajo: gente
que sabe lo que es un módulo, una traza y un registro. Está de pie, con una mano, a menudo en
un entorno oscuro, leyendo datos densos. No necesita que se le explique; necesita que el panel
sea legible y que cada control haga algo real.

**Acción central.** Escribir o tocar una operación y verla **enrutarse**: la entrada se analiza,
se elige un motor, se ejecuta y vuelve un resultado verificable. Es el bucle que se repite.

**Momento de uso.** Una consulta rápida entre dos tareas, y también una sesión larga de
diagnóstico. Por eso: alto contraste, densidad media-alta, monocromo con oro para lo que
importa, monoespaciada para todo lo que es dato.

## Tres direcciones

1. **Consola de instrumento** — negro obsidiana, oro como única luz, paneles con borde de
   hilo, tipografía monoespaciada en datos y trazas; la interfaz se lee como el panel de un
   equipo, no como una app. *El oro es señal, no decoración: solo lo activo, lo elegido y lo
   que acaba de ocurrir lo llevan.*
2. **Terminal editorial** — casi todo monoespaciado sobre negro puro, sin tarjetas, líneas de
   texto y reglas horizontales; más cercana a un TUI que a una app táctil.
3. **Panel industrial claro** — gris de acero, ámbar de seguridad, alta densidad de datos,
   pensada para luz de día y guantes.

**Elijo la 1.** La 2 pierde porque en un móvil táctil una TUI sin superficies de toque deja la
navegación ambigua y los objetivos por debajo de 44 pt. La 3 pierde porque la identidad del
documento es explícitamente oscura y dorada: el claro sería otro producto. La 1 conserva la
autoridad técnica de la 2 y la legibilidad táctil de la 3, y da al oro un trabajo concreto
(estado y confirmación) en vez de usarlo como adorno.

## Paleta

| Nombre | Hex | Token | Trabajo |
| --- | --- | --- | --- |
| Obsidiana | `#0A0710` | `background` | el fondo del instrumento |
| Grafito | `#171320` | `surface` | un panel sobre el fondo |
| Grafito alto | `#221C2E` | `surface-secondary` | un panel dentro de un panel |
| Oro KDF | `#D9B45C` | `accent` | lo activo, lo elegido, lo que acaba de ocurrir |
| Tinta de oro | `#12100A` | `accent-foreground` | texto sobre oro |
| Violeta Alpha | `#8C5CF0` | `violet` (custom) | solo ALPHA Ω y lo que depende de ella |
| Verde núcleo | `#42D68F` | `success` | operativo, verificado |
| Ámbar aviso | `#E0A33C` | `warning` | requisito pendiente |
| Hueso | `#F3EFE6` | `foreground` | texto principal, blanco cálido, nunca azulado |
| Ceniza | `#9C93AC` | `muted` | metadatos |

Modo claro diseñado, no invertido: **"sala de control a mediodía"** — fondo hueso frío
`#F4F1EA`, paneles blancos con borde de bronce, tinta `#141019`, oro oscurecido a bronce
`#8A6A1E` para que siga teniendo contraste sobre blanco. El oro nunca se aclara en claro: se
oscurece.

## Voz tipográfica

- **SF Pro** para todo lo que se lee (cuerpo, títulos, botones).
- **SF Pro Display / pesos altos con tracking amplio en versalitas** para los rótulos de
  cabecera del instrumento (`ORQUESTADOR CENTRAL · KDF LUX`): es lo que da el aire de placa
  metálica sin cargar una fuente.
- **SF Mono** obligatoria para: rutas de módulo, trazas de enrutamiento, salida de terminal,
  identificadores, versiones y cualquier cifra que se compare en columna. La monoespaciada es
  la voz técnica de la app; el contraste entre las dos familias es la identidad tipográfica.
- Cifras grandes con `tabular-nums` donde se comparan (memoria, eventos, módulos activos).

## Imaginería

Este es un instrumento, no un catálogo: **no lleva fotografía**. Los sujetos del documento
(runtimes, motores, paquetes, Kali) no se pueden fotografiar honestamente en este dispositivo
y el propio documento prohíbe sustituir recursos reales por imágenes inventadas. En su lugar:

- **El emblema**: un infinito geométrico de dos anillos entrelazados, dibujado en SVG, en oro,
  con un trazo interior más tenue. Aparece pequeño en la cabecera del Orquestador y grande una
  sola vez, como marca.
- **Iconografía**: SF Symbols para todo lo demás (iOS) e Ionicons como equivalente Android,
  escogidos por lo que la cosa *es* (`cpu`, `terminal`, `shield.lefthalf.filled`, `folder`,
  `globe`, `bolt`), nunca genéricos.
- **Textura**: una retícula de puntos apenas visible y un resplandor radial muy tenue detrás
  de la cabecera, ambos derivados de las láminas — sin imágenes, solo geometría y gradiente.

## El armazón

```
┌────────────────────────────────────────────┐
│  ∞  INFINITY AO            ● núcleo activo │  ← cabecera de instrumento
│     ORQUESTADOR CENTRAL · KDF LUX          │
│  ────────────────────────────────────────  │  ← hilo de oro 1px
│                                            │
│            (contenido que se desplaza      │
│             bajo la barra de pestañas)     │
│                                            │
│ ┌────────────────────────────────────────┐ │
│ │  entrada / acción principal            │ │  ← anclado, sobre la barra
│ └────────────────────────────────────────┘ │
├────────────────────────────────────────────┤
│   ∞ Orquestador   ▦ Módulos   ◉ Sistema    │  ← barra nativa, tinte oro
└────────────────────────────────────────────┘
```

La cabecera es la misma en las tres pestañas (emblema, nombre, rótulo de la sección, fila de
estado real: núcleo, módulos activos, red). El contenido se desplaza por debajo de la barra
nativa; ninguna acción queda tapada.

## Pantallas

### Orquestador (pestaña 1) — dibujada dos veces

**A. Consola con cabecera de estado y sugerencias**

```
┌────────────────────────────────────────────┐
│  ∞  INFINITY AO              ● activo      │
│     ORQUESTADOR CENTRAL · KDF LUX          │
│  ────────────────────────────────────────  │
│  núcleo 4.2 · 7/13 módulos · local-first   │
│                                            │
│  ┌ resultado ──────────────────────────┐   │
│  │ ENTRADA → ANÁLISIS → MOTOR → …      │   │
│  │ ▸ Núcleo local        ● validado    │   │
│  │                                     │   │
│  │ 7 de 13 módulos activos             │   │
│  │ Chatbot IA · Studio · Terminal …    │   │
│  │ ┌ abrir módulos ┐ ┌ repetir ┐       │   │
│  └─────────────────────────────────────┘   │
│                                            │
│  ┌────────────────────────────────────┐    │
│  │ Plantea una operación…         (↗) │    │
│  └────────────────────────────────────┘    │
│  [estado] [módulos] [terminal] [seguridad] │
└────────────────────────────────────────────┘
```

**B. Panel de instrumento a pantalla completa con la traza como protagonista** — la traza de
seis etapas ocupa el centro, grande, y el resultado se despliega debajo.

**Me quedo con A.** B convierte el instrumento en un espectáculo de un solo uso: en la segunda
petición la traza ya no es noticia y la pantalla queda medio vacía. A mantiene el hilo de
conversación, que es lo que se consulta, y deja que la traza sea lo que es — evidencia adjunta
al resultado, plegada pero siempre presente.

La primera pantalla abre en la tesis: la consola, con la cabecera de estado del núcleo ya
llena y, si no hay historial, tres operaciones reales pulsables en vez de un saludo.

### Detalle de módulo (empujada)

```
┌────────────────────────────────────────────┐
│ ‹                                          │
│  07                                        │
│  TERMINAL UNIVERSAL LOCAL      [● activo]  │
│  EJECUCIÓN · LOCAL-FIRST                   │
│  ────────────────────────────────────────  │
│  Capacidades                               │
│  · Intérprete de comandos en dispositivo   │
│  · Historial de sesión persistente         │
│  Requisitos                                │
│  ✓ Runtime incluido                        │
│  ✓ Sin conexión                            │
│  Operación                                 │
│  ┌ Abrir terminal ─────────────────────┐   │
│  Actividad reciente                        │
│  · 12:30 ejecutado «status»        info    │
└────────────────────────────────────────────┘
```

### Módulos (pestaña 2)

```
┌────────────────────────────────────────────┐
│  ∞  INFINITY AO              ● activo      │
│     MÓDULOS · 13 OFICIALES                 │
│  ────────────────────────────────────────  │
│  7 de 13 activos                           │
│  [ Todos | Activos | Atención ]            │
│                                            │
│  ┌──────────────┐ ┌──────────────┐         │
│  │ ∞ 01         │ │ ✦ 02         │         │
│  │ Chatbot IA   │ │ Studio       │         │
│  │ ● activo     │ │ ● activo     │         │
│  └──────────────┘ └──────────────┘         │
│  ┌──────────────┐ ┌──────────────┐         │
│  │ >_ 07        │ │ ⛨ 09         │         │
│  │ Terminal     │ │ Seguridad    │         │
│  │ ● activo     │ │ ◐ requiere   │         │
│  └──────────────┘ └──────────────┘         │
└────────────────────────────────────────────┘
```

Rejilla de dos columnas, no una lista: trece fichas cortas se comparan mejor en rejilla y el
número de módulo en monoespaciada da el orden del documento sin numerar como pasos.

### Sistema (pestaña 3)

```
┌────────────────────────────────────────────┐
│  ∞  INFINITY AO              ● activo      │
│     SISTEMA · NÚCLEO 4.2                   │
│  ────────────────────────────────────────  │
│  ┌──────────────────────────────────────┐  │
│  │  NÚCLEO                              │  │
│  │  7/13     ·    24      ·   1.4 MB    │  │
│  │  módulos      eventos    memoria     │  │
│  └──────────────────────────────────────┘  │
│  Dispositivo                               │
│  · SAMSUNG SM-S928B     · Android 14       │
│  · 11.2 GB de memoria   · WiFi             │
│  Diagnóstico                               │
│  ┌ Ejecutar diagnóstico completo ┐         │
│  Auditoría                                 │
│  · 12:31 módulo activado   ok              │
│  · 12:30 operación         info            │
└────────────────────────────────────────────┘
```

### Terminal (empujada)

```
┌────────────────────────────────────────────┐
│ ‹  TERMINAL                        ● local │
│  ────────────────────────────────────────  │
│  kdf@infinity:~$ status                    │
│  [INFO] Sistema: activo                    │
│  [INFO] Módulos: 7/13                      │
│  [INFO] Memoria: 1.4 MB                    │
│  kdf@infinity:~$ █                         │
│  ────────────────────────────────────────  │
│  [status] [modulos] [ayuda] [clear]        │
└────────────────────────────────────────────┘
```

## El momento memorable

**«El sello del orquestador».** Al enviar una operación: la fila de entrada se contrae, la
traza de seis etapas se dibuja de izquierda a derecha — cada etapa aparece al resolverse, no
todas a la vez — y al llegar a la etapa final el **motor elegido se sella**: un destello de oro
recorre el borde del panel, el nombre del motor entra en monoespaciada con un golpe seco y suena
un haptic de éxito. Después el cuerpo del resultado se despliega debajo.

Se dispara con cualquier operación enviada desde el Orquestador (cada una tarda ~600–900 ms
reales según su trabajo). Nunca se repite solo.

**Celebración única:** al ejecutar el primer diagnóstico completo con todos los módulos
revisados, el panel de Sistema sella el informe con el mismo destello dorado una sola vez
(se recuerda en el estado persistido).

## Qué lo hace inconfundible

Un instrumento en oro y obsidiana donde el oro solo aparece cuando algo acaba de ocurrir o está
activo, y donde cada cifra y cada ruta vienen en monoespaciada — no se puede confundir con una
app de chat ni con un panel de ajustes, porque la evidencia del enrutamiento está siempre a la
vista.
