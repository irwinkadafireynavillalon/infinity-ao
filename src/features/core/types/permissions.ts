/**
 * The Android permission audit the master document places at the end of the boot screen
 * (Centro de Auditoría de Permisos). Every entry is one permission the document names, with
 * the type Android actually gives it and the module that needs it — never a wish list.
 */
export type PermissionType = 'instalación' | 'ejecución' | 'sin permiso' | 'especial';

export interface PermissionEntry {
  id: string;
  /** The Android permission constant, shown in monospace. */
  constant: string;
  label: string;
  type: PermissionType;
  /** What the permission is genuinely for, in the document's own terms. */
  purpose: string;
  /** Module ids that read it. */
  modules: string[];
  /**
   * What this build can honestly say. Android grants most of these at install time, but in
   * this app the capability behind them (foreground service, Shizuku, WorkManager) is not
   * present, so the state says exactly that instead of "concedido".
   */
  state: 'declarada' | 'no solicitada' | 'requiere app externa';
  /** The recovery path when the state is not "declarada". */
  note?: string;
}
