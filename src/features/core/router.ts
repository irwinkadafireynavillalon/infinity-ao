import { MODULES } from './modules';
import type { Message, Module, OrchestratorResult, ResultAction, TraceStage } from './types/core';

/** What the router decided to do with an input, before it is executed. */
export type Intent =
  | { kind: 'status' }
  | { kind: 'modules' }
  | { kind: 'terminal' }
  | { kind: 'audit' }
  | { kind: 'diagnostics' }
  | { kind: 'system' }
  | { kind: 'memory' }
  | { kind: 'help' }
  | { kind: 'activate'; module: Module }
  | { kind: 'deactivate'; module: Module }
  | { kind: 'open-module'; module: Module }
  | { kind: 'unknown'; text: string };

const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!.,;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Alias → module id, so "activa studio", "abre el terminal", "alpha" all resolve. */
const MODULE_ALIASES: Record<string, string> = {
  chatbot: 'chatbot',
  chat: 'chatbot',
  infinity: 'chatbot',
  orquestador: 'chatbot',
  studio: 'studio',
  taller: 'tools',
  tools: 'tools',
  herramientas: 'tools',
  sistema: 'sistema',
  archivos: 'archivos',
  files: 'archivos',
  explorador: 'archivos',
  browser: 'browser',
  navegador: 'browser',
  terminal: 'terminal',
  consola: 'terminal',
  mcp: 'mcp',
  skills: 'mcp',
  seguridad: 'seguridad',
  security: 'seguridad',
  media: 'media',
  multimedia: 'media',
  portal: 'portal',
  repositorios: 'portal',
  automation: 'automation',
  automatizacion: 'automation',
  alpha: 'alpha',
  alfa: 'alpha',
};

function findModuleIn(text: string): Module | undefined {
  const words = text.split(' ');
  for (const word of words) {
    const id = MODULE_ALIASES[word];
    if (id) return MODULES.find((mod) => mod.id === id);
  }
  // The full module name, for "abre el terminal universal local".
  return MODULES.find((mod) => text.includes(norm(mod.name)));
}

const has = (text: string, ...signals: string[]): boolean =>
  signals.some((signal) => text.includes(signal));

/**
 * The router: entry point of the document's flow (Entrada → análisis → motor → ejecución →
 * validación → resultado). It scores the request against a small, explicit signal table and
 * returns ONE intent — never a chain of if/else guesses. An input that matches nothing comes
 * back as `unknown` so the core can say so instead of pretending.
 */
export function route(rawInput: string): Intent {
  const text = norm(rawInput);
  if (!text) return { kind: 'unknown', text: rawInput };

  const moduleInText = findModuleIn(text);

  // Explicit state changes win over everything: "activa X" / "desactiva X".
  if (has(text, 'activ', 'encend', 'habilit')) {
    if (moduleInText) return { kind: 'activate', module: moduleInText };
    return { kind: 'modules' };
  }
  if (has(text, 'desactiv', 'apag', 'deshabilit')) {
    if (moduleInText) return { kind: 'deactivate', module: moduleInText };
    return { kind: 'modules' };
  }
  if (has(text, 'abre', 'abrir', 'muestra', 'mostrar', 'ver ', 'ir a') && moduleInText) {
    return { kind: 'open-module', module: moduleInText };
  }

  if (has(text, 'diagnost', 'chequeo', 'revisa todo', 'revision completa')) return { kind: 'diagnostics' };
  if (has(text, 'auditoria', 'seguridad', 'eventos', 'registro', 'log')) return { kind: 'audit' };
  if (has(text, 'terminal', 'consola', 'comando')) return { kind: 'terminal' };
  if (has(text, 'memoria', 'storage', 'almacenamiento interno')) return { kind: 'memory' };
  if (has(text, 'modulo', 'modules')) return { kind: 'modules' };
  if (has(text, 'estado', 'status', 'como va', 'como esta', 'resumen')) return { kind: 'status' };
  if (has(text, 'sistema', 'dispositivo', 'telefono', 'hardware', 'cpu', 'ram', 'red', 'bateria')) {
    return { kind: 'system' };
  }
  if (has(text, 'ayuda', 'help', 'que puedes', 'comandos', 'capacidades')) return { kind: 'help' };

  if (moduleInText) return { kind: 'open-module', module: moduleInText };

  return { kind: 'unknown', text: rawInput };
}

/** The six stages of the document's flow, each carrying what actually happened in it. */
export function buildStages(input: string, intent: Intent): TraceStage[] {
  const intentLabel = describeIntent(intent);
  return [
    { key: 'input', label: 'Entrada', detail: truncate(input, 42) },
    { key: 'analysis', label: 'Análisis', detail: intentLabel.analysis },
    { key: 'engine', label: 'Motor', detail: intentLabel.engine },
    { key: 'execution', label: 'Ejecución', detail: intentLabel.execution },
    { key: 'validation', label: 'Validación', detail: intentLabel.validation },
    { key: 'result', label: 'Resultado', detail: intentLabel.result },
  ];
}

function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

interface IntentLabel {
  analysis: string;
  engine: string;
  execution: string;
  validation: string;
  result: string;
}

function describeIntent(intent: Intent): IntentLabel {
  switch (intent.kind) {
    case 'status':
      return {
        analysis: 'consulta de estado del núcleo',
        engine: 'Núcleo local',
        execution: 'lectura del estado persistido',
        validation: 'integridad del registro',
        result: 'informe de estado',
      };
    case 'modules':
      return {
        analysis: 'inventario de módulos',
        engine: 'Núcleo local',
        execution: 'recuento de los 13 módulos',
        validation: 'estado contrastado',
        result: 'listado de módulos',
      };
    case 'terminal':
      return {
        analysis: 'apertura de consola',
        engine: 'Terminal local',
        execution: 'sesión de intérprete',
        validation: 'permisos locales',
        result: 'terminal lista',
      };
    case 'audit':
      return {
        analysis: 'lectura de auditoría',
        engine: 'Seguridad',
        execution: 'recorrido del registro',
        validation: 'niveles verificados',
        result: 'eventos auditados',
      };
    case 'diagnostics':
      return {
        analysis: 'diagnóstico completo',
        engine: 'Sistema',
        execution: 'recorrido de 13 módulos',
        validation: 'requisitos contrastados',
        result: 'informe de diagnóstico',
      };
    case 'system':
      return {
        analysis: 'telemetría del dispositivo',
        engine: 'Sistema',
        execution: 'lectura de hardware y red',
        validation: 'datos disponibles',
        result: 'telemetría',
      };
    case 'memory':
      return {
        analysis: 'consulta de memoria',
        engine: 'Núcleo local',
        execution: 'medición del almacén',
        validation: 'medición local',
        result: 'uso de memoria',
      };
    case 'help':
      return {
        analysis: 'consulta de capacidades',
        engine: 'Núcleo local',
        execution: 'catálogo de intenciones',
        validation: 'catálogo estático',
        result: 'capacidades disponibles',
      };
    case 'activate':
    case 'deactivate':
      return {
        analysis: `cambio de estado · ${intent.module.id}`,
        engine: 'Núcleo local',
        execution: intent.kind === 'activate' ? 'activación del módulo' : 'desactivación del módulo',
        validation: 'estado persistido',
        result: intent.kind === 'activate' ? 'módulo activo' : 'módulo inactivo',
      };
    case 'open-module':
      return {
        analysis: `apertura de ${intent.module.id}`,
        engine: 'Núcleo local',
        execution: 'resolución del módulo',
        validation: 'módulo existente',
        result: 'módulo listo',
      };
    case 'unknown':
      return {
        analysis: 'intención no reconocida',
        engine: 'Ninguno seleccionado',
        execution: 'detenida antes de ejecutar',
        validation: 'sin operación que validar',
        result: 'se requiere aclaración',
      };
  }
}

export function stageActions(intent: Intent): ResultAction[] {
  switch (intent.kind) {
    case 'modules':
      return [{ label: 'Ver módulos', kind: 'open-module' }];
    case 'terminal':
      return [{ label: 'Abrir terminal', kind: 'open-terminal' }];
    case 'audit':
      return [{ label: 'Ver auditoría', kind: 'open-module', moduleId: 'seguridad' }];
    case 'diagnostics':
      return [{ label: 'Abrir sistema', kind: 'open-system' }];
    case 'open-module':
      return [{ label: `Abrir ${intent.module.name}`, kind: 'open-module', moduleId: intent.module.id }];
    case 'activate':
    case 'deactivate':
      return [{ label: `Abrir ${intent.module.name}`, kind: 'open-module', moduleId: intent.module.id }];
    default:
      return [{ label: 'Repetir', kind: 'repeat' }];
  }
}

export function coreMessage(text: string, result: OrchestratorResult): Message {
  return {
    id: `core-${Date.now()}-${Math.round(Math.random() * 1e4)}`,
    role: 'core',
    text,
    at: Date.now(),
    result,
  };
}
