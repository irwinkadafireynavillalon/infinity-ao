import { MODULES, findModule } from '../modules';
import type { Intent } from '../router';
import type { AuditEvent, DiagnosticsReport, OrchestratorResult, ResultAction } from '../types/core';
import type { DeviceSnapshot } from '../types/device';

export interface OperationContext {
  enabled: Record<string, boolean>;
  events: AuditEvent[];
  maxEvents: number;
  report: DiagnosticsReport | null;
  messageCount: number;
  device: DeviceSnapshot;
}

const openModule = (id: string, label?: string): ResultAction[] => [
  { label: label ?? `Abrir ${findModule(id)?.name ?? id}`, kind: 'open-module', moduleId: id },
];

/**
 * Turns a routed intent into the document's result — engine, the six trace stages, the body a
 * person reads, and the follow-up operations. Pure: everything it needs is passed in, so the
 * same intent always yields the same answer, and the chat, the terminal and a module screen
 * cannot disagree about what the core said.
 */
export function buildResult(intent: Intent, ctx: OperationContext, stages: OrchestratorResult['stages']): OrchestratorResult {
  switch (intent.kind) {
    case 'status': {
      const active = MODULES.filter((mod) => ctx.enabled[mod.id]).length;
      return {
        engine: 'Núcleo local',
        local: true,
        stages,
        level: 'ok',
        body: [
          `Núcleo 4.2 · ${ctx.device.model}`,
          `${active} de ${MODULES.length} módulos activos`,
          `Red: ${ctx.device.online === null ? 'sin dato' : ctx.device.online ? 'conectada' : 'sin conexión (modo local)'}`,
          `Memoria local: ${ctx.events.length} eventos registrados`,
          '',
          'Todo lo que responde este núcleo se ejecuta en el dispositivo.',
        ].join('\n'),
        actions: [...openModule('sistema', 'Abrir sistema'), { label: 'Ver módulos', kind: 'open-module' }],
      };
    }
    case 'modules': {
      const active = MODULES.filter((mod) => ctx.enabled[mod.id]);
      return {
        engine: 'Núcleo local',
        local: true,
        stages,
        level: 'info',
        body: [
          `${active.length} de ${MODULES.length} activos`,
          '',
          ...MODULES.map(
            (mod) => `${ctx.enabled[mod.id] ? '●' : '○'} ${String(mod.number).padStart(2, '0')}  ${mod.name}`,
          ),
        ].join('\n'),
        actions: [{ label: 'Ver módulos', kind: 'open-module' }],
      };
    }
    case 'terminal':
      return {
        engine: 'Terminal local',
        local: true,
        stages,
        level: 'ok',
        body:
          'Terminal listo. Comandos disponibles: status, modulos, sistema, memoria, activar, desactivar, eventos, limpiar, ayuda.\n\nEscribe «ayuda» dentro de la consola para la lista completa.',
        actions: [{ label: 'Abrir terminal', kind: 'open-terminal' }],
      };
    case 'audit': {
      const recent = ctx.events.slice(0, 6);
      return {
        engine: 'Seguridad',
        local: true,
        stages,
        level: 'ok',
        body: [
          `${ctx.events.length} eventos en el registro`,
          '',
          ...recent.map((ev) => `[${ev.level.toUpperCase()}] ${ev.title} — ${ev.source}`),
        ].join('\n'),
        actions: openModule('seguridad', 'Ver auditoría'),
      };
    }
    case 'diagnostics': {
      const findings = ctx.report?.findings ?? [];
      return {
        engine: 'Sistema',
        local: true,
        stages,
        level: findings.some((finding) => finding.level === 'warn') ? 'warn' : 'ok',
        body: [
          `Diagnóstico completo · ${ctx.report?.modulesChecked ?? MODULES.length} módulos recorridos`,
          `${ctx.report?.modulesActive ?? 0} activos · ${findings.length} hallazgos`,
          '',
          ...findings.map((finding) => `[${finding.level.toUpperCase()}] ${finding.text}`),
        ].join('\n'),
        actions: [{ label: 'Abrir sistema', kind: 'open-system' }],
      };
    }
    case 'system':
      return {
        engine: 'Sistema',
        local: true,
        stages,
        level: 'ok',
        body: [
          ctx.device.model,
          `${ctx.device.osName} ${ctx.device.osVersion} · ${ctx.device.arch}`,
          `Memoria total: ${ctx.device.totalMemoryMB ? `${(ctx.device.totalMemoryMB / 1024).toFixed(1)} GB` : 'sin dato'}`,
          `Conexión: ${ctx.device.connection}`,
          '',
          ctx.device.online === false
            ? 'Sin red: el núcleo sigue operativo en modo local.'
            : 'Telemetría leída del dispositivo en este momento.',
        ].join('\n'),
        actions: [{ label: 'Abrir sistema', kind: 'open-system' }],
      };
    case 'memory':
      return {
        engine: 'Núcleo local',
        local: true,
        stages,
        level: 'ok',
        body: [
          `Eventos: ${ctx.events.length} de ${ctx.maxEvents} registros`,
          `Mensajes: ${ctx.messageCount}`,
          `Módulos persistidos: ${MODULES.length}`,
          '',
          'Todo se guarda en el almacén local del dispositivo y sobrevive al cierre.',
        ].join('\n'),
        actions: openModule('seguridad'),
      };
    case 'help':
      return {
        engine: 'Núcleo local',
        local: true,
        stages,
        level: 'info',
        body: [
          'Operaciones que ejecuto en el dispositivo, sin modelo:',
          '· «estado» — informe del núcleo',
          '· «módulos» — inventario de los 13',
          '· «activa Terminal» — enciende un módulo',
          '· «diagnóstico» — recorre los módulos',
          '· «auditoría» — últimos eventos',
          '· «sistema» — hardware y red',
          '· «abre Studio» — abre un módulo',
          '',
          'Todo lo demás lo conversa el modelo, y puede pedirme una operación.',
        ].join('\n'),
        actions: [{ label: 'Abrir terminal', kind: 'open-terminal' }],
      };
    case 'activate':
    case 'deactivate': {
      const active = intent.kind === 'activate';
      return {
        engine: 'Núcleo local',
        local: true,
        stages,
        level: 'ok',
        body: active
          ? `${intent.module.name} activado. Sus capacidades quedan disponibles para el orquestador.`
          : `${intent.module.name} desactivado. El orquestador dejará de asignarle operaciones.`,
        actions: openModule(intent.module.id),
      };
    }
    case 'open-module':
      return {
        engine: 'Núcleo local',
        local: true,
        stages,
        level: 'ok',
        body: `${intent.module.name} · ${intent.module.category}\n\n${intent.module.summary}`,
        actions: openModule(intent.module.id),
      };
    case 'unknown':
      return {
        engine: 'Modelo de lenguaje',
        local: false,
        stages,
        level: 'info',
        body: '',
        actions: [],
      };
  }
}
