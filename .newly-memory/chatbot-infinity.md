---
name: chatbot-infinity
description: "Cómo funciona el Chatbot IA (conversaciones, ruta del modelo, respaldo local) y el estado de créditos de Newly AI"
metadata:
  node_type: memory
  type: project
  originSessionId: c013206e-a5cb-4cc9-94f2-d689731b2b52
  modified: 2026-12-16T09:26:58.077Z
---

El Chatbot IA (pestaña Orquestador) habla por un modelo real a través de una ruta del backend
(`backend/api-service/src/routes/chat.ts`, SSE, detrás de `authMiddleware`), nunca desde el teléfono.

- Las conversaciones viven en el store (`conversations` + `activeConversationId`), con
  `appendMessage` / `patchMessage`.
- `executeLocal(input, device)` devuelve **false** cuando la entrada no es una operación conocida:
  ese false es la señal para mandarla al modelo. Los paneles de módulo usan `send()` (solo local).
- La app crea su propia identidad de dispositivo en segundo plano (`src/lib/session.ts`,
  `ensureSession`), sin pedirle nada a la persona. Hace falta leer `getSession` después de
  entrar/registrarse: el JWT de portador (`set-auth-jwt`) no viene en la respuesta de alta.
- El modelo puede devolver una marca `[[accion: …]]`; se quita del texto y la app ejecuta esa
  operación en el dispositivo, adjuntando su resultado a la misma respuesta.
- Un turno que no produce texto NUNCA debe quedar vacío: se escribe una frase honesta
  (`sin_respuesta`). Los rechazos esperados (402/429) no se registran con `console.error`, porque
  eso pinta un aviso rojo encima de una frase que la persona ya está leyendo.

**Créditos:** `newly ai status` da `availableCredits` negativo (`limitedBy: balance`), así que toda
conversación con el modelo responde con el aviso de «sin créditos» hasta que el dueño cargue
créditos en Newly. Las operaciones locales funcionan igual. El dueño lo paga del saldo compartido
de su organización.

**Selector de modelo:** el backend publica su catálogo en `GET /chat/estado` (`TEXT_MODELS`:
`chat` GPT-5.6 Luna/OpenAI, `gemini-3-8-flash`/Google, `deepseek-v4-1-flash`/DeepSeek) y `POST /chat`
acepta `model`; un id desconocido devuelve 400 `modelo_no_disponible`. La app lee ese catálogo
(`fetchModelCatalog`, con respaldo marcado no disponible) para el encabezado y la pantalla
`/modelo`; el id elegido vive en el store como `modelId`. Si se añade un modelo en uno de los dos
lados hay que añadirlo en el otro, o el selector ofrecerá algo que la ruta rechaza.

**Sub-interfaces del chatbot (§7.1.3), todas en pantalla:** `/modelo` (selector y estado),
`/memoria` (notas persistidas en `memoryNotes` del store, envío real al modelo vía
`features/core/lib/references.ts`), `/referencias` (lo mismo que recibe el modelo, una sola
fuente), `/historial` (búsqueda que pliega acentos) y `/tarea` (detalle del resultado, abierto con
«Ver detalle»). Las cuatro fichas de la cabecera del chat (Modelo · Memoria · Contexto ·
Historial) son la entrada; con `flex-1` y `numberOfLines={1}` las etiquetas no se parten.

**Por qué:** el documento maestro (§5.2) exige un núcleo conversacional de verdad, no un menú de
respuestas pregrabadas.

**Cómo aplicarlo:** para tocar la conversación, revisar `src/features/core/hooks/use-chat.ts`
(lógica), `lib/model-client.ts` (red + fallos) y `types/chat.ts` (códigos de fallo). Al añadir un
código de fallo hay que añadirlo en los tres sitios.
