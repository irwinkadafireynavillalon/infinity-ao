import type { Module } from './types/core';

/**
 * The 13 official modules of INFINITY AO, in the document's own order and categories.
 *
 * Each one declares its requirements HONESTLY (documento maestro §7.1.9, regla de veracidad
 * del estado): a module whose runtime is not in this build says so, and offers the recovery
 * path instead of pretending. What this build genuinely implements is marked `ok` and backed
 * by a real handler in the store; everything else is `runtime`, `missing` or `offline`.
 *
 * `subInterfaces` is the document's own minimum inventory (§7.1.3), verbatim and in its order.
 */
export const MODULES: Module[] = [
  {
    id: 'chatbot',
    number: 1,
    name: 'Chatbot IA',
    category: 'Orquestación conversacional',
    summary:
      'La cara del núcleo: convierte una petición en lenguaje natural en una operación enrutada, ejecutada y validada.',
    sf: 'infinity',
    md: 'all-inclusive',
    requirements: [
      { label: 'Orquestador central', state: 'ok', note: 'Incluido en el núcleo' },
      { label: 'Enrutador de intenciones', state: 'ok', note: 'Incluido en el núcleo' },
      { label: 'Modelo de lenguaje', state: 'offline', note: 'Requiere red y créditos de Newly' },
    ],
    capabilities: [
      'Analiza la intención y elige el motor adecuado',
      'Ejecuta operaciones reales sobre el estado del dispositivo',
      'Adjunta la traza de enrutamiento a cada resultado',
      'Conversa con el modelo y elige entre los habilitados',
      'Recuerda sus propias notas y muestra qué referencias envía',
      'Busca en el historial y abre cada tarea en detalle',
    ],
    subInterfaces: [
      'Conversación principal',
      'Selector y estado de modelo y proveedor',
      'Adjuntos y contexto',
      'Historial y búsqueda',
      'Memoria y referencias',
      'Detalles de tarea, fuentes y resultados',
    ],
    primaryAction: { label: 'Abrir el orquestador', kind: 'chat' },
  },
  {
    id: 'studio',
    number: 2,
    name: 'Studio',
    category: 'Creación y desarrollo de apps',
    summary:
      'Espacio de trabajo de proyectos, plantillas e iconos. En esta build abre el catálogo de plantillas declaradas.',
    sf: 'square.stack.3d.up',
    md: 'layers',
    requirements: [
      { label: 'Compilador APK/AAB', state: 'runtime', note: 'Requiere toolchain Android; no incluido' },
      { label: 'Editor de proyectos', state: 'ok', note: 'Catálogo y metadatos disponibles' },
    ],
    capabilities: [
      'Catálogo de plantillas y proyectos',
      'Metadatos de paquete (versión, permisos, tamaño)',
      'Previsualización de estructura de proyecto',
    ],
    subInterfaces: [
      'Panel de proyectos',
      'Editor y espacio de trabajo',
      'Biblioteca de recursos',
      'Motores y modelos',
      'Vista previa y exportación',
      'Historial y versiones',
    ],
    primaryAction: { label: 'Ver catálogo de Studio', kind: 'catalog' },
  },
  {
    id: 'tools',
    number: 3,
    name: 'Tools',
    category: 'Taller universal',
    summary:
      'Catálogo de herramientas con su dependencia real declarada: instalada, pendiente o imposible en este dispositivo.',
    sf: 'wrench.and.screwdriver',
    md: 'build',
    requirements: [
      { label: 'Catálogo de herramientas', state: 'ok', note: 'Incluido' },
      { label: 'Binarios externos', state: 'missing', note: 'Requieren NetHunter o root' },
    ],
    capabilities: [
      'Consultar dependencias de cada herramienta',
      'Distinguir instalada / descargable / no compatible',
      'Registrar la ejecución en auditoría',
    ],
    subInterfaces: [
      'Catálogo de herramientas',
      'Detalle de herramienta',
      'Ejecución guiada',
      'Dependencias e instalación',
      'Historial de ejecuciones',
    ],
    primaryAction: { label: 'Revisar herramientas', kind: 'catalog' },
  },
  {
    id: 'sistema',
    number: 4,
    name: 'Sistema',
    category: 'Inspección y diagnóstico',
    summary:
      'Telemetría real del dispositivo y del núcleo, más el diagnóstico que recorre los trece módulos.',
    sf: 'cpu',
    md: 'memory',
    requirements: [
      { label: 'Lectura de hardware', state: 'ok', note: 'Incluida' },
      { label: 'AppOps / Shizuku', state: 'missing', note: 'Requiere permiso por ADB' },
    ],
    capabilities: [
      'Modelo, sistema y memoria del dispositivo',
      'Estado de conectividad en vivo',
      'Diagnóstico completo de los módulos',
    ],
    subInterfaces: [
      'Panel de estado',
      'Recursos CPU, RAM, GPU y almacenamiento',
      'Permisos Android',
      'Servicios y tareas en segundo plano',
      'Diagnóstico y registros',
    ],
    primaryAction: { label: 'Ejecutar diagnóstico', kind: 'diagnostics' },
  },
  {
    id: 'archivos',
    number: 5,
    name: 'Archivos',
    category: 'Gestión de archivos',
    summary:
      'Explorador de almacenamiento con categorías y metadatos. La navegación raíz necesita permiso de almacenamiento.',
    sf: 'folder',
    md: 'folder',
    requirements: [
      { label: 'Espacio de la app', state: 'ok', note: 'Accesible sin permiso' },
      { label: 'Almacenamiento externo', state: 'missing', note: 'Requiere permiso del sistema' },
    ],
    capabilities: [
      'Inventario del espacio propio de la app',
      'Metadatos de tamaño y uso',
      'Clasificación por categoría',
    ],
    subInterfaces: [
      'Explorador y ubicaciones',
      'Vista previa',
      'Detalles y metadatos',
      'Operaciones y selección múltiple',
      'Compartir y exportar',
      'Papelera y recuperación, si está implementada',
    ],
    primaryAction: { label: 'Ver espacio y recursos', kind: 'resource' },
  },
  {
    id: 'browser',
    number: 6,
    name: 'Browser',
    category: 'Navegación y descargas',
    summary:
      'Pestañas, historial y descargas. Este build no incluye motor web propio: delega en el navegador del sistema.',
    sf: 'globe',
    md: 'public',
    requirements: [
      { label: 'Motor web integrado', state: 'runtime', note: 'No incluido; se abre el sistema' },
      { label: 'Red', state: 'offline', note: 'Requerida para navegar' },
    ],
    capabilities: [
      'Abrir recursos en el navegador del dispositivo',
      'Registrar la apertura en auditoría',
      'Declarar el estado de red antes de intentar',
    ],
    subInterfaces: [
      'Pestañas',
      'Vista web',
      'Descargas',
      'Privacidad y permisos del sitio',
      'Historial y favoritos',
    ],
    primaryAction: { label: 'Ver estado del módulo', kind: 'status' },
  },
  {
    id: 'terminal',
    number: 7,
    name: 'Terminal',
    category: 'Ejecución local',
    summary:
      'Intérprete de comandos real sobre el estado del núcleo: consulta módulos, eventos y memoria, y los modifica.',
    sf: 'terminal',
    md: 'terminal',
    requirements: [
      { label: 'Intérprete incluido', state: 'ok', note: 'Comandos del núcleo' },
      { label: 'Shell del sistema', state: 'runtime', note: 'Requiere NetHunter/KeX; no incluido' },
    ],
    capabilities: [
      'Ejecutar comandos del núcleo',
      'Activar o desactivar módulos desde consola',
      'Historial de sesión con salida real',
    ],
    subInterfaces: [
      'Sesiones',
      'Consola',
      'Perfiles y entornos',
      'Paquetes y dependencias',
      'Procesos y trabajos',
      'Archivos de terminal',
      'Historial y registros',
    ],
    primaryAction: { label: 'Abrir terminal', kind: 'terminal' },
  },
  {
    id: 'mcp',
    number: 8,
    name: 'MCP Skills',
    category: 'Skills y conectores',
    summary:
      'Catálogo de capacidades conectables, cada una con su estado de autorización. Ninguna se simula activa.',
    sf: 'puzzlepiece.extension',
    md: 'extension',
    requirements: [
      { label: 'Catálogo local', state: 'ok', note: 'Incluido' },
      { label: 'Servidores MCP', state: 'missing', note: 'Requiere configuración y red' },
    ],
    capabilities: [
      'Listar skills declaradas por el núcleo',
      'Mostrar autorización y estado real',
      'Rechazar la ejecución sin conector',
    ],
    subInterfaces: [
      'Catálogo',
      'Detalle de Skill y MCP',
      'Conexiones y autorización',
      'Ejecuciones',
      'Permisos, estado y registros',
    ],
    primaryAction: { label: 'Ver catálogo de skills', kind: 'catalog' },
  },
  {
    id: 'seguridad',
    number: 9,
    name: 'Seguridad',
    category: 'Protección y auditoría',
    summary:
      'Registro de auditoría de todo lo que el orquestador y los módulos ejecutan, con nivel y evidencia.',
    sf: 'shield.lefthalf.filled',
    md: 'shield',
    requirements: [
      { label: 'Registro de auditoría', state: 'ok', note: 'Activo' },
      { label: 'Escaneo de red', state: 'missing', note: 'Requiere NetHunter' },
    ],
    capabilities: [
      'Auditar operaciones por nivel',
      'Rastrear el origen de cada acción',
      'Conservar la evidencia localmente',
    ],
    subInterfaces: [
      'Panel de protección',
      'Alertas',
      'Auditoría de permisos',
      'Privacidad y red',
      'Reglas y excepciones',
      'Eventos y evidencias',
    ],
    primaryAction: { label: 'Abrir auditoría', kind: 'audit' },
  },
  {
    id: 'media',
    number: 10,
    name: 'Media',
    category: 'Multimedia',
    summary:
      'Biblioteca y captura. La generación de imagen y vídeo requiere motores externos que este build no incluye.',
    sf: 'photo.on.rectangle.angled',
    md: 'perm-media',
    requirements: [
      { label: 'Biblioteca local', state: 'ok', note: 'Incluida' },
      { label: 'Generación de imagen', state: 'runtime', note: 'Requiere proveedor externo' },
      { label: 'Cámara', state: 'missing', note: 'Requiere permiso del sistema' },
    ],
    capabilities: [
      'Inventario de media de la app',
      'Estados de captura y exportación',
      'Declarar la ausencia de motor generativo',
    ],
    subInterfaces: [
      'Biblioteca',
      'Captura y entrada',
      'Editor',
      'Generación y procesamiento',
      'Reproductor y vista previa',
      'Exportación y cola de trabajos',
    ],
    primaryAction: { label: 'Ver biblioteca', kind: 'resource' },
  },
  {
    id: 'portal',
    number: 11,
    name: 'Portal',
    category: 'Repositorios y utilidades',
    summary:
      'Catálogo de repositorios y extensiones oficiales con su estado de instalación verificado.',
    sf: 'shippingbox',
    md: 'inventory-2',
    requirements: [
      { label: 'Catálogo', state: 'ok', note: 'Incluido' },
      { label: 'Verificación de firmas', state: 'ok', note: 'Comprobación de integridad local' },
    ],
    capabilities: [
      'Listar repositorios oficiales',
      'Estado de instalación y actualización',
      'Verificar integridad del catálogo',
    ],
    subInterfaces: [
      'Inicio',
      'Catálogo de servicios',
      'Conexiones y cuentas',
      'Estado de integraciones',
      'Ayuda y documentación',
    ],
    primaryAction: { label: 'Abrir catálogo', kind: 'catalog' },
  },
  {
    id: 'automation',
    number: 12,
    name: 'Automation',
    category: 'Flujos y tareas',
    summary:
      'Flujos y reglas del orquestador. Las ejecuciones en segundo plano reales necesitan WorkManager nativo.',
    sf: 'bolt.badge.clock',
    md: 'bolt',
    requirements: [
      { label: 'Reglas locales', state: 'ok', note: 'Incluidas' },
      { label: 'Tareas en segundo plano', state: 'runtime', note: 'Requiere servicio nativo' },
    ],
    capabilities: [
      'Definir reglas sobre eventos del núcleo',
      'Consultar el historial de disparos',
      'Declarar qué reglas no pueden ejecutarse aún',
    ],
    subInterfaces: [
      'Panel de automatizaciones',
      'Editor de flujo y reglas',
      'Programaciones',
      'Ejecuciones e historial',
      'Permisos y notificaciones',
    ],
    primaryAction: { label: 'Ver reglas', kind: 'events' },
  },
  {
    id: 'alpha',
    number: 13,
    name: 'Alpha Ω',
    category: 'Suite técnica hermana',
    summary:
      'La aplicación hermana de operaciones técnicas. INFINITY AO no la sustituye: la identifica, la enlaza y respeta su independencia.',
    sf: 'circle.hexagongrid',
    md: 'hexagon',
    violet: true,
    requirements: [
      { label: 'Aplicación Alpha Ω', state: 'missing', note: 'Se instala por separado' },
      { label: 'NetHunter / KeX', state: 'runtime', note: 'Entorno externo requerido' },
    ],
    capabilities: [
      'Invocar Alpha Ω desde el orquestador',
      'Mostrar su estado de instalación real',
      'Mantener separadas las dos identidades',
    ],
    subInterfaces: [
      'Panel Alpha',
      'Super Terminal',
      'NetHunter, KeX y Kali Runtime',
      'AR64 repositorios',
      'AI-NEX, sujeto a aprobación',
      'SENTINELA',
      'Centro de amenazas',
      'Centro de permisos',
      'Privacidad de red',
      'Forense ROM',
      'Acelerador IA',
      'Ajustes de suite',
    ],
    primaryAction: { label: 'Ver estado de Alpha Ω', kind: 'status' },
  },
];

export function findModule(id: string): Module | undefined {
  return MODULES.find((module) => module.id === id);
}
