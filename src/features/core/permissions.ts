import type { PermissionEntry } from './types/permissions';

/**
 * The audit list, taken from the document's own Centro de Auditoría de Permisos. Each row
 * declares the type Android gives the permission, what it is for, and — the part that
 * matters — whether this build actually asks for it. The app ships without a foreground
 * service, WorkManager, or a Shizuku bridge, so those rows say so rather than claiming a
 * grant the device never gave.
 */
export const PERMISSIONS: PermissionEntry[] = [
  {
    id: 'internet',
    constant: 'INTERNET · ACCESS_NETWORK_STATE',
    label: 'Internet y estado de red',
    type: 'instalación',
    purpose: 'Navegación, descargas autorizadas y auditoría de la conexión.',
    modules: ['browser', 'sistema'],
    state: 'declarada',
  },
  {
    id: 'network',
    constant: 'ACCESS_NETWORK_STATE',
    label: 'Estado de la conexión',
    type: 'instalación',
    purpose: 'El núcleo lee si hay red para decidir entre modo local y conectado.',
    modules: ['sistema', 'chatbot'],
    state: 'declarada',
  },
  {
    id: 'notifications',
    constant: 'POST_NOTIFICATIONS',
    label: 'Notificaciones',
    type: 'ejecución',
    purpose: 'Mantener visible el servicio del orquestador y las alertas de tareas.',
    modules: ['automation', 'portal'],
    state: 'no solicitada',
    note: 'Esta build no registra un servicio en primer plano, así que no pide el permiso.',
  },
  {
    id: 'microphone',
    constant: 'RECORD_AUDIO',
    label: 'Micrófono y audio',
    type: 'ejecución',
    purpose: 'Dictado por voz en el chatbot y grabación en el módulo Media.',
    modules: ['chatbot', 'media'],
    state: 'no solicitada',
    note: 'Se pide solo al pulsar el micrófono; aquí todavía no hay captura de voz.',
  },
  {
    id: 'media-picker',
    constant: 'Photo Picker',
    label: 'Cámara y fotos',
    type: 'sin permiso',
    purpose: 'Adjuntar imágenes o video sin acceso a toda la galería.',
    modules: ['chatbot', 'media'],
    state: 'no solicitada',
    note: 'El selector oficial de Android no requiere permiso; falta conectarlo.',
  },
  {
    id: 'storage',
    constant: 'SAF / Storage',
    label: 'Archivos y documentos',
    type: 'sin permiso',
    purpose: 'Importar modelos, guardar proyectos de Studio y exportar respaldos.',
    modules: ['archivos', 'studio'],
    state: 'no solicitada',
    note: 'El acceso se concede archivo por archivo a través del selector del sistema.',
  },
  {
    id: 'foreground',
    constant: 'FOREGROUND_SERVICE · FOREGROUND_SERVICE_DATA_SYNC',
    label: 'Servicios en primer plano',
    type: 'instalación',
    purpose: 'Evitar que el sistema corte compilaciones, descargas y sincronización.',
    modules: ['studio', 'automation'],
    state: 'no solicitada',
    note: 'No hay servicio de orquestación nativo en esta build.',
  },
  {
    id: 'boot',
    constant: 'RECEIVE_BOOT_COMPLETED',
    label: 'Auto-inicio al encender',
    type: 'instalación',
    purpose: 'Reactivar las reglas de automatización tras reiniciar el teléfono.',
    modules: ['automation'],
    state: 'no solicitada',
    note: 'Sin motor de automatización en segundo plano no hay nada que reactivar.',
  },
  {
    id: 'shizuku',
    constant: 'moe.shizuku.privileged.api',
    label: 'Acceso Shizuku',
    type: 'especial',
    purpose: 'Ejecutar comandos rish en el terminal y auditar paquetes sin root.',
    modules: ['terminal', 'sistema', 'tools'],
    state: 'requiere app externa',
    note: 'Se autoriza desde la app Shizuku. No está instalada ni enlazada aquí.',
  },
  {
    id: 'battery',
    constant: 'REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    label: 'Optimización de batería',
    type: 'especial',
    purpose: 'Que el orquestador y las reglas sigan trabajando con la pantalla apagada.',
    modules: ['automation', 'sistema'],
    state: 'requiere app externa',
    note: 'Se concede en los ajustes de batería del sistema; esta build no lo solicita.',
  },
];
