import { useState } from 'react';

import { MODULES, findModule } from '../modules';
import { useCoreStore } from '../store/core-store';
import type { LineTone, TerminalLine } from '../types/terminal';
import type { DeviceSnapshot } from '../types/device';

let lineSeq = 0;
const line = (tone: LineTone, text: string): TerminalLine => ({
  id: `l-${Date.now()}-${lineSeq++}`,
  tone,
  text,
});

const BANNER = [
  'Infinity AO · Terminal Universal Local',
  'Intérprete del núcleo. Sesión en el dispositivo, sin shell externo.',
  'Escribe «ayuda» para ver los comandos.',
];

/**
 * The local terminal's interpreter. Every command resolves against the SAME core store the
 * orchestrator writes, so "activar terminal" here and "activa Terminal" in the console are
 * one operation with one outcome — the document's anti-duplication rule.
 */
export function useTerminal(device: DeviceSnapshot) {
  const [lines, setLines] = useState<TerminalLine[]>(() => BANNER.map((text) => line('dim', text)));
  const [history, setHistory] = useState<string[]>([]);
  const enabled = useCoreStore((state) => state.enabled);
  const events = useCoreStore((state) => state.events);
  const messages = useCoreStore((state) => state.messages);
  const record = useCoreStore((state) => state.record);
  const setModule = useCoreStore((state) => state.setModule);
  const clearEvents = useCoreStore((state) => state.clearEvents);
  const runDiagnostics = useCoreStore((state) => state.runDiagnostics);

  const prompt = 'kdf@infinity:~$';

  const print = (tone: LineTone, ...texts: string[]): void => {
    setLines((current) => [...current, ...texts.map((text) => line(tone, text))]);
  };

  const run = (raw: string): void => {
    const input = raw.trim();
    if (!input) return;

    setHistory((current) => [input, ...current].slice(0, 40));
    print('input', `${prompt} ${input}`);

    const [command, ...args] = input.toLowerCase().split(/\s+/);
    const argument = args.join(' ');

    switch (command) {
      case 'ayuda':
      case 'help': {
        print('info', 'Comandos del núcleo:');
        print('dim', '  status              estado del núcleo');
        print('dim', '  modulos             los 13 módulos y su estado');
        print('dim', '  sistema             hardware y conectividad');
        print('dim', '  memoria             uso del almacén local');
        print('dim', '  activar <módulo>    enciende un módulo');
        print('dim', '  desactivar <módulo> apaga un módulo');
        print('dim', '  eventos             últimos eventos de auditoría');
        print('dim', '  diagnostico         recorre los módulos');
        print('dim', '  limpiar             vacía la consola');
        print('dim', '  purge               vacía el registro de auditoría');
        break;
      }
      case 'status': {
        const active = MODULES.filter((mod) => enabled[mod.id]).length;
        print('ok', '[OK]   Núcleo 4.2 activo · local-first');
        print('info', `[INFO] Módulos: ${active}/${MODULES.length}`);
        print('info', `[INFO] Eventos: ${events.length}`);
        print('info', `[INFO] Red: ${device.online === null ? 'sin dato' : device.online ? device.connection : 'sin conexión'}`);
        print('info', `[INFO] Dispositivo: ${device.model} · ${device.osName} ${device.osVersion}`);
        break;
      }
      case 'modulos':
      case 'modules': {
        print('info', `Inventario · ${MODULES.length} módulos oficiales`);
        for (const mod of MODULES) {
          const on = enabled[mod.id];
          print(on ? 'ok' : 'dim', `  ${on ? '●' : '○'} ${String(mod.number).padStart(2, '0')}  ${mod.name.padEnd(14)} ${mod.category}`);
        }
        break;
      }
      case 'sistema':
      case 'system': {
        print('info', `Modelo      ${device.model}`);
        print('info', `Sistema     ${device.osName} ${device.osVersion}`);
        print('info', `Arquitectura ${device.arch}`);
        print('info', `Memoria     ${device.totalMemoryMB ? `${(device.totalMemoryMB / 1024).toFixed(1)} GB` : 'sin dato'}`);
        print('info', `Conexión    ${device.connection}`);
        break;
      }
      case 'memoria':
      case 'memory': {
        print('info', `Eventos      ${events.length}`);
        print('info', `Mensajes     ${messages.length}`);
        print('info', `Módulos      ${MODULES.length} persistidos`);
        break;
      }
      case 'activar':
      case 'desactivar': {
        const wantsActive = command === 'activar';
        if (!argument) {
          print('error', `[ERROR] Falta el módulo: ${command} <módulo>`);
          break;
        }
        const mod = findModule(argument) ?? MODULES.find((item) => item.name.toLowerCase().includes(argument));
        if (!mod) {
          print('error', `[ERROR] Módulo desconocido: ${argument}`);
          print('dim', '  Escribe «modulos» para ver los identificadores válidos.');
          break;
        }
        setModule(mod.id, wantsActive);
        print('ok', `[OK]   ${mod.name} ${wantsActive ? 'activado' : 'desactivado'}`);
        break;
      }
      case 'eventos':
      case 'events': {
        if (events.length === 0) {
          print('warn', '[WARN] El registro está vacío.');
          break;
        }
        for (const ev of events.slice(0, 8)) {
          print(ev.level === 'error' ? 'error' : ev.level === 'warn' ? 'warn' : 'dim', `[${ev.level.toUpperCase()}] ${ev.title}`);
        }
        break;
      }
      case 'diagnostico':
      case 'diagnose': {
        runDiagnostics(device, false);
        print('ok', '[OK]   Diagnóstico completo ejecutado');
        break;
      }
      case 'limpiar':
      case 'clear': {
        setLines([]);
        break;
      }
      case 'purge': {
        clearEvents();
        print('warn', '[WARN] Registro de auditoría purgado');
        break;
      }
      default:
        print('error', `[ERROR] Comando no reconocido: ${command}`);
        print('dim', '  Escribe «ayuda».');
    }

    record('info', 'terminal', `Comando: ${command}`, input.slice(0, 90));
  };

  return { lines, history, prompt, run };
}
