import { MODULES, findModule } from '../modules';
import { useCoreStore } from '../store/core-store';
import type { LineTone, TerminalLine } from '../types/terminal';
import type { DeviceSnapshot } from '../types/device';

/** A module by its id, its document number ("2", "02") or a piece of its name. */
function resolveModule(argument: string) {
  const needle = argument.trim().toLowerCase();
  if (!needle) return undefined;
  return (
    findModule(needle) ??
    MODULES.find((mod) => String(mod.number) === needle || String(mod.number).padStart(2, '0') === needle) ??
    MODULES.find((mod) => mod.name.toLowerCase().includes(needle))
  );
}

let lineSeq = 0;
const line = (tone: LineTone, text: string): TerminalLine => ({
  id: `l-${Date.now()}-${lineSeq++}`,
  tone,
  text,
});

/**
 * The local terminal's interpreter. It runs against the SAME core store the orchestrator
 * writes — "activar terminal" here and "activa Terminal" in the console are one operation with
 * one outcome (the document's anti-duplication rule).
 *
 * The scrollback lives in that store too, not in component state: closing the screen or the app
 * returns you to the same session, the way a terminal is supposed to behave. Only the draft
 * text is local, because it belongs to the screen you are typing in.
 */
export function useTerminal(device: DeviceSnapshot) {
  const terminalLines = useCoreStore((state) => state.terminalLines);
  const terminalHistory = useCoreStore((state) => state.terminalHistory);
  const appendTerminalLines = useCoreStore((state) => state.appendTerminalLines);
  const clearTerminalLines = useCoreStore((state) => state.clearTerminalLines);
  const pushTerminalCommand = useCoreStore((state) => state.pushTerminalCommand);
  const enabled = useCoreStore((state) => state.enabled);
  const events = useCoreStore((state) => state.events);
  const conversationCount = useCoreStore((state) => state.conversations.length);
  const report = useCoreStore((state) => state.report);
  const record = useCoreStore((state) => state.record);
  const setModule = useCoreStore((state) => state.setModule);
  const toggleModule = useCoreStore((state) => state.toggleModule);
  const clearEvents = useCoreStore((state) => state.clearEvents);
  const runDiagnostics = useCoreStore((state) => state.runDiagnostics);

  const prompt = 'kdf@infinity:~$';
  const activeCount = MODULES.filter((mod) => enabled[mod.id]).length;

  const run = (raw: string): void => {
    const input = raw.trim();
    if (!input) return;

    const [command, ...args] = input.toLowerCase().split(/\s+/);
    const argument = args.join(' ');

    // Build the whole answer first and append it in ONE write: a command that prints twelve
    // lines would otherwise re-render twelve times mid-command.
    const out: TerminalLine[] = [line('input', `${prompt} ${input}`)];
    const print = (tone: LineTone, ...texts: string[]): void => {
      out.push(...texts.map((text) => line(tone, text)));
    };

    switch (command) {
      case 'ayuda':
      case 'help': {
        print('info', 'Comandos del núcleo:');
        print('dim', '  status              estado del núcleo');
        print('dim', '  modulos             los 13 módulos y su estado');
        print('dim', '  modulo <n>          ficha completa de un módulo');
        print('dim', '  sistema             hardware y conectividad');
        print('dim', '  memoria             uso del almacén local');
        print('dim', '  activar <módulo>    enciende un módulo');
        print('dim', '  desactivar <módulo> apaga un módulo');
        print('dim', '  alternar <módulo>   invierte su estado');
        print('dim', '  eventos             últimos eventos de auditoría');
        print('dim', '  diagnostico         recorre los módulos');
        print('dim', '  informe             último informe de diagnóstico');
        print('dim', '  limpiar             vacía la consola');
        print('dim', '  purge               vacía el registro de auditoría');
        break;
      }
      case 'status': {
        print('ok', '[OK]   Núcleo 4.2 activo · local-first');
        print('info', `[INFO] Módulos: ${activeCount}/${MODULES.length}`);
        print('info', `[INFO] Eventos: ${events.length}`);
        print('info', `[INFO] Red: ${device.online === null ? 'sin dato' : device.online ? device.connection : 'sin conexión'}`);
        print('info', `[INFO] Dispositivo: ${device.model} · ${device.osName} ${device.osVersion}`);
        break;
      }
      case 'modulos':
      case 'modules': {
        print('info', `Inventario · ${MODULES.length} módulos oficiales · ${activeCount} activos`);
        for (const mod of MODULES) {
          const on = enabled[mod.id];
          print(on ? 'ok' : 'dim', `  ${on ? '●' : '○'} ${String(mod.number).padStart(2, '0')}  ${mod.name.padEnd(14)} ${mod.category}`);
        }
        break;
      }
      case 'modulo':
      case 'module': {
        const mod = resolveModule(argument);
        if (!mod) {
          print('error', '[ERROR] Uso: modulo <número | nombre>');
          break;
        }
        print('info', `${String(mod.number).padStart(2, '0')} · ${mod.name} — ${mod.category}`);
        print(enabled[mod.id] ? 'ok' : 'dim', `  estado     ${enabled[mod.id] ? 'activo' : 'apagado'}`);
        print('dim', `  ${mod.summary}`);
        print('dim', '  capacidades:');
        for (const capability of mod.capabilities) print('dim', `    · ${capability}`);
        print('dim', '  requisitos:');
        for (const req of mod.requirements) {
          const tone: LineTone = req.state === 'ok' ? 'ok' : req.state === 'offline' ? 'dim' : 'warn';
          print(tone, `    ${req.state === 'ok' ? '✓' : '!'} ${req.label}${req.note ? ` — ${req.note}` : ''}`);
        }
        break;
      }
      case 'sistema':
      case 'system': {
        print('info', `Modelo       ${device.model}`);
        print('info', `Sistema      ${device.osName} ${device.osVersion}`);
        print('info', `Arquitectura ${device.arch}`);
        print('info', `Memoria      ${device.totalMemoryMB ? `${(device.totalMemoryMB / 1024).toFixed(1)} GB` : 'sin dato'}`);
        print('info', `Conexión     ${device.connection}`);
        break;
      }
      case 'memoria':
      case 'memory': {
        print('info', `Eventos      ${events.length}`);
        print('info', `Conversac.   ${conversationCount}`);
        print('info', `Módulos      ${MODULES.length} persistidos`);
        print('info', `Consola      ${terminalLines.length} líneas`);
        print('info', `Historial    ${terminalHistory.length} comandos`);
        break;
      }
      case 'activar':
      case 'desactivar':
      case 'alternar': {
        if (!argument) {
          print('error', `[ERROR] Falta el módulo: ${command} <módulo>`);
          break;
        }
        const mod = resolveModule(argument);
        if (!mod) {
          print('error', `[ERROR] Módulo desconocido: ${argument}`);
          print('dim', '  Escribe «modulos» para ver los identificadores válidos.');
          break;
        }
        if (command === 'alternar') {
          const next = !enabled[mod.id];
          toggleModule(mod.id);
          print('ok', `[OK]   ${mod.name} ${next ? 'activado' : 'desactivado'}`);
          break;
        }
        const wantsActive = command === 'activar';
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
        for (const ev of events.slice(0, 10)) {
          const stamp = new Date(ev.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
          print(ev.level === 'error' ? 'error' : ev.level === 'warn' ? 'warn' : 'dim', `[${stamp}] ${ev.title}`);
        }
        if (events.length > 10) print('dim', `  … y ${events.length - 10} eventos más`);
        break;
      }
      case 'diagnostico':
      case 'diagnose': {
        runDiagnostics(device, false);
        print('ok', '[OK]   Diagnóstico completo ejecutado');
        print('dim', '  Escribe «informe» para ver el resultado.');
        break;
      }
      case 'informe':
      case 'report': {
        if (!report) {
          print('warn', '[WARN] Aún no hay informe. Ejecuta «diagnostico».');
          break;
        }
        const stamp = new Date(report.at).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
        print('info', `Informe ${stamp} · ${report.modulesChecked} módulos · ${report.findings.length} hallazgos`);
        for (const finding of report.findings.slice(0, 12)) {
          print(finding.level === 'warn' ? 'warn' : 'dim', `  ${finding.text}`);
        }
        if (report.findings.length > 12) print('dim', `  … y ${report.findings.length - 12} hallazgos más`);
        break;
      }
      case 'limpiar':
      case 'clear': {
        clearTerminalLines();
        pushTerminalCommand(input);
        record('info', 'terminal', 'Consola vaciada', 'Se limpió el scrollback del terminal');
        return;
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

    appendTerminalLines(out);
    pushTerminalCommand(input);
    record('info', 'terminal', `Comando: ${command}`, input.slice(0, 90));
  };

  return { lines: terminalLines, history: terminalHistory, prompt, run };
}
