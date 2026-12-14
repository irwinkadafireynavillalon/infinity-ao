import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { PermissionAudit } from '@/features/core/components/permission-audit';
import { useBrand } from '@/features/core/hooks/use-brand';
import { PERMISSIONS } from '@/features/core/permissions';

/**
 * The Centro de Auditoría de Permisos as its own screen: the document requires it to be openable
 * at any time, not only once at boot, so Sistema links here.
 */
export default function PermissionsScreen() {
  const router = useRouter();
  const brand = useBrand();

  const declared = PERMISSIONS.filter((entry) => entry.state === 'declarada').length;
  const external = PERMISSIONS.filter((entry) => entry.state === 'requiere app externa').length;
  const notRequested = PERMISSIONS.length - declared - external;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6">
      <Pressable
        onPress={() => router.back()}
        accessibilityLabel="Volver"
        className="h-10 w-10 items-center justify-center rounded-full border border-border">
        <Ionicons name="chevron-back" size={20} color={brand.foreground} />
      </Pressable>

      <View className="gap-1">
        <Text className="text-3xl font-bold tracking-tight text-foreground">Permisos Android</Text>
        <Text className="text-sm leading-5 text-muted">
          Cada permiso que el documento maestro pide, con el estado que tiene de verdad en esta
          instalación.
        </Text>
      </View>

      <View className="flex-row gap-3">
        <Card className="flex-1 gap-1">
          <Text className="font-mono text-2xl tabular-nums" style={{ color: brand.success }}>
            {declared}
          </Text>
          <Text className="text-2xs uppercase tracking-wide text-muted">declarados</Text>
        </Card>
        <Card className="flex-1 gap-1">
          <Text className="font-mono text-2xl tabular-nums" style={{ color: brand.muted }}>
            {notRequested}
          </Text>
          <Text className="text-2xs uppercase tracking-wide text-muted">sin solicitar</Text>
        </Card>
        <Card className="flex-1 gap-1">
          <Text className="font-mono text-2xl tabular-nums" style={{ color: brand.warning }}>
            {external}
          </Text>
          <Text className="text-2xs uppercase tracking-wide text-muted">app externa</Text>
        </Card>
      </View>

      <Section title="Auditoría">
        <PermissionAudit />
      </Section>

      <Text className="px-1 text-xs leading-4 text-muted">
        Un permiso «sin solicitar» no es un fallo de la app: es una capacidad que aún no se ha
        construido. Se pedirá con el diálogo oficial de Android cuando esa función exista.
      </Text>
    </ScrollView>
  );
}
