import { MODULES } from '../modules';
import type { DeviceSnapshot } from '../types/device';
import type { MemoryNote, MemoryReference } from '../types/memory';

/**
 * The references the core hands the model with every turn: the device's real readings, its
 * modules and their true requirement states, and the notes the person saved. The screen and
 * the request both read them from here, so what a person sees is what was actually sent.
 */
export function referencesFor(
  device: DeviceSnapshot,
  enabled: Record<string, boolean>,
  memoryNotes: MemoryNote[],
): MemoryReference[] {
  const activeModules = MODULES.filter((mod) => enabled[mod.id]);
  return [
    {
      label: 'Dispositivo',
      value: `${device.model} · ${device.osName} ${device.osVersion} · ${device.arch}`,
    },
    {
      label: 'Red',
      value: device.online === null ? 'sin dato' : device.online ? device.connection : 'sin conexión',
    },
    {
      label: 'Memoria del dispositivo',
      value: device.totalMemoryMB ? `${(device.totalMemoryMB / 1024).toFixed(1)} GB` : 'sin dato',
    },
    { label: 'Módulos activos', value: `${activeModules.length} de ${MODULES.length}` },
    ...activeModules.slice(0, 6).map((mod) => ({
      label: mod.name,
      value: mod.requirements.every((req) => req.state === 'ok')
        ? 'todas sus capacidades listas'
        : mod.requirements
            .filter((req) => req.state !== 'ok')
            .map((req) => `${req.label}: ${req.state === 'missing' ? 'pendiente' : req.state}`)
            .join(' · '),
      moduleId: mod.id,
    })),
    ...(memoryNotes.length
      ? [
          {
            label: 'Notas guardadas',
            value:
              memoryNotes.length > 20
                ? `${memoryNotes.length} en memoria, se envían las 20 más recientes`
                : `${memoryNotes.length} en memoria, se envían todas`,
          },
        ]
      : []),
  ];
}
