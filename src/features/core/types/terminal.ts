export type LineTone = 'input' | 'info' | 'ok' | 'warn' | 'error' | 'dim';

export interface TerminalLine {
  id: string;
  tone: LineTone;
  text: string;
}
