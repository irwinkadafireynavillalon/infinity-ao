import type { OrchestratorResult } from './core';

export type ChatRole = 'user' | 'infinity';

/** Why an answer never arrived — shown as text, never as an invented reply. */
export type ChatFailure =
  | 'sin_sesion'
  | 'sin_creditos'
  | 'limite_diario'
  | 'ia_no_habilitada'
  | 'sin_red'
  | 'sin_respuesta'
  | 'error_ia';

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  at: number;
  /** True while the model is still writing this message. */
  streaming?: boolean;
  /** A local operation the orchestrator ran for this message. */
  result?: OrchestratorResult;
  failure?: ChatFailure;
  /** How many images the user attached to this request. */
  imageCount?: number;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}
