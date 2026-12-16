import { fetch as expoFetch } from 'expo/fetch';

import { API_URL, getBearerToken } from '@/lib/auth';
import { renewSession } from '@/lib/session';

export interface ModelText {
  role: 'user' | 'assistant';
  text: string;
}

export interface ModelImage {
  mime: string;
  /** Base64 without the data URL prefix. */
  data: string;
}

export interface ModelFailure {
  code:
    | 'sin_sesion'
    | 'sin_creditos'
    | 'limite_diario'
    | 'ia_no_habilitada'
    | 'sin_red'
    | 'sin_respuesta'
    | 'error_ia';
  message: string;
}

/** One model the installation can reach, as the backend itself describes it. */
export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  /** How many images this model accepts per request. */
  imagenes: number;
  disponible: boolean;
}

export interface ModelCatalog {
  predeterminado: string;
  modelos: ModelOption[];
}

/** The catalog while it is being read, or when the backend cannot be reached. */
export const FALLBACK_CATALOG: ModelCatalog = {
  predeterminado: 'chat',
  modelos: [
    { id: 'chat', name: 'GPT-5.6 Luna', provider: 'OpenAI', imagenes: 4, disponible: false },
  ],
};

/** A model turn that says nothing for this long has failed, however the transport looks. */
const STREAM_IDLE_MS = 45000;

const TIMEOUT = Symbol('timeout');

/** `reader.read()` that gives up after `ms`, so a silent stream cannot hang the conversation. */
const readWithTimeout = (
  reader: ReadableStreamDefaultReader<Uint8Array>,
  ms: number,
): Promise<ReadableStreamReadResult<Uint8Array> | typeof TIMEOUT> =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve(TIMEOUT), ms);
    reader.read().then(
      (result) => {
        clearTimeout(timer);
        resolve(result);
      },
      () => {
        clearTimeout(timer);
        resolve(TIMEOUT);
      },
    );
  });

export type ModelStreamEvent = { type: 'delta'; text: string } | { type: 'error'; failure: ModelFailure };

const FAILURES: Record<string, ModelFailure> = {
  sin_sesion: {
    code: 'sin_sesion',
    message: 'La conversación con el modelo necesita tu cuenta de Infinity. Conéctala y vuelvo a hablar.',
  },
  sin_creditos: {
    code: 'sin_creditos',
    message:
      'La cuenta de Newly no tiene créditos disponibles para el modelo. Las operaciones locales siguen funcionando; para conversar hay que cargar créditos en Newly.',
  },
  limite_diario: {
    code: 'limite_diario',
    message: 'Se alcanzó el límite diario de respuestas del modelo. Vuelve mañana o amplía el límite del proyecto.',
  },
  ia_no_habilitada: {
    code: 'ia_no_habilitada',
    message: 'La IA del backend no está habilitada todavía. Las operaciones locales no dependen de ella.',
  },
  sin_red: {
    code: 'sin_red',
    message: 'Sin conexión: no puedo alcanzar el modelo. El núcleo local sigue operativo.',
  },
  sin_respuesta: {
    code: 'sin_respuesta',
    message:
      'El modelo no devolvió ninguna respuesta. Las operaciones del núcleo siguen funcionando; prueba a reformular la pregunta.',
  },
  error_ia: {
    code: 'error_ia',
    message: 'El modelo no respondió. Inténtalo otra vez.',
  },
};

/**
 * Reads which text models this installation can reach. A phone that cannot reach the backend
 * gets the fallback catalog marked unavailable — the selector then says so instead of offering
 * a model it could not use.
 */
export async function fetchModelCatalog(signal?: AbortSignal): Promise<ModelCatalog> {
  const read = async (token: string): Promise<Response> =>
    expoFetch(`${API_URL}/chat/estado`, {
      headers: { Authorization: `Bearer ${token}` },
      ...(signal ? { signal } : {}),
    });

  try {
    let token = await getBearerToken();
    if (!token) token = await renewSession().then(getBearerToken);
    if (!token) return FALLBACK_CATALOG;

    let response = await read(token);
    if (response.status === 401) {
      const renewed = await renewSession().then(getBearerToken);
      if (!renewed) return FALLBACK_CATALOG;
      response = await read(renewed);
    }
    if (!response.ok) return FALLBACK_CATALOG;

    const payload = (await response.json()) as Partial<ModelCatalog>;
    const modelos = Array.isArray(payload.modelos) ? payload.modelos : [];
    if (modelos.length === 0) return FALLBACK_CATALOG;
    return {
      predeterminado:
        typeof payload.predeterminado === 'string' ? payload.predeterminado : modelos[0].id,
      modelos,
    };
  } catch (error) {
    if (!signal?.aborted) console.error('[chat] catálogo de modelos no disponible', error);
    return FALLBACK_CATALOG;
  }
}

const failureFor = (code: string | undefined, status?: number): ModelFailure => {
  if (code && code in FAILURES) return FAILURES[code];
  if (status === 401) return FAILURES.sin_sesion;
  if (status === 402) return FAILURES.sin_creditos;
  if (status === 429) return FAILURES.limite_diario;
  if (status === 503) return FAILURES.ia_no_habilitada;
  return FAILURES.error_ia;
};

/**
 * Streams one answer from the app's own backend route. The model is chosen there (the project's
 * App AI policy), never here, and the prompt carries the conversation plus the context block the
 * orchestrator composed. Everything it yields is text the user sees as it is written.
 */
export async function* streamAnswer(
  messages: ModelText[],
  context: string,
  images: ModelImage[],
  model: string,
  signal: AbortSignal,
): AsyncGenerator<ModelStreamEvent, void> {
  const body = JSON.stringify({
    messages,
    context,
    model,
    ...(images.length ? { media: images } : {}),
  });

  const post = async (token: string): Promise<Response> =>
    expoFetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body,
      signal,
    });

  let response: Response;
  try {
    let token = await getBearerToken();
    if (!token) token = await renewSession().then(getBearerToken);
    if (!token) {
      yield { type: 'error', failure: FAILURES.sin_sesion };
      return;
    }
    response = await post(token);
    // The bearer JWT is short-lived: a 401 means it lapsed, not that the answer is refused.
    if (response.status === 401) {
      const renewed = await renewSession().then(getBearerToken);
      if (!renewed) {
        yield { type: 'error', failure: FAILURES.sin_sesion };
        return;
      }
      response = await post(renewed);
    }
  } catch (error) {
    if (signal.aborted) return;
    console.error('[chat] request failed', error);
    yield { type: 'error', failure: FAILURES.sin_red };
    return;
  }

  if (!response.ok) {
    // A refusal is an expected outcome (no credits, daily limit) and the answer bubble says it:
    // logging it as an error would put a red banner over a sentence the person already reads.
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    yield { type: 'error', failure: failureFor(payload.error, response.status) };
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    yield { type: 'error', failure: FAILURES.error_ia };
    return;
  }

  // A stream that never produces its first word must end in a sentence, not in silence.
  const decoder = new TextDecoder();
  let pending = '';
  let spoken = false;
  try {
    for (;;) {
      const part = await readWithTimeout(reader, STREAM_IDLE_MS);
      if (part === TIMEOUT) {
        yield { type: 'error', failure: spoken ? FAILURES.error_ia : FAILURES.sin_respuesta };
        return;
      }
      if (part.done) break;
      pending += decoder.decode(part.value, { stream: true });
      let newline = pending.indexOf('\n');
      while (newline >= 0) {
        const line = pending.slice(0, newline).trim();
        pending = pending.slice(newline + 1);
        newline = pending.indexOf('\n');
        if (!line.startsWith('data:')) continue;
        const event = JSON.parse(line.slice(5)) as {
          type: string;
          text?: string;
          code?: string;
          message?: string;
        };
        if (event.type === 'delta' && typeof event.text === 'string') {
          spoken = spoken || event.text.trim().length > 0;
          yield { type: 'delta', text: event.text };
        }
        if (event.type === 'error') {
          yield { type: 'error', failure: failureFor(event.code) };
          return;
        }
      }
    }
  } catch (error) {
    if (!signal.aborted) {
      console.error('[chat] stream failed', error);
      yield { type: 'error', failure: FAILURES.error_ia };
    }
  } finally {
    reader.cancel().catch(() => undefined);
  }
}
