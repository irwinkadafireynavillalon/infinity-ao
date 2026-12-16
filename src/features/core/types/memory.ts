/** A fact the person wrote down for Infinity to remember and quote back in the conversation. */
export interface MemoryNote {
  id: string;
  /** What the note says, in the person's own words. */
  text: string;
  at: number;
  /** Which part of the console it came from, so the list can say where it was written. */
  origin: 'chat' | 'manual';
}

/** One read-only reference the core hands the model with every turn: a real, current value. */
export interface MemoryReference {
  label: string;
  value: string;
  /** The module this reference belongs to, when it belongs to one. */
  moduleId?: string;
}
