/** A requirement a module declares, with its TRUE state — never "available" when it is not. */
export type RequirementState = 'ok' | 'missing' | 'offline' | 'runtime';

export interface Requirement {
  label: string;
  state: RequirementState;
  /** What the person can do about it, when there is something to do. */
  note?: string;
}

export type ModuleState = 'active' | 'inactive' | 'needs';

export interface Module {
  id: string;
  /** The document's own module number (1–13), shown in monospace. */
  number: number;
  name: string;
  /** The document's category line for the module. */
  category: string;
  summary: string;
  /** SF Symbol name (iOS). Android falls back to `md`. */
  sf: string;
  md: string;
  /** True only for ALPHA Ω: it colors the ficha violet, never gold. */
  violet?: boolean;
  requirements: Requirement[];
  capabilities: string[];
  /** The document's minimum interface inventory for the module (§7.1.3), in its order. */
  subInterfaces: string[];
  /** The one implemented operation offered on the detail screen. */
  primaryAction: {
    label: string;
    /** What the button does — a real handler, keyed by module id in the store. */
    kind: 'terminal' | 'diagnostics' | 'events' | 'status' | 'chat' | 'audit' | 'catalog' | 'resource';
  };
}

export interface TraceStage {
  key: 'input' | 'analysis' | 'engine' | 'execution' | 'validation' | 'result';
  label: string;
  /** The concrete detail for this stage, in monospace-ready text. */
  detail: string;
}

export type ResultLevel = 'ok' | 'info' | 'warn' | 'error';

export interface OrchestratorResult {
  /** The engine the router chose. */
  engine: string;
  /** True when it ran on the device with no network. */
  local: boolean;
  stages: TraceStage[];
  body: string;
  level: ResultLevel;
  /** Follow-up operations rendered as actions on the result panel. */
  actions: ResultAction[];
}

export interface ResultAction {
  label: string;
  kind: 'open-module' | 'open-terminal' | 'repeat' | 'copy' | 'open-system';
  moduleId?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'core';
  text: string;
  at: number;
  result?: OrchestratorResult;
}

export type EventLevel = 'info' | 'ok' | 'warn' | 'error';
export type EventSource = 'orquestador' | 'módulo' | 'terminal' | 'sistema';

export interface AuditEvent {
  id: string;
  at: number;
  level: EventLevel;
  source: EventSource;
  title: string;
  detail: string;
  moduleId?: string;
}

export interface DiagnosticsReport {
  at: number;
  modulesChecked: number;
  modulesActive: number;
  findings: { moduleId: string; text: string; level: EventLevel }[];
}
