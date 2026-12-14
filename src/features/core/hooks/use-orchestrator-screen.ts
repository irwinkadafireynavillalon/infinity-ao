import { useEffect, useRef, useState } from 'react';

import { MODULES } from '../modules';
import { useCoreStore } from '../store/core-store';
import { useDevice } from './use-device';

const SUGGESTIONS = [
  { label: 'Estado del núcleo', input: 'estado' },
  { label: 'Inventario de módulos', input: 'módulos' },
  { label: 'Diagnóstico completo', input: 'diagnóstico' },
  { label: 'Abrir terminal', input: 'abre el terminal' },
] as const;

/** Screen logic for the orchestrator console: input state, submit, and the live shell numbers. */
export function useOrchestratorScreen() {
  const device = useDevice();
  const send = useCoreStore((state) => state.send);
  const messages = useCoreStore((state) => state.messages);
  const enabled = useCoreStore((state) => state.enabled);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const activeCount = MODULES.filter((mod) => enabled[mod.id]).length;

  const submit = (value: string): void => {
    const input = value.trim();
    if (!input || busy) return;
    setBusy(true);
    setDraft('');
    // A short, real settle so the trace has a moment to draw into: the router runs
    // synchronously, but a result that appears in 0 ms has no routing to watch.
    timer.current = setTimeout(() => {
      send(input, device);
      setBusy(false);
    }, 260);
  };

  return {
    device,
    messages,
    draft,
    setDraft,
    submit,
    busy,
    suggestions: SUGGESTIONS,
    activeCount,
    totalModules: MODULES.length,
  };
}
