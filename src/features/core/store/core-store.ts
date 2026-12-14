import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';
import { MODULES, findModule } from '../modules';
import { buildStages, route, stageActions } from '../router';
import type { DeviceSnapshot } from '../types/device';
import type { TerminalLine } from '../types/terminal';
import type {
  AuditEvent,
  DiagnosticsReport,
  EventLevel,
  EventSource,
  Message,
  OrchestratorResult,
} from '../types/core';

/** The console's scrollback is capped so a long session can never bloat persisted storage. */
const MAX_TERMINAL_LINES = 400;

const MAX_EVENTS = 200;

type ModuleStates = Record<string, boolean>;

interface CoreState {
  /** Which modules are switched on. Seed: the ones this build genuinely implements. */
  enabled: ModuleStates;
  messages: Message[];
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

function seedMessages(): Message[] {
  return [
    {
      id: nextId('msg'),
      role: 'core',
      at: Date.now() - 1000 * 60 * 4,
      text: 'Núcleo en marcha. Pídeme una operación y la enrutaré al motor adecuado: «estado», «activa Studio», «diagnóstico», «abre el terminal».',
    },
  ];
}

/** The console's opening lines, persisted like the rest of the session. */
function seedTerminal(): TerminalLine[] {
  return [
    'Infinity AO · Terminal Universal Local',
    'Intérprete del núcleo. Sesión en el dispositivo, sin shell externo.',
    'Escribe «ayuda» para ver los comandos.',
  ].map((text, index) => ({ id: `l-seed-${index}`, tone: 'dim' as const, text }));
}

export const useCoreStore = create<CoreState>()(
  persist(
    (set, get) => ({
      enabled: SEED_ENABLED,
      messages: seedMessages(),
      events: seedEvents(),
      report: null,
      celebrated: false,
      pendingCommand: null,
      booted: false,
      terminalLines: seedTerminal(),
      terminalHistory: [],

      enterCore: () => set({ booted: true }),

      record: (level, source, title, detail, moduleId) =>
        set((state) => ({
          events: [
            { id: nextId('ev'), at: Date.now(), level, source, title, detail, moduleId },
            ...state.events,
          ].slice(0, MAX_EVENTS),
        })),

      send: (input, device) => {
        const trimmed = input.trim();
        if (!trimmed) return;

        const userMessage: Message = {
          id: nextId('msg'),
          role: 'user',
          text: trimmed,
          at: Date.now(),
        };

        const intent = route(trimmed);
        const stages = buildStages(trimmed, intent);
        let result: OrchestratorResult;

        switch (intent.kind) {
          case 'status': {
            const active = MODULES.filter((mod) => get().enabled[mod.id]).length;
            const total = MODULES.length;
            result = {
              engine: 'Núcleo local',
              local: true,
              stages,
              level: 'ok',
              body: [
                `Núcleo 4.2 · ${device.model}`,
                `${active} de ${total} módulos activos`,
                `Red: ${device.online === null ? 'sin dato' : device.online ? 'conectada' : 'sin conexión (modo local)'}`,
                `Memoria local: ${get().events.length} eventos registrados`,
                '',
                'Todo lo que responde este núcleo se ejecuta en el dispositivo.',
              ].join('\n'),
              actions: [
                { label: 'Ver módulos', kind: 'open-module' },
                { label: 'Abrir sistema', kind: 'open-system' },
              ],
            };
            break;
          }
          case 'modules': {
            const enabled = get().enabled;
            const active = MODULES.filter((mod) => enabled[mod.id]);
            result = {
              engine: 'Núcleo local',
              local: true,
              stages,
              level: 'info',
              body: [
                `${active.length} de ${MODULES.length} activos`,
                '',
                ...MODULES.map((mod) => `${enabled[mod.id] ? '●' : '○'} ${String(mod.number).padStart(2, '0')}  ${mod.name}`),
              ].join('\n'),
              actions: [{ label: 'Ver módulos', kind: 'open-module' }],
            };
            break;
          }
          case 'terminal':
            result = {
              engine: 'Terminal local',
              local: true,
              stages,
              level: 'ok',
              body: 'Terminal listo. Comandos disponibles: status, modulos, sistema, memoria, activar, desactivar, eventos, limpiar, ayuda.\n\nEscribe «ayuda» dentro de la consola para la lista completa.',
              actions: [{ label: 'Abrir terminal', kind: 'open-terminal' }],
            };
            break;
          case 'audit': {
            const recent = get().events.slice(0, 6);
            result = {
              engine: 'Seguridad',
              local: true,
              stages,
              level: 'ok',
              body: [
                `${get().events.length} eventos en el registro`,
                '',
                ...recent.map((ev) => `[${ev.level.toUpperCase()}] ${ev.title} — ${ev.source}`),
              ].join('\n'),
              actions: [{ label: 'Ver auditoría', kind: 'open-module', moduleId: 'seguridad' }],
            };
            break;
          }
          case 'diagnostics': {
            get().runDiagnostics(device, false);
            const report = get().report;
            const findings = report?.findings ?? [];
            result = {
              engine: 'Sistema',
              local: true,
              stages,
              level: findings.some((f) => f.level === 'warn') ? 'warn' : 'ok',
              body: [
                `Diagnóstico completo · ${report?.modulesChecked ?? MODULES.length} módulos recorridos`,
                `${report?.modulesActive ?? 0} activos · ${findings.length} hallazgos`,
                '',
                ...findings.map((f) => `[${f.level.toUpperCase()}] ${f.text}`),
              ].join('\n'),
              actions: [{ label: 'Abrir sistema', kind: 'open-system' }],
            };
            break;
          }
          case 'system':
            result = {
              engine: 'Sistema',
              local: true,
              stages,
              level: 'ok',
              body: [
                `${device.model}`,
                `${device.osName} ${device.osVersion} · ${device.arch}`,
                `Memoria total: ${device.totalMemoryMB ? `${(device.totalMemoryMB / 1024).toFixed(1)} GB` : 'sin dato'}`,
                `Conexión: ${device.connection}`,
                '',
                device.online === false
                  ? 'Sin red: el núcleo sigue operativo en modo local.'
                  : 'Telemetría leída del dispositivo en este momento.',
              ].join('\n'),
              actions: [{ label: 'Abrir sistema', kind: 'open-system' }],
            };
            break;
          case 'memory':
            result = {
              engine: 'Núcleo local',
              local: true,
              stages,
              level: 'ok',
              body: [
                `Eventos: ${get().events.length} de ${MAX_EVENTS} registros`,
                `Mensajes: ${get().messages.length}`,
                `Módulos persistidos: ${MODULES.length}`,
                '',
                'Todo se guarda en el almacén local del dispositivo y sobrevive al cierre.',
              ].join('\n'),
              actions: [{ label: 'Purgar eventos', kind: 'open-module', moduleId: 'seguridad' }],
            };
            break;
          case 'help':
            result = {
              engine: 'Núcleo local',
              local: true,
              stages,
              level: 'info',
              body: [
                'Operaciones que puedo enrutar hoy:',
                '· «estado» — informe del núcleo',
                '· «módulos» — inventario de los 13',
                '· «activa Terminal» — enciende un módulo',
                '· «diagnóstico» — recorre los módulos',
                '· «auditoría» — últimos eventos',
                '· «sistema» — hardware y red',
                '· «abre Studio» — abre un módulo',
              ].join('\n'),
              actions: [{ label: 'Repetir', kind: 'repeat' }],
            };
            break;
          case 'activate':
          case 'deactivate': {
            const active = intent.kind === 'activate';
            get().setModule(intent.module.id, active);
            result = {
              engine: 'Núcleo local',
              local: true,
              stages,
              level: 'ok',
              body: active
                ? `${intent.module.name} activado. Sus capacidades quedan disponibles para el orquestador.`
                : `${intent.module.name} desactivado. El orquestador dejará de asignarle operaciones.`,
              actions: [
                { label: `Abrir ${intent.module.name}`, kind: 'open-module', moduleId: intent.module.id },
              ],
            };
            break;
          }
          case 'open-module':
            result = {
              engine: 'Núcleo local',
              local: true,
              stages,
              level: 'ok',
              body: `${intent.module.name} · ${intent.module.category}\n\n${intent.module.summary}`,
              actions: [
                { label: `Abrir ${intent.module.name}`, kind: 'open-module', moduleId: intent.module.id },
              ],
            };
            break;
          case 'unknown':
            result = {
              engine: 'Ninguno',
              local: true,
              stages,
              level: 'error',
              body: [
                'No reconocí una operación en esa entrada, así que no ejecuté nada.',
                '',
                'Prueba con: «estado», «módulos», «diagnóstico», «activa Terminal» o «ayuda».',
              ].join('\n'),
              actions: [
                { label: 'Ver capacidades', kind: 'repeat' },
              ],
            };
            break;
        }

        get().record(
          result.level === 'error' ? 'error' : result.level === 'warn' ? 'warn' : 'info',
          'orquestador',
          `Operación: ${intent.kind === 'unknown' ? 'no reconocida' : intent.kind}`,
          `«${trimmed.slice(0, 90)}» → ${result.engine}`,
          intent.kind === 'activate' || intent.kind === 'deactivate' || intent.kind === 'open-module'
            ? intent.module.id
            : undefined,
        );

        const coreMessage: Message = {
          id: nextId('msg'),
          role: 'core',
          at: Date.now(),
          text: '',
          result: { ...result, actions: result.actions.length ? result.actions : stageActions(intent) },
        };

        set((state) => ({
          messages: [...state.messages, userMessage, coreMessage].slice(-40),
        }));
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

        set({
          report,
          celebrated: celebrate ? true : get().celebrated,
        });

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

      reset: () =>
        set({
          enabled: SEED_ENABLED,
          messages: seedMessages(),
          events: seedEvents(),
          report: null,
          celebrated: false,
          pendingCommand: null,
          booted: false,
          terminalLines: seedTerminal(),
          terminalHistory: [],
        }),
    }),
    {
      name: 'infinity-core',
      storage: createJSONStorage(() => zustandStorage),
      // A session saved by an earlier build has no console fields; without a merge that
      // fills them from the seed, the terminal would open to `undefined` and blank.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<CoreState>;
        return {
          ...current,
          ...saved,
          terminalLines: saved.terminalLines ?? current.terminalLines,
          terminalHistory: saved.terminalHistory ?? current.terminalHistory,
          booted: saved.booted ?? current.booted,
        };
      },
      partialize: (state) => ({
        enabled: state.enabled,
        messages: state.messages,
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
