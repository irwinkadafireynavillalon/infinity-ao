import { useEffect, useRef, useState } from 'react';
import * as ImageManipulator from 'expo-image-manipulator';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useRouter } from 'expo-router';
import { Presets } from 'react-native-pulsar';

import { MODULES } from '../modules';
import { fetchModelCatalog, streamAnswer, type ModelCatalog, type ModelImage, type ModelText } from '../lib/model-client';
import { useCoreStore, titleFrom } from '../store/core-store';
import type { ChatFailure, ChatMessage } from '../types/chat';
import type { MemoryNote } from '../types/memory';
import { useDevice } from './use-device';

const SUGGESTIONS = [
  { label: 'Estado del núcleo', input: 'estado del núcleo' },
  { label: 'Resume mis módulos', input: 'Resume qué módulos tengo activos y para qué sirve cada uno.' },
  { label: 'Diagnóstico completo', input: 'diagnóstico completo' },
  { label: 'Abre el terminal', input: 'abre el terminal' },
] as const;

const EMPTY: ChatMessage[] = [];

const SIN_RESPUESTA =
  'El modelo no devolvió ninguna respuesta. Las operaciones del núcleo siguen funcionando; prueba a reformular la pregunta.';

/** The orchestrator's action mark the model may end an answer with: `[[accion: …]]`. */
const ACTION_MARK = /\[\[\s*accion\s*:\s*([^\]]+)\]\]/gi;

export function stripActionMark(text: string): string {
  return text.replace(ACTION_MARK, '').replace(/\n{3,}/g, '\n\n').trimEnd();
}

export function readActionMark(text: string): string | null {
  ACTION_MARK.lastIndex = 0;
  const match = ACTION_MARK.exec(text);
  return match ? match[1].trim() : null;
}

const contextFor = (
  device: ReturnType<typeof useDevice>,
  enabled: Record<string, boolean>,
  memoryNotes: MemoryNote[],
): string => {
  const active = MODULES.filter((mod) => enabled[mod.id]).map((mod) => mod.name);
  const sleeping = MODULES.filter((mod) => !enabled[mod.id]).map((mod) => mod.name);
  const memory = memoryNotes.slice(0, 20).map((note) => `· ${note.text}`);
  return [
    `Dispositivo: ${device.model}, ${device.osName} ${device.osVersion}, ${device.arch}.`,
    `Red: ${device.online === null ? 'sin dato' : device.online ? 'conectada' : 'sin conexión'}.`,
    `Memoria: ${device.totalMemoryMB ? `${(device.totalMemoryMB / 1024).toFixed(1)} GB` : 'sin dato'}.`,
    `Módulos activos: ${active.join(', ') || 'ninguno'}.`,
    `Módulos apagados: ${sleeping.join(', ') || 'ninguno'}.`,
    'Módulos que esta instalación no puede ofrecer: Alpha Ω (requiere instalación independiente y Kali/NetHunter), MCP SKILLS y Automation no tienen motor en esta build.',
    ...(memory.length
      ? [`Lo que el usuario ha guardado en la memoria de este núcleo:\n${memory.join('\n')}`]
      : []),
  ].join('\n');
};

/** Serialised history for the model: text only, the last ten turns, failures skipped. */
const historyFor = (messages: ChatMessage[]): ModelText[] =>
  messages
    .filter((message) => !message.failure && (message.text.trim() || message.result))
    .slice(-12)
    .map((message) => ({
      role: message.role === 'user' ? ('user' as const) : ('assistant' as const),
      text: message.text.trim() || (message.result ? `[operación ejecutada: ${message.result.engine}]` : ''),
    }))
    .filter((message) => message.text.length > 0);

export function useChat() {
  const router = useRouter();
  const device = useDevice();

  const conversations = useCoreStore((state) => state.conversations);
  const activeConversationId = useCoreStore((state) => state.activeConversationId);
  // Derived from the two selected values, never a selector that builds a new array:
  // zustand v5 re-renders forever on a fresh reference.
  const messages = conversations.find((conversation) => conversation.id === activeConversationId)?.messages ?? EMPTY;
  const enabled = useCoreStore((state) => state.enabled);
  const modelId = useCoreStore((state) => state.modelId);
  const memoryNotes = useCoreStore((state) => state.memoryNotes);
  const setModelId = useCoreStore((state) => state.setModelId);
  const appendMessage = useCoreStore((state) => state.appendMessage);
  const patchMessage = useCoreStore((state) => state.patchMessage);
  const executeLocal = useCoreStore((state) => state.executeLocal);
  const startConversation = useCoreStore((state) => state.startConversation);
  const selectConversation = useCoreStore((state) => state.selectConversation);
  const deleteConversation = useCoreStore((state) => state.deleteConversation);
  const clearConversation = useCoreStore((state) => state.clearConversation);
  const record = useCoreStore((state) => state.record);

  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState<ModelImage[]>([]);
  const [attachmentNote, setAttachmentNote] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<ModelCatalog | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      abort.current?.abort();
    },
    [],
  );

  // Read once: which models this installation can actually reach. A failed read leaves the
  // catalog null, and the selector says it could not be read instead of inventing one.
  useEffect(() => {
    const controller = new AbortController();
    void fetchModelCatalog(controller.signal).then((next) => {
      if (!controller.signal.aborted) setCatalog(next);
    });
    return () => controller.abort();
  }, []);

  const activeModel = catalog?.modelos.find((model) => model.id === modelId) ?? catalog?.modelos[0] ?? null;

  const retitle = (conversationID: string, firstInput: string): void => {
    const conversation = useCoreStore.getState().conversations.find((entry) => entry.id === conversationID);
    if (!conversation) return;
    if (conversation.title !== 'Nueva conversación' && conversation.title !== 'Conversación principal') return;
    useCoreStore.setState((state) => ({
      conversations: state.conversations.map((entry) =>
        entry.id === conversationID ? { ...entry, title: titleFrom(firstInput) } : entry,
      ),
    }));
  };

  const stop = (): void => {
    abort.current?.abort();
    abort.current = null;
    setBusy(false);
  };

  const send = async (raw: string): Promise<void> => {
    const input = raw.trim();
    if ((!input && images.length === 0) || busy) return;

    Presets.System.selection();
    const conversationID = activeConversationId;
    const attached = images;
    const messageText = input || '¿Qué ves en esta imagen?';

    setDraft('');
    setImages([]);
    setAttachmentNote(null);
    setBusy(true);

    appendMessage({
      id: `u-${Date.now()}`,
      role: 'user',
      at: Date.now(),
      text: messageText,
      ...(attached.length ? { imageCount: attached.length } : {}),
    });
    retitle(conversationID, messageText);

    // A deterministic operation runs on the device and never reaches the model.
    if (attached.length === 0 && executeLocal(messageText, device)) {
      setBusy(false);
      Presets.System.notificationSuccess();
      return;
    }

    const answerID = `a-${Date.now()}`;
    appendMessage({ id: answerID, role: 'infinity', at: Date.now(), text: '', streaming: true });

    const controller = new AbortController();
    abort.current = controller;
    const history = historyFor(useCoreStore.getState().activeMessages().slice(0, -1));

    let written = '';
    let failure: ChatFailure | null = null;
    const model = useCoreStore.getState().modelId;
    const context = contextFor(device, enabled, useCoreStore.getState().memoryNotes);
    for await (const event of streamAnswer(history, context, attached, model, controller.signal)) {
      if (event.type === 'delta') {
        written += event.text;
        patchMessage(answerID, { text: stripActionMark(written) });
        continue;
      }
      failure = event.failure.code as ChatFailure;
      patchMessage(answerID, { text: event.failure.message, streaming: false, failure });
      record('error', 'orquestador', 'Modelo sin respuesta', event.failure.message);
    }

    if (controller.signal.aborted) {
      patchMessage(answerID, { streaming: false, text: written ? stripActionMark(written) : 'Detuviste la respuesta.' });
      abort.current = null;
      setBusy(false);
      return;
    }

    abort.current = null;
    setBusy(false);
    // A failed turn keeps its own sentence; an empty turn says so instead of showing nothing.
    if (failure) return;
    if (!written.trim()) {
      const quiet: ChatFailure = 'sin_respuesta';
      patchMessage(answerID, { text: SIN_RESPUESTA, streaming: false, failure: quiet });
      record('error', 'orquestador', 'Modelo sin respuesta', SIN_RESPUESTA);
      return;
    }

    patchMessage(answerID, { streaming: false, text: stripActionMark(written) });

    Presets.System.notificationSuccess();

    // The model may ask the orchestrator for one operation; it runs here, on the device,
    // and its result is attached to this answer as the sealed trace.
    const request = readActionMark(written);
    if (!request) return;
    executeLocal(request, device);
    const last = useCoreStore.getState().activeMessages().at(-1);
    if (last?.result) patchMessage(answerID, { result: last.result });
  };

  const attachImage = async (): Promise<void> => {
    Presets.System.selection();
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/png', 'image/jpeg', 'image/webp'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    // The picker hands back 12-megapixel PNGs/HEICs; the model takes at most 4 MP per image.
    const shrunk = await ImageManipulator.manipulateAsync(asset.uri, [{ resize: { width: 1024 } }], {
      compress: 0.8,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    });
    if (!shrunk.base64) {
      setAttachmentNote('No pude leer esa imagen. Prueba con otra.');
      return;
    }
    setImages((current) => [...current, { mime: 'image/jpeg', data: shrunk.base64 as string }].slice(-2));
    setAttachmentNote(null);
  };

  const attachFile = async (): Promise<void> => {
    Presets.System.selection();
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];

    const isText = /\.(txt|md|csv|json|ts|tsx|js|jsx|py|sh|log|yml|yaml)$/i.test(asset.name ?? '');
    if (!isText) {
      // Reading a PDF, DOCX or XLSX needs a converter this build does not have: say so instead
      // of pretending the file was understood.
      setAttachmentNote(
        `«${asset.name ?? 'archivo'}» no se puede leer en esta build. Puedo leer texto plano, código e imágenes.`,
      );
      return;
    }

    try {
      const file = new File(asset.uri);
      const text = (await file.text()).slice(0, 12000);
      setDraft((current) => {
        const block = `\n\n--- ${asset.name ?? 'archivo'} ---\n${text}`;
        return `${current}${block}`.slice(0, 12000);
      });
      setAttachmentNote(null);
    } catch {
      setAttachmentNote('No pude abrir ese archivo.');
    }
  };

  const openConversation = (id: string): void => {
    Presets.System.selection();
    selectConversation(id);
  };

  const newConversation = (): void => {
    Presets.System.selection();
    startConversation();
  };

  return {
    device,
    messages,
    conversations,
    activeConversationId,
    draft,
    setDraft,
    send,
    stop,
    busy,
    suggestions: SUGGESTIONS,
    images,
    attachmentNote,
    clearAttachmentNote: () => setAttachmentNote(null),
    detachImage: (index: number) => setImages((current) => current.filter((_, at) => at !== index)),
    attachImage,
    attachFile,
    openConversation,
    newConversation,
    removeConversation: deleteConversation,
    clearConversation,
    openModule: (id: string) => router.push(`/modulo/${id}`),
    modelId,
    modelName: activeModel?.name ?? 'GPT-5.6 Luna',
    modelAvailable: activeModel?.disponible ?? false,
    memoryNotes,
    setModelId,
    openModelPicker: () => router.push('/modelo'),
    openMemory: () => router.push('/memoria'),
    openReferences: () => router.push('/referencias'),
  };
}
