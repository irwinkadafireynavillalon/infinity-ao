/** A snapshot of the device the core can read right now, passed into the store so the
 *  router never reaches for native modules itself. */
export interface DeviceSnapshot {
  model: string;
  osName: string;
  osVersion: string;
  totalMemoryMB: number | null;
  arch: string;
  online: boolean | null;
  connection: string;
}
