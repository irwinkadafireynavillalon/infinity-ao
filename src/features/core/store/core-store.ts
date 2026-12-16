import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';
import { MODULES, findModule } from '../modules';
import { buildStages, route, stageActions } from '../router';
import { buildResult } from '../lib/operations';
import type { ChatMessage, Conversation } from '../types/chat';
import type { DeviceSnapshot } from '../types/device';
import type { MemoryNote } from '../types/memory';
import type { TerminalLine } from '../types/terminal';
import type { AuditEvent, DiagnosticsReport, EventLevel, EventSource, OrchestratorResult } from '../types/core';

/** The console's scrollback is capped so a long session can never bloat persisted storage. */
const MAX_TERMINAL_LINES = 400;

const MAX_EVENTS = 200;

/** One conversation holds this many messages; older ones fall off the top. */
const MAX_MESSAGES = 200;

type ModuleStates = Record<string, boolean>;

interface CoreState {
  /** Which modules are switched on. Seed: the ones this build genuinely implements. */
  enabled: ModuleStates;
  /** Every conversation the person has had, newest activity first is computed on read. */
  conversations: Conversation[];
  activeConversationId: string;
  /** The model the person picked for the conversation; the backend decides what answers. */
  modelId: string;
  /** What Infinity remembers between conversations, in the person's own words. */
  memoryNotes: MemoryNote[];
  events: AuditEvent[];
  report: DiagnosticsReport | null;
  /** The one-time celebration after the first full diagnostic (fired exactly once). */
  celebrated: boolean;
  /** A command the terminal should run when it opens (set by the core's actions). */
  pendingCommand: string | null;
  /** False until the boot plate has been entered once; the app opens on it until then. */
  booted: boolean;
  enterCore: () => void;
  /** The terminal's session: its scrollback and the commands typed, so leaving the screen
   *  (or the app) does not wipe the console. */
  terminalLines: TerminalLine[];
  terminalHistory: string[];

  /** Messages of the conversation on screen. */
  activeMessages: () => ChatMessage[];

  appendMessage: (message: ChatMessage) => void;
  patchMessage: (id: string, patch: Partial<ChatMessage>) => void;
  startConversation: () => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  clearConversation: () => void;

  setModelId: (id: string) => void;
  addMemoryNote: (text: string) => void;
  deleteMemoryNote: (id: string) => void;
  clearMemoryNotes: () => void;

  /** Runs a routed local operation for `input` and records it. False when the input is not an
   *  operation the core knows, so the chat can hand it to the model instead. */
  executeLocal: (input: string, device: DeviceSnapshot) => boolean;
  /** Local-only entry the module screens call: same operation, no model involved. */
  send: (input: string, device: DeviceSnapshot) => void;

  appendTerminalLines: (lines: TerminalLine[]) => void;
  clearTerminalLines: () => void;
  pushTerminalCommand: (command: string) => void;
  toggleModule: (id: string) => void;
  setModule: (id: string, active: boolean) => void;
  runDiagnostics: (device: DeviceSnapshot, celebrate: boolean) => void;
  record: (level: EventLevel, source: EventSource, title: string, detail: string, moduleId?: string) => void;
  clearEvents: () => void;
  queueCommand: (command: string) => void;
  takeCommand: () => string | null;
  reset: () => void;
}

const SEED_ENABLED: ModuleStates = Object.fromEntries(
  MODULES.map((mod) => [mod.id, ['chatbot', 'sistema', 'terminal', 'seguridad', 'archivos', 'portal'].includes(mod.id)]),
);

let seq = 0;
const nextId = (prefix: string): string => `${prefix}-${Date.now()}-${seq++}`;

const greeting = (): ChatMessage => ({
  id: nextId('msg'),
  role: 'infinity',
  at: Date.now(),
  text:
    'Núcleo en marcha. Hablo contigo con el modelo y, cuando la petición es una operación, la ejecuto en el dispositivo. Prueba «estado del núcleo» o pregúntame lo que quieras.',
});

function seedEvents(): AuditEvent[] {
  const now = Date.now();
  return [
    {
      id: nextId('ev'),
      at: now - 1000 * 60 * 4,
      level: 'ok',
      source: 'sistema',
      title: 'Núcleo iniciado',
      detail: 'Orquestador central 4.2 en marcha · local-first',
    },
    {
      id: nextId('ev'),
      at: now - 1000 * 60 * 3,
      level: 'info',
      source: 'módulo',
      title: '6 módulos activos',
      detail: 'Terminal, Seguridad y Archivos listos sin conexión',
    },
    {
      id: nextId('ev'),
      at: now - 1000 * 60 * 2,
      level: 'warn',
      source: 'módulo',
      title: 'Alpha Ω no instalada',
      detail: 'Requiere instalación independiente · NetHunter/KeX no disponible',
      moduleId: 'alpha',
    },
  ];
}

function seedConversation(): Conversation {
  const now = Date.now();
  return {
    id: nextId('conv'),
    title: 'Conversación principal',
    createdAt: now,
    updatedAt: now,
    messages: [greeting()],
  };
}

/** The console's opening lines, persisted like the rest of the session. */
function seedTerminal(): TerminalLine[] {
  return [
    'Infinity AO · Terminal Universal Local',
    'Intérprete del núcleo. Sesión en el dispositivo, sin shell externo.',
    'Escribe «ayuda» para ver los comandos.',
  ].map((text, index) => ({ id: `l-seed-${index}`, tone: 'dim' as const, text }));
}

const titleFrom = (text: string): string => {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Conversación';
  return clean.length > 42 ? `${clean.slice(0, 41)}…` : clean;
};

export const useCoreStore = create<CoreState>()(
  persist(
    (set, get) => {
      const withActive = (update: (conversation: Conversation) => Conversation): void => {
        const { activeConversationId, conversations } = get();
        set({
          conversations: conversations.map((conversation) =>
            conversation.id === activeConversationId ? update(conversation) : conversation,
          ),
        });
      };

      const operationContext = (device: DeviceSnapshot) => ({
        enabled: get().enabled,
        events: get().events,
        maxEvents: MAX_EVENTS,
        report: get().report,
        messageCount: get().activeMessages().length,
        device,
      });

      const conversation = seedConversation();

      return {
        enabled: SEED_ENABLED,
        conversations: [conversation],
        activeConversationId: conversation.id,
        modelId: 'chat',
        memoryNotes: [],
        events: seedEvents(),
        report: null,
        celebrated: false,
        pendingCommand: null,
        booted: false,
        terminalLines: seedTerminal(),
        terminalHistory: [],

        enterCore: () => set({ booted: true }),

        activeMessages: () => {
          const { conversations, activeConversationId } = get();
          return conversations.find((conversation) => conversation.id === activeConversationId)?.messages ?? [];
        },

        appendMessage: (message) =>
          withActive((conversation) => ({
            ...conversation,
            updatedAt: message.at,
            messages: [...conversation.messages, message].slice(-MAX_MESSAGES),
          })),

        patchMessage: (id, patch) =>
          withActive((conversation) => ({
            ...conversation,
            messages: conversation.messages.map((message) =>
              message.id === id ? { ...message, ...patch } : message,
            ),
          })),

        startConversation: () => {
          const now = Date.now();
          const conversation: Conversation = {
            id: nextId('conv'),
            title: 'Nueva conversación',
            createdAt: now,
            updatedAt: now,
            messages: [greeting()],
          };
          const next = [conversation, ...get().conversations].slice(0, 30);
          set({ conversations: next, activeConversationId: conversation.id });
          return conversation.id;
        },

        selectConversation: (id) => {
          if (!get().conversations.some((conversation) => conversation.id === id)) return;
          set({ activeConversationId: id });
        },

        deleteConversation: (id) => {
          const remaining = get().conversations.filter((conversation) => conversation.id !== id);
          if (remaining.length === 0) {
            const fresh = seedConversation();
            set({ conversations: [fresh], activeConversationId: fresh.id });
            return;
          }
          const activeConversationId =
            get().activeConversationId === id ? remaining[0].id : get().activeConversationId;
          set({ conversations: remaining, activeConversationId });
        },

        clearConversation: () =>
          withActive((conversation) => ({ ...conversation, updatedAt: Date.now(), messages: [greeting()] })),

        setModelId: (id) => set({ modelId: id }),

        addMemoryNote: (text) => {
          const clean = text.replace(/\s+/g, ' ').trim();
          if (!clean) return;
          const note: MemoryNote = { id: nextId('mem'), text: clean.slice(0, 280), at: Date.now(), origin: 'manual' };
          set((state) => ({ memoryNotes: [note, ...state.memoryNotes].slice(0, 100) }));
          get().record('ok', 'orquestador', 'Memoria ampliada', `«${clean.slice(0, 90)}»`);
        },

        deleteMemoryNote: (id) =>
          set((state) => ({ memoryNotes: state.memoryNotes.filter((note) => note.id !== id) })),

        clearMemoryNotes: () => set({ memoryNotes: [] }),

        record: (level, source, title, detail, moduleId) =>
          set((state) => ({
            events: [
              { id: nextId('ev'), at: Date.now(), level, source, title, detail, moduleId },
              ...state.events,
            ].slice(0, MAX_EVENTS),
          })),

        executeLocal: (input, device) => {
          const trimmed = input.trim();
          if (!trimmed) return false;
          const intent = route(trimmed);
          if (intent.kind === 'unknown') return false;

          if (intent.kind === 'diagnostics') get().runDiagnostics(device, false);
          if (intent.kind === 'activate') get().setModule(intent.module.id, true);
          if (intent.kind === 'deactivate') get().setModule(intent.module.id, false);

          const stages = buildStages(trimmed, intent);
          const built = buildResult(intent, operationContext(device), stages);
          const result: OrchestratorResult = {
            ...built,
            actions: built.actions.length ? built.actions : stageActions(intent),
          };

          get().record(
            result.level === 'error' ? 'error' : result.level === 'warn' ? 'warn' : 'info',
            'orquestador',
            `Operación: ${intent.kind}`,
            `«${trimmed.slice(0, 90)}» → ${result.engine}`,
            intent.kind === 'activate' || intent.kind === 'deactivate' || intent.kind === 'open-module'
              ? intent.module.id
              : undefined,
          );

          get().appendMessage({
            id: nextId('msg'),
            role: 'infinity',
            at: Date.now(),
            text: '',
            result,
          });
          return true;
        },

        send: (input, device) => {
          const trimmed = input.trim();
          if (!trimmed) return;
          const userMessage: ChatMessage = { id: nextId('msg'), role: 'user', text: trimmed, at: Date.now() };
          get().appendMessage(userMessage);
          if (get().executeLocal(trimmed, device)) return;
          get().appendMessage({
            id: nextId('msg'),
            role: 'infinity',
            at: Date.now(),
            text: 'Esa entrada no es una operación del núcleo. Escribe «ayuda» para ver las que ejecuto en el dispositivo.',
          });
        },

        setModule: (id, active) => {
          const mod = findModule(id);
          if (!mod) return;
          set((state) => ({ enabled: { ...state.enabled, [id]: active } }));
          get().record(
            'ok',
            'módulo',
            `${mod.name} ${active ? 'activado' : 'desactivado'}`,
            active ? 'Capacidades disponibles para el orquestador' : 'El orquestador no le asignará operaciones',
            id,
          );
        },

        toggleModule: (id) => {
          get().setModule(id, !get().enabled[id]);
        },

        runDiagnostics: (device, celebrate) => {
          const enabled = get().enabled;
          const findings: DiagnosticsReport['findings'] = [];

          for (const mod of MODULES) {
            if (!enabled[mod.id]) {
              findings.push({ moduleId: mod.id, level: 'info', text: `${mod.name}: desactivado` });
              continue;
            }
            for (const req of mod.requirements) {
              if (req.state === 'ok') continue;
              findings.push({
                moduleId: mod.id,
                level: req.state === 'offline' && device.online === false ? 'info' : 'warn',
                text: `${mod.name}: ${req.label} — ${req.note ?? 'pendiente'}`,
              });
            }
          }

          const report: DiagnosticsReport = {
            at: Date.now(),
            modulesChecked: MODULES.length,
            modulesActive: MODULES.filter((mod) => enabled[mod.id]).length,
            findings,
          };

          set({ report, celebrated: celebrate ? true : get().celebrated });

          get().record(
            'ok',
            'sistema',
            'Diagnóstico completo',
            `${MODULES.length} módulos recorridos · ${findings.length} hallazgos`,
          );
        },

        clearEvents: () => {
          set({ events: [] });
          get().record('warn', 'sistema', 'Registro purgado', 'La auditoría se vació manualmente');
        },

        appendTerminalLines: (lines) =>
          set((state) => ({ terminalLines: [...state.terminalLines, ...lines].slice(-MAX_TERMINAL_LINES) })),
        clearTerminalLines: () => set({ terminalLines: [] }),
        pushTerminalCommand: (command) =>
          set((state) => ({ terminalHistory: [command, ...state.terminalHistory].slice(0, 40) })),

        queueCommand: (command) => set({ pendingCommand: command }),
        takeCommand: () => {
          const command = get().pendingCommand;
          if (command !== null) set({ pendingCommand: null });
          return command;
        },

        reset: () => {
          const conversation = seedConversation();
          set({
            enabled: SEED_ENABLED,
            conversations: [conversation],
            activeConversationId: conversation.id,
            modelId: 'chat',
            memoryNotes: [],
            events: seedEvents(),
            report: null,
            celebrated: false,
            pendingCommand: null,
            booted: false,
            terminalLines: seedTerminal(),
            terminalHistory: [],
          });
        },
      };
    },
    {
      name: 'infinity-core',
      storage: createJSONStorage(() => zustandStorage),
      // A session saved by an earlier build has no conversation fields; without a merge that
      // fills them from the seed, the chat would open to `undefined` and blank.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<CoreState>;
        const conversations = saved.conversations?.length ? saved.conversations : current.conversations;
        const activeConversationId =
          saved.activeConversationId && conversations.some((entry) => entry.id === saved.activeConversationId)
            ? saved.activeConversationId
            : conversations[0].id;
        return {
          ...current,
          ...saved,
          conversations,
          activeConversationId,
          modelId: saved.modelId ?? current.modelId,
          memoryNotes: saved.memoryNotes ?? current.memoryNotes,
          terminalLines: saved.terminalLines ?? current.terminalLines,
          terminalHistory: saved.terminalHistory ?? current.terminalHistory,
          booted: saved.booted ?? current.booted,
        };
      },
      partialize: (state) => ({
        enabled: state.enabled,
        conversations: state.conversations,
        activeConversationId: state.activeConversationId,
        modelId: state.modelId,
        memoryNotes: state.memoryNotes,
        events: state.events,
        report: state.report,
        celebrated: state.celebrated,
        booted: state.booted,
        terminalLines: state.terminalLines,
        terminalHistory: state.terminalHistory,
      }),
    },
  ),
);

/** Fixes the first-install case: a persisted store with no active conversation. */
export function ensureConversation(): void {
  const state = useCoreStore.getState();
  if (state.activeConversationId) return;
  const first = state.conversations[0];
  if (first) state.selectConversation(first.id);
  else state.startConversation();
}

export { titleFrom };
