import { Hono } from 'hono'
import type { HonoEnv } from '../env'
import { authMiddleware } from '../middleware/auth'
import { NewlyAiError, newlyAi, type AiMedia } from '../platform/ai'

/**
 * The app's conversational route. The document's Chatbot IA is the main interface, so this is
 * the one place the Infinity core talks to a language model: it receives the visible
 * conversation plus a context block the app composed (device, modules, memory), and streams the
 * answer back as SSE so the phone can render it as it is written.
 *
 * The request never names a model: the project's App AI policy decides that (only `chat` is
 * enabled for this app), and the orchestrator's local operations never reach this route.
 */

const MAX_MESSAGES = 24
const MAX_MESSAGE_CHARS = 4000
const MAX_CONTEXT_CHARS = 3000

/**
 * The text models this app may be asked for. The app's selector lists these; the route refuses
 * anything else, so the phone can never name a model the project's App AI policy has not enabled.
 */
const TEXT_MODELS = [
  { id: 'chat', name: 'GPT-5.6 Luna', provider: 'OpenAI', images: 4 },
  { id: 'gemini-3-8-flash', name: 'Gemini 3.8 Flash', provider: 'Google', images: 4 },
  { id: 'deepseek-v4-1-flash', name: 'DeepSeek V4.1 Flash', provider: 'DeepSeek', images: 4 },
] as const

type TextModelID = (typeof TEXT_MODELS)[number]['id']

const isTextModel = (value: unknown): value is TextModelID =>
  typeof value === 'string' && TEXT_MODELS.some((model) => model.id === value)

interface ChatMessage {
  role: 'user' | 'assistant'
  text: string
}

interface ChatBody {
  messages?: unknown
  context?: unknown
  media?: unknown
  model?: unknown
}

const SYSTEM = `Eres Infinity, el núcleo conversacional de INFINITY AO: una app de instrumento
para operar un dispositivo Android como estación de trabajo. Hablas español neutro, con calma y
precisión, como una consola técnica que además sabe conversar.

Capacidades reales de esta instalación:
- Ejecutar operaciones deterministas del orquestador: estado del núcleo, inventario de módulos,
  activar o desactivar un módulo, diagnóstico completo, auditoría, terminal local.
- Conversar, explicar, redactar, resumir, traducir, analizar, programar y razonar con un modelo de
  lenguaje.
- Leer imágenes que el usuario adjunte.
- Guardar y consultar la memoria del usuario (los datos que la app te pasa como memoria).

Reglas:
- No inventes datos del dispositivo ni capacidades que no existan: si algo no está disponible en
  esta build, dilo con claridad y explica qué falta.
- Sé breve: respuestas de 1 a 6 frases salvo que pidan detalle. Sin listas enormes.
- Si la petición requiere una operación del orquestador, no la describas como hecha: emite al
  final, en su propia línea, una única marca así:
  [[accion: activa Studio]]
  La app la ejecutará y mostrará el resultado. Los verbos válidos incluyen: estado, módulos,
  diagnóstico, auditoría, abre <módulo>, activa <módulo>, desactiva <módulo>, abre el terminal.
- No uses la marca si la petición es solo conversación.`

function readMessages(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const out: ChatMessage[] = []
  for (const entry of value.slice(-MAX_MESSAGES)) {
    if (typeof entry !== 'object' || entry === null) return null
    const { role, text } = entry as { role?: unknown; text?: unknown }
    if (role !== 'user' && role !== 'assistant') return null
    if (typeof text !== 'string' || !text.trim()) return null
    out.push({ role, text: text.slice(0, MAX_MESSAGE_CHARS) })
  }
  return out
}

const ALLOWED_MEDIA = ['image/jpeg', 'image/png', 'image/webp']

function readMedia(value: unknown): AiMedia[] | null {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value) || value.length > 2) return null
  const out: AiMedia[] = []
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) return null
    const { mime, data } = entry as { mime?: unknown; data?: unknown }
    if (typeof mime !== 'string' || !ALLOWED_MEDIA.includes(mime)) return null
    if (typeof data !== 'string' || !data || data.length > 8_000_000) return null
    out.push({ type: 'image', data: `data:${mime};base64,${data}` })
  }
  return out
}

/** One prompt string: the app's context block, then the transcript, then the new request. */
function buildPrompt(messages: ChatMessage[], context: string): string {
  const transcript = messages
    .map((message) => `${message.role === 'user' ? 'Usuario' : 'Infinity'}: ${message.text}`)
    .join('\n\n')
  const parts = [SYSTEM]
  if (context) parts.push(`Contexto actual del dispositivo:\n${context.slice(0, MAX_CONTEXT_CHARS)}`)
  parts.push(`Conversación hasta ahora:\n${transcript}`)
  parts.push('Responde al último mensaje del usuario.')
  return parts.join('\n\n')
}

function errorCode(err: unknown): { status: number; code: string; message: string } {
  if (err instanceof NewlyAiError) {
    if (err.status === 402 || /credit|budget|balance/i.test(err.code)) {
      return {
        status: 402,
        code: 'sin_creditos',
        message: 'La cuenta de Newly no tiene créditos disponibles para el modelo.',
      }
    }
    if (err.status === 429) {
      return { status: 429, code: 'limite_diario', message: 'Se alcanzó el límite diario de IA.' }
    }
    if (err.code === 'ai_not_enabled') {
      return { status: 503, code: 'ia_no_habilitada', message: 'La IA del backend no está habilitada.' }
    }
    return { status: 502, code: err.code, message: 'El modelo no respondió. Inténtalo otra vez.' }
  }
  return { status: 500, code: 'error_ia', message: 'No se pudo completar la respuesta.' }
}

export const chatRoutes = new Hono<HonoEnv>()

chatRoutes.post('/chat', authMiddleware, async (c) => {
  const body = (await c.req.json().catch(() => null)) as ChatBody | null
  if (!body) return c.json({ error: 'cuerpo_invalido' }, 400)

  const messages = readMessages(body.messages)
  if (!messages) return c.json({ error: 'mensajes_invalidos' }, 400)
  const media = readMedia(body.media)
  if (!media) return c.json({ error: 'adjunto_invalido' }, 400)

  // An unnamed model keeps the project's default; a named one must be one this app may use.
  if (body.model !== undefined && !isTextModel(body.model)) {
    return c.json({ error: 'modelo_no_disponible' }, 400)
  }
  const model: TextModelID = isTextModel(body.model) ? body.model : 'chat'

  const context = typeof body.context === 'string' ? body.context : ''
  const prompt = buildPrompt(messages, context)
  const ai = newlyAi(c.env, c.get('userId'))
  const key = `chat-${crypto.randomUUID()}`

  const iterator = ai.streamText(
    { prompt, model, ...(media.length ? { media } : {}) },
    key,
    c.req.raw.signal,
  )

  // Take the first chunk before committing to a stream, so a refused request (no credits, a
  // daily limit, AI disabled) still answers with a status and a code the app can show.
  let first: IteratorResult<string, unknown>
  try {
    first = await iterator.next()
  } catch (err) {
    const failure = errorCode(err)
    return c.json({ error: failure.code, message: failure.message }, failure.status as 402)
  }

  const encoder = new TextEncoder()
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: Record<string, unknown>): void => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`))
      }
      try {
        if (!first.done && typeof first.value === 'string' && first.value) send({ type: 'delta', text: first.value })
        for (;;) {
          const part = await iterator.next()
          if (part.done) break
          if (typeof part.value === 'string' && part.value) send({ type: 'delta', text: part.value })
        }
        send({ type: 'done' })
      } catch (err) {
        const failure = errorCode(err)
        send({ type: 'error', code: failure.code, message: failure.message })
      } finally {
        controller.close()
      }
    },
    cancel() {
      // Disconnecting stops reading the stream; the paid job finishes server-side.
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
})

/**
 * What the app shows in its model selector: which text models this installation can actually
 * reach, and which one answers when the person has no preference.
 */
chatRoutes.get('/chat/estado', authMiddleware, (c) =>
  c.json({
    predeterminado: 'chat',
    modelos: TEXT_MODELS.map((model) => ({
      id: model.id,
      name: model.name,
      provider: model.provider,
      imagenes: model.images,      disponible: true,
    })),
  }),
)
