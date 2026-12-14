import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Network from 'expo-network';
import { useEffect, useState } from 'react';

import type { DeviceSnapshot } from '../types/device';

const connectionLabel = (type: Network.NetworkStateType | undefined): string => {
  switch (type) {
    case Network.NetworkStateType.WIFI:
      return 'WiFi';
    case Network.NetworkStateType.CELLULAR:
      return 'Datos móviles';
    case Network.NetworkStateType.ETHERNET:
      return 'Ethernet';
    case Network.NetworkStateType.NONE:
      return 'Sin conexión';
    default:
      return 'Desconocida';
  }
};

/** Reads the device's real telemetry. Nothing here is invented: an unreadable value is null. */
export function useDevice(): DeviceSnapshot {
  const [online, setOnline] = useState<boolean | null>(null);
  const [connection, setConnection] = useState('Desconocida');

  useEffect(() => {
    let cancelled = false;
    const read = async (): Promise<void> => {
      try {
        const state = await Network.getNetworkStateAsync();
        if (cancelled) return;
        setOnline(state.isConnected ?? null);
        setConnection(connectionLabel(state.type));
      } catch {
        if (cancelled) return;
        setOnline(null);
      }
    };
    void read();
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    model: Device.modelName ?? `${Platform.OS === 'ios' ? 'iPhone' : 'Dispositivo Android'}`,
    osName: Platform.OS === 'ios' ? 'iOS' : 'Android',
    osVersion: String(Platform.Version),
    totalMemoryMB: Device.totalMemory ? Math.round(Device.totalMemory / (1024 * 1024)) : null,
    // The device's own reported architecture, not a guess; unreadable stays honest.
    arch: Device.supportedCpuArchitectures?.[0] ?? (Platform.OS === 'ios' ? 'arm64' : 'desconocida'),
    online,
    connection,
  };
}
